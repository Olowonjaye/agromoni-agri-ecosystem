import { useState } from "react";
import { BellRinging } from "@phosphor-icons/react";
import type { User } from "../../types";
import { SectionKicker, btnPrimary, panel } from "../../components/Shell";
import {
  getNotificationPrefs,
  saveNotificationPrefs,
  type NotificationPrefs as Prefs,
} from "../../lib/farmFinance";

type PrefKey = "tasks" | "harvest" | "weather" | "articles" | "pest" | "opportunities";

const ROWS: { key: PrefKey; label: string; hint: string }[] = [
  {
    key: "tasks",
    label: "Task and planting deadlines",
    hint: "Reminders for activities due in the next seven days.",
  },
  {
    key: "harvest",
    label: "Harvest windows",
    hint: "Alert me when a recorded crop's expected harvest is within two weeks.",
  },
  {
    key: "weather",
    label: "Weather alerts",
    hint: "Heavy-rain notices logged from the live forecast for my farm's state.",
  },
  {
    key: "articles",
    label: "Advisory articles",
    hint: "A digest when new Knowledge Centre articles are published.",
  },
  {
    key: "pest",
    label: "Pest and expert updates",
    hint: "Expert responses on the pest and advisory reports I submit.",
  },
  {
    key: "opportunities",
    label: "Market and programme opportunities",
    hint: "Buyer enquiries, programme windows and lender product updates.",
  },
];

export function NotificationPrefs({ user }: { user: User }) {
  const [prefs, setPrefs] = useState<Prefs>(() => getNotificationPrefs(user.id));
  const [busy, setBusy] = useState(false);

  const toggle = (key: PrefKey) => {
    setPrefs((current) => ({ ...current, [key]: !current[key] }));
  };

  const save = async () => {
    setBusy(true);
    const ok = await saveNotificationPrefs(user.id, prefs);
    setBusy(false);
    if (ok) setPrefs(getNotificationPrefs(user.id));
  };

  const onCount = ROWS.filter((row) => prefs[row.key]).length;

  return (
    <section className={`${panel} p-5`}>
      <SectionKicker index="03" label="Notification preferences" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
            Choose what reaches your alerts
          </h2>
          <p className="mt-1 max-w-xl text-base text-muted-ink">
            {onCount} of {ROWS.length} categories are on. Turning a category off stops new alerts of
            that kind from being generated for your account.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-leaf/40 bg-leaf-soft px-3 py-1 text-[13px] font-semibold text-leaf-dark">
          <BellRinging size={15} /> {onCount} active
        </span>
      </div>

      <ul className="mt-4 grid gap-2 md:grid-cols-2">
        {ROWS.map((row) => {
          const on = prefs[row.key];
          return (
            <li key={row.key} className="rounded-xl border border-line bg-canvas p-3.5">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[#2F7A45]"
                  checked={on}
                  onChange={() => toggle(row.key)}
                />
                <span>
                  <span className="block text-base font-semibold text-ink">{row.label}</span>
                  <span className="mt-0.5 block text-[13px] text-muted-ink">{row.hint}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void save()} className={btnPrimary} disabled={busy}>
          {busy ? "Saving…" : "Save preferences"}
        </button>
        <p className="text-[13px] text-muted-ink">
          Stored on your profile — no extra account needed.
        </p>
      </div>
    </section>
  );
}