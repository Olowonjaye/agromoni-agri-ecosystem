import { AuthPage } from "@/components/AuthPage";

// Superseded by the unified AuthPage (sign in / sign up / reset). Kept as a
// thin re-export so any legacy deep link still renders the real auth surface.
export function LoginPage() {
  return <AuthPage />;
}
