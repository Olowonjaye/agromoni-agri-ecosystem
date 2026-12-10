import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle, FileText, Funnel, SealCheck, Users, XCircle } from "@phosphor-icons/react";
import type { AppDB, ProgrammeApp, User } from "../../types";
import { formatDate, formatNaira } from "../../types";
import { reviewApplication } from "../../lib/investing";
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

export function ApplicationsPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const [programmeFilter, setProgrammeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [reportOpen, setReportOpen] = useState(false);

  const programmes = db.programmes.filter((programme) => programme.agencyId === user.id);
  const apps = db.programmeApps.filter((app) => app.agencyId === user.id);

  const filtered = useMemo(
    () =>
      apps.filter((app) => {
        if (programmeFilter !== "all" && app.programmeId !== programmeFilter) return false;
        if (statusFilter !== "all" && app.status !== statusFilter) return false;
        return true;
      }),
    [apps, programmeFilter, statusFilter],
  );

  const pending = apps.filter((app) => app.status === "pending").length;
  const approved = apps.filter((app) => app.status === "approved");
  const states = new Set(approved.map((app) => app.snapshot.state ?? "").filter(Boolean));
  const consented = new Set(apps.map((app) => app.farmerId)).size;

  async function decide(app: ProgrammeApp, status: "approved" | "rejected") {
    await reviewApplication(app, status, notes[app.id]?.trim() ?? "");
    setNotes((current) => ({ ...current, [app.id]: "" }));
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Awaiting review" value={String(pending)} glyph={Funnel} hint="Applications queue" />
        <Stat label="Approved beneficiaries" value={String(approved.length)} glyph={CheckCircle} hint="Consented farmers" />
        <Stat label="States represented" value={String(states.size)} glyph={Users} hint="Across approved farmers" />
        <Stat label="Consented farmers" value={String(consented)} glyph={SealCheck} hint="Only these records are visible" />
      </div>

      <div className={`${panel} p-4 sm:p-5`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Programme</span>
            <select
              className={inputCls}
              value={programmeFilter}
              onChange={(event) => setProgrammeFilter(event.target.value)}
            >
              <option value="all">All programmes</option>
              {programmes.map((programme) => (
                <option key={programme.id} value={programme.id}>
                  {programme.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Status</span>
            <select
              className={inputCls}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All applications</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-[13px] text-muted-ink">
          Showing {filtered.length} of {apps.length} applications. Farmer details appear only because
          every applicant shared consent with your agency.
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className={`${panel} p-8 text-center`}>
          <p className="font-display text-[20px] text-ink">Nothing in this queue</p>
          <p className="mt-2 text-[15px] text-muted-ink">
            Switch the status filter, or publish a programme so farmers can apply.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const programme = programmes.find((item) => item.id === app.programmeId);
            return (
              <motion.article
                key={app.id}
                whileHover={reduce ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`${panel} p-4 sm:p-5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className={`${tnum} text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink`}>
                      {app.ref} · applied {formatDate(app.createdAt)}
                    </p>
                    <h4 className="mt-1 font-display text-[19px] leading-snug text-ink">
                      {app.snapshot.name ?? "Consented farmer"}
                    </h4>
                    <p className="mt-1 text-[13px] text-muted-ink">
                      {programme?.title ?? "Programme removed"} ·{" "}
                      {app.snapshot.lga ? `${app.snapshot.lga}, ` : ""}
                      {app.snapshot.state ?? "Nigeria"}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>

                <dl className="mt-3 grid gap-2 border-t border-line pt-3 text-[14px] sm:grid-cols-4">
                  <div>
                    <dt className="text-[13px] text-muted-ink">Farm size</dt>
                    <dd className={`${tnum} font-semibold text-ink`}>
                      {app.snapshot.farmSize != null ? `${app.snapshot.farmSize} ha` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted-ink">Crops</dt>
                    <dd className="text-ink">{(app.snapshot.crops ?? []).join(", ") || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted-ink">Account status</dt>
                    <dd className="text-ink">{app.snapshot.verified ? "Verified" : "Unverified"}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted-ink">Consent on record</dt>
                    <dd className="text-ink">{app.consent ? "Yes" : "No"}</dd>
                  </div>
                </dl>

                {app.note ? (
                  <p className="mt-3 rounded-xl border border-line bg-canvas p-3 text-[15px] leading-relaxed text-ink">
                    <span className="font-semibold">Farmer note: </span>
                    {app.note}
                  </p>
                ) : null}

                {app.status === "pending" ? (
                  <div className="mt-3">
                    <label className="block">
                      <span className={labelCls}>Reviewer note (sent to the farmer on rejection)</span>
                      <input
                        className={inputCls}
                        value={notes[app.id] ?? ""}
                        onChange={(event) =>
                          setNotes((current) => ({ ...current, [app.id]: event.target.value }))
                        }
                        placeholder="Farm size outside the programme band, or missing CAC evidence…"
                      />
                    </label>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={btnPrimary}
                        onClick={() => void decide(app, "approved")}
                      >
                        <CheckCircle size={16} weight="bold" />
                        Approve beneficiary
                      </button>
                      <button
                        type="button"
                        className={btnGhost}
                        onClick={() => void decide(app, "rejected")}
                      >
                        <XCircle size={16} weight="bold" />
                        Reject
                      </button>
                    </div>
                  </div>
                ) : app.reviewerNote ? (
                  <p className="mt-3 text-[13px] text-muted-ink">Reviewer note: {app.reviewerNote}</p>
                ) : null}
              </motion.article>
            );
          })}
        </div>
      )}

      <div className={`${panel} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[19px] text-ink">Programme report</h3>
            <p className="mt-1 text-[14px] text-muted-ink">
              Aggregate counts only — no individual farmer record leaves this page without consent.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className={btnGhost}
              onClick={() => setReportOpen(!reportOpen)}
            >
              <FileText size={16} weight="bold" />
              {reportOpen ? "Hide report" : "Show report"}
            </button>
            {reportOpen ? (
              <button type="button" className={btnPrimary} onClick={() => window.print()}>
                Print
              </button>
            ) : null}
          </div>
        </div>

        {reportOpen ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-line text-[13px] uppercase tracking-[0.08em] text-muted-ink">
                  <th className="py-2 pr-3 font-semibold">Programme</th>
                  <th className="py-2 pr-3 font-semibold">Budget</th>
                  <th className="py-2 pr-3 font-semibold">Applications</th>
                  <th className="py-2 pr-3 font-semibold">Approved</th>
                  <th className="py-2 pr-3 font-semibold">Target</th>
                </tr>
              </thead>
              <tbody>
                {programmes.map((programme) => {
                  const rows = apps.filter((app) => app.programmeId === programme.id);
                  const passed = rows.filter((app) => app.status === "approved").length;
                  return (
                    <tr key={programme.id} className="border-b border-line/60">
                      <td className="py-2 pr-3 text-ink">{programme.title}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{formatNaira(programme.budget)}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{rows.length}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{passed}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{programme.targetBeneficiaries}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-3 text-[13px] text-muted-ink">
              Generated {formatDate(new Date().toISOString())} from live application records for{" "}
              {user.name}.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}