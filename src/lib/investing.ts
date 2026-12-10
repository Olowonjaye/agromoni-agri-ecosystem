import { toast } from "sonner";
import { supabase } from "../integrations/supabase/client";
import type {
  InvestmentOffer,
  InvestmentProposal,
  Milestone,
  OfferAgreement,
  OfferStatus,
  Programme,
  ProgrammeApp,
  ProgrammeAppStatus,
  ProgrammeEligibility,
  ProgrammeSnapshot,
  ProgrammeStatus,
  ProgrammeType,
  RiskAppetite,
  Sector,
  User,
} from "../types";
import { appendHistory, notify } from "./marketplace";
import { getDB, nowISO, refresh } from "./store";

// The generated Database stub carries no table types, so every query is explicit.
const db = supabase as any;

async function me(): Promise<string | null> {
  const { data } = await db.auth.getSession();
  return data.session?.user?.id ?? null;
}

function fail(context: string, error: { message?: string } | null): boolean {
  if (error) {
    toast.error(`${context}: ${error.message || "something went wrong"}`);
    return true;
  }
  return false;
}

/** AGM-IV-… for investment offers, AGM-GP-… for programme applications. */
export function makeAgreementRef(prefix: "IV" | "GP"): string {
  return `AGM-${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

/* ------------------------------------------------------------------ */
/* Investor preferences                                                */
/* ------------------------------------------------------------------ */

export async function saveInvestorPrefs(input: {
  sectors: Sector[];
  states: string[];
  budgetMin: number;
  budgetMax: number;
  risk: RiskAppetite;
}): Promise<boolean> {
  const investorId = await me();
  if (!investorId) {
    toast.error("Sign in to save your investment preferences.");
    return false;
  }
  const { error } = await db.from("investor_prefs").upsert(
    {
      investor_id: investorId,
      sectors: input.sectors,
      states: input.states,
      budget_min: input.budgetMin,
      budget_max: input.budgetMax,
      risk: input.risk,
      updated_at: nowISO(),
    },
    { onConflict: "investor_id" },
  );
  if (fail("Could not save your preferences", error)) return false;
  toast.success("Investment preferences saved.");
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Farmer proposals                                                    */
/* ------------------------------------------------------------------ */

export interface ProposalDraft {
  id?: string;
  title: string;
  sector: Sector;
  description: string;
  state: string;
  lga: string;
  budget: number;
  expectedReturnPct: number;
  durationMonths: number;
  risks: string;
  milestones: Milestone[];
  status: ProgrammeStatus extends never ? never : "open" | "funded" | "closed";
}

export async function saveProposal(draft: ProposalDraft): Promise<boolean> {
  const farmerId = await me();
  if (!farmerId) {
    toast.error("Sign in to publish an investment proposal.");
    return false;
  }
  if (!draft.title.trim() || draft.budget <= 0) {
    toast.error("Give the proposal a title and a funding target above zero.");
    return false;
  }
  const row = {
    title: draft.title.trim(),
    sector: draft.sector,
    description: draft.description,
    state: draft.state,
    lga: draft.lga,
    budget: draft.budget,
    expected_return_pct: draft.expectedReturnPct,
    duration_months: draft.durationMonths,
    risks: draft.risks,
    milestones: draft.milestones,
    status: draft.status,
  };
  const existing = Boolean(draft.id);
  const { error } = existing
    ? await db.from("investment_proposals").update(row).eq("id", draft.id)
    : await db.from("investment_proposals").insert({ ...row, farmer_id: farmerId });
  if (fail("Could not save the proposal", error)) return false;
  toast.success(existing ? "Proposal updated." : "Proposal published to the investor deal flow.");
  await refresh();
  return true;
}

export async function setProposalStatus(
  proposal: InvestmentProposal,
  status: "open" | "funded" | "closed",
): Promise<boolean> {
  const { error } = await db.from("investment_proposals").update({ status }).eq("id", proposal.id);
  if (fail("Could not update the proposal", error)) return false;
  toast.success(`Proposal marked ${status}.`);
  await refresh();
  return true;
}

export async function toggleMilestone(
  proposal: InvestmentProposal,
  milestoneId: string,
): Promise<boolean> {
  const target = proposal.milestones.find((item) => item.id === milestoneId);
  const milestones = proposal.milestones.map((item) =>
    item.id === milestoneId
      ? { ...item, done: !item.done, doneAt: item.done ? undefined : nowISO() }
      : item,
  );
  const { error } = await db
    .from("investment_proposals")
    .update({ milestones })
    .eq("id", proposal.id);
  if (fail("Could not update the milestone", error)) return false;
  const funders = getDB().investmentOffers.filter(
    (offer) => offer.proposalId === proposal.id && offer.status === "committed",
  );
  await Promise.all(
    funders.map((offer) =>
      notify(
        offer.investorId,
        "milestone",
        `${proposal.title} — milestone update`,
        `${target?.label ?? "A milestone"} was marked ${target?.done ? "not complete" : "complete"} by the project owner.`,
      ),
    ),
  );
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Investor offers + dual-signature agreements                          */
/* ------------------------------------------------------------------ */

export async function submitOffer(input: {
  proposal: InvestmentProposal;
  amount: number;
  note: string;
  interestOnly: boolean;
}): Promise<boolean> {
  const investorId = await me();
  if (!investorId) {
    toast.error("Sign in to submit an offer.");
    return false;
  }
  if (!input.interestOnly && input.amount <= 0) {
    toast.error("Enter the amount you want to invest.");
    return false;
  }
  const status: OfferStatus = input.interestOnly ? "interested" : "submitted";
  const ref = makeAgreementRef("IV");
  const { error } = await db.from("investment_offers").insert({
    ref,
    proposal_id: input.proposal.id,
    investor_id: investorId,
    farmer_id: input.proposal.farmerId,
    amount: input.interestOnly ? 0 : input.amount,
    note: input.note,
    status,
    agreement: {},
    history: appendHistory([], status, "Investor"),
  });
  if (fail("Could not send your offer", error)) return false;
  await notify(
    input.proposal.farmerId,
    "investment_offer",
    input.interestOnly ? `New investor interest — ${ref}` : `New investment offer — ${ref}`,
    input.interestOnly
      ? `An investor flagged interest in ${input.proposal.title}. Open the offer to share terms.`
      : `An investor offered ₦${Math.round(input.amount).toLocaleString("en-NG")} on ${input.proposal.title}.`,
  );
  toast.success(input.interestOnly ? `Interest sent (${ref}).` : `Offer ${ref} sent to the project owner.`);
  await refresh();
  return true;
}

export async function reviewOffer(
  offer: InvestmentOffer,
  status: "approved" | "rejected",
  reviewerNote: string,
): Promise<boolean> {
  const note = reviewerNote.trim();
  const { error } = await db
    .from("investment_offers")
    .update({
      status,
      note: note ? `${offer.note}\n\nOwner: ${note}`.trim() : offer.note,
      history: appendHistory(offer.history, status, "Farmer"),
    })
    .eq("id", offer.id);
  if (fail("Could not record your decision", error)) return false;
  await notify(
    offer.investorId,
    "investment_offer",
    `${offer.ref} — ${status}`,
    status === "approved"
      ? "The project owner approved your offer. Sign the agreement to commit funds."
      : `The project owner declined this offer.${note ? ` Note: ${note}` : ""}`,
  );
  toast.success(status === "approved" ? "Offer approved — sign the agreement next." : "Offer declined.");
  await refresh();
  return true;
}

export async function signAgreement(
  offer: InvestmentOffer,
  proposal: InvestmentProposal,
  party: "investor" | "farmer",
  terms: string,
): Promise<boolean> {
  const agreement: OfferAgreement = { ...offer.agreement };
  if (terms.trim()) agreement.terms = terms.trim();
  if (party === "investor") agreement.investorSignedAt = nowISO();
  else agreement.farmerSignedAt = nowISO();
  const bothSigned = Boolean(agreement.investorSignedAt && agreement.farmerSignedAt);
  const status: OfferStatus = bothSigned ? "committed" : offer.status;
  if (bothSigned) agreement.committedAt = agreement.committedAt ?? nowISO();

  const { error } = await db
    .from("investment_offers")
    .update({
      agreement,
      status,
      history: appendHistory(offer.history, bothSigned ? "committed" : "signed", party === "investor" ? "Investor" : "Farmer"),
    })
    .eq("id", offer.id);
  if (fail("Could not record the signature", error)) return false;

  if (bothSigned && offer.status !== "committed") {
    const raised = proposal.raised + offer.amount;
    const nextStatus: "open" | "funded" | "closed" =
      raised >= proposal.budget ? "funded" : proposal.status;
    const { error: bumpError } = await db
      .from("investment_proposals")
      .update({ raised, status: nextStatus })
      .eq("id", proposal.id);
    if (bumpError) toast.error(`Funding total not updated: ${bumpError.message}`);
    await notify(
      offer.farmerId,
      "investment",
      `Agreement complete — ${offer.ref}`,
      `Both signatures are in place for ₦${Math.round(offer.amount).toLocaleString("en-NG")}. Confirm funds received in the investment tab.`,
    );
    await notify(
      offer.investorId,
      "investment",
      `Agreement complete — ${offer.ref}`,
      `${proposal.title} is now a committed investment. Track milestones in your portfolio.`,
    );
    toast.success("Agreement countersigned — the investment is committed.");
  } else {
    toast.success(bothSigned ? "Agreement committed." : "Signature recorded — waiting for the other party.");
  }
  await refresh();
  return true;
}

export async function withdrawOffer(offer: InvestmentOffer): Promise<boolean> {
  const { error } = await db
    .from("investment_offers")
    .update({ status: "withdrawn", history: appendHistory(offer.history, "withdrawn", "Investor") })
    .eq("id", offer.id);
  if (fail("Could not withdraw the offer", error)) return false;
  toast.success("Offer withdrawn.");
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Government programmes                                               */
/* ------------------------------------------------------------------ */

export interface ProgrammeDraft {
  id?: string;
  title: string;
  type: ProgrammeType;
  description: string;
  eligibility: ProgrammeEligibility;
  budget: number;
  targetBeneficiaries: number;
}

export async function saveProgramme(draft: ProgrammeDraft): Promise<boolean> {
  const agencyId = await me();
  if (!agencyId) {
    toast.error("Sign in to manage programmes.");
    return false;
  }
  if (!draft.title.trim()) {
    toast.error("Give the programme a title.");
    return false;
  }
  const row = {
    title: draft.title.trim(),
    type: draft.type,
    description: draft.description,
    eligibility: draft.eligibility,
    budget: draft.budget,
    target_beneficiaries: draft.targetBeneficiaries,
  };
  const { error } = draft.id
    ? await db.from("programmes").update(row).eq("id", draft.id)
    : await db.from("programmes").insert({ ...row, agency_id: agencyId, status: "draft" });
  if (fail("Could not save the programme", error)) return false;
  toast.success(draft.id ? "Programme updated." : "Programme saved as a draft.");
  await refresh();
  return true;
}

export async function setProgrammeStatus(
  programme: Programme,
  status: ProgrammeStatus,
  agency: User,
): Promise<boolean> {
  if (status === "published" && agency.verification !== "verified") {
    toast.error("Your agency must be verified by the platform admin before publishing a programme.");
    return false;
  }
  const { error } = await db.from("programmes").update({ status }).eq("id", programme.id);
  if (fail("Could not update the programme", error)) return false;
  toast.success(status === "published" ? "Programme published to farmers." : `Programme marked ${status}.`);
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Farmer applications + consent                                       */
/* ------------------------------------------------------------------ */

export function programmeEligibility(
  farmer: User,
  eligibility: ProgrammeEligibility,
): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const states = eligibility.states ?? [];
  const crops = eligibility.crops ?? [];
  if (states.length && farmer.state && !states.includes(farmer.state)) {
    reasons.push(`Only farmers in ${states.join(", ")} are eligible — your profile lists ${farmer.state}.`);
  }
  if (crops.length) {
    const mine = farmer.crops ?? [];
    if (mine.length && !mine.some((crop) => crops.includes(crop))) {
      reasons.push(`This programme covers ${crops.join(", ")} — none of your registered crops match.`);
    }
  }
  const size = farmer.farmSize ?? 0;
  if (eligibility.minFarmSize != null && size < eligibility.minFarmSize) {
    reasons.push(`A minimum farm size of ${eligibility.minFarmSize} ha is required.`);
  }
  if (eligibility.maxFarmSize != null && size > eligibility.maxFarmSize) {
    reasons.push(`Farms above ${eligibility.maxFarmSize} ha are outside this programme.`);
  }
  if (eligibility.verifiedOnly && farmer.verification !== "verified") {
    reasons.push("Only verified accounts can apply. Ask the platform admin to review your CAC details.");
  }
  return { eligible: reasons.length === 0, reasons };
}

export async function applyToProgramme(input: {
  programme: Programme;
  farmer: User;
  note: string;
  snapshot: ProgrammeSnapshot;
}): Promise<boolean> {
  const farmerId = await me();
  if (!farmerId) {
    toast.error("Sign in to apply for a programme.");
    return false;
  }
  const { eligible, reasons } = programmeEligibility(input.farmer, input.programme.eligibility);
  if (!eligible) {
    toast.error(reasons[0] ?? "Your profile does not meet the eligibility criteria.");
    return false;
  }
  const ref = makeAgreementRef("GP");
  const { error: consentError } = await db
    .from("farmer_consents")
    .upsert(
      { farmer_id: farmerId, agency_id: input.programme.agencyId, scope: "programme" },
      { onConflict: "farmer_id,agency_id" },
    );
  if (fail("Could not record your consent", consentError)) return false;

  const { error } = await db.from("programme_apps").insert({
    ref,
    programme_id: input.programme.id,
    agency_id: input.programme.agencyId,
    farmer_id: farmerId,
    consent: true,
    snapshot: input.snapshot,
    note: input.note,
    status: "pending" as ProgrammeAppStatus,
  });
  if (fail("Could not submit the application", error)) return false;
  await notify(
    input.programme.agencyId,
    "programme_app",
    `New application — ${ref}`,
    `${input.farmer.name} applied to ${input.programme.title} with data-sharing consent.`,
  );
  toast.success(`Application ${ref} submitted with your consent on record.`);
  await refresh();
  return true;
}

export async function reviewApplication(
  app: ProgrammeApp,
  status: "approved" | "rejected",
  reviewerNote: string,
): Promise<boolean> {
  const { error } = await db
    .from("programme_apps")
    .update({ status, reviewer_note: reviewerNote })
    .eq("id", app.id);
  if (fail("Could not record the decision", error)) return false;
  await notify(
    app.farmerId,
    "programme_app",
    `${app.ref} — ${status}`,
    status === "approved"
      ? "You have been approved as a programme beneficiary. The agency will contact you with collection details."
      : `Your application was not approved.${reviewerNote ? ` Reason: ${reviewerNote}` : ""}`,
  );
  toast.success(status === "approved" ? "Beneficiary approved." : "Application rejected.");
  await refresh();
  return true;
}

export async function revokeConsent(agencyId: string): Promise<boolean> {
  const farmerId = await me();
  if (!farmerId) return false;
  const { error } = await db
    .from("farmer_consents")
    .delete()
    .eq("farmer_id", farmerId)
    .eq("agency_id", agencyId);
  if (fail("Could not revoke consent", error)) return false;
  toast.success("Data-sharing consent revoked for this agency.");
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Printable investment report rows                                    */
/* ------------------------------------------------------------------ */

export function investmentReport(
  offer: InvestmentOffer,
  proposal: InvestmentProposal | undefined,
  farmerName: string,
  investorName: string,
): { label: string; value: string }[] {
  const done = (proposal?.milestones ?? []).filter((item) => item.done).length;
  return [
    { label: "Agreement reference", value: offer.ref },
    { label: "Investor", value: investorName },
    { label: "Project owner", value: farmerName },
    { label: "Proposal", value: proposal?.title ?? "Proposal removed" },
    { label: "Sector", value: proposal ? proposal.sector.replace("_", " ") : "—" },
    { label: "Amount committed", value: `₦${Math.round(offer.amount).toLocaleString("en-NG")}` },
    {
      label: "Expected return",
      value: proposal ? `${proposal.expectedReturnPct}% over ${proposal.durationMonths} months` : "—",
    },
    { label: "Funding progress", value: proposal ? `₦${Math.round(proposal.raised).toLocaleString("en-NG")} of ₦${Math.round(proposal.budget).toLocaleString("en-NG")}` : "—" },
    { label: "Milestones complete", value: proposal ? `${done} of ${proposal.milestones.length}` : "—" },
    { label: "Investor signature", value: offer.agreement.investorSignedAt ? "Signed" : "Pending" },
    { label: "Owner signature", value: offer.agreement.farmerSignedAt ? "Signed" : "Pending" },
    {
      label: "Committed on",
      value: offer.agreement.committedAt
        ? new Date(offer.agreement.committedAt).toLocaleDateString("en-GB")
        : "Not committed",
    },
  ];
}