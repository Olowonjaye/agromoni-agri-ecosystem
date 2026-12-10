import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  ChartLineUp,
  ChatCircle,
  Coins,
  MagnifyingGlass,
  MapPin,
  Target,
  TrendUp,
  Bell,
  Gear,
  Receipt,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { RiskAppetite, Sector, User } from "../types";
import { RISK_OPTIONS, SECTORS, STATES, formatNaira, sectorLabel } from "../types";
import { useStore } from "../lib/store";
import { saveInvestorPrefs } from "../lib/investing";
import {
  Shell,
  Stat,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
  tnum,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { BusinessProfilePanel, InboxPanel } from "../components/Inbox";
import { DiscoverPanel } from "./investor/Discover";
import { PortfolioPanel } from "./investor/Portfolio";
import {
  NotificationsPanel,
  OverviewPanel,
  RecordsPanel,
  SettingsPanel,
} from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { roleReports, roleStats } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;

const TABS: NavTab[] = [
  { id: "overview", label: "Overview", icon: TrendUp },
  { id: "dealflow", label: "Deal flow", icon: MagnifyingGlass },
  { id: "portfolio", label: "Portfolio", icon: ChartLineUp },
  { id: "reports", label: "Reports", icon: Receipt },
  { id: "preferences", label: "Preferences", icon: Target },
  { id: "messages", label: "Inbox", icon: ChatCircle },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "profile", label: "Business profile", icon: Briefcase },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  dealflow: {
    title: "Agricultural deal flow",
    subtitle:
      "Farmer proposals across crops, livestock, processing, storage, agtech and expansion — with budgets, returns and risks in the open.",
  },
  portfolio: {
    title: "Approved investments",
    subtitle:
      "Offers, dual-signature agreements, funding progress and milestone monitoring in one ledger.",
  },
  preferences: {
    title: "Investment preferences",
    subtitle: "Sectors, locations, budget range and risk appetite that shape the deals you review.",
  },
  messages: {
    title: "Project conversations",
    subtitle: "Every thread with a project owner, kept alongside their proposal.",
  },
  profile: {
    title: "Investor profile",
    subtitle: "The business identity project owners see when your offer lands.",
  },
  overview: {
    title: "Investment overview",
    subtitle: "Deal flow, portfolio performance and capital deployed at a glance.",
  },
  reports: {
    title: "Investment reports",
    subtitle: "Offers, agreements and funding movements across your portfolio.",
  },
  connections: { title: "Connections", subtitle: "Farmers you share live offers with." },
  notifications: {
    title: "Notifications",
    subtitle: "Proposal, offer and agreement alerts.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function InvestorDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("dealflow");
  const heading = HEADINGS[tab] ?? HEADINGS.dealflow;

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
          {tab === "dealflow" ? <DiscoverPanel user={user} db={db} /> : null}
          {tab === "portfolio" ? <PortfolioPanel user={user} db={db} /> : null}
          {tab === "preferences" ? <PreferencesPanel user={user} /> : null}
          {tab === "messages" ? (
            <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
              <InboxPanel user={user} />
              <div className={`${panel} h-fit p-5`}>
                <h3 className="font-display text-[17px] text-ink">Starting a conversation</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-ink">
                  Owners reply inside this inbox. You can also message a project owner directly from
                  their proposal in the deal flow tab.
                </p>
              </div>
            </div>
          ) : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <BusinessProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "overview" ? (
            <OverviewPanel
              user={user}
              stats={roleStats(db, user)}
              onNavigate={setTab}
              quickLinks={[
                { id: "dealflow", label: "Deal flow", icon: MagnifyingGlass },
                { id: "portfolio", label: "Portfolio", icon: ChartLineUp },
                { id: "preferences", label: "Preferences", icon: Target },
              ]}
            />
          ) : null}
          {tab === "reports" ? (
            <RecordsPanel
              title="Investment reports"
              subtitle="Offers, agreements and funding across your portfolio."
              rows={roleReports(db, user)}
            />
          ) : null}
          {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("messages")} /> : null}
          {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
          {tab === "settings" ? <SettingsPanel user={user} /> : null}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function PreferencesPanel({ user }: { user: User }) {
  const { db } = useStore();
  const saved = db.investorPrefs.find((item) => item.investorId === user.id);
  const [sectors, setSectors] = useState<Sector[]>(saved?.sectors ?? []);
  const [states, setStates] = useState<string[]>(saved?.states ?? []);
  const [budgetMin, setBudgetMin] = useState(String(saved?.budgetMin ?? 500000));
  const [budgetMax, setBudgetMax] = useState(String(saved?.budgetMax ?? 5000000));
  const [risk, setRisk] = useState<RiskAppetite>(saved?.risk ?? "balanced");
  const [busy, setBusy] = useState(false);

  const matching = db.investmentProposals.filter((proposal) => {
    if (proposal.status !== "open") return false;
    if (sectors.length && !sectors.includes(proposal.sector)) return false;
    if (states.length && !states.includes(proposal.state)) return false;
    if (proposal.budget < Number(budgetMin || 0)) return false;
    if (Number(budgetMax || 0) > 0 && proposal.budget > Number(budgetMax)) return false;
    return true;
  });

  function toggleSector(value: Sector) {
    setSectors((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function toggleState(value: string) {
    setStates((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  async function save() {
    setBusy(true);
    await saveInvestorPrefs({
      sectors,
      states,
      budgetMin: Number(budgetMin || 0),
      budgetMax: Number(budgetMax || 0),
      risk,
    });
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Preferred sectors"
          value={sectors.length ? String(sectors.length) : "All six"}
          glyph={Target}
          hint="Used to rank deal flow"
        />
        <Stat
          label="Budget band"
          value={`${formatNaira(Number(budgetMin || 0))} – ${formatNaira(Number(budgetMax || 0))}`}
          glyph={Coins}
          hint="Per project ticket size"
        />
        <Stat
          label="Matching projects"
          value={String(matching.length)}
          glyph={TrendUp}
          hint="Open proposals inside your band"
        />
      </div>

      <div className={`${panel} p-5`}>
        <h3 className="font-display text-[19px] text-ink">Preferred agricultural sectors</h3>
        <p className="mt-1 text-[14px] text-muted-ink">
          Leave everything unselected to review the whole platform.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SECTORS.map((item) => {
            const active = sectors.includes(item.value);
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => toggleSector(item.value)}
                className={`rounded-full border px-3 py-1.5 text-[14px] font-semibold transition ${
                  active
                    ? "border-leaf/40 bg-leaf-soft text-leaf-dark"
                    : "border-line bg-canvas text-muted-ink hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`${panel} p-5`}>
        <h3 className="font-display text-[19px] text-ink">Preferred locations</h3>
        <p className="mt-1 text-[14px] text-muted-ink">
          {states.length ? `${states.length} state${states.length > 1 ? "s" : ""} selected` : "All states selected"}
        </p>
        <div className="mt-3 flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1">
          {STATES.map((item) => {
            const active = states.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleState(item)}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                  active
                    ? "border-leaf/40 bg-leaf-soft text-leaf-dark"
                    : "border-line bg-canvas text-muted-ink hover:text-ink"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`${panel} p-5`}>
        <h3 className="font-display text-[19px] text-ink">Budget and risk appetite</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Minimum ticket (₦)</span>
            <input
              type="number"
              min={0}
              className={inputCls}
              value={budgetMin}
              onChange={(event) => setBudgetMin(event.target.value)}
            />
          </label>
          <label className="block">
            <span className={labelCls}>Maximum ticket (₦)</span>
            <input
              type="number"
              min={0}
              className={inputCls}
              value={budgetMax}
              onChange={(event) => setBudgetMax(event.target.value)}
            />
          </label>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {RISK_OPTIONS.map((option) => {
            const active = risk === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRisk(option.value)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-leaf/40 bg-leaf-soft"
                    : "border-line bg-canvas hover:border-leaf/30"
                }`}
              >
                <p className="text-[15px] font-semibold text-ink">{option.label}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-ink">{option.blurb}</p>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className={`${btnPrimary} mt-4`}
          disabled={busy}
          onClick={() => void save()}
        >
          Save preferences
        </button>
      </div>

      <div className={`${panel} p-5`}>
        <h3 className="font-display text-[19px] text-ink">Matching proposals</h3>
        {matching.length === 0 ? (
          <p className="mt-2 text-[15px] text-muted-ink">
            Nothing matches this band yet. Widen the ticket range or clear a sector preference.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {matching.slice(0, 6).map((proposal) => (
              <li key={proposal.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-[15px] font-semibold text-ink">{proposal.title}</p>
                  <p className="flex items-center gap-1.5 text-[13px] text-muted-ink">
                    <MapPin size={14} weight="bold" />
                    {sectorLabel(proposal.sector)} · {proposal.state || "Nigeria"}
                  </p>
                </div>
                <p className={`${tnum} text-[15px] font-semibold text-ink`}>
                  {formatNaira(proposal.budget)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}