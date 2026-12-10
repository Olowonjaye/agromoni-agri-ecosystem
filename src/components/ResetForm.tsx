import { useState } from "react";
import { ArrowLeft, EnvelopeSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { requestPasswordReset } from "../lib/store";
import { Field, btnGhost, btnPrimary, inputCls } from "./Shell";

const hintCls = "text-[13px] text-muted-ink";

export function ResetForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    if (!email.trim()) {
      toast.error("Enter the email address on your account.");
      return;
    }
    setBusy(true);
    const result = await requestPasswordReset(email);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error ?? "Could not send the reset link.");
      return;
    }
    setSent(true);
    toast.success("Reset link sent — check your inbox.");
  };

  if (sent) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-center gap-2 text-leaf">
          <EnvelopeSimple size={22} weight="fill" />
          <p className="font-display text-xl font-semibold tracking-tight">
            Check your inbox
          </p>
        </div>
        <p className="mt-2 text-base text-muted-ink">
          If an account exists for <span className="font-semibold text-ink">{email}</span>,
          a secure link to reset your password is on its way. The link expires
          shortly for your protection.
        </p>
        <button type="button" onClick={onBack} className={`${btnGhost} mt-4`}>
          <ArrowLeft size={16} weight="bold" /> Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <p className="font-display text-xl font-semibold tracking-tight">
        Reset your password
      </p>
      <p className="mt-1 text-base text-muted-ink">
        We&apos;ll email you a secure link to choose a new password.
      </p>
      <div className="mt-4 grid gap-3">
        <Field label="Email" htmlFor="reset-email">
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
            placeholder="you@example.com"
          />
        </Field>
        <p className={hintCls}>
          Email delivery depends on the project&apos;s SMTP settings. If the link
          does not arrive, contact support to reset your account manually.
        </p>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy}
          className={`${btnPrimary} justify-center disabled:opacity-60`}
        >
          {busy ? "Sending…" : "Send reset link"}
        </button>
        <button type="button" onClick={onBack} className={`${btnGhost} justify-center`}>
          <ArrowLeft size={16} weight="bold" /> Back to sign in
        </button>
      </div>
    </div>
  );
}