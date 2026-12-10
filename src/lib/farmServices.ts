// Phase 3 service layer — crops, pest reports, advisory requests, saved
// articles, activity completion, due-task notifications and the AI assistant.
// Follows the existing store.ts convention: untyped `supabase` handle, snake_case
// writes, toast.error on failure, refresh() after every mutation.
import { toast } from "sonner";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from "../integrations/supabase/client";
import { getDB, nowISO, refresh, uid } from "./store";
import type {
  Activity,
  ActivityType,
  AdvisoryRequest,
  AIMessage,
  CropRecord,
  HubArticle,
  PestReport,
  ReviewStatus,
} from "../types";

import { getNotificationPrefs } from "./farmFinance";

const db = supabase as any;

function fail(context: string, error: { message?: string } | null): boolean {
  if (error) {
    toast.error(`${context}: ${error.message || "something went wrong"}`);
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Crops                                                               */
/* ------------------------------------------------------------------ */

export interface CropInput {
  farmId: string;
  name: string;
  category: string;
  area: number;
  plantedDate: string;
  expectedHarvest: string;
  seedVariety: string;
  plantingMethod: string;
  season: string;
  expectedYield: number;
  actualYield: number;
  status: CropRecord["status"];
  notes: string;
}

export async function createCrop(userId: string, input: CropInput): Promise<boolean> {
  const { error } = await db.from("crops").insert({
    farmer_id: userId,
    farm_id: input.farmId,
    name: input.name,
    category: input.category,
    area: input.area || 0,
    planted_date: input.plantedDate || null,
    expected_harvest: input.expectedHarvest || null,
    seed_variety: input.seedVariety || null,
    planting_method: input.plantingMethod || null,
    season: input.season || null,
    expected_yield: input.expectedYield || null,
    actual_yield: input.actualYield || null,
    status: input.status,
    notes: input.notes || null,
  });
  if (fail("Could not add crop", error)) return false;
  await refresh();
  toast.success("Crop record saved");
  return true;
}

export async function updateCrop(id: string, patch: Partial<CropInput>): Promise<boolean> {
  const row: any = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.category !== undefined) row.category = patch.category;
  if (patch.area !== undefined) row.area = patch.area;
  if (patch.plantedDate !== undefined) row.planted_date = patch.plantedDate || null;
  if (patch.expectedHarvest !== undefined) row.expected_harvest = patch.expectedHarvest || null;
  if (patch.seedVariety !== undefined) row.seed_variety = patch.seedVariety || null;
  if (patch.plantingMethod !== undefined) row.planting_method = patch.plantingMethod || null;
  if (patch.season !== undefined) row.season = patch.season || null;
  if (patch.expectedYield !== undefined) row.expected_yield = patch.expectedYield || null;
  if (patch.actualYield !== undefined) row.actual_yield = patch.actualYield || null;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.notes !== undefined) row.notes = patch.notes || null;
  const { error } = await db.from("crops").update(row).eq("id", id);
  if (fail("Could not update crop", error)) return false;
  await refresh();
  return true;
}

