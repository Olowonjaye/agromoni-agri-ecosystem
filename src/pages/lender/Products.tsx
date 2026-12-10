import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus, Trash, Wallet } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { AppDB, LoanProduct, User } from "../../types";
import { formatNaira } from "../../types";
import { deleteLoanProduct, saveLoanProduct, uid } from "../../lib/store";
import {
  EmptyState,
  Field,
  SectionKicker,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
} from "../../components/Shell";

export function ProductsPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const products = db.loanProducts.filter((product) => product.lenderId === user.id);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LoanProduct | null>(null);

  const remove = (product: LoanProduct) => {
    void deleteLoanProduct(product.id).then((ok) => {
      if (ok) toast.success("Product withdrawn");
    });
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionKicker
          index="01"
          label={`${products.length} published product${products.length === 1 ? "" : "s"}`}
        />
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setCreating((value) => !value);
          }}
          className={btnPrimary}
        >
          <Plus size={17} weight="bold" /> New product
        </button>
      </div>

      <AnimatePresence initial={false}>
        {creating || editing ? (
          <motion.div
            initial={reduce ? undefined : { height: 0 }}
            animate={{ height: "auto" }}
            exit={reduce ? undefined : { height: 0 }}
            className="overflow-hidden"
          >
            <ProductForm
              user={user}
              product={editing}
              onDone={() => {
                setCreating(false);
                setEditing(null);
              }}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="grid gap-3 md:grid-cols-2">
        {products.map((product) => (
          <div key={product.id} className={`${panel} flex flex-col p-4`}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-lg font-semibold tracking-tight">{product.name}</p>
              <span className="rounded-md bg-canvas px-2 py-0.5 text-[13px] font-semibold text-muted-ink">
                {product.rateAnnual}% p.a.
              </span>
            </div>
            <p className="mt-1 text-base text-muted-ink">{product.description}</p>
            <p className="mt-2 text-[13px] text-muted-ink">
              {formatNaira(product.minAmount)} – {formatNaira(product.maxAmount)} ·{" "}
              {product.termMonths} months
            </p>
            <p className="mt-1 flex-1 text-[13px] text-muted-ink">
              <span className="font-semibold text-ink">Eligibility:</span> {product.eligibility}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(product);
                }}
                className={btnGhost}
              >
                Edit
              </button>
              <button type="button" onClick={() => remove(product)} className={btnGhost}>
                <Trash size={16} /> Withdraw
              </button>
            </div>
          </div>
        ))}
        {!products.length ? (
          <EmptyState
            title="No products published"
            description="Create a product so farmers can apply from their finance tab."
            glyph={Wallet}
          />
        ) : null}
      </div>
    </div>
  );
}

function ProductForm({
  user,
  product,
  onDone,
}: {
  user: User;
  product: LoanProduct | null;
  onDone: () => void;
}) {
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    minAmount: String(product?.minAmount ?? 50000),
    maxAmount: String(product?.maxAmount ?? 500000),
    rateAnnual: String(product?.rateAnnual ?? 12),
    termMonths: String(product?.termMonths ?? 6),
    eligibility: product?.eligibility ?? "Verified farm with at least one harvest record.",
  });

  const save = () => {
    if (!form.name.trim()) {
      toast.error("Give the product a name.");
      return;
    }
    const values = {
      name: form.name.trim(),
      description: form.description || "Working capital for one production cycle.",
      minAmount: Number(form.minAmount) || 0,
      maxAmount: Number(form.maxAmount) || 0,
      rateAnnual: Number(form.rateAnnual) || 0,
      termMonths: Number(form.termMonths) || 1,
      eligibility: form.eligibility,
    };
    if (values.maxAmount < values.minAmount) {
      toast.error("Maximum amount must be above the minimum.");
      return;
    }
    const record: LoanProduct = {
      id: product?.id ?? uid("lp"),
      lenderId: user.id,
      ...values,
    };
    void saveLoanProduct(record).then((ok) => {
      if (ok) {
        toast.success(product ? "Product updated" : "Product published");
        onDone();
      }
    });
  };

  return (
    <div className={`${panel} mt-1 mb-3 p-4`}>
      <p className="font-display text-lg font-semibold tracking-tight">
        {product ? `Edit ${product.name}` : "Publish a loan product"}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Product name" htmlFor="prod-name">
          <input
            id="prod-name"
            className={inputCls}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Harvest Input Loan"
          />
        </Field>
        <Field label="Annual rate (%)" htmlFor="prod-rate">
          <input
            id="prod-rate"
            type="number"
            min="0"
            step="0.5"
            className={inputCls}
            value={form.rateAnnual}
            onChange={(event) => setForm({ ...form, rateAnnual: event.target.value })}
          />
        </Field>
        <Field label="Minimum (₦)" htmlFor="prod-min">
          <input
            id="prod-min"
            type="number"
            min="0"
            className={inputCls}
            value={form.minAmount}
            onChange={(event) => setForm({ ...form, minAmount: event.target.value })}
          />
        </Field>
        <Field label="Maximum (₦)" htmlFor="prod-max">
          <input
            id="prod-max"
            type="number"
            min="0"
            className={inputCls}
            value={form.maxAmount}
            onChange={(event) => setForm({ ...form, maxAmount: event.target.value })}
          />
        </Field>
        <Field label="Term (months)" htmlFor="prod-term">
          <input
            id="prod-term"
            type="number"
            min="1"
            className={inputCls}
            value={form.termMonths}
            onChange={(event) => setForm({ ...form, termMonths: event.target.value })}
          />
        </Field>
        <Field label="Eligibility" htmlFor="prod-elig">
          <input
            id="prod-elig"
            className={inputCls}
            value={form.eligibility}
            onChange={(event) => setForm({ ...form, eligibility: event.target.value })}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Description" htmlFor="prod-desc">
          <textarea
            id="prod-desc"
            rows={2}
            className={inputCls}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={save} className={btnPrimary}>
          {product ? "Save product" : "Publish product"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="text-sm font-semibold text-muted-ink hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}