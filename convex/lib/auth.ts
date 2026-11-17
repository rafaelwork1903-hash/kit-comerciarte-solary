import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type AuthDbCtx = Pick<QueryCtx | MutationCtx, "auth" | "db" | "runQuery">;

/**
 * Require an authenticated caller and return their user document.
 */
export async function requireAuthUser(ctx: AuthDbCtx): Promise<Doc<"users">> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Debes iniciar sesión para continuar",
    });
  }

  const user = await ctx.db.get("users", userId);
  if (user === null) {
    throw new ConvexError({
      code: "USER_NOT_FOUND",
      message: "Usuario no encontrado",
    });
  }

  return user;
}

/**
 * Require an authenticated caller with role === "admin".
 */
export async function requireAdmin(ctx: AuthDbCtx): Promise<Doc<"users">> {
  const user = await requireAuthUser(ctx);
  if (user.role !== "admin") {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Acceso restringido a administradores",
    });
  }

  return user;
}
