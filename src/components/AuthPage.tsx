import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  Eye,
  EyeSlash,
  LockKey,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { HERO_IMAGE } from "../data/seed";
import { signIn } from "../lib/store";
import { Brand, btnPrimary, Field, inputCls, panel } from "./Shell";
import { ResetForm } from "./ResetForm";
import { SignUpForm } from "./AuthForms";

const easeOut = [0.22, 1, 0.36, 1] as const;

type Mode = "signin" | "signup" | "reset";

const PLATFORM_MESSAGE =
  "Agromoni is a Nigeria-first agricultural technology platform designed to connect smallholder farmers, financial institutions, agricultural investors, government agencies, produce buyers, agricultural input suppliers, transport providers and storage facility providers.";

export function AuthPage() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("signin");

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <section className="relative isolate flex min-h-[78vh] flex-col overflow-hidden bg-ink px-5 sm:px-8">
        <img
          src={HERO_IMAGE}
          alt="Aerial view of Nigerian farmland patchwork at golden hour"
          width={1600}
          height={900}
          fetchPriority="high"
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/10" />

        <div className="relative z-10 py-6">
          <Brand dark />
        </div>

        <motion.div
          initial={reduce ? undefined : { y: 22 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.8, ease: easeOut }}
          className="relative z-10 flex max-w-3xl flex-1 flex-col justify-center py-10"
        >
          <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-white/75">
            Integrated Digital Agricultural Ecosystem
          </p>
          <h1 className="mt-3 font-display text-[44px] font-semibold leading-[1.05] tracking-tight text-white sm:text-[48px] lg:text-[56px] [text-wrap:balance]">
            One ledger for the farms, buyers and lenders feeding Nigeria.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            {PLATFORM_MESSAGE}
          </p>
          <ul className="mt-6 space-y-2.5">
            {[
              "Farmers list graded produce with real prices per kilo",
              "Buyers negotiate structured offers, not scattered chats",
              "Lenders underwrite against verifiable farm records",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-base text-white/90">
                <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-amber" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-7">
            <a
              href="#auth"
              className={btnPrimary}
              onClick={() => setMode("signup")}
            >
              Create your account
              <ArrowRight size={18} />
            </a>
          </div>
        </motion.div>

        <div className="relative z-10 flex flex-wrap gap-x-8 gap-y-2 border-t border-white/20 py-4 text-[13px] text-white/70">
          <span>
             All farm produce (Cereal crops, root and tuber, leguminous crop, fruit and vegetables etc)
           </span>
           <span>9 live role dashboards</span>
        </div>
      </section>

      <section id="auth" className="scroll-mt-6 bg-canvas px-5 py-12 sm:px-8 lg:py-16">
        <div className="mx-auto w-full max-w-[480px]">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1">
            {(
              [
                { id: "signin", label: "Sign in" },
                { id: "signup", label: "Create account" },
              ] as { id: Mode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                aria-pressed={mode === tab.id}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  mode === tab.id ? "bg-leaf text-white shadow-sm" : "text-muted-ink hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={reduce ? undefined : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: easeOut }}
            >
              {mode === "signin" ? <SignInForm onReset={() => setMode("reset")} /> : null}
              {mode === "signup" ? <SignUpForm /> : null}
              {mode === "reset" ? <ResetForm onBack={() => setMode("signin")} /> : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

function SignInForm({ onReset }: { onReset: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await signIn(email, password);
      if (!result.ok) {
        setError(result.error ?? "Unable to sign in.");
        return;
      }
      toast.success("Welcome back to Agromoni");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${panel} p-5 sm:p-6`}>
      <h2 className="font-display text-2xl font-semibold tracking-tight">Sign in to your ledger</h2>
      <p className="mt-1 text-base text-muted-ink">
        One account, one dashboard for your role in the value chain.
      </p>
      <div className="mt-5 grid gap-4">
        <Field label="Email address" htmlFor="signin-email">
          <input
            id="signin-email"
            type="email"
            required
            autoComplete="email"
            className={inputCls}
            placeholder="farmer@agromoni.ng"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="signin-password">
          <div className="relative">
            <input
              id="signin-password"
              type={show ? "text" : "password"}
              required
              autoComplete="current-password"
              className={`${inputCls} pr-11`}
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-ink transition hover:text-ink"
            >
              {show ? <EyeSlash size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        {error ? (
          <p className="rounded-lg border border-[#a32a1e]/30 bg-[#fbeae8] px-3 py-2 text-sm text-[#a32a1e]">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={busy} className={btnPrimary}>
          <LockKey size={18} weight="bold" /> {busy ? "Signing in…" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="text-sm font-semibold text-leaf underline-offset-4 transition hover:underline"
        >
          Forgot your password?
        </button>
      </div>
    </form>
  );
}