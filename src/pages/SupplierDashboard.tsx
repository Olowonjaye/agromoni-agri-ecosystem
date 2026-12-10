import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  House,
  Package,
  Receipt,
  UserCircle,
  Warehouse,
  Gear,
  FileText,
  Handshake,
} from "@phosphor-icons/react";
import { ConnectionsPanel } from "../components/dashboard/ConnectionsPanel";
import type { User } from "../types";
import { ROLE_LABEL } from "../types";
import { useStore } from "../lib/store";
import {
  Avatar,
  EmptyState,
  Shell,
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  panel,
  tnum,
} from "../components/Shell";
import type { NavTab } from "../components/Shell";
import { BusinessProfilePanel, InboxPanel } from "../components/Inbox";
import { Money } from "../components/TransactionBits";
import { SupplierCatalogue } from "./supplier/Catalogue";
import { SupplierInputOrders } from "./supplier/InputOrders";
import {
  NotificationsPanel,
  RecordsPanel,
  SettingsPanel,
} from "../components/dashboard/SharedPanels";
import { ProfileExtras } from "../components/dashboard/ProfileExtras";
import { roleReports } from "../lib/overview";

const easeOut = [0.22, 1, 0.36, 1] as const;

const TABS: NavTab[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "catalogue", label: "Catalogue", icon: Warehouse },
  { id: "orders", label: "Orders", icon: Receipt },
  { id: "inbox", label: "Inbox", icon: Bell },
  { id: "reports", label: "Earnings", icon: FileText },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "profile", label: "Business", icon: UserCircle },
  { id: "settings", label: "Settings", icon: Gear },
];

const HEADINGS: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: "Supplier desk",
    subtitle: "Catalogue health, incoming orders and settlement in one view.",
  },
  catalogue: {
    title: "Product catalogue",
    subtitle: "Publish fertiliser, seed, crop-protection and machinery lines with prices and stock.",
  },
  orders: {
    title: "Customer orders",
    subtitle: "Confirm, process, dispatch and settle farmer orders against a tracked reference.",
  },
  inbox: {
    title: "Inbox",
    subtitle: "Order notifications and direct messages from farmers.",
  },
  profile: {
    title: "Business profile",
    subtitle: "The verified business identity farmers see before they order.",
  },
  reports: {
    title: "Sales & earnings",
    subtitle: "Every input order, settlement and revenue record on your account.",
  },
  connections: { title: "Connections", subtitle: "Farmers and buyers you share live input orders with." },
  notifications: {
    title: "Notifications",
    subtitle: "Order and account alerts.",
  },
  settings: {
    title: "Settings",
    subtitle: "Account details and security controls.",
  },
};

export function SupplierDashboard({ user }: { user: User }) {
  const { db } = useStore();
  const [tab, setTab] = useState("overview");
  const reduce = useReducedMotion();
  const heading = HEADINGS[tab] ?? HEADINGS.overview;

  return (
    <Shell
      user={user}
      tabs={TABS}
      active={tab}
      onChange={setTab}
      title={heading.title}
      subtitle={heading.subtitle}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={reduce ? undefined : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: easeOut }}
        >
          {tab === "overview" ? <SupplierOverview user={user} onGo={setTab} /> : null}
          {tab === "catalogue" ? <SupplierCatalogue user={user} /> : null}
          {tab === "orders" ? <SupplierInputOrders user={user} /> : null}
          {tab === "connections" ? <ConnectionsPanel user={user} onOpenMessages={() => setTab("inbox")} /> : null}
          {tab === "inbox" ? <InboxPanel user={user} /> : null}
          {tab === "profile" ? (
            <div className="grid gap-6">
              <BusinessProfilePanel user={user} />
              <ProfileExtras user={user} />
            </div>
          ) : null}
          {tab === "reports" ? (
            <RecordsPanel
              title="Sales & earnings"
              subtitle="Input orders, settlements and revenue across your catalogue."
              rows={roleReports(db, user)}
            />
          ) : null}
          {tab === "notifications" ? <NotificationsPanel user={user} /> : null}
          {tab === "settings" ? <SettingsPanel user={user} /> : null}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}

