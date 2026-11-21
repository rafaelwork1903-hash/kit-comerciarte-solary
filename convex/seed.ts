import { internalMutation } from "./_generated/server";
import {
  DEFAULT_KIT_PRICING,
  type InverterVoltage,
  type ProductType,
} from "./lib/pricing";

type SeedProduct = {
  name: string;
  brand: string;
  type: ProductType;
  wattage: number;
  price: number;
  wholesalePrice: number;
  stock: number;
  description: string;
  photos: string[];
  active: boolean;
  inputVoltage?: InverterVoltage;
  outputVoltage?: InverterVoltage;
};

const INITIAL_PRODUCTS: SeedProduct[] = [
  {
    name: "Panel Monocristalino 550W",
    brand: "JA Solar",
    type: "panel",
    wattage: 550,
    price: 165,
    wholesalePrice: 145,
    stock: 24,
    description:
      "Módulo fotovoltaico monocristalino PERC de alta eficiencia para sistemas residenciales y comerciales.",
    photos: ["/catalog/panel-550w.jpg"],
    active: true,
  },
  {
    name: "Panel Bifacial 450W",
    brand: "Longi Solar",
    type: "panel",
    wattage: 450,
    price: 140,
    wholesalePrice: 122,
    stock: 18,
    description:
      "Panel bifacial de media celda con mayor captación en cubiertas claras.",
    photos: ["/catalog/panel-450w.jpg"],
    active: true,
  },
  {
    name: "Inversor Híbrido 5kW 48V",
    brand: "Growatt",
    type: "inversor",
    wattage: 5000,
    price: 780,
    wholesalePrice: 690,
    stock: 6,
    description:
      "Inversor híbrido onda pura con cargador MPPT integrado y soporte de baterías LiFePO4.",
    photos: ["/catalog/inversor-5kw.jpg"],
    active: true,
    inputVoltage: "220",
    outputVoltage: "220",
  },
  {
    name: "Batería LiFePO4 48V 100Ah",
    brand: "Pylontech",
    type: "bateria",
    wattage: 4800,
    price: 1150,
    wholesalePrice: 1020,
    stock: 8,
    description:
      "Módulo de almacenamiento de litio ferrofosfato con más de 6000 ciclos de vida útil.",
    photos: [],
    active: true,
  },
  {
    name: "Controlador MPPT 60A",
    brand: "Victron Energy",
    type: "controlador",
    wattage: 1500,
    price: 290,
    wholesalePrice: 255,
    stock: 10,
    description:
      "Regulador solar MPPT de seguimiento ultrarrápido para sistemas de 12V/24V/48V.",
    photos: [],
    active: true,
  },
  {
    name: "Kit Cableado y Conectores MC4 10m",
    brand: "Solary Pro",
    type: "accesorio",
    wattage: 0,
    price: 45,
    wholesalePrice: 38,
    stock: 35,
    description:
      "Par de cables solares fotovoltaicos de 6mm² con conectores MC4 certificados IP68.",
    photos: [],
    active: true,
  },
];

/**
 * Idempotent seed for default montaje setting and initial catalog products.
 */
export const seedCatalog = internalMutation({
  args: {},
  handler: async (ctx) => {
    let insertedSettings = 0;
    const existingMontaje = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "montaje"))
      .unique();

    if (existingMontaje === null) {
      await ctx.db.insert("settings", {
        key: "montaje",
        mode: "fijo",
        value: 150,
      });
      insertedSettings = 1;
    }

    const existingKitPricing = await ctx.db
      .query("kitPricing")
      .withIndex("by_key", (q) => q.eq("key", "kitPricing"))
      .unique();

    if (existingKitPricing === null) {
      await ctx.db.insert("kitPricing", {
        key: "kitPricing",
        ...DEFAULT_KIT_PRICING,
      });
    }

    let insertedProducts = 0;
    const existingProducts = await ctx.db.query("products").collect();
    if (existingProducts.length === 0) {
      for (const product of INITIAL_PRODUCTS) {
        await ctx.db.insert("products", product);
        insertedProducts += 1;
      }
    } else {
      const seededPhotosByName = new Map(
        INITIAL_PRODUCTS.map((item) => [item.name, item.photos]),
      );
      for (const product of existingProducts) {
        if (product.photos.length === 0) {
          const targetPhotos = seededPhotosByName.get(product.name);
          if (targetPhotos && targetPhotos.length > 0) {
            await ctx.db.patch("products", product._id, {
              photos: targetPhotos,
            });
          }
        }
      }
    }

    return {
      insertedSettings,
      insertedProducts,
    };
  },
});
