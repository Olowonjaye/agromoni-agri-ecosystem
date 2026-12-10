export type Role =
  | "farmer"
  | "buyer"
  | "lender"
  | "investor"
  | "government"
  | "input_supplier"
  | "transport"
  | "storage"
  | "admin";

export type VerificationStatus = "unverified" | "pending" | "verified";
export type ListingStatus = "available" | "sold";
export type OrderStatus =
  | "enquiry"
  | "quoted"
  | "negotiating"
  | "ordered"
  | "delivered"
  | "reviewed";
export type LoanStatus =
  | "pending"
  | "info_requested"
  | "approved"
  | "rejected"
  | "disbursed"
  | "repaying"
  | "closed";
// Phase 3 widens the Knowledge Centre categories while keeping every legacy
// Phase 1/2 value valid (news | weather | advisory | pest | practice).
export type HubCategory =
  | "news"
  | "weather"
  | "advisory"
  | "pest"
  | "practice"
  | "planting"
  | "soil_health"
  | "irrigation"
  | "crop_nutrition"
  | "pest_management"
  | "disease_management"
  | "harvest"
  | "post_harvest"
  | "market_prices"
  | "climate"
  | "livestock"
  | "machinery";

export const CROPS = [
  "Maize",
  "Cassava",
  "Rice",
  "Tomatoes",
  "Soybeans",
  "Yams",
] as const;
// Crop is widened to string so users can enter any produce name beyond the suggested list.
export type Crop = string;

export const ROLE_LABEL: Record<Role, string> = {
  farmer: "Farmer",
  buyer: "Produce Buyer",
  lender: "Financial Institution",
  investor: "Investor",
  government: "Government Agency",
  input_supplier: "Input Supplier",
  transport: "Transport Provider",
  storage: "Storage Operator",
  admin: "Platform Admin",
};

// Phase 2 shipped the investor and government workspaces, so nothing is deferred.
export const DEFERRED_ROLES: Role[] = [];

export interface RoleOption {
  value: Role;
  label: string;
  blurb: string;
  deferred?: boolean;
}

export const ROLE_OPTIONS: RoleOption[] = [
  { value: "farmer", label: "Farmer", blurb: "List produce, log farm records, apply for credit" },
  { value: "buyer", label: "Produce Buyer", blurb: "Source crops, negotiate, place and track orders" },
  { value: "lender", label: "Financial Institution", blurb: "Publish loan products, review applications" },
  { value: "admin", label: "Platform Admin", blurb: "Verify accounts and monitor the marketplace" },
  { value: "investor", label: "Investor", blurb: "Deal flow, offers and portfolio oversight" },
  { value: "government", label: "Government Agency", blurb: "Sector statistics and subsidy programmes" },
  { value: "input_supplier", label: "Input Supplier", blurb: "Seed, fertiliser and equipment catalogue" },
  { value: "transport", label: "Transport Provider", blurb: "Haulage booking and route tracking" },
  { value: "storage", label: "Storage Operator", blurb: "Warehouse capacity and grain storage" },
];

// Full Nigeria administrative data (36 states + FCT, all 774 LGAs) lives in
// ./data/nigeriaStates. Re-exported here so every existing import keeps working.
export { NIGERIA_STATES, STATES, ALL_LGAS } from "./data/nigeriaStates";
export const DEMO_PASSWORD = "demo1234";

export interface User {
  id: string;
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
  bio?: string;
  avatar?: string;
  businessName?: string;
  cacNumber?: string;
  verification: VerificationStatus;
  suspended?: boolean;
  waitlisted?: boolean;
  details?: Record<string, any>;
  createdAt: string;
}

export interface Farm {
  id: string;
  farmerId: string;
  name: string;
  state: string;
  lga: string;
  sizeHectares: number;
  crops: Crop[];
  photos: string[];
  notes: string;
  // Phase 3 — farm management upgrade
  community?: string;
  address?: string;
  description?: string;
  sizeUnit?: string;
  ownershipType?: string;
  soilType?: string;
  soilInfo?: string;
  waterSource?: string;
  irrigation?: string;
  farmingSystem?: string;
  archived?: boolean;
  createdAt: string;
}

