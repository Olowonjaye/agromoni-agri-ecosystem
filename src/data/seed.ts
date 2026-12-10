import type {
  Activity,
  AppDB,
  Crop,
  Farm,
  HubArticle,
  Listing,
  LoanApp,
  LoanProduct,
  Order,
  User,
} from "../types";
import { DEMO_PASSWORD } from "../types";

export const HERO_IMAGE =
  "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/nigerian-farmland-golden-hour-f3c2b604-1796721392110.webp";

const MAIZE_IMG =
  "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/maize-cobs-heap-eb0c7931-1796721410848.webp";
const CASSAVA_IMG =
  "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/cassava-tubers-92a899ae-1796721411956.webp";
const RICE_IMG =
  "https://images.pexels.com/photos/1141836/pexels-photo-1141836.jpeg?auto=compress&cs=tinysrgb&w=1600";
const SOY_IMG =
  "https://images.pexels.com/photos/2290077/pexels-photo-2290077.jpeg?auto=compress&cs=tinysrgb&w=1600";
const YAM_IMG =
  "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/yam-tubers-stacked-2fa0ca1e-1796721416907.webp";
const TOMATO_IMG =
  "https://images.pexels.com/photos/1340863/pexels-photo-1340863.jpeg?auto=compress&cs=tinysrgb&w=1600";

export const TOMATO_ALT_IMAGE =
  "https://images.pexels.com/photos/42164/pexels-photo-42164.jpeg?auto=compress&cs=tinysrgb&w=1600";

export const PRODUCE_IMAGES: Record<string, string> = {
  Maize: MAIZE_IMG,
  Cassava: CASSAVA_IMG,
  Rice: RICE_IMG,
  Tomatoes: TOMATO_IMG,
  Soybeans: SOY_IMG,
  Yams: YAM_IMG,
};

export const GENERIC_PRODUCE_IMAGE =
  "https://images.pexels.com/photos/1093837/pexels-photo-1093837.jpeg?auto=compress&cs=tinysrgb&w=1600";

export function produceImage(crop: string): string {
  return PRODUCE_IMAGES[crop] ?? GENERIC_PRODUCE_IMAGE;
}

const users: User[] = [
  {
    id: "usr_amina",
    role: "farmer",
    name: "Amina Bello",
    email: "farmer@agromoni.ng",
    password: DEMO_PASSWORD,
    phone: "0803 442 1190",
    state: "Kaduna",
    lga: "Zaria",
    farmSize: 8.5,
    crops: ["Maize", "Tomatoes"],
    experience: 9,
    verification: "verified",
    bio: "Third-generation maize and tomato grower near Zaria, supplying grain aggregators across Kaduna and Kano.",
    createdAt: "2024-11-04T09:12:00.000Z",
  },
  {
    id: "usr_musa",
    role: "farmer",
    name: "Musa Ibrahim",
    email: "musa.ibrahim@agromoni.ng",
    password: DEMO_PASSWORD,
    phone: "0812 771 4408",
    state: "Kano",
    lga: "Dawakin Kudu",
    farmSize: 14,
    crops: ["Cassava", "Yams"],
    experience: 12,
    verification: "verified",
    bio: "Cassava and yam producer with an on-farm processing shed for garri and dried chips.",
    createdAt: "2024-12-18T11:40:00.000Z",
  },
  {
    id: "usr_ngozi",
    role: "farmer",
    name: "Ngozi Okafor",
    email: "ngozi.okafor@agromoni.ng",
    password: DEMO_PASSWORD,
    phone: "0705 118 6623",
    state: "Enugu",
    lga: "Nsukka",
    farmSize: 6,
    crops: ["Rice", "Yams"],
    experience: 5,
    verification: "pending",
    bio: "Rice farmer in Nsukka working with a cooperative of 22 women on a lowland paddy scheme.",
    createdAt: "2025-02-02T08:05:00.000Z",
  },
  {
    id: "usr_buyer",
    role: "buyer",
    name: "Chidi Eze",
    email: "buyer@agromoni.ng",
    password: DEMO_PASSWORD,
    phone: "0806 330 2244",
    state: "Lagos",
    lga: "Ikorodu",
    organization: "Lagos Fresh Foods Ltd",
    verification: "verified",
    bio: "Procurement lead for a Lagos food processing company buying grain and tubers at volume.",
    createdAt: "2024-11-21T14:25:00.000Z",
  },
  {
    id: "usr_lender",
    role: "lender",
    name: "Folake Adeyemi",
    email: "lender@agromoni.ng",
    password: DEMO_PASSWORD,
    phone: "0809 552 7710",
    state: "FCT",
    lga: "Abuja Municipal",
    organization: "Harvest Microfinance Bank",
    verification: "verified",
    bio: "Agricultural finance officer underwriting smallholder and SME farming loans.",
    createdAt: "2024-10-09T10:00:00.000Z",
  },
  {
    id: "usr_admin",
    role: "admin",
    name: "Agromoni Admin",
    email: "admin@agromoni.ng",
    password: DEMO_PASSWORD,
    state: "FCT",
    lga: "Abuja Municipal",
    organization: "Agromoni",
    verification: "verified",
    bio: "Platform operations and verification desk.",
    createdAt: "2024-09-01T07:00:00.000Z",
  },
  {
    id: "usr_investor",
    role: "investor",
    name: "Ada Nwosu",
    email: "ada.nwosu@agromoni.ng",
    password: DEMO_PASSWORD,
    state: "Lagos",
    lga: "Epe",
    organization: "Green Ridge Capital",
    verification: "unverified",
    waitlisted: true,
    bio: "Early-stage agribusiness investor on the waitlist for the investor dashboard.",
    createdAt: "2025-03-14T16:35:00.000Z",
  },
];

