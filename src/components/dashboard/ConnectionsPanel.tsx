// Role-agnostic connections panel: every counterparty is derived from a real
// shared database row (orders, applications, offers, bookings, consents).
import { useMemo } from "react";
import { EnvelopeSimple, Users } from "@phosphor-icons/react";
import type { User } from "../../types";
import { formatDate } from "../../types";
import { useStore } from "../../lib/store";
import { Avatar, EmptyState, btnGhost, panel } from "../Shell";

type Store = ReturnType<typeof useStore>;

type Link = { group: string; partyId: string; status: string; at: string };

type Party = {
  id: string;
  name: string;
  role: string;
  records: number;
  status: string;
  at: string;
};

type Group = { label: string; parties: Party[] };

const GROUP_ORDER = [
  "Produce buyers",
  "Farmers I buy from",
  "Financial institutions",
  "Farmers financed",
  "Agricultural investors",
  "Farmers backed",
  "Government agencies",
  "Farmers in programmes",
  "Farmers who shared records",
  "Input suppliers",
  "Farmers & buyers",
  "Transporters",
  "Transport customers",
  "Storage operators",
  "Storage customers",
];

const atOf = (row: unknown) => {
  const record = row as { createdAt?: string; grantedAt?: string };
  return record.createdAt ?? record.grantedAt ?? "";
};

function collectLinks(db: Store["db"], user: User): Link[] {
  const me = user.id;
  const links: Link[] = [];
  const push = (group: string, partyId: string, status: string, at: string) => {
    if (partyId && partyId !== me) links.push({ group, partyId, status, at });
  };

  db.orders.forEach((order) => {
    if (order.farmerId === me) push("Produce buyers", order.buyerId, order.status, order.createdAt);
    if (order.buyerId === me) push("Farmers I buy from", order.farmerId, order.status, order.createdAt);
  });

  db.loanApps.forEach((app) => {
    if (app.farmerId === me) push("Financial institutions", app.lenderId, app.status, atOf(app));
    if (app.lenderId === me) push("Farmers financed", app.farmerId, app.status, atOf(app));
  });

  db.investmentOffers.forEach((offer) => {
    if (offer.farmerId === me) push("Agricultural investors", offer.investorId, offer.status, atOf(offer));
    if (offer.investorId === me) push("Farmers backed", offer.farmerId, offer.status, atOf(offer));
  });

  db.programmeApps.forEach((app) => {
    if (app.farmerId === me) push("Government agencies", app.agencyId, app.status, atOf(app));
    if (app.agencyId === me) push("Farmers in programmes", app.farmerId, app.status, atOf(app));
  });

  db.farmerConsents.forEach((consent) => {
    if (consent.farmerId === me) push("Government agencies", consent.agencyId, "consent granted", atOf(consent));
    if (consent.agencyId === me) push("Farmers who shared records", consent.farmerId, "consent granted", atOf(consent));
  });

  db.inputOrders.forEach((order) => {
    if (order.customerId === me) push("Input suppliers", order.supplierId, order.status, order.createdAt);
    if (order.supplierId === me) push("Farmers & buyers", order.customerId, order.status, order.createdAt);
  });

  db.transportBookings.forEach((booking) => {
    if (booking.customerId === me) push("Transporters", booking.transporterId, booking.status, booking.createdAt);
    if (booking.transporterId === me) push("Transport customers", booking.customerId, booking.status, booking.createdAt);
  });

  db.storageBookings.forEach((booking) => {
    if (booking.customerId === me) push("Storage operators", booking.providerId, booking.status, booking.createdAt);
    if (booking.providerId === me) push("Storage customers", booking.customerId, booking.status, booking.createdAt);
  });

  return links;
}

