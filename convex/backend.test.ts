/// <reference types="vite/client" />
import { registerGoogleOauth } from "@convex-dev/auth/components/google/test";
import { registerCore, sessionIdentity } from "@convex-dev/auth/test";
import { createFunctionHandle } from "convex/server";
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, components, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob([
  "./**/*.ts",
  "!./**/*.test.ts",
  "!./auth.config.ts",
  "!./convex.config.ts",
]);

function setupTestBackend() {
  const t = convexTest(schema, modules);
  registerCore(t, "auth");
  registerGoogleOauth(t, "authGoogle");
  return t;
}

async function signUpGoogleTestUser(
  t: ReturnType<typeof setupTestBackend>,
  profile: {
    id: string;
    email: string;
    name: string;
    picture?: string;
  },
) {
  const tokens = await t.run(async (ctx) => {
    const createUserHandle = await createFunctionHandle(
      internal.users.createUserGoogle,
    );
    const onSignInHandle = await createFunctionHandle(
      internal.users.onSignInGoogle,
    );

    return await ctx.runMutation(
      components.auth.public._internal_dangerous_signUp,
      {
        claims: {
          method: "google",
          profile: {
            id: profile.id,
            email: profile.email,
            emailVerified: true,
            name: profile.name,
            picture: profile.picture,
          },
        },
        componentPath: "authGoogle",
        createUserHandle,
        onSignInHandle,
        accessTokenTtlSeconds: 60,
        refreshInactivityTimeoutSeconds: 60 * 60 * 24,
        sessionMaxLifetimeSeconds: 60 * 60 * 24 * 30,
      },
    );
  });

  return {
    userId: tokens.userId as Id<"users">,
    tokens,
    asUser: t.withIdentity(sessionIdentity(tokens)),
  };
}

