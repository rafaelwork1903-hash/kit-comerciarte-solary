import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  CategoryDefinition,
  KitAccessoryRule,
  OrderItemInput,
  Product,
  ProductId,
  ProductType,
} from "./data";

export type OfflineOrderSummaryItem = {
  productId: ProductId;
  name: string;
  qty: number;
  unitPrice: number;
  wattage: number;
  type?: ProductType;
};

export type QueuedOrderStatus = "pending" | "error";

export type QueuedOrder = {
  clientOrderId: string;
  items: OrderItemInput[];
  itemsSummary: OfflineOrderSummaryItem[];
  montaje: boolean;
  garantia?: boolean;
  isKit?: boolean;
  subtotal: number;
  discount?: number;
  discountPercentage?: number;
  montajeCost: number;
  garantiaCost?: number;
  total: number;
  createdAt: number;
  status: QueuedOrderStatus;
  errorMessage?: string;
};

type CatalogSnapshotRecord =
  | {
      id: "products";
      products: Product[];
      updatedAt: number;
    }
  | {
      id: "categories";
      categories: CategoryDefinition[];
      updatedAt: number;
    }
  | {
      id: "accessoryRules";
      rules: KitAccessoryRule[];
      updatedAt: number;
    };

interface SolarKitDB extends DBSchema {
  catalogSnapshot: {
    key: "products" | "categories" | "accessoryRules";
    value: CatalogSnapshotRecord;
  };
  orderQueue: {
    key: string;
    value: QueuedOrder;
    indexes: { "by-created-at": number };
  };
}

const DB_NAME = "solarkit-offline-v1";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<SolarKitDB>> | null = null;

function getOfflineDb(): Promise<IDBPDatabase<SolarKitDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SolarKitDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("catalogSnapshot")) {
          db.createObjectStore("catalogSnapshot", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("orderQueue")) {
          const queueStore = db.createObjectStore("orderQueue", {
            keyPath: "clientOrderId",
          });
          queueStore.createIndex("by-created-at", "createdAt");
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Reset the cached database handle (used by test suites across isolated DBs).
 */
export async function resetOfflineDbForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export async function saveCachedProducts(products: Product[]): Promise<number> {
  const updatedAt = Date.now();
  const db = await getOfflineDb();
  await db.put("catalogSnapshot", {
    id: "products",
    products,
    updatedAt,
  });
  return updatedAt;
}

export async function loadCachedProducts(): Promise<{
  products: Product[];
  updatedAt: number;
} | null> {
  const db = await getOfflineDb();
  const record = await db.get("catalogSnapshot", "products");
  if (!record || record.id !== "products") {
    return null;
  }
  return {
    products: record.products,
    updatedAt: record.updatedAt,
  };
}

export async function saveCachedCategories(
  categories: CategoryDefinition[],
): Promise<number> {
  const updatedAt = Date.now();
  const db = await getOfflineDb();
  await db.put("catalogSnapshot", {
    id: "categories",
    categories,
    updatedAt,
  });
  return updatedAt;
}

export async function loadCachedCategories(): Promise<{
  categories: CategoryDefinition[];
  updatedAt: number;
} | null> {
  const db = await getOfflineDb();
  const record = await db.get("catalogSnapshot", "categories");
  if (!record || record.id !== "categories") {
    return null;
  }
  return {
    categories: record.categories,
    updatedAt: record.updatedAt,
  };
}

export async function saveCachedAccessoryRules(
  rules: KitAccessoryRule[],
): Promise<number> {
  const updatedAt = Date.now();
  const db = await getOfflineDb();
  await db.put("catalogSnapshot", {
    id: "accessoryRules",
    rules,
    updatedAt,
  });
  return updatedAt;
}

export async function loadCachedAccessoryRules(): Promise<{
  rules: KitAccessoryRule[];
  updatedAt: number;
} | null> {
  const db = await getOfflineDb();
  const record = await db.get("catalogSnapshot", "accessoryRules");
  if (!record || record.id !== "accessoryRules") {
    return null;
  }
  return {
    rules: record.rules,
    updatedAt: record.updatedAt,
  };
}

export async function putQueuedOrder(order: QueuedOrder): Promise<void> {
  const db = await getOfflineDb();
  await db.put("orderQueue", order);
}

export async function listQueuedOrders(): Promise<QueuedOrder[]> {
  const db = await getOfflineDb();
  const records = await db.getAllFromIndex("orderQueue", "by-created-at");
  return records;
}

export async function deleteQueuedOrder(clientOrderId: string): Promise<void> {
  const db = await getOfflineDb();
  await db.delete("orderQueue", clientOrderId);
}
