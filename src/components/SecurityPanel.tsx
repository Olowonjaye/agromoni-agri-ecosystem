import { useState } from "react";
import { ShieldCheck } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { User } from "../types";
import { updatePassword } from "../lib/store";
import { PASSWORD_HINT, passwordIssues, passwordScore } from "../lib/security";
import { Field, btnPrimary, inputCls } from "./Shell";

const SCORE_COLORS = ["bg-line", "bg-[#a32a1e]", "bg-amber", "bg-[#5a8f3c]", "bg-leaf"];
const SCORE_LABELS = ["Empty", "Weak", "Fair", "Good", "Strong"];

export function StrengthMeter({ password }: { password: string }) {
  const score = passwordScore(password);
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i <= score ? SCORE_COLORS[score] : "bg-line"}`}
          />
        ))}
      </div>
      <p className="mt-1 text-[13px] text-muted-ink">
        Strength: <span className="font-semibold text-ink">{SCORE_LABELS[score]}</span>
      </p>
    </div>
  );
}

export function PasswordInput({
  value,
  onChange,
  autoComplete = "new-password",
  label,
  htmlFor,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  label: string;
  htmlFor: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} htmlFor={htmlFor} hint={PASSWORD_HINT}>
      <div className="relative">
        <input
          id={htmlFor}
          type={show ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} pr-16`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted-ink hover:text-ink"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <StrengthMeter password={value} />
    </Field>
  );
}

export function SecurityPanel({ user }: { user: User }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const issues = passwordIssues(password);
    if (issues.length) {
      toast.error(issues[0]);
      return;
    }
    if (password !== confirm) {
      toast.error("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const result = await updatePassword(password);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error ?? "Could not change your password.");
      return;
    }
    setPassword("");
    setConfirm("");
    toast.success("Password updated");
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck size={20} weight="fill" className="text-leaf" />
        <p className="font-display text-lg font-semibold tracking-tight">Password</p>
      </div>
      <p className="mt-1 text-[13px] text-muted-ink">
        Signed in as {user.email}. Your password is managed by Supabase Auth and
        never leaves the secure auth service.
      </p>
      <div className="mt-4 grid gap-3">
        <PasswordInput
          value={password}
          onChange={setPassword}
          label="New password"
          htmlFor="security-new"
        />
        <Field label="Confirm new password" htmlFor="security-confirm">
          <div className="relative">
            <input
              id="security-confirm"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={`${inputCls} pr-16`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              aria-label={showConfirm ? "Hide password" : "Show password"}
              aria-pressed={showConfirm}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted-ink hover:text-ink"
            >
              {showConfirm ? "Hide" : "Show"}
            </button>
          </div>
        </Field>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy}
          className={`${btnPrimary} justify-center disabled:opacity-60`}
        >
          {busy ? "Updating…" : "Update password"}
        </button>
      </div>
    </div>
  );
}