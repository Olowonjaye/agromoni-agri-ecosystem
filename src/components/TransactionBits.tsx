import { useState } from "react";
import { CheckCircle, PaperPlaneTilt, Star, Tag, Truck, Warehouse } from "@phosphor-icons/react";
import type { OrderMessage, PaymentStatus, Review, TxHistoryEntry } from "../types";
import { paymentLabel } from "../types";
import { StatusBadge, btnGhost, btnPrimary, inputCls, labelCls, panel, tnum } from "./Shell";
import { setPaymentStatus, userName } from "../lib/marketplace";

export function Money({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`${tnum} ${className}`}>₦{Math.round(value).toLocaleString("en-NG")}</span>
  );
}

export function RefBlock({
  reference,
  createdAt,
  paymentStatus,
}: {
  reference: string;
  createdAt: string;
  paymentStatus: PaymentStatus;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2 py-1 font-mono text-[13px] font-semibold text-ink">
        <Tag size={13} weight="bold" className="text-muted-ink" />
        {reference}
      </span>
      <span className="text-[13px] text-muted-ink">
        Started {new Date(createdAt).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" })}
      </span>
      <StatusBadge status={paymentStatus} />
    </div>
  );
}

export function StatusTrail({ history }: { history: TxHistoryEntry[] }) {
  if (!history.length) {
    return <p className="text-[13px] text-muted-ink">No status changes recorded yet.</p>;
  }
  return (
    <ol className="space-y-2.5">
      {history.map((entry, index) => (
        <li key={`${entry.status}-${entry.at}-${index}`} className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-[11px] font-bold text-leaf-dark">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold capitalize text-ink">{entry.status.replace(/_/g, " ")}</p>
            <p className="text-[13px] text-muted-ink">
              {entry.by} ·{" "}
              {new Date(entry.at).toLocaleString("en-NG", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PaymentControl({
  table,
  id,
  paymentStatus,
  canEdit,
}: {
  table: "input_orders" | "transport_bookings" | "storage_bookings";
  id: string;
  paymentStatus: PaymentStatus;
  canEdit: boolean;
}) {
  const [busy, setBusy] = useState(false);
  if (!canEdit) {
    return <p className="text-[13px] text-muted-ink">Payment record: {paymentLabel(paymentStatus)}</p>;
  }
  const set = async (next: PaymentStatus) => {
    setBusy(true);
    await setPaymentStatus(table, id, next);
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Payment</span>
      {(["unpaid", "paid", "refunded"] as PaymentStatus[]).map((option) => (
        <button
          key={option}
          type="button"
          disabled={busy || paymentStatus === option}
          onClick={() => void set(option)}
          className={`rounded-full border px-3 py-1 text-[13px] font-semibold capitalize transition ${
            paymentStatus === option
              ? "border-leaf bg-leaf text-white"
              : "border-line bg-surface text-ink hover:border-leaf/40 hover:bg-canvas"
          } disabled:cursor-not-allowed`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function Conversation({
  messages,
  onSend,
  disabled,
  hint,
}: {
  messages: OrderMessage[];
  onSend: (body: string) => Promise<boolean>;
  disabled?: boolean;
  hint?: string;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!draft.trim()) return;
    setBusy(true);
    const ok = await onSend(draft.trim());
    setBusy(false);
    if (ok) setDraft("");
  };

  return (
    <div className="space-y-3">
      <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-line bg-canvas/60 p-3">
        {messages.length === 0 ? (
          <p className="text-[13px] text-muted-ink">{hint ?? "No messages on this order yet."}</p>
        ) : (
          messages.map((message) => (
            <div key={message.id ?? message.at} className="rounded-lg border border-line bg-surface px-3 py-2">
              <p className="text-[13px] font-semibold capitalize text-ink">
                {message.from} · <span className="font-normal text-muted-ink">{new Date(message.at).toLocaleString("en-NG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </p>
              <p className="mt-0.5 text-sm text-ink">{message.text}</p>
            </div>
          ))
        )}
      </div>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="sr-only" htmlFor={`msg-${messages.length}`}>
          Message
        </label>
        <input
          id={`msg-${messages.length}`}
          className={inputCls}
          value={draft}
          disabled={disabled || busy}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={disabled ? "Messaging unavailable" : "Write a message…"}
        />
        <button type="submit" className={btnPrimary} disabled={disabled || busy || !draft.trim()}>
          <PaperPlaneTilt size={16} weight="bold" /> Send
        </button>
      </form>
    </div>
  );
}

export function ReviewBlock({
  review,
  canReview,
  onSubmit,
}: {
  review?: Review;
  canReview: boolean;
  onSubmit: (review: Review) => Promise<boolean>;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  if (review) {
    return (
      <div className="rounded-lg border border-leaf/25 bg-leaf-soft/50 px-3 py-2.5">
        <p className="flex items-center gap-1 text-[13px] font-semibold text-leaf-dark">
          {Array.from({ length: review.rating }).map((_, index) => (
            <Star key={index} size={13} weight="fill" />
          ))}
          <span className="ml-1 text-ink">{review.by}</span>
        </p>
        <p className="mt-1 text-sm text-ink">{review.comment}</p>
      </div>
    );
  }

  if (!canReview) {
    return <p className="text-[13px] text-muted-ink">Review opens once the transaction is completed.</p>;
  }

  return (
    <form
      className="space-y-2 rounded-lg border border-line bg-canvas/60 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        void onSubmit({
          rating,
          comment: comment.trim() || "Reliable counterparty, completed as agreed.",
          by: "Buyer",
          at: new Date().toISOString(),
        }).then(() => setBusy(false));
      }}
    >
      <p className={labelCls}>Rate this transaction</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={`${value} star${value > 1 ? "s" : ""}`}
            onClick={() => setRating(value)}
            className="p-0.5"
          >
            <Star
              size={20}
              weight={value <= rating ? "fill" : "regular"}
              className={value <= rating ? "text-amber" : "text-muted-ink"}
            />
          </button>
        ))}
      </div>
      <label className="block text-[13px] font-semibold text-muted-ink" htmlFor="review-comment">
        Comment
      </label>
      <textarea
        id="review-comment"
        className={`${inputCls} min-h-[70px]`}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="How was the product quality and delivery?"
      />
      <button type="submit" className={btnGhost} disabled={busy}>
        <CheckCircle size={16} weight="bold" /> Submit review
      </button>
    </form>
  );
}

export function CounterpartyLine({ label, id, detail }: { label: string; id: string; detail?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">{label}</p>
      <p className="truncate text-base font-semibold text-ink">{userName(id)}</p>
      {detail ? <p className="text-[13px] text-muted-ink">{detail}</p> : null}
    </div>
  );
}

export function KindGlyph({ kind }: { kind: "input" | "transport" | "storage" }) {
  const map = {
    input: { Glyph: Tag, tone: "bg-leaf-soft text-leaf-dark" },
    transport: { Glyph: Truck, tone: "bg-amber-soft text-[#8a5510]" },
    storage: { Glyph: Warehouse, tone: "bg-canvas text-ink" },
  } as const;
  const { Glyph, tone } = map[kind];
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
      <Glyph size={18} weight="duotone" />
    </span>
  );
}

export function DetailGrid({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0 border-t border-line/70 pt-2">
          <dt className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">{row.label}</dt>
          <dd className="truncate text-sm text-ink">{row.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TxCardHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <p className="truncate font-display text-lg font-semibold text-ink">{title}</p>
        <p className="text-[13px] text-muted-ink">{subtitle}</p>
      </div>
      {right}
    </div>
  );
}

export const txPanel = panel;