describe("SolarKit Convex backend", () => {
  it("creates Google user as client, completes profile, and allows signOut", async () => {
    const t = setupTestBackend();

    expect(await t.query(api.users.getCurrentUser, {})).toBeNull();
    expect(await t.query(api.auth.isAuthenticated, {})).toBe(false);

    const { asUser, tokens } = await signUpGoogleTestUser(t, {
      id: "google-sub-1",
      email: "cliente@example.com",
      name: "Carlos Perez",
      picture: "https://example.com/avatar.png",
    });

    expect(await asUser.query(api.auth.isAuthenticated, {})).toBe(true);

    const createdUser = await asUser.query(api.users.getCurrentUser, {});
    expect(createdUser).toMatchObject({
      name: "Carlos Perez",
      email: "cliente@example.com",
      image: "https://example.com/avatar.png",
      role: "client",
      profileCompleted: false,
    });

    await expect(
      asUser.mutation(api.users.completeProfile, {
        name: "A",
        phone: "70012345",
        ci: "1234567",
      }),
    ).rejects.toThrow();

    const updatedUser = await asUser.mutation(api.users.completeProfile, {
      name: "Carlos Alberto Perez",
      phone: "+591 70012345",
      ci: "8945123 LP",
    });
    expect(updatedUser).toMatchObject({
      name: "Carlos Alberto Perez",
      phone: "+591 70012345",
      ci: "8945123 LP",
      role: "client",
      profileCompleted: true,
    });

    await asUser.mutation(api.auth.signOut, {
      refreshToken: tokens.refreshToken,
    });
    expect(await asUser.query(api.auth.isAuthenticated, {})).toBe(false);
    expect(await asUser.query(api.users.getCurrentUser, {})).toBeNull();

    // Returning Google sign-in does not overwrite completed profile or role
    await t.mutation(internal.users.onSignInGoogle, {
      userId: updatedUser!._id,
      method: {
        name: "google",
        profile: {
          id: "google-sub-1",
          email: "cliente@example.com",
          emailVerified: true,
          name: "Otro Nombre Google",
          picture: "https://example.com/new-avatar.png",
        },
      },
    });
    const afterReSignIn = await t.run(async (ctx) =>
      ctx.db.get("users", updatedUser!._id),
    );
    expect(afterReSignIn).toMatchObject({
      name: "Carlos Alberto Perez",
      phone: "+591 70012345",
      ci: "8945123 LP",
      role: "client",
      profileCompleted: true,
      image: "https://example.com/new-avatar.png",
    });
  });

  it("allows registration and login with email and password without Google", async () => {
    const t = setupTestBackend();

    // 1. Register with email and password
    const signUpResult = await t.mutation(api.auth.signUpWithPassword, {
      name: "Rafael Admin",
      email: "admin@solarkit.com",
      password: "secretpassword123",
    });

    expect(signUpResult.status).toBe("complete");
    expect(signUpResult.tokens.accessToken).toBeDefined();

    // The user document was created
    const asUser = t.withIdentity(sessionIdentity(signUpResult.tokens));
    const currentUser = await asUser.query(api.users.getCurrentUser, {});
    expect(currentUser).toMatchObject({
      name: "Rafael Admin",
      email: "admin@solarkit.com",
      role: "client",
      profileCompleted: false,
    });

    // 2. Duplicate email is rejected
    await expect(
      t.mutation(api.auth.signUpWithPassword, {
        name: "Otro Usuario",
        email: "admin@solarkit.com",
        password: "anotherpassword",
      }),
    ).rejects.toThrow("Ya existe una cuenta con este correo electrónico");

    // 3. Invalid credentials rejected
    await expect(
      t.mutation(api.auth.signInWithPassword, {
        email: "admin@solarkit.com",
        password: "wrongpassword",
      }),
    ).rejects.toThrow("Correo o contraseña incorrectos");

    // 4. Successful login with correct password
    const signInResult = await t.mutation(api.auth.signInWithPassword, {
      email: "admin@solarkit.com",
      password: "secretpassword123",
    });
    expect(signInResult.status).toBe("complete");
    expect(signInResult.tokens.accessToken).toBeDefined();

    const asLoggedInUser = t.withIdentity(sessionIdentity(signInResult.tokens));
    expect(await asLoggedInUser.query(api.auth.isAuthenticated, {})).toBe(true);
  });

  it("enforces admin role on product and settings mutations while keeping active catalog public", async () => {
    const t = setupTestBackend();

    const client = await signUpGoogleTestUser(t, {
      id: "google-client",
      email: "client@example.com",
      name: "Cliente",
    });
    const admin = await signUpGoogleTestUser(t, {
      id: "google-admin",
      email: "admin@solarkit.bo",
      name: "Admin SolarKit",
    });
    await t.mutation(internal.users.setUserRole, {
      userId: admin.userId,
      role: "admin",
    });

    const productInput = {
      name: "Panel Solar 550W",
      brand: "JA Solar",
      type: "panel" as const,
      wattage: 550,
      price: 165,
      stock: 12,
      description: "Panel monocristalino de alta eficiencia",
      photos: ["https://example.com/panel.jpg"],
      active: true,
    };

    // Unauthenticated callers cannot mutate inventory or settings
    await expect(
      t.mutation(api.products.create, productInput),
    ).rejects.toThrow();
    await expect(
      t.mutation(api.settings.updateMontaje, { mode: "fijo", value: 100 }),
    ).rejects.toThrow();
    await expect(t.query(api.products.listAll, {})).rejects.toThrow();

    // Authenticated client users cannot mutate inventory or settings
    await expect(
      client.asUser.mutation(api.products.create, productInput),
    ).rejects.toThrow();
    await expect(
      client.asUser.mutation(api.settings.updateMontaje, {
        mode: "fijo",
        value: 100,
      }),
    ).rejects.toThrow();
    await expect(client.asUser.query(api.products.listAll, {})).rejects.toThrow();

    // Admin creates active and inactive products
    const activeProduct = await admin.asUser.mutation(
      api.products.create,
      productInput,
    );
    const inactiveProduct = await admin.asUser.mutation(api.products.create, {
      ...productInput,
      name: "Inversor Borrador",
      type: "inversor",
      wattage: 3000,
      price: 550,
      stock: 4,
      active: false,
    });

    expect(activeProduct).not.toBeNull();
    expect(inactiveProduct).not.toBeNull();

    // Public catalog only sees active products
    const publicCatalog = await t.query(api.products.listActive, {});
    expect(publicCatalog).toHaveLength(1);
    expect(publicCatalog[0]?.name).toBe("Panel Solar 550W");

    const filteredInverters = await t.query(api.products.listActive, {
      type: "inversor",
    });
    expect(filteredInverters).toHaveLength(0);

    // Inactive product details are hidden from public/clients, visible to admin
    expect(
      await t.query(api.products.getById, { productId: inactiveProduct!._id }),
    ).toBeNull();
    expect(
      await client.asUser.query(api.products.getById, {
        productId: inactiveProduct!._id,
      }),
    ).toBeNull();
    expect(
      await admin.asUser.query(api.products.getById, {
        productId: inactiveProduct!._id,
      }),
    ).toMatchObject({ name: "Inversor Borrador" });

    // Client cannot access upload URLs
    await expect(
      client.asUser.mutation(api.products.generateUploadUrl, {}),
    ).rejects.toThrow();

    // Admin can generate upload URL and rejects invalid product stock/price
    const uploadUrl = await admin.asUser.mutation(
      api.products.generateUploadUrl,
      {},
    );
    expect(typeof uploadUrl).toBe("string");
    await expect(
      admin.asUser.mutation(api.products.create, {
        ...productInput,
        stock: 1.5,
      }),
    ).rejects.toThrow();
    await expect(
      admin.asUser.mutation(api.products.create, {
        ...productInput,
        price: -10,
      }),
    ).rejects.toThrow();

    // Admin updates product, toggles active, updates montaje, and removes product
    await expect(
      client.asUser.mutation(api.products.update, {
        productId: activeProduct!._id,
        price: 1,
      }),
    ).rejects.toThrow();
    await expect(
      client.asUser.mutation(api.products.remove, {
        productId: activeProduct!._id,
      }),
    ).rejects.toThrow();

    await admin.asUser.mutation(api.products.toggleActive, {
      productId: inactiveProduct!._id,
      active: true,
    });
    expect(await t.query(api.products.listActive, {})).toHaveLength(2);

    await admin.asUser.mutation(api.products.remove, {
      productId: inactiveProduct!._id,
    });
    expect(await admin.asUser.query(api.products.listAll, {})).toHaveLength(1);

    await expect(
      admin.asUser.mutation(api.settings.updateMontaje, {
        mode: "porcentaje",
        value: 150,
      }),
    ).rejects.toThrow();

    await admin.asUser.mutation(api.settings.updateMontaje, {
      mode: "porcentaje",
      value: 10,
    });
    expect(await t.query(api.settings.getMontaje, {})).toEqual({
      key: "montaje",
      mode: "porcentaje",
      value: 10,
    });
  });

  it("validates profile, stock, idempotency, server pricing, and admin order inbox", async () => {
    const t = setupTestBackend();

    const admin = await signUpGoogleTestUser(t, {
      id: "google-admin-2",
      email: "admin@solarkit.bo",
      name: "Admin",
    });
    await t.mutation(internal.users.setUserRole, {
      userId: admin.userId,
      role: "admin",
    });

    const client = await signUpGoogleTestUser(t, {
      id: "google-client-2",
      email: "buyer@example.com",
      name: "Lucia Gomez",
    });

    const panel = await admin.asUser.mutation(api.products.create, {
      name: "Panel 550W",
      brand: "JA Solar",
      type: "panel",
      wattage: 550,
      price: 200,
      stock: 5,
      description: "Panel monocristalino",
      photos: [],
      active: true,
    });

    await admin.asUser.mutation(api.settings.updateMontaje, {
      mode: "fijo",
      value: 120,
    });

    // Order blocked until profile is completed
    await expect(
      client.asUser.mutation(api.orders.create, {
        items: [{ productId: panel!._id, qty: 2 }],
        montaje: true,
      }),
    ).rejects.toThrow();

    await client.asUser.mutation(api.users.completeProfile, {
      name: "Lucia Gomez",
      phone: "71234567",
      ci: "4455667",
    });

    // Reject duplicate product lines exceeding stock (3 + 3 = 6 > 5)
    await expect(
      client.asUser.mutation(api.orders.create, {
        items: [
          { productId: panel!._id, qty: 3 },
          { productId: panel!._id, qty: 3 },
        ],
        montaje: false,
      }),
    ).rejects.toThrow();

    // Valid order with clientOrderId for offline-queue idempotency
    const order = await client.asUser.mutation(api.orders.create, {
      items: [{ productId: panel!._id, qty: 2 }],
      montaje: true,
      clientOrderId: "queue-order-1",
    });

    expect(order).toMatchObject({
      subtotal: 400,
      montajeCost: 120,
      total: 520,
      status: "pendiente",
    });

    // Stock was decremented atomically from 5 to 3
    const updatedPanel = await t.query(api.products.getById, {
      productId: panel!._id,
    });
    expect(updatedPanel?.stock).toBe(3);

    // Retrying same clientOrderId returns existing order without double-decrementing stock
    const retriedOrder = await client.asUser.mutation(api.orders.create, {
      items: [{ productId: panel!._id, qty: 2 }],
      montaje: true,
      clientOrderId: "queue-order-1",
    });
    expect(retriedOrder?._id).toBe(order?._id);
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(3);

    // Client cannot access admin inbox or update order status
    await expect(client.asUser.query(api.orders.listAll, {})).rejects.toThrow();
    await expect(
      client.asUser.mutation(api.orders.updateStatus, {
        orderId: order!._id,
        status: "atendido",
      }),
    ).rejects.toThrow();

    // Client sees own orders
    const myOrders = await client.asUser.query(api.orders.listMine, {});
    expect(myOrders).toHaveLength(1);

    // Admin sees enriched order with customer contact data and updates status
    const inbox = await admin.asUser.query(api.orders.listAll, {
      status: "pendiente",
    });
    expect(inbox).toHaveLength(1);
    expect(inbox[0]?.customer).toEqual({
      name: "Lucia Gomez",
      email: "buyer@example.com",
      phone: "71234567",
      ci: "4455667",
    });

    const attended = await admin.asUser.mutation(api.orders.updateStatus, {
      orderId: order!._id,
      status: "atendido",
    });
    expect(attended?.status).toBe("atendido");
    expect(
      await admin.asUser.query(api.orders.listAll, { status: "pendiente" }),
    ).toHaveLength(0);

    // Percentage montaje calculation on subsequent order
    await admin.asUser.mutation(api.settings.updateMontaje, {
      mode: "porcentaje",
      value: 15,
    });
    const percentOrder = await client.asUser.mutation(api.orders.create, {
      items: [{ productId: panel!._id, qty: 1 }],
      montaje: true,
    });
    expect(percentOrder).toMatchObject({
      subtotal: 200,
      montajeCost: 30,
      total: 230,
    });
  });

  it("seeds catalog idempotently and dumps snapshot for Postgres export", async () => {
    const t = setupTestBackend();

    const firstSeed = await t.mutation(internal.seed.seedCatalog, {});
    expect(firstSeed.insertedSettings).toBe(1);
    expect(firstSeed.insertedProducts).toBeGreaterThan(0);

    const secondSeed = await t.mutation(internal.seed.seedCatalog, {});
    expect(secondSeed).toEqual({
      insertedSettings: 0,
      insertedProducts: 0,
    });

    const snapshot = await t.query(internal.exportData.dumpAll, {});
    expect(snapshot.products.length).toBe(firstSeed.insertedProducts);
    expect(snapshot.settings).toHaveLength(1);
  });

  it("promotes initial admin when no admin exists, and rejects further promotions", async () => {
    const t = setupTestBackend();

    const user1 = await signUpGoogleTestUser(t, {
      id: "u1",
      email: "first@example.com",
      name: "First User",
    });

    const user2 = await signUpGoogleTestUser(t, {
      id: "u2",
      email: "second@example.com",
      name: "Second User",
    });

    // Promotes the first admin successfully
    await t.mutation(api.users.promoteInitialAdmin, {
      email: "first@example.com",
    });

    const user1Updated = await user1.asUser.query(api.users.getCurrentUser, {});
    expect(user1Updated?.role).toBe("admin");

    // Second attempt fails because an admin already exists
    await expect(
      t.mutation(api.users.promoteInitialAdmin, {
        email: "second@example.com",
      })
    ).rejects.toThrow(/Ya existe un administrador/);

    const user2Updated = await user2.asUser.query(api.users.getCurrentUser, {});
    expect(user2Updated?.role).toBe("client");
  });
});
