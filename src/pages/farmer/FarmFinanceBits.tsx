import { PencilSimple, TrendDown, TrendUp, Trash } from "@phosphor-icons/react";
import { SectionKicker, panel } from "../../components/Shell";

const naira = (value: number): string => `₦${Math.round(value).toLocaleString("en-NG")}`;

export function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: "income" | "expense" | "profit" | "loss";
}) {
  const tones = {
    income: "border-[#2F7A45]/30 bg-[#EAF3E9] text-[#21572F]",
    expense: "border-[#C2610F]/30 bg-[#FBEEE2] text-[#8A440A]",
    profit: "border-[#2F7A45]/30 bg-[#EAF3E9] text-[#21572F]",
    loss: "border-[#B03A2E]/30 bg-[#FBEAE8] text-[#8E2C22]",
  } as const;
  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <p className="text-[13px] font-semibold uppercase tracking-wide opacity-80">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold [font-variant-numeric:tabular-nums]">{value}</p>
      <p className="mt-1 text-[13px] opacity-80">{hint}</p>
    </div>
  );
}

export interface TableRow {
  id: string;
  date: string;
  label: string;
  crop: string;
  amount: number;
  note: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function RecordTable({
  title,
  index,
  rows,
  emptyText,
}: {
  title: string;
  index: string;
  rows: TableRow[];
  emptyText: string;
}) {
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  return (
    <section className={`${panel} p-5`}>
      <SectionKicker index={index} label={title} />
      {rows.length ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-[13px] uppercase tracking-wide text-muted-ink">
                <th className="py-2 pr-3 font-semibold">Date</th>
                <th className="py-2 pr-3 font-semibold">Type</th>
                <th className="py-2 pr-3 font-semibold">Crop</th>
                <th className="py-2 pr-3 font-semibold">Amount</th>
                <th className="py-2 pr-3 font-semibold">Note</th>
                <th className="py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line/70 last:border-0">
                  <td className="py-2 pr-3 text-ink [font-variant-numeric:tabular-nums]">{row.date || "—"}</td>
                  <td className="py-2 pr-3 text-ink">{row.label}</td>
                  <td className="py-2 pr-3 text-ink">{row.crop}</td>
                  <td className="py-2 pr-3 font-semibold text-ink [font-variant-numeric:tabular-nums]">
                    {naira(row.amount)}
                  </td>
                  <td className="max-w-[240px] py-2 pr-3 text-muted-ink">{row.note || "—"}</td>
                  <td className="py-2 text-right">
                    <span className="inline-flex gap-1.5">
                      <button
                        type="button"
                        className="rounded-lg border border-line p-1.5 text-ink hover:border-leaf/50"
                        aria-label={`Edit ${row.label}`}
                        onClick={row.onEdit}
                      >
                        <PencilSimple size={15} />
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-line p-1.5 text-[#8E2C22] hover:border-[#B03A2E]/60"
                        aria-label={`Delete ${row.label}`}
                        onClick={row.onDelete}
                      >
                        <Trash size={15} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-3 rounded-lg border border-dashed border-line bg-canvas px-4 py-6 text-center text-base text-muted-ink">
          {emptyText}
        </p>
      )}
      <div className="mt-2 flex items-center gap-2 text-[13px] text-muted-ink">
        {total >= 0 ? <TrendUp size={15} /> : <TrendDown size={15} />}
        <span className="[font-variant-numeric:tabular-nums]">
          {rows.length} row{rows.length === 1 ? "" : "s"} · total {naira(total)}
        </span>
      </div>
    </section>
  );
}