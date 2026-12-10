// Booking management cards for the buyer logistics workspace.
import type { StorageBooking, TransportBooking, User } from "../../types";
import { formatDate, formatKg, formatNaira } from "../../types";
import { useStore } from "../../lib/store";
import { StatusBadge, btnGhost, btnPrimary, panel, tnum } from "../../components/Shell";
import { Conversation, PaymentControl, RefBlock, ReviewBlock, StatusTrail } from "../../components/TransactionBits";
import {
  appendOrderMessage,
  saveReview,
  setStorageBookingStatus,
  setTransportBookingStatus,
} from "../../lib/marketplace";

export function TransportBookingCard({ booking, buyer }: { booking: TransportBooking; buyer: User }) {
  const { db } = useStore();
  const transporter = db.users.find((item) => item.id === booking.transporterId);
  const linked = booking.orderId ? db.orders.find((order) => order.id === booking.orderId) : undefined;

  return (
    <article className={`${panel} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold text-ink">{booking.cargo}</p>
          <p className="text-[13px] text-muted-ink">
            {formatKg(booking.weightKg)} · {booking.pickup} to {booking.dropoff}
            {booking.pickupDate ? ` · ${formatDate(booking.pickupDate)}` : ""}
          </p>
          <p className="text-[13px] text-muted-ink">
            Carrier: {transporter?.organization ?? transporter?.name ?? "Transporter"}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <RefBlock reference={booking.ref} createdAt={booking.createdAt} paymentStatus={booking.paymentStatus} />
        {booking.quotedPrice != null ? (
          <span
            className={`rounded-md border border-leaf/30 bg-leaf-soft px-2 py-1 text-[13px] font-semibold text-leaf-dark ${tnum}`}
          >
            Quote {formatNaira(booking.quotedPrice)}
          </span>
        ) : null}
        {linked ? (
          <span className="rounded-md border border-line bg-canvas px-2 py-1 text-[13px] font-semibold text-ink">
            Order · {linked.crop}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {booking.status === "quoted" ? (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => void setTransportBookingStatus(booking, "accepted", "Buyer")}
          >
            Accept quote
          </button>
        ) : null}
        {booking.status === "delivered" ? (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => void setTransportBookingStatus(booking, "completed", "Buyer")}
          >
            Close booking
          </button>
        ) : null}
        {["requested", "quoted", "accepted"].includes(booking.status) ? (
          <button
            type="button"
            className={btnGhost}
            onClick={() => void setTransportBookingStatus(booking, "cancelled", "Buyer")}
          >
            Cancel booking
          </button>
        ) : null}
      </div>

      <div className="mt-3">
        <PaymentControl
          table="transport_bookings"
          id={booking.id}
          paymentStatus={booking.paymentStatus}
          canEdit={booking.customerId === buyer.id}
        />
      </div>

      <details className="mt-3 rounded-lg border border-line bg-canvas/50 p-3">
        <summary className="cursor-pointer text-[13px] font-semibold text-ink">Movement trail</summary>
        <div className="mt-2">
          <StatusTrail history={booking.history} />
        </div>
      </details>

      <div className="mt-3">
        <Conversation
          messages={booking.messages}
          hint="Coordinate loading and offloading with the carrier."
          onSend={(body) => appendOrderMessage("transport_bookings", booking, "buyer", body)}
        />
      </div>

      <div className="mt-3">
        <ReviewBlock
          review={booking.review}
          canReview={booking.status === "completed"}
          onSubmit={(review) => saveReview("transport_bookings", booking.id, review)}
        />
      </div>
    </article>
  );
}

export function StorageBookingCard({ booking, buyer }: { booking: StorageBooking; buyer: User }) {
  const { db } = useStore();
  const facility = db.storageFacilities.find((item) => item.id === booking.facilityId);
  const linked = booking.orderId ? db.orders.find((order) => order.id === booking.orderId) : undefined;

  return (
    <article className={`${panel} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold text-ink">
            {booking.crop} at {facility?.name ?? "storage facility"}
          </p>
          <p className="text-[13px] text-muted-ink">
            {booking.tonnes.toLocaleString("en-NG")} t for {booking.months} month(s)
            {booking.startDate ? ` from ${formatDate(booking.startDate)}` : ""}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <RefBlock reference={booking.ref} createdAt={booking.createdAt} paymentStatus={booking.paymentStatus} />
        <span className={`rounded-md border border-line bg-canvas px-2 py-1 text-[13px] font-semibold text-ink ${tnum}`}>
          {formatNaira(booking.total)}
        </span>
        {linked ? (
          <span className="rounded-md border border-line bg-canvas px-2 py-1 text-[13px] font-semibold text-ink">
            Order · {linked.crop}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {booking.status === "requested" ? (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => void setStorageBookingStatus(booking, "accepted", "Buyer")}
          >
            Accept terms
          </button>
        ) : null}
        {booking.status === "stored" ? (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => void setStorageBookingStatus(booking, "checked_out", "Buyer")}
          >
            Request release
          </button>
        ) : null}
        {["requested", "accepted", "stored"].includes(booking.status) ? (
          <button
            type="button"
            className={btnGhost}
            onClick={() => void setStorageBookingStatus(booking, "cancelled", "Buyer")}
          >
            Cancel booking
          </button>
        ) : null}
      </div>

      <div className="mt-3">
        <PaymentControl
          table="storage_bookings"
          id={booking.id}
          paymentStatus={booking.paymentStatus}
          canEdit={booking.customerId === buyer.id}
        />
      </div>

      <details className="mt-3 rounded-lg border border-line bg-canvas/50 p-3">
        <summary className="cursor-pointer text-[13px] font-semibold text-ink">Intake trail</summary>
        <div className="mt-2">
          <StatusTrail history={booking.history} />
        </div>
      </details>

      <div className="mt-3">
        <Conversation
          messages={booking.messages}
          hint="Agree intake dates and moisture specs with the operator."
          onSend={(body) => appendOrderMessage("storage_bookings", booking, "buyer", body)}
        />
      </div>

      <div className="mt-3">
        <ReviewBlock
          review={booking.review}
          canReview={booking.status === "completed" || booking.status === "checked_out"}
          onSubmit={(review) => saveReview("storage_bookings", booking.id, review)}
        />
      </div>
    </article>
  );
}