import { ShieldCheck } from "@phosphor-icons/react";
import type { AppDB, AuditEvent } from "../types";
import { formatDate } from "../types";
import { SectionKicker, panel } from "../components/Shell";

const AUDIT_LABEL: Record<string, string> = {
  signup: "Sign-up",
  verified: "Verified",
  verify_failed: "Verify failed",
  signin: "Sign-in",
  signin_failed: "Failed sign-in",
  lockout: "Lockout",
  password_reset: "Password reset",
  reset_failed: "Reset failed",
  password_changed: "Password changed",
};

const AUDIT_TONE: Record<string, string> = {
  signup: "border-leaf/30 bg-leaf-soft text-leaf-dark",
  verified: "border-leaf/30 bg-leaf-soft text-leaf-dark",
  password_changed: "border-leaf/30 bg-leaf-soft text-leaf-dark",
  signin: "border-line bg-canvas text-muted-ink",
  password_reset: "border-amber/40 bg-amber-soft text-[#8a5510]",
  signin_failed: "border-amber/40 bg-amber-soft text-[#8a5510]",
  verify_failed: "border-amber/40 bg-amber-soft text-[#8a5510]",
  reset_failed: "border-amber/40 bg-amber-soft text-[#8a5510]",
  lockout: "border-[#a32a1e]/30 bg-[#fbeae8] text-[#a32a1e]",
};

function stamp(event: AuditEvent): string {
  const date = new Date(event.at);
  if (Number.isNaN(date.getTime())) return event.at;
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${formatDate(event.at)} · ${time}`;
}

export function SecurityLogPanel({ db }: { db: AppDB }) {
  const events = (db.audit ?? []).slice(0, 20);

  return (
    <div className="grid gap-4">
      <SectionKicker index="01" label={`${events.length} recent events`} />
      <section className={`${panel} p-5`}>
        <h2 className="font-display text-2xl font-semibold tracking-tight">Security activity</h2>
        <p className="mt-1 max-w-2xl text-base text-muted-ink">
          Sign-ins, verification attempts, lockouts and password changes recorded in this browser.
          The log keeps the latest 200 events.
        </p>
        <ul className="mt-4 grid gap-2">
          {events.map((event) => (
            <li key={event.id} className="rounded-lg border border-line px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-semibold ${
                    AUDIT_TONE[event.kind] ?? "border-line bg-canvas text-muted-ink"
                  }`}
                >
                  <ShieldCheck size={14} weight="bold" />
                  {AUDIT_LABEL[event.kind] ?? event.kind}
                </span>
                <span className="text-[13px] text-muted-ink [font-variant-numeric:tabular-nums]">
                  {stamp(event)}
                </span>
              </div>
              <p className="mt-1 text-base text-ink">{event.detail}</p>
              <p className="truncate text-[13px] text-muted-ink">{event.email}</p>
            </li>
          ))}
        </ul>
        {!events.length ? (
          <p className="mt-4 rounded-lg border border-dashed border-line px-4 py-6 text-center text-base text-muted-ink">
            No security events yet.
          </p>
        ) : null}
      </section>
    </div>
  );
}