import { toast } from "sonner";
import { supabase } from "../integrations/supabase/client";
import type {
  InputOrder,
  InputOrderStatus,
  InputProduct,
  PaymentStatus,
  Review,
  StorageBooking,
  StorageBookingStatus,
  StorageFacility,
  TransportBooking,
  TransportBookingStatus,
  TransportService,
  TxHistoryEntry,
  Vehicle,
  OrderMessage,
} from "../types";
import { getDB, nowISO, refresh, uid } from "./store";

// The generated Database stub has no table definitions, so the client is
// handled untyped here and every column mapping stays explicit.
const db = supabase as any;

export const PLATFORM_EMAIL_DOMAIN = "agromoni.ng";

/** Category fallbacks used when a catalogue row has no photograph yet. */
export const CATEGORY_IMAGE: Record<string, string> = {
  fertilizers:
    "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/npk-fertilizer-sacks-9aa08f1c-1796749709433.webp",
  seeds: "https://images.pexels.com/photos/1346292/pexels-photo-1346292.jpeg?auto=compress&cs=tinysrgb&w=1600",
  crop_protection: "https://picsum.photos/id/808/1600/1000",
  machinery: "https://picsum.photos/id/491/1600/1000",
  irrigation:
    "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/drip-irrigation-tubing-fbdc4c26-1796749710992.webp",
  animal_feed:
    "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/poultry-feed-pellets-35d122d2-1796749715078.webp",
  tools: "https://picsum.photos/id/491/1600/1000",
  other:
    "https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/drip-irrigation-tubing-fbdc4c26-1796749710992.webp",
};

export function productImage(product: Pick<InputProduct, "photo" | "category">): string {
  return product.photo || CATEGORY_IMAGE[product.category] || CATEGORY_IMAGE.other;
}