function groupLinks(db: Store["db"], links: Link[]): Group[] {
  const buckets = new Map<string, Map<string, Party>>();

  links.forEach((link) => {
    const bucket = buckets.get(link.group) ?? new Map<string, Party>();
    const existing = bucket.get(link.partyId);
    if (existing) {
      existing.records += 1;
      if (link.at > existing.at) {
        existing.at = link.at;
        existing.status = link.status;
      }
    } else {
      const account = db.users.find((item) => item.id === link.partyId);
      bucket.set(link.partyId, {
        id: link.partyId,
        name: account?.organization || account?.name || "Agromoni account",
        role: (account?.role ?? "").replace(/_/g, " "),
        records: 1,
        status: link.status,
        at: link.at,
      });
    }
    buckets.set(link.group, bucket);
  });

  const labels = GROUP_ORDER.filter((label) => buckets.has(label)).concat(
    [...buckets.keys()].filter((label) => !GROUP_ORDER.includes(label)),
  );

  return labels.map((label) => ({
    label,
    parties: [...(buckets.get(label)?.values() ?? [])].sort((a, b) => b.at.localeCompare(a.at)),
  }));
}

function AdminSummary({ db }: { db: Store["db"] }) {
  const rows = [
    { label: "Farmer to produce buyer", mechanism: "orders", count: db.orders.length },
    { label: "Farmer to financial institution", mechanism: "loan applications", count: db.loanApps.length },
    { label: "Farmer to agricultural investor", mechanism: "investment offers", count: db.investmentOffers.length },
    { label: "Farmer to government agency", mechanism: "programme applications", count: db.programmeApps.length },
    { label: "Farmer consent records", mechanism: "data consents", count: db.farmerConsents.length },
    { label: "Farmer to input supplier", mechanism: "input orders", count: db.inputOrders.length },
    { label: "Farmer or buyer to transport provider", mechanism: "transport bookings", count: db.transportBookings.length },
    { label: "Farmer or buyer to storage provider", mechanism: "storage bookings", count: db.storageBookings.length },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className={`${panel} p-4`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">{row.mechanism}</p>
          <p className="mt-1 font-display text-lg font-semibold text-ink">{row.label}</p>
          <p className="mt-1 text-sm text-muted-ink">
            {row.count.toLocaleString("en-NG")} shared {row.count === 1 ? "record" : "records"} on the platform.
          </p>
        </div>
      ))}
    </div>
  );
}

export function ConnectionsPanel({ user, onOpenMessages }: { user: User; onOpenMessages?: () => void }) {
  const { db } = useStore();
  const isAdmin = user.role === "admin";

  const groups = useMemo(() => groupLinks(db, collectLinks(db, user)), [db, user]);

  return (
    <div className="space-y-4">
      <div className={`${panel} p-4`}>
        <h3 className="font-display text-lg font-semibold text-ink">
          {isAdmin ? "Platform connections" : "Your connections"}
        </h3>
        <p className="mt-1 text-sm text-muted-ink">
          {isAdmin
            ? "Every relationship group below is counted from live shared records, not from a directory listing."
            : "Each counterparty below comes from a record you both appear on — an order, application, offer, booking or consent. Nothing here is fabricated."}
        </p>
      </div>

      {isAdmin ? <AdminSummary db={db} /> : null}

      {!isAdmin && groups.length === 0 ? (
        <EmptyState
          glyph={Users}
          title="No shared records yet"
          description="Create an order, apply for finance, book logistics or grant consent — your counterparties appear here as soon as a record links you both."
        />
      ) : null}

      {!isAdmin
        ? groups.map((group) => (
            <section key={group.label} className={`${panel} overflow-hidden`}>
              <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <h4 className="font-display text-base font-semibold text-ink">{group.label}</h4>
                <span className="rounded-full bg-leaf-soft px-2 py-0.5 text-[13px] font-semibold text-leaf-dark">
                  {group.parties.length}
                </span>
              </header>
              <ul className="divide-y divide-line">
                {group.parties.map((party) => (
                  <li key={party.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Avatar name={party.name} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-ink">{party.name}</p>
                      <p className="text-[13px] capitalize text-muted-ink">
                        {party.role ? `${party.role} · ` : ""}
                        {party.records} shared {party.records === 1 ? "record" : "records"} · latest{" "}
                        {party.status.replace(/_/g, " ")}
                        {party.at ? ` · ${formatDate(party.at)}` : ""}
                      </p>
                    </div>
                    {onOpenMessages ? (
                      <button type="button" className={btnGhost} onClick={onOpenMessages}>
                        <EnvelopeSimple size={16} weight="bold" /> Message
                      </button>
                    ) : (
                      <span className="text-[13px] text-muted-ink">Open Messages to chat</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))
        : null}
    </div>
  );
}