import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";

function getAllowedRedirectOrigins(): string[] {
  const origins = ["http://localhost:5173", "http://localhost:4173"];
  const rawSiteUrl = env.SITE_URL;

  if (rawSiteUrl) {
    for (const entry of rawSiteUrl.split(",")) {
      const trimmed = entry.trim();
      if (trimmed) {
        origins.push(new URL(trimmed).origin);
      }
    }
  }

  return Array.from(new Set(origins));
}

const auth = setupConvexAuth({
  component: components.auth,
  usersTable: "users",
});

export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(
  auth,
  {
    component: components.authGoogle,
    allowedRedirectOrigins: getAllowedRedirectOrigins(),
  },
).attachUserCallbacks({
  createUser: internal.users.createUserGoogle,
  onSignIn: internal.users.onSignInGoogle,
});
