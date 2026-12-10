import { useState } from "react";
import {
  CheckCircle,
  MapPin,
  Package,
  PencilSimple,
  Plus,
  Storefront,
  Tag,
  Trash,
  X,
} from "@phosphor-icons/react";
import type { InputCategory, InputProduct, User } from "../../types";
import { INPUT_CATEGORIES } from "../../types";
import { useStore } from "../../lib/store";
import {
  CATEGORY_IMAGE,
  deleteInputProduct,
  productImage,
  saveInputProduct,
  setProductActive,
} from "../../lib/marketplace";
import type { InputProductDraft } from "../../lib/marketplace";
import {
  EmptyState,
  Field,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
  tnum,
} from "../../components/Shell";
import { Money } from "../../components/TransactionBits";

const DELIVERY_STATES = [
  "Kaduna",
  "Kano",
  "Plateau",
  "Benue",
  "Oyo",
  "Lagos",
  "FCT",
  "Niger",
  "Kwara",
  "Ogun",
  "Bauchi",
  "Nasarawa",
];

function blankDraft(): InputProductDraft {
  return {
    category: "fertilizers",
    name: "",
    description: "",
    photo: "",
    price: 0,
    unit: "50kg bag",
    stock: 0,
    deliveryStates: ["Kaduna"],
    brand: "",
    regNumber: "",
    active: true,
  };
}

