import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import { env, mutation } from "./_generated/server";
import { generateSalt, hashPassword } from "./lib/crypto";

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

const SESSION_TTL = {
  accessTokenTtlSeconds: 60,
  refreshInactivityTimeoutSeconds: 30 * 24 * 60 * 60,
  sessionMaxLifetimeSeconds: 30 * 24 * 60 * 60,
};

/**
 * Register a new user with name, email, and password.
 * Mints an authenticated session token bundle for the client.
 */
export const signUpWithPassword = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();
    const password = args.password;

    if (name.length < 2) {
      throw new ConvexError({
        code: "INVALID_NAME",
        message: "El nombre debe tener al menos 2 caracteres",
      });
    }

    if (!email.includes("@") || !email.includes(".")) {
      throw new ConvexError({
        code: "INVALID_EMAIL",
        message: "Ingresa un correo electrónico válido",
      });
    }

    if (password.length < 6) {
      throw new ConvexError({
        code: "PASSWORD_TOO_SHORT",
        message: "La contraseña debe tener al menos 6 caracteres",
      });
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing !== null) {
      throw new ConvexError({
        code: "EMAIL_TAKEN",
        message: "Ya existe una cuenta con este correo electrónico",
      });
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);

    const userId = await ctx.db.insert("users", {
      name,
      email,
      passwordHash,
      salt,
      role: "client",
      profileCompleted: false,
    });

    const tokens = await ctx.runMutation(
      components.auth.public._internal_dangerous_signIn,
      {
        claims: {
          method: "password",
          profile: {
            id: email,
            email,
            name,
          },
        },
        componentPath: "authGoogle",
        userId,
        ...SESSION_TTL,
      }
    );

    return {
      status: "complete" as const,
      tokens,
    };
  },
});

/**
 * Sign in an existing user with email and password.
 * Mints an authenticated session token bundle for the client.
 */
export const signInWithPassword = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const password = args.password;

    if (!email || !password) {
      throw new ConvexError({
        code: "INVALID_CREDENTIALS",
        message: "Ingresa tu correo y contraseña",
      });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (user === null || !user.passwordHash || !user.salt) {
      throw new ConvexError({
        code: "INVALID_CREDENTIALS",
        message: "Correo o contraseña incorrectos",
      });
    }

    const computedHash = await hashPassword(password, user.salt);
    if (computedHash !== user.passwordHash) {
      throw new ConvexError({
        code: "INVALID_CREDENTIALS",
        message: "Correo o contraseña incorrectos",
      });
    }

    const tokens = await ctx.runMutation(
      components.auth.public._internal_dangerous_signIn,
      {
        claims: {
          method: "password",
          profile: {
            id: user.email,
            email: user.email,
            name: user.name,
          },
        },
        componentPath: "authGoogle",
        userId: user._id,
        ...SESSION_TTL,
      }
    );

    return {
      status: "complete" as const,
      tokens,
    };
  },
});
