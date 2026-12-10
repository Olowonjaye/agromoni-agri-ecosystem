import { useMemo, useState } from "react";
import { CaretDown, CheckCircle, Snowflake, Warehouse, X } from "@phosphor-icons/react";
import type { StorageBooking, StorageBookingStatus, User } from "../../types";
import { useStore } from "../../lib/store";
import {
  appendOrderMessage,
  setStorageBookingStatus,
  userName,
} from "../../lib/marketplace";
import { EmptyState, Stat, StatusBadge, btnGhost, btnPrimary, panel, tnum } from "../../components/Shell";
import {
  Conversation,
  Money,
  PaymentControl,
  RefBlock,
  StatusTrail,
} from "../../components/TransactionBits";

const NEXT: Record<StorageBookingStatus, StorageBookingStatus[]> = {
  requested: ["accepted", "rejected"],
  accepted: ["stored"],
  stored: ["checked_out"],
  checked_out: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
};

const VERB: Record<StorageBookingStatus, string> = {
  requested: "Accept booking",
  accepted: "Check in stock",
  stored: "Check out stock",
  checked_out: "Complete booking",
  completed: "Close",
  rejected: "Reject",
  cancelled: "Cancel",
};

export function StorageBookings({ user }: { user: User }) {
  const { db } = useStore();
  const bookings = useMemo(
    () => db.storageBookings.filter((booking) => booking.providerId === user.id),
    [db.storageBookings, user.id],
  );
  const [filter, setFilter] = useState<"all" | StorageBookingStatus>("all");

  const visible = filter === "all" ? bookings : bookings.filter((booking) => booking.status === filter);
  const stored = bookings.filter((booking) => booking.status === "stored");
  const tonnesIn = stored.reduce((sum, booking) => sum + booking.tonnes, 0);
  const pending = bookings.filter((booking) => booking.status === "requested").length;
  const billed = bookings
    .filter((booking) => booking.paymentStatus === "paid")
    .reduce((sum, booking) => sum + booking.total, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Requests waiting" value={String(pending)} hint="Accept or reject" glyph={Warehouse} />
        <Stat label="Tonnes in store" value={`${tonnesIn.toFixed(1)} t`} hint={`${stored.length} active bookings`} glyph={Snowflake} />
        <Stat label="Recorded revenue" value={`₦${Math.round(billed).toLocaleString("en-NG")}`} hint="Bookings marked paid" glyph={CheckCircle} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
            filter === "all" ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
          }`}
        >
          All ({bookings.length})
        </button>
        {(["requested", "accepted", "stored", "checked_out", "completed", "rejected"] as StorageBookingStatus[]).map(
          (status) => {
            const count = bookings.filter((booking) => booking.status === status).length;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold capitalize transition ${
                  filter === status
                    ? "border-leaf bg-leaf text-white"
                    : "border-line bg-surface text-muted-ink hover:border-leaf/40"
                }`}
              >
                {status.replace(/_/g, " ")} ({count})
              </button>
            );
          },
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          glyph={Warehouse}
          title={bookings.length ? "Nothing at this stage" : "No storage bookings yet"}
          description={
            bookings.length
              ? "Switch the filter to see bookings at other stages."
              : "Farmers browsing your facilities in the services directory will book space here."
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((booking) => (
            <BookingCard key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}

function BookingCard({ booking }: { booking: StorageBooking }) {
  const [busy, setBusy] = useState(false);
  const steps = NEXT[booking.status];

  const act = async (status: StorageBookingStatus) => {
    setBusy(true);
    await setStorageBookingStatus(booking, status, "Operator");
    setBusy(false);
  };

  return (
    <article className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold text-ink">
            {booking.tonnes} t of {booking.crop}
          </p>
          <p className="text-[13px] text-muted-ink">
            {userName(booking.customerId)} · {booking.months} month{booking.months > 1 ? "s" : ""} from{" "}
            {new Date(booking.startDate).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={booking.status} />
          <StatusBadge status={booking.paymentStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Booking value</p>
          <p className="text-base font-semibold text-ink">
            <Money value={booking.total} />
          </p>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Volume</p>
          <p className={`text-sm text-ink ${tnum}`}>{booking.tonnes} tonnes</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Check-in / out</p>
          <p className="text-[13px] text-ink">
            {booking.checkInAt ? new Date(booking.checkInAt).toLocaleDateString("en-NG", { day: "2-digit", month: "short" }) : "—"}
            {" → "}
            {booking.checkOutAt ? new Date(booking.checkOutAt).toLocaleDateString("en-NG", { day: "2-digit", month: "short" }) : "—"}
          </p>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <RefBlock reference={booking.ref} createdAt={booking.createdAt} paymentStatus={booking.paymentStatus} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
        {steps.length === 0 ? (
          <p className="text-[13px] text-muted-ink">This booking is closed.</p>
        ) : (
          steps.map((status) =>
            status === "rejected" ? (
              <button key={status} type="button" className={btnGhost} disabled={busy} onClick={() => void act(status)}>
                <X size={15} weight="bold" /> Reject
              </button>
            ) : (
              <button key={status} type="button" className={btnPrimary} disabled={busy} onClick={() => void act(status)}>
                {VERB[status]}
              </button>
            ),
          )
        )}
      </div>

      <div className="border-t border-line px-4 py-3 sm:px-5">
        <PaymentControl table="storage_bookings" id={booking.id} paymentStatus={booking.paymentStatus} canEdit />
      </div>

      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink sm:px-5">
          Timeline, messages and review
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
              onSend={(text) => appendOrderMessage("storage_bookings", booking, "operator", text)}
              hint="Share intake hours, moisture limits or fumigation requirements."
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