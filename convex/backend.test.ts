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
        address: "Calle 10 #45",
        houseVoltage: "220",
      }),
    ).rejects.toThrow();

    const updatedUser = await asUser.mutation(api.users.completeProfile, {
      name: "Carlos Alberto Perez",
      phone: "+591 70012345",
      ci: "8945123 LP",
      address: "Av. Principal 123, Zona Sur",
      houseVoltage: "220",
    });
    expect(updatedUser).toMatchObject({
      name: "Carlos Alberto Perez",
      phone: "+591 70012345",
      ci: "8945123 LP",
      address: "Av. Principal 123, Zona Sur",
      houseVoltage: "220",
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

  it("enforces admin role on product mutations while keeping active catalog public", async () => {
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

    // Unauthenticated callers cannot mutate inventory
    await expect(
      t.mutation(api.products.create, productInput),
    ).rejects.toThrow();
    await expect(t.query(api.products.listAll, {})).rejects.toThrow();

    // Authenticated client users cannot mutate inventory
    await expect(
      client.asUser.mutation(api.products.create, productInput),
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

    // Admin updates product, toggles active, and removes product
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

    // Admin can create a custom category without wattage (e.g. Estructuras)
    await expect(
      client.asUser.mutation(api.products.createCategory, {
        label: "Estructuras",
        hasWattage: false,
      }),
    ).rejects.toThrow();

    const customCat = await admin.asUser.mutation(api.products.createCategory, {
      label: "Estructuras",
      hasWattage: false,
    });
    expect(customCat).toEqual({
      key: "Estructuras",
      label: "Estructuras",
      singular: "Estructuras",
      hasWattage: false,
      system: false,
    });

    const structureProduct = await admin.asUser.mutation(api.products.create, {
      name: "Estructura Aluminio 4 Paneles",
      brand: "SolarMount",
      type: "Estructuras",
      wattage: 999, // forced to 0 because category hasWattage=false
      price: 110,
      stock: 10,
      description: "Rieles de aluminio anodizado",
      photos: [],
      active: true,
    });
    expect(structureProduct?.wattage).toBe(0);

    // Category in use cannot be deleted; unused category can be deleted
    await expect(
      admin.asUser.mutation(api.products.removeCategory, {
        label: "Estructuras",
      }),
    ).rejects.toThrow(/hay equipos asignados/);

    await admin.asUser.mutation(api.products.remove, {
      productId: structureProduct!._id,
    });
    await admin.asUser.mutation(api.products.removeCategory, {
      label: "Estructuras",
    });
    const remainingCategories = await t.query(api.products.listCategories, {});
    expect(remainingCategories.some((c) => c.key === "Estructuras")).toBe(false);
  });

  it("validates profile, voltage compatibility, stock, idempotency, kit pricing, and admin order inbox", async () => {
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
      wholesalePrice: 180,
      stock: 10,
      description: "Panel monocristalino",
      photos: [],
      active: true,
    });

    // Rejects invalid wholesalePrice on create and update (higher than retail, negative, or lowering retail below wholesale)
    await expect(
      admin.asUser.mutation(api.products.create, {
        name: "Panel Inválido",
        brand: "JA Solar",
        type: "panel",
        wattage: 550,
        price: 200,
        wholesalePrice: 220,
        stock: 5,
        description: "Mayorista mayor que minorista",
        photos: [],
        active: true,
      }),
    ).rejects.toThrow(/mayorista no puede ser mayor/i);

    await expect(
      admin.asUser.mutation(api.products.create, {
        name: "Panel Negativo",
        brand: "JA Solar",
        type: "panel",
        wattage: 550,
        price: 200,
        wholesalePrice: -5,
        stock: 5,
        description: "Mayorista negativo",
        photos: [],
        active: true,
      }),
    ).rejects.toThrow(/mayor o igual a 0/i);

    await expect(
      admin.asUser.mutation(api.products.update, {
        productId: panel!._id,
        wholesalePrice: 250,
      }),
    ).rejects.toThrow(/mayorista no puede ser mayor/i);

    await expect(
      admin.asUser.mutation(api.products.update, {
        productId: panel!._id,
        price: 150,
      }),
    ).rejects.toThrow(/mayorista no puede ser mayor/i);

    const inverter220 = await admin.asUser.mutation(api.products.create, {
      name: "Inversor Growatt 5kW 220V",
      brand: "Growatt",
      type: "inversor",
      wattage: 5000,
      price: 800,
      wholesalePrice: 720,
      stock: 5,
      description: "Inversor 220V",
      photos: [],
      active: true,
      inputVoltage: "220",
      outputVoltage: "220",
    });

    const battery = await admin.asUser.mutation(api.products.create, {
      name: "Batería LiFePO4 48V",
      brand: "Pylontech",
      type: "bateria",
      wattage: 4800,
      price: 1000,
      wholesalePrice: 900,
      stock: 5,
      description: "Batería litio",
      photos: [],
      active: true,
    });

    // Order blocked until profile is completed with address and houseVoltage
    await expect(
      client.asUser.mutation(api.orders.create, {
        items: [{ productId: panel!._id, qty: 2 }],
        montaje: true,
      }),
    ).rejects.toThrow();

    // Complete profile with 110V house first to verify 220V inverter is blocked
    await client.asUser.mutation(api.users.completeProfile, {
      name: "Lucia Gomez",
      phone: "71234567",
      ci: "4455667",
      address: "Calle Los Pinos 450",
      houseVoltage: "110",
    });

    await expect(
      client.asUser.mutation(api.orders.create, {
        items: [
          { productId: panel!._id, qty: 2 },
          { productId: inverter220!._id, qty: 1 },
          { productId: battery!._id, qty: 1 },
        ],
        montaje: true,
      }),
    ).rejects.toThrow(/220 V/);

    // Update profile to 220V home
    await client.asUser.mutation(api.users.completeProfile, {
      name: "Lucia Gomez",
      phone: "71234567",
      ci: "4455667",
      address: "Calle Los Pinos 450",
      houseVoltage: "220",
    });

    // Reject duplicate product lines exceeding stock (6 + 6 = 12 > 10)
    await expect(
      client.asUser.mutation(api.orders.create, {
        items: [
          { productId: panel!._id, qty: 6 },
          { productId: panel!._id, qty: 6 },
        ],
        montaje: false,
      }),
    ).rejects.toThrow();

    // Non-kit order (panels only) ignores montaje even if montaje=true is passed
    const simpleOrder = await client.asUser.mutation(api.orders.create, {
      items: [{ productId: panel!._id, qty: 2 }],
      montaje: true,
      garantia: true,
      clientOrderId: "queue-order-1",
    });

    expect(simpleOrder).toMatchObject({
      subtotal: 400,
      discount: 0,
      discountPercentage: 0,
      montaje: false,
      montajeCost: 0,
      garantia: false,
      garantiaCost: 0,
      isKit: false,
      total: 400,
      status: "pendiente",
    });

    // Stock was decremented atomically from 10 to 8
    const updatedPanel = await t.query(api.products.getById, {
      productId: panel!._id,
    });
    expect(updatedPanel?.stock).toBe(8);

    // Retrying same clientOrderId returns existing order without double-decrementing stock
    const retriedOrder = await client.asUser.mutation(api.orders.create, {
      items: [{ productId: panel!._id, qty: 2 }],
      montaje: true,
      clientOrderId: "queue-order-1",
    });
    expect(retriedOrder?._id).toBe(simpleOrder?._id);
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(8);

    // Admin creates accessory product and kit accessory rules by inverter wattage & panel count
    const breaker63 = await admin.asUser.mutation(api.products.create, {
      name: "Breaker DC 63A + Estructura 4 paneles",
      brand: "Solary Pro",
      type: "accesorio",
      wattage: 0,
      price: 100,
      wholesalePrice: 90,
      stock: 6,
      description: "Protección y soporte para inversor 5kW y 4 paneles",
      photos: [],
      active: true,
    });

    // Non-admin cannot create, listAll, update, toggle, or remove kit accessory rules
    await expect(
      client.asUser.mutation(api.products.createKitAccessoryRule, {
        name: "Regla no autorizada",
        items: [{ productId: breaker63!._id, qty: 1 }],
      }),
    ).rejects.toThrow();
    await expect(
      client.asUser.query(api.products.listAllKitAccessoryRules, {}),
    ).rejects.toThrow();

    // Admin validation rejects inverted wattage/panel bounds or empty items
    await expect(
      admin.asUser.mutation(api.products.createKitAccessoryRule, {
        name: "Rango inválido wataje",
        minInverterWattage: 8000,
        maxInverterWattage: 4000,
        items: [{ productId: breaker63!._id, qty: 1 }],
      }),
    ).rejects.toThrow(/wataje máximo/i);
    await expect(
      admin.asUser.mutation(api.products.createKitAccessoryRule, {
        name: "Rango inválido paneles",
        minPanels: 6,
        maxPanels: 2,
        items: [{ productId: breaker63!._id, qty: 1 }],
      }),
    ).rejects.toThrow(/cantidad máxima de paneles/i);
    await expect(
      admin.asUser.mutation(api.products.createKitAccessoryRule, {
        name: "Sin accesorios",
        items: [],
      }),
    ).rejects.toThrow(/al menos un accesorio/i);
    await expect(
      admin.asUser.mutation(api.products.createKitAccessoryRule, {
        name: "Con panel como accesorio",
        items: [{ productId: panel!._id, qty: 1 }],
      }),
    ).rejects.toThrow(/base del kit/i);

    const rule5kw = await admin.asUser.mutation(
      api.products.createKitAccessoryRule,
      {
        name: "Accesorios Inversor 4-6 kW (2-6 paneles)",
        description: "Breaker y base para kit residencial",
        minInverterWattage: 4000,
        maxInverterWattage: 6000,
        minPanels: 2,
        maxPanels: 6,
        items: [{ productId: breaker63!._id, qty: 1 }],
        active: true,
      },
    );
    expect(rule5kw?.active).toBe(true);

    // Product referenced in an accessory rule cannot be deleted until detached
    await expect(
      admin.asUser.mutation(api.products.remove, {
        productId: breaker63!._id,
      }),
    ).rejects.toThrow(/regla de accesorios/i);

    const tempInactiveRule = await admin.asUser.mutation(
      api.products.createKitAccessoryRule,
      {
        name: "Regla temporal 12 kW",
        minInverterWattage: 10000,
        items: [{ productId: breaker63!._id, qty: 1 }],
        active: true,
      },
    );
    await admin.asUser.mutation(api.products.updateKitAccessoryRule, {
      ruleId: tempInactiveRule!._id,
      name: "Regla 12 kW actualizada",
      maxInverterWattage: 15000,
    });
    await admin.asUser.mutation(api.products.toggleKitAccessoryRuleActive, {
      ruleId: tempInactiveRule!._id,
      active: false,
    });
    expect(
      await t.query(api.products.listActiveKitAccessoryRules, {}),
    ).toHaveLength(1);
    expect(
      await admin.asUser.query(api.products.listAllKitAccessoryRules, {}),
    ).toHaveLength(2);
    await admin.asUser.mutation(api.products.removeKitAccessoryRule, {
      ruleId: tempInactiveRule!._id,
    });

    // Kit WITHOUT required accessories gets wholesale kit discount, but montaje & garantia are blocked
    const kitWithoutAccessories = await client.asUser.mutation(
      api.orders.create,
      {
        items: [
          { productId: panel!._id, qty: 2 },
          { productId: inverter220!._id, qty: 1 },
          { productId: battery!._id, qty: 1 },
        ],
        montaje: true,
        garantia: true,
      },
    );
    expect(kitWithoutAccessories).toMatchObject({
      isKit: true,
      subtotal: 2200,
      discount: 220,
      discountPercentage: 10,
      montaje: false,
      montajeCost: 0,
      garantia: false,
      garantiaCost: 0,
      total: 1980,
    });
    await admin.asUser.mutation(api.orders.remove, {
      orderId: kitWithoutAccessories!._id,
    });

    // Full kit order WITH required accessories (4 panels $800 + 1 inverter $800 + 1 battery $1000 + 1 accessory $100 = $2700 retail)
    // Wholesale: 4*$180 ($720) + $720 + $900 + $90 = $2430 -> $270 discount (10%)
    // 7% montaje on $2430 = $170.10 -> $2600.10
    // 5% warranty on $2600.10 = $130.01 -> total $2730.11
    const kitOrder = await client.asUser.mutation(api.orders.create, {
      items: [
        { productId: panel!._id, qty: 4 },
        { productId: inverter220!._id, qty: 1 },
        { productId: battery!._id, qty: 1 },
        { productId: breaker63!._id, qty: 1 },
      ],
      montaje: true,
      garantia: true,
    });
    expect(kitOrder).toMatchObject({
      isKit: true,
      subtotal: 2700,
      discount: 270,
      discountPercentage: 10,
      montaje: true,
      montajeCost: 170.1,
      garantia: true,
      garantiaCost: 130.01,
      total: 2730.11,
    });

    // Legacy product without wholesalePrice in DB falls back to retail price cleanly in a kit,
    // and garantia=true is ignored when montaje=false
    const legacyBatteryId = await t.run(async (ctx) =>
      ctx.db.insert("products", {
        name: "Batería Legada 48V",
        brand: "Legacy",
        type: "bateria",
        wattage: 4800,
        price: 1000,
        stock: 2,
        description: "Sin wholesalePrice",
        photos: [],
        active: true,
      }),
    );
    const legacyKitOrder = await client.asUser.mutation(api.orders.create, {
      items: [
        { productId: panel!._id, qty: 2 },
        { productId: inverter220!._id, qty: 1 },
        { productId: legacyBatteryId, qty: 1 },
      ],
      montaje: false,
      garantia: true,
    });
    // Retail: 2*200 + 800 + 1000 = 2200; Wholesale: 2*180 + 720 + 1000 = 2080 -> savings $120 (5.45%)
    expect(legacyKitOrder).toMatchObject({
      isKit: true,
      subtotal: 2200,
      discount: 120,
      discountPercentage: 5.45,
      montaje: false,
      montajeCost: 0,
      garantia: false,
      garantiaCost: 0,
      total: 2080,
    });
    await admin.asUser.mutation(api.orders.remove, {
      orderId: legacyKitOrder!._id,
    });

    // Kit with required accessories + 7% montaje only (no warranty)
    const montajeOnlyKitOrder = await client.asUser.mutation(
      api.orders.create,
      {
        items: [
          { productId: panel!._id, qty: 2 },
          { productId: inverter220!._id, qty: 1 },
          { productId: legacyBatteryId, qty: 1 },
          { productId: breaker63!._id, qty: 1 },
        ],
        montaje: true,
        garantia: false,
      },
    );
    // Retail: 2200 + 100 = 2300; Net wholesale: 2080 + 90 = 2170 -> savings $130
    // 7% montaje on $2170 = $151.90 -> total $2321.90
    expect(montajeOnlyKitOrder).toMatchObject({
      isKit: true,
      subtotal: 2300,
      discount: 130,
      montaje: true,
      montajeCost: 151.9,
      garantia: false,
      garantiaCost: 0,
      total: 2321.9,
    });
    await admin.asUser.mutation(api.orders.remove, {
      orderId: montajeOnlyKitOrder!._id,
    });
    await admin.asUser.mutation(api.products.remove, {
      productId: legacyBatteryId,
    });

    // Client cannot access admin inbox or update order status
    await expect(client.asUser.query(api.orders.listAll, {})).rejects.toThrow();
    await expect(
      client.asUser.mutation(api.orders.updateStatus, {
        orderId: simpleOrder!._id,
        status: "atendido",
      }),
    ).rejects.toThrow();

    // Client sees own orders
    const myOrders = await client.asUser.query(api.orders.listMine, {});
    expect(myOrders).toHaveLength(2);

    // Order detail / invoice query (`orders.getById`) enforces strict owner-or-admin access
    const otherClient = await signUpGoogleTestUser(t, {
      id: "google-other-1",
      email: "other@example.com",
      name: "Otro Cliente",
    });
    expect(
      await t.query(api.orders.getById, { orderId: kitOrder!._id }),
    ).toBeNull();
    expect(
      await client.asUser.query(api.orders.getById, {
        orderId: "not-a-valid-order-id",
      }),
    ).toBeNull();
    expect(
      await otherClient.asUser.query(api.orders.getById, {
        orderId: kitOrder!._id,
      }),
    ).toBeNull();

    const ownerOrderDetail = await client.asUser.query(api.orders.getById, {
      orderId: kitOrder!._id,
    });
    expect(ownerOrderDetail?._id).toBe(kitOrder!._id);
    expect(ownerOrderDetail?.customer).toEqual({
      name: "Lucia Gomez",
      email: "buyer@example.com",
      phone: "71234567",
      ci: "4455667",
      address: "Calle Los Pinos 450",
      houseVoltage: "220",
    });

    const adminOrderDetail = await admin.asUser.query(api.orders.getById, {
      orderId: kitOrder!._id,
    });
    expect(adminOrderDetail?._id).toBe(kitOrder!._id);
    expect(adminOrderDetail?.customer?.name).toBe("Lucia Gomez");

    // Admin sees enriched orders with customer contact data, address, and houseVoltage
    const inbox = await admin.asUser.query(api.orders.listAll, {
      status: "pendiente",
    });
    expect(inbox).toHaveLength(2);
    expect(inbox[0]?.customer).toEqual({
      name: "Lucia Gomez",
      email: "buyer@example.com",
      phone: "71234567",
      ci: "4455667",
      address: "Calle Los Pinos 450",
      houseVoltage: "220",
    });

    const attended = await admin.asUser.mutation(api.orders.updateStatus, {
      orderId: simpleOrder!._id,
      status: "atendido",
    });
    expect(attended?.status).toBe("atendido");
    expect(
      await admin.asUser.query(api.orders.listAll, { status: "pendiente" }),
    ).toHaveLength(1);

    // Unauthenticated and non-admin callers cannot cancel or remove orders
    await expect(
      t.mutation(api.orders.cancel, { orderId: kitOrder!._id }),
    ).rejects.toThrow();
    await expect(
      t.mutation(api.orders.remove, { orderId: kitOrder!._id }),
    ).rejects.toThrow();
    await expect(
      client.asUser.mutation(api.orders.cancel, { orderId: kitOrder!._id }),
    ).rejects.toThrow();
    await expect(
      client.asUser.mutation(api.orders.remove, { orderId: kitOrder!._id }),
    ).rejects.toThrow();

    // Admin cancels pending kitOrder -> restores all items back to stock
    const cancelledKit = await admin.asUser.mutation(api.orders.cancel, {
      orderId: kitOrder!._id,
    });
    expect(cancelledKit?.status).toBe("cancelado");
    expect(typeof cancelledKit?.cancelledAt).toBe("number");
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(8);
    expect(
      (await t.query(api.products.getById, { productId: inverter220!._id }))
        ?.stock,
    ).toBe(5);
    expect(
      (await t.query(api.products.getById, { productId: battery!._id }))?.stock,
    ).toBe(5);

    expect(
      await admin.asUser.query(api.orders.listAll, { status: "pendiente" }),
    ).toHaveLength(0);
    const cancelledInbox = await admin.asUser.query(api.orders.listAll, {
      status: "cancelado",
    });
    expect(cancelledInbox).toHaveLength(1);
    expect(cancelledInbox[0]?._id).toBe(kitOrder!._id);

    // Cancelled orders cannot transition back to active statuses
    await expect(
      admin.asUser.mutation(api.orders.updateStatus, {
        orderId: kitOrder!._id,
        status: "pendiente",
      }),
    ).rejects.toThrow();

    // Cancelling an already-cancelled order is idempotent (no double stock restoration)
    const cancelledTwice = await admin.asUser.mutation(api.orders.cancel, {
      orderId: kitOrder!._id,
    });
    expect(cancelledTwice?.status).toBe("cancelado");
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(8);

    // Removing an already-cancelled order deletes it without double-restoring stock
    await admin.asUser.mutation(api.orders.remove, { orderId: kitOrder!._id });
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(8);
    expect(await admin.asUser.query(api.orders.listAll, {})).toHaveLength(1);

    // Removing an active order restores stock for existing items and skips deleted products
    const tempAccessory = await admin.asUser.mutation(api.products.create, {
      name: "Cable Solar 4mm",
      brand: "Generic",
      type: "accesorio",
      wattage: 0,
      price: 25,
      stock: 3,
      description: "Cable fotovoltaico",
      photos: [],
      active: true,
    });
    const mixedOrder = await client.asUser.mutation(api.orders.create, {
      items: [
        { productId: panel!._id, qty: 3 },
        { productId: tempAccessory!._id, qty: 2 },
      ],
      montaje: false,
    });
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(5);

    await admin.asUser.mutation(api.products.remove, {
      productId: tempAccessory!._id,
    });
    await admin.asUser.mutation(api.orders.remove, {
      orderId: mixedOrder!._id,
    });
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(8);
    expect(await admin.asUser.query(api.orders.listAll, {})).toHaveLength(1);

    // Removing an attended order also restores its stock
    await admin.asUser.mutation(api.orders.remove, {
      orderId: simpleOrder!._id,
    });
    expect(
      (await t.query(api.products.getById, { productId: panel!._id }))?.stock,
    ).toBe(10);
    expect(await admin.asUser.query(api.orders.listAll, {})).toHaveLength(0);
  });

  it("seeds catalog idempotently and dumps snapshot for Postgres export", async () => {
    const t = setupTestBackend();

    const firstSeed = await t.mutation(internal.seed.seedCatalog, {});
    expect(firstSeed.insertedProducts).toBeGreaterThan(0);

    const secondSeed = await t.mutation(internal.seed.seedCatalog, {});
    expect(secondSeed).toEqual({
      insertedProducts: 0,
    });

    const snapshot = await t.query(internal.exportData.dumpAll, {});
    expect(snapshot.products.length).toBe(firstSeed.insertedProducts);
    expect(snapshot.settings).toHaveLength(0);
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
