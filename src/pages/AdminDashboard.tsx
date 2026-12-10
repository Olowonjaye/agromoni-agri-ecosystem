import { useState } from "react";
import {
  CheckCircle,
  Clock,
  Plant,
  Prohibit,
  ShieldCheck,
  Storefront,
  Users,
  Wallet,
  Bell,
  EnvelopeSimple,
  Gear,
  Receipt,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import { toast } from "sonner";
import type { AppDB, Role, User } from "../types";
import { DEFERRED_ROLES, ROLE_LABEL, formatDate, formatNaira } from "../types";
import { setSuspended, setVerification, useStore } from "../lib/store";
import {
  Avatar,
  EmptyState,
  Field,
  SectionKicker,
  Shell,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { SecurityLogPanel } from "./SecurityLog";
import { InboxPanel } from "../components/Inbox";
import { NotificationsPanel, RecordsPanel, SettingsPanel } from "../components/dashboard/SharedPanels";
import { roleReports } from "../lib/overview";

const TABS: NavTab[] = [
  { id: "overview", label: "Platform", icon: Storefront },
  { id: "users", label: "Users", icon: Users },
  { id: "verify", label: "Verification", icon: CheckCircle },
  { id: "waitlist", label: "Waitlist", icon: Clock },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "services", label: "Services", icon: Storefront },
  { id: "transactions", label: "Ledger", icon: Receipt },
  { id: "messages", label: "Messages", icon: EnvelopeSimple },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  services: {
    title: "Service transactions",
    subtitle: "Input orders, haulage bookings and storage contracts across every provider.",
  },
  overview: {
    title: "Platform overview",
    subtitle: "Accounts, marketplace activity and credit volume across Agromoni.",
  },
  users: {
    title: "User directory",
    subtitle: "Search every account, verify farms and suspend bad actors.",
  },
  verify: {
    title: "Verification queue",
    subtitle: "Accounts waiting on a manual check before the badge is granted.",
  },
  waitlist: {
    title: "Deferred role waitlist",
    subtitle: "Registrations from dashboards still in build.",
  },
  security: {
    title: "Security activity",
    subtitle: "Sign-ins, verification attempts, lockouts and password changes on this browser.",
  },
  transactions: {
    title: "Platform ledger",
    subtitle: "Every order, booking and loan transaction across all stakeholders.",
  },
  messages: {
    title: "Messages",
    subtitle: "Platform-wide conversations between stakeholders.",
  },
  connections: { title: "Connections", subtitle: "Platform-wide relationship groups built from shared records." },
  notifications: {
    title: "Notifications",
    subtitle: "System and account alerts.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function AdminDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("overview");
  const heading = HEADINGS[tab] ?? HEADINGS.overview;

  return (
    <Shell
      user={user}
      tabs={TABS}
      active={tab}
      onChange={setTab}
      title={heading.title}
      subtitle={heading.subtitle}
    >
      {tab === "overview" ? <OverviewPanel db={db} /> : null}
      {tab === "users" ? <UsersPanel db={db} /> : null}
      {tab === "verify" ? <VerifyPanel db={db} /> : null}
      {tab === "waitlist" ? <WaitlistPanel db={db} /> : null}
      {tab === "security" ? <SecurityLogPanel db={db} /> : null}
      {tab === "services" ? <ServicesPanel db={db} /> : null}
      {tab === "transactions" ? (
        <RecordsPanel
          title="Platform transaction ledger"
          subtitle="All orders, input purchases, bookings, loans and offers across Agromoni."
          rows={roleReports(db, user)}
        />
      ) : null}
      {tab === "messages" ? <InboxPanel user={user} /> : null}
      {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("messages")} /> : null}
      {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
      {tab === "settings" ? <SettingsPanel user={user} /> : null}
    </Shell>
  );
}

function ServicesPanel({ db }: { db: AppDB }) {
  const inputValue = db.inputOrders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const tripValue = db.transportBookings
    .filter((booking) => booking.status !== "cancelled")
    .reduce((sum, booking) => sum + (booking.quotedPrice ?? 0), 0);
  const storageValue = db.storageBookings
    .filter((booking) => booking.status !== "cancelled")
    .reduce((sum, booking) => sum + booking.total, 0);

  const groups = [
    {
      label: "Input orders",
      value: inputValue,
      rows: db.inputOrders.map((order) => ({
        id: order.id,
        ref: order.ref,
        title: `${order.qty} × ${order.productName}`,
        who: `${order.supplierId === order.customerId ? "Supplier" : "Supplier ↔ farmer"}`,
        total: order.total,
        status: order.status,
        payment: order.paymentStatus,
        at: order.createdAt,
      })),
    },
    {
      label: "Haulage bookings",
      value: tripValue,
      rows: db.transportBookings.map((booking) => ({
        id: booking.id,
        ref: booking.ref,
        title: `${booking.pickup} → ${booking.dropoff}`,
        who: `${booking.weightKg.toLocaleString("en-NG")} kg cargo`,
        total: booking.quotedPrice ?? 0,
        status: booking.status,
        payment: booking.paymentStatus,
        at: booking.createdAt,
      })),
    },
    {
      label: "Storage bookings",
      value: storageValue,
      rows: db.storageBookings.map((booking) => ({
        id: booking.id,
        ref: booking.ref,
        title: `${booking.tonnes} t of ${booking.crop}`,
        who: `${booking.months} months reserved`,
        total: booking.total,
        status: booking.status,
        payment: booking.paymentStatus,
        at: booking.createdAt,
      })),
    },
  ];

  return (
    <div className="grid gap-6">
      <SectionKicker index="01" label="Provider transaction ledger" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {groups.map((group) => (
          <div key={group.label} className={`${panel} p-4`}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">{group.label}</p>
            <p className="mt-1 font-display text-xl font-semibold text-ink">{formatNaira(group.value)}</p>
            <p className="mt-1 text-[13px] text-muted-ink">{group.rows.length} records on the ledger</p>
          </div>
        ))}
      </div>

      {groups.map((group) => (
        <section key={group.label} className={`${panel} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <h3 className="font-display text-lg font-semibold text-ink">{group.label}</h3>
            <span className="text-[13px] font-semibold text-muted-ink">{group.rows.length}</span>
          </div>
          {group.rows.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                glyph={Storefront}
                title="Nothing recorded yet"
                description="Transactions appear here as soon as farmers order from a verified provider."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {group.rows.slice(0, 8).map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{row.title}</p>
                    <p className="text-[13px] text-muted-ink">
                      <span className="font-mono">{row.ref}</span> · {row.who} · {formatDate(row.at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{formatNaira(row.total)}</span>
                    <StatusBadge status={row.status} />
                    <StatusBadge status={row.payment} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function OverviewPanel({ db }: { db: AppDB }) {
  const verified = db.users.filter((item) => item.verification === "verified").length;
  const pending = db.users.filter((item) => item.verification === "pending").length;
  const gmv = db.orders
    .filter((item) => ["delivered", "reviewed"].includes(item.status))
    .reduce((sum, item) => sum + item.qtyKg * (item.agreedPrice ?? item.offeredPrice), 0);
  const credit = db.loanApps.reduce((sum, item) => sum + (item.disbursedAmount ?? 0), 0);
  const crops = Array.from(new Set(db.listings.map((item) => item.crop)));

  const roleRows = (Object.keys(ROLE_LABEL) as Role[]).map((role) => ({
    role,
    count: db.users.filter((item) => item.role === role).length,
  }));

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Accounts"
          value={String(db.users.length)}
          hint={`${verified} verified · ${pending} pending`}
          glyph={Users}
        />
        <Stat
          label="Listings"
          value={String(db.listings.length)}
          hint={`${crops.length} crop categories active`}
          glyph={Plant}
        />
        <Stat
          label="Traded value"
          value={formatNaira(gmv)}
          hint="Delivered and reviewed orders"
          glyph={Storefront}
        />
        <Stat
          label="Credit disbursed"
          value={formatNaira(credit)}
          hint={`${db.loanApps.length} applications on record`}
          glyph={Wallet}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className={`${panel} p-5`}>
          <SectionKicker index="01" label="Role mix" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">Who is on the platform</h2>
          <ul className="mt-4 space-y-2.5">
            {roleRows.map((row) => {
              const deferred = DEFERRED_ROLES.includes(row.role);
              return (
                <li key={row.role} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-base text-ink">
                    {ROLE_LABEL[row.role]}
                    {deferred ? (
                      <span className="rounded-md bg-amber-soft px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8a5510]">
                        Deferred
                      </span>
                    ) : null}
                  </span>
                  <span className="font-semibold text-ink [font-variant-numeric:tabular-nums]">
                    {row.count}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={`${panel} p-5`}>
          <SectionKicker index="02" label="Marketplace" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">Recent orders</h2>
          <ul className="mt-4 space-y-2">
            {db.orders.slice(0, 5).map((order) => {
              const buyer = db.users.find((item) => item.id === order.buyerId);
              const farmer = db.users.find((item) => item.id === order.farmerId);
              return (
                <li key={order.id} className="rounded-lg border border-line px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {order.crop} · {order.qtyKg.toLocaleString("en-NG")} kg
                    </p>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-[13px] text-muted-ink">
                    {buyer?.organization ?? buyer?.name} ← {farmer?.name} ·{" "}
                    {formatNaira(order.agreedPrice ?? order.offeredPrice)}/kg
                  </p>
                </li>
              );
            })}
            {!db.orders.length ? (
              <li className="text-base text-muted-ink">No orders have been placed yet.</li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
}

function UsersPanel({ db }: { db: AppDB }) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"all" | Role>("all");

  const users = db.users
    .filter((item) => role === "all" || item.role === role)
    .filter((item) =>
      !query ? true : `${item.name} ${item.email}`.toLowerCase().includes(query.toLowerCase()),
    );

  return (
    <div className="grid gap-4">
      <section className={`${panel} p-4`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Search account" htmlFor="admin-search">
            <input
              id="admin-search"
              className={inputCls}
              placeholder="Name or email address"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </Field>
          <Field label="Role" htmlFor="admin-role">
            <select
              id="admin-role"
              className={inputCls}
              value={role}
              onChange={(event) => setRole(event.target.value as "all" | Role)}
            >
              <option value="all">All roles</option>
              {(Object.keys(ROLE_LABEL) as Role[]).map((item) => (
                <option key={item} value={item}>
                  {ROLE_LABEL[item]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="mt-2 text-[13px] text-muted-ink">{users.length} account(s) in view.</p>
      </section>

      <div className="grid gap-2">
        {users.map((item) => (
          <div
            key={item.id}
            className={`${panel} flex flex-col gap-3 p-3 sm:flex-row sm:items-center`}
          >
            <Avatar name={item.organization ?? item.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {item.organization ?? item.name}
                {item.suspended ? (
                  <span className="ml-2 rounded-md bg-[#fbeae8] px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#a32a1e]">
                    Suspended
                  </span>
                ) : null}
              </p>
              <p className="truncate text-[13px] text-muted-ink">
                {item.email} · {ROLE_LABEL[item.role]} · {item.state ?? "—"} · joined{" "}
                {formatDate(item.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={item.verification} />
              {item.verification !== "verified" ? (
                <button
                  type="button"
                  onClick={() => {
                    void setVerification(item.id, "verified").then((ok) => {
                      if (ok) toast.success(`${item.name} verified`);
                    });
                  }}
                  className={btnGhost}
                >
                  Verify
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  void setSuspended(item.id, !item.suspended).then((ok) => {
                    if (ok) toast.success(item.suspended ? "Account reinstated" : "Account suspended");
                  });
                }}
                className={btnGhost}
              >
                <Prohibit size={16} /> {item.suspended ? "Reinstate" : "Suspend"}
              </button>
            </div>
          </div>
        ))}
        {!users.length ? (
          <EmptyState
            title="No accounts match"
            description="Clear the search or pick another role to widen the directory."
            glyph={Users}
          />
        ) : null}
      </div>
    </div>
  );
}

function VerifyPanel({ db }: { db: AppDB }) {
  const queue = db.users.filter((item) => item.verification !== "verified");

  return (
    <div className="grid gap-4">
      <SectionKicker index="01" label={`${queue.length} awaiting a check`} />
      {queue.map((item) => (
        <div key={item.id} className={`${panel} p-4`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Avatar name={item.organization ?? item.name} size={38} />
              <div>
                <p className="font-display text-lg font-semibold tracking-tight">
                  {item.organization ?? item.name}
                </p>
                <p className="text-[13px] text-muted-ink">
                  {ROLE_LABEL[item.role]} · {item.email}
                </p>
              </div>
            </div>
            <StatusBadge status={item.verification} />
          </div>
          <div className="mt-3 grid gap-2 rounded-lg bg-canvas p-3 text-[13px] sm:grid-cols-3">
            <p>
              <span className="block text-muted-ink">Location</span>
              <span className="font-semibold text-ink">
                {item.lga ?? "—"}, {item.state ?? "—"}
              </span>
            </p>
            <p>
              <span className="block text-muted-ink">Farm size</span>
              <span className="font-semibold text-ink">{item.farmSize ?? 0} ha</span>
            </p>
            <p>
              <span className="block text-muted-ink">Registered</span>
              <span className="font-semibold text-ink">{formatDate(item.createdAt)}</span>
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
                              onClick={() => {
                  void setVerification(item.id, "verified").then((ok) => {
                    if (ok) toast.success(`${item.name} verified`);
                  });
                }}
              className={btnPrimary}
            >
              <CheckCircle size={17} weight="bold" /> Approve verification
            </button>
            <button
              type="button"
                              onClick={() => {
                  void setVerification(item.id, "pending").then((ok) => {
                    if (ok) toast.success("Marked as under review");
                  });
                }}
              className={btnGhost}
            >
              Mark under review
            </button>
          </div>
        </div>
      ))}
      {!queue.length ? (
        <EmptyState
          title="Queue is clear"
          description="Every account on the platform carries the verified badge."
          glyph={CheckCircle}
        />
      ) : null}
    </div>
  );
}

function WaitlistPanel({ db }: { db: AppDB }) {
  const waitlisted = db.users.filter((item) => DEFERRED_ROLES.includes(item.role));
  const counts = DEFERRED_ROLES.map((role) => ({
    role,
    count: waitlisted.filter((item) => item.role === role).length,
  }));

  return (
    <div className="grid gap-4">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Demand by role" />
        <ul className="mt-3 space-y-2">
          {counts.map((row) => (
            <li key={row.role} className="flex items-center justify-between gap-2">
              <span className="text-base text-ink">{ROLE_LABEL[row.role]}</span>
              <span className="font-semibold text-ink [font-variant-numeric:tabular-nums]">
                {row.count}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-2">
        {waitlisted.map((item) => (
          <div key={item.id} className={`${panel} flex flex-wrap items-center gap-3 p-3`}>
            <Avatar name={item.organization ?? item.name} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{item.organization ?? item.name}</p>
              <p className="truncate text-[13px] text-muted-ink">
                {ROLE_LABEL[item.role]} · {item.email} · {item.state ?? "—"}
              </p>
            </div>
            <StatusBadge status={item.verification} />
          </div>
        ))}
        {!waitlisted.length ? (
          <EmptyState
            title="No waitlisted accounts"
            description="Registrations for deferred dashboards will collect here."
            glyph={Clock}
          />
        ) : null}
      </div>
    </div>
  );
}