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
 * Trigger email/password sign-in or sign-up and establish authenticated session.
 */
export function usePasswordAuth() {
  const signUpMutation = useMutation(api.auth.signUpWithPassword);
  const signInMutation = useMutation(api.auth.signInWithPassword);
  const { setSession, signOut } = useAuthActions();

  return {
    signUpWithPassword: async (input: {
      name: string;
      email: string;
      password: string;
    }) => {
      const result = await signUpMutation(input);
      await setSession(result.tokens);
      return result;
    },
    signInWithPassword: async (input: {
      email: string;
      password: string;
    }) => {
      const result = await signInMutation(input);
      await setSession(result.tokens);
      return result;
    },
    signOut,
  };
}

/**
 * Persist completed client contact details (`name`, `phone`, `ci`, `address`, `houseVoltage`).
 */
export function useCompleteProfile(): (
  input: CompleteProfileInput,
) => Promise<UserProfile | null> {
  const completeProfile = useMutation(api.users.completeProfile);
  return (input) => completeProfile(input);
}

/**
 * Check whether the user profile has all required fields for confirming an order.
 */
export function isUserProfileComplete(
  user: UserProfile | null | undefined,
): boolean {
  return Boolean(
    user &&
      user.profileCompleted &&
      user.name?.trim() &&
      user.phone?.trim() &&
      user.ci?.trim() &&
      user.address?.trim() &&
      user.houseVoltage,
  );
}
