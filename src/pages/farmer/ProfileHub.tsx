import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookmarkSimple,
  CheckCircle,
  EnvelopeSimple,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { AppDB, Crop, HubArticle, User } from "../../types";
import { NIGERIA_STATES, formatDate, formatNaira } from "../../types";
import { resendConfirmation, saveProfile } from "../../lib/store";
import { toggleSavedArticle } from "../../lib/farmServices";
import { SecurityPanel } from "../../components/SecurityPanel";
import { CropChips } from "../../components/CropPicker";
import {
  Field,
  SectionKicker,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
} from "../../components/Shell";

// Human-readable labels for the Knowledge Centre categories. Legacy Phase
// 1/2 values stay valid; the 12 Phase 3 categories are mapped alongside them.
const CATEGORY_LABELS: Record<string, string> = {
  news: "News",
  weather: "Weather",
  advisory: "Advisory",
  pest: "Pest",
  practice: "Practice",
  planting: "Planting",
  soil_health: "Soil & fertility",
  irrigation: "Irrigation",
  crop_nutrition: "Crop nutrition",
  pest_management: "Pest management",
  disease_management: "Disease",
  harvest: "Harvest",
  post_harvest: "Post-harvest",
  market_prices: "Market prices",
  climate: "Climate",
  livestock: "Livestock",
  machinery: "Machinery",
};

