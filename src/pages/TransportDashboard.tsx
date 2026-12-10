import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  CheckCircle,
  House,
  MapPin,
  Plus,
  Trash,
  Truck,
  UserCircle,
  Wallet,
  Gear,
  FileText,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { TransportBooking, User, Vehicle, VehicleType } from "../types";
import { NIGERIA_STATES, ROLE_LABEL } from "../types";
import { useStore } from "../lib/store";
import {
  deleteVehicle,
  saveTransportService,
  saveVehicle,
  userName,
} from "../lib/marketplace";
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
import { TransportRequests } from "./transport/Requests";
import {
  NotificationsPanel,
  RecordsPanel,
  SettingsPanel,
} from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { roleReports } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;
const VEHICLE_TYPES = ["Truck", "Van", "Trailer", "Tricycle"] as const;
const COVERAGE = ["Kaduna", "Kano", "Plateau", "Benue", "Niger", "FCT", "Oyo", "Lagos", "Kwara", "Nasarawa", "Bauchi", "Ogun"];

const TABS: NavTab[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "requests", label: "Requests", icon: Truck },
  { id: "fleet", label: "Fleet & rates", icon: Wallet },
  { id: "inbox", label: "Inbox", icon: Bell },
  { id: "reports", label: "Revenue", icon: FileText },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "profile", label: "Business", icon: UserCircle },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Haulage desk", subtitle: "Requests, fleet readiness and delivered volume at a glance." },
  requests: { title: "Haulage requests", subtitle: "Quote, dispatch and close farmer cargo requests with a tracked reference." },
  fleet: { title: "Fleet & haulage rates", subtitle: "Vehicles, coverage states and per-kilometre pricing." },
  inbox: { title: "Inbox", subtitle: "Booking notifications and direct messages from farmers." },
  profile: { title: "Business profile", subtitle: "The verified transporter identity customers see before booking." },
  reports: { title: "Revenue reports", subtitle: "Every haulage booking, quote and settlement on your account." },
  connections: { title: "Connections", subtitle: "Farmers and buyers who book your fleet." },
  notifications: { title: "Notifications", subtitle: "Booking and account alerts." },
  settings: { title: "Settings", subtitle: "Account details and security controls." },
};