const farms: Farm[] = [
  {
    id: "farm_amina",
    farmerId: "usr_amina",
    name: "Bello Family Farm",
    state: "Kaduna",
    lga: "Zaria",
    sizeHectares: 8.5,
    crops: ["Maize", "Tomatoes"],
    photos: [MAIZE_IMG, TOMATO_IMG],
    notes: "Two blocks of rain-fed maize plus one irrigated tomato plot beside the dam channel.",
    createdAt: "2024-11-05T08:00:00.000Z",
  },
  {
    id: "farm_musa",
    farmerId: "usr_musa",
    name: "Ibrahim Riverbank Farm",
    state: "Kano",
    lga: "Dawakin Kudu",
    sizeHectares: 14,
    crops: ["Cassava", "Yams"],
    photos: [CASSAVA_IMG, YAM_IMG],
    notes: "Cassava on 9 hectares with a garri processing shed; yam mounds on the remaining 5.",
    createdAt: "2024-12-20T09:30:00.000Z",
  },
  {
    id: "farm_ngozi",
    farmerId: "usr_ngozi",
    name: "Okafor Rice Fields",
    state: "Enugu",
    lga: "Nsukka",
    sizeHectares: 6,
    crops: ["Rice", "Yams"],
    photos: [RICE_IMG],
    notes: "Lowland paddy managed with the Nsukka Women Farmers cooperative.",
    createdAt: "2025-02-03T07:45:00.000Z",
  },
];

const activities: Activity[] = [
  {
    id: "act_1",
    farmId: "farm_amina",
    farmerId: "usr_amina",
    type: "planting",
    crop: "Maize",
    date: "2025-04-12",
    note: "Planted SAMMAZ 52 hybrid maize on 5 hectares after the first steady rain.",
  },
  {
    id: "act_2",
    farmId: "farm_amina",
    farmerId: "usr_amina",
    type: "input",
    crop: "Maize",
    date: "2025-05-03",
    note: "Applied 4 bags of NPK 20-10-10 with top dressing scheduled for week six.",
  },
  {
    id: "act_3",
    farmId: "farm_amina",
    farmerId: "usr_amina",
    type: "harvest",
    crop: "Tomatoes",
    date: "2025-06-18",
    note: "Harvested 1.8 tonnes of Roma tomatoes from the irrigated plot.",
  },
  {
    id: "act_4",
    farmId: "farm_musa",
    farmerId: "usr_musa",
    type: "planting",
    crop: "Cassava",
    date: "2025-03-22",
    note: "Planted TME 419 cassava cuttings across 9 hectares.",
  },
  {
    id: "act_5",
    farmId: "farm_musa",
    farmerId: "usr_musa",
    type: "inspection",
    crop: "Cassava",
    date: "2025-06-30",
    note: "Field officer inspected for mosaic virus; crop clean, no intervention needed.",
  },
  {
    id: "act_6",
    farmId: "farm_musa",
    farmerId: "usr_musa",
    type: "harvest",
    crop: "Yams",
    date: "2025-01-15",
    note: "Lifted 6.8 tonnes of white yam from the riverbank mounds.",
  },
  {
    id: "act_7",
    farmId: "farm_ngozi",
    farmerId: "usr_ngozi",
    type: "planting",
    crop: "Rice",
    date: "2025-05-08",
    note: "Transplanted FARO 44 paddy seedlings across the lowland block.",
  },
];