export function SupplierCatalogue({ user }: { user: User }) {
  const { db } = useStore();
  const products = db.inputProducts.filter((product) => product.supplierId === user.id);
  const [draft, setDraft] = useState<InputProductDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const startEdit = (product: InputProduct) => {
    setDraft({
      id: product.id,
      category: product.category,
      name: product.name,
      description: product.description,
      photo: product.photo,
      price: product.price,
      unit: product.unit,
      stock: product.stock,
      deliveryStates: product.deliveryStates,
      brand: product.brand,
      regNumber: product.regNumber,
      active: product.active,
    });
  };

  const toggleState = (state: string) => {
    if (!draft) return;
    const has = draft.deliveryStates.includes(state);
    setDraft({
      ...draft,
      deliveryStates: has
        ? draft.deliveryStates.filter((item) => item !== state)
        : [...draft.deliveryStates, state],
    });
  };

  const submit = async () => {
    if (!draft) return;
    setBusy(true);
    const ok = await saveInputProduct(draft);
    setBusy(false);
    if (ok) setDraft(null);
  };

  const stockValue = products.reduce((sum, product) => sum + product.price * product.stock, 0);
  const live = products.filter((product) => product.active).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Products listed" value={String(products.length)} hint={`${live} live in the catalogue`} glyph={Package} />
        <Stat label="Catalogue value" value={`₦${Math.round(stockValue).toLocaleString("en-NG")}`} hint="Price × on-hand stock" glyph={Tag} />
        <Stat
          label="Categories"
          value={String(new Set(products.map((product) => product.category)).size)}
          hint="Spread across the input range"
          glyph={Storefront}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">Product catalogue</h2>
          <p className="text-[13px] text-muted-ink">Products appear to farmers instantly once saved and active.</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setDraft(blankDraft())}>
          <Plus size={16} weight="bold" /> Add product
        </button>
      </div>

      {draft ? (
        <form
          className={`${panel} p-4 sm:p-5`}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-ink">
              {draft.id ? "Edit product" : "New product"}
            </h3>
            <button type="button" onClick={() => setDraft(null)} aria-label="Close form" className="text-muted-ink hover:text-ink">
              <X size={18} weight="bold" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Product name" htmlFor="p-name">
              <input
                id="p-name"
                required
                className={inputCls}
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="NPK 20:10:10 Blended Fertiliser"
              />
            </Field>
            <Field label="Category" htmlFor="p-category">
              <select
                id="p-category"
                className={inputCls}
                value={draft.category}
                onChange={(event) => setDraft({ ...draft, category: event.target.value as InputCategory })}
              >
                {INPUT_CATEGORIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Price (₦)" htmlFor="p-price">
              <input
                id="p-price"
                type="number"
                min={0}
                required
                className={inputCls}
                value={draft.price}
                onChange={(event) => setDraft({ ...draft, price: Number(event.target.value) })}
              />
            </Field>
            <Field label="Unit" htmlFor="p-unit" hint="How one price maps to quantity, e.g. 50kg bag">
              <input
                id="p-unit"
                className={inputCls}
                value={draft.unit}
                onChange={(event) => setDraft({ ...draft, unit: event.target.value })}
              />
            </Field>
            <Field label="Stock on hand" htmlFor="p-stock">
              <input
                id="p-stock"
                type="number"
                min={0}
                className={inputCls}
                value={draft.stock}
                onChange={(event) => setDraft({ ...draft, stock: Number(event.target.value) })}
              />
            </Field>
            <Field label="Brand" htmlFor="p-brand">
              <input
                id="p-brand"
                className={inputCls}
                value={draft.brand}
                onChange={(event) => setDraft({ ...draft, brand: event.target.value })}
                placeholder="GreenAcre Blends"
              />
            </Field>
            <Field label="Registration number" htmlFor="p-reg" hint="NAFDAC or SON certificate reference">
              <input
                id="p-reg"
                className={inputCls}
                value={draft.regNumber}
                onChange={(event) => setDraft({ ...draft, regNumber: event.target.value })}
                placeholder="NAFDAC 04-3318"
              />
            </Field>
            <Field label="Photograph URL" htmlFor="p-photo" hint="Paste a hosted image URL, or use the category photo below.">
              <input
                id="p-photo"
                className={inputCls}
                value={draft.photo}
                onChange={(event) => setDraft({ ...draft, photo: event.target.value })}
                placeholder="https://…"
              />
            </Field>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_240px]">
            <div>
              <Field label="Description" htmlFor="p-desc">
                <textarea
                  id="p-desc"
                  className={`${inputCls} min-h-[110px]`}
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  placeholder="Formulation, coverage per hectare, bag weight, handling notes."
                />
              </Field>
              <div className="mt-4">
                <p className={labelCls}>Delivery locations</p>
                <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-line bg-canvas/60 p-2">
                  {DELIVERY_STATES.map((state) => {
                    const on = draft.deliveryStates.includes(state);
                    return (
                      <button
                        key={state}
                        type="button"
                        onClick={() => toggleState(state)}
                        aria-pressed={on}
                        className={`rounded-full border px-2.5 py-1 text-[13px] font-semibold transition ${
                          on
                            ? "border-leaf bg-leaf text-white"
                            : "border-line bg-surface text-muted-ink hover:border-leaf/40"
                        }`}
                      >
                        {state}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div>
              <p className={labelCls}>Preview</p>
              <div className="overflow-hidden rounded-lg border border-line bg-canvas">
                <img
                  src={draft.photo || CATEGORY_IMAGE[draft.category]}
                  alt={draft.name || "Product preview"}
                  width={480}
                  height={360}
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-3">
                  <p className="text-sm font-semibold text-ink">{draft.name || "Product name"}</p>
                  <p className="text-[13px] text-muted-ink">
                    <Money value={draft.price} /> / {draft.unit}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={`${btnGhost} mt-2 w-full`}
                onClick={() => setDraft({ ...draft, photo: CATEGORY_IMAGE[draft.category] })}
              >
                Use category photo
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
                className="h-4 w-4 rounded border-line text-leaf focus:ring-leaf"
              />
              Live in catalogue
            </label>
            <div className="flex items-center gap-2">
              <button type="button" className={btnGhost} onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button type="submit" className={btnPrimary} disabled={busy || !draft.name.trim()}>
                <CheckCircle size={16} weight="bold" /> {draft.id ? "Save changes" : "Publish product"}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {products.length === 0 ? (
        <EmptyState
          glyph={Package}
          title="No products yet"
          description="Add your fertiliser, seed and crop-protection lines so farmers can order from your catalogue."
          action={
            <button type="button" className={btnPrimary} onClick={() => setDraft(blankDraft())}>
              <Plus size={16} weight="bold" /> Add your first product
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className={`${panel} flex flex-col overflow-hidden`}>
              <img
                src={productImage(product)}
                alt={product.name}
                width={480}
                height={320}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-amber">
                    {INPUT_CATEGORIES.find((option) => option.value === product.category)?.label}
                  </p>
                  <StatusBadge status={product.active ? "available" : "sold"} />
                </div>
                <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-ink">{product.name}</h3>
                <p className="mt-1 text-[13px] text-muted-ink">
                  {product.brand || "Own brand"} · {product.regNumber || "No reg. on file"}
                </p>
                <p className="mt-2 text-base font-semibold text-ink">
                  <Money value={product.price} /> <span className="text-[13px] font-normal text-muted-ink">/ {product.unit}</span>
                </p>
                <p className={`mt-1 text-[13px] ${product.stock > 0 ? "text-muted-ink" : "text-[#a32a1e]"}`}>
                  <span className={tnum}>{product.stock}</span> in stock
                </p>
                <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted-ink">
                  <MapPin size={14} className="mt-0.5 shrink-0" />
                  {product.deliveryStates.length ? product.deliveryStates.join(", ") : "No delivery states set"}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <button type="button" className={btnGhost} onClick={() => startEdit(product)}>
                    <PencilSimple size={15} weight="bold" /> Edit
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => void setProductActive(product.id, !product.active)}
                  >
                    {product.active ? "Hide" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteInputProduct(product.id)}
                    className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-ink transition hover:text-[#a32a1e]"
                  >
                    <Trash size={15} /> Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}