export function TransportDashboard({ user }: { user: User }) {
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
          {tab === "overview" ? <TransportOverview user={user} onGo={setTab} /> : null}
          {tab === "requests" ? <TransportRequests user={user} /> : null}
          {tab === "fleet" ? <FleetPanel user={user} /> : null}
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
              subtitle="Haulage bookings, quotes and settlements across your fleet."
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

function TransportOverview({ user, onGo }: { user: User; onGo: (tab: string) => void }) {
  const { db } = useStore();
  const bookings = useMemo(
    () => db.transportBookings.filter((booking) => booking.transporterId === user.id),
    [db.transportBookings, user.id],
  );
  const vehicles = db.vehicles.filter((vehicle) => vehicle.transporterId === user.id);
  const service = db.transportServices.find((item) => item.transporterId === user.id);
  const requested = bookings.filter((booking) => booking.status === "requested");
  const active = bookings.filter((booking) => ["accepted", "in_transit"].includes(booking.status));
  const delivered = bookings.filter((booking) => ["delivered", "completed"].includes(booking.status));
  const earned = bookings
    .filter((booking) => booking.paymentStatus === "paid")
    .reduce((sum, booking) => sum + (booking.quotedPrice ?? 0), 0);
  const tonnes = delivered.reduce((sum, booking) => sum + booking.weightKg, 0) / 1000;
  const recent = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const unread = db.notifications.filter((item) => item.userId === user.id && !item.read);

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
                {service ? <StatusBadge status={service.available ? "available" : "paused"} /> : null}
              </div>
              <p className="mt-1 text-sm text-muted-ink">
                {ROLE_LABEL[user.role]} · {service ? `${service.coverageStates.length} states covered` : "No coverage set"}
              </p>
              <p className="mt-1 text-[13px] text-muted-ink">
                {vehicles.length} vehicles · {service ? `₦${service.ratePerKm.toLocaleString("en-NG")}/km` : "Rate not set"} ·{" "}
                {booking(bookings.length)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => onGo("requests")}>
              <Truck size={16} weight="bold" /> {requested.length} new requests
            </button>
            <button type="button" className={btnGhost} onClick={() => onGo("fleet")}>
              Fleet & rates
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Awaiting quote" value={String(requested.length)} hint="Requests nobody has priced" glyph={Truck} />
        <Stat label="In progress" value={String(active.length)} hint="Accepted or on the road" glyph={MapPin} />
        <Stat label="Delivered volume" value={`${tonnes.toFixed(1)} t`} hint={`${delivered.length} completed trips`} glyph={CheckCircle} />
        <Stat label="Settled earnings" value={`₦${Math.round(earned).toLocaleString("en-NG")}`} hint="Bookings marked paid" glyph={Wallet} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={`${panel} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <h3 className="font-display text-lg font-semibold text-ink">Recent requests</h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-leaf-dark hover:underline"
              onClick={() => onGo("requests")}
            >
              Open desk <ArrowRight size={14} weight="bold" />
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                glyph={Truck}
                title="No haulage requests yet"
                description="Farmers booking produce movements in your coverage states will appear here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((booking) => (
                <li key={booking.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{booking.cargo}</p>
                    <p className="truncate text-[13px] text-muted-ink">
                      {booking.pickup} → {booking.dropoff}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-ink">
                      {booking.quotedPrice ? <Money value={booking.quotedPrice} /> : "—"}
                    </p>
                    <StatusBadge status={booking.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${panel} overflow-hidden`}>
          <div className="border-b border-line px-4 py-3 sm:px-5">
            <h3 className="font-display text-lg font-semibold text-ink">Fleet readiness</h3>
            <p className="text-[13px] text-muted-ink">Capacity you can promise on a quotation.</p>
          </div>
          {vehicles.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                glyph={Truck}
                title="No vehicles added"
                description="Add a plate and capacity so customers know what you can haul."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {vehicles.map((vehicle) => (
                <li key={vehicle.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {vehicle.type} · {vehicle.plate}
                    </p>
                    <p className="text-[13px] text-muted-ink">
                      <span className={tnum}>{(vehicle.capacityKg / 1000).toFixed(1)}</span> tonnes
                    </p>
                  </div>
                  <Truck size={20} weight="duotone" className="shrink-0 text-leaf" />
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-line px-4 py-3 text-[13px] text-muted-ink sm:px-5">
            {unread.length ? `${unread.length} unread alerts in your inbox.` : "No unread alerts."}
          </p>
        </section>
      </div>
    </div>
  );
}

function booking(count: number): string {
  return `${count} request${count === 1 ? "" : "s"} lifetime`;
}

type VehicleDraft = Omit<Vehicle, "id" | "transporterId" | "createdAt"> & { id?: string };

function blankVehicle(): VehicleDraft {
  return { type: "Truck", plate: "", capacityKg: 10000, photo: "" };
}

function FleetPanel({ user }: { user: User }) {
  const { db } = useStore();
  const vehicles = db.vehicles.filter((vehicle) => vehicle.transporterId === user.id);
  const service = db.transportServices.find((item) => item.transporterId === user.id);

  const [draft, setDraft] = useState<VehicleDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const [coverage, setCoverage] = useState<string[]>(service?.coverageStates ?? []);
  const [rate, setRate] = useState(service?.ratePerKm ?? 850);
  const [minCharge, setMinCharge] = useState(service?.minCharge ?? 45000);
  const [available, setAvailable] = useState(service?.available ?? true);
  const [notes, setNotes] = useState(service?.notes ?? "");

  const toggleState = (state: string) =>
    setCoverage((prev) => (prev.includes(state) ? prev.filter((item) => item !== state) : [...prev, state]));

  const saveDraft = async () => {
    if (!draft) return;
    setBusy(true);
    const ok = await saveVehicle(draft);
    setBusy(false);
    if (ok) setDraft(null);
  };

  return (
    <div className="space-y-6">
      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">Vehicles</h3>
            <p className="text-[13px] text-muted-ink">Plate, type and payload capacity shown on your profile.</p>
          </div>
          <button type="button" className={btnPrimary} onClick={() => setDraft(blankVehicle())}>
            <Plus size={16} weight="bold" /> Add vehicle
          </button>
        </div>

        {draft ? (
          <form
            className="grid grid-cols-1 gap-4 border-b border-line bg-canvas/50 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              void saveDraft();
            }}
          >
            <Field label="Vehicle type" htmlFor="v-type">
              <select
                id="v-type"
                className={inputCls}
                value={draft.type}
                onChange={(event) => setDraft({ ...draft, type: event.target.value as VehicleType })}
              >
                {VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Plate number" htmlFor="v-plate">
              <input
                id="v-plate"
                required
                className={inputCls}
                value={draft.plate}
                onChange={(event) => setDraft({ ...draft, plate: event.target.value.toUpperCase() })}
                placeholder="KAD 234 XA"
              />
            </Field>
            <Field label="Capacity (kg)" htmlFor="v-cap">
              <input
                id="v-cap"
                type="number"
                min={100}
                className={inputCls}
                value={draft.capacityKg}
                onChange={(event) => setDraft({ ...draft, capacityKg: Number(event.target.value) })}
              />
            </Field>
            <Field label="Photo URL" htmlFor="v-photo">
              <input
                id="v-photo"
                className={inputCls}
                value={draft.photo}
                onChange={(event) => setDraft({ ...draft, photo: event.target.value })}
                placeholder="Optional hosted image"
              />
            </Field>
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
              <button type="submit" className={btnPrimary} disabled={busy || !draft.plate.trim()}>
                <CheckCircle size={16} weight="bold" /> Save vehicle
              </button>
              <button type="button" className={btnGhost} onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {vehicles.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              glyph={Truck}
              title="Fleet is empty"
              description="Add at least one vehicle so customers can judge whether you can carry their load."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {vehicles.map((vehicle) => (
              <li key={vehicle.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {vehicle.type} · <span className="font-mono">{vehicle.plate}</span>
                  </p>
                  <p className="text-[13px] text-muted-ink">
                    <span className={tnum}>{(vehicle.capacityKg / 1000).toFixed(1)}</span> tonnes payload
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteVehicle(vehicle.id)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-ink transition hover:text-[#a32a1e]"
                >
                  <Trash size={15} /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form
        className={`${panel} p-4 sm:p-5`}
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          void saveTransportService({
            coverageStates: coverage,
            ratePerKm: rate,
            minCharge,
            available,
            notes,
          }).then(() => setBusy(false));
        }}
      >
        <h3 className="font-display text-lg font-semibold text-ink">Haulage terms</h3>
        <p className="text-[13px] text-muted-ink">Farmers see this rate card when they pick a transporter.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Rate per km (₦)" htmlFor="t-rate">
            <input
              id="t-rate"
              type="number"
              min={0}
              className={inputCls}
              value={rate}
              onChange={(event) => setRate(Number(event.target.value))}
            />
          </Field>
          <Field label="Minimum charge (₦)" htmlFor="t-min">
            <input
              id="t-min"
              type="number"
              min={0}
              className={inputCls}
              value={minCharge}
              onChange={(event) => setMinCharge(Number(event.target.value))}
            />
          </Field>
          <div className="flex items-end">
            <label className="flex items-center gap-2 pb-3 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={available}
                onChange={(event) => setAvailable(event.target.checked)}
                className="h-4 w-4 rounded border-line text-leaf focus:ring-leaf"
              />
              Accepting new bookings
            </label>
          </div>
        </div>
        <div className="mt-4">
          <p className="mb-1.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">
            Coverage states
          </p>
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-line bg-canvas/60 p-2">
            {COVERAGE.map((state) => {
              const on = coverage.includes(state);
              return (
                <button
                  key={state}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleState(state)}
                  className={`rounded-full border px-2.5 py-1 text-[13px] font-semibold transition ${
                    on ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
                  }`}
                >
                  {state}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-[13px] text-muted-ink">
            Browse all {Object.keys(NIGERIA_STATES).length} states from your business profile.
          </p>
        </div>
        <div className="mt-4">
          <Field label="Notes for farmers" htmlFor="t-notes">
            <textarea
              id="t-notes"
              className={`${inputCls} min-h-[90px]`}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Loading crew, tarpaulin cover, cold-chain options, typical lead time."
            />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save haulage terms
          </button>
        </div>
      </form>
    </div>
  );
}

export function transportCustomer(booking: TransportBooking): string {
  return userName(booking.customerId);
}