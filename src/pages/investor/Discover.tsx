import { useMemo, useState } from "react";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChatCircle,
  Coins,
  MagnifyingGlass,
  MapPin,
  PaperPlaneTilt,
  Target,
  TrendUp,
} from "@phosphor-icons/react";
import type { AppDB, User } from "../../types";
import { SECTORS, STATES, formatDate, formatNaira, sectorLabel } from "../../types";
import { supabase } from "../../integrations/supabase/client";
import { notify, threadKey, userName } from "../../lib/marketplace";
import { refresh } from "../../lib/store";
import { submitOffer } from "../../lib/investing";
import {
  Stat,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  labelCls,
  panel,
  tnum,
} from "../../components/Shell";

const sdb = supabase as any;

type Sort = "newest" | "size" | "return";

export function DiscoverPanel({ user, db }: { user: User; db: AppDB }) {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("all");
  const [state, setState] = useState("all");
  const [budgetCap, setBudgetCap] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const proposals = db.investmentProposals;
  const selected = proposals.find((item) => item.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const cap = budgetCap === "all" ? Number.POSITIVE_INFINITY : Number(budgetCap);
    return proposals
      .filter((item) => {
        if (sector !== "all" && item.sector !== sector) return false;
        if (state !== "all" && item.state !== state) return false;
        if (item.budget > cap) return false;
        if (!needle) return true;
        return `${item.title} ${item.description} ${item.state} ${item.lga}`
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => {
        if (sort === "size") return b.budget - a.budget;
        if (sort === "return") return b.expectedReturnPct - a.expectedReturnPct;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [proposals, query, sector, state, budgetCap, sort]);

  const open = proposals.filter((item) => item.status === "open");
  const sought = open.reduce((sum, item) => sum + item.budget, 0);
  const avgReturn = open.length
    ? Math.round(open.reduce((sum, item) => sum + item.expectedReturnPct, 0) / open.length)
    : 0;
  const liveSectors = new Set(open.map((item) => item.sector)).size;

  async function sendMessage() {
    if (!selected) return;
    const body = message.trim();
    if (!body) {
      toast.error("Write a message before sending.");
      return;
    }
    const { error } = await sdb.from("messages").insert({
      thread_key: threadKey(user.id, selected.farmerId),
      sender_id: user.id,
      recipient_id: selected.farmerId,
      body,
    });
    if (error) {
      toast.error(`Message not sent: ${error.message}`);
      return;
    }
    await notify(
      selected.farmerId,
      "message",
      `New message from ${userName(user.id)}`,
      body.slice(0, 140),
    );
    setMessage("");
    toast.success("Message delivered to the project owner's inbox.");
    await refresh();
  }

  async function makeOffer(interestOnly: boolean) {
    if (!selected) return;
    const value = interestOnly ? 0 : Number(amount);
    if (!interestOnly && (!Number.isFinite(value) || value <= 0)) {
      toast.error("Enter the amount you want to offer in naira.");
      return;
    }
    setBusy(true);
    const ok = await submitOffer({
      proposal: selected,
      amount: value,
      note: note.trim(),
      interestOnly,
    });
    setBusy(false);
    if (ok) {
      setAmount("");
      setNote("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open proposals" value={String(open.length)} glyph={Target} hint="Live on the deal flow" />
        <Stat label="Capital sought" value={formatNaira(sought)} glyph={Coins} hint="Across open projects" />
        <Stat label="Average return" value={`${avgReturn}%`} glyph={TrendUp} hint="Owner-projected, per cycle" />
        <Stat label="Sectors live" value={String(liveSectors)} glyph={MagnifyingGlass} hint="Out of six tracked" />
      </div>

      <div className={`${panel} p-4 sm:p-5`}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="block xl:col-span-2">
            <span className={labelCls}>Search projects</span>
            <div className="relative">
              <MagnifyingGlass
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-ink"
              />
              <input
                className={`${inputCls} pl-9`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Maize expansion, cold storage, poultry…"
              />
            </div>
          </label>
          <label className="block">
            <span className={labelCls}>Sector</span>
            <select className={inputCls} value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="all">All sectors</option>
              {SECTORS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>State</span>
            <select className={inputCls} value={state} onChange={(e) => setState(e.target.value)}>
              <option value="all">All states</option>
              {STATES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Budget ceiling</span>
            <select className={inputCls} value={budgetCap} onChange={(e) => setBudgetCap(e.target.value)}>
              <option value="all">Any size</option>
              <option value="1000000">Up to ₦1m</option>
              <option value="5000000">Up to ₦5m</option>
              <option value="15000000">Up to ₦15m</option>
              <option value="50000000">Up to ₦50m</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">
            Sort
          </span>
          {(
            [
              ["newest", "Newest"],
              ["size", "Largest ask"],
              ["return", "Highest return"],
            ] as [Sort, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSort(value)}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                sort === value
                  ? "border-leaf/40 bg-leaf-soft text-leaf-dark"
                  : "border-line bg-canvas text-muted-ink hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto text-[13px] text-muted-ink">
            {filtered.length} of {proposals.length} proposals
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={`${panel} p-8 text-center`}>
          <p className="font-display text-[20px] text-ink">No proposals match these filters</p>
          <p className="mt-2 text-[15px] text-muted-ink">
            Widen the budget ceiling or clear the sector filter to see the rest of the deal flow.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const progress = item.budget ? Math.min(100, Math.round((item.raised / item.budget) * 100)) : 0;
            return (
              <motion.article
                key={item.id}
                whileHover={reduce ? undefined : { y: -4 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`${panel} flex flex-col p-5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[13px] font-semibold text-muted-ink">
                    {sectorLabel(item.sector)}
                  </span>
                  <StatusBadge status={item.status} />
                </div>
                <h3 className="mt-3 font-display text-[19px] leading-snug text-ink">{item.title}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-ink">
                  <MapPin size={14} weight="bold" />
                  {item.lga ? `${item.lga}, ` : ""}
                  {item.state || "Nigeria"}
                </p>
                <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted-ink">
                  {item.description || "The owner has not added a description yet."}
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[14px]">
                  <div>
                    <dt className="text-[13px] text-muted-ink">Budget</dt>
                    <dd className={`${tnum} font-semibold text-ink`}>{formatNaira(item.budget)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted-ink">Expected return</dt>
                    <dd className={`${tnum} font-semibold text-leaf-dark`}>{item.expectedReturnPct}%</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted-ink">Duration</dt>
                    <dd className={tnum}>{item.durationMonths} months</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted-ink">Milestones</dt>
                    <dd className={tnum}>
                      {item.milestones.filter((m) => m.done).length}/{item.milestones.length}
                    </dd>
                  </div>
                </dl>
                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-1.5 text-[13px] text-muted-ink">
                    {formatNaira(item.raised)} raised · {progress}% of {formatNaira(item.budget)}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    className={`${btnGhost} flex-1`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    Review project
                    <ArrowRight size={15} weight="bold" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {selected ? (
        <section className={`${panel} p-5 sm:p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
                {sectorLabel(selected.sector)} · published {formatDate(selected.createdAt)}
              </p>
              <h3 className="mt-1 font-display text-[24px] leading-tight text-ink">{selected.title}</h3>
              <p className="mt-1 text-[14px] text-muted-ink">
                Project owner: {userName(selected.farmerId)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <button type="button" className={btnGhost} onClick={() => setSelectedId(null)}>
                Close
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-4">
              <div>
                <h4 className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
                  Project description
                </h4>
                <p className="mt-2 text-[16px] leading-relaxed text-ink">
                  {selected.description || "No description submitted."}
                </p>
              </div>
              <div>
                <h4 className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
                  Expected returns and risks
                </h4>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[13px] text-muted-ink">Projected return</p>
                    <p className={`${tnum} font-display text-[20px] text-leaf-dark`}>
                      {selected.expectedReturnPct}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[13px] text-muted-ink">Term</p>
                    <p className={`${tnum} font-display text-[20px] text-ink`}>
                      {selected.durationMonths} mo
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[13px] text-muted-ink">Capital needed</p>
                    <p className={`${tnum} font-display text-[20px] text-ink`}>
                      {formatNaira(Math.max(0, selected.budget - selected.raised))}
                    </p>
                  </div>
                </div>
                <p className="mt-2 rounded-xl border border-amber/40 bg-amber-soft p-3 text-[15px] leading-relaxed text-[#8a5510]">
                  <span className="font-semibold">Risk notes: </span>
                  {selected.risks || "The owner has not listed risks for this project."}
                </p>
              </div>
              <div>
                <h4 className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-ink">
                  Milestones
                </h4>
                {selected.milestones.length === 0 ? (
                  <p className="mt-2 text-[15px] text-muted-ink">
                    No milestones published — request them before committing funds.
                  </p>
                ) : (
                  <ol className="mt-2 space-y-2">
                    {selected.milestones.map((milestone, index) => (
                      <li
                        key={milestone.id}
                        className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-3"
                      >
                        <span
                          className={`${tnum} flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                            milestone.done
                              ? "bg-leaf text-white"
                              : "bg-surface text-muted-ink ring-1 ring-line"
                          }`}
                        >
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="text-[15px] font-semibold text-ink">{milestone.label}</p>
                          <p className="text-[13px] text-muted-ink">
                            Due {milestone.due || "—"}
                            {milestone.done ? " · complete" : " · pending"}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-canvas p-4">
                <h4 className="font-display text-[17px] text-ink">Submit an investment offer</h4>
                <label className="mt-3 block">
                  <span className={labelCls}>Amount (₦)</span>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="2500000"
                  />
                </label>
                <label className="mt-3 block">
                  <span className={labelCls}>Terms or note to the owner</span>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Tranche release against milestone 2, quarterly reporting…"
                  />
                </label>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    className={`${btnPrimary} flex-1`}
                    disabled={busy}
                    onClick={() => void makeOffer(false)}
                  >
                    <PaperPlaneTilt size={16} weight="bold" />
                    Send offer
                  </button>
                  <button
                    type="button"
                    className={`${btnGhost} flex-1`}
                    disabled={busy}
                    onClick={() => void makeOffer(true)}
                  >
                    Express interest
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-canvas p-4">
                <h4 className="font-display text-[17px] text-ink">Message the project owner</h4>
                <p className="mt-1 text-[13px] text-muted-ink">
                  Delivered to their Agromoni inbox and notification feed.
                </p>
                <textarea
                  rows={3}
                  className={`${inputCls} mt-2`}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Can you share yield history for the last two seasons?"
                />
                <button
                  type="button"
                  className={`${btnGhost} mt-2 w-full`}
                  onClick={() => void sendMessage()}
                >
                  <ChatCircle size={16} weight="bold" />
                  Send message
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}