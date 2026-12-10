import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  EnvelopeSimple,
  House,
  Coins,
  Newspaper,
  Plant,
  Plus,
  SealCheck,
  Storefront,
  Truck,
  UserCircle,
  Wallet,
  Bell,
  Gear,
  Receipt,
  Handshake,
  CalendarBlank,
  CloudSun,
  Bug,
  Sparkle,
  Leaf,
  WarningCircle,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { AppDB, User } from "../types";
import { formatKg, formatNaira } from "../types";
import { useStore } from "../lib/store";
import {
  Avatar,
  EmptyState,
  SectionKicker,
  Shell,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  panel,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { MarketplacePanel } from "./farmer/Marketplace";
import { HubPanel, ProfilePanel } from "./farmer/ProfileHub";
import { FarmRecordsPanel, FinancePanel } from "./farmer/Operations";
import { FarmerServices } from "./farmer/Services";
import { InvestmentsPanel } from "./farmer/Investments";
import { ProgrammesPanel as FarmerProgrammesPanel } from "./farmer/Programmes";
import { CropManagerPanel } from "./farmer/CropManager";
import { FarmCalendarPanel } from "./farmer/FarmCalendar";
import { WeatherPanel } from "./farmer/WeatherPanel";
import { FarmFinance } from "./farmer/FarmFinance";
import { ensureFarmNotifications } from "../lib/farmFinance";
import { PestReports } from "./farmer/PestReports";
import { AssistantPanel } from "./farmer/AssistantPanel";
import { resolveStateCoords } from "../data/stateCoords";
import { InboxPanel } from "../components/Inbox";
import { NotificationsPanel, RecordsPanel, SettingsPanel } from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { NotificationPrefs } from "../components/dashboard/NotificationPrefs";
import { roleReports } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;

const TABS: NavTab[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "marketplace", label: "Marketplace", icon: Storefront },
  { id: "farms", label: "Farm records", icon: Plant },
  { id: "crops", label: "Crops", icon: Leaf },
  { id: "calendar", label: "Calendar", icon: CalendarBlank },
  { id: "weather", label: "Weather", icon: CloudSun },
  { id: "pest", label: "Pest & advisory", icon: Bug },
  { id: "assistant", label: "AI assistant", icon: Sparkle },
  { id: "finance", label: "Finance", icon: Wallet },
  { id: "farm-finance", label: "Farm finances", icon: Receipt },
  { id: "investments", label: "Investment", icon: Coins },
  { id: "programmes", label: "Programmes", icon: SealCheck },
  { id: "services", label: "Services", icon: Truck },
  { id: "hub", label: "Info hub", icon: Newspaper },
  { id: "profile", label: "Profile", icon: UserCircle },
  { id: "messages", label: "Messages", icon: EnvelopeSimple },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "orders", label: "Transactions", icon: Receipt },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: "Season overview",
    subtitle: "Your listings, enquiries and credit position in one place.",
  },
  marketplace: {
    title: "Produce marketplace",
    subtitle: "List graded stock with a real price per kilo and answer buyer enquiries.",
  },
  farms: {
    title: "Farm records",
    subtitle: "Registered farms, crop records and every planting, input and harvest entry.",
  },
  crops: {
    title: "Crop management",
    subtitle: "Track every crop from planting to harvest across your farms.",
  },
  calendar: {
    title: "Farm calendar",
    subtitle: "Planned and completed activities, planting and harvest dates at a glance.",
  },
  weather: {
    title: "Weather & climate",
    subtitle: "Live forecast for your farm's state with rainfall-based field advisories.",
  },
  pest: {
    title: "Pest, disease & extension",
    subtitle: "Report field problems and request a verified extension advisory.",
  },
  assistant: {
    title: "Agromoni AI assistant",
    subtitle: "Ask agronomy questions — live AI when configured, Knowledge Centre otherwise.",
  },
  finance: {
    title: "Finance",
    subtitle: "Discover lender products, apply with farm evidence and track repayment.",
  },
  "farm-finance": {
    title: "Farm finances",
    subtitle: "Record expenses, sales and harvests, then read your own production cost and margin.",
  },
  investments: {
    title: "Investment proposals",
    subtitle: "Publish funding proposals, review investor offers and countersign agreements.",
  },
  programmes: {
    title: "Government programmes",
    subtitle: "Browse published programmes, check eligibility and apply with data-sharing consent.",
  },
  services: {
    title: "Inputs, haulage & storage",
    subtitle: "Order fertiliser and seed, book a truck and reserve verified storage space.",
  },
  hub: {
    title: "Agricultural info hub",
    subtitle: "Weather outlooks, market prices, pest alerts and practice notes for your state.",
  },
  profile: {
    title: "Profile & verification",
    subtitle: "The details buyers and lenders see when they assess your operation.",
  },
  messages: {
    title: "Messages",
    subtitle: "Conversations with buyers, lenders and service providers.",
  },
  connections: { title: "Connections", subtitle: "Counterparties you share live records with." },
  notifications: {
    title: "Notifications",
    subtitle: "Order, booking, credit and account alerts.",
  },
  orders: {
    title: "Orders & transactions",
    subtitle: "Every trade, purchase, booking and loan movement on your account.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function FarmerDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("overview");
  const reduce = useReducedMotion();
  const heading = HEADINGS[tab] ?? HEADINGS.overview;

  // Harvest windows and new advisory articles — deduped inside the helper and
  // skipped entirely when the farmer switched the category off.
  useEffect(() => {
    void ensureFarmNotifications(user.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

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
          initial={reduce ? undefined : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: easeOut }}
        >
          {tab === "overview" ? <OverviewPanel user={user} db={db} onNavigate={setTab} /> : null}
          {tab === "marketplace" ? <MarketplacePanel user={user} db={db} /> : null}
          {tab === "farms" ? <FarmRecordsPanel user={user} /> : null}
          {tab === "crops" ? <CropManagerPanel user={user} /> : null}
          {tab === "calendar" ? <FarmCalendarPanel user={user} /> : null}
          {tab === "weather" ? <WeatherPanel user={user} /> : null}
          {tab === "pest" ? <PestReports user={user} /> : null}
          {tab === "assistant" ? <AssistantPanel user={user} /> : null}
          {tab === "finance" ? <FinancePanel user={user} /> : null}
          {tab === "farm-finance" ? <FarmFinance user={user} /> : null}
          {tab === "investments" ? <InvestmentsPanel user={user} db={db} /> : null}
          {tab === "programmes" ? <FarmerProgrammesPanel user={user} db={db} /> : null}
          {tab === "services" ? <FarmerServices user={user} /> : null}
          {tab === "hub" ? <HubPanel db={db} user={user} /> : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <ProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "messages" ? <InboxPanel user={user} /> : null}
          {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("messages")} /> : null}
          {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
          {tab === "orders" ? (
            <RecordsPanel
              title="Transaction history"
              subtitle="Produce orders, input purchases, transport and storage bookings, and credit activity."
              rows={roleReports(db, user)}
            />
          ) : null}
          {tab === "settings" ? (
            <div className="grid gap-6">
              <SettingsPanel user={user} />
              <NotificationPrefs user={user} />
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function OverviewPanel({
  user,
  db,
  onNavigate,
}: {
  user: User;
  db: AppDB;
  onNavigate: (id: string) => void;
}) {
  const listings = db.listings.filter((item) => item.farmerId === user.id);
  const orders = db.orders.filter((item) => item.farmerId === user.id);
  const activities = db.activities
    .filter((item) => item.farmerId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const apps = db.loanApps.filter((item) => item.farmerId === user.id);
  const stock = listings.reduce((sum, item) => sum + item.qtyKg, 0);
  const value = listings.reduce((sum, item) => sum + item.qtyKg * item.pricePerKg, 0);
  const openEnquiries = orders.filter((item) =>
    ["enquiry", "quoted", "negotiating"].includes(item.status),
  ).length;
  const activeLoan = apps.find((item) => ["disbursed", "repaying"].includes(item.status));

  // Phase 3 farm-management rollups.
  const farms = db.farms.filter((item) => item.farmerId === user.id && !item.archived);
  const totalHectares = farms.reduce((sum, item) => sum + (Number(item.sizeHectares) || 0), 0);
  const activeCrops = db.crops.filter((item) => item.farmerId === user.id && item.status !== "harvested");
  const planned = db.activities
    .filter((item) => item.farmerId === user.id && item.status === "planned" && item.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const openPest = db.pestReports.filter((item) => item.farmerId === user.id && item.status !== "resolved");
  const advisories = [...db.articles].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const notifs = db.notifications
    .filter((item) => item.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);

  // Upcoming schedule strip: planned activity dates + expected crop harvests.
  const schedule = [
    ...planned.slice(0, 4).map((a) => ({ id: a.id, date: a.date, label: a.title || a.type.replace(/_/g, " "), kind: "task" as const })),
    ...activeCrops
      .filter((c) => c.expectedHarvest)
      .slice(0, 4)
      .map((c) => ({ id: c.id, date: c.expectedHarvest, label: `Harvest ${c.name}`, kind: "harvest" as const })),
  ]
    .filter((s) => s.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);
  const primaryFarm = farms[0];

  return (
    <div className="grid gap-6">
      {user.verification !== "verified" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3">
          <p className="text-base text-[#8a5510]">
            <span className="font-semibold">Verification pending.</span> Verified farms rank higher in
            buyer searches and unlock lender products.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("profile")}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a5510] underline-offset-4 hover:underline"
          >
            Verify now <ArrowRight size={15} />
          </button>
        </div>
      ) : null}

      {/* Phase 3 — farm-management stat strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Registered farms"
          value={String(farms.length)}
          hint={farms.length ? "Active, not archived" : "Add your first farm"}
          glyph={Plant}
        />
        <Stat
          label="Total hectares"
          value={totalHectares ? totalHectares.toFixed(1) : "0"}
          hint="Summed across your farms"
          glyph={Leaf}
        />
        <Stat
          label="Active crops"
          value={String(activeCrops.length)}
          hint="Planted or growing"
          glyph={CalendarBlank}
        />
        <Stat
          label="Planned activities"
          value={String(planned.length)}
          hint={planned.length ? "Next on the calendar" : "Nothing scheduled"}
          glyph={Gear}
        />
      </div>

      {/* Phase 3 — upcoming schedule + live weather */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className={`${panel} p-5`}>
          <SectionKicker index="01" label="Season schedule" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">Upcoming planting &amp; harvest</h2>
          {schedule.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {schedule.map((s) => (
                <li
                  key={`${s.kind}-${s.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${s.kind === "harvest" ? "bg-amber" : "bg-leaf"}`}
                    aria-hidden
                  />
                  <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-ink">{s.date}</span>
                  <span className="text-[14px] text-ink">{s.label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-base text-muted-ink">
              No scheduled tasks yet. Log a planned activity or a crop with an expected harvest date.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => onNavigate("calendar")} className={btnGhost}>
              <CalendarBlank size={16} /> Open calendar
            </button>
            <button type="button" onClick={() => onNavigate("crops")} className={btnGhost}>
              <Plant size={16} /> Manage crops
            </button>
          </div>
        </section>

        <OverviewWeather state={primaryFarm?.state ?? user.state} />
      </div>

      {/* Phase 3 — advisories, pest reports, notifications */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className={`${panel} p-5`}>
          <SectionKicker index="02" label="Latest advisories" />
          <ul className="mt-3 space-y-3">
            {advisories.map((a) => (
              <li key={a.id}>
                <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-amber">{a.category}</p>
                <p className="text-base font-semibold text-ink">{a.title}</p>
                <p className="text-[13px] text-muted-ink">{a.date}</p>
              </li>
            ))}
            {!advisories.length ? <li className="text-base text-muted-ink">No articles yet.</li> : null}
          </ul>
          <button type="button" onClick={() => onNavigate("hub")} className={`${btnGhost} mt-3 w-full`}>
            Open info hub <ArrowRight size={16} />
          </button>
        </section>

        <section className={`${panel} p-5`}>
          <SectionKicker index="03" label="Pest &amp; disease" />
          <div className="mt-3 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-soft text-amber">
              <Bug size={18} weight="duotone" />
            </span>
            <p className="text-base text-ink">
              <span className="font-display text-2xl font-semibold">{openPest.length}</span>{" "}
              {openPest.length === 1 ? "open report" : "open reports"}
            </p>
          </div>
          <ul className="mt-3 space-y-2">
            {openPest.slice(0, 3).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 text-[14px]">
                <span className="truncate text-ink">{r.title}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onNavigate("pest")} className={`${btnGhost} mt-3 w-full`}>
            <WarningCircle size={16} /> Report a problem
          </button>
        </section>

        <section className={`${panel} p-5`}>
          <SectionKicker index="04" label="Recent alerts" />
          <ul className="mt-3 space-y-3">
            {notifs.map((n) => (
              <li key={n.id} className="flex gap-2 border-b border-line pb-3 last:border-0 last:pb-0">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-leaf"}`} aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">{n.title}</p>
                  <p className="text-[13px] text-muted-ink">{n.body}</p>
                </div>
              </li>
            ))}
            {!notifs.length ? <li className="text-base text-muted-ink">No alerts yet.</li> : null}
          </ul>
          <button type="button" onClick={() => onNavigate("notifications")} className={`${btnGhost} mt-3 w-full`}>
            <Bell size={16} /> View all alerts
          </button>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Active listings"
          value={String(listings.filter((item) => item.status === "available").length)}
          hint={`${formatKg(stock)} across all listings`}
          glyph={Storefront}
        />
        <Stat
          label="Stock value"
          value={formatNaira(value)}
          hint="At your asking price per kilo"
          glyph={Plant}
        />
        <Stat
          label="Open enquiries"
          value={String(openEnquiries)}
          hint={openEnquiries ? "Awaiting your reply" : "No buyer waiting"}
          glyph={EnvelopeSimple}
        />
        <Stat
          label="Credit position"
          value={activeLoan ? "Repaying" : apps.length ? "In review" : "No loan"}
          hint={
            activeLoan
              ? `${formatNaira(activeLoan.disbursedAmount ?? activeLoan.amount)} disbursed`
              : "Explore lender products"
          }
          glyph={Wallet}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section className={`${panel} p-5`}>
          <SectionKicker index="01" label="Production log" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">Latest field activity</h2>
          <ul className="mt-4 space-y-3">
            {activities.map((activity) => (
              <li
                key={activity.id}
                className="flex gap-3 border-b border-line pb-3 last:border-0 last:pb-0"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-leaf-soft text-leaf">
                  <Plant size={17} weight="duotone" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-amber">
                    {activity.type} · {activity.date}
                  </p>
                  <p className="text-base text-ink">{activity.note}</p>
                  <p className="text-[13px] text-muted-ink">{activity.crop}</p>
                </div>
              </li>
            ))}
          </ul>
          {!activities.length ? (
            <div className="mt-4">
              <EmptyState
                title="No field activity yet"
                description="Log planting, inputs and harvests to build the record lenders ask for."
                action={
                  <button type="button" onClick={() => onNavigate("farms")} className={btnPrimary}>
                    <Plus size={17} weight="bold" /> Add an activity
                  </button>
                }
              />
            </div>
          ) : null}
        </section>

        <section className={`${panel} p-5`}>
          <SectionKicker index="02" label="Buyer desk" />
          <h2 className="font-display text-2xl font-semibold tracking-tight">Recent enquiries</h2>
          <div className="mt-4 space-y-3">
            {orders.slice(0, 3).map((order) => {
              const buyer = db.users.find((item) => item.id === order.buyerId);
              return (
                <div key={order.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={buyer?.organization ?? buyer?.name ?? "Buyer"} size={30} />
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {buyer?.organization ?? buyer?.name ?? "Buyer"}
                        </p>
                        <p className="text-[13px] text-muted-ink">
                          {formatKg(order.qtyKg)} {order.crop}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-2 text-[13px] text-muted-ink">
                    Offer {formatNaira(order.offeredPrice)}/kg
                    {order.agreedPrice ? ` · agreed ${formatNaira(order.agreedPrice)}/kg` : ""}
                  </p>
                </div>
              );
            })}
            {!orders.length ? (
              <p className="text-base text-muted-ink">
                No enquiries yet. Publish a listing with a clear grade and buyers will find it.
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("marketplace")}
            className={`${btnGhost} mt-4 w-full`}
          >
            Open marketplace <ArrowRight size={16} />
          </button>
        </section>
      </div>
    </div>
  );
}

// Self-contained live weather card for the overview. Pulls a state-level
// Open-Meteo reading (no API key) and never fabricates: shows an honest
// loading / error / empty state when the fetch fails or the state is unknown.
function OverviewWeather({ state }: { state: string }) {
  const [wx, setWx] = useState<{ temp: number; rain: number; prob: number } | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    const coords = resolveStateCoords(state);
    if (!coords) {
      setWx(null);
      setStatus("idle");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
      `&current=temperature_2m,precipitation&daily=precipitation_probability_max&timezone=Africa%2FLagos&forecast_days=1`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("weather"))))
      .then((d) => {
        if (cancelled) return;
        setWx({
          temp: Math.round(d?.current?.temperature_2m ?? 0),
          rain: d?.current?.precipitation ?? 0,
          prob: d?.daily?.precipitation_probability_max?.[0] ?? 0,
        });
        setStatus("idle");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [state]);

  return (
    <section className={`${panel} flex flex-col p-5`}>
      <SectionKicker index="02" label="Live weather" />
      <h2 className="font-display text-2xl font-semibold tracking-tight">{state || "No farm state set"}</h2>
      {status === "loading" ? (
        <p className="mt-4 text-base text-muted-ink">Loading forecast…</p>
      ) : status === "error" ? (
        <p className="mt-4 text-base text-[#8a5510]">Weather service unreachable right now. Try the Weather tab later.</p>
      ) : wx ? (
        <div className="mt-4 space-y-3">
          <div className="flex items-end gap-2">
            <CloudSun size={34} className="text-leaf" weight="duotone" />
            <span className="font-display text-4xl font-semibold tracking-tight">{wx.temp}°C</span>
          </div>
          <p className="text-[14px] text-muted-ink">
            Rainfall now {wx.rain} mm · today&apos;s rain chance {wx.prob}%
          </p>
          {wx.prob > 60 ? (
            <p className="rounded-lg border border-amber/40 bg-amber-soft px-3 py-2 text-[13px] text-[#8a5510]">
              Heavy rain likely — delay fertiliser or spraying.
            </p>
          ) : null}
          <p className="text-[12px] text-muted-ink/80">State-level estimate for {state}; not farm-GPS precise.</p>
        </div>
      ) : (
        <p className="mt-4 text-base text-muted-ink">Register a farm with a known state to see live weather.</p>
      )}
      <button type="button" onClick={() => window.location.assign("#weather")} className={`${btnGhost} mt-auto`}>
        Full 7-day forecast <ArrowRight size={16} />
      </button>
    </section>
  );
}