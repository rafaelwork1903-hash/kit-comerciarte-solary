import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  resolveDiscountPercentage,
  resolveWholesaleUnitPrice,
} from "../convex/lib/pricing.ts";

export type RawUserDoc = {
  _id: string;
  _creationTime: number;
  name: string;
  email: string;
  phone?: string;
  ci?: string;
  address?: string;
  houseVoltage?: "110" | "220";
  image?: string;
  role: "client" | "admin";
  profileCompleted: boolean;
};

export type RawProductDoc = {
  _id: string;
  _creationTime: number;
  name: string;
  brand: string;
  type: string;
  wattage: number;
  price: number;
  wholesalePrice?: number;
  stock: number;
  description: string;
  photos: string[];
  active: boolean;
  inputVoltage?: "110" | "220" | "dual";
  outputVoltage?: "110" | "220" | "dual";
};

export type RawOrderDoc = {
  _id: string;
  _creationTime: number;
  userId: string;
  items: Array<{
    productId: string;
    name: string;
    qty: number;
    unitPrice: number;
    type?: string;
    wattage?: number;
  }>;
  montaje: boolean;
  montajeCost: number;
  isKit?: boolean;
  discount?: number;
  discountPercentage?: number;
  garantia?: boolean;
  garantiaCost?: number;
  deliveryAddress?: string;
  houseVoltage?: "110" | "220";
  subtotal: number;
  total: number;
  status: "pendiente" | "atendido" | "cancelado";
  createdAt: number;
  cancelledAt?: number;
  clientOrderId?: string;
};

export type RawSettingDoc = {
  _id: string;
  _creationTime: number;
  key: string;
  mode: "fijo" | "porcentaje";
  value: number;
};

export type RawKitPricingDoc = {
  _id: string;
  _creationTime: number;
  key: string;
  montajeTiers: Array<{ maxPanels: number; price: number }>;
  montajeOverflowPrice: number;
  discountMode?: "fijo" | "porcentaje";
  discountValue?: number;
};

export type RawCategoryDoc = {
  _id: string;
  _creationTime: number;
  label: string;
  hasWattage: boolean;
};

export type RawKitAccessoryRuleDoc = {
  _id: string;
  _creationTime: number;
  name: string;
  description?: string;
  minInverterWattage?: number;
  maxInverterWattage?: number;
  minPanels?: number;
  maxPanels?: number;
  items: Array<{ productId: string; qty: number }>;
  active: boolean;
};

export type ConvexExportSnapshot = {
  exportedAt: number;
  users: RawUserDoc[];
  products: RawProductDoc[];
  orders: RawOrderDoc[];
  settings: RawSettingDoc[];
  kitPricing?: RawKitPricingDoc[];
  categories?: RawCategoryDoc[];
  kitAccessoryRules?: RawKitAccessoryRuleDoc[];
};

export type PostgresExportBundle = {
  exportedAt: string;
  users: Array<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
    ci: string | null;
    address: string | null;
    house_voltage: "110" | "220" | null;
    image: string | null;
    role: "client" | "admin";
    profile_completed: boolean;
    created_at: string;
  }>;
  products: Array<{
    id: string;
    name: string;
    brand: string;
    type: string;
    wattage: number;
    price: number;
    wholesale_price: number;
    stock: number;
    description: string;
    photos: string[];
    active: boolean;
    input_voltage: "110" | "220" | "dual" | null;
    output_voltage: "110" | "220" | "dual" | null;
    created_at: string;
  }>;
  orders: Array<{
    id: string;
    user_id: string;
    is_kit: boolean;
    discount: number;
    discount_percentage: number;
    montaje: boolean;
    montaje_cost: number;
    garantia: boolean;
    garantia_cost: number;
    delivery_address: string | null;
    house_voltage: "110" | "220" | null;
    subtotal: number;
    total: number;
    status: RawOrderDoc["status"];
    client_order_id: string | null;
    created_at: string;
    cancelled_at: string | null;
  }>;
  order_items: Array<{
    order_id: string;
    product_id: string;
    product_name: string;
    product_type: string | null;
    wattage: number | null;
    qty: number;
    unit_price: number;
  }>;
  settings: Array<{
    key: string;
    mode: RawSettingDoc["mode"];
    value: number;
  }>;
  kit_pricing: Array<{
    key: string;
    montaje_tiers: Array<{ maxPanels: number; price: number }>;
    montaje_overflow_price: number;
    discount_mode: "fijo" | "porcentaje";
    discount_value: number;
  }>;
  categories: Array<{
    label: string;
    has_wattage: boolean;
  }>;
  kit_accessory_rules: Array<{
    id: string;
    name: string;
    description: string | null;
    min_inverter_wattage: number | null;
    max_inverter_wattage: number | null;
    min_panels: number | null;
    max_panels: number | null;
    active: boolean;
    created_at: string;
  }>;
  kit_accessory_rule_items: Array<{
    rule_id: string;
    product_id: string;
    qty: number;
  }>;
};

