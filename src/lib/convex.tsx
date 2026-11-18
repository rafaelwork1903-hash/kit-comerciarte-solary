import { ConvexAuthProvider } from "@convex-dev/auth/react";
import type { ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { convexClient } from "./convexClient";

const authApi = {
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  isAuthenticated: api.auth.isAuthenticated,
};

/**
 * Root Convex + Convex Auth v2 provider isolated from UI components.
 */
export function SolarKitDataProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexAuthProvider client={convexClient} api={authApi}>
      {children}
    </ConvexAuthProvider>
  );
}
