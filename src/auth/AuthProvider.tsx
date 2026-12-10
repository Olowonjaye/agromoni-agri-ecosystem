import { type ReactNode } from "react";
import { useStore, type StoreState } from "@/lib/store";

// The reactive store (src/lib/store.ts) is the single source of truth for auth
// and data. AuthProvider wraps the tree so the auth surface is mounted through a
// named provider; subscribing here re-renders the tree on session/data changes.
export function AuthProvider({ children }: { children: ReactNode }) {
  useStore();
  return <>{children}</>;
}

export function useAuth(): StoreState {
  return useStore();
}
