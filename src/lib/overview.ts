// Phase 2 — pure per-role overview metric selectors over the central AppDB.
// No React, no Supabase: these are deterministic functions the dashboards call
// inside useMemo so every metric shown is computed from real fetched rows.
import type { AppDB, Role, User } from "../types";
import { formatKg, formatNaira } from "../types";

export interface StatItem {
  label: string;
  value: string;
  hint?: string;
}

const OPEN_ORDER = ["enquiry", "quoted", "negotiating", "ordered"];

function pct(part: number, whole: number): string {
  if (whole <= 0) return "0%";
  return `${Math.round((part / whole) * 100)}%`;
}

function farmerUsers(db: AppDB): User[] {
  return db.users.filter((u) => u.role === "farmer");
}

/* ------------------------------------------------------------------ */
/* Farmer                                                              */
/* ------------------------------------------------------------------ */
export function farmerStats(db: AppDB, user: User): StatItem[] {
  const farms = db.farms.filter((f) => f.farmerId === user.id);
  const activities = db.activities.filter((a) => a.farmerId === user.id);
  const activeActivities = activities.filter((a) => {
    const days = (Date.now() - new Date(a.date).getTime()) / 86_400_000;
    return days <= 120;
  });
  const crops = new Set<string>();
  farms.forEach((f) => f.crops.forEach((c) => crops.add(c)));
  const listings = db.listings.filter((l) => l.farmerId === user.id);
  const activeListings = listings.filter((l) => l.status === "available");
  const stockValue = listings.reduce((s, l) => s + l.qtyKg * l.pricePerKg, 0);
  const orders = db.orders.filter((o) => o.farmerId === user.id);
  const pendingOrders = orders.filter((o) => OPEN_ORDER.includes(o.status));
  const loanApps = db.loanApps.filter((a) => a.farmerId === user.id);
  const activeApps = loanApps.filter((a) => ["pending", "info_requested", "approved", "disbursed", "repaying"].includes(a.status));
  const proposals = db.investmentProposals.filter((p) => p.farmerId === user.id);
  const openProposals = proposals.filter((p) => p.status === "open");
  const inputOrders = db.inputOrders.filter((o) => o.customerId === user.id);
  const transportBookings = db.transportBookings.filter((b) => b.customerId === user.id);
  const storageBookings = db.storageBookings.filter((b) => b.customerId === user.id);
  const loanProducts = db.loanProducts.length;

  return [
    { label: "Registered farms", value: String(farms.length), hint: `${farms.reduce((s, f) => s + f.sizeHectares, 0).toLocaleString("en-NG")} ha under management` },
    { label: "Active activities", value: String(activeActivities.length), hint: "Logged in the last 120 days" },
    { label: "Crops grown", value: String(crops.size), hint: crops.size ? Array.from(crops).slice(0, 3).join(", ") : "No crops on file" },
    { label: "Loan products available", value: String(loanProducts), hint: "From verified institutions" },
    { label: "Active loan applications", value: String(activeApps.length), hint: `${loanApps.length} submitted lifetime` },
    { label: "Open proposals", value: String(openProposals.length), hint: `${proposals.length} investment proposals` },
    { label: "Active listings", value: String(activeListings.length), hint: `${listings.length} listed · ${formatNaira(stockValue)} stock value` },
    { label: "Pending orders", value: String(pendingOrders.length), hint: `${orders.length} orders total` },
    { label: "Input purchases", value: String(inputOrders.length), hint: "Fertiliser, seed and equipment" },
    { label: "Transport bookings", value: String(transportBookings.length), hint: "Haulage trips requested" },
    { label: "Storage bookings", value: String(storageBookings.length), hint: "Space reserved" },
  ];
}

