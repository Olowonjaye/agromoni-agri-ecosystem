import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarBlank, CaretLeft, CaretRight, CheckCircle, Clock, Plant } from "@phosphor-icons/react";
import type { Activity, User } from "../../types";
import { useStore } from "../../lib/store";
import { completeActivity, ensureTaskNotifications } from "../../lib/farmServices";
import { EmptyState, SectionKicker, btnGhost, btnPrimary, panel, tnum } from "../../components/Shell";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

interface DayEvent {
  id: string;
  kind: "task" | "plant" | "harvest";
  label: string;
  done?: boolean;
  activityId?: string;
}

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function FarmCalendarPanel({ user }: { user: User }) {
  const { db } = useStore();
  const reduce = useReducedMotion();
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const activities = useMemo(
    () => db.activities.filter((a) => a.farmerId === user.id),
    [db.activities, user.id],
  );
  const crops = useMemo(() => db.crops.filter((c) => c.farmerId === user.id), [db.crops, user.id]);

  // Compute due-task notifications once per data load (deduped inside the helper).
  useEffect(() => {
    const planned = activities.filter((a) => a.status !== "completed" && a.date);
    if (planned.length) void ensureTaskNotifications(user.id, planned);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.activities.length]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, DayEvent[]>();
    const push = (date: string, ev: DayEvent) => {
      if (!date) return;
      const arr = map.get(date) ?? [];
      arr.push(ev);
      map.set(date, arr);
    };
    for (const a of activities) {
      push(a.date, {
        id: a.id,
        kind: "task",
        label: a.title || `${a.type} — ${a.crop}`,
        done: a.status === "completed",
        activityId: a.id,
      });
    }
    for (const c of crops) {
      push(c.plantedDate, { id: `${c.id}-p`, kind: "plant", label: `Plant ${c.name}` });
      push(c.expectedHarvest, { id: `${c.id}-h`, kind: "harvest", label: `Harvest ${c.name}` });
    }
    return map;
  }, [activities, crops]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: (Date | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d += 1) out.push(new Date(year, month, d));
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [cursor]);

  const upcoming = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return activities
      .filter((a) => a.status !== "completed" && a.date && new Date(a.date) >= start)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }, [activities]);

  const shift = (delta: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className={`${panel} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionKicker index="01" label="Field calendar" />
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className={`${btnGhost} px-3 py-2`}>
              <CaretLeft size={16} />
            </button>
            <button type="button" onClick={() => shift(1)} aria-label="Next month" className={`${btnGhost} px-3 py-2`}>
              <CaretRight size={16} />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {DAY_LABELS.map((d) => (
            <div key={d} className="py-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">
              {d}
            </div>
          ))}
          {cells.map((date, i) => {
            if (!date) return <div key={`e${i}`} />;
            const key = iso(date);
            const evs = eventsByDay.get(key) ?? [];
            const isToday = key === iso(today);
            return (
              <div
                key={key}
                className={`min-h-[92px] rounded-lg border p-1.5 text-left ${
                  isToday ? "border-leaf/50 bg-leaf-soft/40" : "border-line bg-canvas"
                }`}
              >
                <p className={`text-[13px] font-semibold ${isToday ? "text-leaf-dark" : "text-muted-ink"} ${tnum}`}>
                  {date.getDate()}
                </p>
                <div className="mt-1 space-y-1">
                  {evs.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className={`truncate rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                        ev.kind === "harvest"
                          ? "bg-amber-soft text-[#8a5510]"
                          : ev.kind === "plant"
                            ? "bg-leaf-soft text-leaf-dark"
                            : ev.done
                              ? "bg-canvas text-muted-ink line-through"
                              : "bg-surface text-ink"
                      }`}
                      title={ev.label}
                    >
                      {ev.label}
                    </div>
                  ))}
                  {evs.length > 3 ? <p className="px-1 text-[11px] text-muted-ink">+{evs.length - 3} more</p> : null}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-[13px] text-muted-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-leaf-soft" /> Planting
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-soft" /> Harvest
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-surface ring-1 ring-line" /> Activity
          </span>
        </div>
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label="Upcoming tasks" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Next on the calendar</h2>
        <ul className="mt-4 space-y-2">
          {upcoming.map((a: Activity) => (
            <motion.li
              key={a.id}
              whileHover={reduce ? undefined : { y: -2 }}
              className="flex items-start justify-between gap-3 rounded-lg border border-line bg-canvas p-3"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-amber">
                  {a.date} · {a.type}
                </p>
                <p className="text-base text-ink">{a.title || `${a.type} — ${a.crop}`}</p>
                {a.note ? <p className="text-[13px] text-muted-ink">{a.note}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => void completeActivity(a.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-leaf/30 bg-leaf-soft px-2.5 py-1.5 text-[13px] font-semibold text-leaf-dark transition hover:bg-leaf hover:text-white"
              >
                <CheckCircle size={15} /> Done
              </button>
            </motion.li>
          ))}
          {!upcoming.length ? (
            <li>
              <EmptyState
                title="No planned tasks"
                description="Log activities with a future date to see them here and get due-soon reminders."
                glyph={CalendarBlank}
              />
            </li>
          ) : null}
        </ul>
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-[13px] text-muted-ink">
          <Clock size={16} className="text-leaf" />
          Tasks due within 7 days raise an alert automatically.
        </div>
      </section>
    </div>
  );
}