const listings: Listing[] = [
  {
    id: "lst_maize",
    farmerId: "usr_amina",
    crop: "Maize",
    photo: MAIZE_IMG,
    qtyKg: 4200,
    grade: "A",
    pricePerKg: 385,
    state: "Kaduna",
    lga: "Zaria",
    status: "available",
    description: "Dried yellow maize, hand-sorted and bagged in 100 kg sacks. Moisture at 12.4%.",
    createdAt: "2025-06-20T10:15:00.000Z",
  },
  {
    id: "lst_cassava",
    farmerId: "usr_musa",
    crop: "Cassava",
    photo: CASSAVA_IMG,
    qtyKg: 9000,
    grade: "B",
    pricePerKg: 145,
    state: "Kano",
    lga: "Dawakin Kudu",
    status: "available",
    description: "Fresh TME 419 tubers harvested to order, loaded at the farm gate in Kano.",
    createdAt: "2025-07-02T09:00:00.000Z",
  },
  {
    id: "lst_rice",
    farmerId: "usr_ngozi",
    crop: "Rice",
    photo: RICE_IMG,
    qtyKg: 3100,
    grade: "A",
    pricePerKg: 720,
    state: "Enugu",
    lga: "Nsukka",
    status: "available",
    description: "FARO 44 paddy rice, destoned and bagged by the Nsukka cooperative mill.",
    createdAt: "2025-06-28T15:40:00.000Z",
  },
  {
    id: "lst_tomatoes",
    farmerId: "usr_amina",
    crop: "Tomatoes",
    photo: TOMATO_IMG,
    qtyKg: 1800,
    grade: "A",
    pricePerKg: 520,
    state: "Kaduna",
    lga: "Zaria",
    status: "available",
    description: "Roma tomatoes from the irrigated plot, crated and sorted for Lagos transport.",
    createdAt: "2025-07-06T07:30:00.000Z",
  },
  {
    id: "lst_soybeans",
    farmerId: "usr_musa",
    crop: "Soybeans",
    photo: SOY_IMG,
    qtyKg: 5200,
    grade: "B",
    pricePerKg: 610,
    state: "Kano",
    lga: "Bichi",
    status: "available",
    description: "Cleaned soybean seed, 50 kg bags, stored in a ventilated warehouse in Bichi.",
    createdAt: "2025-07-09T11:20:00.000Z",
  },
  {
    id: "lst_yams",
    farmerId: "usr_ngozi",
    crop: "Yams",
    photo: YAM_IMG,
    qtyKg: 6800,
    grade: "A",
    pricePerKg: 340,
    state: "Enugu",
    lga: "Nsukka",
    status: "available",
    description: "White yam tubers, medium to large sizes, graded and stacked under shade.",
    createdAt: "2025-07-11T13:05:00.000Z",
  },
];

const orders: Order[] = [
  {
    id: "ord_maize",
    listingId: "lst_maize",
    farmerId: "usr_amina",
    buyerId: "usr_buyer",
    crop: "Maize",
    photo: MAIZE_IMG,
    qtyKg: 2000,
    offeredPrice: 340,
    status: "negotiating",
    createdAt: "2025-07-12T09:10:00.000Z",
    messages: [
      {
        at: "2025-07-12T09:10:00.000Z",
        from: "buyer",
        text: "We need 2,000 kg of grade A maize for our Ikorodu mill. Can you do ₦340 per kg?",
      },
      {
        at: "2025-07-12T12:25:00.000Z",
        from: "farmer",
        text: "₦365 per kg works if you arrange the truck. Bagging is on me.",
      },
      {
        at: "2025-07-13T08:05:00.000Z",
        from: "buyer",
        text: "We can pick up on Thursday. Meet us at ₦355 and we close today.",
      },
    ],
  },
  {
    id: "ord_yams",
    listingId: "lst_yams",
    farmerId: "usr_ngozi",
    buyerId: "usr_buyer",
    crop: "Yams",
    photo: YAM_IMG,
    qtyKg: 1500,
    offeredPrice: 320,
    agreedPrice: 330,
    status: "delivered",
    createdAt: "2025-06-14T10:00:00.000Z",
    messages: [
      {
        at: "2025-06-14T10:00:00.000Z",
        from: "buyer",
        text: "Quoting ₦320 per kg for 1,500 kg of yam tubers delivered to Ikorodu.",
      },
      {
        at: "2025-06-14T16:30:00.000Z",
        from: "farmer",
        text: "₦330 per kg covers the loading. Delivery on Monday morning is fine.",
      },
      {
        at: "2025-06-17T07:45:00.000Z",
        from: "buyer",
        text: "Truck arrived at the mill and weight was confirmed. Marking this delivered.",
      },
    ],
    review: {
      rating: 5,
      comment: "Tubers arrived sorted exactly as described. Clear communication throughout.",
    },
  },
];

