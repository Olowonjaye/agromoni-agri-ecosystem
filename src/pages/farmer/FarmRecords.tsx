import { useState } from "react";
import {
  Plant,
  Plus,
  Trash,
  UploadSimple,
  PencilSimple,
  Archive,
  CheckCircle,
  MapPin,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { ActivityType, Crop, Farm, User } from "../../types";
import { NIGERIA_STATES, formatDate } from "../../types";
import { CropSelect, CropChips } from "../../components/CropPicker";
import {
  addActivity,
  createFarm,
  deleteActivity,
  deleteFarm as removeFarm,
  updateFarm,
  uploadMedia,
  useStore,
} from "../../lib/store";
import {
  EmptyState,
  Field,
  SectionKicker,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
} from "../../components/Shell";

// Phase 3 widens the activity vocabulary while keeping the four legacy
// values (planting | input | harvest | inspection) valid.
const ACTIVITY_TYPES: ActivityType[] = [
  "land_preparation",
  "planting",
  "fertilizer",
  "irrigation",
  "weeding",
  "pest_control",
  "disease_management",
  "monitoring",
  "harvest",
  "post_harvest",
  "input",
  "inspection",
];

const SIZE_UNITS = ["hectares", "acres", "plots"];
const OWNERSHIP = ["owned", "family", "leased", "shared", "communal"];
const SOIL_TYPES = ["loamy", "clay", "sandy", "silt", "laterite", "black cotton"];
const WATER_SOURCES = ["borehole", "well", "river", "dam", "rain-fed", "canal"];
const IRRIGATION = ["none (rain-fed)", "drip", "sprinkler", "flooding", "watering can"];
const FARMING_SYSTEMS = ["subsistence", "smallholder commercial", "mixed crop-livestock", "irrigated", "agroforestry"];

const blankFarm = (user: User) => ({
  name: "",
  state: user.state ?? "Kaduna",
  lga: user.lga ?? "Zaria",
  size: "4",
  notes: "",
  community: "",
  address: "",
  description: "",
  sizeUnit: "hectares",
  ownershipType: "",
  soilType: "",
  soilInfo: "",
  waterSource: "",
  irrigation: "",
  farmingSystem: "",
});

export function FarmRecordsPanel({ user }: { user: User }) {
  const { db } = useStore();
  const farms = db.farms.filter((farm) => farm.farmerId === user.id);
  const activeFarms = farms.filter((farm) => !farm.archived);
  const activities = db.activities
    .filter((activity) => activity.farmerId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const [showFarm, setShowFarm] = useState(farms.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [farm, setFarm] = useState(blankFarm(user));
  const [farmCrops, setFarmCrops] = useState<Crop[]>(user.crops?.slice(0, 2) ?? ["Maize"]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [entry, setEntry] = useState({
    farmId: activeFarms[0]?.id ?? "",
    type: "planting" as ActivityType,
    crop: (user.crops?.[0] ?? "Maize") as Crop,
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const toggleFarmCrop = (crop: Crop) =>
    setFarmCrops((current) =>
      current.includes(crop) ? current.filter((item) => item !== crop) : [...current, crop],
    );

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const url = await uploadMedia(file, "farms");
      setPhotos((current) => [...current, url]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    }
  };

  const resetForm = () => {
    setFarm(blankFarm(user));
    setFarmCrops(user.crops?.slice(0, 2) ?? ["Maize"]);
    setPhotos([]);
    setEditingId(null);
  };

  const startEdit = (record: Farm) => {
    setEditingId(record.id);
    setFarm({
      name: record.name,
      state: record.state,
      lga: record.lga,
      size: String(record.sizeHectares ?? ""),
      notes: record.notes ?? "",
      community: record.community ?? "",
      address: record.address ?? "",
      description: record.description ?? "",
      sizeUnit: record.sizeUnit ?? "hectares",
      ownershipType: record.ownershipType ?? "",
      soilType: record.soilType ?? "",
      soilInfo: record.soilInfo ?? "",
      waterSource: record.waterSource ?? "",
      irrigation: record.irrigation ?? "",
      farmingSystem: record.farmingSystem ?? "",
    });
    setFarmCrops(record.crops ?? []);
    setPhotos(record.photos ?? []);
    setShowFarm(true);
  };

  const saveFarm = () => {
    if (!farm.name.trim()) {
      toast.error("Give the farm a name so lenders can identify it.");
      return;
    }
    const payload: Omit<Farm, "id" | "createdAt" | "farmerId"> = {
      name: farm.name.trim(),
      state: farm.state,
      lga: farm.lga,
      sizeHectares: Number(farm.size) || 0,
      crops: farmCrops,
      photos,
      notes: farm.notes,
      community: farm.community || undefined,
      address: farm.address || undefined,
      description: farm.description || undefined,
      sizeUnit: farm.sizeUnit,
      ownershipType: farm.ownershipType || undefined,
      soilType: farm.soilType || undefined,
      soilInfo: farm.soilInfo || undefined,
      waterSource: farm.waterSource || undefined,
      irrigation: farm.irrigation || undefined,
      farmingSystem: farm.farmingSystem || undefined,
      archived: false,
    };
    const action = editingId ? updateFarm(editingId, payload) : createFarm(payload);
    void action.then((ok) => {
      if (ok) toast.success(editingId ? "Farm updated" : "Farm registered");
      resetForm();
      setShowFarm(false);
    });
  };

  const archiveFarmRecord = (record: Farm) => {
    void updateFarm(record.id, { archived: true }).then((ok) => {
      if (ok) toast.success(`${record.name} archived`);
    });
  };

  const restoreFarmRecord = (record: Farm) => {
    void updateFarm(record.id, { archived: false }).then((ok) => {
      if (ok) toast.success(`${record.name} restored`);
    });
  };

  const removeFarmRecord = (farmId: string) => {
    void removeFarm(farmId).then((ok) => {
      if (ok) toast.success("Farm and its activity log removed");
    });
  };

  const addEntry = () => {
    if (!entry.farmId) {
      toast.error("Register a farm first.");
      return;
    }
    if (!entry.note.trim()) {
      toast.error("Describe what happened in the field.");
      return;
    }
    void addActivity({
      farmId: entry.farmId,
      type: entry.type,
      crop: entry.crop,
      date: entry.date,
      note: entry.note.trim(),
    }).then((ok) => {
      if (ok) toast.success("Activity logged");
    });
    setEntry({ ...entry, note: "" });
  };

  const selectCls = `${inputCls} appearance-none`;

  return (
    <div className="grid gap-6">
      <section className={`${panel} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionKicker index="01" label="Registered farms" />
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              {activeFarms.length} active farm{activeFarms.length === 1 ? "" : "s"}
              {farms.length > activeFarms.length ? ` · ${farms.length - activeFarms.length} archived` : ""}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowFarm((value) => {
                if (value) resetForm();
                return !value;
              });
            }}
            className={btnPrimary}
          >
            <Plus size={17} weight="bold" /> {editingId ? "Editing farm" : "Register farm"}
          </button>
        </div>

        {showFarm ? (
          <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Farm name" htmlFor="farm-name">
                <input
                  id="farm-name"
                  className={inputCls}
                  value={farm.name}
                  onChange={(event) => setFarm({ ...farm, name: event.target.value })}
                  placeholder="e.g. Bello Family Farm, Zaria"
                />
              </Field>
              <Field label="Community / ward" htmlFor="farm-community">
                <input
                  id="farm-community"
                  className={inputCls}
                  value={farm.community}
                  onChange={(event) => setFarm({ ...farm, community: event.target.value })}
                  placeholder="e.g. Sabon Gari ward"
                />
              </Field>
              <Field label="Physical address" htmlFor="farm-address">
                <input
                  id="farm-address"
                  className={inputCls}
                  value={farm.address}
                  onChange={(event) => setFarm({ ...farm, address: event.target.value })}
                  placeholder="Landmark, road or plot reference"
                />
              </Field>
              <Field label="State" htmlFor="farm-state">
                <select
                  id="farm-state"
                  className={selectCls}
                  value={farm.state}
                  onChange={(event) => {
                    const next = event.target.value;
                    setFarm({ ...farm, state: next, lga: NIGERIA_STATES[next]?.[0] ?? farm.lga });
                  }}
                >
                  {Object.keys(NIGERIA_STATES).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="LGA" htmlFor="farm-lga">
                <select
                  id="farm-lga"
                  className={selectCls}
                  value={farm.lga}
                  onChange={(event) => setFarm({ ...farm, lga: event.target.value })}
                >
                  {(NIGERIA_STATES[farm.state] ?? []).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-[1fr_1.1fr] gap-2">
                <Field label="Size" htmlFor="farm-size">
                  <input
                    id="farm-size"
                    type="number"
                    min="0"
                    step="0.5"
                    className={inputCls}
                    value={farm.size}
                    onChange={(event) => setFarm({ ...farm, size: event.target.value })}
                  />
                </Field>
                <Field label="Unit" htmlFor="farm-unit">
                  <select
                    id="farm-unit"
                    className={selectCls}
                    value={farm.sizeUnit}
                    onChange={(event) => setFarm({ ...farm, sizeUnit: event.target.value })}
                  >
                    {SIZE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Ownership type" htmlFor="farm-ownership">
                <select
                  id="farm-ownership"
                  className={selectCls}
                  value={farm.ownershipType}
                  onChange={(event) => setFarm({ ...farm, ownershipType: event.target.value })}
                >
                  <option value="">Select…</option>
                  {OWNERSHIP.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Soil type" htmlFor="farm-soil">
                <select
                  id="farm-soil"
                  className={selectCls}
                  value={farm.soilType}
                  onChange={(event) => setFarm({ ...farm, soilType: event.target.value })}
                >
                  <option value="">Select…</option>
                  {SOIL_TYPES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Water source" htmlFor="farm-water">
                <select
                  id="farm-water"
                  className={selectCls}
                  value={farm.waterSource}
                  onChange={(event) => setFarm({ ...farm, waterSource: event.target.value })}
                >
                  <option value="">Select…</option>
                  {WATER_SOURCES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Irrigation" htmlFor="farm-irrigation">
                <select
                  id="farm-irrigation"
                  className={selectCls}
                  value={farm.irrigation}
                  onChange={(event) => setFarm({ ...farm, irrigation: event.target.value })}
                >
                  <option value="">Select…</option>
                  {IRRIGATION.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Farming system" htmlFor="farm-system">
                <select
                  id="farm-system"
                  className={selectCls}
                  value={farm.farmingSystem}
                  onChange={(event) => setFarm({ ...farm, farmingSystem: event.target.value })}
                >
                  <option value="">Select…</option>
                  {FARMING_SYSTEMS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Soil notes" htmlFor="farm-soil-info">
                <input
                  id="farm-soil-info"
                  className={inputCls}
                  value={farm.soilInfo}
                  onChange={(event) => setFarm({ ...farm, soilInfo: event.target.value })}
                  placeholder="e.g. slightly acidic, needs lime"
                />
              </Field>
            </div>

            <div className="mt-3">
              <p className={labelCls}>Crops on this farm</p>
              <CropChips value={farmCrops} onChange={setFarmCrops} />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Farm description" htmlFor="farm-desc">
                <textarea
                  id="farm-desc"
                  rows={2}
                  className={inputCls}
                  value={farm.description}
                  onChange={(event) => setFarm({ ...farm, description: event.target.value })}
                  placeholder="Plain description of the plot, terrain and access."
                />
              </Field>
              <Field label="Notes for lenders" htmlFor="farm-notes">
                <textarea
                  id="farm-notes"
                  rows={2}
                  className={inputCls}
                  value={farm.notes}
                  onChange={(event) => setFarm({ ...farm, notes: event.target.value })}
                  placeholder="Irrigated plot, borehole on site, mechanised tillage since 2021."
                />
              </Field>
            </div>

            <div className="mt-3">
              <p className={labelCls}>Farm photos</p>
              <div className="flex flex-wrap items-center gap-3">
                {photos.map((url, index) => (
                  <div key={`${url}-${index}`} className="relative">
                    <img
                      src={url}
                      alt={`Farm photo ${index + 1}`}
                      width={56}
                      height={56}
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                      className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#a32a1e] text-white"
                    >
                      <Trash size={11} />
                    </button>
                  </div>
                ))}
                <label className={`${btnGhost} cursor-pointer`}>
                  <UploadSimple size={17} /> Add photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => void addPhoto(event.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={saveFarm} className={btnPrimary}>
                <CheckCircle size={17} /> {editingId ? "Save changes" : "Save farm"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowFarm(false);
                  }}
                  className={btnGhost}
                >
                  Cancel edit
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {activeFarms.map((record) => (
            <FarmCard
              key={record.id}
              record={record}
              activities={activities.filter((a) => a.farmId === record.id)}
              onEdit={() => startEdit(record)}
              onArchive={() => archiveFarmRecord(record)}
              onDelete={() => removeFarmRecord(record.id)}
            />
          ))}
          {!activeFarms.length ? (
            <EmptyState
              title="No farms registered"
              description="Add each plot you farm. Lenders underwrite against these records."
              glyph={Plant}
            />
          ) : null}
        </div>

        {farms.length > activeFarms.length ? (
          <div className="mt-5">
            <p className={labelCls}>Archived</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {farms
                .filter((record) => record.archived)
                .map((record) => (
                  <div key={record.id} className="rounded-xl border border-dashed border-line p-4 opacity-80">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-lg font-semibold tracking-tight">{record.name}</p>
                        <p className="text-[13px] text-muted-ink">
                          {record.lga}, {record.state} · {record.sizeHectares} {record.sizeUnit ?? "ha"}
                        </p>
                      </div>
                      <button type="button" onClick={() => restoreFarmRecord(record)} className={btnGhost}>
                        <Archive size={15} /> Restore
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label="Activity log" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Planting, inputs and harvests
        </h2>
        <div className="mt-4 grid gap-3 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Farm" htmlFor="act-farm">
            <select
              id="act-farm"
              className={inputCls}
              value={entry.farmId}
              onChange={(event) => setEntry({ ...entry, farmId: event.target.value })}
            >
              {activeFarms.map((record) => (
                <option key={record.id} value={record.id}>
                  {record.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Activity" htmlFor="act-type">
            <select
              id="act-type"
              className={inputCls}
              value={entry.type}
              onChange={(event) => setEntry({ ...entry, type: event.target.value as ActivityType })}
            >
              {ACTIVITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Crop" htmlFor="act-crop">
            <CropSelect
              id="act-crop"
              value={entry.crop}
              onChange={(next) => setEntry({ ...entry, crop: next })}
            />
          </Field>
          <Field label="Date" htmlFor="act-date">
            <input
              id="act-date"
              type="date"
              className={inputCls}
              value={entry.date}
              onChange={(event) => setEntry({ ...entry, date: event.target.value })}
            />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="What happened" htmlFor="act-note">
              <input
                id="act-note"
                className={inputCls}
                value={entry.note}
                onChange={(event) => setEntry({ ...entry, note: event.target.value })}
                placeholder="Applied 4 bags of NPK across 2 hectares."
              />
            </Field>
          </div>
          <div className="flex items-end">
            <button type="button" onClick={addEntry} className={`${btnPrimary} w-full`}>
              <Plus size={17} weight="bold" /> Log activity
            </button>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {activities.slice(0, 12).map((activity) => (
            <li
              key={activity.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-line px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-amber">
                  {activity.type.replace(/_/g, " ")} · {formatDate(activity.date)}
                </p>
                <p className="text-base text-ink">{activity.title || activity.note}</p>
                <p className="text-[13px] text-muted-ink">
                  {activity.crop} ·{" "}
                  {farms.find((item) => item.id === activity.farmId)?.name ?? "Farm"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {activity.status ? <StatusBadge status={activity.status} /> : null}
                <button
                  type="button"
                  aria-label="Delete activity"
                  onClick={() => void deleteActivity(activity.id)}
                  className="text-muted-ink transition hover:text-[#a32a1e]"
                >
                  <Trash size={16} />
                </button>
              </div>
            </li>
          ))}
          {!activities.length ? (
            <li className="text-base text-muted-ink">No activity logged yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

function FarmCard({
  record,
  activities,
  onEdit,
  onArchive,
  onDelete,
}: {
  record: Farm;
  activities: { id: string; type: string; date: string; note: string; title?: string }[];
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const facts = [
    record.ownershipType && `Owned: ${record.ownershipType}`,
    record.soilType && `Soil: ${record.soilType}`,
    record.waterSource && `Water: ${record.waterSource}`,
    record.irrigation && `Irrigation: ${record.irrigation}`,
    record.farmingSystem && `System: ${record.farmingSystem}`,
    record.community && `Community: ${record.community}`,
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold tracking-tight">{record.name}</p>
          <p className="flex items-center gap-1 text-[13px] text-muted-ink">
            <MapPin size={13} /> {record.lga}, {record.state} · {record.sizeHectares}{" "}
            {record.sizeUnit ?? "ha"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${record.name}`}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-ink transition hover:bg-leaf-soft hover:text-leaf-dark"
          >
            <PencilSimple size={16} />
          </button>
          <button
            type="button"
            onClick={onArchive}
            aria-label={`Archive ${record.name}`}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-ink transition hover:bg-amber-soft hover:text-[#8a5510]"
          >
            <Archive size={16} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${record.name}`}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-ink transition hover:text-[#a32a1e]"
          >
            <Trash size={16} />
          </button>
        </div>
      </div>

      {record.photos[0] ? (
        <div className="mt-3 flex gap-1.5 overflow-x-auto">
          {record.photos.map((url, i) => (
            <img
              key={`${url}-${i}`}
              src={url}
              alt={`${record.name} field ${i + 1}`}
              width={400}
              height={160}
              loading="lazy"
              className="h-28 w-40 shrink-0 rounded-lg object-cover"
            />
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {record.crops.map((crop) => (
          <span
            key={crop}
            className="rounded-md bg-leaf-soft px-2 py-0.5 text-[13px] font-semibold text-leaf-dark"
          >
            {crop}
          </span>
        ))}
      </div>

      {facts.length ? (
        <p className="mt-2 text-[13px] text-muted-ink">{facts.join(" · ")}</p>
      ) : null}
      {record.description ? (
        <p className="mt-2 text-[13px] text-ink">{record.description}</p>
      ) : null}
      {record.notes ? <p className="mt-2 text-[13px] text-muted-ink">{record.notes}</p> : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-leaf-dark"
      >
        {open ? "Hide" : "Show"} activity history ({activities.length})
      </button>
      {open ? (
        <ul className="mt-2 space-y-1.5 border-t border-line pt-2">
          {activities.slice(0, 6).map((a) => (
            <li key={a.id} className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="truncate text-ink">{a.title || a.note}</span>
              <span className="shrink-0 text-muted-ink">{formatDate(a.date)}</span>
            </li>
          ))}
          {!activities.length ? (
            <li className="text-[13px] text-muted-ink">No activity on this farm yet.</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
