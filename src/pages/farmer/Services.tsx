import { useMemo, useState } from "react";
import {
  ArrowRight,
  CaretDown,
  CheckCircle,
  Snowflake,
  Tractor,
  Truck,
  Warehouse,
  X,
} from "@phosphor-icons/react";
import type {
  InputProduct,
  StorageFacility,
  TransportBooking,
  TransportService,
  User,
  Vehicle,
} from "../../types";
import { useStore } from "../../lib/store";
import {
  appendOrderMessage,
  createStorageBooking,
  createTransportBooking,
  placeInputOrder,
  productImage,
  saveReview,
  setInputOrderStatus,
  setStorageBookingStatus,
  setTransportBookingStatus,
  userName,
} from "../../lib/marketplace";
import {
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
import {
  Conversation,
  Money,
  PaymentControl,
  RefBlock,
  ReviewBlock,
  StatusTrail,
} from "../../components/TransactionBits";
import { CropSelect } from "../../components/CropPicker";

const CATEGORY_LABEL: Record<InputProduct["category"], string> = {
  fertilizers: "Fertiliser",
  seeds: "Seed",
  crop_protection: "Crop protection",
  machinery: "Machinery",
  irrigation: "Irrigation",
  animal_feed: "Animal feed",
  tools: "Tools",
  other: "Other",
};

const CROP_CHOICES = ["Maize", "Rice", "Tomato", "Onion", "Yam", "Cassava", "Sorghum", "Cowpea", "Groundnut"];

type Domain = "inputs" | "transport" | "storage";

export function FarmerServices({ user }: { user: User }) {
  const { db } = useStore();
  const [domain, setDomain] = useState<Domain>("inputs");
  const [showMine, setShowMine] = useState(false);

  const products = db.inputProducts.filter((product) => product.active);
  const services = db.transportServices;
  const facilities = db.storageFacilities.filter((facility) => facility.active);
  const myInputOrders = db.inputOrders.filter((order) => order.customerId === user.id);
  const myTrips = db.transportBookings.filter((booking) => booking.customerId === user.id);
  const mySpace = db.storageBookings.filter((booking) => booking.customerId === user.id);
  const mineCount = myInputOrders.length + myTrips.length + mySpace.length;

  const domains: { id: Domain; label: string; count: number; icon: typeof Truck }[] = [
    { id: "inputs", label: "Inputs", count: products.length, icon: Warehouse },
    { id: "transport", label: "Transport", count: services.length, icon: Truck },
    { id: "storage", label: "Storage", count: facilities.length, icon: Snowflake },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {domains.map((item) => {
          const Icon = item.icon;
          const on = !showMine && domain === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDomain(item.id);
                setShowMine(false);
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                on ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
              }`}
            >
              <Icon size={15} weight={on ? "fill" : "regular"} /> {item.label} ({item.count})
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowMine(true)}
          className={`ml-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
            showMine ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
          }`}
        >
          My requests ({mineCount})
        </button>
      </div>

      {showMine ? (
        <MyRequests user={user} />
      ) : domain === "inputs" ? (
        <InputsBrowser user={user} />
      ) : domain === "transport" ? (
        <TransportBrowser user={user} />
      ) : (
        <StorageBrowser user={user} />
      )}
    </div>
  );
}

function InputsBrowser({ user }: { user: User }) {
  const { db } = useStore();
  const products = db.inputProducts.filter((product) => product.active);
  const [ordering, setOrdering] = useState<string | null>(null);

  if (products.length === 0) {
    return (
      <EmptyState
        glyph={Warehouse}
        title="No inputs listed yet"
        description="Verified suppliers publish fertiliser, seed and crop-protection lines here as they come online."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => (
          <article key={product.id} className={`${panel} flex flex-col overflow-hidden`}>
            <img
              src={productImage(product)}
              alt={product.name}
              width={640}
              height={420}
              loading="lazy"
              className="h-40 w-full object-cover"
            />
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-[13px] font-semibold text-leaf-dark">
                  {CATEGORY_LABEL[product.category]}
                </span>
                <span className="text-[13px] font-semibold text-muted-ink">
                  <span className={tnum}>{product.stock}</span> in stock
                </span>
              </div>
              <h4 className="font-display text-base font-semibold text-ink">{product.name}</h4>
              <p className="line-clamp-2 text-sm text-muted-ink">{product.description}</p>
              <p className="text-[13px] text-muted-ink">
                {product.brand || "Unbranded"} · {userName(product.supplierId)}
              </p>
              <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                <div>
                  <p className="font-display text-lg font-semibold text-ink">
                    <Money value={product.price} />
                  </p>
                  <p className="text-[13px] text-muted-ink">per {product.unit}</p>
                </div>
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() => setOrdering(ordering === product.id ? null : product.id)}
                  
                >
                  {ordering === product.id ? "Close" : "Order"}
                </button>
              </div>
              <p className="text-[13px] text-muted-ink">
                Delivers to {product.deliveryStates.slice(0, 3).join(", ")}
                {product.deliveryStates.length > 3 ? ` +${product.deliveryStates.length - 3}` : ""}
              </p>
              {ordering === product.id ? <OrderForm product={product} user={user} /> : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function OrderForm({ product, user }: { product: InputProduct; user: User }) {
  const [qty, setQty] = useState(1);
  const [location, setLocation] = useState(`${user.lga || ""}${user.lga ? ", " : ""}${user.state || ""}`);
  const [busy, setBusy] = useState(false);
  const total = qty * product.price;

  return (
    <form
      className="mt-2 space-y-3 rounded-xl border border-line bg-canvas/60 p-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await placeInputOrder({ product, qty, deliveryLocation: location });
        setBusy(false);
      }}
    >
      <Field label={`Quantity (${product.unit})`} htmlFor={`qty-${product.id}`}>
        <input
          id={`qty-${product.id}`}
          type="number"
          min={1}
          max={product.stock || 1}
          required
          className={inputCls}
          value={qty}
          onChange={(event) => setQty(Number(event.target.value))}
        />
      </Field>
      <Field label="Delivery location" htmlFor={`loc-${product.id}`}>
        <input
          id={`loc-${product.id}`}
          required
          className={inputCls}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Town, LGA, State"
        />
      </Field>
      <p className="text-[13px] text-muted-ink">
        Estimated total <strong className="text-ink"><Money value={total} /></strong> · the supplier confirms stock
        before dispatch.
      </p>
      <button type="submit" className={`${btnPrimary} w-full justify-center`} disabled={busy || product.stock < 1}>
        <CheckCircle size={16} weight="bold" /> Place order
      </button>
    </form>
  );
}

function TransportBrowser({ user }: { user: User }) {
  const { db } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = db.transportServices.map((service) => ({
    service,
    vehicles: db.vehicles.filter((vehicle) => vehicle.transporterId === service.transporterId),
  }));

  if (rows.length === 0) {
    return (
      <EmptyState
        glyph={Truck}
        title="No transporters listed yet"
        description="Haulage providers publish coverage and rates here once their business is verified."
      />
    );
  }

  return (
    <div className="space-y-4">
      <SectionKicker index="01" label="Verified haulage partners" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {rows.map(({ service, vehicles }) => (
          <article key={service.id} className={`${panel} overflow-hidden`}>
            <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <h4 className="truncate font-display text-base font-semibold text-ink">
                  {userName(service.transporterId)}
                </h4>
                <p className="text-[13px] text-muted-ink">
                  ₦{service.ratePerKm.toLocaleString("en-NG")}/km · min ₦{service.minCharge.toLocaleString("en-NG")}
                </p>
              </div>
              <StatusBadge status={service.available ? "available" : "paused"} />
            </div>
            <div className="space-y-1.5 px-4 pb-3 text-[13px] text-muted-ink sm:px-5">
              <p>Coverage: {service.coverageStates.join(", ") || "Not stated"}</p>
              <p>
                Fleet: {vehicles.length ? vehicles.map((vehicle: Vehicle) => `${vehicle.type} ${(vehicle.capacityKg / 1000).toFixed(1)}t`).join(" · ") : "Not listed"}
              </p>
              {service.notes ? <p className="text-ink">{service.notes}</p> : null}
            </div>
            <div className="border-t border-line px-4 py-3 sm:px-5">
              <button
                type="button"
                className={btnGhost}
                onClick={() => setOpenId(openId === service.id ? null : service.id)}
              >
                {openId === service.id ? "Close request" : "Request haulage"}
              </button>
            </div>
            {openId === service.id ? <HaulageForm service={service} /> : null}
          </article>
        ))}
      </div>
    </div>
  );
}

function HaulageForm({ service }: { service: TransportService }) {
  const [cargo, setCargo] = useState("Maize — 40 bags");
  const [weightKg, setWeightKg] = useState(4000);
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);
  const { db, user } = useStore();

  return (
    <form
      className="grid grid-cols-1 gap-3 border-t border-line bg-canvas/60 p-4 sm:grid-cols-2 sm:px-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await createTransportBooking({
          transporterId: service.transporterId,
          cargo,
          weightKg,
          pickup,
          dropoff,
          pickupDate: date,
          orderId: orderId || undefined,
        });
        setBusy(false);
      }}
    >
      <Field label="Link to produce order (optional)" htmlFor={`order-${service.id}`}>
        <select
          id={`order-${service.id}`}
          className={inputCls}
          value={orderId}
          onChange={(event) => setOrderId(event.target.value)}
        >
          <option value="">No linked order</option>
          {db.orders
            .filter((item) => item.farmerId === user?.id)
            .map((item) => (
              <option key={item.id} value={item.id}>
                Order {item.id.slice(0, 8).toUpperCase()}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Cargo" htmlFor={`cargo-${service.id}`}>
        <input
          id={`cargo-${service.id}`}
          required
          className={inputCls}
          value={cargo}
          onChange={(event) => setCargo(event.target.value)}
        />
      </Field>
      <Field label="Weight (kg)" htmlFor={`weight-${service.id}`}>
        <input
          id={`weight-${service.id}`}
          type="number"
          min={100}
          required
          className={inputCls}
          value={weightKg}
          onChange={(event) => setWeightKg(Number(event.target.value))}
        />
      </Field>
      <Field label="Pickup point" htmlFor={`pickup-${service.id}`}>
        <input
          id={`pickup-${service.id}`}
          required
          className={inputCls}
          value={pickup}
          onChange={(event) => setPickup(event.target.value)}
          placeholder="Farm gate, LGA"
        />
      </Field>
      <Field label="Drop-off point" htmlFor={`drop-${service.id}`}>
        <input
          id={`drop-${service.id}`}
          required
          className={inputCls}
          value={dropoff}
          onChange={(event) => setDropoff(event.target.value)}
          placeholder="Market or warehouse"
        />
      </Field>
      <Field label="Pickup date" htmlFor={`date-${service.id}`}>
        <input
          id={`date-${service.id}`}
          type="date"
          required
          className={inputCls}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </Field>
      <div className="flex items-end">
        <button type="submit" className={`${btnPrimary} w-full justify-center`} disabled={busy}>
          <Truck size={16} weight="bold" /> Send request
        </button>
      </div>
    </form>
  );
}

function StorageBrowser({ user }: { user: User }) {
  const { db } = useStore();
  const facilities = db.storageFacilities.filter((facility) => facility.active);
  const [openId, setOpenId] = useState<string | null>(null);

  if (facilities.length === 0) {
    return (
      <EmptyState
        glyph={Snowflake}
        title="No storage listed yet"
        description="Warehouses, cold rooms and silos appear here once an operator publishes capacity."
      />
    );
  }

  return (
    <div className="space-y-4">
      <SectionKicker index="01" label="Storage space available" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {facilities.map((facility) => {
          const free = Math.max(0, facility.capacityTonnes - facility.occupiedTonnes);
          return (
            <article key={facility.id} className={`${panel} overflow-hidden`}>
              <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <h4 className="truncate font-display text-base font-semibold text-ink">{facility.name}</h4>
                  <p className="text-[13px] text-muted-ink">
                    {facility.lga}, {facility.state} · {userName(facility.providerId)}
                  </p>
                </div>
                <StatusBadge status="available" />
              </div>
              <div className="space-y-1.5 px-4 pb-3 text-[13px] text-muted-ink sm:px-5">
                <p>
                  <span className={tnum}>{free.toFixed(1)}</span> tonnes free of{" "}
                  <span className={tnum}>{facility.capacityTonnes.toFixed(0)}</span> · ₦
                  {facility.ratePerTonneMonth.toLocaleString("en-NG")}/t/month
                </p>
                <p>Accepts {facility.supportedCrops.join(", ") || "general produce"}</p>
                {facility.conditions ? <p className="text-ink">{facility.conditions}</p> : null}
              </div>
              <div className="border-t border-line px-4 py-3 sm:px-5">
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => setOpenId(openId === facility.id ? null : facility.id)}
                  disabled={free <= 0}
                >
                  {free <= 0 ? "Facility full" : openId === facility.id ? "Close request" : "Request space"}
                </button>
              </div>
              {openId === facility.id ? <StorageForm facility={facility} /> : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function StorageForm({ facility }: { facility: StorageFacility }) {
  const free = Math.max(0.5, facility.capacityTonnes - facility.occupiedTonnes);
  const [crop, setCrop] = useState(facility.supportedCrops[0] ?? CROP_CHOICES[0]);
  const [tonnes, setTonnes] = useState(Math.min(5, free));
  const [startDate, setStartDate] = useState(new Date(Date.now() + 172800000).toISOString().slice(0, 10));
  const [months, setMonths] = useState(3);
  const [busy, setBusy] = useState(false);
  const estimate = tonnes * months * facility.ratePerTonneMonth;

  return (
    <form
      className="grid grid-cols-1 gap-3 border-t border-line bg-canvas/60 p-4 sm:grid-cols-2 sm:px-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await createStorageBooking({ facility, crop, tonnes, startDate, months });
        setBusy(false);
      }}
    >
      <Field label="Crop" htmlFor={`crop-${facility.id}`}>
        <CropSelect
          id={`crop-${facility.id}`}
          value={crop}
          onChange={setCrop}
          options={facility.supportedCrops.length ? facility.supportedCrops : CROP_CHOICES}
        />
      </Field>
      <Field label={`Tonnes (max ${free.toFixed(1)})`} htmlFor={`t-${facility.id}`}>
        <input
          id={`t-${facility.id}`}
          type="number"
          step={0.5}
          min={0.5}
          max={free}
          className={inputCls}
          value={tonnes}
          onChange={(event) => setTonnes(Number(event.target.value))}
        />
      </Field>
      <Field label="Start date" htmlFor={`sd-${facility.id}`}>
        <input
          id={`sd-${facility.id}`}
          type="date"
          className={inputCls}
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
        />
      </Field>
      <Field label="Months" htmlFor={`m-${facility.id}`}>
        <input
          id={`m-${facility.id}`}
          type="number"
          min={1}
          max={12}
          className={inputCls}
          value={months}
          onChange={(event) => setMonths(Number(event.target.value))}
        />
      </Field>
      <p className="text-[13px] text-muted-ink sm:col-span-2">
        Estimated storage cost <strong className="text-ink"><Money value={estimate} /></strong> — the operator confirms
        the booking before intake.
      </p>
      <div className="sm:col-span-2">
        <button type="submit" className={`${btnPrimary} w-full justify-center`} disabled={busy}>
          <CheckCircle size={16} weight="bold" /> Request space
        </button>
      </div>
    </form>
  );
}

function MyRequests({ user }: { user: User }) {
  const { db } = useStore();
  const orders = db.inputOrders.filter((order) => order.customerId === user.id);
  const trips = db.transportBookings.filter((booking) => booking.customerId === user.id);
  const space = db.storageBookings.filter((booking) => booking.customerId === user.id);

  if (orders.length + trips.length + space.length === 0) {
    return (
      <EmptyState
        glyph={Tractor}
        title="No service requests yet"
        description="Order inputs, book haulage or reserve storage space and every request will be tracked here with its reference."
      />
    );
  }

  return (
    <div className="space-y-8">
      {orders.length ? (
        <section className="space-y-3">
          <SectionKicker index="01" label="Input orders" />
          {orders.map((order) => (
            <article key={order.id} className={`${panel} overflow-hidden`}>
              <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold text-ink">{order.productName}</p>
                  <p className="text-[13px] text-muted-ink">
                    {order.qty} × <Money value={order.unitPrice} /> · {userName(order.supplierId)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.status} />
                  <StatusBadge status={order.paymentStatus} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 px-4 pb-3 sm:grid-cols-2 sm:px-5">
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Total</p>
                  <p className="text-sm font-semibold text-ink">
                    <Money value={order.total} />
                  </p>
                  <p className="text-[13px] text-muted-ink">Deliver to {order.deliveryLocation}</p>
                </div>
                <RefBlock reference={order.ref} createdAt={order.createdAt} paymentStatus={order.paymentStatus} />
              </div>
              {order.status === "delivered" ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={() => void setInputOrderStatus(order, "completed", "Customer")}
                  >
                    <CheckCircle size={16} weight="bold" /> Confirm delivery
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => void setInputOrderStatus(order, "cancelled", "Customer")}
                  >
                    <X size={15} weight="bold" /> Cancel
                  </button>
                </div>
              ) : null}
              <details className="group border-t border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink sm:px-5">
                  Timeline, messages and review
                  <CaretDown size={16} className="transition group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-1 gap-5 px-4 pb-4 sm:px-5 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Timeline</p>
                    <StatusTrail history={order.history ?? []} />
                  </div>
                  <div>
                    <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">
                      Conversation
                    </p>
                    <Conversation
                      messages={order.messages ?? []}
                      onSend={(text) => appendOrderMessage("input_orders", order, "farmer", text)}
                      hint="Ask about bag sizes, delivery windows or payment details."
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <ReviewBlock
                      review={order.review}
                      canReview={order.status === "completed"}
                      onSubmit={(review) => saveReview("input_orders", order.id, review)}
                    />
                  </div>
                </div>
              </details>
            </article>
          ))}
        </section>
      ) : null}

      {trips.length ? (
        <section className="space-y-3">
          <SectionKicker index="02" label="Haulage bookings" />
          {trips.map((booking: TransportBooking) => (
            <article key={booking.id} className={`${panel} overflow-hidden`}>
              <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold text-ink">{booking.cargo}</p>
                  <p className="text-[13px] text-muted-ink">
                    {booking.pickup} → {booking.dropoff} · {userName(booking.transporterId)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={booking.status} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 px-4 pb-3 sm:grid-cols-2 sm:px-5">
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Quoted price</p>
                  <p className="text-sm font-semibold text-ink">
                    {booking.quotedPrice ? <Money value={booking.quotedPrice} /> : "Awaiting quote"}
                  </p>
                </div>
                <RefBlock reference={booking.ref} createdAt={booking.createdAt} paymentStatus={booking.paymentStatus} />
              </div>
              {booking.status === "quoted" ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={() => void setTransportBookingStatus(booking, "accepted", "Customer")}
                  >
                    <CheckCircle size={16} weight="bold" /> Accept quote
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => void setTransportBookingStatus(booking, "rejected", "Customer")}
                  >
                    Decline
                  </button>
                </div>
              ) : null}
              {booking.status === "delivered" ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={() => void setTransportBookingStatus(booking, "completed", "Customer")}
                  >
                    <CheckCircle size={16} weight="bold" /> Confirm delivery
                  </button>
                </div>
              ) : null}
              <details className="group border-t border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink sm:px-5">
                  Timeline, messages and review
                  <CaretDown size={16} className="transition group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-1 gap-5 px-4 pb-4 sm:px-5 lg:grid-cols-2">
                  <StatusTrail history={booking.history ?? []} />
                  <Conversation
                    messages={booking.messages ?? []}
                    onSend={(text) => appendOrderMessage("transport_bookings", booking, "farmer", text)}
                    hint="Confirm the loading point and arrival window with the transporter."
                  />
                  <div className="lg:col-span-2">
                    <ReviewBlock
                      review={booking.review}
                      canReview={booking.status === "completed"}
                      onSubmit={(review) => saveReview("transport_bookings", booking.id, review)}
                    />
                  </div>
                </div>
              </details>
            </article>
          ))}
        </section>
      ) : null}

      {space.length ? (
        <section className="space-y-3">
          <SectionKicker index="03" label="Storage bookings" />
          {space.map((booking) => (
            <article key={booking.id} className={`${panel} overflow-hidden`}>
              <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold text-ink">
                    {booking.tonnes} t of {booking.crop}
                  </p>
                  <p className="text-[13px] text-muted-ink">
                    {booking.months} months · {userName(booking.providerId)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={booking.status} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 px-4 pb-3 sm:grid-cols-2 sm:px-5">
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Cost</p>
                  <p className="text-sm font-semibold text-ink">
                    <Money value={booking.total} />
                  </p>
                </div>
                <RefBlock reference={booking.ref} createdAt={booking.createdAt} paymentStatus={booking.paymentStatus} />
              </div>
              {booking.status === "checked_out" ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={() => void setStorageBookingStatus(booking, "completed", "Customer")}
                  >
                    <CheckCircle size={16} weight="bold" /> Confirm collection
                  </button>
                </div>
              ) : null}
              <details className="group border-t border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink sm:px-5">
                  Timeline, messages and review
                  <CaretDown size={16} className="transition group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-1 gap-5 px-4 pb-4 sm:px-5 lg:grid-cols-2">
                  <StatusTrail history={booking.history ?? []} />
                  <Conversation
                    messages={booking.messages ?? []}
                    onSend={(text) => appendOrderMessage("storage_bookings", booking, "farmer", text)}
                    hint="Ask about intake hours, moisture limits or fumigation."
                  />
                  <div className="lg:col-span-2">
                    <ReviewBlock
                      review={booking.review}
                      canReview={booking.status === "completed"}
                      onSubmit={(review) => saveReview("storage_bookings", booking.id, review)}
                    />
                  </div>
                </div>
              </details>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}

export function serviceTeaser(): string {
  return "Inputs, haulage and storage in one place.";
}