/* ------------------------------------------------------------------ */
/* Lender                                                              */
/* ------------------------------------------------------------------ */
export function lenderStats(db: AppDB, user: User): StatItem[] {
  const farmers = farmerUsers(db);
  const verifiedFarmers = farmers.filter((f) => f.verification === "verified");
  const products = db.loanProducts.filter((p) => p.lenderId === user.id);
  const apps = db.loanApps.filter((a) => a.lenderId === user.id);
  const pending = apps.filter((a) => ["pending", "info_requested"].includes(a.status));
  const approved = apps.filter((a) => a.status === "approved");
  const rejected = apps.filter((a) => a.status === "rejected");
  const disbursed = apps.filter((a) => ["disbursed", "repaying", "closed"].includes(a.status));
  const disbursedTotal = disbursed.reduce((s, a) => s + (a.disbursedAmount ?? a.amount), 0);
  const outstanding = apps
    .filter((a) => ["disbursed", "repaying"].includes(a.status))
    .reduce((s, a) => s + a.repayments.filter((r) => !r.paid).reduce((rs, r) => rs + r.amount, 0), 0);
  const overdue = apps
    .filter((a) => ["disbursed", "repaying"].includes(a.status))
    .reduce((s, a) => s + a.repayments.filter((r) => !r.paid && new Date(r.dueDate) < new Date()).length, 0);

  return [
    { label: "Registered farmers", value: String(farmers.length), hint: `${verifiedFarmers.length} verified` },
    { label: "Loan products", value: String(products.length), hint: "Published by your institution" },
    { label: "Total applications", value: String(apps.length), hint: "Across all products" },
    { label: "Pending review", value: String(pending.length), hint: "Awaiting a decision" },
    { label: "Approved", value: String(approved.length), hint: `Approval rate ${pct(approved.length + disbursed.length, apps.length)}` },
    { label: "Rejected", value: String(rejected.length), hint: "Declined applications" },
    { label: "Disbursed", value: formatNaira(disbursedTotal), hint: `${disbursed.length} loans funded` },
    { label: "Outstanding repayments", value: formatNaira(outstanding), hint: `${overdue} instalment(s) overdue` },
  ];
}

