import { useState } from "react";
import { CheckCircle, FileText, X } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { AppDB, LoanApp } from "../../types";
import { formatDate, formatNaira } from "../../types";
import { nowISO, updateLoanApp } from "../../lib/store";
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
} from "../../components/Shell";

export function ApplicationsPanel({ userId, db }: { userId: string; db: AppDB }) {
  const apps = db.loanApps.filter((app) => app.lenderId === userId);
  const [filter, setFilter] = useState<"open" | "all">("open");
  const visible = apps.filter((app) =>
    filter === "all"
      ? true
      : ["pending", "info_requested", "approved", "disbursed", "repaying", "closed"].includes(
          app.status,
        ),
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionKicker
          index="01"
          label={`${visible.length} application${visible.length === 1 ? "" : "s"}`}
        />
        <div className="flex gap-1 rounded-lg border border-line bg-surface p-1">
          {(["open", "all"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              aria-pressed={filter === option}
              className={`rounded-md px-3 py-1.5 text-[13px] font-semibold capitalize transition ${
                filter === option ? "bg-leaf text-white" : "text-muted-ink hover:text-ink"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {visible.map((app) => (
        <ReviewCard key={app.id} app={app} db={db} />
      ))}
      {!visible.length ? (
        <EmptyState
          title="No applications in this view"
          description="Switch to All to review decided and disbursed applications."
          glyph={FileText}
        />
      ) : null}
    </div>
  );
}

function ReviewCard({ app, db }: { app: LoanApp; db: AppDB }) {
  const farmer = db.users.find((item) => item.id === app.farmerId);
  const product = db.loanProducts.find((item) => item.id === app.productId);
  const farm = db.farms.find((item) => item.farmerId === app.farmerId);
  const [note, setNote] = useState(app.reviewerNote ?? "");
  const [disbursement, setDisbursement] = useState(String(app.amount));

  const patch = (
    changes: Partial<Pick<LoanApp, "status" | "reviewerNote" | "disbursedAmount" | "repayments">>,
    message: string,
  ) => {
    void updateLoanApp(app.id, { reviewerNote: note || app.reviewerNote, ...changes }).then(
      (ok) => {
        if (ok) toast.success(message);
      },
    );
  };

  return (
    <div className={`${panel} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={farmer?.name ?? "Farmer"} size={38} />
          <div>
            <p className="font-display text-lg font-semibold tracking-tight">
              {farmer?.name ?? "Farmer"}
            </p>
            <p className="text-[13px] text-muted-ink">
              {farmer?.lga}, {farmer?.state} · {product?.name ?? "Loan product"}
            </p>
          </div>
        </div>
        <StatusBadge status={app.status} />
      </div>

      <div className="mt-3 grid gap-2 rounded-lg bg-canvas p-3 text-[13px] sm:grid-cols-3">
        <p>
          <span className="block text-muted-ink">Requested</span>
          <span className="font-semibold text-ink [font-variant-numeric:tabular-nums]">
            {formatNaira(app.amount)}
          </span>
        </p>
        <p>
          <span className="block text-muted-ink">Farm</span>
          <span className="font-semibold text-ink">
            {farm ? `${farm.name} · ${farm.sizeHectares} ha` : "No farm on record"}
          </span>
        </p>
        <p>
          <span className="block text-muted-ink">Submitted</span>
          <span className="font-semibold text-ink">{formatDate(app.submittedAt)}</span>
        </p>
      </div>
      <p className="mt-2 text-base text-muted-ink">{app.purpose}</p>
      {app.docs.length ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {app.docs.map((doc) => (
            <li
              key={doc.name}
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-[13px] text-muted-ink"
            >
              <FileText size={14} /> {doc.name}
            </li>
          ))}
        </ul>
      ) : null}

      {["pending", "info_requested"].includes(app.status) ? (
        <div className="mt-3 grid gap-2">
          <input
            aria-label="Reviewer note"
            className={`${inputCls} py-2`}
            placeholder="Note shared with the farmer (e.g. add a guarantor letter)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => patch({ status: "approved" }, "Application approved")}
              className={btnPrimary}
            >
              <CheckCircle size={17} weight="bold" /> Approve
            </button>
            <button
              type="button"
              onClick={() =>
                patch({ status: "info_requested" }, "Information requested from the farmer")
              }
              className={btnGhost}
            >
              Request info
            </button>
            <button
              type="button"
              onClick={() => patch({ status: "rejected" }, "Application declined")}
              className={btnGhost}
            >
              <X size={16} /> Decline
            </button>
          </div>
        </div>
      ) : null}

      {app.status === "approved" ? (
        <div className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-leaf/30 bg-leaf-soft/50 p-3">
          <Field label="Disbursed amount (₦)" htmlFor={`disb-${app.id}`}>
            <input
              id={`disb-${app.id}`}
              type="number"
              min="1"
              className={`${inputCls} py-2`}
              value={disbursement}
              onChange={(event) => setDisbursement(event.target.value)}
            />
          </Field>
          <button
            type="button"
                          onClick={() =>
                patch(
                  { status: "disbursed", disbursedAmount: Number(disbursement) || app.amount },
                  "Disbursement recorded",
                )
              }
            className={btnPrimary}
          >
            Record disbursement
          </button>
        </div>
      ) : null}

      {app.repayments.length ? (
        <div className="mt-3">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
            Repayment log
          </p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {app.repayments.map((line) => (
              <li
                key={line.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[13px]"
              >
                <span className="text-muted-ink">{formatDate(line.dueDate)}</span>
                <span className="font-semibold text-ink [font-variant-numeric:tabular-nums]">
                  {formatNaira(line.amount)}
                </span>
                {line.paid ? (
                  <span className="font-semibold text-leaf">Settled</span>
                ) : (
                  <button
                    type="button"
                                          onClick={() => {
                        const nextRepayments = app.repayments.map((item) =>
                          item.id === line.id ? { ...item, paid: true, paidAt: nowISO() } : item,
                        );
                        const allPaid = nextRepayments.every((item) => item.paid);
                        const nextStatus = allPaid
                          ? "closed"
                          : app.status === "disbursed"
                            ? "repaying"
                            : app.status;
                        patch(
                          { repayments: nextRepayments, status: nextStatus },
                          "Repayment logged",
                        );
                      }}
                    className="font-semibold text-leaf underline-offset-4 hover:underline"
                  >
                    Mark received
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}