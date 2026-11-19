import { getAuthUserId } from "@convex-dev/auth/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireAuthUser } from "./lib/auth";
import { vHouseVoltage, vUserRole } from "./schema";

const vGoogleMethod = v.object({
  name: v.literal("google"),
  profile: vGoogleProfile,
});

/**
 * Internal callback invoked on password sign-in.
 */
export const onSignInPassword = internalMutation({
  args: {
    method: v.object({
      name: v.literal("password"),
      profile: v.object({
        id: v.string(),
        email: v.optional(v.string()),
        name: v.optional(v.string()),
      }),
    }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async () => {
    return null;
  },
});

/**
 * Internal callback invoked once by Convex Auth when a Google account signs up.
 */
export const createUserGoogle = internalMutation({
  args: {
    method: vGoogleMethod,
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const { profile } = args.method;
    return await ctx.db.insert("users", {
      name: profile.name?.trim() ?? "",
      email: profile.email?.trim() ?? "",
      image: profile.picture,
      role: "client",
      profileCompleted: false,
    });
  },
});

/**
 * Internal callback invoked by Convex Auth on every Google sign-in.
 */
export const onSignInGoogle = internalMutation({
  args: {
    method: vGoogleMethod,
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (user === null) {
      throw new ConvexError({
        code: "USER_NOT_FOUND",
        message: "Usuario no encontrado",
      });
    }

    const { profile } = args.method;
    const patch: { email?: string; image?: string; name?: string } = {};

    if (profile.picture !== undefined && profile.picture !== user.image) {
      patch.image = profile.picture;
    }
    if (profile.email !== undefined && user.email === "") {
      patch.email = profile.email.trim();
    }
    if (
      !user.profileCompleted &&
      user.name === "" &&
      profile.name !== undefined
    ) {
      patch.name = profile.name.trim();
    }

    if (Object.keys(patch).length > 0) {
      await ctx.db.patch("users", args.userId, patch);
    }

    return null;
  },
});

/**
 * Return the currently signed-in user document, or null when unauthenticated.
 */
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    return await ctx.db.get("users", userId);
  },
});

/**
 * Complete or update the signed-in user's contact profile after login.
 */
export const completeProfile = mutation({
  args: {
    name: v.string(),
    phone: v.string(),
    ci: v.string(),
    address: v.string(),
    houseVoltage: vHouseVoltage,
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const name = args.name.trim();
    const phone = args.phone.trim();
    const ci = args.ci.trim();
    const address = args.address.trim();

    if (name.length < 2) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Ingresa un nombre válido",
      });
    }
    if (phone.length < 6) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Ingresa un número de teléfono válido",
      });
    }
    if (ci.length < 4) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Ingresa una cédula de identidad válida",
      });
    }
    if (address.length < 5) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Ingresa una dirección de entrega e instalación válida",
      });
    }

    await ctx.db.patch("users", user._id, {
      name,
      phone,
      ci,
      address,
      houseVoltage: args.houseVoltage,
      profileCompleted: true,
    });

    return await ctx.db.get("users", user._id);
  },
});

/**
 * Server-only helper to promote or demote an account role manually from CLI/tests.
 */
export const setUserRole = internalMutation({
  args: {
    userId: v.id("users"),
    role: vUserRole,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (user === null) {
      throw new ConvexError({
        code: "USER_NOT_FOUND",
        message: "Usuario no encontrado",
      });
    }
    await ctx.db.patch("users", args.userId, { role: args.role });
    return null;
  },
});

/**
 * Permite promover al primer administrador del sistema si aún no existe ninguno.
 * Una vez que existe al menos 1 administrador, queda bloqueada permanentemente.
 */
export const promoteInitialAdmin = mutation({
  args: {
    email: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existingAdmin = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first();

    if (existingAdmin !== null) {
      throw new ConvexError({
        code: "ADMIN_ALREADY_EXISTS",
        message: "Ya existe un administrador registrado en el sistema.",
      });
    }

    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (user === null) {
      throw new ConvexError({
        code: "USER_NOT_FOUND",
        message: "No se encontró ningún usuario con ese correo.",
      });
    }

    await ctx.db.patch("users", user._id, { role: "admin" });
    return null;
  },
});
