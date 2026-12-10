import { useState } from "react";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle,
  Coins,
  Minus,
  Plus,
  SealCheck,
  Signature,
  Target,
  Trash,
  TrendUp,
  XCircle,
} from "@phosphor-icons/react";
import type { AppDB, InvestmentOffer, Milestone, Sector, User } from "../../types";
import { SECTORS, STATES, formatDate, formatNaira, sectorLabel } from "../../types";
import {
  reviewOffer,
  saveProposal,
  setProposalStatus,
  signAgreement,
  toggleMilestone,
} from "../../lib/investing";
import { userName } from "../../lib/marketplace";
import {
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
  tnum,
} from "../../components/Shell";

function emptyMilestone(): Milestone {
  return {
    id: Math.random().toString(36).slice(2, 8),
    label: "",
    due: "",
    done: false,
  };
}

export function InvestmentsPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [sector, setSector] = useState<Sector>("crop_production");
  const [description, setDescription] = useState("");
  const [state, setState] = useState(user.state ?? "");
  const [lga, setLga] = useState(user.lga ?? "");
  const [budget, setBudget] = useState("");
  const [expectedReturnPct, setExpectedReturnPct] = useState("25");
  const [durationMonths, setDurationMonths] = useState("12");
  const [risks, setRisks] = useState("");
  const [milestones, setMilestones] = useState<Milestone[]>([emptyMilestone()]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [terms, setTerms] = useState("");
  const [signingId, setSigningId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const proposals = db.investmentProposals.filter((item) => item.farmerId === user.id);
  const offers = db.investmentOffers.filter((item) => item.farmerId === user.id);
  const openOffers = offers.filter((item) => ["interested", "submitted"].includes(item.status));
  const committed = offers.filter((item) => item.status === "committed");
  const raised = proposals.reduce((sum, item) => sum + item.raised, 0);
  const sought = proposals.reduce((sum, item) => sum + item.budget, 0);

  function reset() {
    setEditingId(null);
    setTitle("");
    setSector("crop_production");
    setDescription("");
    setState(user.state ?? "");
    setLga(user.lga ?? "");
    setBudget("");
    setExpectedReturnPct("25");
    setDurationMonths("12");
    setRisks("");
    setMilestones([emptyMilestone()]);
  }

  function edit(proposalId: string) {
    const proposal = proposals.find((item) => item.id === proposalId);
    if (!proposal) return;
    setEditingId(proposal.id);
    setTitle(proposal.title);
    setSector(proposal.sector);
    setDescription(proposal.description);
    setState(proposal.state);
    setLga(proposal.lga);
    setBudget(String(proposal.budget));
    setExpectedReturnPct(String(proposal.expectedReturnPct));
    setDurationMonths(String(proposal.durationMonths));
    setRisks(proposal.risks);
    setMilestones(proposal.milestones.length ? proposal.milestones : [emptyMilestone()]);
    setFormOpen(true);
  }

  async function submit() {
    setBusy(true);
    const ok = await saveProposal({
      id: editingId ?? undefined,
      title,
      sector,
      description,
      state,
      lga,
      budget: Number(budget || 0),
      expectedReturnPct: Number(expectedReturnPct || 0),
      durationMonths: Number(durationMonths || 0),
      risks,
      milestones: milestones.filter((item) => item.label.trim()),
      status: "open",
    });
    setBusy(false);
    if (ok) {
      reset();
      setFormOpen(false);
    }
  }

  async function sign(offer: InvestmentOffer) {
    const proposal = proposals.find((item) => item.id === offer.proposalId);
    if (!proposal) {
      toast.error("This proposal is no longer available.");
      return;
    }
    setBusy(true);
    await signAgreement(offer, proposal, "farmer", terms);
    setBusy(false);
    setTerms("");
    setSigningId(null);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Live proposals" value={String(proposals.filter((p) => p.status !== "closed").length)} glyph={Target} hint="Visible to investors" />
        <Stat label="Raised so far" value={formatNaira(raised)} glyph={Coins} hint={`of ${formatNaira(sought)} sought`} />
        <Stat label="Offers to review" value={String(openOffers.length)} glyph={TrendUp} hint="Interest and sent offers" />
        <Stat label="Committed deals" value={String(committed.length)} glyph={SealCheck} hint="Dual signatures in place" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-[19px] text-ink">My investment proposals</h3>
        <button
          type="button"
          className={btnPrimary}
          onClick={() => {
            reset();
            setFormOpen(!formOpen);
          }}
        >
          <Plus size={16} weight="bold" />
          {formOpen ? "Hide form" : "New proposal"}
        </button>
      </div>

      {formOpen ? (
        <div className={`${panel} p-5`}>
          <h4 className="font-display text-[18px] text-ink">
            {editingId ? "Edit proposal" : "Publish a funding proposal"}
          </h4>
          <p className="mt-1 text-[14px] text-muted-ink">
            Investors see exactly what you write here — budget, expected return, term and risks.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className={labelCls}>Proposal title</span>
              <input
                className={inputCls}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Expand 8 hectares of irrigated maize in Kaduna"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Sector</span>
              <select
                className={inputCls}
                value={sector}
                onChange={(event) => setSector(event.target.value as Sector)}
              >
                {SECTORS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Funding target (₦)</span>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="4500000"
              />
            </label>
            <label className="block">
              <span className={labelCls}>State</span>
              <select className={inputCls} value={state} onChange={(event) => setState(event.target.value)}>
                <option value="">Select a state</option>
                {STATES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>LGA</span>
              <input
                className={inputCls}
                value={lga}
                onChange={(event) => setLga(event.target.value)}
                placeholder="Chikun"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Expected return (% per cycle)</span>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={expectedReturnPct}
                onChange={(event) => setExpectedReturnPct(event.target.value)}
              />
            </label>
            <label className="block">
              <span className={labelCls}>Duration (months)</span>
              <input
                type="number"
                min={1}
                className={inputCls}
                value={durationMonths}
                onChange={(event) => setDurationMonths(event.target.value)}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelCls}>Project description</span>
              <textarea
                rows={3}
                className={inputCls}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What the funds buy, current output, buyer arrangements and repayment plan."
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelCls}>Expected returns and risks</span>
              <textarea
                rows={2}
                className={inputCls}
                value={risks}
                onChange={(event) => setRisks(event.target.value)}
                placeholder="Rainfall dependence, price volatility at harvest, storage losses…"
              />
            </label>
          </div>

          <div className="mt-4">
            <p className={labelCls}>Milestones investors can monitor</p>
            <div className="space-y-2">
              {milestones.map((milestone, index) => (
                <div key={milestone.id} className="flex flex-wrap items-end gap-2">
                  <label className="min-w-[200px] flex-1">
                    <span className="sr-only">Milestone {index + 1} label</span>
                    <input
                      className={inputCls}
                      value={milestone.label}
                      onChange={(event) =>
                        setMilestones((current) =>
                          current.map((item) =>
                            item.id === milestone.id ? { ...item, label: event.target.value } : item,
                          ),
                        )
                      }
                      placeholder="Land preparation complete"
                    />
                  </label>
                  <label>
                    <span className="sr-only">Milestone {index + 1} due date</span>
                    <input
                      type="date"
                      className={`${inputCls} w-[170px]`}
                      value={milestone.due ?? ""}
                      onChange={(event) =>
                        setMilestones((current) =>
                          current.map((item) =>
                            item.id === milestone.id ? { ...item, due: event.target.value } : item,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() =>
                      setMilestones((current) => current.filter((item) => item.id !== milestone.id))
                    }
                    aria-label="Remove milestone"
                  >
                    <Trash size={16} weight="bold" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className={`${btnGhost} mt-2`}
              onClick={() => setMilestones((current) => [...current, emptyMilestone()])}
            >
              <Plus size={16} weight="bold" />
              Add milestone
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} disabled={busy} onClick={() => void submit()}>
              {editingId ? "Save changes" : "Publish proposal"}
            </button>
            <button
              type="button"
              className={btnGhost}
              onClick={() => {
                reset();
                setFormOpen(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {proposals.length === 0 ? (
        <div className={`${panel} p-8 text-center`}>
          <p className="font-display text-[20px] text-ink">No proposals published</p>
          <p className="mt-2 text-[15px] text-muted-ink">
            Publish your first proposal to appear in the investor deal flow with your budget and
            milestone plan.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {proposals.map((proposal) => {
            const progress = proposal.budget
              ? Math.min(100, Math.round((proposal.raised / proposal.budget) * 100))
              : 0;
            return (
              <motion.article
                key={proposal.id}
                whileHover={reduce ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`${panel} p-4 sm:p-5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={proposal.status} />
                      <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[13px] font-semibold text-muted-ink">
                        {sectorLabel(proposal.sector)}
                      </span>
                    </div>
                    <h4 className="mt-2 font-display text-[19px] leading-snug text-ink">
                      {proposal.title}
                    </h4>
                    <p className="mt-1 text-[13px] text-muted-ink">
                      {proposal.lga ? `${proposal.lga}, ` : ""}
                      {proposal.state || "Nigeria"} · {proposal.durationMonths} months ·{" "}
                      {proposal.expectedReturnPct}% projected
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnGhost} onClick={() => edit(proposal.id)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() =>
                        void setProposalStatus(proposal, proposal.status === "closed" ? "open" : "closed")
                      }
                    >
                      {proposal.status === "closed" ? "Reopen" : "Close"}
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${progress}%` }} />
                  </div>
                  <p className={`${tnum} mt-1.5 text-[13px] text-muted-ink`}>
                    {formatNaira(proposal.raised)} raised of {formatNaira(proposal.budget)} ({progress}%)
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {proposal.milestones.map((milestone) => (
                    <button
                      key={milestone.id}
                      type="button"
                      onClick={() => void toggleMilestone(proposal, milestone.id)}
                      className={`rounded-full border px-2.5 py-1 text-[13px] font-semibold transition ${
                        milestone.done
                          ? "border-leaf/30 bg-leaf-soft text-leaf-dark"
                          : "border-line bg-canvas text-muted-ink hover:text-ink"
                      }`}
                    >
                      {milestone.done ? <CheckCircle size={13} weight="bold" className="mr-1 inline" /> : null}
                      {milestone.label || "Untitled milestone"}
                    </button>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <section className={`${panel} p-5`}>
        <h3 className="font-display text-[19px] text-ink">Offers received</h3>
        <p className="mt-1 text-[14px] text-muted-ink">
          Approve an offer to open the dual-signature agreement, then countersign to confirm funds.
        </p>
        {offers.length === 0 ? (
          <p className="mt-3 text-[15px] text-muted-ink">
            No offers yet. Investors who express interest appear here with their note.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {offers.map((offer) => {
              const proposal = proposals.find((item) => item.id === offer.proposalId);
              const canSign = offer.status === "approved" && !offer.agreement.farmerSignedAt;
              return (
                <div key={offer.id} className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className={`${tnum} text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink`}>
                        {offer.ref} · {formatDate(offer.createdAt)}
                      </p>
                      <p className="mt-1 text-[15px] font-semibold text-ink">
                        {userName(offer.investorId)} — {proposal?.title ?? "Proposal removed"}
                      </p>
                      <p className={`${tnum} mt-0.5 text-[14px] text-muted-ink`}>
                        {offer.amount > 0 ? formatNaira(offer.amount) : "Interest only"}
                      </p>
                    </div>
                    <StatusBadge status={offer.status} />
                  </div>

                  {offer.note ? (
                    <p className="mt-2 text-[14px] leading-relaxed text-ink">
                      <span className="font-semibold">Investor note: </span>
                      {offer.note}
                    </p>
                  ) : null}

                  {["interested", "submitted"].includes(offer.status) ? (
                    <div className="mt-3">
                      <label className="block">
                        <span className={labelCls}>Reply note (shared with the investor)</span>
                        <input
                          className={inputCls}
                          value={notes[offer.id] ?? ""}
                          onChange={(event) =>
                            setNotes((current) => ({ ...current, [offer.id]: event.target.value }))
                          }
                          placeholder="Happy to split into two tranches against milestones 1 and 2."
                        />
                      </label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={btnPrimary}
                          onClick={() => void reviewOffer(offer, "approved", notes[offer.id] ?? "")}
                        >
                          <CheckCircle size={16} weight="bold" />
                          Approve offer
                        </button>
                        <button
                          type="button"
                          className={btnGhost}
                          onClick={() => void reviewOffer(offer, "rejected", notes[offer.id] ?? "")}
                        >
                          <XCircle size={16} weight="bold" />
                          Decline
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {canSign ? (
                    <div className="mt-3">
                      <label className="block">
                        <span className={labelCls}>Agreement terms</span>
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={signingId === offer.id ? terms : ""}
                          onChange={(event) => {
                            setSigningId(offer.id);
                            setTerms(event.target.value);
                          }}
                          placeholder="Funds received in full; repayment at harvest with 25% return."
                        />
                      </label>
                      <button
                        type="button"
                        className={`${btnPrimary} mt-2`}
                        disabled={busy}
                        onClick={() => void sign(offer)}
                      >
                        <Signature size={16} weight="bold" />
                        Countersign and confirm funds received
                      </button>
                    </div>
                  ) : null}

                  {offer.status === "committed" ? (
                    <p className="mt-2 text-[13px] text-leaf-dark">
                      Committed {offer.agreement.committedAt ? `on ${formatDate(offer.agreement.committedAt)}` : ""} —
                      tick milestones above as work completes to update the investor.
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {proposals.some((item) => item.milestones.length) ? (
        <p className="flex items-center gap-1.5 text-[13px] text-muted-ink">
          <Minus size={14} weight="bold" />
          Milestone updates notify every committed investor automatically.
        </p>
      ) : null}
    </div>
  );
}