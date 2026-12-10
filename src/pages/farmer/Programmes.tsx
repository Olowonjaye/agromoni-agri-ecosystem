import { useState } from "react";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle, SealCheck, ShieldSlash, Target, Users, XCircle } from "@phosphor-icons/react";
import type { AppDB, Programme, User } from "../../types";
import { formatDate, formatNaira } from "../../types";
import { applyToProgramme, programmeEligibility, revokeConsent } from "../../lib/investing";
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

export function ProgrammesPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const published = db.programmes.filter((programme) => programme.status === "published");
  const myApps = db.programmeApps.filter((app) => app.farmerId === user.id);
  const approvedApps = myApps.filter((app) => app.status === "approved");
  const agencies = [...new Set(myApps.map((app) => app.agencyId))];

  async function apply(programme: Programme) {
    if (!consent) {
      toast.error("Tick the data-sharing consent box before applying.");
      return;
    }
    setBusy(true);
    const ok = await applyToProgramme({
      programme,
      farmer: user,
      note: note.trim(),
      snapshot: {
        name: user.businessName || user.name,
        state: user.state ?? "",
        lga: user.lga ?? "",
        crops: user.crops ?? [],
        farmSize: user.farmSize ?? 0,
        verified: user.verification === "verified",
      },
    });
    setBusy(false);
    if (ok) {
      setNote("");
      setConsent(false);
      setOpenId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open programmes" value={String(published.length)} glyph={Target} hint="Published by agencies" />
        <Stat label="My applications" value={String(myApps.length)} glyph={Users} hint="All statuses" />
        <Stat label="Approved" value={String(approvedApps.length)} glyph={CheckCircle} hint="Confirmed beneficiaries" />
        <Stat label="Agencies with consent" value={String(agencies.length)} glyph={SealCheck} hint="Revocable any time" />
      </div>

      <section className="space-y-3">
        <h3 className="font-display text-[19px] text-ink">Government programmes you can apply to</h3>
        {published.length === 0 ? (
          <div className={`${panel} p-8 text-center`}>
            <p className="font-display text-[20px] text-ink">No programmes published yet</p>
            <p className="mt-2 text-[15px] text-muted-ink">
              Verified agencies publish support, subsidy, grant and intervention programmes here.
            </p>
          </div>
        ) : (
          published.map((programme) => {
            const check = programmeEligibility(user, programme.eligibility);
            const existing = myApps.find((app) => app.programmeId === programme.id);
            return (
              <motion.article
                key={programme.id}
                whileHover={reduce ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`${panel} p-4 sm:p-5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={programme.type} />
                      {existing ? <StatusBadge status={existing.status} /> : null}
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[13px] font-semibold ${
                          check.eligible
                            ? "border-leaf/30 bg-leaf-soft text-leaf-dark"
                            : "border-amber/40 bg-amber-soft text-[#8a5510]"
                        }`}
                      >
                        {check.eligible ? "You appear eligible" : "Check the criteria"}
                      </span>
                    </div>
                    <h4 className="mt-2 font-display text-[19px] leading-snug text-ink">
                      {programme.title}
                    </h4>
                    <p className="mt-1 text-[13px] text-muted-ink">
                      {formatNaira(programme.budget)} budget · {programme.targetBeneficiaries} beneficiaries ·
                      published {formatDate(programme.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={existing ? btnGhost : check.eligible ? btnPrimary : btnGhost}
                    onClick={() => {
                      setOpenId(openId === programme.id ? null : programme.id);
                      setConsent(false);
                      setNote("");
                    }}
                  >
                    {existing ? "View application" : "Check and apply"}
                  </button>
                </div>

                <p className="mt-3 text-[15px] leading-relaxed text-muted-ink">
                  {programme.description || "No description published."}
                </p>

                <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-muted-ink">
                    {(programme.eligibility.states ?? []).length
                      ? (programme.eligibility.states ?? []).join(", ")
                      : "All states"}
                  </span>
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-muted-ink">
                    {(programme.eligibility.crops ?? []).length
                      ? (programme.eligibility.crops ?? []).join(", ")
                      : "All crops"}
                  </span>
                  {programme.eligibility.minFarmSize != null || programme.eligibility.maxFarmSize != null ? (
                    <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-muted-ink">
                      Farm size {programme.eligibility.minFarmSize ?? 0}–
                      {programme.eligibility.maxFarmSize ?? "∞"} ha
                    </span>
                  ) : null}
                </div>

                {check.reasons.length ? (
                  <ul className="mt-3 space-y-1 rounded-xl border border-amber/40 bg-amber-soft p-3">
                    {check.reasons.map((reason) => (
                      <li key={reason} className="flex gap-1.5 text-[14px] leading-relaxed text-[#8a5510]">
                        <XCircle size={15} weight="bold" className="mt-0.5 shrink-0" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {openId === programme.id ? (
                  <div className="mt-3 rounded-xl border border-line bg-canvas p-4">
                    {existing ? (
                      <div>
                        <p className={`${tnum} text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink`}>
                          Application {existing.ref} · {formatDate(existing.createdAt)}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-[15px] text-ink">
                          Status <StatusBadge status={existing.status} />
                        </p>
                        {existing.reviewerNote ? (
                          <p className="mt-2 text-[14px] text-muted-ink">
                            Agency note: {existing.reviewerNote}
                          </p>
                        ) : null}
                        <p className="mt-2 text-[13px] text-muted-ink">
                          Your shared snapshot: {existing.snapshot.state || "—"} ·{" "}
                          {existing.snapshot.farmSize ?? 0} ha ·{" "}
                          {(existing.snapshot.crops ?? []).join(", ") || "no crops listed"}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <label className="block">
                          <span className={labelCls}>Why should this agency consider you?</span>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder="2 ha under maize, 1.5 ha cassava, member of the Chikun cooperative."
                          />
                        </label>
                        <label className="mt-3 flex items-start gap-2 text-[14px] leading-relaxed text-ink">
                          <input
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 accent-leaf"
                            checked={consent}
                            onChange={(event) => setConsent(event.target.checked)}
                          />
                          I consent to sharing my name, location, registered crops and farm size with this
                          agency for this application. I can revoke it later.
                        </label>
                        <button
                          type="button"
                          className={`${btnPrimary} mt-3`}
                          disabled={busy || !consent}
                          onClick={() => void apply(programme)}
                        >
                          Submit application
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}
              </motion.article>
            );
          })
        )}
      </section>

      <section className={`${panel} p-5`}>
        <h3 className="font-display text-[19px] text-ink">My applications and data consent</h3>
        <p className="mt-1 text-[14px] text-muted-ink">
          Agencies only ever see your farm details while this consent is on record.
        </p>
        {myApps.length === 0 ? (
          <p className="mt-3 text-[15px] text-muted-ink">You have not applied to a programme yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {myApps.map((app) => {
              const programme = db.programmes.find((item) => item.id === app.programmeId);
              return (
                <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-[15px] font-semibold text-ink">
                      {programme?.title ?? "Programme removed"}
                    </p>
                    <p className={`${tnum} text-[13px] text-muted-ink`}>
                      {app.ref} · {formatDate(app.createdAt)} · consent {app.consent ? "on record" : "not recorded"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={app.status} />
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => void revokeConsent(app.agencyId)}
                    >
                      <ShieldSlash size={16} weight="bold" />
                      Revoke consent
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}