function SupplierOverview({ user, onGo }: { user: User; onGo: (tab: string) => void }) {
  const { db } = useStore();

  const products = useMemo(
    () => db.inputProducts.filter((product) => product.supplierId === user.id),
    [db.inputProducts, user.id],
  );
  const orders = useMemo(
    () => db.inputOrders.filter((order) => order.supplierId === user.id),
    [db.inputOrders, user.id],
  );
  const unread = db.notifications.filter((item) => item.userId === user.id && !item.read);

  const openOrders = orders.filter((order) =>
    ["placed", "confirmed", "processing", "dispatched"].includes(order.status),
  );
  const revenue = orders
    .filter((order) => order.paymentStatus === "paid")
    .reduce((sum, order) => sum + order.total, 0);
  const lowStock = products.filter((product) => product.stock <= 10);
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const topProducts = [...products]
    .map((product) => ({
      product,
      sold: orders
        .filter((order) => order.productId === product.id)
        .reduce((sum, order) => sum + order.qty, 0),
    }))
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={user.businessName || user.name} size={56} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {user.businessName || user.name}
                </h2>
                <StatusBadge status={user.verification} />
              </div>
              <p className="mt-1 text-sm text-muted-ink">
                {ROLE_LABEL[user.role]} · {user.lga ? `${user.lga}, ` : ""}
                {user.state || "Nigeria"}
              </p>
              <p className="mt-1 text-[13px] text-muted-ink">
                {user.cacNumber ? `CAC ${user.cacNumber}` : "CAC number not on file"} ·{" "}
                {products.length} products · {orders.length} orders lifetime
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => onGo("catalogue")}>
              <Warehouse size={16} weight="bold" /> Manage catalogue
            </button>
            <button type="button" className={btnGhost} onClick={() => onGo("orders")}>
              <Receipt size={16} weight="bold" /> {openOrders.length} open orders
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open orders" value={String(openOrders.length)} hint="Awaiting processing or delivery" glyph={Receipt} />
        <Stat label="Live products" value={String(products.filter((product) => product.active).length)} hint={`${products.length} in catalogue`} glyph={Package} />
        <Stat label="Settled revenue" value={`₦${Math.round(revenue).toLocaleString("en-NG")}`} hint="Orders marked paid" glyph={Warehouse} />
        <Stat label="Unread alerts" value={String(unread.length)} hint="Order and message activity" glyph={Bell} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={`${panel} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <h3 className="font-display text-lg font-semibold text-ink">Latest orders</h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-leaf-dark hover:underline"
              onClick={() => onGo("orders")}
            >
              All orders <ArrowRight size={14} weight="bold" />
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                glyph={Receipt}
                title="No orders yet"
                description="Publish a product and farmers can order from your catalogue immediately."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{order.productName}</p>
                    <p className="text-[13px] text-muted-ink">
                      <span className="font-mono">{order.ref}</span> · {order.qty} units
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold text-ink">
                      <Money value={order.total} />
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${panel} overflow-hidden`}>
          <div className="border-b border-line px-4 py-3 sm:px-5">
            <h3 className="font-display text-lg font-semibold text-ink">Catalogue watchlist</h3>
            <p className="text-[13px] text-muted-ink">Best sellers and lines that need restocking.</p>
          </div>
          {topProducts.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                glyph={Package}
                title="Catalogue is empty"
                description="Add your first fertiliser or seed line to start selling."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {topProducts.map(({ product, sold }) => (
                <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                    <p className="text-[13px] text-muted-ink">
                      <span className={tnum}>{product.stock}</span> in stock · {sold} units sold ·{" "}
                      {product.unit}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold ${
                      product.stock <= 10 ? "bg-[#fdecea] text-[#a32a1e]" : "bg-leaf-soft text-leaf-dark"
                    }`}
                  >
                    {product.stock <= 10 ? "Restock" : "Healthy"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {lowStock.length ? (
            <p className="border-t border-line px-4 py-3 text-[13px] text-muted-ink sm:px-5">
              {lowStock.length} product{lowStock.length > 1 ? "s" : ""} at or below 10 units. Update stock in
              the catalogue tab so farmers do not order what you cannot deliver.
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}