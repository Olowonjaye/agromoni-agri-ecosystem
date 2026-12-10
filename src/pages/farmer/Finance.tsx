import { useState } from "react";
import { ArrowRight, CheckCircle, Clock, UploadSimple, Wallet } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { LoanApp, User } from "../../types";
import { formatDate, formatNaira } from "../../types";
import { applyLoan, buildRepayments, nowISO, uid, updateLoanApp, uploadMedia, useStore } from "../../lib/store";
import {
  EmptyState,
  Field,
  SectionKicker,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
} from "../../components/Shell";

const STAGES = ["Submitted", "Approved", "Disbursed", "Repaying"];

function stageOf(app: LoanApp): number {
  if (app.status === "approved") return 1;
  if (app.status === "disbursed") return 2;
  if (app.status === "repaying" || app.status === "closed") return 3;
  return 0;
}

import { buildFarmSummary } from "../../lib/farmFinance";

export function FinancePanel({ user }: { user: User }) {
  const { db } = useStore();
  const products = db.loanProducts;
  const apps = db.loanApps.filter((app) => app.farmerId === user.id);
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState("250000");
  const [purpose, setPurpose] = useState("");
  const [summaryFarm, setSummaryFarm] = useState("");
  const farms = db.farms.filter((farm) => farm.farmerId === user.id && !farm.archived);
  const [doc, setDoc] = useState<{ name: string; dataUrl?: string } | null>(null);

  const product = products.find((item) => item.id === selected) ?? null;

  const submit = () => {
    if (!product) return;
    // Farmer-authorised evidence: only appended when the farmer picks a farm here.
    const summary = summaryFarm ? buildFarmSummary(summaryFarm) : "";
    const value = Number(amount);
    if (!value || value < product.minAmount || value > product.maxAmount) {
      toast.error(
        `Enter an amount between ${formatNaira(product.minAmount)} and ${formatNaira(product.maxAmount)}.`,
      );
      return;
    }
    if (!purpose.trim()) {
      toast.error("Tell the lender what the loan is for.");
      return;
    }
    const repayments = buildRepayments(value, product.termMonths);
    void applyLoan({
      id: uid("app"),
      farmerId: user.id,
      productId: product.id,
      lenderId: product.lenderId,
      amount: value,
      purpose: [purpose.trim(), summary].filter(Boolean).join("\n\n"),
      docs: doc ? [doc] : [],
      status: "pending",
      submittedAt: nowISO(),
      repayments,
    }).then((ok) => {
      if (ok) toast.success("Application submitted to the lender");
    });
    setSelected(null);
    setPurpose("");
    setDoc(null);
  };

  const addDoc = async (file: File | undefined) => {
    if (!file) return;
    try {
      setDoc({ name: file.name, dataUrl: await uploadMedia(file, "loan-docs") });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    }
  };

  return (
    <div className="grid gap-6">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Loan products" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Open to your farm</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {products.map((item) => {
            const lender = db.users.find((record) => record.id === item.lenderId);
            return (
              <div key={item.id} className="flex flex-col rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-lg font-semibold tracking-tight">{item.name}</p>
                  <span className="rounded-md bg-canvas px-2 py-0.5 text-[13px] font-semibold text-muted-ink">
                    {item.rateAnnual}% p.a.
                  </span>
                </div>
                <p className="text-[13px] text-muted-ink">{lender?.organization ?? lender?.name}</p>
                <p className="mt-2 text-base text-muted-ink">{item.description}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                  <div>
                    <dt className="text-muted-ink">Range</dt>
                    <dd className="font-semibold text-ink">
                      {formatNaira(item.minAmount)} – {formatNaira(item.maxAmount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-ink">Term</dt>
                    <dd className="font-semibold text-ink">{item.termMonths} months</dd>
                  </div>
                </dl>
                <p className="mt-2 flex-1 text-[13px] text-muted-ink">
                  <span className="font-semibold text-ink">Eligibility:</span> {item.eligibility}
                </p>
                <button
                  type="button"
                  onClick={() => setSelected(item.id)}
                  className={`${btnPrimary} mt-3`}
                >
                  Apply <ArrowRight size={16} />
                </button>
              </div>
            );
          })}
        </div>

        {product ? (
          <div className="mt-4 rounded-xl border border-leaf/30 bg-leaf-soft/50 p-4">
            <p className="font-display text-lg font-semibold tracking-tight">
              Apply for {product.name}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Amount requested (₦)" htmlFor="app-amount">
                <input
                  id="app-amount"
                  type="number"
                  className={inputCls}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </Field>
              <Field label="Purpose" htmlFor="app-purpose">
                <input
                  id="app-purpose"
                  className={inputCls}
                  value={purpose}
                  onChange={(event) => setPurpose(event.target.value)}
                  placeholder="Fertiliser and hybrid seed for 3 hectares"
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Attach farm records summary (optional)" htmlFor="app-farm-summary">
                <select
                  id="app-farm-summary"
                  className={inputCls}
                  value={summaryFarm}
                  onChange={(event) => setSummaryFarm(event.target.value)}
                >
                  <option value="">Do not attach farm records</option>
                  {farms.map((farm) => (
                    <option key={farm.id} value={farm.id}>
                      {farm.name} — {farm.state}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-ink">
                Your season summary (expenses, sales, harvests and a self-reported disclaimer) is
                appended to the application purpose so the lender sees farmer-authorised evidence.
                Nothing is shared until you submit this application.
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className={`${btnGhost} cursor-pointer`}>
                <UploadSimple size={17} /> {doc ? doc.name : "Attach supporting document"}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="sr-only"
                  onChange={(event) => void addDoc(event.target.files?.[0])}
                />
              </label>
              <button type="button" onClick={submit} className={btnPrimary}>
                Submit application
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-sm font-semibold text-muted-ink hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label="Your applications" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Status and repayment</h2>
        <div className="mt-4 grid gap-3">
          {apps.map((app) => {
            const current = stageOf(app);
            const paid = app.repayments.filter((item) => item.paid).length;
            return (
              <div key={app.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold tracking-tight">
                      {products.find((item) => item.id === app.productId)?.name ?? "Loan application"}
                    </p>
                    <p className="text-[13px] text-muted-ink">
                      {formatNaira(app.amount)} · submitted {formatDate(app.submittedAt)}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
                <p className="mt-2 text-base text-muted-ink">{app.purpose}</p>
                <ol className="mt-3 flex flex-wrap gap-2">
                  {STAGES.map((stage, index) => (
                    <li
                      key={stage}
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-semibold ${
                        index <= current
                          ? "border-leaf/40 bg-leaf-soft text-leaf-dark"
                          : "border-line text-muted-ink"
                      }`}
                    >
                      {index <= current ? (
                        <CheckCircle size={14} weight="fill" />
                      ) : (
                        <Clock size={14} />
                      )}
                      {stage}
                    </li>
                  ))}
                </ol>
                {app.reviewerNote ? (
                  <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[13px] text-muted-ink">
                    <span className="font-semibold text-ink">Lender note:</span> {app.reviewerNote}
                  </p>
                ) : null}
                {app.repayments.length ? (
                  <div className="mt-3">
                    <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
                      Repayment schedule · {paid}/{app.repayments.length} settled
                    </p>
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {app.repayments.map((repayment) => (
                        <li
                          key={repayment.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[13px]"
                        >
                          <span className="text-muted-ink">{formatDate(repayment.dueDate)}</span>
                          <span className="font-semibold text-ink [font-variant-numeric:tabular-nums]">
                            {formatNaira(repayment.amount)}
                          </span>
                          {repayment.paid ? (
                            <span className="font-semibold text-leaf">Paid</span>
                          ) : (
                            <button
                              type="button"
                                                             onClick={() => {
                                 const nextRepayments = app.repayments.map((item) =>
                                   item.id === repayment.id
                                     ? { ...item, paid: true, paidAt: nowISO() }
                                     : item,
                                 );
                                 const allPaid = nextRepayments.every((item) => item.paid);
                                 const nextStatus = allPaid
                                   ? "closed"
                                   : app.status === "disbursed"
                                     ? "repaying"
                                     : app.status;
                                 void updateLoanApp(app.id, {
                                   repayments: nextRepayments,
                                   status: nextStatus,
                                 }).then((ok) => {
                                   if (ok) toast.success("Repayment recorded");
                                 });
                               }}
                              className="font-semibold text-leaf underline-offset-4 hover:underline"
                            >
                              Pay now
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })}
          {!apps.length ? (
            <EmptyState
              title="No applications yet"
              description="Pick a loan product above. Your farm records and listings travel with the application."
              glyph={Wallet}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}