/** AGM-IN-… / AGM-TR-… / AGM-ST-… — the unique constraint enforces uniqueness. */
export function makeRef(prefix: "IN" | "TR" | "ST"): string {
  return `AGM-${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

export function appendHistory(
  history: TxHistoryEntry[] | undefined,
  status: string,
  by: string,
): TxHistoryEntry[] {
  return [...(history ?? []), { status, at: nowISO(), by }];
}

export function threadKey(a: string, b: string): string {
  return [a, b].sort().join(":");
}

async function me(): Promise<string | null> {
  const { data } = await db.auth.getSession();
  return data.session?.user?.id ?? null;
}

function fail(context: string, error: { message?: string } | null): boolean {
  if (error) {
    toast.error(`${context}: ${error.message || "something went wrong"}`);
    return true;
  }
  return false;
}

export async function notify(
  userId: string,
  kind: string,
  title: string,
  body: string,
): Promise<void> {
  if (!userId) return;
  const { error } = await db.from("notifications").insert({ user_id: userId, kind, title, body });
  if (error) toast.error(`Notification not delivered: ${error.message}`);
}

export function userName(id: string): string {
  const found = getDB().users.find((u) => u.id === id);
  return found?.businessName || found?.name || "Counterparty";
}

/* ------------------------------------------------------------------ */
/* Business profile                                                    */
/* ------------------------------------------------------------------ */

export async function saveBusinessProfile(patch: {
  name?: string;
  businessName?: string;
  cacNumber?: string;
  phone?: string;
  state?: string;
  lga?: string;
  bio?: string;
}): Promise<boolean> {
  const id = await me();
  if (!id) return false;
  const row: any = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.businessName !== undefined) row.business_name = patch.businessName;
  if (patch.cacNumber !== undefined) row.cac_number = patch.cacNumber;
  if (patch.phone !== undefined) row.phone = patch.phone;
  if (patch.state !== undefined) row.state = patch.state;
  if (patch.lga !== undefined) row.lga = patch.lga;
  if (patch.bio !== undefined) row.bio = patch.bio;
  const { error } = await db.from("profiles").update(row).eq("id", id);
  if (fail("Could not save business details", error)) return false;
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Input catalogue                                                     */
/* ------------------------------------------------------------------ */

export type InputProductDraft = Omit<InputProduct, "id" | "supplierId" | "createdAt"> & {
  id?: string;
};

export async function saveInputProduct(draft: InputProductDraft): Promise<boolean> {
  const supplierId = await me();
  if (!supplierId) {
    toast.error("Sign in to manage the catalogue.");
    return false;
  }
  const row = {
    supplier_id: supplierId,
    category: draft.category,
    name: draft.name,
    description: draft.description,
    photo: draft.photo,
    price: draft.price,
    unit: draft.unit,
    stock: draft.stock,
    delivery_states: draft.deliveryStates,
    brand: draft.brand,
    reg_number: draft.regNumber,
    active: draft.active,
  };
  const existing = Boolean(draft.id) && getDB().inputProducts.some((p) => p.id === draft.id);
  const { error } = existing
    ? await db.from("input_products").update(row).eq("id", draft.id)
    : await db.from("input_products").insert({ ...row, id: draft.id || uid("prd") });
  if (fail("Could not save product", error)) return false;
  toast.success(existing ? "Product updated." : "Product published to the catalogue.");
  await refresh();
  return true;
}

export async function setProductActive(id: string, active: boolean): Promise<boolean> {
  const { error } = await db.from("input_products").update({ active }).eq("id", id);
  if (fail("Could not update product", error)) return false;
  toast.success(active ? "Product is live." : "Product hidden from buyers.");
  await refresh();
  return true;
}

export async function deleteInputProduct(id: string): Promise<boolean> {
  const { error } = await db.from("input_products").delete().eq("id", id);
  if (fail("Could not remove product", error)) return false;
  toast.success("Product removed from the catalogue.");
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Input orders                                                        */
/* ------------------------------------------------------------------ */

export async function placeInputOrder(input: {
  product: InputProduct;
  qty: number;
  deliveryLocation: string;
  buyerId?: string;
}): Promise<InputOrder | null> {
  const customerId = input.buyerId ?? (await me());
  if (!customerId) {
    toast.error("Sign in to place an order.");
    return null;
  }
  const ref = makeRef("IN");
  const total = input.qty * input.product.price;
  const row = {
    ref,
    product_id: input.product.id,
    supplier_id: input.product.supplierId,
    customer_id: customerId,
    product_name: input.product.name,
    qty: input.qty,
    unit_price: input.product.price,
    total,
    delivery_location: input.deliveryLocation,
    status: "placed" as InputOrderStatus,
    history: appendHistory([], "placed", "Farmer"),
    messages: [],
  };
  const { data, error } = await db.from("input_orders").insert(row).select("*").single();
  if (fail("Could not place order", error)) return null;
  await notify(
    input.product.supplierId,
    "input_order",
    `New input order ${ref}`,
    `${input.qty} × ${input.product.name} for ${input.deliveryLocation}.`,
  );
  await refresh();
  return data as InputOrder;
}

async function moveOrder(
  table: "input_orders" | "transport_bookings" | "storage_bookings",
  row: { id: string; history?: TxHistoryEntry[] },
  status: string,
  actor: string,
  extra: Record<string, unknown> = {},
): Promise<boolean> {
  const { error } = await db
    .from(table)
    .update({ ...extra, status, history: appendHistory(row.history, status, actor) })
    .eq("id", row.id);
  if (fail("Could not update the transaction", error)) return false;
  await refresh();
  return true;
}

export async function setInputOrderStatus(
  order: InputOrder,
  status: InputOrderStatus,
  actor = "Supplier",
): Promise<boolean> {
  const ok = await moveOrder("input_orders", order, status, actor);
  if (!ok) return false;
  const recipient = actor === "Supplier" ? order.customerId : order.supplierId;
  await notify(recipient, "input_order", `${order.ref} — ${status}`, `${order.productName} is now ${status}.`);
  toast.success(`Order ${order.ref} marked ${status}.`);
  return true;
}

export async function setPaymentStatus(
  table: "input_orders" | "transport_bookings" | "storage_bookings",
  id: string,
  paymentStatus: PaymentStatus,
): Promise<boolean> {
  const { error } = await db.from(table).update({ payment_status: paymentStatus }).eq("id", id);
  if (fail("Could not record the payment", error)) return false;
  toast.success(`Payment marked ${paymentStatus}.`);
  await refresh();
  return true;
}

export async function appendOrderMessage(
  table: "input_orders" | "transport_bookings" | "storage_bookings",
  row: { id: string; messages?: OrderMessage[] },
  from: "buyer" | "farmer" | "supplier" | "transporter" | "operator",
  text: string,
): Promise<boolean> {
  const messages: OrderMessage[] = [
    ...(row.messages ?? []),
    { id: `msg_${Date.now().toString(36)}`, at: nowISO(), from, text },
  ];
  const { error } = await db.from(table).update({ messages }).eq("id", row.id);
  if (fail("Could not send the message", error)) return false;
  await refresh();
  return true;
}

export async function saveReview(
  table: "input_orders" | "transport_bookings" | "storage_bookings",
  id: string,
  review: Review,
): Promise<boolean> {
  const { error } = await db.from(table).update({ review }).eq("id", id);
  if (fail("Could not save your review", error)) return false;
  toast.success("Review saved.");
  await refresh();
  return true;
}

/* ------------------------------------------------------------------ */
/* Transport                                                           */
/* ------------------------------------------------------------------ */

export async function saveVehicle(draft: Omit<Vehicle, "id" | "transporterId" | "createdAt"> & { id?: string }): Promise<boolean> {
  const transporterId = await me();
  if (!transporterId) return false;
  const row = {
    transporter_id: transporterId,
    type: draft.type,
    plate: draft.plate,
    capacity_kg: draft.capacityKg,
    photo: draft.photo,
  };
  const existing = Boolean(draft.id) && getDB().vehicles.some((v) => v.id === draft.id);
  const { error } = existing
    ? await db.from("vehicles").update(row).eq("id", draft.id)
    : await db.from("vehicles").insert(row);
  if (fail("Could not save vehicle", error)) return false;
  toast.success(existing ? "Vehicle updated." : "Vehicle added to your fleet.");
  await refresh();
  return true;
}

export async function deleteVehicle(id: string): Promise<boolean> {
  const { error } = await db.from("vehicles").delete().eq("id", id);
  if (fail("Could not remove vehicle", error)) return false;
  await refresh();
  return true;
}

export async function saveTransportService(input: {
  coverageStates: string[];
  ratePerKm: number;
  minCharge: number;
  available: boolean;
  notes: string;
}): Promise<boolean> {
  const transporterId = await me();
  if (!transporterId) return false;
  const row = {
    transporter_id: transporterId,
    coverage_states: input.coverageStates,
    rate_per_km: input.ratePerKm,
    min_charge: input.minCharge,
    available: input.available,
    notes: input.notes,
  };
  const { error } = await db
    .from("transport_services")
    .upsert(row, { onConflict: "transporter_id" });
  if (fail("Could not save your haulage terms", error)) return false;
  toast.success("Haulage terms saved.");
  await refresh();
  return true;
}

export async function createTransportBooking(input: {
  transporterId: string;
  cargo: string;
  weightKg: number;
  pickup: string;
  dropoff: string;
  pickupDate: string;
  orderId?: string;
}): Promise<boolean> {
  const customerId = await me();
  if (!customerId) {
    toast.error("Sign in to request haulage.");
    return false;
  }
  const ref = makeRef("TR");
  const { error } = await db.from("transport_bookings").insert({
    ref,
    transporter_id: input.transporterId,
    customer_id: customerId,
    cargo: input.cargo,
    weight_kg: input.weightKg,
    pickup: input.pickup,
    dropoff: input.dropoff,
    pickup_date: input.pickupDate || null,
    order_id: input.orderId ?? null,
    status: "requested",
    history: appendHistory([], "requested", "Farmer"),
    messages: [],
  });
  if (fail("Could not request haulage", error)) return false;
  await notify(
    input.transporterId,
    "transport_request",
    `New haulage request ${ref}`,
    `${input.cargo} · ${input.pickup} to ${input.dropoff}.`,
  );
  toast.success(`Request ${ref} sent to the transporter.`);
  await refresh();
  return true;
}

export async function quoteTransport(
  booking: TransportBooking,
  price: number,
): Promise<boolean> {
  const ok = await moveOrder("transport_bookings", booking, "quoted", "Transporter", {
    quoted_price: price,
  });
  if (!ok) return false;
  await notify(
    booking.customerId,
    "transport_quote",
    `${booking.ref} quoted`,
    `The transporter quoted ₦${Math.round(price).toLocaleString("en-NG")} for your haulage request.`,
  );
  toast.success(`Quotation of ₦${Math.round(price).toLocaleString("en-NG")} sent.`);
  return true;
}

export async function setTransportBookingStatus(
  booking: TransportBooking,
  status: TransportBookingStatus,
  actor = "Transporter",
): Promise<boolean> {
  const ok = await moveOrder("transport_bookings", booking, status, actor);
  if (!ok) return false;
  const recipient = actor === "Transporter" ? booking.customerId : booking.transporterId;
  await notify(recipient, "transport_status", `${booking.ref} — ${status}`, `${booking.cargo} is now ${status}.`);
  toast.success(`Booking ${booking.ref} marked ${status}.`);
  return true;
}

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

export async function saveFacility(
  draft: Omit<StorageFacility, "id" | "providerId" | "createdAt" | "occupiedTonnes"> & { id?: string },
): Promise<boolean> {
  const providerId = await me();
  if (!providerId) return false;
  const row = {
    provider_id: providerId,
    name: draft.name,
    state: draft.state,
    lga: draft.lga,
    type: draft.type,
    capacity_tonnes: draft.capacityTonnes,
    conditions: draft.conditions,
    supported_crops: draft.supportedCrops,
    rate_per_tonne_month: draft.ratePerTonneMonth,
    photo: draft.photo,
    active: draft.active,
  };
  const existing = Boolean(draft.id) && getDB().storageFacilities.some((f) => f.id === draft.id);
  const { error } = existing
    ? await db.from("storage_facilities").update(row).eq("id", draft.id)
    : await db.from("storage_facilities").insert(row);
  if (fail("Could not save facility", error)) return false;
  toast.success(existing ? "Facility updated." : "Facility published.");
  await refresh();
  return true;
}

export async function setFacilityActive(id: string, active: boolean): Promise<boolean> {
  const { error } = await db.from("storage_facilities").update({ active }).eq("id", id);
  if (fail("Could not update facility", error)) return false;
  await refresh();
  return true;
}

export async function createStorageBooking(input: {
  facility: StorageFacility;
  crop: string;
  tonnes: number;
  startDate: string;
  months: number;
  orderId?: string;
}): Promise<boolean> {
  const customerId = await me();
  if (!customerId) {
    toast.error("Sign in to book storage.");
    return false;
  }
  const ref = makeRef("ST");
  const total = input.tonnes * input.months * input.facility.ratePerTonneMonth;
  const { error } = await db.from("storage_bookings").insert({
    ref,
    facility_id: input.facility.id,
    provider_id: input.facility.providerId,
    customer_id: customerId,
    crop: input.crop,
    tonnes: input.tonnes,
    start_date: input.startDate || null,
    months: input.months,
    total,
    order_id: input.orderId ?? null,
    status: "requested",
    history: appendHistory([], "requested", "Farmer"),
    messages: [],
  });
  if (fail("Could not request storage", error)) return false;
  await notify(
    input.facility.providerId,
    "storage_request",
    `New storage request ${ref}`,
    `${input.tonnes} t of ${input.crop} at ${input.facility.name}.`,
  );
  toast.success(`Request ${ref} sent to the operator.`);
  await refresh();
  return true;
}

export async function setStorageBookingStatus(
  booking: StorageBooking,
  status: StorageBookingStatus,
  actor = "Operator",
): Promise<boolean> {
  const extra: Record<string, unknown> = {};
  if (status === "stored") extra.check_in_at = nowISO();
  if (status === "checked_out") extra.check_out_at = nowISO();
  const ok = await moveOrder("storage_bookings", booking, status, actor, extra);
  if (!ok) return false;
  const recipient = actor === "Operator" ? booking.customerId : booking.providerId;
  await notify(recipient, "storage_status", `${booking.ref} — ${status}`, `${booking.tonnes} t of ${booking.crop} is now ${status}.`);
  toast.success(`Booking ${booking.ref} marked ${status}.`);
  return true;
}

/* ------------------------------------------------------------------ */
/* Messaging + notifications                                           */
/* ------------------------------------------------------------------ */

export async function sendMessage(recipientId: string, body: string): Promise<boolean> {
  const senderId = await me();
  if (!senderId) {
    toast.error("Sign in to send messages.");
    return false;
  }
  const text = body.trim();
  if (!text) {
    toast.error("Write a message before sending.");
    return false;
  }
  const { error } = await db.from("messages").insert({
    thread_key: threadKey(senderId, recipientId),
    sender_id: senderId,
    recipient_id: recipientId,
    body: text,
  });
  if (fail("Could not send the message", error)) return false;
  await notify(recipientId, "message", "New message", text.slice(0, 140));
  await refresh();
  return true;
}

export async function markNotificationRead(id: string): Promise<boolean> {
  const { error } = await db.from("notifications").update({ read: true }).eq("id", id);
  if (fail("Could not update the notification", error)) return false;
  await refresh();
  return true;
}

export async function markAllNotificationsRead(ids: string[]): Promise<boolean> {
  if (!ids.length) return true;
  const { error } = await db.from("notifications").update({ read: true }).in("id", ids);
  if (fail("Could not update notifications", error)) return false;
  await refresh();
  return true;
}