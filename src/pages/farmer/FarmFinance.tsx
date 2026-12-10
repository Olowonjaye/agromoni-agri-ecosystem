import { useMemo, useState } from "react";
import {
  ChartBar,
  PencilSimple,
  ShieldCheck,
  Storefront,
  Trash,
  Truck,
  WarningCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { FarmExpense, FarmIncome, HarvestRecord, User } from "../../types";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../../types";
import { SectionKicker, btnGhost, inputCls, panel } from "../../components/Shell";
import { useStore } from "../../lib/store";
import { deleteExpense, deleteHarvest, deleteIncome } from "../../lib/farmFinance";
import { FinanceCharts } from "./FinanceCharts";
import { ExpenseForm, HarvestForm, IncomeForm } from "./FarmFinanceForms";
import { RecordTable, StatCard } from "./FarmFinanceBits";

const naira = (value: number): string => `₦${Math.round(value).toLocaleString("en-NG")}`;
const categoryLabel = (value: string): string =>
  EXPENSE_CATEGORIES.find((option) => option.value === value)?.label ??
  INCOME_CATEGORIES.find((option) => option.value === value)?.label ??
  value;

export function FarmFinance({ user }: { user: User }) {
  const { db } = useStore();
  const farms = useMemo(() => db.farms.filter((farm) => farm.farmerId === user.id), [db.farms, user.id]);
  const crops = useMemo(() => db.crops.filter((crop) => crop.farmerId === user.id), [db.crops, user.id]);

  const [farmFilter, setFarmFilter] = useState("all");
  const [cropFilter, setCropFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [open, setOpen] = useState({ expense: true, income: false, harvest: false });
  const [editExpense, setEditExpense] = useState<FarmExpense | null>(null);
  const [editIncome, setEditIncome] = useState<FarmIncome | null>(null);
  const [editHarvest, setEditHarvest] = useState<HarvestRecord | null>(null);

  const match = (row: { farmId?: string; crop?: string; date?: string }) => {
    if (farmFilter !== "all" && row.farmId !== farmFilter) return false;
    if (cropFilter !== "all" && (row.crop ?? "") !== cropFilter) return false;
    const stamp = row.date ?? "";
    if (from && stamp && stamp < from) return false;
    if (to && stamp && stamp > to) return false;
    return true;
  };

  const expenses = useMemo(
    () => db.farmExpenses.filter((row) => row.farmerId === user.id && match(row)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db.farmExpenses, user.id, farmFilter, cropFilter, from, to],
  );
  const income = useMemo(
    () => db.farmIncome.filter((row) => row.farmerId === user.id && match(row)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db.farmIncome, user.id, farmFilter, cropFilter, from, to],
  );
  const harvests = useMemo(
    () =>
      db.harvestRecords.filter(
        (row) =>
          row.farmerId === user.id &&
          (farmFilter === "all" || row.farmId === farmFilter) &&
          (cropFilter === "all" || (row.crop ?? "") === cropFilter) &&
          (!from || !row.harvestDate || row.harvestDate >= from) &&
          (!to || !row.harvestDate || row.harvestDate <= to),
      ),
    [db.harvestRecords, user.id, farmFilter, cropFilter, from, to],
  );

  const totals = useMemo(() => {
    const spent = expenses.reduce((sum, row) => sum + row.amount, 0);
    const earned = income.reduce((sum, row) => sum + row.amount, 0);
    return { spent, earned, margin: earned - spent };
  }, [expenses, income]);

  const production = useMemo(() => {
    const rows = new Map<string, { crop: string; cost: number; kg: number }>();
    for (const expense of expenses) {
      const key = expense.crop?.trim() || "Unassigned";
      const entry = rows.get(key) ?? { crop: key, cost: 0, kg: 0 };
      entry.cost += expense.amount;
      rows.set(key, entry);
    }
    for (const harvest of harvests) {
      const key = harvest.crop?.trim() || "Unassigned";
      const entry = rows.get(key) ?? { crop: key, cost: 0, kg: 0 };
      entry.kg += harvest.qtyKg;
      rows.set(key, entry);
    }
    return [...rows.values()].sort((a, b) => b.cost - a.cost);
  }, [expenses, harvests]);

  const cropOptions = useMemo(() => {
    const names = new Set<string>();
    [...db.farmExpenses, ...db.farmIncome, ...db.harvestRecords].forEach((row) => {
      if (row.farmerId === user.id && row.crop) names.add(row.crop);
    });
    return [...names].sort();
  }, [db.farmExpenses, db.farmIncome, db.harvestRecords, user.id]);

  const listForSale = async (harvest: HarvestRecord) => {
    const farm = farms.find((record) => record.id === harvest.farmId);
    const text = `${harvest.crop} — ${harvest.qtyKg} kg, grade ${harvest.quality}, ${
      harvest.storageLocation || "storage to confirm"
    }. Harvested ${harvest.harvestDate || "date not set"} at ${farm?.name ?? "my farm"} (${
      farm?.state ?? ""
    }).`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Listing details copied — paste them into a produce listing in Marketplace.");
    } catch {
      toast.error("Copy is blocked in this browser. Note the details and add them in Marketplace.");
    }
  };

  const planLogistics = () => {
    toast.info(
      "Services supports haulage and storage requests — quote this harvest record when you submit one.",
    );
  };

  if (!farms.length) {
    return (
      <section className={`${panel} p-6`}>
        <SectionKicker index="01" label="Farm finances" />
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
          Register a farm to start recording money
        </h2>
        <p className="mt-2 max-w-2xl text-base text-muted-ink">
          Expenses, sales and harvests are recorded against a farm. Add your first farm under Farm
          records, then come back here.
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-5">
      <div className="rounded-xl border border-[#C2610F]/30 bg-[#FBEEE2] p-4">
        <p className="flex items-start gap-2 text-[15px] leading-relaxed text-[#7A3D08]">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>
            Self-reported farm records — not audited financial statements. These records may support
            future consent-based assessments by financial institutions; they are never automatic
            credit scores. Consent-based sharing with lenders, investors and agencies lives under
            Connections and Programmes.
          </span>
        </p>
      </div>

      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Filters" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink" htmlFor="filter-farm">
              Farm
            </label>
            <select
              id="filter-farm"
              className={inputCls}
              value={farmFilter}
              onChange={(event) => setFarmFilter(event.target.value)}
            >
              <option value="all">All farms ({farms.length})</option>
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink" htmlFor="filter-crop">
              Crop
            </label>
            <select
              id="filter-crop"
              className={inputCls}
              value={cropFilter}
              onChange={(event) => setCropFilter(event.target.value)}
            >
              <option value="all">All crops</option>
              {cropOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink" htmlFor="filter-from">
              From
            </label>
            <input
              id="filter-from"
              type="date"
              className={inputCls}
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink" htmlFor="filter-to">
              To
            </label>
            <input
              id="filter-to"
              type="date"
              className={inputCls}
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total expenses"
          value={naira(totals.spent)}
          hint={`${expenses.length} recorded cost entr${expenses.length === 1 ? "y" : "ies"}`}
          tone="expense"
        />
        <StatCard
          label="Total income"
          value={naira(totals.earned)}
          hint={`${income.length} recorded sale${income.length === 1 ? "" : "s"}`}
          tone="income"
        />
        <StatCard
          label={totals.margin >= 0 ? "Estimated profit" : "Estimated loss"}
          value={naira(Math.abs(totals.margin))}
          hint="Income minus expenses in this filter"
          tone={totals.margin >= 0 ? "profit" : "loss"}
        />
      </div>

      <FinanceCharts expenses={expenses} income={income} />

      <section className={`${panel} p-5`}>
        <div className="flex items-center gap-2">
          <ChartBar size={20} className="text-leaf-dark" />
          <SectionKicker index="02" label="Production cost per crop" />
        </div>
        {production.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-[13px] uppercase tracking-wide text-muted-ink">
                  <th className="py-2 pr-3 font-semibold">Crop</th>
                  <th className="py-2 pr-3 font-semibold">Recorded cost</th>
                  <th className="py-2 pr-3 font-semibold">Harvested</th>
                  <th className="py-2 font-semibold">Cost per kg</th>
                </tr>
              </thead>
              <tbody>
                {production.map((row) => (
                  <tr key={row.crop} className="border-b border-line/70 last:border-0">
                    <td className="py-2 pr-3 font-semibold text-ink">{row.crop}</td>
                    <td className="py-2 pr-3 text-ink [font-variant-numeric:tabular-nums]">{naira(row.cost)}</td>
                    <td className="py-2 pr-3 text-ink [font-variant-numeric:tabular-nums]">
                      {row.kg ? `${row.kg.toLocaleString("en-NG")} kg` : "—"}
                    </td>
                    <td className="py-2 text-ink [font-variant-numeric:tabular-nums]">
                      {row.kg ? naira(row.cost / row.kg) : "needs a harvest record"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-line bg-canvas px-4 py-6 text-center text-base text-muted-ink">
            Record an expense or harvest to see production costs by crop.
          </p>
        )}
      </section>

      <div className="grid gap-3">
        <ExpenseForm
          user={user}
          farms={farms}
          crops={crops}
          editing={editExpense}
          open={open.expense}
          onToggle={(value) => setOpen((current) => ({ ...current, expense: value }))}
          onSaved={() => setEditExpense(null)}
        />
        <IncomeForm
          user={user}
          farms={farms}
          crops={crops}
          editing={editIncome}
          open={open.income}
          onToggle={(value) => setOpen((current) => ({ ...current, income: value }))}
          onSaved={() => setEditIncome(null)}
        />
        <HarvestForm
          user={user}
          farms={farms}
          crops={crops}
          editing={editHarvest}
          open={open.harvest}
          onToggle={(value) => setOpen((current) => ({ ...current, harvest: value }))}
          onSaved={() => setEditHarvest(null)}
        />
      </div>

      <RecordTable
        title="Expense history"
        index="04"
        emptyText="No expenses match this filter yet."
        rows={expenses.map((row) => ({
          id: row.id,
          date: row.date,
          label: categoryLabel(row.category),
          crop: row.crop || "—",
          amount: row.amount,
          note: row.description,
          onEdit: () => {
            setEditExpense(row);
            setOpen((current) => ({ ...current, expense: true }));
          },
          onDelete: () => void deleteExpense(row.id),
        }))}
      />

      <RecordTable
        title="Income history"
        index="05"
        emptyText="No sales or income match this filter yet."
        rows={income.map((row) => ({
          id: row.id,
          date: row.date,
          label: categoryLabel(row.category),
          crop: row.crop || "—",
          amount: row.amount,
          note: row.buyerNote || row.description,
          onEdit: () => {
            setEditIncome(row);
            setOpen((current) => ({ ...current, income: true }));
          },
          onDelete: () => void deleteIncome(row.id),
        }))}
      />

      <section className={`${panel} p-5`}>
        <SectionKicker index="06" label="Harvest records" />
        {harvests.length ? (
          <ul className="mt-3 grid gap-2">
            {harvests.map((harvest) => (
              <li
                key={harvest.id}
                className="rounded-xl border border-line bg-canvas p-3.5 @container"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold tracking-tight text-ink">
                      {harvest.crop} · {harvest.qtyKg.toLocaleString("en-NG")} kg
                    </p>
                    <p className="text-[13px] text-muted-ink">
                      Grade {harvest.quality} · {harvest.harvestDate || "date not set"} ·{" "}
                      {harvest.storageLocation || "storage not noted"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnGhost} onClick={() => void listForSale(harvest)}>
                      <Storefront size={16} /> List for sale
                    </button>
                    <button type="button" className={btnGhost} onClick={planLogistics}>
                      <Truck size={16} /> Plan transport
                    </button>
                    <button
                      type="button"
                      className={btnGhost}
                      aria-label="Edit harvest record"
                      onClick={() => {
                        setEditHarvest(harvest);
                        setOpen((current) => ({ ...current, harvest: true }));
                      }}
                    >
                      <PencilSimple size={16} />
                    </button>
                    <button
                      type="button"
                      className={btnGhost}
                      aria-label="Delete harvest record"
                      onClick={() => void deleteHarvest(harvest.id)}
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </div>
                {harvest.notes ? (
                  <p className="mt-2 text-[15px] text-ink">{harvest.notes}</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-line bg-canvas px-4 py-6 text-center text-base text-muted-ink">
            No harvests match this filter yet. Recording quantities unlocks cost per kg.
          </p>
        )}
        <p className="mt-3 flex items-start gap-2 text-[13px] text-muted-ink">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" />
          Sale listings and logistics bookings still need completion in Marketplace and Services —
          these buttons prepare the details for you.
        </p>
      </section>
    </div>
  );
}