import { useMemo, useState } from "react";
import { Bell, CheckCircle, ChatsCircle, PaperPlaneTilt, ShieldCheck } from "@phosphor-icons/react";
import type { ChatMessage, User } from "../types";
import { NIGERIA_STATES, ROLE_LABEL } from "../types";
import { useStore } from "../lib/store";
import {
  markAllNotificationsRead,
  markNotificationRead,
  saveBusinessProfile,
  sendMessage,
  userName,
} from "../lib/marketplace";
import {
  Avatar,
  EmptyState,
  Field,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
} from "./Shell";

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function InboxPanel({ user }: { user: User }) {
  const { db } = useStore();
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const notifications = useMemo(
    () => db.notifications.filter((item) => item.userId === user.id),
    [db.notifications, user.id],
  );
  const unread = notifications.filter((item) => !item.read);

  const threads = useMemo(() => {
    const byKey = new Map<string, ChatMessage[]>();
    db.messages
      .filter((message) => message.senderId === user.id || message.recipientId === user.id)
      .forEach((message) => {
        const list = byKey.get(message.threadKey) ?? [];
        list.push(message);
        byKey.set(message.threadKey, list);
      });
    return [...byKey.entries()]
      .map(([key, messages]) => {
        const sorted = [...messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const last = sorted[sorted.length - 1];
        const partner = last.senderId === user.id ? last.recipientId : last.senderId;
        return { key, messages: sorted, partner, last };
      })
      .sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt));
  }, [db.messages, user.id]);

  const current = threads.find((thread) => thread.key === activeThread) ?? threads[0];

  const send = async () => {
    if (!current || !draft.trim()) return;
    setBusy(true);
    const ok = await sendMessage(current.partner, draft);
    setBusy(false);
    if (ok) setDraft("");
  };

  return (
    <div className="space-y-6">
      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">Notifications</h2>
            <p className="text-[13px] text-muted-ink">
              {unread.length ? `${unread.length} unread` : "You are up to date"} · {notifications.length} total
            </p>
          </div>
          <button
            type="button"
            className={btnGhost}
            disabled={!unread.length}
            onClick={() => void markAllNotificationsRead(unread.map((item) => item.id))}
          >
            <CheckCircle size={16} weight="bold" /> Mark all read
          </button>
        </div>
        {notifications.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              glyph={Bell}
              title="No notifications yet"
              description="Order placements, quotations and status changes from your counterparties will land here."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {notifications.slice(0, 25).map((item) => (
              <li key={item.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <span
                  className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.read ? "bg-line" : "bg-amber"}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${item.read ? "font-medium text-ink" : "font-semibold text-ink"}`}>{item.title}</p>
                  <p className="text-[13px] text-muted-ink">{item.body}</p>
                  <p className="mt-0.5 text-[13px] text-muted-ink">{dateFmt(item.createdAt)}</p>
                </div>
                {item.read ? null : (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(item.id)}
                    className="shrink-0 text-[13px] font-semibold text-leaf-dark hover:underline"
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${panel} overflow-hidden`}>
        <div className="border-b border-line px-4 py-3 sm:px-5">
          <h2 className="font-display text-lg font-semibold text-ink">Messages</h2>
          <p className="text-[13px] text-muted-ink">Conversations with farmers and counterparties on your transactions.</p>
        </div>
        {threads.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              glyph={ChatsCircle}
              title="No conversations yet"
              description="Once an order or booking is live, messages exchanged with the other party appear here."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr]">
            <ul className="border-b border-line lg:border-b-0 lg:border-r">
              {threads.map((thread) => (
                <li key={thread.key}>
                  <button
                    type="button"
                    onClick={() => setActiveThread(thread.key)}
                    className={`flex w-full items-center gap-3 border-b border-line/60 px-4 py-3 text-left transition ${
                      current?.key === thread.key ? "bg-leaf-soft/60" : "hover:bg-canvas"
                    }`}
                  >
                    <Avatar name={userName(thread.partner)} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{userName(thread.partner)}</span>
                      <span className="block truncate text-[13px] text-muted-ink">{thread.last.body}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="p-4 sm:p-5">
              {current ? (
                <>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{userName(current.partner)}</p>
                    <p className="text-[13px] text-muted-ink">{dateFmt(current.last.createdAt)}</p>
                  </div>
                  <div className="max-h-[320px] space-y-2 overflow-y-auto rounded-lg border border-line bg-canvas/60 p-3">
                    {current.messages.map((message) => {
                      const mine = message.senderId === user.id;
                      return (
                        <div
                          key={message.id}
                          className={`max-w-[85%] rounded-lg border px-3 py-2 text-sm ${
                            mine
                              ? "ml-auto border-leaf/30 bg-leaf-soft text-ink"
                              : "border-line bg-surface text-ink"
                          }`}
                        >
                          <p>{message.body}</p>
                          <p className="mt-1 text-[13px] text-muted-ink">{dateFmt(message.createdAt)}</p>
                        </div>
                      );
                    })}
                  </div>
                  <form
                    className="mt-3 flex flex-col gap-2 sm:flex-row"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void send();
                    }}
                  >
                    <label className="sr-only" htmlFor="thread-draft">
                      Message
                    </label>
                    <input
                      id="thread-draft"
                      className={inputCls}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder={`Reply to ${userName(current.partner)}…`}
                    />
                    <button type="submit" className={btnPrimary} disabled={busy || !draft.trim()}>
                      <PaperPlaneTilt size={16} weight="bold" /> Send
                    </button>
                  </form>
                </>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function BusinessProfilePanel({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const [businessName, setBusinessName] = useState(user.businessName ?? "");
  const [cacNumber, setCacNumber] = useState(user.cacNumber ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [state, setState] = useState(user.state ?? "");
  const [lga, setLga] = useState(user.lga ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [busy, setBusy] = useState(false);

  const lgas = state ? NIGERIA_STATES[state] ?? [] : [];

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        void saveBusinessProfile({ name, businessName, cacNumber, phone, state, lga, bio }).then(() =>
          setBusy(false),
        );
      }}
    >
      <section className={`${panel} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">Business verification</h2>
            <p className="text-[13px] text-muted-ink">
              {ROLE_LABEL[user.role]} · {user.email}
            </p>
          </div>
          <StatusBadge status={user.verification} />
        </div>
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-leaf/25 bg-leaf-soft/50 px-3 py-2.5 text-[13px] text-ink">
          <ShieldCheck size={18} weight="duotone" className="mt-0.5 shrink-0 text-leaf-dark" />
          Verified badges are granted by the platform admin after the CAC number and contact details below are
          checked. Farmers see the badge on every catalogue card and booking page.
        </p>
      </section>

      <section className={`${panel} p-4 sm:p-5`}>
        <h2 className="font-display text-lg font-semibold text-ink">Business details</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Contact name" htmlFor="bp-name">
            <input id="bp-name" className={inputCls} value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Registered business name" htmlFor="bp-business">
            <input
              id="bp-business"
              className={inputCls}
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
              placeholder="e.g. GreenAcre Inputs Ltd"
            />
          </Field>
          <Field label="CAC / RC number" htmlFor="bp-cac" hint="Format: RC 1234567">
            <input
              id="bp-cac"
              className={inputCls}
              value={cacNumber}
              onChange={(event) => setCacNumber(event.target.value)}
              placeholder="RC 0000000"
            />
          </Field>
          <Field label="Phone" htmlFor="bp-phone">
            <input
              id="bp-phone"
              className={inputCls}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0800 000 0000"
            />
          </Field>
          <Field label="State" htmlFor="bp-state">
            <select
              id="bp-state"
              className={inputCls}
              value={state}
              onChange={(event) => {
                setState(event.target.value);
                setLga("");
              }}
            >
              <option value="">Select state</option>
              {Object.keys(NIGERIA_STATES).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <Field label="LGA" htmlFor="bp-lga">
            <select id="bp-lga" className={inputCls} value={lga} onChange={(event) => setLga(event.target.value)} disabled={!lgas.length}>
              <option value="">Select LGA</option>
              {lgas.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Business description" htmlFor="bp-bio" hint="Shown to farmers on your public profile.">
            <textarea
              id="bp-bio"
              className={`${inputCls} min-h-[96px]`}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="What you supply, where you deliver from, and how long you have traded."
            />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save business details
          </button>
        </div>
      </section>
    </form>
  );
}