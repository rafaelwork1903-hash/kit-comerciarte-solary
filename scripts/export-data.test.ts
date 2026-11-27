import { describe, expect, it } from "vitest";
import { normalizeExportForPostgres } from "./export-data";

describe("export-data Postgres normalizer", () => {
  it("normalizes users, products, orders, order_items, and settings", () => {
    const bundle = normalizeExportForPostgres({
      exportedAt: 1_763_400_000_000,
      users: [
        {
          _id: "user_1",
          _creationTime: 1_763_390_000_000,
          name: "Ana Solis",
          email: "ana@example.com",
          phone: "+59170000001",
          ci: "1234567",
          role: "client",
          profileCompleted: true,
        },
      ],
      products: [
        {
          _id: "prod_1",
          _creationTime: 1_763_391_000_000,
          name: "Panel 550W",
          brand: "JA Solar",
          type: "panel",
          wattage: 550,
          price: 165,
          wholesalePrice: 145,
          stock: 10,
          description: "Monocristalino",
          photos: ["https://example.com/panel.jpg"],
          active: true,
        },
      ],
      orders: [
        {
          _id: "order_1",
          _creationTime: 1_763_395_000_000,
          userId: "user_1",
          items: [
            {
              productId: "prod_1",
              name: "Panel 550W",
              qty: 2,
              unitPrice: 165,
            },
          ],
          montaje: true,
          montajeCost: 150,
          subtotal: 330,
          total: 480,
          status: "pendiente",
          createdAt: 1_763_395_000_000,
          clientOrderId: "offline-uuid-1",
        },
      ],
      settings: [
        {
          _id: "setting_1",
          _creationTime: 1_763_380_000_000,
          key: "montaje",
          mode: "fijo",
          value: 150,
        },
      ],
    });

    expect(bundle.users).toHaveLength(1);
    expect(bundle.users[0]).toMatchObject({
      id: "user_1",
      profile_completed: true,
      role: "client",
    });
    expect(bundle.products[0]).toMatchObject({
      id: "prod_1",
      type: "panel",
      wattage: 550,
      price: 165,
      wholesale_price: 145,
    });
    expect(bundle.orders[0]).toMatchObject({
      id: "order_1",
      user_id: "user_1",
      discount: 0,
      discount_percentage: 0,
      montaje_cost: 150,
      subtotal: 330,
      total: 480,
      status: "pendiente",
      cancelled_at: null,
      client_order_id: "offline-uuid-1",
    });
    expect(bundle.order_items).toEqual([
      {
        order_id: "order_1",
        product_id: "prod_1",
        product_name: "Panel 550W",
        product_type: null,
        wattage: null,
        qty: 2,
        unit_price: 165,
      },
    ]);
    expect(bundle.settings).toEqual([
      { key: "montaje", mode: "fijo", value: 150 },
    ]);
  });

  it("normalizes legacy products without wholesalePrice and computes kit discount_percentage", () => {
    const bundle = normalizeExportForPostgres({
      exportedAt: 1_763_401_000_000,
      users: [],
      products: [
        {
          _id: "prod_legacy",
          _creationTime: 1_763_391_000_000,
          name: "Panel Antiguo",
          brand: "Longi",
          type: "panel",
          wattage: 450,
          price: 140,
          stock: 4,
          description: "Sin mayorista",
          photos: [],
          active: true,
        },
      ],
      orders: [
        {
          _id: "order_kit_legacy",
          _creationTime: 1_763_395_000_000,
          userId: "user_1",
          items: [
            {
              productId: "prod_legacy",
              name: "Panel Antiguo",
              qty: 4,
              unitPrice: 140,
            },
          ],
          isKit: true,
          discount: 56,
          montaje: false,
          montajeCost: 0,
          subtotal: 560,
          total: 504,
          status: "pendiente",
          createdAt: 1_763_395_000_000,
        },
        {
          _id: "order_kit_stored_pct",
          _creationTime: 1_763_396_000_000,
          userId: "user_1",
          items: [
            {
              productId: "prod_legacy",
              name: "Panel Antiguo",
              qty: 2,
              unitPrice: 140,
            },
          ],
          isKit: true,
          discount: 35,
          discountPercentage: 12.5,
          montaje: false,
          montajeCost: 0,
          subtotal: 280,
          total: 245,
          status: "atendido",
          createdAt: 1_763_396_000_000,
        },
      ],
      settings: [],
    });

    expect(bundle.products[0]).toMatchObject({
      id: "prod_legacy",
      price: 140,
      wholesale_price: 140,
    });
    expect(bundle.orders[0]).toMatchObject({
      id: "order_kit_legacy",
      discount: 56,
      discount_percentage: 10,
    });
    expect(bundle.orders[1]).toMatchObject({
      id: "order_kit_stored_pct",
      discount: 35,
      discount_percentage: 12.5,
    });
  });

  it("exports cancelled orders with normalized cancelled_at timestamp", () => {
    const cancelledAt = 1_763_400_500_000;
    const bundle = normalizeExportForPostgres({
      exportedAt: 1_763_401_000_000,
      users: [],
      products: [],
      orders: [
        {
          _id: "order_cancelled",
          _creationTime: 1_763_395_000_000,
          userId: "user_1",
          items: [
            {
              productId: "prod_1",
              name: "Panel 550W",
              qty: 1,
              unitPrice: 165,
            },
          ],
          montaje: false,
          montajeCost: 0,
          subtotal: 165,
          total: 165,
          status: "cancelado",
          createdAt: 1_763_395_000_000,
          cancelledAt,
        },
      ],
      settings: [],
    });

    expect(bundle.orders[0]).toMatchObject({
      id: "order_cancelled",
      status: "cancelado",
      cancelled_at: new Date(cancelledAt).toISOString(),
    });
    expect(bundle.kit_accessory_rules).toEqual([]);
    expect(bundle.kit_accessory_rule_items).toEqual([]);
  });

  it("normalizes kitAccessoryRules into relational kit_accessory_rules and kit_accessory_rule_items tables", () => {
    const ruleCreatedAt = 1_763_402_000_000;
    const bundle = normalizeExportForPostgres({
      exportedAt: 1_763_403_000_000,
      users: [],
      products: [],
      orders: [],
      settings: [],
      kitAccessoryRules: [
        {
          _id: "rule_5kw",
          _creationTime: ruleCreatedAt,
          name: "Accesorios Inversor 4-6 kW",
          description: "Breakers y estructura residencial",
          minInverterWattage: 4000,
          maxInverterWattage: 6000,
          minPanels: 4,
          items: [
            { productId: "acc_breaker", qty: 1 },
            { productId: "acc_base", qty: 2 },
          ],
          active: true,
        },
      ],
    });

    expect(bundle.kit_accessory_rules).toEqual([
      {
        id: "rule_5kw",
        name: "Accesorios Inversor 4-6 kW",
        description: "Breakers y estructura residencial",
        min_inverter_wattage: 4000,
        max_inverter_wattage: 6000,
        min_panels: 4,
        max_panels: null,
        active: true,
        created_at: new Date(ruleCreatedAt).toISOString(),
      },
    ]);
    expect(bundle.kit_accessory_rule_items).toEqual([
      { rule_id: "rule_5kw", product_id: "acc_breaker", qty: 1 },
      { rule_id: "rule_5kw", product_id: "acc_base", qty: 2 },
    ]);
  });
});
