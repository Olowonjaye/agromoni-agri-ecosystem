import { useEffect, useState } from "react";

const HASH_PREFIX = "sha256:";
const FALLBACK_PREFIX = "plain:";

export const PASSWORD_HINT =
  "Use 8 or more characters with an uppercase letter, a lowercase letter, a number and a symbol.";

export const PASSWORD_RULES: { id: string; label: string; test: (value: string) => boolean }[] = [
  { id: "length", label: "At least 8 characters", test: (value) => value.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { id: "lower", label: "One lowercase letter", test: (value) => /[a-z]/.test(value) },
  { id: "digit", label: "One number", test: (value) => /[0-9]/.test(value) },
  { id: "symbol", label: "One symbol", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

export function passwordIssues(password: string): string[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.label);
}

/** 0 = empty, 1 = weak … 4 = very strong. */
export function passwordScore(password: string): number {
  if (!password) return 0;
  const met = PASSWORD_RULES.length - passwordIssues(password).length;
  if (met <= 2) return 1;
  if (met === 3) return 2;
  if (met === 4) return 3;
  return 4;
}

export async function hashPassword(password: string): Promise<string> {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return `${FALLBACK_PREFIX}${password}`;
    const bytes = new TextEncoder().encode(`agromoni:v1:${password}`);
    const digest = await subtle.digest("SHA-256", bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    return `${HASH_PREFIX}${hex}`;
  } catch {
    return `${FALLBACK_PREFIX}${password}`;
  }
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored) return false;
  if (stored.startsWith(FALLBACK_PREFIX)) return stored.slice(FALLBACK_PREFIX.length) === password;
  // Legacy seed accounts still hold plaintext passwords; they upgrade on the next sign-in.
  if (!stored.startsWith(HASH_PREFIX)) return stored === password;
  return (await hashPassword(password)) === stored;
}

/** Re-renders once per second while `active` so countdown copy stays honest. */
export function useCountdown(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}