/**
 * Normalize Convex table documents into relational Postgres-ready JSON tables.
 */
export function normalizeExportForPostgres(
  snapshot: ConvexExportSnapshot,
): PostgresExportBundle {
  const orderItems: PostgresExportBundle["order_items"] = [];

  const orders = snapshot.orders.map((order) => {
    for (const item of order.items) {
      orderItems.push({
        order_id: order._id,
        product_id: item.productId,
        product_name: item.name,
        product_type: item.type ?? null,
        wattage: item.wattage ?? null,
        qty: item.qty,
        unit_price: item.unitPrice,
      });
    }

    const discount = order.discount ?? 0;
    const discountPercentage = resolveDiscountPercentage({
      subtotal: order.subtotal,
      discount,
      discountPercentage: order.discountPercentage,
    });

    return {
      id: order._id,
      user_id: order.userId,
      is_kit: order.isKit ?? false,
      discount,
      discount_percentage: discountPercentage,
      montaje: order.montaje,
      montaje_cost: order.montajeCost,
      garantia: order.garantia ?? false,
      garantia_cost: order.garantiaCost ?? 0,
      delivery_address: order.deliveryAddress ?? null,
      house_voltage: order.houseVoltage ?? null,
      subtotal: order.subtotal,
      total: order.total,
      status: order.status,
      client_order_id: order.clientOrderId ?? null,
      created_at: new Date(order.createdAt).toISOString(),
      cancelled_at: order.cancelledAt
        ? new Date(order.cancelledAt).toISOString()
        : null,
    };
  });

  const kitAccessoryRuleItems: PostgresExportBundle["kit_accessory_rule_items"] =
    [];
  const kitAccessoryRules = (snapshot.kitAccessoryRules ?? []).map((rule) => {
    for (const item of rule.items) {
      kitAccessoryRuleItems.push({
        rule_id: rule._id,
        product_id: item.productId,
        qty: item.qty,
      });
    }

    return {
      id: rule._id,
      name: rule.name,
      description: rule.description ?? null,
      min_inverter_wattage: rule.minInverterWattage ?? null,
      max_inverter_wattage: rule.maxInverterWattage ?? null,
      min_panels: rule.minPanels ?? null,
      max_panels: rule.maxPanels ?? null,
      active: rule.active,
      created_at: new Date(rule._creationTime).toISOString(),
    };
  });

  return {
    exportedAt: new Date(snapshot.exportedAt).toISOString(),
    users: snapshot.users.map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? null,
      ci: user.ci ?? null,
      address: user.address ?? null,
      house_voltage: user.houseVoltage ?? null,
      image: user.image ?? null,
      role: user.role,
      profile_completed: user.profileCompleted,
      created_at: new Date(user._creationTime).toISOString(),
    })),
    products: snapshot.products.map((product) => ({
      id: product._id,
      name: product.name,
      brand: product.brand,
      type: product.type,
      wattage: product.wattage,
      price: product.price,
      wholesale_price: resolveWholesaleUnitPrice({
        unitPrice: product.price,
        wholesalePrice: product.wholesalePrice,
      }),
      stock: product.stock,
      description: product.description,
      photos: product.photos,
      active: product.active,
      input_voltage: product.inputVoltage ?? null,
      output_voltage: product.outputVoltage ?? null,
      created_at: new Date(product._creationTime).toISOString(),
    })),
    orders,
    order_items: orderItems,
    settings: snapshot.settings.map((setting) => ({
      key: setting.key,
      mode: setting.mode,
      value: setting.value,
    })),
    kit_pricing: (snapshot.kitPricing ?? []).map((kp) => ({
      key: kp.key,
      montaje_tiers: kp.montajeTiers,
      montaje_overflow_price: kp.montajeOverflowPrice,
      discount_mode: kp.discountMode ?? "porcentaje",
      discount_value: kp.discountValue ?? 0,
    })),
    categories: (snapshot.categories ?? []).map((cat) => ({
      label: cat.label,
      has_wattage: cat.hasWattage,
    })),
    kit_accessory_rules: kitAccessoryRules,
    kit_accessory_rule_items: kitAccessoryRuleItems,
  };
}