// Phase 3 widens the activity vocabulary while keeping the four legacy
// values (planting | harvest | input | inspection) valid.
export type ActivityType =
  | "planting"
  | "harvest"
  | "input"
  | "inspection"
  | "land_preparation"
  | "fertilizer"
  | "irrigation"
  | "weeding"
  | "pest_control"
  | "disease_management"
  | "monitoring"
  | "post_harvest";

export type ActivityStatus = "planned" | "completed";

export interface Activity {
  id: string;
  farmId: string;
  farmerId: string;
  type: ActivityType;
  crop: Crop;
  date: string;
  note: string;
  // Phase 3 — activity management + calendar
  title?: string;
  status?: ActivityStatus;
  expense?: number;
  photos?: string[];
  cropId?: string;
}

export interface Listing {
  id: string;
  farmerId: string;
  crop: Crop;
  photo: string;
  qtyKg: number;
  grade: "A" | "B" | "C";
  pricePerKg: number;
  state: string;
  lga: string;
  status: ListingStatus;
  description: string;
  createdAt: string;
}

export interface OrderMessage {
  id?: string;
  at: string;
  from: "buyer" | "farmer" | "supplier" | "transporter" | "operator";
  text: string;
}

export interface Order {
  id: string;
  listingId: string;
  farmerId: string;
  buyerId: string;
  crop: Crop;
  photo: string;
  qtyKg: number;
  offeredPrice: number;
  agreedPrice?: number;
  status: OrderStatus;
  createdAt: string;
  messages: OrderMessage[];
  review?: { rating: number; comment: string };
  ref?: string;
  paymentStatus?: PaymentStatus;
  history?: TxHistoryEntry[];
}

export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface TxHistoryEntry {
  status: string;
  at: string;
  by: string;
}

export interface LoanProduct {
  id: string;
  lenderId: string;
  name: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  rateAnnual: number;
  termMonths: number;
  eligibility: string;
}

export interface Repayment {
  id: string;
  dueDate: string;
  amount: number;
  paid: boolean;
  paidAt?: string;
}

export interface LoanDocument {
  name: string;
  dataUrl?: string;
}

export interface LoanApp {
  id: string;
  farmerId: string;
  productId: string;
  lenderId: string;
  amount: number;
  purpose: string;
  docs: LoanDocument[];
  status: LoanStatus;
  submittedAt: string;
  disbursedAmount?: number;
  repayments: Repayment[];
  reviewerNote?: string;
}

export interface HubArticle {
  id: string;
  category: HubCategory;
  title: string;
  excerpt: string;
  body: string;
  source: string;
  date: string;
  readMins: number;
  // Phase 3 — Knowledge Centre upgrade
  author?: string;
  imageUrl?: string;
  relatedCrops?: string[];
  refs?: string;
}

/* ------------------------------------------------------------------ */
/* Phase 3 — farmer services & agricultural intelligence               */
/* ------------------------------------------------------------------ */

export type CropStatus = "planted" | "growing" | "harvested";

export const CROP_CATEGORIES: { value: string; label: string }[] = [
  { value: "grain", label: "Grain / cereal" },
  { value: "tuber", label: "Tuber / root" },
  { value: "legume", label: "Legume / pulse" },
  { value: "vegetable", label: "Vegetable" },
  { value: "fruit", label: "Fruit" },
  { value: "cash_crop", label: "Cash crop" },
  { value: "other", label: "Other" },
];

export interface CropRecord {
  id: string;
  farmId: string;
  farmerId: string;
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
  status: CropStatus;
  notes: string;
  createdAt: string;
}

export type ReviewStatus = "submitted" | "under_review" | "response_available" | "resolved";

export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  response_available: "Response ready",
  resolved: "Resolved",
};

export interface PestReport {
  id: string;
  farmerId: string;
  farmId: string;
  crop: string;
  kind: "pest" | "disease";
  title: string;
  symptoms: string;
  photos: string[];
  observedDate: string;
  status: ReviewStatus;
  response: string;
  respondedBy?: string;
  createdAt: string;
}

export interface AdvisoryRequest {
  id: string;
  farmerId: string;
  advisorId: string;
  subject: string;
  problem: string;
  photos: string[];
  preferredDate: string;
  status: ReviewStatus;
  response: string;
  respondedAt?: string;
  createdAt: string;
}

