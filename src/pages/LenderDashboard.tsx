import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bank,
  Bell,
  ChartLineUp,
  CheckCircle,
  EnvelopeSimple,
  FileText,
  Gear,
  MagnifyingGlass,
  Receipt,
  Users,
  Wallet,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { AppDB, Crop, User } from "../types";
import { CROPS, STATES, formatKg, formatNaira } from "../types";
import { useStore } from "../lib/store";
import {
  Avatar,
  EmptyState,
  Field,
  SectionKicker,
  Shell,
  Stat,
  StatusBadge,
  inputCls,
  panel,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { ApplicationsPanel } from "./lender/Applications";
import { ProductsPanel } from "./lender/Products";
import { BusinessProfilePanel, InboxPanel } from "../components/Inbox";
import {
  FarmerDirectoryPanel,
  NotificationsPanel,
  OverviewPanel,
  RecordsPanel,
  SettingsPanel,
} from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { roleReports, roleStats } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;

const TABS: NavTab[] = [
  { id: "overview", label: "Overview", icon: ChartLineUp },
  { id: "analytics", label: "Portfolio", icon: ChartLineUp },
  { id: "apps", label: "Applications", icon: FileText },
  { id: "products", label: "Loan products", icon: Wallet },
  { id: "discovery", label: "Farmer directory", icon: MagnifyingGlass },
  { id: "reports", label: "Financial reports", icon: Receipt },
  { id: "profile", label: "Institution", icon: Bank },
  { id: "messages", label: "Messages", icon: EnvelopeSimple },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  analytics: {
    title: "Portfolio health",
    subtitle: "Applications, disbursements and repayment performance across your book.",
  },
  apps: {
    title: "Applications queue",
    subtitle: "Review farm evidence, request more information and release funds.",
  },
  products: {
    title: "Loan products",
    subtitle: "The credit offers farmers see inside their finance tab.",
  },
  discovery: {
    title: "Farmer directory",
    subtitle: "Search the farmer base by state and crop before you underwrite.",
  },
  overview: {
    title: "Lending overview",
    subtitle: "Applications, disbursements and repayments across your institution at a glance.",
  },
  reports: {
    title: "Financial reports",
    subtitle: "Every loan, disbursement and repayment recorded against your book.",
  },
  profile: {
    title: "Institution profile",
    subtitle: "The credentials farmers and administrators see for your institution.",
  },
  messages: {
    title: "Messages",
    subtitle: "Conversations with farmers and applicants.",
  },
  connections: { title: "Connections", subtitle: "Farmers you share live applications with." },
  notifications: {
    title: "Notifications",
    subtitle: "Application and repayment alerts.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function LenderDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("analytics");
  const heading = HEADINGS[tab] ?? HEADINGS.analytics;

  return (
    <Shell
      user={user}
      tabs={TABS}
      active={tab}
      onChange={setTab}
      title={heading.title}
      subtitle={heading.subtitle}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: easeOut }}
        >
          {tab === "analytics" ? <AnalyticsPanel user={user} db={db} /> : null}
          {tab === "apps" ? <ApplicationsPanel userId={user.id} db={db} /> : null}
          {tab === "products" ? <ProductsPanel user={user} db={db} /> : null}
          {tab === "discovery" ? <FarmerDirectoryPanel user={user} /> : null}
          {tab === "overview" ? (
            <OverviewPanel
              user={user}
              stats={roleStats(db, user)}
              onNavigate={setTab}
              quickLinks={[
                { id: "apps", label: "Applications", icon: FileText },
                { id: "products", label: "Products", icon: Wallet },
                { id: "discovery", label: "Farmers", icon: MagnifyingGlass },
              ]}
            />
          ) : null}
          {tab === "reports" ? (
            <RecordsPanel
              title="Financial reports"
              subtitle="Loans, disbursements and repayment activity on your book."
              rows={roleReports(db, user)}
            />
          ) : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <BusinessProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "messages" ? <InboxPanel user={user} /> : null}
          {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("messages")} /> : null}
          {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
          {tab === "settings" ? <SettingsPanel user={user} /> : null}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function AnalyticsPanel({ user, db }: { user: User; db: AppDB }) {
  const apps = db.loanApps.filter((app) => app.lenderId === user.id);
  const pending = apps.filter((app) => ["pending", "info_requested"].includes(app.status)).length;
  const approved = apps.filter((app) =>
    ["approved", "disbursed", "repaying", "closed"].includes(app.status),
  ).length;
  const rejected = apps.filter((app) => app.status === "rejected").length;
  const disbursed = apps.reduce((sum, app) => sum + (app.disbursedAmount ?? 0), 0);
  const lines = apps.flatMap((app) => app.repayments);
  const due = lines.reduce((sum, line) => sum + line.amount, 0);
  const collected = lines.filter((line) => line.paid).reduce((sum, line) => sum + line.amount, 0);
  const rate = due ? Math.round((collected / due) * 100) : 0;

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Applications"
          value={String(apps.length)}
          hint={`${pending} awaiting a decision`}
          glyph={FileText}
        />
        <Stat
          label="Approval rate"
          value={apps.length ? `${Math.round((approved / apps.length) * 100)}%` : "—"}
          hint={`${approved} approved · ${rejected} declined`}
          glyph={CheckCircle}
        />
        <Stat
          label="Disbursed"
          value={formatNaira(disbursed)}
          hint="Principal released to farms"
          glyph={Wallet}
        />
        <Stat
          label="Repayment rate"
          value={due ? `${rate}%` : "—"}
          hint={due ? `${formatNaira(collected)} of ${formatNaira(due)} collected` : "No schedule yet"}
          glyph={ChartLineUp}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className={`${panel} p-5`}>
          <SectionKicker index="01" label="Book by state" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Where your farmers operate
          </h2>
          <ul className="mt-4 space-y-3">
            {Array.from(
              new Set(
                apps.map((app) => {
                  const farmer = db.users.find((item) => item.id === app.farmerId);
                  return farmer?.state ?? "Unknown";
                }),
              ),
            ).map((state) => {
              const stateApps = apps.filter((app) => {
                const farmer = db.users.find((item) => item.id === app.farmerId);
                return (farmer?.state ?? "Unknown") === state;
              });
              const value = stateApps.reduce((sum, app) => sum + app.amount, 0);
              const share = apps.length ? Math.round((stateApps.length / apps.length) * 100) : 0;
              return (
                <li key={state}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-ink">{state}</span>
                    <span className="text-muted-ink [font-variant-numeric:tabular-nums]">
                      {stateApps.length} apps · {formatNaira(value)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${share}%` }} />
                  </div>
                </li>
              );
            })}
            {!apps.length ? (
              <li className="text-base text-muted-ink">
                No applications yet. Publish a product and your first applicants will appear here.
              </li>
            ) : null}
          </ul>
        </section>

        <section className={`${panel} p-5`}>
          <SectionKicker index="02" label="Needs attention" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">Open decisions</h2>
          <ul className="mt-4 space-y-2">
            {apps
              .filter((app) => ["pending", "info_requested"].includes(app.status))
              .slice(0, 4)
              .map((app) => {
                const farmer = db.users.find((item) => item.id === app.farmerId);
                return (
                  <li key={app.id} className="rounded-lg border border-line px-3 py-2">
                    <p className="text-sm font-semibold text-ink">{farmer?.name ?? "Farmer"}</p>
                    <p className="text-[13px] text-muted-ink">
                      {formatNaira(app.amount)} · {app.purpose}
                    </p>
                  </li>
                );
              })}
            {!apps.filter((app) => ["pending", "info_requested"].includes(app.status)).length ? (
              <li className="text-base text-muted-ink">Nothing waiting — the queue is clear.</li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
}

function DiscoveryPanel({ db }: { db: AppDB }) {
  const [state, setState] = useState("all");
  const [crop, setCrop] = useState<"all" | Crop>("all");
  const [query, setQuery] = useState("");

  const farmers = db.users
    .filter((item) => item.role === "farmer")
    .filter((item) => state === "all" || item.state === state)
    .filter((item) => crop === "all" || (item.crops ?? []).includes(crop))
    .filter((item) =>
      !query
        ? true
        : `${item.name} ${item.organization ?? ""}`.toLowerCase().includes(query.toLowerCase()),
    );

  return (
    <div className="grid gap-4">
      <section className={`${panel} p-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Search farm" htmlFor="disc-search">
            <input
              id="disc-search"
              className={inputCls}
              placeholder="Farmer or business name"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </Field>
          <Field label="State" htmlFor="disc-state">
            <select
              id="disc-state"
              className={inputCls}
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              <option value="all">All states</option>
              {STATES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Crop" htmlFor="disc-crop">
            <select
              id="disc-crop"
              className={inputCls}
              value={crop}
              onChange={(event) => setCrop(event.target.value as "all" | Crop)}
            >
              <option value="all">All crops</option>
              {CROPS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {farmers.map((farmer) => {
          const listings = db.listings.filter((item) => item.farmerId === farmer.id);
          const farms = db.farms.filter((item) => item.farmerId === farmer.id);
          const activities = db.activities.filter((item) => item.farmerId === farmer.id);
          const applications = db.loanApps.filter((item) => item.farmerId === farmer.id);
          return (
            <div key={farmer.id} className={`${panel} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar name={farmer.name} size={38} />
                  <div>
                    <p className="font-display text-lg font-semibold tracking-tight">
                      {farmer.name}
                    </p>
                    <p className="text-[13px] text-muted-ink">
                      {farmer.lga}, {farmer.state} · {farmer.experience ?? 0} yrs experience
                    </p>
                  </div>
                </div>
                <StatusBadge status={farmer.verification} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                <p className="rounded-lg bg-canvas px-2.5 py-1.5">
                  <span className="block text-muted-ink">Farm size</span>
                  <span className="font-semibold text-ink">{farmer.farmSize ?? 0} ha</span>
                </p>
                <p className="rounded-lg bg-canvas px-2.5 py-1.5">
                  <span className="block text-muted-ink">Stock listed</span>
                  <span className="font-semibold text-ink">
                    {formatKg(listings.reduce((sum, item) => sum + item.qtyKg, 0))}
                  </span>
                </p>
                <p className="rounded-lg bg-canvas px-2.5 py-1.5">
                  <span className="block text-muted-ink">Records</span>
                  <span className="font-semibold text-ink">
                    {farms.length} farms · {activities.length} entries
                  </span>
                </p>
                <p className="rounded-lg bg-canvas px-2.5 py-1.5">
                  <span className="block text-muted-ink">Applications</span>
                  <span className="font-semibold text-ink">{applications.length}</span>
                </p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(farmer.crops ?? []).map((item) => (
                  <span
                    key={item}
                    className="rounded-md bg-leaf-soft px-2 py-0.5 text-[13px] font-semibold text-leaf-dark"
                  >
                    {item}
                  </span>
                ))}
              </div>
              {farmer.bio ? (
                <p className="mt-2 text-[13px] text-muted-ink">{farmer.bio}</p>
              ) : null}
            </div>
          );
        })}
        {!farmers.length ? (
          <EmptyState
            title="No farms match"
            description="Broaden the state or crop filter to see more of the farmer base."
            glyph={Users}
          />
        ) : null}
      </div>
    </div>
  );
}