import { useEffect, useMemo, useState } from "react";
import {
  CloudRain,
  Drop,
  MapPin,
  RainbowCloud,
  Sun,
  Umbrella,
  WarningCircle,
  Wind,
} from "@phosphor-icons/react";
import type { User } from "../../types";
import { useStore } from "../../lib/store";
import { resolveStateCoords } from "../../data/stateCoords";
import { EmptyState, SectionKicker, btnGhost, inputCls, panel, tnum } from "../../components/Shell";

interface Current {
  temperature_2m: number;
  relative_humidity_2m: number;
  precipitation: number;
  wind_speed_10m: number;
  weather_code: number;
}
interface Daily {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_sum: number[];
  precipitation_probability_max: number[];
}
interface Forecast {
  current: Current;
  daily: Daily;
}

const WEATHER_CODES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Showers",
  82: "Violent showers",
  95: "Thunderstorm",
  96: "Storm with hail",
  99: "Severe storm",
};

import { logWeatherAlert } from "../../lib/farmFinance";

function codeMeta(code: number) {
  if (code >= 95) return { Glyph: RainbowCloud, label: "Stormy" };
  if (code >= 51 && code <= 82) return { Glyph: CloudRain, label: "Rain" };
  if (code >= 45) return { Glyph: Umbrella, label: "Fog" };
  if (code >= 2) return { Glyph: RainbowCloud, label: "Cloudy" };
  return { Glyph: Sun, label: "Sunny" };
}

