import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle,
  Coins,
  FileText,
  Handshake,
  SealCheck,
  Signature,
  TrendUp,
} from "@phosphor-icons/react";
import type { AppDB, User } from "../../types";
import { formatDate, formatNaira } from "../../types";
import { userName } from "../../lib/marketplace";
import { investmentReport, signAgreement, withdrawOffer } from "../../lib/investing";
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

export function PortfolioPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [terms, setTerms] = useState("");
  const [busy, setBusy] = useState(false);

  const offers = db.investmentOffers.filter((offer) => offer.investorId === user.id);
  const committed = offers.filter((offer) => offer.status === "committed");
  const committedTotal = committed.reduce((sum, offer) => sum + offer.amount, 0);
  const live = offers.filter((offer) => ["interested", "submitted", "approved"].includes(offer.status));
  const committedProposals = committed
    .map((offer) => db.investmentProposals.find((item) => item.id === offer.proposalId))
    .filter((item) => item !== undefined);
  const milestones = committedProposals.flatMap((item) => item.milestones);
  const doneMilestones = milestones.filter((item) => item.done).length;
  const weightedReturn = committed.length
    ? Math.round(
        committed.reduce((sum, offer) => {
          const proposal = db.investmentProposals.find((item) => item.id === offer.proposalId);
          return sum + (proposal?.expectedReturnPct ?? 0) * offer.amount;
        }, 0) / Math.max(1, committedTotal),
      )
    : 0;

  const open = offers.find((offer) => offer.id === openId) ?? null;
  const openProposal = open
    ? db.investmentProposals.find((item) => item.id === open.proposalId)
    : undefined;
  const report = offers.find((offer) => offer.id === reportId) ?? null;
  const reportProposal = report
    ? db.investmentProposals.find((item) => item.id === report.proposalId)
    : undefined;

  async function sign() {
    if (!open || !openProposal) return;
    setBusy(true);
    const ok = await signAgreement(open, openProposal, "investor", terms);
    setBusy(false);
    if (ok) setTerms("");
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Committed capital" value={formatNaira(committedTotal)} glyph={Coins} hint={`${committed.length} committed deals`} />
        <Stat label="Live offers" value={String(live.length)} glyph={Handshake} hint="Interest, sent and approved" />
        <Stat label="Milestones complete" value={`${doneMilestones}/${milestones.length}`} glyph={CheckCircle} hint="Reported by owners" />
        <Stat label="Weighted return" value={`${weightedReturn}%`} glyph={TrendUp} hint="Projected, per cycle" />
      </div>

      {offers.length === 0 ? (
        <div className={`${panel} p-8 text-center`}>
          <p className="font-display text-[20px] text-ink">No offers yet</p>
          <p className="mt-2 text-[15px] text-muted-ink">
            Open the Deal flow tab, review a proposal and send your first investment offer.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => {
            const proposal = db.investmentProposals.find((item) => item.id === offer.proposalId);
            const investorSigned = Boolean(offer.agreement.investorSignedAt);
            const ownerSigned = Boolean(offer.agreement.farmerSignedAt);
            const canSign = offer.status === "approved" || (offer.status === "committed" && !investorSigned);
            return (
              <motion.article
                key={offer.id}
                whileHover={reduce ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`${panel} p-4 sm:p-5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className={`${tnum} text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink`}>
                      {offer.ref} · {formatDate(offer.createdAt)}
                    </p>
                    <h3 className="mt-1 font-display text-[19px] leading-snug text-ink">
                      {proposal?.title ?? "Proposal removed"}
                    </h3>
                    <p className="mt-1 text-[13px] text-muted-ink">
                      Owner: {userName(offer.farmerId)}
                      {proposal ? ` · ${proposal.durationMonths} month term` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={offer.status} />
                    <span className={`${tnum} font-display text-[20px] text-ink`}>
                      {offer.amount > 0 ? formatNaira(offer.amount) : "Interest"}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                  <span
                    className={`rounded-full border px-2.5 py-1 font-semibold ${
                      investorSigned
                        ? "border-leaf/30 bg-leaf-soft text-leaf-dark"
                        : "border-line bg-canvas text-muted-ink"
                    }`}
                  >
                    Investor signature {investorSigned ? "in" : "pending"}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-1 font-semibold ${
                      ownerSigned
                        ? "border-leaf/30 bg-leaf-soft text-leaf-dark"
                        : "border-line bg-canvas text-muted-ink"
                    }`}
                  >
                    Owner signature {ownerSigned ? "in" : "pending"}
                  </span>
                  {offer.note ? (
                    <span className="text-muted-ink">Note on file</span>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {canSign ? (
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => setOpenId(openId === offer.id ? null : offer.id)}
                    >
                      <Signature size={16} weight="bold" />
                      {investorSigned ? "Review agreement" : "Sign agreement"}
                    </button>
                  ) : null}
                  {["interested", "submitted"].includes(offer.status) ? (
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => void withdrawOffer(offer)}
                    >
                      Withdraw offer
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setReportId(reportId === offer.id ? null : offer.id)}
                  >
                    <FileText size={16} weight="bold" />
                    Investment report
                  </button>
                </div>

                {openId === offer.id && canSign ? (
                  <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
                    <h4 className="font-display text-[17px] text-ink">Dual-signature agreement</h4>
                    <p className="mt-1 text-[14px] text-muted-ink">
                      Both parties sign before funds are treated as committed. The owner countersigns
                      and confirms receipt on their side.
                    </p>
                    <label className="mt-3 block">
                      <span className={labelCls}>Agreement terms</span>
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={terms}
                        onChange={(event) => setTerms(event.target.value)}
                        placeholder={
                          proposal
                            ? `₦${Math.round(offer.amount).toLocaleString("en-NG")} invested in ${proposal.title}, released against ${proposal.milestones.length} milestones over ${proposal.durationMonths} months.`
                            : "Describe the commitment terms."
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className={`${btnPrimary} mt-3`}
                      disabled={busy}
                      onClick={() => void sign()}
                    >
                      <SealCheck size={16} weight="bold" />
                      Sign as investor
                    </button>
                  </div>
                ) : null}

                {reportId === offer.id ? (
                  <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-[17px] text-ink">Investment report</h4>
                      <button
                        type="button"
                        className={btnGhost}
                        onClick={() => window.print()}
                      >
                        Print report
                      </button>
                    </div>
                    <dl className="mt-3 divide-y divide-line">
                      {investmentReport(
                        offer,
                        db.investmentProposals.find((item) => item.id === offer.proposalId),
                        userName(offer.farmerId),
                        userName(offer.investorId),
                      ).map((row) => (
                        <div key={row.label} className="flex flex-wrap justify-between gap-2 py-2">
                          <dt className="text-[14px] text-muted-ink">{row.label}</dt>
                          <dd className="text-[14px] font-semibold capitalize text-ink">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                    {offer.history.length ? (
                      <ol className="mt-3 space-y-1 border-t border-line pt-3">
                        {offer.history.map((entry, index) => (
                          <li key={`${entry.at}-${index}`} className="text-[13px] text-muted-ink">
                            {formatDate(entry.at)} · {entry.status} by {entry.by}
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </div>
                ) : null}
              </motion.article>
            );
          })}
        </div>
      )}

      {report && reportProposal ? (
        <p className="text-[13px] text-muted-ink">
          Report generated for {reportProposal.title} — figures reflect what the owner has published,
          not audited accounts.
        </p>
      ) : null}

      {committedProposals.length ? (
        <section className={`${panel} p-5`}>
          <h3 className="font-display text-[19px] text-ink">Milestone monitoring</h3>
          <p className="mt-1 text-[14px] text-muted-ink">
            Owners tick milestones as work completes; every update notifies you.
          </p>
          <div className="mt-4 space-y-4">
            {committedProposals.map((proposal) => (
              <div key={proposal.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[15px] font-semibold text-ink">{proposal.title}</p>
                  <p className={`${tnum} text-[13px] text-muted-ink`}>
                    {proposal.milestones.filter((item) => item.done).length}/
                    {proposal.milestones.length} complete
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {proposal.milestones.map((milestone) => (
                    <span
                      key={milestone.id}
                      className={`rounded-full border px-2.5 py-1 text-[13px] font-semibold ${
                        milestone.done
                          ? "border-leaf/30 bg-leaf-soft text-leaf-dark"
                          : "border-line bg-canvas text-muted-ink"
                      }`}
                    >
                      {milestone.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}