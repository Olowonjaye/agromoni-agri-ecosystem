import { useMemo, useState } from "react";
import { CaretDown, Note, Package, Receipt } from "@phosphor-icons/react";
import type { InputOrder, InputOrderStatus, User } from "../../types";
import { INPUT_ORDER_STATUSES } from "../../types";
import { useStore } from "../../lib/store";
import {
  appendOrderMessage,
  setInputOrderStatus,
  userName,
} from "../../lib/marketplace";
import {
  EmptyState,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  panel,
  tnum,
} from "../../components/Shell";
import {
  Conversation,
  Money,
  PaymentControl,
  RefBlock,
  StatusTrail,
} from "../../components/TransactionBits";

const NEXT_STEP: Record<InputOrderStatus, InputOrderStatus[]> = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["dispatched"],
  dispatched: ["delivered"],
  delivered: ["completed"],
  completed: [],
  cancelled: [],
};

const VERB: Record<InputOrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirm order",
  processing: "Start processing",
  dispatched: "Mark dispatched",
  delivered: "Mark delivered",
  completed: "Complete",
  cancelled: "Cancel order",
};

export function SupplierInputOrders({ user }: { user: User }) {
  const { db } = useStore();
  const orders = useMemo(
    () => db.inputOrders.filter((order) => order.supplierId === user.id),
    [db.inputOrders, user.id],
  );
  const [filter, setFilter] = useState<"all" | InputOrderStatus>("all");

  const visible = filter === "all" ? orders : orders.filter((order) => order.status === filter);
  const open = orders.filter((order) => ["placed", "confirmed", "processing", "dispatched"].includes(order.status));
  const settled = orders.filter((order) => order.paymentStatus === "paid");
  const revenue = settled.reduce((sum, order) => sum + order.total, 0);
  const unitsSold = orders.reduce((sum, order) => sum + order.qty, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Open orders" value={String(open.length)} hint="Awaiting processing or delivery" glyph={Package} />
        <Stat label="Recorded revenue" value={`₦${Math.round(revenue).toLocaleString("en-NG")}`} hint={`${unitsSold} units ordered in total`} glyph={Receipt} />
        <Stat label="Completed" value={String(orders.filter((order) => order.status === "completed").length)} hint="Closed and reviewed" glyph={Note} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
            filter === "all" ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
          }`}
        >
          All ({orders.length})
        </button>
        {INPUT_ORDER_STATUSES.map((status) => {
          const count = orders.filter((order) => order.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold capitalize transition ${
                filter === status ? "border-leaf bg-leaf text-white" : "border-line bg-surface text-muted-ink hover:border-leaf/40"
              }`}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          glyph={Receipt}
          title={orders.length ? "Nothing in this status" : "No orders yet"}
          description={
            orders.length
              ? "Switch the filter to see orders at other stages."
              : "Orders from farmers land here the moment they buy from your catalogue."
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order }: { order: InputOrder }) {
  const [busy, setBusy] = useState(false);
  const next = NEXT_STEP[order.status];

  const move = async (status: InputOrderStatus) => {
    setBusy(true);
    await setInputOrderStatus(order, status, "Supplier");
    setBusy(false);
  };

  return (
    <article className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold text-ink">{order.productName}</p>
          <p className="text-[13px] text-muted-ink">
            {userName(order.customerId)} · {order.qty} × <Money value={order.unitPrice} /> / unit
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <StatusBadge status={order.paymentStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Order value</p>
          <p className="text-base font-semibold text-ink">
            <Money value={order.total} />
          </p>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Delivery to</p>
          <p className="text-sm text-ink">{order.deliveryLocation || "Pickup at store"}</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Quantity</p>
          <p className={`text-sm text-ink ${tnum}`}>{order.qty} units</p>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <RefBlock reference={order.ref} createdAt={order.createdAt} paymentStatus={order.paymentStatus} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
        {next.map((status) =>
          status === "cancelled" ? (
            <button key={status} type="button" className={btnGhost} disabled={busy} onClick={() => void move(status)}>
              Cancel order
            </button>
          ) : (
            <button key={status} type="button" className={btnPrimary} disabled={busy} onClick={() => void move(status)}>
              {VERB[status]}
            </button>
          ),
        )}
        {next.length === 0 ? (
          <p className="text-[13px] text-muted-ink">This order is closed.</p>
        ) : null}
      </div>

      <div className="border-t border-line px-4 py-3 sm:px-5">
        <PaymentControl table="input_orders" id={order.id} paymentStatus={order.paymentStatus} canEdit />
      </div>

      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink sm:px-5">
          Status history, messages and review
          <CaretDown size={16} className="transition group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-1 gap-5 px-4 pb-4 sm:px-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Timeline</p>
            <StatusTrail history={order.history ?? []} />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Conversation with the farmer</p>
            <Conversation
              messages={order.messages ?? []}
              onSend={(text) => appendOrderMessage("input_orders", order, "supplier", text)}
              hint="Answer questions on quantity, packaging or the delivery window."
            />
          </div>
          {order.review ? (
            <div className="lg:col-span-2">
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Customer review</p>
              <p className="text-sm text-ink">
                {order.review.rating}/5 — {order.review.comment}
              </p>
            </div>
          ) : null}
        </div>
      </details>
    </article>
  );
}