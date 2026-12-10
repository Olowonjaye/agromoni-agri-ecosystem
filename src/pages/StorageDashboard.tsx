import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  CheckCircle,
  House,
  Plus,
  Snowflake,
  SquaresFour,
  Trash,
  UserCircle,
  Warehouse,
  Gear,
  Receipt,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { StorageFacility, User } from "../types";
import { ROLE_LABEL } from "../types";
import { useStore } from "../lib/store";
import { saveFacility, setFacilityActive } from "../lib/marketplace";
import {
  Avatar,
  EmptyState,
  Field,
  Shell,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
  tnum,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { BusinessProfilePanel, InboxPanel } from "../components/Inbox";
import { Money } from "../components/TransactionBits";
import { StorageBookings } from "./storage/Bookings";
import {
  NotificationsPanel,
  RecordsPanel,
  SettingsPanel,
} from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { roleReports } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;

const FACILITY_TYPES: { value: StorageFacility["type"]; label: string }[] = [
  { value: "warehouse", label: "Warehouse" },
  { value: "cold_room", label: "Cold room" },
  { value: "silo", label: "Silo" },
  { value: "other", label: "Other" },
];

const CROPS = ["Maize", "Rice", "Tomato", "Onion", "Yam", "Cassava", "Sorghum", "Cowpea", "Groundnut", "Pepper"];
const STATES = ["Kaduna", "Kano", "Plateau", "Benue", "Niger", "FCT", "Oyo", "Lagos", "Kwara", "Nasarawa", "Bauchi", "Ogun"];

const TABS: NavTab[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "facilities", label: "Facilities", icon: Warehouse },
  { id: "bookings", label: "Bookings", icon: Snowflake },
  { id: "inbox", label: "Inbox", icon: Bell },
  { id: "reports", label: "Revenue", icon: Receipt },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "profile", label: "Business", icon: UserCircle },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Storage desk", subtitle: "Occupancy, intakes and revenue across your facilities." },
  facilities: { title: "Facilities", subtitle: "Capacity, conditions, crops accepted and monthly rates." },
  bookings: { title: "Storage bookings", subtitle: "Accept space requests, check stock in and out, record payment." },
  inbox: { title: "Inbox", subtitle: "Booking notifications and messages from farmers." },
  profile: { title: "Business profile", subtitle: "The verified operator identity farmers see before booking." },
  reports: { title: "Revenue reports", subtitle: "Every storage booking, invoice and settlement on your account." },
  connections: { title: "Connections", subtitle: "Farmers and buyers who store produce with you." },
  notifications: { title: "Notifications", subtitle: "Booking and account alerts." },
  settings: { title: "Settings", subtitle: "Account details and security controls." },
};

type FacilityDraft = Omit<StorageFacility, "id" | "providerId" | "createdAt" | "occupiedTonnes"> & { id?: string };

function blankFacility(state: string): FacilityDraft {
  return {
    name: "",
    state,
    lga: "",
    type: "warehouse",
    capacityTonnes: 200,
    conditions: "",
    supportedCrops: [],
    ratePerTonneMonth: 8000,
    photo: "",
    active: true,
  };
}

