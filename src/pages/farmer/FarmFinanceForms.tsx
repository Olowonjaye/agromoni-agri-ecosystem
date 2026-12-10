import { useEffect, useState } from "react";
import { UploadSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import type {
  CropRecord,
  Farm,
  FarmExpense,
  FarmExpenseCategory,
  FarmIncome,
  FarmIncomeCategory,
  HarvestGrade,
  HarvestRecord,
  User,
} from "../../types";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../../types";
import { Field, btnGhost, btnPrimary, inputCls } from "../../components/Shell";
import { uploadMedia } from "../../lib/store";
import { updateCrop } from "../../lib/farmServices";
import {
  createExpense,
  createHarvest,
  createIncome,
  updateExpense,
  updateHarvest,
  updateIncome,
} from "../../lib/farmFinance";

const todayISO = (): string => new Date().toISOString().slice(0, 10);

export interface FarmFormProps {
  user: User;
  farms: Farm[];
  crops: CropRecord[];
  open: boolean;
  onToggle: (open: boolean) => void;
  onSaved: () => void;
}

function FarmSelect({
  farms,
  value,
  onChange,
  id,
}: {
  farms: Farm[];
  value: string;
  onChange: (value: string) => void;
  id: string;
}) {
  return (
    <select id={id} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      {!farms.length ? <option value="">Register a farm first</option> : null}
      {farms.map((farm) => (
        <option key={farm.id} value={farm.id}>
          {farm.name} — {farm.state}
        </option>
      ))}
    </select>
  );
}

function CropSelect({
  crops,
  farmId,
  value,
  onPick,
  id,
}: {
  crops: CropRecord[];
  farmId: string;
  value: string;
  onPick: (cropId: string, cropName: string) => void;
  id: string;
}) {
  const options = crops.filter((crop) => !farmId || crop.farmId === farmId);
  return (
    <select
      id={id}
      className={inputCls}
      value={value}
      onChange={(e) => {
        const next = e.target.value;
        const found = options.find((crop) => crop.id === next);
        onPick(next, found?.name ?? "");
      }}
    >
      <option value="">Not linked to a crop</option>
      {options.map((crop) => (
        <option key={crop.id} value={crop.id}>
          {crop.name} · {crop.category}
        </option>
      ))}
    </select>
  );
}

/* ------------------------------------------------------------------ */
/* Expense                                                             */
/* ------------------------------------------------------------------ */

export function ExpenseForm({
  user,
  farms,
  crops,
  open,
  onToggle,
  onSaved,
  editing,
}: FarmFormProps & { editing?: FarmExpense | null }) {
  const [farmId, setFarmId] = useState(farms[0]?.id ?? "");
  const [cropId, setCropId] = useState("");
  const [crop, setCrop] = useState("");
  const [category, setCategory] = useState<FarmExpenseCategory>("seeds");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    setFarmId(editing.farmId || farms[0]?.id || "");
    setCropId(editing.cropId ?? "");
    setCrop(editing.crop ?? "");
    setCategory(editing.category);
    setAmount(String(editing.amount));
    setDate(editing.date || todayISO());
    setDescription(editing.description);
    setPhoto(editing.photo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const attach = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPhoto(await uploadMedia(file, "farm-records"));
      toast.success("Receipt attached");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!farmId) return toast.error("Choose the farm this cost belongs to.");
    if (!Number.isFinite(value) || value <= 0) return toast.error("Enter the amount spent in naira.");
    const input = { farmId, cropId: cropId || undefined, crop, category, amount: value, date, description, photo };
    setBusy(true);
    const ok = editing ? await updateExpense(editing.id, user.id, input) : await createExpense(user.id, input);
    setBusy(false);
    if (!ok) return;
    setAmount("");
    setDescription("");
    setPhoto(undefined);
    setCropId("");
    setCrop("");
    onSaved();
  };

  return (
    <details
      className="rounded-xl border border-line bg-surface"
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
    >
      <summary className="cursor-pointer list-none px-4 py-3 font-display text-lg font-semibold tracking-tight text-ink">
        {editing ? "Edit expense" : "Record an expense"}
        <span className="ml-2 text-[13px] font-normal text-muted-ink">
          land prep, seed, fertilizer, labour, irrigation, transport, equipment
        </span>
      </summary>
      <form className="grid gap-3 border-t border-line px-4 py-4" onSubmit={(event) => void submit(event)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Farm" htmlFor="exp-farm">
            <FarmSelect id="exp-farm" farms={farms} value={farmId} onChange={setFarmId} />
          </Field>
          <Field label="Crop (optional)" htmlFor="exp-crop">
            <CropSelect
              id="exp-crop"
              crops={crops}
              farmId={farmId}
              value={cropId}
              onPick={(id, name) => {
                setCropId(id);
                setCrop(name);
              }}
            />
          </Field>
          <Field label="Category" htmlFor="exp-category">
            <select
              id="exp-category"
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value as FarmExpenseCategory)}
            >
              {EXPENSE_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Amount spent (₦)" htmlFor="exp-amount">
            <input
              id="exp-amount"
              type="number"
              min="0"
              step="0.01"
              className={inputCls}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="48000"
            />
          </Field>
          <Field label="Date" htmlFor="exp-date">
            <input
              id="exp-date"
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="Receipt photo (optional)" htmlFor="exp-photo">
            <label className={`${btnGhost} w-full cursor-pointer justify-center`}>
              <UploadSimple size={16} /> {photo ? "Receipt attached" : "Attach receipt"}
              <input
                id="exp-photo"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => void attach(event.target.files?.[0])}
              />
            </label>
          </Field>
        </div>
        <Field label="Description" htmlFor="exp-note">
          <textarea
            id="exp-note"
            className={`${inputCls} min-h-[72px]`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Two bags of NPK for the maize plot behind the stream"
          />
        </Field>
        <button type="submit" className={`${btnPrimary} w-fit`} disabled={busy}>
          {busy ? "Saving…" : editing ? "Update expense" : "Save expense"}
        </button>
      </form>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Income                                                              */
/* ------------------------------------------------------------------ */

export function IncomeForm({
  user,
  farms,
  crops,
  open,
  onToggle,
  onSaved,
  editing,
}: FarmFormProps & { editing?: FarmIncome | null }) {
  const [farmId, setFarmId] = useState(farms[0]?.id ?? "");
  const [cropId, setCropId] = useState("");
  const [crop, setCrop] = useState("");
  const [category, setCategory] = useState<FarmIncomeCategory>("produce_sales");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    setFarmId(editing.farmId || farms[0]?.id || "");
    setCropId(editing.cropId ?? "");
    setCrop(editing.crop ?? "");
    setCategory(editing.category);
    setAmount(String(editing.amount));
    setDate(editing.date || todayISO());
    setDescription(editing.description);
    setBuyerNote(editing.buyerNote);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!farmId) return toast.error("Choose the farm this income belongs to.");
    if (!Number.isFinite(value) || value <= 0) return toast.error("Enter the amount received in naira.");
    const input = { farmId, cropId: cropId || undefined, crop, category, amount: value, date, description, buyerNote };
    setBusy(true);
    const ok = editing ? await updateIncome(editing.id, user.id, input) : await createIncome(user.id, input);
    setBusy(false);
    if (!ok) return;
    setAmount("");
    setDescription("");
    setBuyerNote("");
    setCropId("");
    setCrop("");
    onSaved();
  };

  return (
    <details
      className="rounded-xl border border-line bg-surface"
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
    >
      <summary className="cursor-pointer list-none px-4 py-3 font-display text-lg font-semibold tracking-tight text-ink">
        {editing ? "Edit income" : "Record income"}
        <span className="ml-2 text-[13px] font-normal text-muted-ink">produce sales and other farm income</span>
      </summary>
      <form className="grid gap-3 border-t border-line px-4 py-4" onSubmit={(event) => void submit(event)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Farm" htmlFor="inc-farm">
            <FarmSelect id="inc-farm" farms={farms} value={farmId} onChange={setFarmId} />
          </Field>
          <Field label="Crop (optional)" htmlFor="inc-crop">
            <CropSelect
              id="inc-crop"
              crops={crops}
              farmId={farmId}
              value={cropId}
              onPick={(id, name) => {
                setCropId(id);
                setCrop(name);
              }}
            />
          </Field>
          <Field label="Category" htmlFor="inc-category">
            <select
              id="inc-category"
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value as FarmIncomeCategory)}
            >
              {INCOME_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Amount received (₦)" htmlFor="inc-amount">
            <input
              id="inc-amount"
              type="number"
              min="0"
              step="0.01"
              className={inputCls}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="315000"
            />
          </Field>
          <Field label="Date" htmlFor="inc-date">
            <input
              id="inc-date"
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="Buyer (optional)" htmlFor="inc-buyer">
            <input
              id="inc-buyer"
              className={inputCls}
              value={buyerNote}
              onChange={(e) => setBuyerNote(e.target.value)}
              placeholder="Kaduna grain aggregator, cash on collection"
            />
          </Field>
        </div>
        <Field label="Description" htmlFor="inc-note">
          <textarea
            id="inc-note"
            className={`${inputCls} min-h-[72px]`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="1.5 tonnes of maize at ₦210 per kg"
          />
        </Field>
        <button type="submit" className={`${btnPrimary} w-fit`} disabled={busy}>
          {busy ? "Saving…" : editing ? "Update income" : "Save income"}
        </button>
      </form>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Harvest                                                             */
/* ------------------------------------------------------------------ */

export function HarvestForm({
  user,
  farms,
  crops,
  open,
  onToggle,
  onSaved,
  editing,
}: FarmFormProps & { editing?: HarvestRecord | null }) {
  const [farmId, setFarmId] = useState(farms[0]?.id ?? "");
  const [cropId, setCropId] = useState("");
  const [crop, setCrop] = useState("");
  const [qtyKg, setQtyKg] = useState("");
  const [harvestDate, setHarvestDate] = useState(todayISO());
  const [quality, setQuality] = useState<HarvestGrade>("A");
  const [storageLocation, setStorageLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [syncCrop, setSyncCrop] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    setFarmId(editing.farmId || farms[0]?.id || "");
    setCropId(editing.cropId ?? "");
    setCrop(editing.crop);
    setQtyKg(String(editing.qtyKg));
    setHarvestDate(editing.harvestDate || todayISO());
    setQuality(editing.quality);
    setStorageLocation(editing.storageLocation);
    setNotes(editing.notes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(qtyKg);
    if (!farmId) return toast.error("Choose the farm that produced this harvest.");
    if (!crop.trim()) return toast.error("Name the crop that was harvested.");
    if (!Number.isFinite(value) || value <= 0) return toast.error("Enter the harvested quantity in kilograms.");
    const input = { farmId, cropId: cropId || undefined, crop, qtyKg: value, harvestDate, quality, storageLocation, notes };
    setBusy(true);
    const ok = editing ? await updateHarvest(editing.id, user.id, input) : await createHarvest(user.id, input);
    if (ok && syncCrop && cropId) {
      await updateCrop(cropId, { actualYield: value, status: "harvested" });
    }
    setBusy(false);
    if (!ok) return;
    setQtyKg("");
    setNotes("");
    setStorageLocation("");
    setCropId("");
    setCrop("");
    onSaved();
  };

  return (
    <details
      className="rounded-xl border border-line bg-surface"
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
    >
      <summary className="cursor-pointer list-none px-4 py-3 font-display text-lg font-semibold tracking-tight text-ink">
        {editing ? "Edit harvest record" : "Record a harvest"}
        <span className="ml-2 text-[13px] font-normal text-muted-ink">quantity, grade and storage</span>
      </summary>
      <form className="grid gap-3 border-t border-line px-4 py-4" onSubmit={(event) => void submit(event)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Farm" htmlFor="har-farm">
            <FarmSelect id="har-farm" farms={farms} value={farmId} onChange={setFarmId} />
          </Field>
          <Field label="Linked crop record (optional)" htmlFor="har-crop">
            <CropSelect
              id="har-crop"
              crops={crops}
              farmId={farmId}
              value={cropId}
              onPick={(id, name) => {
                setCropId(id);
                if (name) setCrop(name);
              }}
            />
          </Field>
          <Field label="Crop harvested" htmlFor="har-crop-name">
            <input
              id="har-crop-name"
              className={inputCls}
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              placeholder="Maize (SAMMAZ 15)"
            />
          </Field>
          <Field label="Quantity (kg)" htmlFor="har-qty">
            <input
              id="har-qty"
              type="number"
              min="0"
              step="0.1"
              className={inputCls}
              value={qtyKg}
              onChange={(e) => setQtyKg(e.target.value)}
              placeholder="1500"
            />
          </Field>
          <Field label="Harvest date" htmlFor="har-date">
            <input
              id="har-date"
              type="date"
              className={inputCls}
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
            />
          </Field>
          <Field label="Quality grade" htmlFor="har-quality">
            <select
              id="har-quality"
              className={inputCls}
              value={quality}
              onChange={(e) => setQuality(e.target.value as HarvestGrade)}
            >
              <option value="A">Grade A — clean, dry, market ready</option>
              <option value="B">Grade B — minor foreign matter</option>
              <option value="C">Grade C — needs drying or sorting</option>
            </select>
          </Field>
          <Field label="Storage location" htmlFor="har-store">
            <input
              id="har-store"
              className={inputCls}
              value={storageLocation}
              onChange={(e) => setStorageLocation(e.target.value)}
              placeholder="Home store, bags on pallets"
            />
          </Field>
        </div>
        <Field label="Notes" htmlFor="har-notes">
          <textarea
            id="har-notes"
            className={`${inputCls} min-h-[72px]`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Harvested with two hired hands over three days"
          />
        </Field>
        <label className="flex items-center gap-2 text-[13px] text-muted-ink">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[#2F7A45]"
            checked={syncCrop}
            onChange={(e) => setSyncCrop(e.target.checked)}
          />
          Also mark the linked crop record as harvested with this yield
        </label>
        <button type="submit" className={`${btnPrimary} w-fit`} disabled={busy}>
          {busy ? "Saving…" : editing ? "Update harvest" : "Save harvest"}
        </button>
      </form>
    </details>
  );
}