import { useMemo } from "react";
import { ChartBar } from "@phosphor-icons/react";
import type { FarmExpense, FarmIncome } from "../../types";
import { EXPENSE_CATEGORIES } from "../../types";
import { SectionKicker, panel } from "../../components/Shell";

const naira = (value: number): string => `₦${Math.round(value).toLocaleString("en-NG")}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const monthKey = (date: string): string => (date || "").slice(0, 7);
const monthLabel = (key: string): string => {
  if (!key) return "Undated";
  const [year, month] = key.split("-");
  const index = Number(month) - 1;
  return `${MONTHS[index] ?? month} ${year.slice(2)}`;
};

interface MonthBucket {
  key: string;
  earned: number;
  spent: number;
}

export function FinanceCharts({
  expenses,
  income,
}: {
  expenses: FarmExpense[];
  income: FarmIncome[];
}) {
  const months = useMemo<MonthBucket[]>(() => {
    const bucket = new Map<string, MonthBucket>();
    const touch = (key: string): MonthBucket => {
      const existing = bucket.get(key) ?? { key, earned: 0, spent: 0 };
      bucket.set(key, existing);
      return existing;
    };
    for (const row of income) touch(monthKey(row.date)).earned += row.amount;
    for (const row of expenses) touch(monthKey(row.date)).spent += row.amount;
    return [...bucket.values()]
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
      .slice(-6);
  }, [expenses, income]);

  const categories = useMemo(() => {
    const bucket = new Map<string, number>();
    for (const row of expenses) {
      bucket.set(row.category, (bucket.get(row.category) ?? 0) + row.amount);
    }
    const total = [...bucket.values()].reduce((sum, value) => sum + value, 0) || 1;
    return [...bucket.entries()]
      .map(([key, value]) => ({
        key,
        label: EXPENSE_CATEGORIES.find((option) => option.value === key)?.label ?? key,
        value,
        share: Math.round((value / total) * 100),
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const peak = Math.max(1, ...months.flatMap((month) => [month.earned, month.spent]));

  return (
    <div className="grid gap-3 @container lg:grid-cols-2">
      <section className={`${panel} p-5`}>
        <div className="flex items-center gap-2">
          <ChartBar size={20} className="text-leaf-dark" />
          <SectionKicker index="01" label="Monthly income vs expenses" />
        </div>
        {months.length ? (
          <>
            <div className="mt-4 flex items-end justify-between gap-2 [--chart-h:9rem]">
              {months.map((month) => (
                <div key={month.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div className="flex h-[var(--chart-h)] w-full items-end justify-center gap-1">
                    <div
                      className="w-1/3 rounded-t bg-[#2F7A45]"
                      style={{ height: `${Math.max(2, (month.earned / peak) * 100)}%` }}
                      title={`Income ${naira(month.earned)}`}
                    />
                    <div
                      className="w-1/3 rounded-t bg-[#C2610F]"
                      style={{ height: `${Math.max(2, (month.spent / peak) * 100)}%` }}
                      title={`Expenses ${naira(month.spent)}`}
                    />
                  </div>
                  <span className="text-[13px] font-semibold text-muted-ink">
                    {monthLabel(month.key)}
                  </span>
                </div>
              ))}
            </div>
            <ul className="mt-3 grid gap-1 text-[13px] text-muted-ink">
              {months.map((month) => (
                <li key={month.key} className="flex justify-between gap-2 [font-variant-numeric:tabular-nums]">
                  <span>{monthLabel(month.key)}</span>
                  <span>
                    <span className="text-[#21572F]">{naira(month.earned)}</span> in ·{" "}
                    <span className="text-[#8A440A]">{naira(month.spent)}</span> out
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-line bg-canvas px-4 py-6 text-center text-base text-muted-ink">
            No dated records in this filter yet, so there is nothing to chart.
          </p>
        )}
        <p className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-muted-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#2F7A45]" /> Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#C2610F]" /> Expenses
          </span>
        </p>
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label="Expense breakdown by category" />
        {categories.length ? (
          <ul className="mt-4 grid gap-2.5">
            {categories.map((category) => (
              <li key={category.key}>
                <div className="flex items-baseline justify-between gap-2 text-[15px]">
                  <span className="font-semibold text-ink">{category.label}</span>
                  <span className="text-muted-ink [font-variant-numeric:tabular-nums]">
                    {naira(category.value)} · {category.share}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-leaf-dark"
                    style={{ width: `${Math.max(3, category.share)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-line bg-canvas px-4 py-6 text-center text-base text-muted-ink">
            Record a first expense to see where the money goes.
          </p>
        )}
      </section>
    </div>
  );
}