// Phase 3 (items 12–14) — farm financial records, agricultural notifications
// and the plain-text season summary lenders can be given with consent.
// Follows the farmServices.ts convention: untyped `supabase` handle, snake_case
// writes, toast.error on failure, refresh() after every mutation.
import { toast } from "sonner";
import { supabase as rawSupabase } from "../integrations/supabase/client";
import { getDB, nowISO, refresh } from "./store";

// The generated Database type has not been regenerated since the phase-3
// financial tables shipped, so the typed client narrows `.from()` to `never`.
// farmServices.ts uses the same escape hatch; the runtime client is unchanged.
const supabase: any = rawSupabase;
import type {
  FarmExpenseCategory,
  FarmIncomeCategory,
  HarvestGrade,
} from "../types";

function fail(label: string, error: { message: string } | null): boolean {
  if (error) {
    toast.error(`${label}: ${error.message}`);
    return true;
  }
  return false;
}

const todayISO = (): string => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

export interface ExpenseInput {
  farmId: string;
  cropId?: string;
  crop?: string;
  category: FarmExpenseCategory;
  amount: number;
  date: string;
  description: string;
  photo?: string;
}

function expenseRow(userId: string, input: ExpenseInput) {
  return {
    farmer_id: userId,
    farm_id: input.farmId || null,
    crop: input.crop?.trim() || null,
    crop_id: input.cropId || null,
    category: input.category,
    amount: input.amount,
    date: input.date || todayISO(),
    description: input.description.trim() || null,
    photo: input.photo || null,
  };
}

export async function createExpense(userId: string, input: ExpenseInput): Promise<boolean> {
  const { error } = await supabase.from("farm_expenses").insert(expenseRow(userId, input));
  if (fail("Could not save expense", error)) return false;
  await refresh();
  toast.success("Expense recorded");
  return true;
}

export async function updateExpense(
  id: string,
  userId: string,
  input: ExpenseInput,
): Promise<boolean> {
  const { error } = await supabase.from("farm_expenses").update(expenseRow(userId, input)).eq("id", id);
  if (fail("Could not update expense", error)) return false;
  await refresh();
  toast.success("Expense updated");
  return true;
}

export async function deleteExpense(id: string): Promise<boolean> {
  const { error } = await supabase.from("farm_expenses").delete().eq("id", id);
  if (fail("Could not delete expense", error)) return false;
  await refresh();
  toast.success("Expense removed");
  return true;
}

/* ------------------------------------------------------------------ */
/* Income                                                              */
/* ------------------------------------------------------------------ */

export interface IncomeInput {
  farmId: string;
  cropId?: string;
  crop?: string;
  category: FarmIncomeCategory;
  amount: number;
  date: string;
  description: string;
  buyerNote: string;
}

function incomeRow(userId: string, input: IncomeInput) {
  return {
    farmer_id: userId,
    farm_id: input.farmId || null,
    crop: input.crop?.trim() || null,
    crop_id: input.cropId || null,
    category: input.category,
    amount: input.amount,
    date: input.date || todayISO(),
    description: input.description.trim() || null,
    buyer_note: input.buyerNote.trim() || null,
  };
}

export async function createIncome(userId: string, input: IncomeInput): Promise<boolean> {
  const { error } = await supabase.from("farm_income").insert(incomeRow(userId, input));
  if (fail("Could not save income", error)) return false;
  await refresh();
  toast.success("Income recorded");
  return true;
}

export async function updateIncome(
  id: string,
  userId: string,
  input: IncomeInput,
): Promise<boolean> {
  const { error } = await supabase.from("farm_income").update(incomeRow(userId, input)).eq("id", id);
  if (fail("Could not update income", error)) return false;
  await refresh();
  toast.success("Income updated");
  return true;
}

export async function deleteIncome(id: string): Promise<boolean> {
  const { error } = await supabase.from("farm_income").delete().eq("id", id);
  if (fail("Could not delete income", error)) return false;
  await refresh();
  toast.success("Income removed");
  return true;
}

/* ------------------------------------------------------------------ */
/* Harvest records                                                     */
/* ------------------------------------------------------------------ */

export interface HarvestInput {
  farmId: string;
  cropId?: string;
  crop: string;
  qtyKg: number;
  harvestDate: string;
  quality: HarvestGrade;
  storageLocation: string;
  notes: string;
}

function harvestRow(userId: string, input: HarvestInput) {
  return {
    farmer_id: userId,
    farm_id: input.farmId || null,
    crop_id: input.cropId || null,
    crop: input.crop.trim() || null,
    qty_kg: input.qtyKg,
    harvest_date: input.harvestDate || todayISO(),
    quality: input.quality,
    storage_location: input.storageLocation.trim() || null,
    notes: input.notes.trim() || null,
  };
}