export function WeatherPanel({ user }: { user: User }) {
  const { db } = useStore();
  const farms = db.farms.filter((f) => f.farmerId === user.id && !f.archived);
  const [farmId, setFarmId] = useState(farms[0]?.id ?? "");
  const [data, setData] = useState<Forecast | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errMsg, setErrMsg] = useState("");

  const farm = farms.find((f) => f.id === farmId);
  const coords = useMemo(() => (farm ? resolveStateCoords(farm.state) : null), [farm]);

  useEffect(() => {
    if (!coords) {
      setData(null);
      setStatus("idle");
      return;
    }
    let cancelled = false;
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=Africa%2FLagos&forecast_days=7`;
    setStatus("loading");
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Weather service returned ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (cancelled) return;
        setData(json as Forecast);
        setStatus("idle");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(null);
        setErrMsg(err instanceof Error ? err.message : "Could not reach the weather service.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [coords]);

  const heavyRainDay = data?.daily.precipitation_probability_max.findIndex((p) => (p ?? 0) > 60) ?? -1;

  // Log one heavy-rain alert per farm per day, straight from the live forecast.
  // The helper dedupes on farm + date, so re-renders never spam the inbox.
  useEffect(() => {
    if (!farm || !data || heavyRainDay < 0) return;
    const probability = data.daily.precipitation_probability_max[heavyRainDay] ?? 0;
    const alertDate = data.daily.time[heavyRainDay] ?? new Date().toISOString().slice(0, 10);
    void logWeatherAlert(
      user.id,
      farm.id,
      farm.state,
      `Rainfall probability reaches ${probability}% on ${alertDate}. Plan spraying, drying and harvest transport around it.`,
      alertDate,
    );
  }, [data, farm, heavyRainDay, user.id]);

  return (
    <div className="grid gap-6">
      <section className={`${panel} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionKicker index="01" label="Weather & climate" />
            <h2 className="font-display text-2xl font-semibold tracking-tight">Farm weather outlook</h2>
          </div>
          <label className="flex items-center gap-2">
            <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Farm</span>
            <select className={`${inputCls} w-auto`} value={farmId} onChange={(e) => setFarmId(e.target.value)}>
              {!farms.length ? <option value="">No farms yet</option> : null}
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} — {f.state}
                </option>
              ))}
            </select>
          </label>
        </div>

        {!farms.length ? (
          <div className="mt-4">
            <EmptyState title="Register a farm to see weather" description="Weather is shown for the state each farm sits in." glyph={MapPin} />
          </div>
        ) : status === "loading" ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl border border-line bg-canvas" />
            ))}
          </div>
        ) : status === "error" ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#a32a1e]/30 bg-[#fbeae8] p-4">
            <WarningCircle size={20} className="mt-0.5 text-[#a32a1e]" />
            <div>
              <p className="font-semibold text-[#a32a1e]">Weather unavailable</p>
              <p className="text-[13px] text-ink">{errMsg} We never show invented readings — please retry shortly.</p>
              <button type="button" onClick={() => setFarmId((v) => v)} className={`${btnGhost} mt-2`}>
                Retry
              </button>
            </div>
          </div>
        ) : data && coords ? (
          <>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-muted-ink">
              <MapPin size={14} className="text-leaf" />
              State-level estimate for {farm?.state}; not farm-GPS precise.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-line bg-canvas p-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Now</p>
                <p className={`mt-1 font-display text-[30px] text-ink ${tnum}`}>{Math.round(data.current.temperature_2m)}°C</p>
                <p className="text-[13px] text-muted-ink">{WEATHER_CODES[data.current.weather_code] ?? "—"}</p>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Humidity</p>
                <p className={`mt-1 inline-flex items-center gap-1.5 font-display text-[30px] text-ink ${tnum}`}>
                  <Drop size={20} className="text-leaf" /> {Math.round(data.current.relative_humidity_2m)}%
                </p>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Wind</p>
                <p className={`mt-1 inline-flex items-center gap-1.5 font-display text-[30px] text-ink ${tnum}`}>
                  <Wind size={20} className="text-leaf" /> {Math.round(data.current.wind_speed_10m)} km/h
                </p>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Rain today</p>
                <p className={`mt-1 font-display text-[30px] text-ink ${tnum}`}>{data.current.precipitation} mm</p>
              </div>
            </div>

            {heavyRainDay >= 0 ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber/40 bg-amber-soft p-4">
                <Umbrella size={20} className="mt-0.5 text-[#8a5510]" />
                <div>
                  <p className="font-semibold text-[#8a5510]">Heavy rain likely — {data.daily.time[heavyRainDay]}</p>
                  <p className="text-[13px] text-ink">
                    Delay fertiliser application and spraying for {data.daily.precipitation_probability_max[heavyRainDay]}% rain chance that day.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="mt-5">
              <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">7-day forecast</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {data.daily.time.map((day, i) => {
                  const meta = codeMeta(data.daily.time.length ? (data as any).daily.weather_code?.[i] ?? 0 : 0);
                  const Glyph = meta.Glyph;
                  return (
                    <div key={day} className="rounded-xl border border-line bg-canvas p-3 text-center">
                      <p className="text-[13px] font-semibold text-muted-ink">
                        {new Date(day).toLocaleDateString("en-GB", { weekday: "short" })}
                      </p>
                      <Glyph size={22} className="mx-auto my-1.5 text-leaf" />
                      <p className={`text-base font-semibold text-ink ${tnum}`}>{Math.round(data.daily.temperature_2m_max[i])}°</p>
                      <p className={`text-[13px] text-muted-ink ${tnum}`}>{Math.round(data.daily.temperature_2m_min[i])}°</p>
                      <p className={`mt-1 text-[13px] font-semibold text-leaf-dark ${tnum}`}>
                        {data.daily.precipitation_probability_max[i] ?? 0}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
              <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">Field advisory</p>
              <ul className="mt-2 space-y-1.5 text-base text-ink">
                <li>
                  {data.daily.precipitation_sum.some((p) => (p ?? 0) > 10)
                    ? "Expect wet days this week — prioritise drainage and delay soil work on waterlogged plots."
                    : "Dry spell ahead — irrigate in the early morning to cut evaporation losses."}
                </li>
                <li>
                  {data.current.relative_humidity_2m > 80
                    ? "High humidity raises fungal risk — scout leaves and keep airflow open."
                    : "Moderate humidity — good window for foliar feeding late afternoon."}
                </li>
                <li>
                  {data.current.wind_speed_10m > 20
                    ? "Windy — avoid spraying today to prevent drift onto neighbouring plots."
                    : "Calm winds — suitable conditions for spraying if needed."}
                </li>
              </ul>
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}