const loanProducts: LoanProduct[] = [
  {
    id: "lp_input",
    lenderId: "usr_lender",
    name: "Smallholder Input Loan",
    description:
      "Seasonal working capital for certified seed, fertiliser and labour, repaid after harvest.",
    minAmount: 50000,
    maxAmount: 500000,
    rateAnnual: 12,
    termMonths: 6,
    eligibility: "Verified farmer with at least 1 hectare under cultivation and one season of listings.",
  },
  {
    id: "lp_expansion",
    lenderId: "usr_lender",
    name: "Harvest Expansion Facility",
    description:
      "Scale-up credit for farmers expanding acreage or adding processing equipment between seasons.",
    minAmount: 500000,
    maxAmount: 3000000,
    rateAnnual: 9,
    termMonths: 12,
    eligibility: "Two years of farm records or an existing Agromoni order history above ₦1,000,000.",
  },
  {
    id: "lp_equipment",
    lenderId: "usr_lender",
    name: "Equipment Asset Finance",
    description:
      "Asset-backed financing for tillers, threshers, irrigation pumps and storage crates.",
    minAmount: 300000,
    maxAmount: 1500000,
    rateAnnual: 14,
    termMonths: 18,
    eligibility: "Registered farm business with a verifiable quotation for the equipment.",
  },
];

const loanApps: LoanApp[] = [
  {
    id: "loan_amina",
    farmerId: "usr_amina",
    productId: "lp_input",
    lenderId: "usr_lender",
    amount: 350000,
    purpose: "Certified maize seed and NPK fertiliser for the coming dry-season block.",
    docs: [{ name: "Farm registration certificate.pdf" }, { name: "Kaduna cooperative ID.jpg" }],
    status: "pending",
    submittedAt: "2025-07-10T09:30:00.000Z",
    repayments: [],
  },
  {
    id: "loan_musa",
    farmerId: "usr_musa",
    productId: "lp_expansion",
    lenderId: "usr_lender",
    amount: 1200000,
    purpose: "Expand cassava acreage and buy a second garri processing press.",
    docs: [{ name: "CAC business registration.pdf" }, { name: "Equipment quotation.pdf" }],
    status: "disbursed",
    submittedAt: "2025-04-02T08:00:00.000Z",
    disbursedAmount: 1200000,
    repayments: [
      { id: "rep_1", dueDate: "2025-05-15T00:00:00.000Z", amount: 100000, paid: true, paidAt: "2025-05-13T10:20:00.000Z" },
      { id: "rep_2", dueDate: "2025-06-15T00:00:00.000Z", amount: 100000, paid: true, paidAt: "2025-06-16T09:05:00.000Z" },
      { id: "rep_3", dueDate: "2025-07-15T00:00:00.000Z", amount: 100000, paid: false },
    ],
    reviewerNote: "Approved after field visit to the Dawakin Kudu processing shed.",
  },
];

