import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Archive, PencilSimple, Plant, Plus, Trash } from "@phosphor-icons/react";
import type { CropRecord, User } from "../../types";
import { CROPS, CROP_CATEGORIES } from "../../types";
import { useStore } from "../../lib/store";
import { createCrop, deleteCrop, updateCrop } from "../../lib/farmServices";
import {
  EmptyState,
  Field,
  SectionKicker,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
  tnum,
} from "../../components/Shell";

const CROP_STATUS: CropRecord["status"][] = ["planted", "growing", "harvested"];
const METHODS = ["Broadcast", "Row planting", "Transplanting", "Ridge / mound", "Direct seeding"];
const SEASONS = ["Rainy (Apr–Sep)", "Dry / irrigated (Oct–Mar)"];

interface FormState {
  id: string | null;
  farmId: string;
  name: string;
  category: string;
  area: string;
  plantedDate: string;
  expectedHarvest: string;
  seedVariety: string;
  plantingMethod: string;
  season: string;
  expectedYield: string;
  actualYield: string;
  status: CropRecord["status"];
  notes: string;
}

function emptyForm(farmId: string): FormState {
  return {
    id: null,
    farmId,
    name: "",
    category: "grain",
    area: "",
    plantedDate: "",
    expectedHarvest: "",
    seedVariety: "",
    plantingMethod: "Row planting",
    season: SEASONS[0],
    expectedYield: "",
    actualYield: "",
    status: "planted",
    notes: "",
  };
}