export interface SavedArticle {
  id: string;
  userId: string;
  articleId: string;
  createdAt: string;
}

export interface AIConversation {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
}

export interface AIMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  source: "ai" | "offline";
  createdAt: string;
}

export type AuditKind =
  | "signup"
  | "verified"
  | "verify_failed"
  | "signin"
  | "signin_failed"
  | "lockout"
  | "password_reset"
  | "reset_failed"
  | "password_changed";

export interface AuditEvent {
  id: string;
  at: string;
  email: string;
  kind: AuditKind;
  detail: string;
}

export const INPUT_CATEGORIES: { value: InputCategory; label: string }[] = [
  { value: "fertilizers", label: "Fertilizers" },
  { value: "seeds", label: "Seeds" },
  { value: "crop_protection", label: "Crop protection" },
  { value: "machinery", label: "Machinery" },
  { value: "irrigation", label: "Irrigation" },
  { value: "animal_feed", label: "Animal feed" },
  { value: "tools", label: "Tools" },
  { value: "other", label: "Other" },
];

export type InputCategory =
  | "fertilizers"
  | "seeds"
  | "crop_protection"
  | "machinery"
  | "irrigation"
  | "animal_feed"
  | "tools"
  | "other";

export const INPUT_ORDER_STATUSES: InputOrderStatus[] = [
  "placed",
  "confirmed",
  "processing",
  "dispatched",
  "delivered",
  "completed",
  "cancelled",
];

export type InputOrderStatus =
  | "placed"
  | "confirmed"
  | "processing"
  | "dispatched"
  | "delivered"
  | "completed"
  | "cancelled";

export const TRANSPORT_STATUSES: TransportBookingStatus[] = [
  "requested",
  "quoted",
  "accepted",
  "in_transit",
  "delivered",
  "completed",
  "cancelled",
];

export type TransportBookingStatus =
  | "requested"
  | "quoted"
  | "accepted"
  | "rejected"
  | "in_transit"
  | "delivered"
  | "completed"
  | "cancelled";

export const STORAGE_STATUSES: StorageBookingStatus[] = [
  "requested",
  "accepted",
  "stored",
  "checked_out",
  "completed",
  "cancelled",
];

export type StorageBookingStatus =
  | "requested"
  | "accepted"
  | "rejected"
  | "stored"
  | "checked_out"
  | "completed"
  | "cancelled";

export type StorageType = "warehouse" | "cold_room" | "silo" | "other";
export type VehicleType = "Truck" | "Van" | "Trailer" | "Tricycle";

export interface Review {
  rating: number;
  comment: string;
  by: string;
  at: string;
}

export interface InputProduct {
  id: string;
  supplierId: string;
  category: InputCategory;
  name: string;
  description: string;
  photo: string;
  price: number;
  unit: string;
  stock: number;
  deliveryStates: string[];
  brand: string;
  regNumber: string;
  active: boolean;
  createdAt: string;
}

export interface InputOrder {
  id: string;
  ref: string;
  productId: string;
  supplierId: string;
  customerId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  total: number;
  deliveryLocation: string;
  status: InputOrderStatus;
  paymentStatus: PaymentStatus;
  history: TxHistoryEntry[];
  messages: OrderMessage[];
  review?: Review;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  transporterId: string;
  type: VehicleType;
  plate: string;
  capacityKg: number;
  photo: string;
  createdAt: string;
}

export interface TransportService {
  id: string;
  transporterId: string;
  coverageStates: string[];
  ratePerKm: number;
  minCharge: number;
  available: boolean;
  notes: string;
  createdAt: string;
}

export interface TransportBooking {
  id: string;
  ref: string;
  transporterId: string;
  customerId: string;
  cargo: string;
  weightKg: number;
  pickup: string;
  dropoff: string;
  pickupDate: string;
  quotedPrice?: number;
  status: TransportBookingStatus;
  paymentStatus: PaymentStatus;
  history: TxHistoryEntry[];
  messages: OrderMessage[];
  review?: Review;
  orderId?: string;
  createdAt: string;
}

export interface StorageFacility {
  id: string;
  providerId: string;
  name: string;
  state: string;
  lga: string;
  type: StorageType;
  capacityTonnes: number;
  occupiedTonnes: number;
  conditions: string;
  supportedCrops: string[];
  ratePerTonneMonth: number;
  photo: string;
  active: boolean;
  createdAt: string;
}

