import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Buildings,
  ChartBar,
  Coins,
  Funnel,
  Leaf,
  SealCheck,
  SquaresFour,
  Users,
  Bell,
  EnvelopeSimple,
  Gear,
  Receipt,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { User } from "../types";
import { formatNaira } from "../types";
import { useStore } from "../lib/store";
import { Shell, Stat, panel, tnum } from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { BusinessProfilePanel, InboxPanel } from "../components/Inbox";
import { ProgrammesPanel } from "./government/Programmes";
import { ApplicationsPanel } from "./government/Applications";
import {
  FarmerDirectoryPanel,
  NotificationsPanel,
  RecordsPanel,
  SettingsPanel,
} from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { roleReports } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;

const TABS: NavTab[] = [
  { id: "overview", label: "Regional overview", icon: SquaresFour },
  { id: "programmes", label: "Programmes", icon: SealCheck },
  { id: "applications", label: "Applications", icon: Funnel },
  { id: "directory", label: "Farmer directory", icon: Users },
  { id: "reports", label: "Impact reports", icon: Receipt },
  { id: "messages", label: "Messages", icon: EnvelopeSimple },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "profile", label: "Agency profile", icon: Buildings },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: "Regional agriculture overview",
    subtitle:
      "Aggregate production signals across the platform — farmer counts, cultivated hectares and crop supply, never individual farmer records.",
  },
  programmes: {
    title: "Support, subsidy and grant programmes",
    subtitle:
      "Publish programmes with structured eligibility, then track applications and approved beneficiaries.",
  },
  applications: {
    title: "Beneficiary applications",
    subtitle:
      "Review consenting farmers against each programme's criteria and keep an auditable decision record.",
  },
  profile: {
    title: "Agency profile",
    subtitle: "Your agency identity, verification status and the contact farmers see on every programme.",
  },
  directory: {
    title: "Farmer directory",
    subtitle: "Consented farmer records surfaced for programme targeting and outreach.",
  },
  reports: {
    title: "Impact reports",
    subtitle: "Programme reach, beneficiary decisions and platform activity.",
  },
  messages: {
    title: "Messages",
    subtitle: "Conversations with farmers and agencies.",
  },
  connections: { title: "Connections", subtitle: "Farmers your agency shares programmes and consents with." },
  notifications: {
    title: "Notifications",
    subtitle: "Programme and application alerts.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function GovernmentDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("overview");
  const heading = HEADINGS[tab] ?? HEADINGS.overview;
  const verified = user.verification === "verified";

  return (
    <Shell
      user={user}
      tabs={TABS}
      active={tab}
      onChange={setTab}
      title={heading.title}
      subtitle={heading.subtitle}
    >
      {!verified ? (
        <div className="mb-4 rounded-2xl border border-amber/40 bg-amber-soft p-4">
          <p className="text-[15px] font-semibold text-[#8a5510]">
            Agency verification pending
          </p>
          <p className="mt-1 text-[14px] leading-relaxed text-[#8a5510]">
            You can draft programmes and review aggregates now. Publishing to farmers unlocks once an
            Agromoni administrator verifies the agency account.
          </p>
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: easeOut }}
        >
          {tab === "overview" ? <OverviewPanel /> : null}
          {tab === "programmes" ? <ProgrammesPanel user={user} db={db} /> : null}
          {tab === "applications" ? <ApplicationsPanel user={user} db={db} /> : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <BusinessProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "directory" ? <FarmerDirectoryPanel user={user} /> : null}
          {tab === "reports" ? (
            <RecordsPanel
              title="Impact reports"
              subtitle="Programme applications, decisions and platform transactions."
              rows={roleReports(db, user)}
            />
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

function OverviewPanel() {
  const { db } = useStore();

  const farmers = db.users.filter((item) => item.role === "farmer");
  const verifiedFarmers = farmers.filter((item) => item.verification === "verified");
  const totalHectares = db.farms.reduce((sum, farm) => sum + farm.sizeHectares, 0);
  const listedValue = db.listings.reduce((sum, item) => sum + item.qtyKg * item.pricePerKg, 0);
  const consented = new Set(db.programmeApps.map((app) => app.farmerId)).size;

  const regional = useMemo(() => {
    const map = new Map<string, { state: string; farmers: Set<string>; farms: number; hectares: number }>();
    db.farms.forEach((farm) => {
      const key = farm.state || "Unspecified";
      const row = map.get(key) ?? { state: key, farmers: new Set<string>(), farms: 0, hectares: 0 };
      row.farmers.add(farm.farmerId);
      row.farms += 1;
      row.hectares += farm.sizeHectares;
      map.set(key, row);
    });
    return [...map.values()]
      .map((row) => ({ ...row, farmerCount: row.farmers.size }))
      .sort((a, b) => b.hectares - a.hectares);
  }, [db.farms]);

  const production = useMemo(() => {
    const cropMap = new Map<string, number>();
    db.activities.forEach((activity) => {
      cropMap.set(activity.crop, (cropMap.get(activity.crop) ?? 0) + 1);
    });
    const supply = new Map<string, number>();
    db.listings.forEach((listing) => {
      supply.set(listing.crop, (supply.get(listing.crop) ?? 0) + listing.qtyKg);
    });
    const rows = [...cropMap.entries()]
      .map(([crop, activityCount]) => ({ crop, activityCount, volume: supply.get(crop) ?? 0 }))
      .sort((a, b) => b.activityCount - a.activityCount);
    return rows.slice(0, 6);
  }, [db.activities, db.listings]);

  const peak = production[0]?.activityCount ?? 1;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Registered farmers" value={String(farmers.length)} glyph={Users} hint={`${verifiedFarmers.length} verified`} />
        <Stat label="Cultivated hectares" value={totalHectares.toFixed(1)} glyph={Leaf} hint={`${db.farms.length} farms mapped`} />
        <Stat label="Listed produce value" value={formatNaira(listedValue)} glyph={Coins} hint="At farmer asking prices" />
        <Stat label="Consenting applicants" value={String(consented)} glyph={SealCheck} hint="Visible with consent only" />
      </div>

      <section className={`${panel} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[19px] text-ink">Regional breakdown</h3>
            <p className="mt-1 text-[14px] text-muted-ink">
              Aggregated from farm records. Individual farmers are never listed here.
            </p>
          </div>
          <p className="text-[13px] text-muted-ink">{regional.length} states reporting</p>
        </div>
        {regional.length === 0 ? (
          <p className="mt-4 text-[15px] text-muted-ink">
            No farm records yet — regional statistics appear as farmers map their farms.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-line text-[13px] uppercase tracking-[0.08em] text-muted-ink">
                  <th className="py-2 pr-3 font-semibold">State</th>
                  <th className="py-2 pr-3 font-semibold">Farmers</th>
                  <th className="py-2 pr-3 font-semibold">Farms</th>
                  <th className="py-2 pr-3 font-semibold">Hectares</th>
                  <th className="py-2 pr-3 font-semibold">Share</th>
                </tr>
              </thead>
              <tbody>
                {regional.slice(0, 10).map((row) => {
                  const share = totalHectares ? Math.round((row.hectares / totalHectares) * 100) : 0;
                  return (
                    <tr key={row.state} className="border-b border-line/60">
                      <td className="py-2 pr-3 font-semibold text-ink">{row.state}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{row.farmerCount}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{row.farms}</td>
                      <td className={`${tnum} py-2 pr-3 text-ink`}>{row.hectares.toFixed(1)}</td>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-canvas">
                            <div className="h-full rounded-full bg-leaf" style={{ width: `${share}%` }} />
                          </div>
                          <span className={`${tnum} text-[13px] text-muted-ink`}>{share}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`${panel} p-5`}>
        <div className="flex items-center gap-2">
          <ChartBar size={18} weight="bold" className="text-leaf" />
          <h3 className="font-display text-[19px] text-ink">Production activity trends</h3>
        </div>
        <p className="mt-1 text-[14px] text-muted-ink">
          Logged field activities per crop, with the produce volume currently listed on the marketplace.
        </p>
        {production.length === 0 ? (
          <p className="mt-4 text-[15px] text-muted-ink">
            Activity logs appear once farmers start recording planting, harvest and input events.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {production.map((row) => (
              <li key={row.crop}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
                  <span className="font-semibold text-ink">{row.crop}</span>
                  <span className={`${tnum} text-muted-ink`}>
                    {row.activityCount} activities · {Math.round(row.volume).toLocaleString("en-NG")} kg listed
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-leaf"
                    style={{ width: `${Math.max(6, Math.round((row.activityCount / peak) * 100))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}