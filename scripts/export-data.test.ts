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
    });
    expect(bundle.orders[0]).toMatchObject({
      id: "order_1",
      user_id: "user_1",
      montaje_cost: 150,
      subtotal: 330,
      total: 480,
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
});
