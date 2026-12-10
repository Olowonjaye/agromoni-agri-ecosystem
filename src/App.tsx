import { useState } from "react";
import { Toaster, toast } from "sonner";
import {
  ArrowRight,
  CheckCircle,
  Clock,
  EnvelopeSimple,
  SignOut,
} from "@phosphor-icons/react";
import { DEFERRED_ROLES, ROLE_LABEL } from "./types";
import type { User } from "./types";
import { resendConfirmation, signOut, useStore } from "./lib/store";
import { AuthProvider } from "./auth/AuthProvider";
import { AuthPage } from "./components/AuthPage";
import { Brand } from "./components/Shell";
import { FarmerDashboard } from "./pages/FarmerDashboard";
import { BuyerDashboard } from "./pages/BuyerDashboard";
import { LenderDashboard } from "./pages/LenderDashboard";
import { AdminDashboard } from "./pages/AdminDashboard";
import { SupplierDashboard } from "./pages/SupplierDashboard";
import { TransportDashboard } from "./pages/TransportDashboard";
import { StorageDashboard } from "./pages/StorageDashboard";

import { InvestorDashboard } from "./pages/InvestorDashboard";
import { GovernmentDashboard } from "./pages/GovernmentDashboard";

 export default function App() {
  const { user, loading } = useStore();

  return (
    <AuthProvider>
      <div className="min-h-screen bg-canvas text-ink">
        <Toaster
          position="bottom-right"
          closeButton
          richColors
          toastOptions={{
            style: {
              background: "#ffffff",
              color: "#12261f",
              border: "1px solid #d7e2d4",
            },
          }}
        />
        {loading ? (
          <Splash />
        ) : !user ? (
          <AuthPage />
        ) : DEFERRED_ROLES.includes(user.role) ? (
          <ComingSoon user={user} />
        ) : (
          <RoleHome user={user} />
        )}
      </div>
    </AuthProvider>
  );
}

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-3">
        <Brand dark />
        <p className="text-sm text-white/70">Loading your workspace…</p>
      </div>
    </div>
  );
}

function RoleHome({ user }: { user: User }) {
  if (user.role === "farmer") return <FarmerDashboard user={user} />;
  if (user.role === "buyer") return <BuyerDashboard user={user} />;
  if (user.role === "lender") return <LenderDashboard user={user} />;
  if (user.role === "input_supplier") return <SupplierDashboard user={user} />;
  if (user.role === "transport") return <TransportDashboard user={user} />;
  if (user.role === "storage") return <StorageDashboard user={user} />;
  if (user.role === "investor") return <InvestorDashboard user={user} />;
  if (user.role === "government") return <GovernmentDashboard user={user} />;
  if (user.role === "admin") return <AdminDashboard user={user} />;
  return <AuthPage />;
}

function ComingSoon({ user }: { user: User }) {
  const [resending, setResending] = useState(false);
  const label = ROLE_LABEL[user.role];

  const resend = async () => {
    setResending(true);
    const result = await resendConfirmation(user.email);
    setResending(false);
    if (result.ok) toast.success("Confirmation email sent — check your inbox.");
    else toast.error(result.error ?? "Could not send the confirmation email.");
  };

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-5 py-10 sm:px-8">
      <div className="w-full max-w-2xl">
        <Brand />
        <div className="mt-6 rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber/40 bg-amber-soft px-3 py-1 text-[13px] font-semibold text-[#8a5510]">
            <Clock size={15} weight="bold" /> Waitlist
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold leading-[1.05] tracking-tight sm:text-4xl">
            {label} workspace is coming soon
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-ink">
            Your {label.toLowerCase()} account is registered and saved on the
            platform. This role&apos;s tools are the next module we ship — you
            are on the early-access list and will be notified when it opens.
          </p>

          <div className="mt-5 rounded-2xl border border-line bg-canvas p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-ink">
                Email status
              </p>
              {user.verification === "verified" ? (
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-leaf">
                  <CheckCircle size={15} weight="fill" /> Confirmed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-amber">
                  <EnvelopeSimple size={15} weight="bold" /> Awaiting confirmation
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-muted-ink">
              Signed in as <span className="font-semibold text-ink">{user.email}</span>.
              {user.verification !== "verified" &&
                " Confirm your email to secure your place on the list."}
            </p>
            {user.verification !== "verified" ? (
              <button
                type="button"
                onClick={() => void resend()}
                disabled={resending}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-leaf/40 disabled:opacity-60"
              >
                <EnvelopeSimple size={16} weight="bold" />
                {resending ? "Sending…" : "Resend confirmation email"}
              </button>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-leaf/40"
            >
              <SignOut size={16} weight="bold" /> Sign out
            </button>
            <a
              href="https://agromoni.co/waitlist"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-leaf hover:underline"
            >
              Join the launch list <ArrowRight size={15} weight="bold" />
            </a>
          </div>
        </div>
        <p className="mt-4 text-center text-[13px] text-muted-ink">
          Agromoni · a shared agricultural ledger for farmers, buyers, lenders and
          the institutions that support them.
        </p>
      </div>
    </div>
  );
}