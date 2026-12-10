import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from "../integrations/supabase/client";
import type {
  Activity,
  ActivityType,
  AdvisoryRequest,
  AIConversation,
  AIMessage,
  CropRecord,
  FarmExpense,
  FarmIncome,
  HarvestRecord,
  PestReport,
  SavedArticle,
  WeatherAlert,
  AppDB,
  AppNotification,
  AuditKind,
  ChatMessage,
  Crop,
  Farm,
  HubArticle,
  InputCategory,
  InputOrder,
  InputProduct,
  Listing,
  LoanApp,
  LoanDocument,
  LoanProduct,
  Order,
  OrderMessage,
  PaymentStatus,
  Repayment,
  Role,
  StorageBooking,
  StorageFacility,
  StorageType,
  TransportBooking,
  TransportService,
  TxHistoryEntry,
  User,
  Vehicle,
  VehicleType,
} from "../types";
import { DEFERRED_ROLES, ROLE_LABEL } from "../types";

// The generated Database stub has no table definitions, so we use an untyped
// client handle here and keep snake_case -> camelCase mapping explicit.
const db = supabase as any;

// All Postgres primary keys in this project are `uuid`, so every client-side
// ID must be a real UUID. The optional prefix is kept for call-site
// compatibility and is intentionally ignored.
export function uid(_prefix?: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback for non-secure contexts (plain http previews).
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function nowISO(): string {
  return new Date().toISOString();
}

function fail(context: string, error: { message?: string } | null): boolean {
  if (error) {
    toast.error(`${context}: ${error.message || "something went wrong"}`);
    return true;
  }
  return false;
}

import type {
  FarmerConsent,
  InvestmentOffer,
  InvestmentProposal,
  InvestorPrefs,
  Milestone,
  OfferAgreement,
  Programme,
  ProgrammeApp,
  ProgrammeEligibility,
  ProgrammeSnapshot,
  RiskAppetite,
  Sector,
} from "../types";

/* ------------------------------------------------------------------ */
/* Row mapping (snake_case -> camelCase AppDB)                         */
/* ------------------------------------------------------------------ */

function mapProfile(r: any): User {
  return {
    id: r.id,
    role: (r.role as Role) ?? "farmer",
    name: r.name ?? r.email?.split("@")[0] ?? "Account",
    email: r.email ?? "",
    password: "",
    phone: r.phone ?? undefined,
    state: r.state ?? undefined,
    lga: r.lga ?? undefined,
    farmSize: r.farm_size != null ? Number(r.farm_size) : undefined,
    crops: (r.crops as Crop[] | null) ?? undefined,
    experience: r.experience != null ? Number(r.experience) : undefined,
    organization: r.organization ?? undefined,
    bio: r.bio ?? undefined,
    avatar: r.avatar_url ?? undefined,
    verification: r.verification ?? "unverified",
    suspended: Boolean(r.suspended),
    waitlisted: Boolean(r.waitlisted),
    details: (r.details as Record<string, any> | null) ?? undefined,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapFarm(r: any): Farm {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    name: r.name,
    state: r.state ?? "",
    lga: r.lga ?? "",
    sizeHectares: r.size_hectares != null ? Number(r.size_hectares) : 0,
    crops: (r.crops as Crop[] | null) ?? [],
    photos: (r.photos as string[] | null) ?? [],
    notes: r.notes ?? "",
    community: r.community ?? undefined,
    address: r.address ?? undefined,
    description: r.description ?? undefined,
    sizeUnit: r.size_unit ?? "hectares",
    ownershipType: r.ownership_type ?? undefined,
    soilType: r.soil_type ?? undefined,
    soilInfo: r.soil_info ?? undefined,
    waterSource: r.water_source ?? undefined,
    irrigation: r.irrigation ?? undefined,
    farmingSystem: r.farming_system ?? undefined,
    archived: Boolean(r.archived),
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapActivity(r: any): Activity {
  return {
    id: r.id,
    farmId: r.farm_id,
    farmerId: r.farmer_id,
    type: r.type as ActivityType,
    crop: (r.crop as Crop) ?? "Maize",
    date: r.date ?? "",
    note: r.note ?? "",
    title: r.title ?? undefined,
    status: (r.status as Activity["status"]) ?? "planned",
    expense: r.expense != null ? Number(r.expense) : undefined,
    photos: (r.photos as string[] | null) ?? [],
    cropId: r.crop_id ?? undefined,
  };
}

function mapListing(r: any): Listing {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    crop: r.crop as Crop,
    photo: r.photo ?? "",
    qtyKg: Number(r.qty_kg ?? 0),
    grade: (r.grade as "A" | "B" | "C") ?? "A",
    pricePerKg: Number(r.price_per_kg ?? 0),
    state: r.state ?? "",
    lga: r.lga ?? "",
    status: r.status ?? "available",
    description: r.description ?? "",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapOrder(r: any): Order {
  return {
    id: r.id,
    listingId: r.listing_id ?? "",
    farmerId: r.farmer_id,
    buyerId: r.buyer_id,
    crop: (r.crop as Crop) ?? "Maize",
    photo: r.photo ?? "",
    qtyKg: Number(r.qty_kg ?? 0),
    offeredPrice: Number(r.offered_price ?? 0),
    agreedPrice: r.agreed_price != null ? Number(r.agreed_price) : undefined,
    status: r.status ?? "enquiry",
    createdAt: r.created_at ?? nowISO(),
    messages: (r.messages as OrderMessage[] | null) ?? [],
    review: (r.review as Order["review"]) ?? undefined,
    ref: r.ref ?? undefined,
    paymentStatus: (r.payment_status as PaymentStatus) ?? "unpaid",
    history: (r.history as TxHistoryEntry[] | null) ?? [],
  };
}

function mapLoanProduct(r: any): LoanProduct {
  return {
    id: r.id,
    lenderId: r.lender_id,
    name: r.name,
    description: r.description ?? "",
    minAmount: Number(r.min_amount ?? 0),
    maxAmount: Number(r.max_amount ?? 0),
    rateAnnual: Number(r.rate_annual ?? 0),
    termMonths: Number(r.term_months ?? 1),
    eligibility: r.eligibility ?? "",
  };
}

function mapLoanApp(r: any): LoanApp {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    productId: r.product_id ?? "",
    lenderId: r.lender_id,
    amount: Number(r.amount ?? 0),
    purpose: r.purpose ?? "",
    docs: (r.docs as LoanDocument[] | null) ?? [],
    status: r.status ?? "pending",
    submittedAt: r.created_at ?? nowISO(),
    disbursedAmount: r.disbursed_amount != null ? Number(r.disbursed_amount) : undefined,
    repayments: (r.repayments as Repayment[] | null) ?? [],
    reviewerNote: r.reviewer_note ?? undefined,
  };
}

function mapArticle(r: any): HubArticle {
  return {
    id: r.id,
    category: r.category,
    title: r.title,
    excerpt: r.excerpt ?? "",
    body: r.body ?? "",
    source: r.source ?? "",
    date: r.date ?? "",
    readMins: Number(r.read_mins ?? 1),
    author: r.author ?? undefined,
    imageUrl: r.image_url ?? undefined,
    relatedCrops: (r.related_crops as string[] | null) ?? [],
    refs: r.refs ?? undefined,
  };
}

/* --- Phase 3 financial records & alerts (items 12–13) --------------- */

function mapFarmExpense(r: any): FarmExpense {
  return {
    id: r.id,
    farmerId: r.farmer_id ?? "",
    farmId: r.farm_id ?? "",
    crop: r.crop ?? "",
    cropId: r.crop_id ?? undefined,
    category: r.category ?? "other",
    amount: Number(r.amount ?? 0),
    date: r.date ?? "",
    description: r.description ?? "",
    photo: r.photo ?? undefined,
    createdAt: r.created_at ?? "",
  };
}

function mapFarmIncome(r: any): FarmIncome {
  return {
    id: r.id,
    farmerId: r.farmer_id ?? "",
    farmId: r.farm_id ?? "",
    crop: r.crop ?? "",
    cropId: r.crop_id ?? undefined,
    category: r.category ?? "produce_sales",
    amount: Number(r.amount ?? 0),
    date: r.date ?? "",
    description: r.description ?? "",
    buyerNote: r.buyer_note ?? "",
    createdAt: r.created_at ?? "",
  };
}

function mapHarvestRecord(r: any): HarvestRecord {
  return {
    id: r.id,
    farmerId: r.farmer_id ?? "",
    farmId: r.farm_id ?? "",
    cropId: r.crop_id ?? undefined,
    crop: r.crop ?? "",
    qtyKg: Number(r.qty_kg ?? 0),
    harvestDate: r.harvest_date ?? "",
    quality: r.quality ?? "A",
    storageLocation: r.storage_location ?? "",
    notes: r.notes ?? "",
    createdAt: r.created_at ?? "",
  };
}

function mapWeatherAlert(r: any): WeatherAlert {
  return {
    id: r.id,
    farmerId: r.farmer_id ?? "",
    farmId: r.farm_id ?? "",
    state: r.state ?? "",
    alertDate: r.alert_date ?? "",
    kind: r.kind ?? "heavy_rain",
    detail: r.detail ?? "",
    createdAt: r.created_at ?? "",
  };
}

/* --- Phase 3 domain mappers ---------------------------------------- */

function mapCropRecord(r: any): CropRecord {
  return {
    id: r.id,
    farmId: r.farm_id,
    farmerId: r.farmer_id,
    name: r.name ?? "",
    category: r.category ?? "other",
    area: Number(r.area ?? 0),
    plantedDate: r.planted_date ?? "",
    expectedHarvest: r.expected_harvest ?? "",
    seedVariety: r.seed_variety ?? "",
    plantingMethod: r.planting_method ?? "",
    season: r.season ?? "",
    expectedYield: r.expected_yield != null ? Number(r.expected_yield) : 0,
    actualYield: r.actual_yield != null ? Number(r.actual_yield) : 0,
    status: (r.status as CropRecord["status"]) ?? "planted",
    notes: r.notes ?? "",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapPestReport(r: any): PestReport {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    farmId: r.farm_id ?? "",
    crop: r.crop ?? "",
    kind: (r.kind as PestReport["kind"]) ?? "pest",
    title: r.title ?? "",
    symptoms: r.symptoms ?? "",
    photos: (r.photos as string[] | null) ?? [],
    observedDate: r.observed_date ?? "",
    status: (r.status as PestReport["status"]) ?? "submitted",
    response: r.response ?? "",
    respondedBy: r.responded_by ?? undefined,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapAdvisory(r: any): AdvisoryRequest {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    advisorId: r.advisor_id ?? "",
    subject: r.subject ?? "",
    problem: r.problem ?? "",
    photos: (r.photos as string[] | null) ?? [],
    preferredDate: r.preferred_date ?? "",
    status: (r.status as AdvisoryRequest["status"]) ?? "submitted",
    response: r.response ?? "",
    respondedAt: r.responded_at ?? undefined,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapSavedArticle(r: any): SavedArticle {
  return {
    id: r.id,
    userId: r.user_id,
    articleId: r.article_id,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapAIConversation(r: any): AIConversation {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title ?? "New conversation",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapAIMessage(r: any): AIMessage {
  return {
    id: r.id,
    conversationId: r.conversation_id,
    role: (r.role as AIMessage["role"]) ?? "user",
    content: r.content ?? "",
    source: (r.source as AIMessage["source"]) ?? "offline",
    createdAt: r.created_at ?? nowISO(),
  };
}

/* --- Phase 2 domain mappers ---------------------------------------- */

function mapInputProduct(r: any): InputProduct {
  return {
    id: r.id,
    supplierId: r.supplier_id,
    category: (r.category as InputCategory) ?? "other",
    name: r.name,
    description: r.description ?? "",
    photo: r.photo ?? "",
    price: Number(r.price ?? 0),
    unit: r.unit ?? "unit",
    stock: Number(r.stock ?? 0),
    deliveryStates: (r.delivery_states as string[] | null) ?? [],
    brand: r.brand ?? "",
    regNumber: r.reg_number ?? "",
    active: r.active !== false,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapInputOrder(r: any): InputOrder {
  return {
    id: r.id,
    ref: r.ref ?? "",
    productId: r.product_id ?? "",
    supplierId: r.supplier_id,
    customerId: r.customer_id,
    productName: r.product_name ?? "",
    qty: Number(r.qty ?? 0),
    unitPrice: Number(r.unit_price ?? 0),
    total: Number(r.total ?? 0),
    deliveryLocation: r.delivery_location ?? "",
    status: r.status ?? "placed",
    paymentStatus: (r.payment_status as PaymentStatus) ?? "unpaid",
    history: (r.history as TxHistoryEntry[] | null) ?? [],
    messages: (r.messages as OrderMessage[] | null) ?? [],
    review: (r.review as InputOrder["review"]) ?? undefined,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapVehicle(r: any): Vehicle {
  return {
    id: r.id,
    transporterId: r.transporter_id,
    type: (r.type as VehicleType) ?? "Truck",
    plate: r.plate ?? "",
    capacityKg: Number(r.capacity_kg ?? 0),
    photo: r.photo ?? "",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapTransportService(r: any): TransportService {
  return {
    id: r.id,
    transporterId: r.transporter_id,
    coverageStates: (r.coverage_states as string[] | null) ?? [],
    ratePerKm: Number(r.rate_per_km ?? 0),
    minCharge: Number(r.min_charge ?? 0),
    available: r.available !== false,
    notes: r.notes ?? "",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapTransportBooking(r: any): TransportBooking {
  return {
    id: r.id,
    ref: r.ref ?? "",
    transporterId: r.transporter_id,
    customerId: r.customer_id,
    cargo: r.cargo ?? "",
    weightKg: Number(r.weight_kg ?? 0),
    pickup: r.pickup ?? "",
    dropoff: r.dropoff ?? "",
    pickupDate: r.pickup_date ?? "",
    quotedPrice: r.quoted_price != null ? Number(r.quoted_price) : undefined,
    status: r.status ?? "requested",
    paymentStatus: (r.payment_status as PaymentStatus) ?? "unpaid",
    history: (r.history as TxHistoryEntry[] | null) ?? [],
    messages: (r.messages as OrderMessage[] | null) ?? [],
    review: (r.review as TransportBooking["review"]) ?? undefined,
    orderId: r.order_id ?? undefined,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapStorageFacility(r: any): StorageFacility {
  return {
    id: r.id,
    providerId: r.provider_id,
    name: r.name,
    state: r.state ?? "",
    lga: r.lga ?? "",
    type: (r.type as StorageType) ?? "warehouse",
    capacityTonnes: Number(r.capacity_tonnes ?? 0),
    occupiedTonnes: Number(r.occupied_tonnes ?? 0),
    conditions: r.conditions ?? "",
    supportedCrops: (r.supported_crops as string[] | null) ?? [],
    ratePerTonneMonth: Number(r.rate_per_tonne_month ?? 0),
    photo: r.photo ?? "",
    active: r.active !== false,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapStorageBooking(r: any): StorageBooking {
  return {
    id: r.id,
    ref: r.ref ?? "",
    facilityId: r.facility_id,
    providerId: r.provider_id,
    customerId: r.customer_id,
    crop: r.crop ?? "",
    tonnes: Number(r.tonnes ?? 0),
    startDate: r.start_date ?? "",
    months: Number(r.months ?? 1),
    total: Number(r.total ?? 0),
    status: r.status ?? "requested",
    paymentStatus: (r.payment_status as PaymentStatus) ?? "unpaid",
    history: (r.history as TxHistoryEntry[] | null) ?? [],
    messages: (r.messages as OrderMessage[] | null) ?? [],
    checkInAt: r.check_in_at ?? undefined,
    checkOutAt: r.check_out_at ?? undefined,
    review: (r.review as StorageBooking["review"]) ?? undefined,
    orderId: r.order_id ?? undefined,
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapNotification(r: any): AppNotification {
  return {
    id: r.id,
    userId: r.user_id,
    kind: r.kind ?? "info",
    title: r.title ?? "",
    body: r.body ?? "",
    read: Boolean(r.read),
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapChatMessage(r: any): ChatMessage {
  return {
    id: r.id,
    threadKey: r.thread_key ?? "",
    senderId: r.sender_id,
    recipientId: r.recipient_id,
    body: r.body ?? "",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapInvestorPrefs(r: any): InvestorPrefs {
  return {
    investorId: r.investor_id,
    sectors: (r.sectors as Sector[] | null) ?? [],
    states: (r.states as string[] | null) ?? [],
    budgetMin: r.budget_min != null ? Number(r.budget_min) : 0,
    budgetMax: r.budget_max != null ? Number(r.budget_max) : 0,
    risk: (r.risk as RiskAppetite) ?? "balanced",
    updatedAt: r.updated_at ?? nowISO(),
  };
}

function mapProposal(r: any): InvestmentProposal {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    title: r.title ?? "",
    sector: (r.sector as Sector) ?? "crop_production",
    description: r.description ?? "",
    state: r.state ?? "",
    lga: r.lga ?? "",
    budget: r.budget != null ? Number(r.budget) : 0,
    raised: r.raised != null ? Number(r.raised) : 0,
    expectedReturnPct: r.expected_return_pct != null ? Number(r.expected_return_pct) : 0,
    durationMonths: r.duration_months != null ? Number(r.duration_months) : 12,
    risks: r.risks ?? "",
    milestones: (r.milestones as Milestone[] | null) ?? [],
    photo: r.photo ?? "",
    status: (r.status as InvestmentProposal["status"]) ?? "open",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapOffer(r: any): InvestmentOffer {
  return {
    id: r.id,
    ref: r.ref ?? "",
    proposalId: r.proposal_id,
    investorId: r.investor_id,
    farmerId: r.farmer_id,
    amount: r.amount != null ? Number(r.amount) : 0,
    note: r.note ?? "",
    status: (r.status as InvestmentOffer["status"]) ?? "submitted",
    agreement: (r.agreement as OfferAgreement | null) ?? {},
    history: (r.history as TxHistoryEntry[] | null) ?? [],
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapProgramme(r: any): Programme {
  return {
    id: r.id,
    agencyId: r.agency_id,
    title: r.title ?? "",
    type: (r.type as Programme["type"]) ?? "support",
    description: r.description ?? "",
    eligibility: (r.eligibility as ProgrammeEligibility | null) ?? {},
    budget: r.budget != null ? Number(r.budget) : 0,
    targetBeneficiaries: r.target_beneficiaries != null ? Number(r.target_beneficiaries) : 0,
    status: (r.status as Programme["status"]) ?? "draft",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapProgrammeApp(r: any): ProgrammeApp {
  return {
    id: r.id,
    ref: r.ref ?? "",
    programmeId: r.programme_id,
    agencyId: r.agency_id,
    farmerId: r.farmer_id,
    consent: Boolean(r.consent),
    snapshot: (r.snapshot as ProgrammeSnapshot | null) ?? {},
    note: r.note ?? "",
    status: (r.status as ProgrammeApp["status"]) ?? "pending",
    reviewerNote: r.reviewer_note ?? "",
    createdAt: r.created_at ?? nowISO(),
  };
}

function mapFarmerConsent(r: any): FarmerConsent {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    agencyId: r.agency_id,
    scope: r.scope ?? "programme",
    createdAt: r.created_at ?? nowISO(),
  };
}

function emptyDB(): AppDB {
  return {
    users: [],
    farms: [],
    activities: [],
    listings: [],
    orders: [],
    loanProducts: [],
    loanApps: [],
    articles: [],
    inputProducts: [],
    inputOrders: [],
    vehicles: [],
    transportServices: [],
    transportBookings: [],
    storageFacilities: [],
    storageBookings: [],
    notifications: [],
    messages: [],
    investorPrefs: [],
    investmentProposals: [],
    investmentOffers: [],
    programmes: [],
    programmeApps: [],
    farmerConsents: [],
    crops: [],
    pestReports: [],
    advisoryRequests: [],
    savedArticles: [],
    aiConversations: [],
    aiMessages: [],
    farmExpenses: [],
    farmIncome: [],
    harvestRecords: [],
    weatherAlerts: [],
    audit: [],
  };
}

/* ------------------------------------------------------------------ */
/* Reactive store                                                      */
/* ------------------------------------------------------------------ */

export interface StoreState {
  db: AppDB;
  user: User | null;
  loading: boolean;
  emailConfirmed: boolean;
}

let snapshot: StoreState = { db: emptyDB(), user: null, loading: true, emailConfirmed: true };
const listeners = new Set<() => void>();

function commit(next: Partial<StoreState>): void {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot(): StoreState {
  return snapshot;
}

export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function getDB(): AppDB {
  return snapshot.db;
}

export async function refresh(): Promise<void> {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) {
    commit({ db: emptyDB(), user: null, loading: false, emailConfirmed: true });
    return;
  }
  const uidv = session.user.id;
  const [pRes, fRes, aRes, lRes, oRes, lpRes, laRes, arRes] = await Promise.all([
    db.from("profiles").select("*").eq("id", uidv).maybeSingle(),
    db.from("farms").select("*").eq("farmer_id", uidv),
    db.from("activities").select("*").eq("farmer_id", uidv),
    db.from("listings").select("*"),
    db.from("orders").select("*"),
    db.from("loan_products").select("*"),
    db.from("loan_apps").select("*"),
    db.from("articles").select("*").order("date", { ascending: false }),
  ]);

  let user: User | null = null;
  if (!pRes.error && pRes.data) user = mapProfile(pRes.data);

  // Admin sees the audit trail; other roles do not (RLS blocks reads anyway).
  let audit: AppDB["audit"] = [];
  if (user?.role === "admin") {
    const eRes = await db.from("audit_events").select("*").order("at", { ascending: false }).limit(200);
    if (!eRes.error) {
      audit = (eRes.data ?? []).map((r: any) => ({
        id: r.id,
        at: r.at,
        email: r.email ?? "",
        kind: r.kind as AuditKind,
        detail: r.detail ?? "",
      }));
    }
  }

  const nextDb: AppDB = {
    users: [],
    farms: fRes.error ? [] : (fRes.data ?? []).map(mapFarm),
    activities: aRes.error ? [] : (aRes.data ?? []).map(mapActivity),
    listings: lRes.error ? [] : (lRes.data ?? []).map(mapListing),
    orders: oRes.error ? [] : (oRes.data ?? []).map(mapOrder),
    loanProducts: lpRes.error ? [] : (lpRes.data ?? []).map(mapLoanProduct),
    loanApps: laRes.error ? [] : (laRes.data ?? []).map(mapLoanApp),
    articles: arRes.error ? [] : (arRes.data ?? []).map(mapArticle),
    inputProducts: [],
    inputOrders: [],
    vehicles: [],
    transportServices: [],
    transportBookings: [],
    storageFacilities: [],
    storageBookings: [],
    notifications: [],
    messages: [],
    investorPrefs: [],
    investmentProposals: [],
    investmentOffers: [],
    programmes: [],
    programmeApps: [],
    farmerConsents: [],
    crops: [],
    pestReports: [],
    advisoryRequests: [],
    savedArticles: [],
    aiConversations: [],
    aiMessages: [],
    farmExpenses: [],
    farmIncome: [],
    harvestRecords: [],
    weatherAlerts: [],
    audit,
  };

  const [
    ipRes,
    ioRes,
    vhRes,
    tsRes,
    tbRes,
    sfRes,
    sbRes,
    ntRes,
    msRes,
    prefsRes,
    propRes,
    offerRes,
    progRes,
    appRes,
    consentRes,
    cropRes,
    pestRes,
    advRes,
    savedRes,
    aiConvRes,
    aiMsgRes,
    expRes,
    incRes,
    harvRes,
    wxRes,
  ] = await Promise.all([
    db.from("input_products").select("*").order("created_at", { ascending: false }),
    db.from("input_orders").select("*").order("created_at", { ascending: false }),
    db.from("vehicles").select("*"),
    db.from("transport_services").select("*"),
    db.from("transport_bookings").select("*").order("created_at", { ascending: false }),
    db.from("storage_facilities").select("*").order("created_at", { ascending: false }),
    db.from("storage_bookings").select("*").order("created_at", { ascending: false }),
    db.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("messages").select("*").order("created_at", { ascending: true }).limit(400),
    db.from("investor_prefs").select("*"),
    db.from("investment_proposals").select("*").order("created_at", { ascending: false }),
    db.from("investment_offers").select("*").order("created_at", { ascending: false }),
    db.from("programmes").select("*").order("created_at", { ascending: false }),
    db.from("programme_apps").select("*").order("created_at", { ascending: false }),
    db.from("farmer_consents").select("*"),
    db.from("crops").select("*").eq("farmer_id", uidv).order("created_at", { ascending: false }),
    db.from("pest_reports").select("*").order("created_at", { ascending: false }),
    db.from("advisory_requests").select("*").order("created_at", { ascending: false }),
    db.from("saved_articles").select("*").eq("user_id", uidv),
    db.from("ai_conversations").select("*").eq("user_id", uidv).order("created_at", { ascending: false }),
    db.from("ai_messages").select("*").order("created_at", { ascending: true }).limit(500),
    db.from("farm_expenses").select("*").eq("farmer_id", uidv).order("date", { ascending: false }),
    db.from("farm_income").select("*").eq("farmer_id", uidv).order("date", { ascending: false }),
    db.from("harvest_records").select("*").eq("farmer_id", uidv).order("harvest_date", { ascending: false }),
    db.from("weather_alerts").select("*").eq("farmer_id", uidv).order("alert_date", { ascending: false }).limit(60),
  ]);

  nextDb.inputProducts = ipRes.error ? [] : (ipRes.data ?? []).map(mapInputProduct);
  nextDb.inputOrders = ioRes.error ? [] : (ioRes.data ?? []).map(mapInputOrder);
  nextDb.vehicles = vhRes.error ? [] : (vhRes.data ?? []).map(mapVehicle);
  nextDb.transportServices = tsRes.error ? [] : (tsRes.data ?? []).map(mapTransportService);
  nextDb.transportBookings = tbRes.error ? [] : (tbRes.data ?? []).map(mapTransportBooking);
  nextDb.storageFacilities = sfRes.error ? [] : (sfRes.data ?? []).map(mapStorageFacility);
  nextDb.storageBookings = sbRes.error ? [] : (sbRes.data ?? []).map(mapStorageBooking);
  nextDb.notifications = ntRes.error ? [] : (ntRes.data ?? []).map(mapNotification);
  nextDb.messages = msRes.error ? [] : (msRes.data ?? []).map(mapChatMessage);
  nextDb.investorPrefs = prefsRes.error ? [] : (prefsRes.data ?? []).map(mapInvestorPrefs);
  nextDb.investmentProposals = propRes.error ? [] : (propRes.data ?? []).map(mapProposal);
  nextDb.investmentOffers = offerRes.error ? [] : (offerRes.data ?? []).map(mapOffer);
  nextDb.programmes = progRes.error ? [] : (progRes.data ?? []).map(mapProgramme);
  nextDb.programmeApps = appRes.error ? [] : (appRes.data ?? []).map(mapProgrammeApp);
  nextDb.farmerConsents = consentRes.error ? [] : (consentRes.data ?? []).map(mapFarmerConsent);
  nextDb.crops = cropRes.error ? [] : (cropRes.data ?? []).map(mapCropRecord);
  nextDb.pestReports = pestRes.error ? [] : (pestRes.data ?? []).map(mapPestReport);
  nextDb.advisoryRequests = advRes.error ? [] : (advRes.data ?? []).map(mapAdvisory);
  nextDb.savedArticles = savedRes.error ? [] : (savedRes.data ?? []).map(mapSavedArticle);
  nextDb.aiConversations = aiConvRes.error ? [] : (aiConvRes.data ?? []).map(mapAIConversation);
  nextDb.aiMessages = aiMsgRes.error ? [] : (aiMsgRes.data ?? []).map(mapAIMessage);
  nextDb.farmExpenses = expRes.error ? [] : (expRes.data ?? []).map(mapFarmExpense);
  nextDb.farmIncome = incRes.error ? [] : (incRes.data ?? []).map(mapFarmIncome);
  nextDb.harvestRecords = harvRes.error ? [] : (harvRes.data ?? []).map(mapHarvestRecord);
  nextDb.weatherAlerts = wxRes.error ? [] : (wxRes.data ?? []).map(mapWeatherAlert);

  if (user) {
    const allRes = await db.from("profiles").select("*");
    nextDb.users = allRes.error ? [user] : (allRes.data ?? []).map(mapProfile);
    if (!nextDb.users.some((u) => u.id === user!.id)) nextDb.users.unshift(user);
  }

  commit({
    db: nextDb,
    user,
    loading: false,
    emailConfirmed: Boolean(session.user.email_confirmed_at),
  });
}

// Boot the auth listener exactly once.
let bootstrapped = false;
function bootstrap(): void {
  if (bootstrapped || typeof window === "undefined") return;
  bootstrapped = true;
  void refresh();
  db.auth.onAuthStateChange((event: string, session: any) => {
    if (event === "SIGNED_OUT") {
      commit({ db: emptyDB(), user: null, loading: false, emailConfirmed: true });
    } else if (event === "PASSWORD_RECOVERY") {
      commit({ loading: false });
    } else {
      void refresh();
    }
    void session;
  });
}
bootstrap();

/* ------------------------------------------------------------------ */
/* Auth actions                                                        */
/* ------------------------------------------------------------------ */

export interface AuthResult {
  ok: boolean;
  error?: string;
  needsConfirm?: boolean;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  try {
    const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, error: mapAuthError(error.message) };
    if (data.user) {
      void logEvent(data.user.email ?? email, "signin", "Signed in successfully");
    }
    try {
      await refresh();
    } catch {
      // A failed data fetch must never turn a valid login into an error.
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapAuthError(err instanceof Error ? err.message : "Network error") };
  }
}

export function signOut(): void {
  void db.auth.signOut();
}

export async function resendConfirmation(email: string): Promise<AuthResult> {
  const { error } = await db.auth.resend({ type: "confirmation", email: email.trim() });
  if (error) return { ok: false, error: mapAuthError(error.message) };
  return { ok: true };
}

export interface RegisterInput {
  role: Role;
  name: string;
  email: string;
  password: string;
  phone?: string;
  state?: string;
  lga?: string;
  farmSize?: number;
  crops?: Crop[];
  experience?: number;
  organization?: string;
}

export async function signUp(input: RegisterInput): Promise<AuthResult> {
  const deferred = DEFERRED_ROLES.includes(input.role);
  void deferred;
  const email = input.email.trim();
  const metadata = {
    role: input.role,
    name: input.name,
    phone: input.phone,
    state: input.state,
    lga: input.lga,
    farmSize: input.farmSize,
    crops: input.crops,
    experience: input.experience,
    organization: input.organization,
  };

  // Preferred path: the `signup` edge function creates an already-confirmed
  // account with the service role, so activation never waits on email.
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/signup`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password: input.password, metadata }),
    });

    if (res.ok) {
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (body?.ok) {
        void logEvent(email, "signup", `${ROLE_LABEL[input.role]} account created`);
        return await signIn(email, input.password);
      }
    } else if (res.status === 409) {
      return { ok: false, error: "An account already uses that email address." };
    } else if (res.status === 400 || res.status === 422) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: body?.error ?? "Unable to create the account." };
    }
  } catch {
    // Edge function unreachable — fall back to the direct auth call below.
  }

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password: input.password,
      options: { data: metadata },
    });
    if (error) return { ok: false, error: mapAuthError(error.message) };
    void logEvent(email, "signup", `${ROLE_LABEL[input.role]} account created`);
    if (!data.session) {
      return { ok: true, needsConfirm: true };
    }
    try {
      await refresh();
    } catch {
      // Signed in even if the dashboard data fetch hiccups.
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapAuthError(err instanceof Error ? err.message : "Network error") };
  }
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/`,
  });
  if (error) return { ok: false, error: mapAuthError(error.message) };
  await logEvent(email, "password_reset", "Password reset link requested");
  return { ok: true };
}

export async function updatePassword(next: string): Promise<AuthResult> {
  const { error } = await db.auth.updateUser({ password: next });
  if (error) return { ok: false, error: mapAuthError(error.message) };
  await logEvent(snapshot.user?.email ?? "", "password_changed", "Password changed");
  return { ok: true };
}

function mapAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("database error") || m.includes("saving new user"))
    return "We could not create your account just now. Please try again in a moment.";
  if (m.includes("invalid login")) return "Email or password is incorrect.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "An account already uses that email address.";
  if (m.includes("confirm") || m.includes("verified email"))
    return "Please confirm your email address before signing in.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a moment and try again.";
  if (m.includes("password should")) return "That password does not meet the security requirements.";
  return message;
}

export async function logEvent(email: string, kind: AuditKind, detail: string): Promise<void> {
  // Best-effort audit trail: it must never block or break an auth flow.
  try {
    await db
      .from("audit_events")
      .insert({
        email,
        kind,
        detail,
        user_id: snapshot.user?.id ?? null,
      })
      .then(
        () => undefined,
        () => undefined,
      );
  } catch {
    // Ignored on purpose — logging is not part of the critical path.
  }
}

/* ------------------------------------------------------------------ */
/* Data mutations                                                      */
/* ------------------------------------------------------------------ */

export async function saveProfile(patch: Partial<User>): Promise<boolean> {
  if (!snapshot.user) return false;
  const row = {
    name: patch.name,
    phone: patch.phone,
    state: patch.state,
    lga: patch.lga,
    farm_size: patch.farmSize,
    crops: patch.crops,
    experience: patch.experience,
    organization: patch.organization,
    bio: patch.bio,
    avatar_url: patch.avatar,
  };
  const { error } = await db.from("profiles").update(row).eq("id", snapshot.user.id);
  if (fail("Could not save profile", error)) return false;
  await refresh();
  return true;
}

// Phase 2: persists role-specific extended profile fields into profiles.details.
export async function saveProfileDetails(details: Record<string, any>): Promise<boolean> {
  if (!snapshot.user) return false;
  const { error } = await db.from("profiles").update({ details }).eq("id", snapshot.user.id);
  if (fail("Could not save profile details", error)) return false;
  await refresh();
  return true;
}

export async function setWaitlist(role: Role): Promise<boolean> {
  if (!snapshot.user) return false;
  const { error } = await db
    .from("profiles")
    .update({ waitlisted: true, role })
    .eq("id", snapshot.user.id);
  if (fail("Could not join the waitlist", error)) return false;
  await refresh();
  return true;
}

export async function createFarm(farm: Omit<Farm, "id" | "createdAt" | "farmerId">): Promise<boolean> {
  if (!snapshot.user) return false;
  const { error } = await db.from("farms").insert({
    farmer_id: snapshot.user.id,
    name: farm.name,
    state: farm.state,
    lga: farm.lga,
    size_hectares: farm.sizeHectares,
    crops: farm.crops,
    photos: farm.photos,
    notes: farm.notes,
    community: farm.community ?? null,
    address: farm.address ?? null,
    description: farm.description ?? null,
    size_unit: farm.sizeUnit ?? "hectares",
    ownership_type: farm.ownershipType ?? null,
    soil_type: farm.soilType ?? null,
    soil_info: farm.soilInfo ?? null,
    water_source: farm.waterSource ?? null,
    irrigation: farm.irrigation ?? null,
    farming_system: farm.farmingSystem ?? null,
    archived: farm.archived ?? false,
  });
  if (fail("Could not create farm", error)) return false;
  await refresh();
  return true;
}

export async function updateFarm(id: string, patch: Partial<Farm>): Promise<boolean> {
  const row: any = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.state !== undefined) row.state = patch.state;
  if (patch.lga !== undefined) row.lga = patch.lga;
  if (patch.sizeHectares !== undefined) row.size_hectares = patch.sizeHectares;
  if (patch.crops !== undefined) row.crops = patch.crops;
  if (patch.photos !== undefined) row.photos = patch.photos;
  if (patch.notes !== undefined) row.notes = patch.notes;
  if (patch.community !== undefined) row.community = patch.community || null;
  if (patch.address !== undefined) row.address = patch.address || null;
  if (patch.description !== undefined) row.description = patch.description || null;
  if (patch.sizeUnit !== undefined) row.size_unit = patch.sizeUnit;
  if (patch.ownershipType !== undefined) row.ownership_type = patch.ownershipType || null;
  if (patch.soilType !== undefined) row.soil_type = patch.soilType || null;
  if (patch.soilInfo !== undefined) row.soil_info = patch.soilInfo || null;
  if (patch.waterSource !== undefined) row.water_source = patch.waterSource || null;
  if (patch.irrigation !== undefined) row.irrigation = patch.irrigation || null;
  if (patch.farmingSystem !== undefined) row.farming_system = patch.farmingSystem || null;
  if (patch.archived !== undefined) row.archived = patch.archived;
  const { error } = await db.from("farms").update(row).eq("id", id);
  if (fail("Could not update farm", error)) return false;
  await refresh();
  return true;
}

export async function setFarmArchived(id: string, archived: boolean): Promise<boolean> {
  const { error } = await db.from("farms").update({ archived }).eq("id", id);
  if (fail(archived ? "Could not archive farm" : "Could not restore farm", error)) return false;
  await refresh();
  return true;
}

export async function deleteFarm(id: string): Promise<boolean> {
  const { error } = await db.from("farms").delete().eq("id", id);
  if (fail("Could not delete farm", error)) return false;
  await refresh();
  return true;
}

export async function addActivity(
  activity: Omit<Activity, "id" | "farmerId">,
): Promise<boolean> {
  if (!snapshot.user) return false;
  const { error } = await db.from("activities").insert({
    farm_id: activity.farmId,
    farmer_id: snapshot.user.id,
    type: activity.type,
    crop: activity.crop,
    date: activity.date,
    note: activity.note,
    title: activity.title ?? null,
    status: activity.status ?? "planned",
    expense: activity.expense ?? null,
    photos: activity.photos ?? [],
    crop_id: activity.cropId ?? null,
  });
  if (fail("Could not log activity", error)) return false;
  await refresh();
  return true;
}

export async function deleteActivity(id: string): Promise<boolean> {
  const { error } = await db.from("activities").delete().eq("id", id);
  if (fail("Could not delete activity", error)) return false;
  await refresh();
  return true;
}

export async function saveListing(listing: Listing): Promise<boolean> {
  const row = {
    farmer_id: listing.farmerId,
    crop: listing.crop,
    photo: listing.photo,
    qty_kg: listing.qtyKg,
    grade: listing.grade,
    price_per_kg: listing.pricePerKg,
    state: listing.state,
    lga: listing.lga,
    status: listing.status,
    description: listing.description,
  };
  const existing = snapshot.db.listings.some((l) => l.id === listing.id);
  const { error } = existing
    ? await db.from("listings").update(row).eq("id", listing.id)
    : await db.from("listings").insert({ ...row, id: listing.id });
  if (fail("Could not save listing", error)) return false;
  await refresh();
  return true;
}

export async function deleteListing(id: string): Promise<boolean> {
  const { error } = await db.from("listings").delete().eq("id", id);
  if (fail("Could not remove listing", error)) return false;
  await refresh();
  return true;
}

export async function setListingStatus(id: string, status: Listing["status"]): Promise<boolean> {
  const { error } = await db.from("listings").update({ status }).eq("id", id);
  if (fail("Could not update listing", error)) return false;
  await refresh();
  return true;
}

export async function createOrder(order: Order): Promise<boolean> {
  const { error } = await db.from("orders").insert({
    id: order.id,
    listing_id: order.listingId || null,
    farmer_id: order.farmerId,
    buyer_id: order.buyerId,
    crop: order.crop,
    photo: order.photo,
    qty_kg: order.qtyKg,
    offered_price: order.offeredPrice,
    agreed_price: order.agreedPrice ?? null,
    status: order.status,
    messages: order.messages,
  });
  if (fail("Could not create enquiry", error)) return false;
  await refresh();
  return true;
}

export async function updateOrder(
  id: string,
  patch: Partial<Pick<Order, "status" | "agreedPrice" | "messages" | "review">>,
): Promise<boolean> {
  const row: any = {};
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.agreedPrice !== undefined) row.agreed_price = patch.agreedPrice;
  if (patch.messages !== undefined) row.messages = patch.messages;
  if (patch.review !== undefined) row.review = patch.review;
  const { error } = await db.from("orders").update(row).eq("id", id);
  if (fail("Could not update order", error)) return false;
  await refresh();
  return true;
}

export async function saveLoanProduct(product: LoanProduct): Promise<boolean> {
  const row = {
    lender_id: product.lenderId,
    name: product.name,
    description: product.description,
    min_amount: product.minAmount,
    max_amount: product.maxAmount,
    rate_annual: product.rateAnnual,
    term_months: product.termMonths,
    eligibility: product.eligibility,
  };
  const existing = snapshot.db.loanProducts.some((p) => p.id === product.id);
  const { error } = existing
    ? await db.from("loan_products").update(row).eq("id", product.id)
    : await db.from("loan_products").insert({ ...row, id: product.id });
  if (fail("Could not save product", error)) return false;
  await refresh();
  return true;
}

export async function deleteLoanProduct(id: string): Promise<boolean> {
  const { error } = await db.from("loan_products").delete().eq("id", id);
  if (fail("Could not withdraw product", error)) return false;
  await refresh();
  return true;
}

export async function applyLoan(app: LoanApp): Promise<boolean> {
  const { error } = await db.from("loan_apps").insert({
    id: app.id,
    farmer_id: app.farmerId,
    product_id: app.productId || null,
    lender_id: app.lenderId,
    amount: app.amount,
    purpose: app.purpose,
    docs: app.docs,
    status: app.status,
    repayments: app.repayments,
  });
  if (fail("Could not submit application", error)) return false;
  await refresh();
  return true;
}

export async function updateLoanApp(
  id: string,
  patch: Partial<
    Pick<
      LoanApp,
      "status" | "reviewerNote" | "disbursedAmount" | "repayments" | "docs"
    >
  >,
): Promise<boolean> {
  const row: any = {};
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.reviewerNote !== undefined) row.reviewer_note = patch.reviewerNote;
  if (patch.disbursedAmount !== undefined) row.disbursed_amount = patch.disbursedAmount;
  if (patch.repayments !== undefined) row.repayments = patch.repayments;
  if (patch.docs !== undefined) row.docs = patch.docs;
  const { error } = await db.from("loan_apps").update(row).eq("id", id);
  if (fail("Could not update application", error)) return false;
  await refresh();
  return true;
}

export async function setVerification(userId: string, verification: User["verification"]): Promise<boolean> {
  const { error } = await db.from("profiles").update({ verification }).eq("id", userId);
  if (fail("Could not update verification", error)) return false;
  await refresh();
  return true;
}

export async function setSuspended(userId: string, suspended: boolean): Promise<boolean> {
  const { error } = await db.from("profiles").update({ suspended }).eq("id", userId);
  if (fail("Could not update account status", error)) return false;
  await refresh();
  return true;
}

export function buildRepayments(amount: number, termMonths: number): Repayment[] {
  const monthly = Math.round(amount / Math.max(termMonths, 1));
  return Array.from({ length: termMonths }, (_, index) => {
    const due = new Date();
    due.setMonth(due.getMonth() + index + 1);
    return { id: uid("rep"), dueDate: due.toISOString(), amount: monthly, paid: false };
  });
}

/* ------------------------------------------------------------------ */
/* Media upload                                                        */
/* ------------------------------------------------------------------ */

export async function uploadMedia(file: File, folder: string): Promise<string> {
  if (!snapshot.user) throw new Error("Sign in before uploading files.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Files must be under 5 MB.");
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${snapshot.user.id}/${Date.now()}-${safe}`;
  const { error } = await db.storage.from("agromoni-media").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(error.message || "Upload failed");
  const {
    data: { publicUrl },
  } = db.storage.from("agromoni-media").getPublicUrl(path);
  return publicUrl as string;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Files must be under 5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}

// Keep the effect import referenced for tree-shaking safety in dev HMR.
void useEffect;