// Phase 2 — shared dashboard panels reused across all nine role dashboards.
// Every panel composes the existing design primitives (panel, Stat, Field,
// StatusBadge, btnPrimary/btnGhost) so no new visual language is introduced.
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  CheckCircle,
  Coins,
  EnvelopeSimple,
  FileText,
  MagnifyingGlass,
  MapPin,
  Plant,
  Receipt,
  ShieldCheck,
  Storefront,
  TrendUp,
  Truck,
  UserCircle,
  Users,
  Wallet,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { User } from "../../types";
import { ROLE_LABEL, formatDate, formatNaira } from "../../types";
import { useStore } from "../../lib/store";
import { markAllNotificationsRead, markNotificationRead } from "../../lib/marketplace";
import type { ReportRow, StatItem } from "../../lib/overview";
import { roleReports } from "../../lib/overview";
import {
  Avatar,
  EmptyState,
  Field,
  SectionKicker,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
  tnum,
} from "../Shell";
import { SecurityPanel } from "../SecurityPanel";

const easeOut = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */
const GLYPHS: Icon[] = [TrendUp, Storefront, Wallet, Receipt, Coins, Truck, Plant, Users, ShieldCheck];

export function OverviewPanel({
  user,
  stats,
  onNavigate,
  quickLinks,
  extra,
}: {
  user: User;
  stats: StatItem[];
  onNavigate: (tabId: string) => void;
  quickLinks?: { id: string; label: string; icon: Icon }[];
  extra?: React.ReactNode;
}) {
  const { db } = useStore();
  const reduce = useReducedMotion();
  const recent = db.notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-4">
            <Avatar name={user.organization || user.businessName || user.name} size={52} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {user.organization || user.businessName || user.name}
                </h2>
                <StatusBadge status={user.verification} />
              </div>
              <p className="mt-1 text-sm text-muted-ink">
                {ROLE_LABEL[user.role]} · {user.state ? `${user.state}, ` : ""}Nigeria
              </p>
            </div>
          </div>
          {quickLinks?.length ? (
            <div className="flex flex-wrap gap-2">
              {quickLinks.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  className={link.id === quickLinks[0].id ? btnPrimary : btnGhost}
                  onClick={() => onNavigate(link.id)}
                >
                  <link.icon size={16} weight="bold" /> {link.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={reduce ? undefined : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: easeOut, delay: reduce ? 0 : i * 0.03 }}
          >
            <Stat label={stat.label} value={stat.value} hint={stat.hint} glyph={GLYPHS[i % GLYPHS.length]} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={`${panel} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <h3 className="font-display text-lg font-semibold text-ink">Recent activity</h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-leaf-dark hover:underline"
              onClick={() => onNavigate("notifications")}
            >
              All alerts <ArrowRight size={14} weight="bold" />
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState glyph={Bell} title="No alerts yet" description="Order, booking and message activity will show up here." />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((n) => (
                <li key={n.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-leaf"}`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{n.title}</p>
                    <p className="text-[13px] text-muted-ink">{n.body}</p>
                    <p className="mt-0.5 text-[12px] text-muted-ink">{formatDate(n.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {extra ?? (
          <section className={`${panel} overflow-hidden`}>
            <div className="border-b border-line px-4 py-3 sm:px-5">
              <h3 className="font-display text-lg font-semibold text-ink">Latest transactions</h3>
              <p className="text-[13px] text-muted-ink">Most recent records across your marketplace activity.</p>
            </div>
            <RecentTransactions user={user} />
          </section>
        )}
      </div>
    </div>
  );
}

function RecentTransactions({ user }: { user: User }) {
  const { db } = useStore();
  const rows = useMemo(() => roleReports(db, user).slice(0, 5), [db, user]);
  if (!rows.length) {
    return (
      <div className="p-4 sm:p-5">
        <EmptyState glyph={Receipt} title="No transactions yet" description="Orders, bookings and offers will appear here as they happen." />
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{r.title}</p>
            <p className="text-[13px] text-muted-ink">
              <span className="font-mono">{r.ref}</span> · {r.counterparty}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-sm font-semibold text-ink">{formatNaira(r.amount)}</span>
            <StatusBadge status={r.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */
export function NotificationsPanel({ user }: { user: User }) {
  const { db } = useStore();
  const items = useMemo(
    () =>
      db.notifications
        .filter((n) => n.userId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.notifications, user.id],
  );
  const unread = items.filter((n) => !n.read);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">Notifications</h3>
          <p className="text-[13px] text-muted-ink">
            {unread.length} unread of {items.length} total.
          </p>
        </div>
        {unread.length ? (
          <button
            type="button"
            className={btnGhost}
            onClick={() => void markAllNotificationsRead(unread.map((n) => n.id))}
          >
            <CheckCircle size={16} weight="bold" /> Mark all read
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState glyph={Bell} title="Nothing here yet" description="Alerts about orders, bookings, loans and messages will collect here." />
      ) : (
        <ul className={`${panel} divide-y divide-line overflow-hidden`}>
          {items.map((n) => (
            <li key={n.id} className={`flex items-start gap-3 px-4 py-3 sm:px-5 ${n.read ? "" : "bg-leaf-soft/40"}`}>
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-leaf"}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{n.title}</p>
                <p className="text-[13px] text-muted-ink">{n.body}</p>
                <p className="mt-0.5 text-[12px] text-muted-ink">{formatDate(n.createdAt)}</p>
              </div>
              {!n.read ? (
                <button
                  type="button"
                  onClick={() => void markNotificationRead(n.id)}
                  className="shrink-0 text-[13px] font-semibold text-leaf-dark hover:underline"
                >
                  Mark read
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */
export function SettingsPanel({ user }: { user: User }) {
  return (
    <div className="space-y-6">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Account" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Your account</h2>
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <InfoRow label="Role" value={ROLE_LABEL[user.role]} />
          <InfoRow label="Verification" value={<StatusBadge status={user.verification} />} />
          <InfoRow label="Member since" value={formatDate(user.createdAt)} />
          <InfoRow label="Location" value={user.state ? `${user.lga ? `${user.lga}, ` : ""}${user.state}` : "—"} />
        </dl>
      </section>
      <section className="space-y-3">
        <SectionKicker index="02" label="Security" />
        <SecurityPanel user={user} />
      </section>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-canvas/50 px-3 py-2">
      <dt className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">{label}</dt>
      <dd className="mt-1 text-base font-semibold text-ink">{value}</dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Records / Reports (generic table)                                   */
/* ------------------------------------------------------------------ */
export function RecordsPanel({
  title,
  subtitle,
  rows,
  empty,
}: {
  title: string;
  subtitle?: string;
  rows: ReportRow[];
  empty?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"date" | "amount">("date");
  const [dir, setDir] = useState<"desc" | "asc">("desc");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? rows.filter((r) => `${r.title} ${r.ref} ${r.counterparty} ${r.status}`.toLowerCase().includes(q))
      : rows.slice();
    list.sort((a, b) => {
      const cmp = sort === "date" ? a.at.localeCompare(b.at) : a.amount - b.amount;
      return dir === "desc" ? -cmp : cmp;
    });
    return list;
  }, [rows, query, sort, dir]);

  const total = filtered.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
          {subtitle ? <p className="text-[13px] text-muted-ink">{subtitle}</p> : null}
        </div>
        <p className="text-sm font-semibold text-ink">
          <span className="text-muted-ink">Total in view:</span> {formatNaira(total)}
        </p>
      </div>

      <div className={`${panel} flex flex-wrap items-center gap-3 p-3`}>
        <div className="relative min-w-[200px] flex-1">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-ink" />
          <input
            className={`${inputCls} pl-9`}
            placeholder="Search reference, item or counterparty"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search records"
          />
        </div>
        <div className="flex items-center gap-2">
          <Field label="Sort" htmlFor="rec-sort">
            <select
              id="rec-sort"
              className={inputCls}
              value={sort}
              onChange={(e) => setSort(e.target.value as "date" | "amount")}
            >
              <option value="date">Date</option>
              <option value="amount">Amount</option>
            </select>
          </Field>
          <button
            type="button"
            className={btnGhost}
            onClick={() => setDir((d) => (d === "desc" ? "asc" : "desc"))}
          >
            {dir === "desc" ? "Newest" : "Oldest"}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        empty ?? <EmptyState glyph={FileText} title="No records" description="Nothing matches this view yet." />
      ) : (
        <div className={`${panel} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas/60 text-[13px] uppercase tracking-[0.06em] text-muted-ink">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Reference</th>
                  <th className="px-4 py-2.5 font-semibold">Item</th>
                  <th className="px-4 py-2.5 font-semibold">Counterparty</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-canvas/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[13px] text-muted-ink">{r.ref}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{r.title}</td>
                    <td className="px-4 py-3 text-muted-ink">{r.counterparty}</td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold text-ink ${tnum}`}>{formatNaira(r.amount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={r.status} />
                        <StatusBadge status={r.payment} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[13px] text-muted-ink">{formatDate(r.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Farmer directory (lender / buyer / government discovery)            */
/* ------------------------------------------------------------------ */
export function FarmerDirectoryPanel({ user }: { user: User }) {
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [state, setState] = useState("all");
  const [crop, setCrop] = useState("all");

  const farmers = db.users.filter((u) => u.role === "farmer");
  const states = Array.from(new Set(farmers.map((f) => f.state).filter(Boolean))) as string[];
  const crops = Array.from(new Set(farmers.flatMap((f) => f.crops ?? [])));

  // Government sees full detail only for farmers who granted a data-sharing
  // consent; otherwise just public profile fields (RLS already restricts rows).
  const consented =
    user.role === "government" ? new Set(db.farmerConsents.filter((c) => c.agencyId === user.id).map((c) => c.farmerId)) : null;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return farmers
      .filter((f) => (state === "all" ? true : f.state === state))
      .filter((f) => (crop === "all" ? true : (f.crops ?? []).includes(crop)))
      .filter((f) => (q ? `${f.name} ${f.organization ?? ""} ${f.state ?? ""}`.toLowerCase().includes(q) : true))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [farmers, query, state, crop]);

  return (
    <div className="space-y-4">
      <div className={`${panel} grid grid-cols-1 gap-3 p-4 sm:grid-cols-3`}>
        <div className="relative">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-ink" />
          <input
            className={`${inputCls} pl-9`}
            placeholder="Search farmers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search farmers"
          />
        </div>
        <Field label="State" htmlFor="dir-state">
          <select id="dir-state" className={inputCls} value={state} onChange={(e) => setState(e.target.value)}>
            <option value="all">All states</option>
            {states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Crop" htmlFor="dir-crop">
          <select id="dir-crop" className={inputCls} value={crop} onChange={(e) => setCrop(e.target.value)}>
            <option value="all">All crops</option>
            {crops.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>

      <p className="text-[13px] text-muted-ink">{rows.length} farmer(s) in view.</p>

      {rows.length === 0 ? (
        <EmptyState glyph={Users} title="No farmers match" description="Adjust the filters to widen the directory." />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((f) => {
            const farmCount = db.farms.filter((x) => x.farmerId === f.id).length;
            const hectares = db.farms.filter((x) => x.farmerId === f.id).reduce((s, x) => s + x.sizeHectares, 0);
            const locked = consented ? !consented.has(f.id) : false;
            return (
              <article key={f.id} className={`${panel} p-4`}>
                <div className="flex items-start gap-3">
                  <Avatar name={f.organization || f.name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{f.organization || f.name}</p>
                    <p className="truncate text-[13px] text-muted-ink">
                      <MapPin size={13} weight="bold" className="mr-1 inline" />
                      {f.lga ? `${f.lga}, ` : ""}{f.state ?? "Nigeria"}
                    </p>
                  </div>
                  <StatusBadge status={f.verification} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                  <div>
                    <dt className="text-muted-ink">Farms</dt>
                    <dd className={`font-semibold text-ink ${tnum}`}>{locked ? "—" : farmCount}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-ink">Area</dt>
                    <dd className={`font-semibold text-ink ${tnum}`}>{locked ? "—" : `${hectares.toLocaleString("en-NG")} ha`}</dd>
                  </div>
                </dl>
                {f.crops?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {f.crops.slice(0, 4).map((c) => (
                      <span key={c} className="rounded-full bg-leaf-soft px-2 py-0.5 text-[12px] font-semibold text-leaf-dark">{c}</span>
                    ))}
                  </div>
                ) : null}
                {locked ? (
                  <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-soft px-2.5 py-1.5 text-[12px] font-semibold text-[#8a5510]">
                    <ShieldCheck size={14} weight="bold" /> Consent required for detailed records
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const overviewIcons = { EnvelopeSimple, UserCircle };
