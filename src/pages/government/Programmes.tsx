import { useState } from "react";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import { Plus, SealCheck, Target, Users } from "@phosphor-icons/react";
import type { AppDB, ProgrammeType, User } from "../../types";
import { CROPS, PROGRAMME_TYPES, STATES, formatDate, formatNaira } from "../../types";
import { saveProgramme, setProgrammeStatus } from "../../lib/investing";
import {
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
  tnum,
} from "../../components/Shell";

export function ProgrammesPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProgrammeType>("support");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [target, setTarget] = useState("");
  const [states, setStates] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [minSize, setMinSize] = useState("");
  const [maxSize, setMaxSize] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [busy, setBusy] = useState(false);

  const mine = db.programmes.filter((programme) => programme.agencyId === user.id);
  const published = mine.filter((programme) => programme.status === "published");
  const apps = db.programmeApps.filter((app) => app.agencyId === user.id);
  const approved = apps.filter((app) => app.status === "approved").length;
  const committedBudget = published.reduce((sum, programme) => sum + programme.budget, 0);
  const reach = published.reduce((sum, programme) => sum + programme.targetBeneficiaries, 0);

  function reset() {
    setEditingId(null);
    setTitle("");
    setType("support");
    setDescription("");
    setBudget("");
    setTarget("");
    setStates([]);
    setCrops([]);
    setMinSize("");
    setMaxSize("");
    setVerifiedOnly(false);
  }

  function edit(programmeId: string) {
    const programme = mine.find((item) => item.id === programmeId);
    if (!programme) return;
    setEditingId(programme.id);
    setTitle(programme.title);
    setType(programme.type);
    setDescription(programme.description);
    setBudget(String(programme.budget));
    setTarget(String(programme.targetBeneficiaries));
    setStates(programme.eligibility.states ?? []);
    setCrops(programme.eligibility.crops ?? []);
    setMinSize(programme.eligibility.minFarmSize != null ? String(programme.eligibility.minFarmSize) : "");
    setMaxSize(programme.eligibility.maxFarmSize != null ? String(programme.eligibility.maxFarmSize) : "");
    setVerifiedOnly(Boolean(programme.eligibility.verifiedOnly));
    setFormOpen(true);
  }

  function toggle(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function save() {
    if (!title.trim()) {
      toast.error("Give the programme a title before saving.");
      return;
    }
    setBusy(true);
    const ok = await saveProgramme({
      id: editingId ?? undefined,
      title,
      type,
      description,
      budget: Number(budget || 0),
      targetBeneficiaries: Number(target || 0),
      eligibility: {
        states,
        crops,
        minFarmSize: minSize ? Number(minSize) : undefined,
        maxFarmSize: maxSize ? Number(maxSize) : undefined,
        verifiedOnly,
      },
    });
    setBusy(false);
    if (ok) {
      reset();
      setFormOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Published programmes" value={String(published.length)} glyph={SealCheck} hint={`${mine.length} total, incl. drafts`} />
        <Stat label="Committed budget" value={formatNaira(committedBudget)} glyph={Target} hint="Across live programmes" />
        <Stat label="Target beneficiaries" value={String(reach)} glyph={Users} hint="Published targets" />
        <Stat label="Approved farmers" value={String(approved)} glyph={SealCheck} hint="Awaiting disbursement" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-[19px] text-ink">Programme catalogue</h3>
        <button
          type="button"
          className={btnPrimary}
          onClick={() => {
            reset();
            setFormOpen(!formOpen);
          }}
        >
          <Plus size={16} weight="bold" />
          {formOpen ? "Hide form" : "New programme"}
        </button>
      </div>

      {formOpen ? (
        <div className={`${panel} p-5`}>
          <h4 className="font-display text-[18px] text-ink">
            {editingId ? "Edit programme" : "Create a programme"}
          </h4>
          <p className="mt-1 text-[14px] text-muted-ink">
            Drafts stay private until published. Publishing requires admin verification of your agency.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className={labelCls}>Programme title</span>
              <input
                className={inputCls}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="2026 Dry-Season Input Support — North West"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Programme type</span>
              <select
                className={inputCls}
                value={type}
                onChange={(event) => setType(event.target.value as ProgrammeType)}
              >
                {PROGRAMME_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Budget (₦)</span>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="150000000"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Target beneficiaries</span>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                placeholder="2500"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Minimum farm size (ha)</span>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={minSize}
                onChange={(event) => setMinSize(event.target.value)}
                placeholder="0.5"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Maximum farm size (ha)</span>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={maxSize}
                onChange={(event) => setMaxSize(event.target.value)}
                placeholder="25"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelCls}>Programme description</span>
              <textarea
                rows={3}
                className={inputCls}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What the programme delivers, what farmers receive and how it is collected."
              />
            </label>
          </div>

          <div className="mt-4">
            <p className={labelCls}>Eligible states (leave empty for all)</p>
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto pr-1">
              {STATES.map((state) => {
                const active = states.includes(state);
                return (
                  <button
                    key={state}
                    type="button"
                    onClick={() => toggle(states, state, setStates)}
                    className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                      active
                        ? "border-leaf/40 bg-leaf-soft text-leaf-dark"
                        : "border-line bg-canvas text-muted-ink hover:text-ink"
                    }`}
                  >
                    {state}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <p className={labelCls}>Eligible crops (leave empty for all)</p>
            <div className="flex flex-wrap gap-2">
              {CROPS.map((crop) => {
                const active = crops.includes(crop);
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => toggle(crops, crop, setCrops)}
                    className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                      active
                        ? "border-leaf/40 bg-leaf-soft text-leaf-dark"
                        : "border-line bg-canvas text-muted-ink hover:text-ink"
                    }`}
                  >
                    {crop}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="mt-4 flex items-start gap-2 text-[14px] text-ink">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-leaf"
              checked={verifiedOnly}
              onChange={(event) => setVerifiedOnly(event.target.checked)}
            />
            Only verified farmers may apply (recommended for cash transfers)
          </label>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} disabled={busy} onClick={() => void save()}>
              {editingId ? "Save changes" : "Save draft"}
            </button>
            <button type="button" className={btnGhost} onClick={() => { reset(); setFormOpen(false); }}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {mine.length === 0 ? (
        <div className={`${panel} p-8 text-center`}>
          <p className="font-display text-[20px] text-ink">No programmes yet</p>
          <p className="mt-2 text-[15px] text-muted-ink">
            Create a draft, then publish it so farmers across the selected states can apply.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {mine.map((programme) => {
            const programmeApps = apps.filter((app) => app.programmeId === programme.id);
            const pending = programmeApps.filter((app) => app.status === "pending").length;
            const taken = programmeApps.filter((app) => app.status === "approved").length;
            const reachPct = programme.targetBeneficiaries
              ? Math.min(100, Math.round((taken / programme.targetBeneficiaries) * 100))
              : 0;
            return (
              <motion.article
                key={programme.id}
                whileHover={reduce ? undefined : { y: -3 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`${panel} p-4 sm:p-5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={programme.status} />
                      <StatusBadge status={programme.type} />
                    </div>
                    <h4 className="mt-2 font-display text-[19px] leading-snug text-ink">
                      {programme.title}
                    </h4>
                    <p className="mt-1 text-[13px] text-muted-ink">
                      Created {formatDate(programme.createdAt)} · {formatNaira(programme.budget)} ·{" "}
                      {programme.targetBeneficiaries} target beneficiaries
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnGhost} onClick={() => edit(programme.id)}>
                      Edit
                    </button>
                    {programme.status !== "published" ? (
                      <button
                        type="button"
                        className={btnPrimary}
                        onClick={() =>
                          void setProgrammeStatus(programme, "published", user)
                        }
                      >
                        <SealCheck size={16} weight="bold" />
                        Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={btnGhost}
                        onClick={() => void setProgrammeStatus(programme, "closed", user)}
                      >
                        Close programme
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-muted-ink">
                  {programme.description || "No description added yet."}
                </p>

                <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-muted-ink">
                    {(programme.eligibility.states ?? []).length
                      ? (programme.eligibility.states ?? []).join(", ")
                      : "All states"}
                  </span>
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-muted-ink">
                    {(programme.eligibility.crops ?? []).length
                      ? (programme.eligibility.crops ?? []).join(", ")
                      : "All crops"}
                  </span>
                  {programme.eligibility.verifiedOnly ? (
                    <span className="rounded-full border border-leaf/30 bg-leaf-soft px-2.5 py-1 font-semibold text-leaf-dark">
                      Verified farmers only
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[13px] text-muted-ink">Applications</p>
                    <p className={`${tnum} text-[16px] font-semibold text-ink`}>{programmeApps.length}</p>
                  </div>
                  <div>
                    <p className="text-[13px] text-muted-ink">Awaiting review</p>
                    <p className={`${tnum} text-[16px] font-semibold text-ink`}>{pending}</p>
                  </div>
                  <div>
                    <p className="text-[13px] text-muted-ink">Approved against target</p>
                    <p className={`${tnum} text-[16px] font-semibold text-ink`}>
                      {taken} ({reachPct}%)
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}