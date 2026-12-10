import { useMemo, useState } from "react";
import { CaretDown, CheckCircle, Truck, Wallet, X } from "@phosphor-icons/react";
import type { TransportBooking, TransportBookingStatus, User } from "../../types";
import { useStore } from "../../lib/store";
import {
  appendOrderMessage,
  quoteTransport,
  setTransportBookingStatus,
  userName,
} from "../../lib/marketplace";
import { EmptyState, Stat, StatusBadge, btnGhost, btnPrimary, inputCls, panel, tnum } from "../../components/Shell";
import {
  Conversation,
  Money,
  PaymentControl,
  RefBlock,
  StatusTrail,
} from "../../components/TransactionBits";

const FILTERS: (TransportBookingStatus | "all")[] = [
  "all",
  "requested",
  "quoted",
  "accepted",
  "in_transit",
  "delivered",
  "completed",
  "rejected",
  "cancelled",
];

export function TransportRequests({ user }: { user: User }) {
  const { db } = useStore();
  const bookings = useMemo(
    () => db.transportBookings.filter((booking) => booking.transporterId === user.id),
    [db.transportBookings, user.id],
  );
  const [filter, setFilter] = useState<TransportBookingStatus | "all">("all");

  const visible = filter === "all" ? bookings : bookings.filter((booking) => booking.status === filter);
  const waiting = bookings.filter((booking) => booking.status === "requested").length;
  const onRoad = bookings.filter((booking) => booking.status === "in_transit").length;
  const quotedValue = bookings
    .filter((booking) => booking.status !== "rejected" && booking.status !== "cancelled")
    .reduce((sum, booking) => sum + (booking.quotedPrice ?? 0), 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Awaiting quote" value={String(waiting)} hint="Price these to win the load" glyph={Truck} />
        <Stat label="On the road" value={String(onRoad)} hint="Marked in transit" glyph={CheckCircle} />
        <Stat
          label="Quoted value"
          value={`₦${Math.round(quotedValue).toLocaleString("en-NG")}`}
          hint="Live and closed quotations"
          glyph={Wallet}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((option) => {
          const count =
            option === "all" ? bookings.length : bookings.filter((booking) => booking.status === option).length;
          if (option !== "all" && count === 0) return null;
          return (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold capitalize transition ${
                filter === option
                  ? "border-leaf bg-leaf text-white"
                  : "border-line bg-surface text-muted-ink hover:border-leaf/40"
              }`}
            >
              {option === "all" ? "All" : option.replace(/_/g, " ")} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          glyph={Truck}
          title={bookings.length ? "Nothing at this stage" : "No haulage requests yet"}
          description={
            bookings.length
              ? "Switch the filter to see requests at other stages."
              : "When a farmer books movement of produce in your coverage states, the request lands here for a quote."
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((booking) => (
            <RequestCard key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}

function RequestCard({ booking }: { booking: TransportBooking }) {
  const [price, setPrice] = useState(booking.quotedPrice ?? 0);
  const [busy, setBusy] = useState(false);

  const act = async (status: TransportBookingStatus) => {
    setBusy(true);
    await setTransportBookingStatus(booking, status, "Transporter");
    setBusy(false);
  };

  const sendQuote = async () => {
    setBusy(true);
    await quoteTransport(booking, price);
    setBusy(false);
  };

  return (
    <article className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold text-ink">{booking.cargo}</p>
          <p className="text-[13px] text-muted-ink">
            {userName(booking.customerId)} · {booking.pickup} → {booking.dropoff}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={booking.status} />
          <StatusBadge status={booking.paymentStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Quoted price</p>
          <p className="text-base font-semibold text-ink">
            {booking.quotedPrice ? <Money value={booking.quotedPrice} /> : "Not quoted"}
          </p>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Load</p>
          <p className={`text-sm text-ink ${tnum}`}>{(booking.weightKg / 1000).toFixed(1)} tonnes</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Pickup date</p>
          <p className="text-sm text-ink">
            {new Date(booking.pickupDate).toLocaleDateString("en-NG", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <RefBlock reference={booking.ref} createdAt={booking.createdAt} paymentStatus={booking.paymentStatus} />
        </div>
      </div>

      {booking.status === "requested" ? (
        <form
          className="flex flex-col gap-2 border-t border-line bg-canvas/50 px-4 py-3 sm:flex-row sm:items-end sm:px-5"
          onSubmit={(event) => {
            event.preventDefault();
            void sendQuote();
          }}
        >
          <div className="sm:max-w-[220px]">
            <label
              htmlFor={`quote-${booking.id}`}
              className="mb-1.5 block text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink"
            >
              Your quote (₦)
            </label>
            <input
              id={`quote-${booking.id}`}
              type="number"
              min={0}
              required
              className={inputCls}
              value={price}
              onChange={(event) => setPrice(Number(event.target.value))}
            />
          </div>
          <button type="submit" className={btnPrimary} disabled={busy || price <= 0}>
            <Wallet size={16} weight="bold" /> Send quotation
          </button>
          <button type="button" className={btnGhost} disabled={busy} onClick={() => void act("rejected")}>
            <X size={15} weight="bold" /> Decline
          </button>
        </form>
      ) : null}

      {booking.status === "accepted" ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
          <button type="button" className={btnPrimary} disabled={busy} onClick={() => void act("in_transit")}>
            <Truck size={16} weight="bold" /> Mark in transit
          </button>
          <span className="text-[13px] text-muted-ink">Quote accepted — start the trip once the load is on board.</span>
        </div>
      ) : null}

      {booking.status === "in_transit" ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
          <button type="button" className={btnPrimary} disabled={busy} onClick={() => void act("delivered")}>
            <CheckCircle size={16} weight="bold" /> Mark delivered
          </button>
          <span className="text-[13px] text-muted-ink">The customer confirms delivery to close the booking.</span>
        </div>
      ) : null}

      {booking.status === "quoted" ? (
        <p className="border-t border-line px-4 py-3 text-[13px] text-muted-ink sm:px-5">
          Quotation sent. Waiting for the customer to accept or reject.
        </p>
      ) : null}

      <div className="border-t border-line px-4 py-3 sm:px-5">
        <PaymentControl table="transport_bookings" id={booking.id} paymentStatus={booking.paymentStatus} canEdit />
      </div>

      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink sm:px-5">
          Trip history and messages
          <CaretDown size={16} className="transition group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-1 gap-5 px-4 pb-4 sm:px-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Timeline</p>
            <StatusTrail history={booking.history ?? []} />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Conversation</p>
            <Conversation
              messages={booking.messages ?? []}
              onSend={(text) => appendOrderMessage("transport_bookings", booking, "transporter", text)}
              hint="Confirm the loading point, tarpaulin cover or an arrival window."
            />
          </div>
          {booking.review ? (
            <div className="lg:col-span-2">
              <p className="mb-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Customer review</p>
              <p className="text-sm text-ink">
                {booking.review.rating}/5 — {booking.review.comment}
              </p>
            </div>
          ) : null}
        </div>
      </details>
    </article>
  );
}