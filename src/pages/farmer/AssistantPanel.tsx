import { useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChatCircle,
  Info,
  PaperPlaneTilt,
  Plus,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import type { User } from "../../types";
import { useStore } from "../../lib/store";
import {
  askAgroAI,
  createConversation,
  knowledgeLookup,
  saveAIMessage,
} from "../../lib/farmServices";
import { SectionKicker, btnGhost, btnPrimary, panel, tnum } from "../../components/Shell";

const SUGGESTIONS = [
  "How wide should I space maize rows?",
  "When should I apply fertiliser to tomatoes?",
  "What are the signs of fall armyworm damage?",
  "How do I protect crops during a drought?",
];

const LANGS: { code: string; label: string; active: boolean }[] = [
  { code: "en", label: "English", active: true },
  { code: "ha", label: "Hausa", active: false },
  { code: "yo", label: "Yoruba", active: false },
  { code: "ig", label: "Igbo", active: false },
];

export function AssistantPanel({ user }: { user: User }) {
  const { db } = useStore();
  const reduce = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);

  const conversations = db.aiConversations;
  const [activeId, setActiveId] = useState<string>(conversations[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [aiOff, setAiOff] = useState(false);

  const messages = useMemo(
    () => db.aiMessages.filter((m) => m.conversationId === activeId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [db.aiMessages, activeId],
  );

  const scrollDown = () => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  const send = async (text: string) => {
    const query = text.trim();
    if (!query || thinking) return;
    setDraft("");

    let convId = activeId;
    if (!convId) {
      convId = await createConversation(user.id, query.slice(0, 48));
      setActiveId(convId);
    }
    if (!convId) return;

    await saveAIMessage(convId, "user", query, "offline");
    setThinking(true);

    const history = [...messages, { id: "tmp", conversationId: convId, role: "user" as const, content: query, source: "offline" as const, createdAt: new Date().toISOString() }]
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({ role: m.role, content: m.content }));

    const result = await askAgroAI(history);
    if (result.configured && result.reply) {
      setAiOff(false);
      await saveAIMessage(convId, "assistant", result.reply, "ai");
    } else {
      setAiOff(true);
      const hits = knowledgeLookup(db.articles, query);
      const offline = hits.length
        ? `Live AI is not configured on this deployment yet, so I searched the Agromoni Knowledge Centre instead.\n\n${hits
            .map((a, i) => `${i + 1}. ${a.title} — ${a.excerpt}`)
            .join("\n")}\n\nOpen the Knowledge Centre tab for the full articles. For a confirmed diagnosis, use Pest & disease reporting.`
        : `Live AI is not configured on this deployment yet, and no Knowledge Centre articles matched "${query}". Try the Knowledge Centre tab, or submit a Pest & disease report for an expert response.`;
      await saveAIMessage(convId, "assistant", offline, "offline");
    }
    setThinking(false);
    requestAnimationFrame(scrollDown);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className={`${panel} flex flex-col p-4`}>
        <SectionKicker index="01" label="Conversations" />
        <button type="button" onClick={() => { setActiveId(""); }} className={`${btnPrimary} mt-2 w-full justify-center`}>
          <Plus size={16} weight="bold" /> New conversation
        </button>
        <div className="mt-3 space-y-1.5 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveId(c.id)}
              className={`block w-full truncate rounded-lg px-3 py-2 text-left text-[14px] transition ${
                c.id === activeId ? "bg-leaf-soft font-semibold text-leaf-dark" : "text-muted-ink hover:bg-canvas"
              }`}
            >
              <ChatCircle size={15} className="mr-1.5 inline" />
              {c.title}
            </button>
          ))}
          {!conversations.length ? (
            <p className="px-1 py-2 text-[13px] text-muted-ink">No conversations yet — start one above.</p>
          ) : null}
        </div>
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Language</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {LANGS.map((l) => (
              <span
                key={l.code}
                title={l.active ? undefined : "Coming soon"}
                className={`rounded-full border px-2.5 py-1 text-[13px] ${
                  l.active ? "border-leaf/40 bg-leaf-soft text-leaf-dark" : "border-line text-muted-ink/70"
                }`}
              >
                {l.label}
                {!l.active ? <span className="ml-1 text-[11px]">soon</span> : null}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <section className={`${panel} flex min-h-[560px] flex-col p-0`}>
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-leaf-soft text-leaf-dark">
            <Sparkle size={20} weight="fill" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Agromoni AI – Your Smart Farming Assistant</h2>
            <p className="text-[13px] text-muted-ink">General agronomy guidance — not a verified diagnosis.</p>
          </div>
        </header>

        {aiOff ? (
          <div className="flex items-start gap-2 border-b border-amber/30 bg-amber-soft px-5 py-3 text-[13px] text-[#8a5510]">
            <WarningCircle size={16} className="mt-0.5 shrink-0" />
            Live AI is not configured yet. Answers below come from the on-platform Knowledge Centre and are clearly labelled.
          </div>
        ) : null}

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {!messages.length ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Info size={28} className="text-muted-ink/60" />
              <p className="mt-2 max-w-sm text-[15px] text-muted-ink">
                Ask about crop spacing, fertiliser timing, pests or weather. Try a suggestion below.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-full border border-line bg-canvas px-3 py-1.5 text-[13px] text-ink transition hover:border-leaf/40 hover:bg-leaf-soft"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <motion.div
                key={m.id}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] ${
                    m.role === "user"
                      ? "bg-leaf text-white"
                      : "border border-line bg-canvas text-ink"
                  }`}
                >
                  {m.content}
                  {m.role === "assistant" && m.source === "offline" ? (
                    <span className={`mt-2 block text-[11px] font-semibold uppercase tracking-[0.08em] ${tnum}`}>
                      Knowledge base article — not live AI
                    </span>
                  ) : null}
                </div>
              </motion.div>
            ))
          )}
          {thinking ? (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-line bg-canvas px-4 py-2.5 text-[14px] text-muted-ink">
                Agromoni is thinking…
              </div>
            </div>
          ) : null}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
          className="flex items-center gap-2 border-t border-line px-5 py-4"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask a farming question…"
            className="flex-1 rounded-xl border border-line bg-canvas px-4 py-2.5 text-[15px] outline-none focus:border-leaf"
          />
          <button type="submit" disabled={thinking || !draft.trim()} className={`${btnPrimary} disabled:opacity-50`}>
            <PaperPlaneTilt size={16} weight="fill" /> Send
          </button>
        </form>
      </section>
    </div>
  );
}