export async function createHarvest(userId: string, input: HarvestInput): Promise<boolean> {
  const { error } = await supabase.from("harvest_records").insert(harvestRow(userId, input));
  if (fail("Could not save harvest record", error)) return false;
  await refresh();
  toast.success("Harvest recorded");
  return true;
}

export async function updateHarvest(
  id: string,
  userId: string,
  input: HarvestInput,
): Promise<boolean> {
  const { error } = await supabase.from("harvest_records").update(harvestRow(userId, input)).eq("id", id);
  if (fail("Could not update harvest record", error)) return false;
  await refresh();
  toast.success("Harvest updated");
  return true;
}

export async function deleteHarvest(id: string): Promise<boolean> {
  const { error } = await supabase.from("harvest_records").delete().eq("id", id);
  if (fail("Could not delete harvest record", error)) return false;
  await refresh();
  toast.success("Harvest record removed");
  return true;
}

/* ------------------------------------------------------------------ */
/* Notification preferences (profiles.details.notificationPrefs)       */
/* ------------------------------------------------------------------ */

export interface NotificationPrefs {
  tasks: boolean;
  harvest: boolean;
  weather: boolean;
  articles: boolean;
  pest: boolean;
  opportunities: boolean;
  lastArticleSeen?: string;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  tasks: true,
  harvest: true,
  weather: true,
  articles: true,
  pest: true,
  opportunities: true,
};

export function getNotificationPrefs(userId: string): NotificationPrefs {
  const user = getDB().users.find((record) => record.id === userId);
  const stored = (user?.details as Record<string, any> | undefined)?.notificationPrefs;
  return { ...DEFAULT_NOTIFICATION_PREFS, ...(stored ?? {}) };
}

export async function saveNotificationPrefs(
  userId: string,
  prefs: NotificationPrefs,
): Promise<boolean> {
  const user = getDB().users.find((record) => record.id === userId);
  const details = { ...((user?.details as Record<string, any> | undefined) ?? {}) };
  const prev = { ...((details.notificationPrefs as Record<string, any> | undefined) ?? {}) };
  const next: Record<string, any> = { ...prev, ...prefs };
  // Re-enabling article digests must not dump the whole backlog at once.
  if (prefs.articles && prev.articles === false) next.lastArticleSeen = nowISO();
  details.notificationPrefs = next;

  const { error } = await supabase.from("profiles").update({ details }).eq("id", userId);
  if (fail("Could not save notification preferences", error)) return false;
  await refresh();
  toast.success("Notification preferences saved");
  return true;
}

/* ------------------------------------------------------------------ */
/* Weather alerts — only ever logged from a real forecast reading       */
/* ------------------------------------------------------------------ */