/* ------------------------------------------------------------------ */
/* Investor                                                            */
/* ------------------------------------------------------------------ */
export function investorStats(db: AppDB, user: User): StatItem[] {
  const prefs = db.investorPrefs.find((p) => p.investorId === user.id);
  const proposals = db.investmentProposals.filter((p) => p.status === "open");
  const offers = db.investmentOffers.filter((o) => o.investorId === user.id);
  const committed = offers.filter((o) => o.status === "committed");
  const committedTotal = committed.reduce((s, o) => s + o.amount, 0);
  const active = offers.filter((o) => ["interested", "submitted", "approved"].includes(o.status));
  const fundedProposals = new Set(committed.map((o) => o.proposalId));

  return [
    { label: "Open deal flow", value: String(proposals.length), hint: "Proposals seeking capital" },
    { label: "Offers made", value: String(offers.length), hint: `${active.length} still active` },
    { label: "Committed capital", value: formatNaira(committedTotal), hint: `${committed.length} funded deal(s)` },
    { label: "Portfolio positions", value: String(fundedProposals.size), hint: "Distinct projects backed" },
    {
      label: "Budget range",
      value: prefs ? `${formatNaira(prefs.budgetMin)} – ${formatNaira(prefs.budgetMax)}` : "Not set",
      hint: prefs ? `${prefs.sectors.length} sector(s) · ${prefs.risk}` : "Set preferences to match deals",
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Government                                                          */
/* ------------------------------------------------------------------ */
export function governmentStats(db: AppDB, user: User): StatItem[] {
  const programmes = db.programmes.filter((p) => p.agencyId === user.id);
  const published = programmes.filter((p) => p.status === "published");
  const apps = db.programmeApps.filter((a) => a.agencyId === user.id);
  const pendingApps = apps.filter((a) => a.status === "pending");
  const approvedApps = apps.filter((a) => a.status === "approved");
  const farmers = farmerUsers(db);
  const verifiedFarmers = farmers.filter((f) => f.verification === "verified");
  const consents = db.farmerConsents.filter((c) => c.agencyId === user.id);
  const hectares = db.farms.reduce((s, f) => s + f.sizeHectares, 0);
  const listings = db.listings.length;

  return [
    { label: "Farmers registered", value: String(farmers.length), hint: `${verifiedFarmers.length} verified` },
    { label: "Total farmland", value: `${hectares.toLocaleString("en-NG")} ha`, hint: `${db.farms.length} farms mapped` },
    { label: "Programmes", value: String(programmes.length), hint: `${published.length} published` },
    { label: "Applications", value: String(apps.length), hint: `${pendingApps.length} awaiting decision` },
    { label: "Approved beneficiaries", value: String(approvedApps.length), hint: `Across ${programmes.length} programme(s)` },
    { label: "Active listings", value: String(listings), hint: "Produce on the marketplace" },
    { label: "Data-sharing consents", value: String(consents.length), hint: "Farmers who opted in" },
  ];
}

/* ------------------------------------------------------------------ */
/* Buyer                                                               */
/* ------------------------------------------------------------------ */
export function buyerStats(db: AppDB, user: User): StatItem[] {
  const listings = db.listings.filter((l) => l.status === "available");
  const orders = db.orders.filter((o) => o.buyerId === user.id);
  const pending = orders.filter((o) => OPEN_ORDER.includes(o.status));
  const delivered = orders.filter((o) => ["delivered", "reviewed"].includes(o.status));
  const spend = delivered.reduce((s, o) => s + o.qtyKg * (o.agreedPrice ?? o.offeredPrice), 0);
  const crops = new Set(listings.map((l) => l.crop));

  return [
    { label: "Listings available", value: String(listings.length), hint: `${crops.size} crop categories` },
    { label: "Orders placed", value: String(orders.length), hint: `${pending.length} awaiting seller` },
    { label: "Delivered", value: String(delivered.length), hint: "Received and confirmed" },
    { label: "Total spend", value: formatNaira(spend), hint: "On delivered orders" },
    { label: "Open enquiries", value: String(pending.length), hint: "Negotiations in progress" },
  ];
}

/* ------------------------------------------------------------------ */
/* Supplier                                                            */
/* ------------------------------------------------------------------ */
export function supplierStats(db: AppDB, user: User): StatItem[] {
  const products = db.inputProducts.filter((p) => p.supplierId === user.id);
  const live = products.filter((p) => p.active);
  const orders = db.inputOrders.filter((o) => o.supplierId === user.id);
  const open = orders.filter((o) => ["placed", "confirmed", "processing", "dispatched"].includes(o.status));
  const revenue = orders.filter((o) => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0);
  const lowStock = products.filter((p) => p.stock <= 10);

  return [
    { label: "Live products", value: String(live.length), hint: `${products.length} in catalogue` },
    { label: "Open orders", value: String(open.length), hint: "Awaiting processing or delivery" },
    { label: "Settled revenue", value: formatNaira(revenue), hint: `${orders.length} orders lifetime` },
    { label: "Low stock lines", value: String(lowStock.length), hint: "At or below 10 units" },
  ];
}

/* ------------------------------------------------------------------ */
/* Transport                                                           */
/* ------------------------------------------------------------------ */
export function transportStats(db: AppDB, user: User): StatItem[] {
  const vehicles = db.vehicles.filter((v) => v.transporterId === user.id);
  const service = db.transportServices.find((s) => s.transporterId === user.id);
  const bookings = db.transportBookings.filter((b) => b.transporterId === user.id);
  const requested = bookings.filter((b) => b.status === "requested");
  const active = bookings.filter((b) => ["accepted", "in_transit"].includes(b.status));
  const delivered = bookings.filter((b) => ["delivered", "completed"].includes(b.status));
  const earned = bookings.filter((b) => b.paymentStatus === "paid").reduce((s, b) => s + (b.quotedPrice ?? 0), 0);
  const tonnes = delivered.reduce((s, b) => s + b.weightKg, 0) / 1000;

  return [
    { label: "Vehicles", value: String(vehicles.length), hint: service ? `${service.coverageStates.length} states covered` : "No coverage set" },
    { label: "Awaiting quote", value: String(requested.length), hint: "Requests not yet priced" },
    { label: "In progress", value: String(active.length), hint: "Accepted or on the road" },
    { label: "Delivered volume", value: `${tonnes.toFixed(1)} t`, hint: `${delivered.length} completed trips` },
    { label: "Settled earnings", value: formatNaira(earned), hint: "Bookings marked paid" },
  ];
}

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */
export function storageStats(db: AppDB, user: User): StatItem[] {
  const facilities = db.storageFacilities.filter((f) => f.providerId === user.id);
  const bookings = db.storageBookings.filter((b) => b.providerId === user.id);
  const pending = bookings.filter((b) => b.status === "requested");
  const stored = bookings.filter((b) => b.status === "stored");
  const capacity = facilities.reduce((s, f) => s + f.capacityTonnes, 0);
  const occupied = facilities.reduce((s, f) => s + f.occupiedTonnes, 0);
  const revenue = bookings.filter((b) => b.paymentStatus === "paid").reduce((s, b) => s + b.total, 0);

  return [
    { label: "Facilities", value: String(facilities.length), hint: `${facilities.filter((f) => f.active).length} live` },
    { label: "Capacity", value: `${capacity.toLocaleString("en-NG")} t`, hint: `${pct(occupied, capacity)} filled` },
    { label: "Space requests", value: String(pending.length), hint: "Awaiting your decision" },
    { label: "Tonnes in store", value: `${occupied.toFixed(1)} t`, hint: `${stored.length} active bookings` },
    { label: "Recorded revenue", value: formatNaira(revenue), hint: "Bookings marked paid" },
  ];
}

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */
export function adminStats(db: AppDB): StatItem[] {
  const verified = db.users.filter((u) => u.verification === "verified").length;
  const pending = db.users.filter((u) => u.verification !== "verified").length;
  const transactions = db.orders.length + db.inputOrders.length + db.transportBookings.length + db.storageBookings.length;
  const gmv = db.orders
    .filter((o) => ["delivered", "reviewed"].includes(o.status))
    .reduce((s, o) => s + o.qtyKg * (o.agreedPrice ?? o.offeredPrice), 0);
  const credit = db.loanApps.reduce((s, a) => s + (a.disbursedAmount ?? 0), 0);

  return [
    { label: "Accounts", value: String(db.users.length), hint: `${verified} verified · ${pending} pending` },
    { label: "Listings", value: String(db.listings.length), hint: `${new Set(db.listings.map((l) => l.crop)).size} crop categories` },
    { label: "Orders", value: String(db.orders.length), hint: "Produce trades on record" },
    { label: "Transactions", value: String(transactions), hint: "Across every marketplace" },
    { label: "Traded value", value: formatNaira(gmv), hint: "Delivered and reviewed orders" },
    { label: "Credit disbursed", value: formatNaira(credit), hint: `${db.loanApps.length} loan applications` },
    { label: "Pending verifications", value: String(pending), hint: "Awaiting a manual check" },
  ];
}

/* ------------------------------------------------------------------ */
/* Dispatcher                                                          */
/* ------------------------------------------------------------------ */
export function roleStats(db: AppDB, user: User): StatItem[] {
  switch (user.role as Role) {
    case "farmer":
      return farmerStats(db, user);
    case "lender":
      return lenderStats(db, user);
    case "investor":
      return investorStats(db, user);
    case "government":
      return governmentStats(db, user);
    case "buyer":
      return buyerStats(db, user);
    case "input_supplier":
      return supplierStats(db, user);
    case "transport":
      return transportStats(db, user);
    case "storage":
      return storageStats(db, user);
    case "admin":
      return adminStats(db);
    default:
      return [];
  }
}

/* ------------------------------------------------------------------ */
/* Generic report rows (reused by Reports / Records tabs)              */
/* ------------------------------------------------------------------ */
export interface ReportRow {
  id: string;
  ref: string;
  title: string;
  counterparty: string;
  amount: number;
  status: string;
  payment: string;
  at: string;
}

function nameOf(db: AppDB, id: string): string {
  const u = db.users.find((x) => x.id === id);
  return u ? u.organization || u.businessName || u.name : "—";
}

// Builds a unified transaction ledger relevant to a given user from the real
// marketplace tables. Admin gets everything; other roles get rows they are a
// party to. Money values are naira amounts.
export function roleReports(db: AppDB, user: User): ReportRow[] {
  const rows: ReportRow[] = [];
  const mine = (ids: string[]) => user.role === "admin" || ids.includes(user.id);

  for (const o of db.orders) {
    if (!mine([o.farmerId, o.buyerId])) continue;
    rows.push({
      id: o.id,
      ref: o.ref ?? o.id.slice(0, 8),
      title: `${formatKg(o.qtyKg)} ${o.crop}`,
      counterparty: nameOf(db, o.buyerId === user.id ? o.farmerId : o.buyerId),
      amount: o.qtyKg * (o.agreedPrice ?? o.offeredPrice),
      status: o.status,
      payment: o.paymentStatus ?? "unpaid",
      at: o.createdAt,
    });
  }
  for (const o of db.inputOrders) {
    if (!mine([o.supplierId, o.customerId])) continue;
    rows.push({
      id: o.id,
      ref: o.ref,
      title: `${o.qty} × ${o.productName}`,
      counterparty: nameOf(db, o.customerId === user.id ? o.supplierId : o.customerId),
      amount: o.total,
      status: o.status,
      payment: o.paymentStatus,
      at: o.createdAt,
    });
  }
  for (const b of db.transportBookings) {
    if (!mine([b.transporterId, b.customerId])) continue;
    rows.push({
      id: b.id,
      ref: b.ref,
      title: `${b.cargo} · ${b.pickup} → ${b.dropoff}`,
      counterparty: nameOf(db, b.customerId === user.id ? b.transporterId : b.customerId),
      amount: b.quotedPrice ?? 0,
      status: b.status,
      payment: b.paymentStatus,
      at: b.createdAt,
    });
  }
  for (const b of db.storageBookings) {
    if (!mine([b.providerId, b.customerId])) continue;
    rows.push({
      id: b.id,
      ref: b.ref,
      title: `${b.tonnes} t ${b.crop} · ${b.months} mo`,
      counterparty: nameOf(db, b.customerId === user.id ? b.providerId : b.customerId),
      amount: b.total,
      status: b.status,
      payment: b.paymentStatus,
      at: b.createdAt,
    });
  }
  for (const a of db.loanApps) {
    if (!mine([a.farmerId, a.lenderId])) continue;
    rows.push({
      id: a.id,
      ref: a.id.slice(0, 8),
      title: `Loan · ${a.purpose}`,
      counterparty: nameOf(db, a.farmerId === user.id ? a.lenderId : a.farmerId),
      amount: a.disbursedAmount ?? a.amount,
      status: a.status,
      payment: a.status === "closed" ? "paid" : a.status === "disbursed" || a.status === "repaying" ? "unpaid" : "unpaid",
      at: a.submittedAt,
    });
  }
  for (const o of db.investmentOffers) {
    if (!mine([o.investorId, o.farmerId])) continue;
    rows.push({
      id: o.id,
      ref: o.ref,
      title: "Investment offer",
      counterparty: nameOf(db, o.investorId === user.id ? o.farmerId : o.investorId),
      amount: o.amount,
      status: o.status,
      payment: o.status === "committed" ? "paid" : "unpaid",
      at: o.createdAt,
    });
  }

  return rows.sort((a, b) => b.at.localeCompare(a.at));
}