export function StorageDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("overview");
  const reduce = useReducedMotion();
  const heading = HEADINGS[tab] ?? HEADINGS.overview;

  return (
    <Shell user={user} tabs={TABS} active={tab} onChange={setTab} title={heading.title} subtitle={heading.subtitle}>
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={reduce ? undefined : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: easeOut }}
        >
          {tab === "overview" ? <StorageOverview user={user} onGo={setTab} /> : null}
          {tab === "facilities" ? <FacilitiesPanel user={user} /> : null}
          {tab === "bookings" ? <StorageBookings user={user} /> : null}
          {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("inbox")} /> : null}
          {tab === "inbox" ? <InboxPanel user={user} /> : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <BusinessProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "reports" ? (
            <RecordsPanel
              title="Revenue reports"
              subtitle="Storage bookings, invoices and settlements across your facilities."
              rows={roleReports(db, user)}
            />
          ) : null}
          {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
          {tab === "settings" ? <SettingsPanel user={user} /> : null}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function StorageOverview({ user, onGo }: { user: User; onGo: (tab: string) => void }) {
  const { db } = useStore();
  const facilities = useMemo(
    () => db.storageFacilities.filter((facility) => facility.providerId === user.id),
    [db.storageFacilities, user.id],
  );
  const bookings = db.storageBookings.filter((booking) => booking.providerId === user.id);
  const pending = bookings.filter((booking) => booking.status === "requested");
  const stored = bookings.filter((booking) => booking.status === "stored");
  const capacity = facilities.reduce((sum, facility) => sum + facility.capacityTonnes, 0);
  const occupied = facilities.reduce((sum, facility) => sum + facility.occupiedTonnes, 0);
  const revenue = bookings
    .filter((booking) => booking.paymentStatus === "paid")
    .reduce((sum, booking) => sum + booking.total, 0);
  const recent = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const fill = capacity > 0 ? Math.round((occupied / capacity) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={user.businessName || user.name} size={56} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">{user.businessName || user.name}</h2>
                <StatusBadge status={user.verification} />
              </div>
              <p className="mt-1 text-sm text-muted-ink">
                {ROLE_LABEL[user.role]} · {user.lga ? `${user.lga}, ` : ""}
                {user.state || "Nigeria"}
              </p>
              <p className="mt-1 text-[13px] text-muted-ink">
                {facilities.length} facilities · <span className={tnum}>{capacity.toFixed(0)}</span> t capacity ·{" "}
                {fill}% filled
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => onGo("bookings")}>
              <Snowflake size={16} weight="bold" /> {pending.length} space requests
            </button>
            <button type="button" className={btnGhost} onClick={() => onGo("facilities")}>
              Manage facilities
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Space requests" value={String(pending.length)} hint="Awaiting your decision" glyph={Snowflake} />
        <Stat label="Tonnes in store" value={`${occupied.toFixed(1)} t`} hint={`${stored.length} active bookings`} glyph={SquaresFour} />
        <Stat label="Capacity" value={`${capacity.toFixed(0)} t`} hint={`${facilities.filter((f) => f.active).length} facilities live`} glyph={Warehouse} />
        <Stat label="Recorded revenue" value={`₦${Math.round(revenue).toLocaleString("en-NG")}`} hint="Bookings marked paid" glyph={CheckCircle} />
      </div>

      <section className={`${panel} overflow-hidden`}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h3 className="font-display text-lg font-semibold text-ink">Latest bookings</h3>
          <button
            type="button"
            className="text-[13px] font-semibold text-leaf-dark hover:underline"
            onClick={() => onGo("bookings")}
          >
            Open desk
          </button>
        </div>
        {recent.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              glyph={Snowflake}
              title="No bookings yet"
              description="Publish a facility with capacity and rate and farmers can reserve space immediately."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((booking) => (
              <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {booking.tonnes} t of {booking.crop}
                  </p>
                  <p className="text-[13px] text-muted-ink">
                    <span className="font-mono">{booking.ref}</span> · {booking.months} months
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink">
                    <Money value={booking.total} />
                  </span>
                  <StatusBadge status={booking.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FacilitiesPanel({ user }: { user: User }) {
  const { db } = useStore();
  const facilities = db.storageFacilities.filter((facility) => facility.providerId === user.id);
  const [draft, setDraft] = useState<FacilityDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const startEdit = (facility: StorageFacility) =>
    setDraft({
      id: facility.id,
      name: facility.name,
      state: facility.state,
      lga: facility.lga,
      type: facility.type,
      capacityTonnes: facility.capacityTonnes,
      conditions: facility.conditions,
      supportedCrops: facility.supportedCrops,
      ratePerTonneMonth: facility.ratePerTonneMonth,
      photo: facility.photo,
      active: facility.active,
    });

  const toggleCrop = (crop: string) => {
    if (!draft) return;
    const next = draft.supportedCrops.includes(crop)
      ? draft.supportedCrops.filter((item) => item !== crop)
      : [...draft.supportedCrops, crop];
    setDraft({ ...draft, supportedCrops: next });
  };

  const submit = async () => {
    if (!draft) return;
    setBusy(true);
    const ok = await saveFacility(draft);
    setBusy(false);
    if (ok) setDraft(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">Your facilities</h3>
          <p className="text-[13px] text-muted-ink">Farmers see capacity, conditions and rate per tonne per month.</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setDraft(blankFacility(user.state || "Kaduna"))}>
          <Plus size={16} weight="bold" /> Add facility
        </button>
      </div>

      {draft ? (
        <form
          className={`${panel} p-4 sm:p-5`}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <h4 className="font-display text-base font-semibold text-ink">
            {draft.id ? "Edit facility" : "New facility"}
          </h4>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Facility name" htmlFor="f-name">
              <input
                id="f-name"
                required
                className={inputCls}
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="Sabon Gari Grain Warehouse"
              />
            </Field>
            <Field label="Type" htmlFor="f-type">
              <select
                id="f-type"
                className={inputCls}
                value={draft.type}
                onChange={(event) =>
                  setDraft({ ...draft, type: event.target.value as StorageFacility["type"] })
                }
              >
                {FACILITY_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="State" htmlFor="f-state">
              <select
                id="f-state"
                className={inputCls}
                value={draft.state}
                onChange={(event) => setDraft({ ...draft, state: event.target.value })}
              >
                {STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="LGA / town" htmlFor="f-lga">
              <input
                id="f-lga"
                required
                className={inputCls}
                value={draft.lga}
                onChange={(event) => setDraft({ ...draft, lga: event.target.value })}
                placeholder="Zaria"
              />
            </Field>
            <Field label="Capacity (tonnes)" htmlFor="f-cap">
              <input
                id="f-cap"
                type="number"
                min={1}
                className={inputCls}
                value={draft.capacityTonnes}
                onChange={(event) => setDraft({ ...draft, capacityTonnes: Number(event.target.value) })}
              />
            </Field>
            <Field label="Rate per tonne / month (₦)" htmlFor="f-rate">
              <input
                id="f-rate"
                type="number"
                min={0}
                className={inputCls}
                value={draft.ratePerTonneMonth}
                onChange={(event) => setDraft({ ...draft, ratePerTonneMonth: Number(event.target.value) })}
              />
            </Field>
            <Field label="Photo URL" htmlFor="f-photo">
              <input
                id="f-photo"
                className={inputCls}
                value={draft.photo}
                onChange={(event) => setDraft({ ...draft, photo: event.target.value })}
                placeholder="Optional hosted image"
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Storage conditions" htmlFor="f-cond">
                <input
                  id="f-cond"
                  className={inputCls}
                  value={draft.conditions}
                  onChange={(event) => setDraft({ ...draft, conditions: event.target.value })}
                  placeholder="Fumigated · pallets · 2–8°C cold chain"
                />
              </Field>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-1.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">
              Crops accepted
            </p>
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-line bg-canvas/60 p-2">
              {CROPS.map((crop) => {
                const on = draft.supportedCrops.includes(crop);
                return (
                  <button
                    key={crop}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleCrop(crop)}
                    className={`rounded-full border px-2.5 py-1 text-[13px] font-semibold transition ${
                      on ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
                    }`}
                  >
                    {crop}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
              className="h-4 w-4 rounded border-line text-leaf focus:ring-leaf"
            />
            Listed in the farmer services directory
          </label>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className={btnPrimary} disabled={busy || !draft.name.trim()}>
              <CheckCircle size={16} weight="bold" /> Save facility
            </button>
            <button type="button" className={btnGhost} onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {facilities.length === 0 ? (
        <EmptyState
          glyph={Warehouse}
          title="No facilities yet"
          description="Add a warehouse, cold room or silo with capacity and a monthly rate to start receiving bookings."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {facilities.map((facility) => {
            const fill =
              facility.capacityTonnes > 0
                ? Math.min(100, Math.round((facility.occupiedTonnes / facility.capacityTonnes) * 100))
                : 0;
            return (
              <article key={facility.id} className={`${panel} overflow-hidden`}>
                <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <h4 className="truncate font-display text-base font-semibold text-ink">{facility.name}</h4>
                    <p className="text-[13px] text-muted-ink">
                      {facility.lga}, {facility.state} · {FACILITY_TYPES.find((t) => t.value === facility.type)?.label}
                    </p>
                  </div>
                  <StatusBadge status={facility.active ? "active" : "paused"} />
                </div>
                <div className="px-4 pb-3 sm:px-5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${fill}%` }} />
                  </div>
                  <p className="mt-1.5 text-[13px] text-muted-ink">
                    <span className={tnum}>{facility.occupiedTonnes.toFixed(1)}</span> of{" "}
                    <span className={tnum}>{facility.capacityTonnes.toFixed(0)}</span> tonnes used · ₦
                    {facility.ratePerTonneMonth.toLocaleString("en-NG")}/t/month
                  </p>
                  {facility.supportedCrops.length ? (
                    <p className="mt-1 text-[13px] text-muted-ink">Accepts {facility.supportedCrops.join(", ")}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-[13px] font-semibold sm:px-5">
                  <button type="button" onClick={() => startEdit(facility)} className="text-leaf-dark hover:underline">
                    Edit facility
                  </button>
                  <button
                    type="button"
                    onClick={() => void setFacilityActive(facility.id, !facility.active)}
                    className="text-muted-ink hover:underline"
                  >
                    {facility.active ? "Unlist" : "List again"}
                  </button>
                  <span className="ml-auto inline-flex items-center gap-1 text-muted-ink">
                    <Trash size={14} /> Kept for booking history
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}