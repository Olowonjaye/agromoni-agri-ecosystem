import { useState } from "react";
import { EnvelopeSimple, Plant } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { Crop, Role } from "../types";
import { DEFERRED_ROLES, NIGERIA_STATES, ROLE_OPTIONS } from "../types";
import { resendConfirmation, signUp } from "../lib/store";
import { passwordIssues } from "../lib/security";
import { PasswordInput } from "./SecurityPanel";
import { CropChips } from "./CropPicker";
import { btnGhost, btnPrimary, Field, inputCls, labelCls, panel } from "./Shell";

export const errorCls =
  "rounded-lg border border-[#a32a1e]/30 bg-[#fbeae8] px-3 py-2 text-sm text-[#a32a1e]";
export const noticeCls =
  "rounded-lg border border-amber/40 bg-amber-soft px-4 py-3 text-sm text-[#8a5510]";
export const hintCls = "text-[13px] text-muted-ink";

export function SignUpForm() {
  const [role, setRole] = useState<Role>("farmer");
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState("Kaduna");
  const [lga, setLga] = useState(NIGERIA_STATES.Kaduna[0]);
  const [farmSize, setFarmSize] = useState("6");
  const [experience, setExperience] = useState("3");
  const [crops, setCrops] = useState<Crop[]>(["Maize"]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [awaiting, setAwaiting] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const deferred = DEFERRED_ROLES.includes(role);
  const needsOrganization = role === "buyer" || role === "lender";

  const toggleCrop = (crop: Crop) =>
    setCrops((current) =>
      current.includes(crop) ? current.filter((item) => item !== crop) : [...current, crop],
    );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (needsOrganization && !organization.trim()) {
      setError("Enter your organisation or business name.");
      return;
    }
    const issues = passwordIssues(password);
    if (issues.length) {
      setError(`Password needs: ${issues.join(", ").toLowerCase()}.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await signUp({
        role,
        name: name.trim() || organization.trim(),
        email: email.trim(),
        password,
        phone: phone || undefined,
        state,
        lga,
        organization: needsOrganization ? organization.trim() : undefined,
        farmSize: role === "farmer" ? Number(farmSize) || 0 : undefined,
        experience: role === "farmer" ? Number(experience) || 0 : undefined,
        crops: role === "farmer" ? crops : undefined,
      });
      if (!result.ok) {
        setError(result.error ?? "Unable to create the account.");
        return;
      }
      if (result.needsConfirm) {
      setAwaiting(email.trim());
      toast.success("Account created — check your inbox to confirm your email.");
      } else {
        toast.success("Account created — welcome to Agromoni");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!awaiting) return;
    setResending(true);
    try {
      const result = await resendConfirmation(awaiting);
      if (result.ok) toast.success("Confirmation email sent — check your inbox.");
      else toast.error(result.error ?? "Could not send the confirmation email.");
    } catch {
      toast.error("Could not send the confirmation email.");
    } finally {
      setResending(false);
    }
  };

  if (awaiting) {
    return (
      <div className={`${panel} p-5 sm:p-6`}>
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-leaf-soft text-leaf">
          <EnvelopeSimple size={22} weight="fill" />
        </span>
        <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
          Confirm your email
        </h2>
        <p className="mt-1 text-base text-muted-ink">
          We sent a confirmation link to{" "}
          <span className="font-semibold text-ink">{awaiting}</span>. Open it to
          activate your {deferred ? "waitlist" : "account"} and sign in.
        </p>
        <p className={`${noticeCls} mt-4`}>
          Email delivery depends on the project&apos;s SMTP settings. If the
          message does not arrive, an administrator can confirm your account from
          the dashboard.
        </p>
        <div className="mt-5 grid gap-3">
          <button type="button" onClick={() => void resend()} disabled={resending} className={btnGhost}>
            <EnvelopeSimple size={17} weight="bold" />
            {resending ? "Sending…" : "Resend confirmation email"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAwaiting(null);
              setPassword("");
              setConfirm("");
            }}
            className={btnPrimary}
          >
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={`${panel} p-5 sm:p-6`}>
      <h2 className="font-display text-2xl font-semibold tracking-tight">Create your account</h2>
      <p className="mt-1 text-base text-muted-ink">
        Pick the role you play in the value chain. Every role can be registered today.
      </p>

      <fieldset className="mt-5">
        <legend className={labelCls}>Your role</legend>
        <div className="grid max-h-[248px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {ROLE_OPTIONS.map((option) => {
            const selected = role === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                aria-pressed={selected}
                className={`rounded-lg border px-2.5 py-2 text-left transition ${
                  selected
                    ? "border-leaf bg-leaf-soft text-leaf-dark"
                    : "border-line bg-surface text-muted-ink hover:border-leaf/40 hover:text-ink"
                }`}
              >
                <span className="block text-[13px] font-semibold leading-tight">
                  {option.label}
                </span>
                {option.deferred ? (
                  <span className="mt-0.5 block text-[11px] uppercase tracking-[0.08em] text-amber">
                    Waitlist
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[13px] text-muted-ink">
          {ROLE_OPTIONS.find((option) => option.value === role)?.blurb}
          {deferred
            ? " — this dashboard is in build, so you will land on the waitlist screen."
            : ""}
        </p>
      </fieldset>

      <div className="mt-5 grid gap-4">
        {needsOrganization ? (
          <Field label="Organisation name" htmlFor="signup-org">
            <input
              id="signup-org"
              required
              className={inputCls}
              placeholder="e.g. Lagos Fresh Foods Ltd"
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
            />
          </Field>
        ) : null}
        <Field label={role === "farmer" ? "Full name" : "Contact person"} htmlFor="signup-name">
          <input
            id="signup-name"
            required
            className={inputCls}
            placeholder="e.g. Amina Bello"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email address" htmlFor="signup-email">
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              className={inputCls}
              placeholder="you@example.ng"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Phone number" htmlFor="signup-phone">
            <input
              id="signup-phone"
              className={inputCls}
              placeholder="0803 000 0000"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-4">
          <PasswordInput
            label="Password"
            htmlFor="signup-password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
          />
          <div className="mt-3">
            <PasswordInput
              label="Confirm password"
              htmlFor="signup-confirm"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
          </div>
          {confirm && confirm !== password ? (
            <p className={`${errorCls} mt-2`}>The two passwords do not match.</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="State" htmlFor="signup-state">
            <select
              id="signup-state"
              className={inputCls}
              value={state}
              onChange={(event) => {
                const next = event.target.value;
                setState(next);
                setLga(NIGERIA_STATES[next][0]);
              }}
            >
              {Object.keys(NIGERIA_STATES).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="LGA" htmlFor="signup-lga">
            <select
              id="signup-lga"
              className={inputCls}
              value={lga}
              onChange={(event) => setLga(event.target.value)}
            >
              {NIGERIA_STATES[state].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {role === "farmer" ? (
          <div className="rounded-xl border border-line bg-canvas p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Farm size (hectares)" htmlFor="signup-size">
                <input
                  id="signup-size"
                  type="number"
                  min="0"
                  step="0.5"
                  className={inputCls}
                  value={farmSize}
                  onChange={(event) => setFarmSize(event.target.value)}
                />
              </Field>
              <Field label="Years of experience" htmlFor="signup-exp">
                <input
                  id="signup-exp"
                  type="number"
                  min="0"
                  className={inputCls}
                  value={experience}
                  onChange={(event) => setExperience(event.target.value)}
                />
              </Field>
            </div>
            <div className="mt-4">
              <p className={labelCls}>Crops you grow</p>
              <CropChips value={crops} onChange={setCrops} />
            </div>
          </div>
        ) : null}

        {error ? <p className={errorCls}>{error}</p> : null}

        <button type="submit" disabled={busy} className={btnPrimary}>
          <Plant size={18} weight="bold" /> {busy ? "Creating account…" : "Create account"}
        </button>
        <p className={hintCls}>
          Your account is created and activated instantly — no email
          confirmation step needed.
        </p>
      </div>
    </form>
  );
}