// Buyer logistics — provider browsing and booking forms.
// Managed bookings live in ./LogisticsBookings.tsx.
import { useState } from "react";
import { ArrowRight, Package, Truck, Warehouse } from "@phosphor-icons/react";
import type { Order, StorageFacility, TransportService, User } from "../../types";
import { formatKg, formatNaira } from "../../types";
import { useStore } from "../../lib/store";
import { CropSelect } from "../../components/CropPicker";
import {
  Avatar,
  EmptyState,
  Field,
  SectionKicker,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
  tnum,
} from "../../components/Shell";
import { createStorageBooking, createTransportBooking } from "../../lib/marketplace";
import { StorageBookingCard, TransportBookingCard } from "./LogisticsBookings";

const VIEWS = [
  { id: "transport", label: "Transport", icon: Truck },
  { id: "storage", label: "Storage", icon: Warehouse },
  { id: "bookings", label: "My bookings", icon: Package },
] as const;

type View = (typeof VIEWS)[number]["id"];

export function BuyerLogistics({ user }: { user: User }) {
  const { db } = useStore();
  const [view, setView] = useState<View>("transport");

  const orders = db.orders.filter(
    (order) => order.buyerId === user.id && (order.status === "ordered" || order.status === "delivered"),
  );
  const transportBookings = db.transportBookings.filter((booking) => booking.customerId === user.id);
  const storageBookings = db.storageBookings.filter((booking) => booking.customerId === user.id);
  const services = db.transportServices.filter((service) => service.available);
  const facilities = db.storageFacilities.filter((facility) => facility.active);
  const totalBookings = transportBookings.length + storageBookings.length;

  return (
    <div className="space-y-5">
      <div className={`${panel} flex flex-wrap items-center gap-2 p-2`}>
        {VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={view === item.id}
            onClick={() => setView(item.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              view === item.id ? "bg-leaf text-white" : "text-ink hover:bg-canvas"
            }`}
          >
            <item.icon size={17} weight="bold" />
            {item.label}
            {item.id === "bookings" ? (
              <span className={`rounded-full px-1.5 text-[13px] ${view === item.id ? "bg-white/20" : "bg-canvas"}`}>
                {totalBookings}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {view === "transport" ? (
        <div className="space-y-4">
          <SectionKicker index="01" label="Haulage providers" />
          <p className="text-sm text-muted-ink">
            Move consignments from farm gate to your depot. Rates are per kilometre with a minimum charge.
          </p>
          {services.length === 0 ? (
            <EmptyState
              glyph={Truck}
              title="No haulage providers listed"
              description="Transport providers publish their coverage as soon as they register. Check back shortly."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {services.map((service) => (
                <TransportProviderCard
                  key={service.id}
                  service={service}
                  orders={orders}
                  transporter={db.users.find((item) => item.id === service.transporterId)}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {view === "storage" ? (
        <div className="space-y-4">
          <SectionKicker index="02" label="Storage facilities" />
          <p className="text-sm text-muted-ink">
            Hold stock until prices firm up. Space is billed per tonne per month.
          </p>
          {facilities.length === 0 ? (
            <EmptyState
              glyph={Warehouse}
              title="No storage space listed"
              description="Operators publish warehouse, silo and cold-room capacity here once they are verified."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {facilities.map((facility) => (
                <StorageFacilityCard
                  key={facility.id}
                  facility={facility}
                  orders={orders}
                  operator={db.users.find((item) => item.id === facility.providerId)}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {view === "bookings" ? (
        <div className="space-y-5">
          <div>
            <SectionKicker index="03" label="Haulage bookings" />
            {transportBookings.length === 0 ? (
              <EmptyState
                glyph={Truck}
                title="No haulage bookings yet"
                description="Request a movement from the Transport tab and it will appear here."
              />
            ) : (
              <div className="mt-3 space-y-4">
                {transportBookings.map((booking) => (
                  <TransportBookingCard key={booking.id} booking={booking} buyer={user} />
                ))}
              </div>
            )}
          </div>
          <div>
            <SectionKicker index="04" label="Storage bookings" />
            {storageBookings.length === 0 ? (
              <EmptyState
                glyph={Warehouse}
                title="No storage bookings yet"
                description="Reserve space from the Storage tab to track intake and release here."
              />
            ) : (
              <div className="mt-3 space-y-4">
                {storageBookings.map((booking) => (
                  <StorageBookingCard key={booking.id} booking={booking} buyer={user} />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TransportProviderCard({
  service,
  orders,
  transporter,
}: {
  service: TransportService;
  orders: Order[];
  transporter?: User;
}) {
  const [open, setOpen] = useState(false);
  const [cargo, setCargo] = useState("");
  const [weight, setWeight] = useState("1000");
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [date, setDate] = useState("");
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <article className={`${panel} overflow-hidden`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <Avatar name={transporter?.organization ?? transporter?.name ?? "Transporter"} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-semibold text-ink">
              {transporter?.organization ?? transporter?.name ?? "Transport provider"}
            </p>
            <p className="text-[13px] text-muted-ink">
              {formatNaira(service.ratePerKm)}/km · minimum {formatNaira(service.minCharge)}
            </p>
          </div>
          <StatusBadge status={transporter?.verification ?? "unverified"} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {service.coverageStates.slice(0, 6).map((state) => (
            <span key={state} className="rounded-full bg-leaf-soft px-2 py-0.5 text-[13px] font-semibold text-leaf-dark">
              {state}
            </span>
          ))}
          {service.coverageStates.length > 6 ? (
            <span className="text-[13px] text-muted-ink">+{service.coverageStates.length - 6} more</span>
          ) : null}
        </div>
        {service.notes ? <p className="mt-2 text-sm text-muted-ink">{service.notes}</p> : null}
        <button type="button" className={`${open ? btnGhost : btnPrimary} mt-3`} onClick={() => setOpen(!open)}>
          <Truck size={16} weight="bold" /> {open ? "Close request" : "Request haulage"}
        </button>
      </div>

      {open ? (
        <form
          className="grid grid-cols-1 gap-3 border-t border-line bg-canvas/60 p-4 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!cargo.trim() || !pickup.trim() || !dropoff.trim()) return;
            setBusy(true);
            await createTransportBooking({
              transporterId: service.transporterId,
              cargo: cargo.trim(),
              weightKg: Number(weight) || 0,
              pickup: pickup.trim(),
              dropoff: dropoff.trim(),
              pickupDate: date,
              orderId: orderId || undefined,
            });
            setBusy(false);
            setOpen(false);
          }}
        >
          <Field label="Cargo" htmlFor={`cargo-${service.id}`}>
            <input
              id={`cargo-${service.id}`}
              className={inputCls}
              value={cargo}
              onChange={(event) => setCargo(event.target.value)}
              placeholder="Dried maize in 50kg bags"
              required
            />
          </Field>
          <Field label="Weight (kg)" htmlFor={`weight-${service.id}`}>
            <input
              id={`weight-${service.id}`}
              type="number"
              min="1"
              className={inputCls}
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
            />
          </Field>
          <Field label="Pickup location" htmlFor={`pickup-${service.id}`}>
            <input
              id={`pickup-${service.id}`}
              className={inputCls}
              value={pickup}
              onChange={(event) => setPickup(event.target.value)}
              placeholder="Ikorodu farm cluster, Lagos"
              required
            />
          </Field>
          <Field label="Drop-off location" htmlFor={`dropoff-${service.id}`}>
            <input
              id={`dropoff-${service.id}`}
              className={inputCls}
              value={dropoff}
              onChange={(event) => setDropoff(event.target.value)}
              placeholder="Apapa depot, Lagos"
              required
            />
          </Field>
          <Field label="Pickup date" htmlFor={`date-${service.id}`}>
            <input
              id={`date-${service.id}`}
              type="date"
              className={inputCls}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
          <Field label="Link to produce order (optional)" htmlFor={`order-${service.id}`}>
            <select
              id={`order-${service.id}`}
              className={inputCls}
              value={orderId}
              onChange={(event) => setOrderId(event.target.value)}
            >
              <option value="">No linked order</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {`${order.crop} · ${formatKg(order.qtyKg)} · ${order.status}`}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <button type="submit" className={btnPrimary} disabled={busy}>
              <ArrowRight size={16} weight="bold" /> Send request
            </button>
          </div>
        </form>
      ) : null}
    </article>
  );
}

function StorageFacilityCard({
  facility,
  orders,
  operator,
}: {
  facility: StorageFacility;
  orders: Order[];
  operator?: User;
}) {
  const [open, setOpen] = useState(false);
  const [crop, setCrop] = useState<string>("Maize");
  const [tonnes, setTonnes] = useState("5");
  const [startDate, setStartDate] = useState("");
  const [months, setMonths] = useState("3");
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);

  const free = Math.max(0, facility.capacityTonnes - facility.occupiedTonnes);
  const estimate = (Number(tonnes) || 0) * (Number(months) || 0) * facility.ratePerTonneMonth;

  return (
    <article className={`${panel} overflow-hidden`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <Avatar name={facility.name} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-semibold text-ink">{facility.name}</p>
            <p className="text-[13px] text-muted-ink">
              {facility.lga}, {facility.state} · {operator?.organization ?? operator?.name ?? "Operator"}
            </p>
          </div>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-[13px]">
          <div>
            <dt className="text-muted-ink">Free space</dt>
            <dd className={`font-semibold text-ink ${tnum}`}>{free.toLocaleString("en-NG")} t</dd>
          </div>
          <div>
            <dt className="text-muted-ink">Type</dt>
            <dd className="font-semibold capitalize text-ink">{facility.type.replace(/_/g, " ")}</dd>
          </div>
          <div>
            <dt className="text-muted-ink">Rate</dt>
            <dd className={`font-semibold text-ink ${tnum}`}>{formatNaira(facility.ratePerTonneMonth)}/t</dd>
          </div>
        </dl>
        {facility.conditions ? <p className="mt-2 text-sm text-muted-ink">{facility.conditions}</p> : null}
        <button type="button" className={`${open ? btnGhost : btnPrimary} mt-3`} onClick={() => setOpen(!open)}>
          <Warehouse size={16} weight="bold" /> {open ? "Close booking" : "Reserve space"}
        </button>
      </div>

      {open ? (
        <form
          className="grid grid-cols-1 gap-3 border-t border-line bg-canvas/60 p-4 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            await createStorageBooking({
              facility,
              crop,
              tonnes: Number(tonnes) || 0,
              startDate,
              months: Number(months) || 1,
              orderId: orderId || undefined,
            });
            setBusy(false);
            setOpen(false);
          }}
        >
          <Field label="Crop" htmlFor={`crop-${facility.id}`}>
            <CropSelect id={`crop-${facility.id}`} value={crop} onChange={setCrop} />
          </Field>
          <Field label="Tonnes" htmlFor={`tonnes-${facility.id}`}>
            <input
              id={`tonnes-${facility.id}`}
              type="number"
              min="1"
              className={inputCls}
              value={tonnes}
              onChange={(event) => setTonnes(event.target.value)}
            />
          </Field>
          <Field label="Start date" htmlFor={`start-${facility.id}`}>
            <input
              id={`start-${facility.id}`}
              type="date"
              className={inputCls}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </Field>
          <Field label="Months" htmlFor={`months-${facility.id}`}>
            <input
              id={`months-${facility.id}`}
              type="number"
              min="1"
              className={inputCls}
              value={months}
              onChange={(event) => setMonths(event.target.value)}
            />
          </Field>
          <Field label="Link to produce order (optional)" htmlFor={`st-order-${facility.id}`}>
            <select
              id={`st-order-${facility.id}`}
              className={inputCls}
              value={orderId}
              onChange={(event) => setOrderId(event.target.value)}
            >
              <option value="">No linked order</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {`${order.crop} · ${formatKg(order.qtyKg)} · ${order.status}`}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col justify-end gap-2">
            <p className="text-[13px] text-muted-ink">
              Estimated {formatNaira(estimate)} for {Number(months) || 0} month(s).
            </p>
            <button type="submit" className={btnPrimary} disabled={busy}>
              <ArrowRight size={16} weight="bold" /> Send request
            </button>
          </div>
        </form>
      ) : null}
    </article>
  );
}