export function CropManagerPanel({ user }: { user: User }) {
  const { db } = useStore();
  const reduce = useReducedMotion();
  const farms = db.farms.filter((f) => f.farmerId === user.id && !f.archived);
  const crops = db.crops.filter((c) => c.farmerId === user.id);
  const [form, setForm] = useState<FormState>(() => emptyForm(farms[0]?.id ?? ""));
  const [editing, setEditing] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const totalArea = crops.reduce((s, c) => s + (c.area || 0), 0);
  const active = crops.filter((c) => c.status !== "harvested").length;
  const expected = crops.reduce((s, c) => s + (c.expectedYield || 0), 0);

  const startEdit = (crop: CropRecord) => {
    setForm({
      id: crop.id,
      farmId: crop.farmId,
      name: crop.name,
      category: crop.category,
      area: String(crop.area || ""),
      plantedDate: crop.plantedDate,
      expectedHarvest: crop.expectedHarvest,
      seedVariety: crop.seedVariety,
      plantingMethod: crop.plantingMethod,
      season: crop.season,
      expectedYield: String(crop.expectedYield || ""),
      actualYield: String(crop.actualYield || ""),
      status: crop.status,
      notes: crop.notes,
    });
    setEditing(true);
  };

  const reset = () => {
    setForm(emptyForm(farms[0]?.id ?? ""));
    setEditing(false);
  };

  const save = async () => {
    if (!form.farmId) return;
    if (!form.name.trim()) return;
    const payload = {
      farmId: form.farmId,
      name: form.name.trim(),
      category: form.category,
      area: Number(form.area) || 0,
      plantedDate: form.plantedDate,
      expectedHarvest: form.expectedHarvest,
      seedVariety: form.seedVariety.trim(),
      plantingMethod: form.plantingMethod,
      season: form.season,
      expectedYield: Number(form.expectedYield) || 0,
      actualYield: Number(form.actualYield) || 0,
      status: form.status,
      notes: form.notes.trim(),
    };
    if (form.id) await updateCrop(form.id, payload);
    else await createCrop(user.id, payload);
    reset();
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`${panel} p-4`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">Crop records</p>
          <p className={`mt-1 font-display text-[28px] text-ink ${tnum}`}>{crops.length}</p>
          <p className="text-[13px] text-muted-ink">{active} currently in the ground</p>
        </div>
        <div className={`${panel} p-4`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">Planted area</p>
          <p className={`mt-1 font-display text-[28px] text-ink ${tnum}`}>{totalArea.toFixed(1)} ha</p>
          <p className="text-[13px] text-muted-ink">Across all crop records</p>
        </div>
        <div className={`${panel} p-4`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">Expected yield</p>
          <p className={`mt-1 font-display text-[28px] text-ink ${tnum}`}>{expected ? `${expected} kg` : "—"}</p>
          <p className="text-[13px] text-muted-ink">Sum of planned harvests</p>
        </div>
      </div>

      <section className={`${panel} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionKicker index="01" label={editing ? "Edit crop" : "Add crop"} />
            <h2 className="font-display text-2xl font-semibold tracking-tight">Crop record</h2>
          </div>
          {editing ? (
            <button type="button" onClick={reset} className={btnGhost}>
              Cancel
            </button>
          ) : null}
        </div>

        {!farms.length ? (
          <div className="mt-4">
            <EmptyState
              title="Register a farm first"
              description="Crop records attach to a farm. Add one from the Farm records tab."
              glyph={Plant}
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Farm" htmlFor="crop-farm">
              <select className={inputCls} id="crop-farm" value={form.farmId} onChange={(e) => set("farmId", e.target.value)}>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Crop name" htmlFor="crop-name" hint="Pick a common crop or type your own.">
              <input
                id="crop-name"
                list="crop-suggest"
                className={inputCls}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Rice, Tigernut"
              />
              <datalist id="crop-suggest">
                {CROPS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
            <Field label="Category" htmlFor="crop-cat">
              <select className={inputCls} id="crop-cat" value={form.category} onChange={(e) => set("category", e.target.value)}>
                {CROP_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Area (ha)" htmlFor="crop-area">
              <input id="crop-area" type="number" min="0" step="0.1" className={inputCls} value={form.area} onChange={(e) => set("area", e.target.value)} />
            </Field>
            <Field label="Planted date" htmlFor="crop-planted">
              <input id="crop-planted" type="date" className={inputCls} value={form.plantedDate} onChange={(e) => set("plantedDate", e.target.value)} />
            </Field>
            <Field label="Expected harvest" htmlFor="crop-harvest">
              <input id="crop-harvest" type="date" className={inputCls} value={form.expectedHarvest} onChange={(e) => set("expectedHarvest", e.target.value)} />
            </Field>
            <Field label="Seed variety" htmlFor="crop-seed">
              <input id="crop-seed" className={inputCls} value={form.seedVariety} onChange={(e) => set("seedVariety", e.target.value)} placeholder="e.g. SAMMAZ-28" />
            </Field>
            <Field label="Planting method" htmlFor="crop-method">
              <select className={inputCls} id="crop-method" value={form.plantingMethod} onChange={(e) => set("plantingMethod", e.target.value)}>
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Season" htmlFor="crop-season">
              <select className={inputCls} id="crop-season" value={form.season} onChange={(e) => set("season", e.target.value)}>
                {SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Expected yield (kg)" htmlFor="crop-exp">
              <input id="crop-exp" type="number" min="0" className={inputCls} value={form.expectedYield} onChange={(e) => set("expectedYield", e.target.value)} />
            </Field>
            <Field label="Actual yield (kg)" htmlFor="crop-act">
              <input id="crop-act" type="number" min="0" className={inputCls} value={form.actualYield} onChange={(e) => set("actualYield", e.target.value)} />
            </Field>
            <Field label="Status" htmlFor="crop-status">
              <select className={inputCls} id="crop-status" value={form.status} onChange={(e) => set("status", e.target.value as CropRecord["status"])}>
                {CROP_STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Notes" htmlFor="crop-notes">
                <textarea id="crop-notes" rows={2} className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Fertiliser split, spacing, irrigation schedule." />
              </Field>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <button type="button" onClick={() => void save()} className={btnPrimary}>
                <Plus size={17} weight="bold" /> {editing ? "Save changes" : "Add crop record"}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label="Crop records" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">All crops on your farms</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {crops.map((crop) => {
            const farm = farms.find((f) => f.id === crop.farmId);
            return (
              <motion.div
                key={crop.id}
                whileHover={reduce ? undefined : { y: -4 }}
                className="rounded-xl border border-line bg-canvas p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold tracking-tight text-ink">{crop.name}</p>
                    <p className="text-[13px] text-muted-ink">
                      {farm?.name ?? "Farm"} · {crop.area ? `${crop.area} ha` : "area n/a"} · {crop.season}
                    </p>
                  </div>
                  <span className="rounded-full border border-leaf/30 bg-leaf-soft px-2.5 py-1 text-[13px] font-semibold text-leaf-dark">
                    {crop.status}
                  </span>
                </div>
                <dl className={`mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] ${tnum}`}>
                  <div className="flex justify-between border-b border-line py-1">
                    <dt className="text-muted-ink">Planted</dt>
                    <dd className="text-ink">{crop.plantedDate || "—"}</dd>
                  </div>
                  <div className="flex justify-between border-b border-line py-1">
                    <dt className="text-muted-ink">Harvest</dt>
                    <dd className="text-ink">{crop.expectedHarvest || "—"}</dd>
                  </div>
                  <div className="flex justify-between border-b border-line py-1">
                    <dt className="text-muted-ink">Variety</dt>
                    <dd className="truncate text-ink">{crop.seedVariety || "—"}</dd>
                  </div>
                  <div className="flex justify-between border-b border-line py-1">
                    <dt className="text-muted-ink">Yield</dt>
                    <dd className="text-ink">{crop.actualYield ? `${crop.actualYield} kg` : crop.expectedYield ? `${crop.expectedYield} kg exp.` : "—"}</dd>
                  </div>
                </dl>
                {crop.notes ? <p className="mt-2 text-[13px] text-muted-ink">{crop.notes}</p> : null}
                <div className="mt-3 flex items-center gap-3">
                  <button type="button" onClick={() => startEdit(crop)} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-leaf-dark hover:underline">
                    <PencilSimple size={15} /> Edit
                  </button>
                  <button type="button" onClick={() => void deleteCrop(crop.id)} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-ink hover:text-[#a32a1e]">
                    <Trash size={15} /> Remove
                  </button>
                </div>
              </motion.div>
            );
          })}
          {!crops.length ? (
            <div className="sm:col-span-2">
              <EmptyState title="No crop records yet" description="Add your first planting to start tracking area, yield and harvest timing." glyph={Archive} />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
