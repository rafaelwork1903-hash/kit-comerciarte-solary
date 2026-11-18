import { useSignInWithGoogle, useOauth } from "@convex-dev/auth/methods/google/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { CompleteProfileInput, UserProfile } from "./types";

/**
 * Expose Convex authentication lifecycle state without leaking Convex APIs.
 */
export function useAuthStatus() {
  return useConvexAuth();
}

/**
 * Subscribe to the signed-in user document (`undefined` while loading, `null` when signed out).
 */
export function useCurrentUser(): {
  user: UserProfile | null | undefined;
  isLoading: boolean;
} {
  const user = useQuery(api.users.getCurrentUser);
  return {
    user,
    isLoading: user === undefined,
  };
}

/**
 * Trigger Google OAuth login/logout and inspect any redirect flow error.
 */
export function useGoogleAuth() {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const { signOut } = useAuthActions();

  return {
    signInWithGoogle: (redirectTo?: string) =>
      signIn(redirectTo ? { redirectTo } : undefined),
    signOut,
    flowError,
  };
}

/**
 * Persist completed client contact details (`name`, `phone`, `ci`) after OAuth sign-in.
 */
export function useCompleteProfile(): (
  input: CompleteProfileInput,
) => Promise<UserProfile | null> {
  const completeProfile = useMutation(api.users.completeProfile);
  return (input) => completeProfile(input);
}