export function HubPanel({ db, user }: { db: AppDB; user: User }) {
  const [filter, setFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const savedIds = useMemo(
    () => new Set(db.savedArticles.filter((s) => s.userId === user.id).map((s) => s.articleId)),
    [db.savedArticles, user.id],
  );
  // Derive pills from the categories that actually exist — never a hardcoded tab set.
  const cats = useMemo(
    () => Array.from(new Set(db.articles.map((a) => a.category))),
    [db.articles],
  );
  const q = query.trim().toLowerCase();
  const list = db.articles
    .filter((a) => (filter === "all" ? true : filter === "saved" ? savedIds.has(a.id) : a.category === filter))
    .filter((a) => (q ? `${a.title} ${a.excerpt} ${a.body}`.toLowerCase().includes(q) : true))
    .sort((a, b) => b.date.localeCompare(a.date));
  const openArticle = openId ? db.articles.find((a) => a.id === openId) ?? null : null;

  const toggleSave = (id: string) => {
    const wasSaved = savedIds.has(id);
    void toggleSavedArticle(user.id, id).then((ok) => {
      if (ok) toast.success(wasSaved ? "Removed from saved" : "Saved to your library");
    });
  };

  // Full-article reader.
  if (openArticle) {
    return (
      <section className={`${panel} overflow-hidden`}>
        {openArticle.imageUrl ? (
          <img
            src={openArticle.imageUrl}
            alt={openArticle.title}
            width={800}
            height={320}
            loading="lazy"
            className="h-52 w-full object-cover sm:h-64"
          />
        ) : null}
        <div className="p-5 sm:p-7">
          <button type="button" onClick={() => setOpenId(null)} className={btnGhost}>
            <ArrowLeft size={16} /> Back to advisories
          </button>
          <div className="mt-4 flex items-start justify-between gap-3">
            <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-amber">
              {CATEGORY_LABELS[openArticle.category] ?? openArticle.category} · {openArticle.readMins} min read
            </p>
            <button
              type="button"
              onClick={() => toggleSave(openArticle.id)}
              aria-pressed={savedIds.has(openArticle.id)}
              className={`${btnGhost} shrink-0`}
            >
              {savedIds.has(openArticle.id) ? <Bookmark size={16} weight="fill" /> : <BookmarkSimple size={16} />}
              {savedIds.has(openArticle.id) ? "Saved" : "Save"}
            </button>
          </div>
          <h2 className="mt-1 font-display text-3xl font-semibold leading-tight tracking-tight">
            {openArticle.title}
          </h2>
          <p className="mt-2 text-[13px] text-muted-ink">
            {openArticle.author ? `${openArticle.author} · ` : ""}
            {openArticle.source} · {formatDate(openArticle.date)}
          </p>
          <div className="mt-4 whitespace-pre-line text-base leading-relaxed text-ink">{openArticle.body}</div>
          {openArticle.relatedCrops?.length ? (
            <div className="mt-5">
              <p className={labelCls}>Related crops</p>
              <div className="flex flex-wrap gap-1.5">
                {openArticle.relatedCrops.map((c) => (
                  <span key={c} className="rounded-md bg-leaf-soft px-2 py-0.5 text-[13px] font-semibold text-leaf-dark">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {openArticle.refs ? (
            <p className="mt-4 border-t border-line pt-3 text-[13px] text-muted-ink">Source: {openArticle.refs}</p>
          ) : null}
        </div>
      </section>
    );
  }

  const weather = db.articles.find((a) => a.category === "weather");
  const pills: string[] = ["all", "saved", ...cats];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Knowledge Centre" />
        <div className="relative mt-2">
          <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-ink" />
          <input
            type="search"
            aria-label="Search advisories"
            className={`${inputCls} pl-10`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles, summaries and body text…"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pills.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              aria-pressed={filter === item}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold capitalize transition ${
                filter === item
                  ? "border-leaf bg-leaf text-white"
                  : "border-line bg-surface text-muted-ink hover:border-leaf/40 hover:text-ink"
              }`}
            >
              {item === "saved" ? `Saved (${savedIds.size})` : CATEGORY_LABELS[item] ?? item}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3">
          {list.map((article: HubArticle) => {
            const isSaved = savedIds.has(article.id);
            return (
              <article key={article.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setOpenId(article.id)}
                    className="flex-1 text-left"
                  >
                    <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-amber">
                      {CATEGORY_LABELS[article.category] ?? article.category} · {article.readMins} min read
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold leading-snug tracking-tight">
                      {article.title}
                    </h3>
                    <p className="mt-1 text-base text-muted-ink">{article.excerpt}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSave(article.id)}
                    aria-label={isSaved ? "Remove from saved" : "Save article"}
                    aria-pressed={isSaved}
                    className={`shrink-0 rounded-lg p-2 transition ${
                      isSaved ? "text-amber" : "text-muted-ink hover:text-ink"
                    }`}
                  >
                    {isSaved ? <Bookmark size={20} weight="fill" /> : <BookmarkSimple size={20} />}
                  </button>
                </div>
                <p className="mt-2 text-[13px] text-muted-ink">
                  {article.author ? `${article.author} · ` : ""}
                  {article.source} · {formatDate(article.date)}
                </p>
              </article>
            );
          })}
          {!list.length ? (
            <p className="rounded-xl border border-line p-4 text-base text-muted-ink">
              {filter === "saved" && !savedIds.size
                ? "No saved articles yet. Tap the bookmark on any advisory to keep it here."
                : "No advisories match your search."}
            </p>
          ) : null}
        </div>
      </section>

      <aside className="grid content-start gap-4">
        {weather ? (
          <div className="rounded-2xl border border-leaf/30 bg-leaf p-5 text-white">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-white/75">
              Weather advisory
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold leading-snug tracking-tight">
              {weather.title}
            </h2>
            <p className="mt-2 text-base text-white/85">{weather.excerpt}</p>
            <p className="mt-3 border-t border-white/25 pt-3 text-[13px] text-white/75">
              {weather.source} · updated {formatDate(weather.date)}
            </p>
          </div>
        ) : null}
        <div className={`${panel} p-5`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-ink">
            Reference prices
          </p>
          <ul className="mt-3 space-y-2">
            {db.listings.slice(0, 4).map((listing) => (
              <li
                key={listing.id}
                className="flex items-center justify-between gap-2 border-b border-line pb-2 text-sm last:border-0 last:pb-0"
              >
                <span className="font-semibold text-ink">{listing.crop}</span>
                <span className="text-muted-ink [font-variant-numeric:tabular-nums]">
                  {formatNaira(listing.pricePerKg)}/kg
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-muted-ink">
            Live asking prices from listings on the platform today.
          </p>
        </div>
      </aside>
    </div>
  );
}

export function ProfilePanel({ user }: { user: User }) {
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone ?? "",
    state: user.state ?? "Kaduna",
    lga: user.lga ?? NIGERIA_STATES.Kaduna[0],
    farmSize: String(user.farmSize ?? 0),
    experience: String(user.experience ?? 0),
    bio: user.bio ?? "",
    crops: user.crops ?? ([] as Crop[]),
  });
  const [resending, setResending] = useState(false);

  const toggleCrop = (crop: Crop) =>
    setForm((current) => ({
      ...current,
      crops: current.crops.includes(crop)
        ? current.crops.filter((item) => item !== crop)
        : [...current.crops, crop],
    }));

  const save = () => {
    void saveProfile({
      name: form.name.trim(),
      phone: form.phone,
      state: form.state,
      lga: form.lga,
      farmSize: Number(form.farmSize) || 0,
      experience: Number(form.experience) || 0,
      bio: form.bio,
      crops: form.crops,
    }).then((ok) => {
      if (ok) toast.success("Profile saved");
    });
  };

  const resend = () => {
    setResending(true);
    void resendConfirmation(user.email)
      .then((result) => {
        if (!result.ok) toast.error(result.error ?? "Could not send the confirmation email.");
        else toast.success("Confirmation email sent — check your inbox.");
      })
      .finally(() => setResending(false));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="Farm profile" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Your operating details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="profile-name">
            <input
              id="profile-name"
              className={inputCls}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          <Field label="Phone number" htmlFor="profile-phone">
            <input
              id="profile-phone"
              className={inputCls}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </Field>
          <Field label="State" htmlFor="profile-state">
            <select
              id="profile-state"
              className={inputCls}
              value={form.state}
              onChange={(event) => {
                const next = event.target.value;
                setForm({ ...form, state: next, lga: NIGERIA_STATES[next][0] });
              }}
            >
              {Object.keys(NIGERIA_STATES).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="LGA" htmlFor="profile-lga">
            <select
              id="profile-lga"
              className={inputCls}
              value={form.lga}
              onChange={(event) => setForm({ ...form, lga: event.target.value })}
            >
              {(NIGERIA_STATES[form.state] ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Farm size (hectares)" htmlFor="profile-size">
            <input
              id="profile-size"
              type="number"
              min="0"
              step="0.5"
              className={inputCls}
              value={form.farmSize}
              onChange={(event) => setForm({ ...form, farmSize: event.target.value })}
            />
          </Field>
          <Field label="Years of experience" htmlFor="profile-exp">
            <input
              id="profile-exp"
              type="number"
              min="0"
              className={inputCls}
              value={form.experience}
              onChange={(event) => setForm({ ...form, experience: event.target.value })}
            />
          </Field>
        </div>
        <div className="mt-4">
          <p className={labelCls}>Crops grown</p>
          <CropChips value={form.crops} onChange={(next) => setForm({ ...form, crops: next })} />
        </div>
        <div className="mt-4">
          <Field label="About your farm" htmlFor="profile-bio">
            <textarea
              id="profile-bio"
              rows={4}
              className={inputCls}
              value={form.bio}
              onChange={(event) => setForm({ ...form, bio: event.target.value })}
            />
          </Field>
        </div>
        <button type="button" onClick={save} className={`${btnPrimary} mt-4`}>
          Save profile
        </button>
      </section>

      <aside className="grid content-start gap-4">
        <div className={`${panel} p-5`}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-ink">
              Verification
            </p>
            <StatusBadge status={user.verification} />
          </div>
          {user.verification === "verified" ? (
            <p className="mt-3 flex items-start gap-2 text-base text-muted-ink">
              <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-leaf" />
              Your farm is verified. Buyers see the badge on every listing and lender products are
              open to you.
            </p>
          ) : (
            <>
              <p className="mt-2 text-base text-muted-ink">
                Confirm your email address to unlock the verified badge. Once confirmed, the
                platform team reviews your farm details and buyers see your badge on every listing.
              </p>
              <button
                type="button"
                onClick={resend}
                disabled={resending}
                className={`${btnPrimary} mt-3 disabled:opacity-60`}
              >
                <EnvelopeSimple size={17} weight="bold" />
                {resending ? "Sending…" : "Resend confirmation email"}
              </button>
            </>
          )}
        </div>
        <div className={`${panel} p-5`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-ink">
            Account
          </p>
          <p className="mt-2 text-base text-ink">{user.email}</p>
          <p className="text-[13px] text-muted-ink">
            Member since {formatDate(user.createdAt)} · {user.state} State
          </p>
          <p className="mt-3 border-t border-line pt-3 text-[13px] text-muted-ink">
            Your details are saved securely to your account and visible to counterparties you
            transact with.
          </p>
        </div>
        <SecurityPanel user={user} />
      </aside>
    </div>
  );
}