export async function logWeatherAlert(
  userId: string,
  farmId: string,
  state: string,
  detail: string,
  alertDate = todayISO(),
): Promise<boolean> {
  const known = getDB().weatherAlerts.some(
    (alert) => alert.farmId === farmId && alert.alertDate === alertDate && alert.kind === "heavy_rain",
  );
  if (known) return false;

  const { error } = await supabase
    .from("weather_alerts")
    .upsert(
      {
        farmer_id: userId,
        farm_id: farmId,
        state,
        alert_date: alertDate,
        kind: "heavy_rain",
        detail,
      },
      { onConflict: "farm_id,alert_date,kind", ignoreDuplicates: true },
    );
  if (error) return false;

  if (getNotificationPrefs(userId).weather) {
    const title = `Heavy rain expected — ${state}`;
    const exists = getDB().notifications.some((n) => n.title === title);
    if (!exists) {
      await supabase.from("notifications").insert({
        user_id: userId,
        kind: "weather",
        title,
        body: detail.slice(0, 180),
        read: false,
      });
    }
  }
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Agricultural notifications — harvest, articles, weather             */
/* ------------------------------------------------------------------ */

export async function ensureFarmNotifications(userId: string): Promise<void> {
  const db = getDB();
  const prefs = getNotificationPrefs(userId);
  if (!prefs.harvest && !prefs.articles) return;

  const existing = new Set(db.notifications.map((n) => n.title));
  const pending: { user_id: string; kind: string; title: string; body: string; read: boolean }[] = [];

  if (prefs.harvest) {
    const horizon = Date.now() + 14 * 86400000;
    for (const crop of db.crops.filter((record) => record.farmerId === userId)) {
      if (!crop.expectedHarvest) continue;
      const due = new Date(crop.expectedHarvest).getTime();
      if (Number.isNaN(due) || due < Date.now() - 86400000 || due > horizon) continue;
      const title = `Harvest window: ${crop.name || crop.category}`;
      if (existing.has(title)) continue;
      existing.add(title);
      pending.push({
        user_id: userId,
        kind: "harvest",
        title,
        body: `Expected around ${new Date(crop.expectedHarvest).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
        })}. Record the quantity and grade in Farm finances once it is in.`,
        read: false,
      });
    }
  }

  let latestSeen = prefs.lastArticleSeen ?? "";
  if (prefs.articles) {
    const seenMs = latestSeen ? new Date(latestSeen).getTime() : 0;
    const fresh = db.articles.filter((article) => {
      if (!article.date) return false;
      const ms = new Date(article.date).getTime();
      return !Number.isNaN(ms) && ms > seenMs;
    });
    if (fresh.length) {
      const title = `${fresh.length} new advisory article${fresh.length === 1 ? "" : "s"} in the Knowledge Centre`;
      if (!existing.has(title)) {
        existing.add(title);
        pending.push({
          user_id: userId,
          kind: "article",
          title,
          body: fresh
            .slice(0, 3)
            .map((article) => article.title)
            .join(" · "),
          read: false,
        });
      }
      latestSeen = nowISO();
    }
  }

  if (pending.length) {
    const { error } = await supabase.from("notifications").insert(pending);
    if (error) {
      toast.error(`Could not create reminders: ${error.message}`);
      return;
    }
  }

  if (prefs.articles && latestSeen && latestSeen !== prefs.lastArticleSeen) {
    const user = db.users.find((record) => record.id === userId);
    const details = { ...((user?.details as Record<string, any> | undefined) ?? {}) };
    const prev = { ...((details.notificationPrefs as Record<string, any> | undefined) ?? {}) };
    details.notificationPrefs = { ...prev, lastArticleSeen: latestSeen };
    await supabase.from("profiles").update({ details }).eq("id", userId);
  }

  if (pending.length) await refresh();
}

/* ------------------------------------------------------------------ */
/* Season summary — plain text a lender can read, farmer-authorised     */
/* ------------------------------------------------------------------ */

const naira = (value: number): string => `NGN ${Math.round(value).toLocaleString("en-NG")}`;

export function buildFarmSummary(farmId: string): string {
  const db = getDB();
  const farm = db.farms.find((record) => record.id === farmId);
  if (!farm) return "";

  const expenses = db.farmExpenses.filter((record) => record.farmId === farmId);
  const income = db.farmIncome.filter((record) => record.farmId === farmId);
  const harvests = db.harvestRecords.filter((record) => record.farmId === farmId);

  const totalExpenses = expenses.reduce((sum, record) => sum + record.amount, 0);
  const totalIncome = income.reduce((sum, record) => sum + record.amount, 0);

  const costByCrop = new Map<string, number>();
  for (const expense of expenses) {
    const key = expense.crop?.trim() || "Unassigned";
    costByCrop.set(key, (costByCrop.get(key) ?? 0) + expense.amount);
  }
  const kgByCrop = new Map<string, number>();
  for (const harvest of harvests) {
    const key = harvest.crop?.trim() || "Unassigned";
    kgByCrop.set(key, (kgByCrop.get(key) ?? 0) + harvest.qtyKg);
  }

  const lines: string[] = [
    `FARM RECORDS SUMMARY — ${farm.name} (${farm.state})`,
    `Prepared by the farmer on ${todayISO()} from self-reported records.`,
    "",
    `Total recorded expenses: ${naira(totalExpenses)}`,
    `Total recorded income: ${naira(totalIncome)}`,
    `Estimated profit / loss: ${naira(totalIncome - totalExpenses)}`,
    "",
    "Production cost by crop:",
  ];

  if (!costByCrop.size) {
    lines.push("  No expenses recorded for this season.");
  } else {
    for (const [crop, spend] of costByCrop) {
      const kg = kgByCrop.get(crop) ?? 0;
      const perKg = kg > 0 ? `${naira(spend / kg)} per kg` : "no harvest quantity logged";
      lines.push(`  ${crop}: ${naira(spend)} recorded cost — ${perKg}`);
    }
  }

  lines.push("", "Harvest records:");
  if (!harvests.length) {
    lines.push("  No harvests recorded for this season.");
  } else {
    for (const harvest of harvests) {
      lines.push(
        `  ${harvest.harvestDate || "date not set"} — ${harvest.crop || "crop"} · ${harvest.qtyKg} kg · grade ${harvest.quality}`,
      );
    }
  }

  lines.push(
    "",
    "Disclaimer: these are self-reported farm records, not audited financial statements. They support consent-based assessment only and are never an automatic credit score.",
  );

  return lines.join("\n");
}