async function readJsonlTable<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await readFile(filePath, "utf8");
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => JSON.parse(line) as T);
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }
    throw error;
  }
}

async function loadSnapshotFromDir(
  dirPath: string,
): Promise<ConvexExportSnapshot> {
  const [
    users,
    products,
    orders,
    settings,
    kitPricing,
    categories,
    kitAccessoryRules,
  ] = await Promise.all([
    readJsonlTable<RawUserDoc>(path.join(dirPath, "users", "documents.jsonl")),
    readJsonlTable<RawProductDoc>(
      path.join(dirPath, "products", "documents.jsonl"),
    ),
    readJsonlTable<RawOrderDoc>(
      path.join(dirPath, "orders", "documents.jsonl"),
    ),
    readJsonlTable<RawSettingDoc>(
      path.join(dirPath, "settings", "documents.jsonl"),
    ),
    readJsonlTable<RawKitPricingDoc>(
      path.join(dirPath, "kitPricing", "documents.jsonl"),
    ),
    readJsonlTable<RawCategoryDoc>(
      path.join(dirPath, "categories", "documents.jsonl"),
    ),
    readJsonlTable<RawKitAccessoryRuleDoc>(
      path.join(dirPath, "kitAccessoryRules", "documents.jsonl"),
    ),
  ]);

  return {
    exportedAt: Date.now(),
    users,
    products,
    orders,
    settings,
    kitPricing,
    categories,
    kitAccessoryRules,
  };
}

async function loadSnapshotFromDeployment(
  convexUrl: string,
  deployKey: string,
): Promise<ConvexExportSnapshot> {
  const endpoint = `${convexUrl.replace(/\/+$/, "")}/api/function`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Convex ${deployKey}`,
    },
    body: JSON.stringify({
      path: "exportData:dumpAll",
      format: "json",
      args: {},
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Convex export request failed (${response.status}): ${await response.text()}`,
    );
  }

  const payload = (await response.json()) as {
    status: "success" | "error";
    value?: ConvexExportSnapshot;
    errorMessage?: string;
  };

  if (payload.status !== "success" || payload.value === undefined) {
    throw new Error(payload.errorMessage ?? "Convex export returned an error");
  }

  return payload.value;
}

function parseCliArgs(argv: string[]): {
  fromDir?: string;
  outDir: string;
} {
  let fromDir: string | undefined;
  let outDir = path.resolve("exports", "latest");

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--from-dir" && argv[i + 1]) {
      fromDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--out" && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }

  return { fromDir, outDir };
}

async function main(): Promise<void> {
  const { fromDir, outDir } = parseCliArgs(process.argv.slice(2));

  let snapshot: ConvexExportSnapshot;
  if (fromDir !== undefined) {
    snapshot = await loadSnapshotFromDir(fromDir);
  } else {
    const convexUrl = process.env.CONVEX_URL ?? process.env.VITE_CONVEX_URL;
    const deployKey = process.env.CONVEX_DEPLOY_KEY;
    if (!convexUrl || !deployKey) {
      throw new Error(
        "Provide --from-dir <convex-export-dir> or set CONVEX_URL and CONVEX_DEPLOY_KEY.",
      );
    }
    snapshot = await loadSnapshotFromDeployment(convexUrl, deployKey);
  }

  const bundle = normalizeExportForPostgres(snapshot);
  await mkdir(outDir, { recursive: true });

  await Promise.all([
    writeFile(
      path.join(outDir, "export-bundle.json"),
      JSON.stringify(bundle, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "users.json"),
      JSON.stringify(bundle.users, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "products.json"),
      JSON.stringify(bundle.products, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "orders.json"),
      JSON.stringify(bundle.orders, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "order_items.json"),
      JSON.stringify(bundle.order_items, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "settings.json"),
      JSON.stringify(bundle.settings, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "categories.json"),
      JSON.stringify(bundle.categories, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "kit_accessory_rules.json"),
      JSON.stringify(bundle.kit_accessory_rules, null, 2),
      "utf8",
    ),
    writeFile(
      path.join(outDir, "kit_accessory_rule_items.json"),
      JSON.stringify(bundle.kit_accessory_rule_items, null, 2),
      "utf8",
    ),
  ]);

  console.log(
    `Exported ${bundle.users.length} users, ${bundle.products.length} products, ${bundle.orders.length} orders, ${bundle.order_items.length} order_items, ${bundle.categories.length} categories, ${bundle.kit_accessory_rules.length} kit_accessory_rules (${bundle.kit_accessory_rule_items.length} items), ${bundle.settings.length} settings to ${outDir}`,
  );
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href;

if (isEntrypoint) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