const articles: HubArticle[] = [
  {
    id: "hub_1",
    category: "weather",
    title: "Rainfall outlook for the July to September window",
    excerpt:
      "NiMet expects above-normal rainfall across the middle belt, with short dry spells in the north-west.",
    body:
      "Farmers in Kaduna, Plateau and Benue should plan planting and fertiliser application around a wetter-than-average August. Keep drainage channels clear on lowland paddy plots, and delay nitrogen top dressing until heavy rain has passed so nutrients are not washed out.",
    source: "Agromoni weather desk",
    date: "2025-07-08",
    readMins: 3,
  },
  {
    id: "hub_2",
    category: "news",
    title: "Aggregators lift maize floor price in Kaduna markets",
    excerpt:
      "Buyers are paying between ₦370 and ₦400 per kg for well-dried grade A maize as mill demand rises.",
    body:
      "Traders in Zaria and Sabon Gari reported stronger demand from Lagos and Ibadan millers this week. Farmers holding clean, dry grain with moisture below 13% are getting the best offers, so drying and sorting before listing pays off.",
    source: "Agromoni market desk",
    date: "2025-07-11",
    readMins: 2,
  },
  {
    id: "hub_3",
    category: "pest",
    title: "Fall armyworm scouting guide for young maize",
    excerpt:
      "Check whorls twice a week in the first six weeks and act early on window-pane damage.",
    body:
      "Inspect 10 plants in five different spots across the field. Treat when more than a fifth show fresh feeding damage. Hand-picking egg masses and applying approved bio-pesticides early keeps chemical use down and protects beneficial insects.",
    source: "Agromoni agronomy team",
    date: "2025-06-30",
    readMins: 4,
  },
  {
    id: "hub_4",
    category: "advisory",
    title: "Cassava mosaic control starts with clean cuttings",
    excerpt:
      "Source stems from certified multipliers, and rogue out infected plants in the first two months.",
    body:
      "Mosaic virus spreads through planting material and whitefly. Certified TME 419 and TMS 30572 cuttings from a recognised multiplier cut yield losses. Rogue out plants with mottled leaves early and keep a two-metre buffer from neighbouring farms.",
    source: "Agromoni agronomy team",
    date: "2025-06-22",
    readMins: 5,
  },
  {
    id: "hub_5",
    category: "practice",
    title: "Post-harvest handling that protects your price",
    excerpt:
      "Drying to 12–13% moisture and bagging on pallets is the cheapest quality upgrade available.",
    body:
      "Moisture is the top reason maize is rejected at the mill gate. Dry grain on clean tarpaulin rather than bare ground, test by biting or with a moisture meter, and stack bags on pallets in a ventilated store to avoid aflatoxin build-up.",
    source: "Agromoni field operations",
    date: "2025-07-02",
    readMins: 4,
  },
  {
    id: "hub_6",
    category: "advisory",
    title: "How lenders read a farm record",
    excerpt:
      "Consistent input logs and harvest volumes matter more than the size of your acreage.",
    body:
      "Agricultural loan officers look for consistent planted area, realistic yields and a clear sale channel. Recording every planting, input purchase and harvest on Agromoni builds the evidence trail that shortens approval from weeks to days.",
    source: "Harvest Microfinance Bank",
    date: "2025-07-05",
    readMins: 5,
  },
  {
    id: "hub_7",
    category: "practice",
    title: "Irrigated tomato spacing for better airflow",
    excerpt:
      "Wider rows and staking reduce blight pressure in humid weeks and improve fruit sizing.",
    body:
      "Aim for 60 cm between plants and 75 cm between rows on staked Roma varieties. Prune lower leaves to keep fruit off the soil, and water early in the morning so foliage dries before evening humidity sets in.",
    source: "Agromoni agronomy team",
    date: "2025-06-11",
    readMins: 3,
  },
  {
    id: "hub_8",
    category: "news",
    title: "Nsukka cooperative opens a shared paddy mill",
    excerpt:
      "Members can now mill and bag paddy locally, cutting transport costs by nearly a third.",
    body:
      "The Nsukka Women Farmers cooperative commissioned a shared destoner and mill this week, with Agromoni connecting the group to two Lagos buyers. Local milling is raising margins for paddy growers who previously sold unmilled grain at the farm gate.",
    source: "Agromoni market desk",
    date: "2025-07-13",
    readMins: 2,
  },
];

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function buildSeed(): AppDB {
  return {
    users: clone(users),
    farms: clone(farms),
    activities: clone(activities),
    listings: clone(listings),
    orders: clone(orders),
    loanProducts: clone(loanProducts),
    loanApps: clone(loanApps),
    articles: clone(articles),
    farmExpenses: [],
    farmIncome: [],
    harvestRecords: [],
    weatherAlerts: [],
    inputProducts: [],
    inputOrders: [],
    vehicles: [],
    transportServices: [],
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
    transportBookings: [],
    storageFacilities: [],
    storageBookings: [],
    notifications: [],
    messages: [],
  };
}