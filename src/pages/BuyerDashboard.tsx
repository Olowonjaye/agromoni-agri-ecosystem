import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Buildings,
  CheckCircle,
  EnvelopeSimple,
  MagnifyingGlass,
  Package,
  Star,
  Storefront,
  Bell,
  Gear,
  Receipt,
  Users,
  Handshake,
  Truck,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import { BuyerLogistics } from "./buyer/Logistics";
import { toast } from "sonner";
import type { AppDB, Crop, Listing, Order, User } from "../types";
import { CROPS, STATES, formatKg, formatNaira } from "../types";
import { CropSelect } from "../components/CropPicker";
import { produceImage } from "../data/seed";
import { createOrder, nowISO, saveProfile, uid, updateOrder, useStore } from "../lib/store";
import {
  Avatar,
  EmptyState,
  Field,
  SectionKicker,
  Shell,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { InboxPanel } from "../components/Inbox";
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
  { id: "overview", label: "Overview", icon: Storefront },
  { id: "browse", label: "Browse produce", icon: MagnifyingGlass },
  { id: "directory", label: "Farmer directory", icon: Users },
  { id: "orders", label: "Orders & offers", icon: Package },
  { id: "transactions", label: "Transactions", icon: Receipt },
  { id: "profile", label: "Business profile", icon: Buildings },
  { id: "messages", label: "Messages", icon: EnvelopeSimple },
  { id: "logistics", label: "Logistics", icon: Truck },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  browse: {
    title: "Source produce",
    subtitle: "Graded stock from verified farms, priced per kilo with farm-gate collection.",
  },
  orders: {
    title: "Orders & offers",
    subtitle: "Negotiate, confirm delivery and review the farms you buy from.",
  },
  profile: {
    title: "Business profile",
    subtitle: "The details farmers see when your enquiry lands.",
  },
  overview: {
    title: "Buying overview",
    subtitle: "Stock availability, your orders and spend at a glance.",
  },
  directory: {
    title: "Farmer directory",
    subtitle: "Browse verified farms by state and crop before you enquire.",
  },
  transactions: {
    title: "Transactions",
    subtitle: "Every purchase and payment recorded on your account.",
  },
  messages: {
    title: "Messages",
    subtitle: "Conversations with the farms you buy from.",
  },
  logistics: { title: "Logistics", subtitle: "Book haulage and storage space, optionally linked to your produce orders." },
  connections: { title: "Connections", subtitle: "Counterparties you share live records with." },
  notifications: {
    title: "Notifications",
    subtitle: "Order and enquiry alerts.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function BuyerDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("browse");
  const heading = HEADINGS[tab] ?? HEADINGS.browse;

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
          {tab === "browse" ? <BrowsePanel user={user} db={db} onOpenOrders={() => setTab("orders")} /> : null}
          {tab === "orders" ? <OrdersPanel user={user} db={db} /> : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <BuyerProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "overview" ? (
            <OverviewPanel
              user={user}
              stats={roleStats(db, user)}
              onNavigate={setTab}
              quickLinks={[
                { id: "browse", label: "Browse produce", icon: MagnifyingGlass },
                { id: "orders", label: "Orders", icon: Package },
                { id: "directory", label: "Farmers", icon: Users },
              ]}
            />
          ) : null}
          {tab === "directory" ? <FarmerDirectoryPanel user={user} /> : null}
          {tab === "transactions" ? (
            <RecordsPanel
              title="Transaction history"
              subtitle="Produce purchases and payments on your account."
              rows={roleReports(db, user)}
            />
          ) : null}
          {tab === "messages" ? <InboxPanel user={user} /> : null}
          {tab === "logistics" ? <BuyerLogistics user={user} /> : null}
          {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("messages")} /> : null}
          {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
          {tab === "settings" ? <SettingsPanel user={user} /> : null}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function BrowsePanel({
  user,
  db,
  onOpenOrders,
}: {
  user: User;
  db: AppDB;
  onOpenOrders: () => void;
}) {
  const reduce = useReducedMotion();
  const [crop, setCrop] = useState<"all" | Crop>("all");
  const [state, setState] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");

  const cropFilterOptions = Array.from(
    new Set([...CROPS, ...db.listings.map((l) => l.crop)]),
  );

  const listings = db.listings
    .filter((item) => item.status === "available")
    .filter((item) => crop === "all" || item.crop === crop)
    .filter((item) => state === "all" || item.state === state)
    .filter((item) => !maxPrice || item.pricePerKg <= Number(maxPrice));

  const enquire = (listing: Listing, qty: number, offer: number) => {
    const quantity = Math.min(qty, listing.qtyKg);
    if (!quantity || quantity <= 0 || offer <= 0) {
      toast.error("Enter a quantity and an offer price.");
      return;
    }
    const order: Order = {
      id: uid("ord"),
      listingId: listing.id,
      farmerId: listing.farmerId,
      buyerId: user.id,
      crop: listing.crop,
      photo: listing.photo,
      qtyKg: quantity,
      offeredPrice: offer,
      status: "enquiry",
      createdAt: nowISO(),
      messages: [
        {
          at: nowISO(),
          from: "buyer",
          text: `Interested in ${formatKg(quantity)} of ${listing.crop} at ${formatNaira(offer)} per kg. Can you deliver to ${user.state}?`,
        },
      ],
    };
    void createOrder(order).then((ok) => {
      if (ok) toast.success("Enquiry sent — track it in Orders & offers");
    });
    onOpenOrders();
  };

  return (
    <div className="grid gap-6">
      <section className={`${panel} p-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Crop" htmlFor="browse-crop">
            <CropSelect
              id="browse-crop"
              value={crop}
              onChange={(v) => setCrop(v as "all" | Crop)}
              allowAll
              allLabel="All produce"
              options={cropFilterOptions}
            />
          </Field>
          <Field label="State" htmlFor="browse-state">
            <select
              id="browse-state"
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
          <Field label="Max price per kg (₦)" htmlFor="browse-price">
            <input
              id="browse-price"
              type="number"
              min="0"
              className={inputCls}
              placeholder="Any"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
            />
          </Field>
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {listings.map((listing) => (
          <ListingCard
            key={listing.id}
            listing={listing}
            farmer={db.users.find((item) => item.id === listing.farmerId)}
            reduce={Boolean(reduce)}
            onEnquire={enquire}
          />
        ))}
      </div>
      {!listings.length ? (
        <EmptyState
          title="No produce matches these filters"
          description="Widen the crop, state or price filter to see more of the harvest on offer."
          glyph={Storefront}
        />
      ) : null}
    </div>
  );
}

function ListingCard({
  listing,
  farmer,
  reduce,
  onEnquire,
}: {
  listing: Listing;
  farmer?: User;
  reduce: boolean;
  onEnquire: (listing: Listing, qty: number, offer: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(String(Math.min(2000, listing.qtyKg)));
  const [offer, setOffer] = useState(String(listing.pricePerKg));

  return (
    <motion.article
      layout
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(23,40,27,0.06)] transition hover:border-leaf/50 hover:shadow-[0_14px_30px_-18px_rgba(23,40,27,0.4)]"
    >
      <div className="relative">
        <img
          src={listing.photo}
          alt={`${listing.crop} from ${farmer?.name ?? "a Nigerian farm"}`}
          width={640}
          height={480}
          loading="lazy"
          className="aspect-[4/3] w-full object-cover"
        />
        <span className="absolute left-3 top-3 rounded-md bg-black/65 px-2 py-1 text-[13px] font-semibold text-white">
          Grade {listing.grade}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-semibold tracking-tight">{listing.crop}</h3>
          <p className="text-right">
            <span className="block font-display text-lg font-semibold text-leaf [font-variant-numeric:tabular-nums]">
              {formatNaira(listing.pricePerKg)}
            </span>
            <span className="text-[13px] text-muted-ink">per kg</span>
          </p>
        </div>
        <p className="mt-1 text-[13px] text-muted-ink">
          {formatKg(listing.qtyKg)} available · {listing.lga}, {listing.state}
        </p>
        <p className="mt-2 line-clamp-2 flex-1 text-base text-muted-ink">{listing.description}</p>
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
          <Avatar name={farmer?.organization ?? farmer?.name ?? "Farm"} size={28} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-ink">
              {farmer?.organization ?? farmer?.name}
            </p>
            <p className="text-[13px] text-muted-ink">
              {farmer?.verification === "verified" ? "Verified farm" : "Unverified"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={`${btnPrimary} mt-3`}
          aria-expanded={open}
        >
          <EnvelopeSimple size={17} weight="bold" /> {open ? "Close enquiry" : "Enquire"}
        </button>
        {open ? (
          <div className="mt-3 grid gap-2 rounded-lg border border-line bg-canvas p-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Quantity (kg)" htmlFor={`qty-${listing.id}`}>
                <input
                  id={`qty-${listing.id}`}
                  type="number"
                  min="1"
                  className={`${inputCls} py-2`}
                  value={qty}
                  onChange={(event) => setQty(event.target.value)}
                />
              </Field>
              <Field label="Offer per kg (₦)" htmlFor={`offer-${listing.id}`}>
                <input
                  id={`offer-${listing.id}`}
                  type="number"
                  min="1"
                  className={`${inputCls} py-2`}
                  value={offer}
                  onChange={(event) => setOffer(event.target.value)}
                />
              </Field>
            </div>
            <button
              type="button"
              onClick={() => onEnquire(listing, Number(qty), Number(offer))}
              className={btnPrimary}
            >
              Send enquiry
            </button>
          </div>
        ) : null}
      </div>
    </motion.article>
  );
}

function OrdersPanel({ user, db }: { user: User; db: AppDB }) {
  const orders = db.orders.filter((item) => item.buyerId === user.id);
  return (
    <div className="grid gap-4">
      <SectionKicker index="01" label="Your pipeline" />
      {orders.map((order) => (
        <BuyerOrderCard key={order.id} order={order} db={db} />
      ))}
      {!orders.length ? (
        <EmptyState
          title="No orders yet"
          description="Enquire on a listing and your negotiation will appear here."
          glyph={Package}
        />
      ) : null}
    </div>
  );
}

function BuyerOrderCard({ order, db }: { order: Order; db: AppDB }) {
  const farmer = db.users.find((item) => item.id === order.farmerId);
  const [counter, setCounter] = useState(String(Math.max(1, Math.round(order.offeredPrice - 10))));
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const patch = (mutate: (target: Order) => void, message: string) => {
    const draft: Order = {
      ...order,
      messages: order.messages.map((m) => ({ ...m })),
    };
    mutate(draft);
    void updateOrder(order.id, {
      status: draft.status,
      agreedPrice: draft.agreedPrice,
      messages: draft.messages,
      review: draft.review,
    }).then((ok) => {
      if (ok) toast.success(message);
    });
  };

  return (
    <div className={`${panel} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src={order.photo}
            alt={`${order.crop} order`}
            width={56}
            height={56}
            loading="lazy"
            className="h-14 w-14 rounded-lg object-cover"
          />
          <div>
            <p className="font-display text-lg font-semibold tracking-tight">{order.crop}</p>
            <p className="text-[13px] text-muted-ink">
              {formatKg(order.qtyKg)} from {farmer?.organization ?? farmer?.name ?? "farm"} ·{" "}
              {formatNaira(order.agreedPrice ?? order.offeredPrice)}/kg
            </p>
          </div>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <ul className="mt-3 space-y-1.5 border-l border-line pl-3">
        {order.messages.slice(-3).map((message, index) => (
          <li key={`${message.at}-${index}`} className="text-[13px] text-muted-ink">
            <span className="font-semibold uppercase tracking-[0.06em] text-ink">
              {message.from === "buyer" ? "You" : "Farmer"}:
            </span>{" "}
            {message.text}
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {["enquiry", "quoted", "negotiating"].includes(order.status) ? (
          <>
            <button
              type="button"
              onClick={() =>
                patch((target) => {
                  target.status = "ordered";
                  target.agreedPrice = target.agreedPrice ?? target.offeredPrice;
                  target.messages.push({
                    at: nowISO(),
                    from: "buyer",
                    text: `Order placed at ${formatNaira(target.agreedPrice ?? target.offeredPrice)} per kg.`,
                  });
                }, "Order placed with the farm")
              }
              className={btnPrimary}
            >
              <CheckCircle size={17} weight="bold" /> Place order
            </button>
            <input
              aria-label="Counter offer per kilo"
              type="number"
              min="1"
              value={counter}
              onChange={(event) => setCounter(event.target.value)}
              className={`${inputCls} w-28 py-2`}
            />
            <button
              type="button"
              onClick={() => {
                const price = Number(counter);
                if (!price || price <= 0) {
                  toast.error("Enter a valid counter price.");
                  return;
                }
                patch((target) => {
                  target.status = "negotiating";
                  target.offeredPrice = price;
                  target.messages.push({
                    at: nowISO(),
                    from: "buyer",
                    text: `Would ${formatNaira(price)} per kg work for ${formatKg(target.qtyKg)}?`,
                  });
                }, "Counter-offer sent");
              }}
              className={btnGhost}
            >
              Send counter
            </button>
          </>
        ) : null}

        {order.status === "ordered" ? (
          <button
            type="button"
            onClick={() =>
              patch((target) => {
                target.status = "delivered";
                target.messages.push({
                  at: nowISO(),
                  from: "buyer",
                  text: "Consignment received in good condition.",
                });
              }, "Receipt confirmed")
            }
            className={btnPrimary}
          >
            Confirm receipt
          </button>
        ) : null}
      </div>

      {order.status === "delivered" ? (
        <div className="mt-3 rounded-lg border border-line bg-canvas p-3">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
            Rate this farm
          </p>
          <div className="mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                onClick={() => setRating(value)}
                className={value <= rating ? "text-amber" : "text-line"}
              >
                <Star size={22} weight={value <= rating ? "fill" : "regular"} />
              </button>
            ))}
          </div>
          <input
            aria-label="Review comment"
            className={`${inputCls} mt-2 py-2`}
            placeholder="Grading was accurate, bags arrived dry."
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <button
            type="button"
            onClick={() =>
              patch((target) => {
                target.status = "reviewed";
                target.review = {
                  rating,
                  comment: comment.trim() || "Consignment matched the listing.",
                };
              }, "Review published")
            }
            className={`${btnPrimary} mt-2`}
          >
            Publish review
          </button>
        </div>
      ) : null}

      {order.review ? (
        <p className="mt-3 rounded-lg bg-leaf-soft px-3 py-2 text-[13px] text-leaf-dark">
          <span className="font-semibold">Your review ({order.review.rating}/5):</span>{" "}
          {order.review.comment}
        </p>
      ) : null}
    </div>
  );
}

function BuyerProfilePanel({ user }: { user: User }) {
  const [form, setForm] = useState({
    organization: user.organization ?? "",
    name: user.name,
    phone: user.phone ?? "",
    state: user.state ?? "Lagos",
    lga: user.lga ?? "Ikorodu",
    bio: user.bio ?? "",
  });

  const save = () => {
    void saveProfile({
      organization: form.organization,
      name: form.name,
      phone: form.phone,
      state: form.state,
      lga: form.lga,
      bio: form.bio,
    }).then((ok) => {
      if (ok) toast.success("Business profile saved");
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Business details" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Buying profile</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Business name" htmlFor="buyer-org">
            <input
              id="buyer-org"
              className={inputCls}
              value={form.organization}
              onChange={(event) => setForm({ ...form, organization: event.target.value })}
            />
          </Field>
          <Field label="Contact person" htmlFor="buyer-name">
            <input
              id="buyer-name"
              className={inputCls}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          <Field label="Phone number" htmlFor="buyer-phone">
            <input
              id="buyer-phone"
              className={inputCls}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </Field>
          <Field label="State" htmlFor="buyer-state">
            <select
              id="buyer-state"
              className={inputCls}
              value={form.state}
              onChange={(event) => setForm({ ...form, state: event.target.value })}
            >
              {STATES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button type="button" onClick={save} className={`${btnPrimary} mt-4`}>
          Save profile
        </button>
      </section>
      <aside className={`${panel} h-fit p-5`}>
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-ink">
          Account
        </p>
        <p className="mt-2 text-base text-ink">{user.email}</p>
        <StatusBadge status={user.verification} />
        <p className="mt-3 border-t border-line pt-3 text-[13px] text-muted-ink">
          Changes save to your secure Agromoni profile.
        </p>
      </aside>
    </div>
  );
}