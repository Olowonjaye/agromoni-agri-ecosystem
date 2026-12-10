import type { ReactNode } from "react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  CheckCircle,
  Clock,
  Info,
  Leaf,
  ShieldCheck,
  SignOut,
  Truck,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import type { User } from "../types";
import { ROLE_LABEL } from "../types";
import { signOut } from "../lib/store";

export const panel = "rounded-2xl border border-line bg-surface";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-leaf px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-leaf-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-leaf/40 hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf";
export const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none transition placeholder:text-muted-ink/60 focus:border-leaf focus:ring-2 focus:ring-leaf/20";
export const labelCls = "mb-1.5 block text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink";
export const tnum = "font-variant-numeric tabular-nums [font-variant-numeric:tabular-nums]";

export interface NavTab {
  id: string;
  label: string;
  icon: PhosphorIcon;
}

export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-leaf text-white">
        <Leaf size={20} weight="fill" />
      </span>
      <div className="leading-tight">
        <p className={`font-display text-xl font-semibold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
          Agromoni
        </p>
        <p className={`text-[11px] uppercase tracking-[0.12em] max-w-[180px] leading-snug ${dark ? "text-white/70" : "text-muted-ink"}`}>
          Integrated Digital Agricultural Ecosystem
        </p>
      </div>
    </div>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-leaf-soft font-semibold text-leaf"
      style={{ width: size, height: size, fontSize: size / 2.8 }}
    >
      {initials || "A"}
    </span>
  );
}

const STATUS_STYLES: Record<string, { label: string; className: string; Glyph: PhosphorIcon }> = {
  interested: { label: "Interest shown", className: "border-line bg-canvas text-muted-ink", Glyph: Info },
  submitted: { label: "Offer sent", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  committed: { label: "Agreement signed", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: ShieldCheck },
  withdrawn: { label: "Withdrawn", className: "border-line bg-canvas text-muted-ink", Glyph: XCircle },
  open: { label: "Open for funding", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  funded: { label: "Fully funded", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  closed: { label: "Closed", className: "border-line bg-canvas text-muted-ink", Glyph: XCircle },
  draft: { label: "Draft", className: "border-line bg-canvas text-muted-ink", Glyph: Clock },
  published: { label: "Published", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  support: { label: "Input support", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: Info },
  subsidy: { label: "Subsidy", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  grant: { label: "Grant", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: ShieldCheck },
  intervention: { label: "Intervention", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: WarningCircle },
  verified: { label: "Verified", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: ShieldCheck },
  pending: { label: "Pending review", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  unverified: { label: "Unverified", className: "border-line bg-canvas text-muted-ink", Glyph: WarningCircle },
  available: { label: "Available", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  sold: { label: "Sold", className: "border-line bg-canvas text-muted-ink", Glyph: XCircle },
  enquiry: { label: "Enquiry", className: "border-line bg-canvas text-muted-ink", Glyph: Info },
  quoted: { label: "Quoted", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  negotiating: { label: "Negotiating", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  ordered: { label: "Ordered", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  delivered: { label: "Delivered", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  reviewed: { label: "Reviewed", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  info_requested: { label: "Info requested", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Info },
  approved: { label: "Approved", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  rejected: { label: "Rejected", className: "border-[#a32a1e]/30 bg-[#fbeae8] text-[#a32a1e]", Glyph: XCircle },
  disbursed: { label: "Disbursed", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  repaying: { label: "Repaying", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  suspended: { label: "Suspended", className: "border-[#a32a1e]/30 bg-[#fbeae8] text-[#a32a1e]", Glyph: XCircle },
  waitlisted: { label: "Waitlisted", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  placed: { label: "Placed", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  confirmed: { label: "Confirmed", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  processing: { label: "Processing", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  dispatched: { label: "Dispatched", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Truck },
  completed: { label: "Completed", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  cancelled: { label: "Cancelled", className: "border-line bg-canvas text-muted-ink", Glyph: XCircle },
  requested: { label: "Requested", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  accepted: { label: "Accepted", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  in_transit: { label: "In transit", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Truck },
  stored: { label: "In storage", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  checked_out: { label: "Checked out", className: "border-line bg-canvas text-muted-ink", Glyph: CheckCircle },
  paid: { label: "Paid", className: "border-leaf/30 bg-leaf-soft text-leaf-dark", Glyph: CheckCircle },
  unpaid: { label: "Unpaid", className: "border-amber/40 bg-amber-soft text-[#8a5510]", Glyph: Clock },
  refunded: { label: "Refunded", className: "border-line bg-canvas text-muted-ink", Glyph: Info },
};

export function StatusBadge({ status }: { status: string }) {
  const entry = STATUS_STYLES[status] ?? {
    label: status,
    className: "border-line bg-canvas text-muted-ink",
    Glyph: Info,
  };
  const Glyph = entry.Glyph;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-semibold ${entry.className}`}
    >
      <Glyph size={14} weight="bold" />
      {entry.label}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
  glyph: Glyph,
}: {
  label: string;
  value: string;
  hint?: string;
  glyph?: PhosphorIcon;
}) {
  return (
    <div className={`${panel} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">{label}</p>
        {Glyph ? <Glyph size={20} weight="duotone" className="text-leaf" /> : null}
      </div>
      <p className="mt-2 font-display text-[26px] leading-tight tracking-tight text-ink sm:text-[30px] [font-variant-numeric:tabular-nums]">
        {value}
      </p>
      {hint ? <p className="mt-1 text-[13px] text-muted-ink">{hint}</p> : null}
    </div>
  );
}

export function SectionKicker({ index, label }: { index: string; label: string }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-amber">
      <span className="text-muted-ink">{index}</span>
      <span className="h-px w-6 bg-amber/50" aria-hidden="true" />
      {label}
    </p>
  );
}

export function EmptyState({
  title,
  description,
  glyph: Glyph = Leaf,
  action,
}: {
  title: string;
  description: string;
  glyph?: PhosphorIcon;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-leaf-soft text-leaf">
        <Glyph size={22} weight="duotone" />
      </span>
      <p className="mt-3 font-display text-lg font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-base text-muted-ink">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className={labelCls} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 text-[13px] text-muted-ink">{hint}</p> : null}
    </div>
  );
}

interface ShellProps {
  user: User;
  tabs: NavTab[];
  active: string;
  onChange: (id: string) => void;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function Shell({ user, tabs, active, onChange, title, subtitle, action, children }: ShellProps) {
  const nav = (compact: boolean) => (
    <div className={compact ? "flex gap-1 overflow-x-auto px-3 pb-2" : "flex flex-col gap-1 px-3"}>
      {tabs.map((tab) => {
        const Glyph = tab.icon;
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
              isActive
                ? "bg-leaf text-white shadow-sm"
                : "text-muted-ink hover:bg-canvas hover:text-ink"
            }`}
          >
            <Glyph size={18} weight={isActive ? "fill" : "regular"} />
            <span className="whitespace-nowrap">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-[1560px] flex-col lg:flex-row">
        <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-[268px] lg:shrink-0 lg:flex lg:flex-col lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6 lg:px-5 lg:py-6">
            <Brand />
            <div className="flex items-center gap-2 lg:hidden">
              <StatusBadge status={user.verification} />
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink transition hover:border-leaf/40 hover:bg-canvas"
              >
                <SignOut size={18} />
              </button>
            </div>
          </div>
          <div className="lg:hidden">{nav(true)}</div>
          <div className="hidden lg:mt-2 lg:block lg:flex-1">{nav(false)}</div>
          <div className="hidden border-t border-line px-4 py-4 lg:block">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} size={38} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                <p className="truncate text-[13px] text-muted-ink">{ROLE_LABEL[user.role]}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <StatusBadge status={user.verification} />
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-ink transition hover:text-[#a32a1e]"
              >
                <SignOut size={16} /> Sign out
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="px-5 pb-3 pt-6 sm:px-8 sm:pt-8">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-muted-ink">
              {ROLE_LABEL[user.role]}
            </p>
            <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
              <h1 className="font-display text-[30px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[38px]">
                {title}
              </h1>
              {action}
            </div>
            {subtitle ? <p className="mt-2 max-w-2xl text-base text-muted-ink">{subtitle}</p> : null}
          </div>
          <div className="px-5 pb-16 sm:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}