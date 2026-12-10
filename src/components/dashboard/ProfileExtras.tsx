// Phase 2 — role-specific extended profile fields, persisted into the new
// profiles.details jsonb column via saveProfileDetails(). Rendered inside each
// dashboard's existing profile tab (farmer ProfileHub / BusinessProfilePanel).
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FloppyDisk, IdentificationCard } from "@phosphor-icons/react";
import type { Role, User } from "../../types";
import { ROLE_LABEL } from "../../types";
import { saveProfileDetails } from "../../lib/store";
import { Field, SectionKicker, btnPrimary, inputCls, panel } from "../Shell";

interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
}

// One schema per role covering the fields named in the Phase 2 brief.
const SCHEMAS: Partial<Record<Role, FieldDef[]>> = {
  farmer: [
    { key: "community", label: "Community / ward", placeholder: "e.g. Igede-Agba" },
    { key: "residentialAddress", label: "Residential address", placeholder: "Street, town", multiline: true },
    { key: "farmLocationNote", label: "Farm location note", placeholder: "Directions or landmark for the plot", multiline: true },
  ],
  lender: [
    { key: "institutionType", label: "Institution type", placeholder: "e.g. Microfinance bank" },
    { key: "registrationNo", label: "Registration number", placeholder: "CAC / licence number" },
    { key: "officeAddress", label: "Office address", placeholder: "Street, city", multiline: true },
    { key: "operatingLocations", label: "Operating locations", placeholder: "States served, comma-separated" },
  ],
  investor: [
    { key: "investorType", label: "Investor type", placeholder: "e.g. Angel, impact fund" },
    { key: "capacity", label: "Deployable capacity", placeholder: "e.g. ₦50m–₦200m per round" },
  ],
  government: [
    { key: "department", label: "Department", placeholder: "e.g. Crop Production" },
    { key: "jurisdiction", label: "Jurisdiction", placeholder: "e.g. Benue State" },
    { key: "office", label: "Office", placeholder: "Ministry / agency office", multiline: true },
  ],
  buyer: [
    { key: "contactPerson", label: "Contact person", placeholder: "Full name" },
    { key: "businessType", label: "Business type", placeholder: "e.g. Mill, exporter" },
    { key: "preferredCommodities", label: "Preferred commodities", placeholder: "Maize, soybean, rice" },
    { key: "purchasingCapacity", label: "Purchasing capacity", placeholder: "e.g. 500 t / month" },
  ],
  input_supplier: [
    { key: "registrationInfo", label: "Registration info", placeholder: "CAC / distributor licence" },
    { key: "operatingLocations", label: "Operating locations", placeholder: "States served, comma-separated" },
    { key: "categories", label: "Input categories", placeholder: "Fertiliser, seed, equipment" },
  ],
  transport: [
    { key: "coverageAreas", label: "Coverage areas", placeholder: "Lanes / states served" },
    { key: "serviceLocations", label: "Service locations", placeholder: "Depots or pickup hubs", multiline: true },
  ],
  storage: [
    { key: "conditions", label: "Storage conditions", placeholder: "e.g. Hermetic, climate-controlled" },
    { key: "supportedProducts", label: "Supported products", placeholder: "Maize, grains, tubers" },
  ],
};

export function ProfileExtras({ user }: { user: User }) {
  const schema = SCHEMAS[user.role] ?? [];
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Load persisted details whenever the profile row refreshes.
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const f of schema) next[f.key] = (user.details?.[f.key] as string) ?? "";
    setValues(next);
    // Re-run when the stored details object identity changes (after refresh()).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.details, user.role]);

  if (!schema.length) return null;

  const dirty = schema.some((f) => (user.details?.[f.key] as string) ?? "" !== values[f.key]);

  async function onSave() {
    setSaving(true);
    const merged = { ...(user.details ?? {}) };
    for (const f of schema) merged[f.key] = values[f.key] ?? "";
    const ok = await saveProfileDetails(merged);
    setSaving(false);
    if (ok) toast.success("Profile details saved");
  }

  return (
    <section className={`${panel} p-5`}>
      <SectionKicker index="+" label="Extended profile" />
      <div className="flex items-start gap-2">
        <IdentificationCard size={20} weight="bold" className="mt-0.5 text-leaf-dark" />
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">{ROLE_LABEL[user.role]} details</h3>
          <p className="text-[13px] text-muted-ink">
            Optional role-specific fields that help counterparties and administrators understand your operation.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {schema.map((f) => (
          <div key={f.key} className={f.multiline ? "sm:col-span-2" : undefined}>
            <Field label={f.label} htmlFor={`pe-${f.key}`} hint={f.hint}>
              {f.multiline ? (
                <textarea
                  id={`pe-${f.key}`}
                  className={`${inputCls} min-h-[76px] resize-y`}
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
              ) : (
                <input
                  id={`pe-${f.key}`}
                  className={inputCls}
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
              )}
            </Field>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-end gap-3">
        {!dirty ? <span className="text-[13px] text-muted-ink">No unsaved changes</span> : null}
        <button type="button" className={btnPrimary} onClick={() => void onSave()} disabled={saving || !dirty}>
          <FloppyDisk size={16} weight="bold" /> {saving ? "Saving…" : "Save details"}
        </button>
      </div>
    </section>
  );
}