export async function deleteCrop(id: string): Promise<boolean> {
  const { error } = await db.from("crops").delete().eq("id", id);
  if (fail("Could not remove crop", error)) return false;
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Activities — create with Phase 3 fields + mark completed            */
/* ------------------------------------------------------------------ */

export interface ActivityInput {
  farmId: string;
  type: ActivityType;
  crop: string;
  date: string;
  note: string;
  title?: string;
  status?: "planned" | "completed";
  expense?: number;
  photos?: string[];
  cropId?: string;
}

export async function createActivity(userId: string, input: ActivityInput): Promise<boolean> {
  const { error } = await db.from("activities").insert({
    farmer_id: userId,
    farm_id: input.farmId,
    type: input.type,
    crop: input.crop,
    date: input.date || null,
    note: input.note || null,
    title: input.title || null,
    status: input.status ?? "planned",
    expense: input.expense ?? null,
    photos: input.photos ?? [],
    crop_id: input.cropId || null,
  });
  if (fail("Could not log activity", error)) return false;
  await refresh();
  toast.success("Activity saved");
  return true;
}

export async function completeActivity(id: string): Promise<boolean> {
  const { error } = await db.from("activities").update({ status: "completed" }).eq("id", id);
  if (fail("Could not mark activity complete", error)) return false;
  await refresh();
  toast.success("Task marked completed");
  return true;
}

/* ------------------------------------------------------------------ */
/* Due-task notifications — dedup by title so we never spam            */
/* ------------------------------------------------------------------ */

export async function ensureTaskNotifications(userId: string, planned: Activity[]): Promise<void> {
  if (!getNotificationPrefs(userId).tasks) return;
  const soon = new Date();
  soon.setDate(soon.getDate() + 7);
  const existing = new Set(getDB().notifications.map((n) => n.title));
  const due = planned.filter((a) => {
    if (!a.date) return false;
    const d = new Date(a.date);
    return d.getTime() >= Date.now() - 86400000 && d.getTime() <= soon.getTime();
  });
  for (const a of due) {
    const label = a.title || `${a.type} — ${a.crop}`;
    const title = `Upcoming task: ${label}`;
    if (existing.has(title)) continue;
    const { error } = await db.from("notifications").insert({
      user_id: userId,
      kind: "task",
      title,
      body: `Scheduled for ${new Date(a.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}.`,
      read: false,
    });
    if (!error) existing.add(title);
  }
}

/* ------------------------------------------------------------------ */
/* Pest & disease reports                                              */
/* ------------------------------------------------------------------ */

export interface PestReportInput {
  farmerId: string;
  farmId: string;
  crop: string;
  kind: "pest" | "disease";
  title: string;
  symptoms: string;
  photos: string[];
  observedDate: string;
}

export async function createPestReport(input: PestReportInput): Promise<boolean> {
  const { error } = await db.from("pest_reports").insert({
    farmer_id: input.farmerId,
    farm_id: input.farmId || null,
    crop: input.crop,
    kind: input.kind,
    title: input.title,
    symptoms: input.symptoms,
    photos: input.photos,
    observed_date: input.observedDate || null,
    status: "submitted",
  });
  if (fail("Could not submit report", error)) return false;
  await refresh();
  toast.success("Report submitted — our agronomy desk will review it");
  return true;
}

export async function reviewPestReport(
  report: PestReport,
  status: ReviewStatus,
  response: string,
  responderId: string,
): Promise<boolean> {
  const { error } = await db
    .from("pest_reports")
    .update({ status, response: response || report.response, responded_by: responderId })
    .eq("id", report.id);
  if (fail("Could not update report", error)) return false;
  // Notify the farmer whenever an expert posts a response.
  if (response && response.trim()) {
    await db.from("notifications").insert({
      user_id: report.farmerId,
      kind: "pest",
      title: `Expert response on "${report.title}"`,
      body: response.slice(0, 160),
      read: false,
    });
  }
  await refresh();
  toast.success("Review saved");
  return true;
}

/* ------------------------------------------------------------------ */
/* Advisory & extension requests                                       */
/* ------------------------------------------------------------------ */

export interface AdvisoryInput {
  farmerId: string;
  advisorId: string;
  subject: string;
  problem: string;
  photos: string[];
  preferredDate: string;
}

export async function createAdvisoryRequest(input: AdvisoryInput): Promise<boolean> {
  const { error } = await db.from("advisory_requests").insert({
    farmer_id: input.farmerId,
    advisor_id: input.advisorId || null,
    subject: input.subject,
    problem: input.problem,
    photos: input.photos,
    preferred_date: input.preferredDate || null,
    status: "submitted",
  });
  if (fail("Could not submit advisory request", error)) return false;
  await refresh();
  toast.success("Advisory request sent");
  return true;
}

export async function respondAdvisory(
  req: AdvisoryRequest,
  status: ReviewStatus,
  response: string,
): Promise<boolean> {
  const { error } = await db
    .from("advisory_requests")
    .update({ status, response: response || req.response, responded_at: nowISO() })
    .eq("id", req.id);
  if (fail("Could not save response", error)) return false;
  if (response && response.trim()) {
    await db.from("notifications").insert({
      user_id: req.farmerId,
      kind: "advisory",
      title: `Advisory response: ${req.subject}`,
      body: response.slice(0, 160),
      read: false,
    });
  }
  await refresh();
  toast.success("Response saved");
  return true;
}

/* ------------------------------------------------------------------ */
/* Saved articles                                                      */
/* ------------------------------------------------------------------ */

export async function toggleSavedArticle(userId: string, articleId: string): Promise<boolean> {
  const existing = getDB().savedArticles.find((s) => s.userId === userId && s.articleId === articleId);
  if (existing) {
    const { error } = await db.from("saved_articles").delete().eq("id", existing.id);
    if (fail("Could not unsave article", error)) return false;
  } else {
    const { error } = await db.from("saved_articles").insert({ user_id: userId, article_id: articleId });
    if (fail("Could not save article", error)) return false;
  }
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Agromoni AI assistant                                               */
/* ------------------------------------------------------------------ */

export async function createConversation(userId: string, title: string): Promise<string> {
  const id = uid("conv");
  const { error } = await db
    .from("ai_conversations")
    .insert({ id, user_id: userId, title: title || "New conversation" });
  if (fail("Could not start conversation", error)) return "";
  await refresh();
  return id;
}

export async function renameConversation(id: string, title: string): Promise<void> {
  await db.from("ai_conversations").update({ title }).eq("id", id);
  await refresh();
}

export async function deleteConversation(id: string): Promise<void> {
  const { error } = await db.from("ai_conversations").delete().eq("id", id);
  if (!fail("Could not delete conversation", error)) await refresh();
}

export async function saveAIMessage(
  conversationId: string,
  role: AIMessage["role"],
  content: string,
  source: AIMessage["source"],
): Promise<void> {
  const { error } = await db.from("ai_messages").insert({
    id: uid("msg"),
    conversation_id: conversationId,
    role,
    content,
    source,
  });
  if (error) toast.error(`Could not save message: ${error.message || "network error"}`);
  await refresh();
}

export interface AgroAIResult {
  configured: boolean;
  reply?: string;
  error?: string;
}

export async function askAgroAI(messages: { role: string; content: string }[]): Promise<AgroAIResult> {
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/agro-ai`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ messages }),
    });
    const data = (await res.json().catch(() => ({}))) as AgroAIResult;
    if (typeof data.configured !== "boolean") {
      return { configured: false, error: "Assistant is not reachable right now." };
    }
    return data;
  } catch (err) {
    return {
      configured: false,
      error: err instanceof Error ? err.message : "Network error reaching the assistant.",
    };
  }
}

// Honest offline fallback: keyword-score the existing Knowledge Centre articles.
export function knowledgeLookup(articles: HubArticle[], query: string): HubArticle[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .filter((t) => t.length > 2);
  if (!tokens.length) return [];
  return articles
    .map((a) => {
      const hay = `${a.title} ${a.excerpt} ${a.body} ${a.category} ${(a.relatedCrops ?? []).join(" ")}`.toLowerCase();
      let score = 0;
      for (const t of tokens) if (hay.includes(t)) score += 1;
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map((x) => x.a);
}