import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle,
  EnvelopeSimple,
  Plus,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { AppDB, Crop, Listing, Order, User } from "../../types";
import { formatKg, formatNaira } from "../../types";
import {
  deleteListing,
  nowISO,
  saveListing,
  setListingStatus,
  updateOrder,
  uploadMedia,
  uid,
} from "../../lib/store";
import { produceImage } from "../../data/seed";
import { CropSelect } from "../../components/CropPicker";
import {
  Avatar,
  EmptyState,
  Field,
  SectionKicker,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
} from "../../components/Shell";

export function MarketplacePanel({ user, db }: { user: User; db: AppDB }) {
  const listings = db.listings.filter((item) => item.farmerId === user.id);
  const orders = db.orders.filter((item) => item.farmerId === user.id);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [creating, setCreating] = useState(false);

  const remove = (listing: Listing) => {
    void deleteListing(listing.id).then((ok) => {
      if (ok) toast.success("Listing removed");
    });
  };

  const toggleSold = (listing: Listing) => {
    void setListingStatus(listing.id, listing.status === "available" ? "sold" : "available");
  };

  return (
    <div className="grid gap-6">
      <section className={`${panel} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionKicker index="01" label="Your stock" />
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              {listings.length} produce listing{listings.length === 1 ? "" : "s"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setCreating((value) => !value);
            }}
            className={btnPrimary}
          >
            <Plus size={17} weight="bold" /> New listing
          </button>
        </div>

        <AnimatePresence initial={false}>
          {creating || editing ? (
            <motion.div
              initial={{ height: 0, opacity: 1 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0 }}
              className="overflow-hidden"
            >
              <ListingForm
                user={user}
                listing={editing}
                onDone={() => {
                  setCreating(false);
                  setEditing(null);
                }}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="mt-5 grid gap-3">
          {listings.map((listing) => (
            <div
              key={listing.id}
              className="flex flex-col gap-3 rounded-xl border border-line p-3 sm:flex-row sm:items-center"
            >
              <img
                src={listing.photo}
                alt={`${listing.crop} listed for sale`}
                width={96}
                height={96}
                loading="lazy"
                className="h-24 w-full rounded-lg object-cover sm:w-24"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg font-semibold tracking-tight">{listing.crop}</p>
                  <StatusBadge status={listing.status} />
                  <span className="rounded-md bg-canvas px-2 py-0.5 text-[13px] font-semibold text-muted-ink">
                    Grade {listing.grade}
                  </span>
                </div>
                <p className="text-[13px] text-muted-ink">
                  {formatKg(listing.qtyKg)} · {formatNaira(listing.pricePerKg)}/kg · {listing.lga},{" "}
                  {listing.state}
                </p>
                <p className="mt-1 line-clamp-2 text-base text-muted-ink">{listing.description}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button type="button" onClick={() => toggleSold(listing)} className={btnGhost}>
                  {listing.status === "available" ? "Mark sold" : "Relist"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setEditing(listing);
                  }}
                  className={btnGhost}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(listing)}
                  aria-label={`Delete ${listing.crop} listing`}
                  className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-line text-muted-ink transition hover:border-[#a32a1e]/40 hover:text-[#a32a1e]"
                >
                  <Trash size={17} />
                </button>
              </div>
            </div>
          ))}
          {!listings.length ? (
            <EmptyState
              title="No listings yet"
              description="Publish your first crop with a grade, quantity and asking price per kilo."
            />
          ) : null}
        </div>
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label="Enquiries & offers" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Buyer desk</h2>
        <div className="mt-4 grid gap-3">
          {orders.map((order) => (
            <EnquiryCard key={order.id} order={order} db={db} />
          ))}
          {!orders.length ? (
            <EmptyState
              title="No buyer enquiries"
              description="Enquiries, counter-offers and confirmed orders from buyers land here."
              glyph={EnvelopeSimple}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}

function EnquiryCard({ order, db }: { order: Order; db: AppDB }) {
  const buyer = db.users.find((item) => item.id === order.buyerId);
  const [counter, setCounter] = useState(String(Math.round(order.offeredPrice + 15)));

  const accept = () => {
    const messages = [
      ...order.messages,
      {
        at: nowISO(),
        from: "farmer" as const,
        text: `Offer accepted at ${formatNaira(order.offeredPrice)} per kg. Preparing the consignment.`,
      },
    ];
    void updateOrder(order.id, { status: "ordered", agreedPrice: order.offeredPrice, messages }).then(
      (ok) => {
        if (ok) toast.success("Offer accepted — order confirmed");
      },
    );
  };

  const sendCounter = () => {
    const price = Number(counter);
    if (!price || price <= 0) {
      toast.error("Enter a valid counter price per kilo.");
      return;
    }
    const messages = [
      ...order.messages,
      {
        at: nowISO(),
        from: "farmer" as const,
        text: `I can do ${formatNaira(price)} per kg for ${formatKg(order.qtyKg)} with bagging included.`,
      },
    ];
    void updateOrder(order.id, { status: "negotiating", agreedPrice: price, messages }).then((ok) => {
      if (ok) toast.success("Counter-offer sent to the buyer");
    });
  };

  const markDelivered = () => {
    void updateOrder(order.id, { status: "delivered" }).then((ok) => {
      if (ok) toast.success("Marked as delivered — the buyer will confirm receipt");
    });
  };

  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Avatar name={buyer?.organization ?? buyer?.name ?? "Buyer"} size={34} />
          <div>
            <p className="text-sm font-semibold text-ink">
              {buyer?.organization ?? buyer?.name ?? "Buyer"}
            </p>
            <p className="text-[13px] text-muted-ink">
              {formatKg(order.qtyKg)} {order.crop} · offer {formatNaira(order.offeredPrice)}/kg
            </p>
          </div>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <ul className="mt-3 space-y-2 border-l border-line pl-3">
        {order.messages.slice(-3).map((message, index) => (
          <li key={`${message.at}-${index}`} className="text-[13px] text-muted-ink">
            <span className="font-semibold uppercase tracking-[0.06em] text-ink">
              {message.from === "farmer" ? "You" : "Buyer"}:
            </span>{" "}
            {message.text}
          </li>
        ))}
      </ul>

      {["enquiry", "quoted", "negotiating"].includes(order.status) ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={accept} className={btnPrimary}>
            <CheckCircle size={17} weight="bold" /> Accept {formatNaira(order.offeredPrice)}/kg
          </button>
          <div className="flex items-center gap-2">
            <input
              aria-label="Counter price per kilo"
              type="number"
              min="1"
              value={counter}
              onChange={(event) => setCounter(event.target.value)}
              className={`${inputCls} w-28 py-2`}
            />
            <button type="button" onClick={sendCounter} className={btnGhost}>
              Counter
            </button>
          </div>
        </div>
      ) : null}
      {order.status === "ordered" ? (
        <button type="button" onClick={markDelivered} className={`${btnGhost} mt-3`}>
          Mark as delivered
        </button>
      ) : null}
      {order.review ? (
        <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-[13px] text-muted-ink">
          <span className="font-semibold text-ink">Buyer review ({order.review.rating}/5):</span>{" "}
          {order.review.comment}
        </p>
      ) : null}
      <LinkedBookingChips orderId={order.id} db={db} />
    </div>
  );
}

function LinkedBookingChips({ orderId, db }: { orderId: string; db: AppDB }) {
  const chips = [
    ...db.transportBookings
      .filter((booking) => booking.orderId === orderId)
      .map((booking) => `Transport: ${booking.status.replace(/_/g, " ")}`),
    ...db.storageBookings
      .filter((booking) => booking.orderId === orderId)
      .map((booking) => `Storage: ${booking.status.replace(/_/g, " ")}`),
  ];

  if (chips.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <span
          key={chip}
          className="rounded-full border border-leaf/30 bg-leaf-soft px-2.5 py-1 text-[13px] font-medium capitalize text-leaf-dark"
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

function ListingForm({
  user,
  listing,
  onDone,
}: {
  user: User;
  listing: Listing | null;
  onDone: () => void;
}) {
  const [crop, setCrop] = useState<Crop>(listing?.crop ?? "Maize");
  const [qtyKg, setQtyKg] = useState(String(listing?.qtyKg ?? 1000));
  const [grade, setGrade] = useState<"A" | "B" | "C">(listing?.grade ?? "A");
  const [pricePerKg, setPricePerKg] = useState(String(listing?.pricePerKg ?? 400));
  const [description, setDescription] = useState(listing?.description ?? "");
  const [photo, setPhoto] = useState<string>(listing?.photo ?? produceImage(listing?.crop ?? "Maize"));
  const [busy, setBusy] = useState(false);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      setBusy(true);
      setPhoto(await uploadMedia(file, "listings"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const quantity = Number(qtyKg);
    const price = Number(pricePerKg);
    if (!quantity || quantity <= 0 || !price || price <= 0) {
      toast.error("Enter a quantity and price per kilo above zero.");
      return;
    }
    const record: Listing = {
      id: listing?.id ?? uid("lst"),
      farmerId: user.id,
      crop,
      photo,
      qtyKg: quantity,
      grade,
      pricePerKg: price,
      state: listing?.state ?? user.state ?? "Kaduna",
      lga: listing?.lga ?? user.lga ?? "Zaria",
      status: listing?.status ?? "available",
      description: description || `${crop} available at the farm gate.`,
      createdAt: listing?.createdAt ?? nowISO(),
    };
    void saveListing(record).then((ok) => {
      if (ok) {
        toast.success(listing ? "Listing updated" : "Listing published");
        onDone();
      }
    });
  };

  return (
    <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
      <p className="font-display text-lg font-semibold tracking-tight">
        {listing ? `Edit ${listing.crop} listing` : "Publish new produce"}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Crop" htmlFor="listing-crop">
          <CropSelect
            id="listing-crop"
            value={crop}
            onChange={(next) => {
              setCrop(next);
              if (!listing) setPhoto(produceImage(next));
            }}
          />
        </Field>
        <Field label="Grade" htmlFor="listing-grade">
          <select
            id="listing-grade"
            className={inputCls}
            value={grade}
            onChange={(event) => setGrade(event.target.value as "A" | "B" | "C")}
          >
            <option value="A">Grade A — sorted, dry</option>
            <option value="B">Grade B — standard</option>
            <option value="C">Grade C — bulk / processing</option>
          </select>
        </Field>
        <Field label="Quantity (kg)" htmlFor="listing-qty">
          <input
            id="listing-qty"
            type="number"
            min="1"
            className={inputCls}
            value={qtyKg}
            onChange={(event) => setQtyKg(event.target.value)}
          />
        </Field>
        <Field label="Price per kg (₦)" htmlFor="listing-price">
          <input
            id="listing-price"
            type="number"
            min="1"
            className={inputCls}
            value={pricePerKg}
            onChange={(event) => setPricePerKg(event.target.value)}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field
          label="Description"
          htmlFor="listing-desc"
          hint="Moisture, bagging, loading and location details help buyers decide."
        >
          <textarea
            id="listing-desc"
            rows={3}
            className={inputCls}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Dried yellow maize, hand-sorted, 100 kg sacks, moisture 12%."
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <img
          src={photo}
          alt="Listing preview"
          width={64}
          height={64}
          className="h-16 w-16 rounded-lg object-cover"
        />
        <label className={`${btnGhost} cursor-pointer`}>
          <UploadSimple size={17} /> {busy ? "Reading file…" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => void pickPhoto(event.target.files?.[0])}
          />
        </label>
        <button type="button" onClick={save} className={btnPrimary}>
          {listing ? "Save changes" : "Publish listing"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="text-sm font-semibold text-muted-ink hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}