export interface StorageBooking {
  id: string;
  ref: string;
  facilityId: string;
  providerId: string;
  customerId: string;
  crop: string;
  tonnes: number;
  startDate: string;
  months: number;
  total: number;
  status: StorageBookingStatus;
  paymentStatus: PaymentStatus;
  history: TxHistoryEntry[];
  messages: OrderMessage[];
  checkInAt?: string;
  checkOutAt?: string;
  review?: Review;
  orderId?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  kind: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadKey: string;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Phase 2 — investor + government domain                              */
/* ------------------------------------------------------------------ */

export type Sector =
  | "crop_production"
  | "livestock"
  | "processing"
  | "storage"
  | "agtech"
  | "expansion";

export const SECTORS: { value: Sector; label: string }[] = [
  { value: "crop_production", label: "Crop production" },
  { value: "livestock", label: "Livestock" },
  { value: "processing", label: "Processing" },
  { value: "storage", label: "Storage" },
  { value: "agtech", label: "Agtech" },
  { value: "expansion", label: "Expansion" },
];

export function sectorLabel(sector: Sector): string {
  return SECTORS.find((item) => item.value === sector)?.label ?? "Agriculture";
}

export type RiskAppetite = "conservative" | "balanced" | "aggressive";

export const RISK_OPTIONS: { value: RiskAppetite; label: string; blurb: string }[] = [
  { value: "conservative", label: "Conservative", blurb: "Proven operations, slower payback" },
  { value: "balanced", label: "Balanced", blurb: "Growth projects with tracked milestones" },
  { value: "aggressive", label: "Aggressive", blurb: "New build-outs with higher yield swings" },
];

export interface InvestorPrefs {
  investorId: string;
  sectors: Sector[];
  states: string[];
  budgetMin: number;
  budgetMax: number;
  risk: RiskAppetite;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  label: string;
  due: string;
  done: boolean;
  doneAt?: string;
}

export type ProposalStatus = "open" | "funded" | "closed";

export interface InvestmentProposal {
  id: string;
  farmerId: string;
  title: string;
  sector: Sector;
  description: string;
  state: string;
  lga: string;
  budget: number;
  raised: number;
  expectedReturnPct: number;
  durationMonths: number;
  risks: string;
  milestones: Milestone[];
  photo: string;
  status: ProposalStatus;
  createdAt: string;
}

export type OfferStatus =
  | "interested"
  | "submitted"
  | "approved"
  | "rejected"
  | "committed"
  | "withdrawn";

export interface OfferAgreement {
  terms?: string;
  investorSignedAt?: string;
  farmerSignedAt?: string;
  committedAt?: string;
}

export interface InvestmentOffer {
  id: string;
  ref: string;
  proposalId: string;
  investorId: string;
  farmerId: string;
  amount: number;
  note: string;
  status: OfferStatus;
  agreement: OfferAgreement;
  history: TxHistoryEntry[];
  createdAt: string;
}

export type ProgrammeType = "support" | "subsidy" | "grant" | "intervention";

export const PROGRAMME_TYPES: { value: ProgrammeType; label: string }[] = [
  { value: "support", label: "Input support" },
  { value: "subsidy", label: "Subsidy" },
  { value: "grant", label: "Grant" },
  { value: "intervention", label: "Intervention" },
];

export type ProgrammeStatus = "draft" | "published" | "closed";

export interface ProgrammeEligibility {
  states?: string[];
  crops?: string[];
  minFarmSize?: number;
  maxFarmSize?: number;
  verifiedOnly?: boolean;
}

export interface Programme {
  id: string;
  agencyId: string;
  title: string;
  type: ProgrammeType;
  description: string;
  eligibility: ProgrammeEligibility;
  budget: number;
  targetBeneficiaries: number;
  status: ProgrammeStatus;
  createdAt: string;
}

export type ProgrammeAppStatus = "pending" | "approved" | "rejected";

export interface ProgrammeSnapshot {
  name?: string;
  state?: string;
  lga?: string;
  crops?: string[];
  farmSize?: number;
  verified?: boolean;
}

export interface ProgrammeApp {
  id: string;
  ref: string;
  programmeId: string;
  agencyId: string;
  farmerId: string;
  consent: boolean;
  snapshot: ProgrammeSnapshot;
  note: string;
  status: ProgrammeAppStatus;
  reviewerNote: string;
  createdAt: string;
}

export interface FarmerConsent {
  id: string;
  farmerId: string;
  agencyId: string;
  scope: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Phase 3 — farm financial records & agricultural alerts (12–13)   */
/* ------------------------------------------------------------------ */

export type FarmExpenseCategory =
  | "land_preparation"
  | "seeds"
  | "fertilizer"
  | "labour"
  | "irrigation"
  | "transport"
  | "equipment"
  | "other";

export const EXPENSE_CATEGORIES: { value: FarmExpenseCategory; label: string }[] = [
  { value: "land_preparation", label: "Land preparation" },
  { value: "seeds", label: "Seeds purchased" },
  { value: "fertilizer", label: "Fertilizer" },
  { value: "labour", label: "Labour" },
  { value: "irrigation", label: "Irrigation" },
  { value: "transport", label: "Transportation" },
  { value: "equipment", label: "Equipment" },
  { value: "other", label: "Other farm cost" },
];

export type FarmIncomeCategory = "produce_sales" | "other_income";

export const INCOME_CATEGORIES: { value: FarmIncomeCategory; label: string }[] = [
  { value: "produce_sales", label: "Produce sales" },
  { value: "other_income", label: "Other farm income" },
];

export type HarvestGrade = "A" | "B" | "C";

export interface FarmExpense {
  id: string;
  farmerId: string;
  farmId: string;
  crop: string;
  cropId?: string;
  category: FarmExpenseCategory;
  amount: number;
  date: string;
  description: string;
  photo?: string;
  createdAt: string;
}

export interface FarmIncome {
  id: string;
  farmerId: string;
  farmId: string;
  crop: string;
  cropId?: string;
  category: FarmIncomeCategory;
  amount: number;
  date: string;
  description: string;
  buyerNote: string;
  createdAt: string;
}

export interface HarvestRecord {
  id: string;
  farmerId: string;
  farmId: string;
  cropId?: string;
  crop: string;
  qtyKg: number;
  harvestDate: string;
  quality: HarvestGrade;
  storageLocation: string;
  notes: string;
  createdAt: string;
}

export interface WeatherAlert {
  id: string;
  farmerId: string;
  farmId: string;
  state: string;
  alertDate: string;
  kind: string;
  detail: string;
  createdAt: string;
}

export interface AppDB {
  users: User[];
  farms: Farm[];
  activities: Activity[];
  listings: Listing[];
  orders: Order[];
  loanProducts: LoanProduct[];
  loanApps: LoanApp[];
  articles: HubArticle[];
  inputProducts: InputProduct[];
  inputOrders: InputOrder[];
  vehicles: Vehicle[];
  transportServices: TransportService[];
  transportBookings: TransportBooking[];
  storageFacilities: StorageFacility[];
  storageBookings: StorageBooking[];
  notifications: AppNotification[];
  messages: ChatMessage[];
  investorPrefs: InvestorPrefs[];
  investmentProposals: InvestmentProposal[];
  investmentOffers: InvestmentOffer[];
  programmes: Programme[];
  programmeApps: ProgrammeApp[];
  farmerConsents: FarmerConsent[];
  // Phase 3
  crops: CropRecord[];
  pestReports: PestReport[];
  advisoryRequests: AdvisoryRequest[];
  savedArticles: SavedArticle[];
  aiConversations: AIConversation[];
  aiMessages: AIMessage[];
  // Phase 3 — items 12–13
  farmExpenses: FarmExpense[];
  farmIncome: FarmIncome[];
  harvestRecords: HarvestRecord[];
  weatherAlerts: WeatherAlert[];
  audit?: AuditEvent[];
}

export function formatNaira(value: number): string {
  return `₦${Math.round(value).toLocaleString("en-NG")}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-NG");
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatKg(kg: number): string {
  return `${formatNumber(kg)} kg`;
}

export function formatTonnes(tonnes: number): string {
  return `${formatNumber(tonnes)} t`;
}

export function paymentLabel(status: PaymentStatus): string {
  if (status === "paid") return "Paid";
  if (status === "refunded") return "Refunded";
  return "Unpaid";
}