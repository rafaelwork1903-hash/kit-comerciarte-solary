import { internalMutation } from "./_generated/server";
import type { ProductType } from "./lib/pricing";

type SeedProduct = {
  name: string;
  brand: string;
  type: ProductType;
  wattage: number;
  price: number;
  stock: number;
  description: string;
  photos: string[];
  active: boolean;
};

const INITIAL_PRODUCTS: SeedProduct[] = [
  {
    name: "Panel Monocristalino 550W",
    brand: "JA Solar",
    type: "panel",
    wattage: 550,
    price: 165,
    stock: 24,
    description:
      "Módulo fotovoltaico monocristalino PERC de alta eficiencia para sistemas residenciales y comerciales.",
    photos: [],
    active: true,
  },
  {
    name: "Panel Bifacial 450W",
    brand: "Longi Solar",
    type: "panel",
    wattage: 450,
    price: 140,
    stock: 18,
    description:
      "Panel bifacial de media celda con mayor captación en cubiertas claras.",
    photos: [],
    active: true,
  },
  {
    name: "Inversor Híbrido 5kW 48V",
    brand: "Growatt",
    type: "inversor",
    wattage: 5000,
    price: 780,
    stock: 6,
    description:
      "Inversor híbrido onda pura con cargador MPPT integrado y soporte de baterías LiFePO4.",
    photos: [],
    active: true,
  },
  {
    name: "Batería LiFePO4 48V 100Ah",
    brand: "Pylontech",
    type: "bateria",
    wattage: 4800,
    price: 1150,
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

    let insertedProducts = 0;
    const existingProduct = await ctx.db.query("products").first();
    if (existingProduct === null) {
      for (const product of INITIAL_PRODUCTS) {
        await ctx.db.insert("products", product);
        insertedProducts += 1;
      }
    }

    return {
      insertedSettings,
      insertedProducts,
    };
  },
});
