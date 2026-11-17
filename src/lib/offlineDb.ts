import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  MontajeConfig,
  OrderItemInput,
  Product,
  ProductId,
} from "./data";

export type OfflineOrderSummaryItem = {
  productId: ProductId;
  name: string;
  qty: number;
  unitPrice: number;
  wattage: number;
};

export type QueuedOrderStatus = "pending" | "error";

export type QueuedOrder = {
  clientOrderId: string;
  items: OrderItemInput[];
  itemsSummary: OfflineOrderSummaryItem[];
  montaje: boolean;
  subtotal: number;
  montajeCost: number;
  total: number;
  totalWattage: number;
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
      id: "montaje";
      montaje: MontajeConfig;
      updatedAt: number;
    };

interface SolarKitDB extends DBSchema {
  catalogSnapshot: {
    key: "products" | "montaje";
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

export async function saveCachedMontaje(
  montaje: MontajeConfig,
): Promise<number> {
  const updatedAt = Date.now();
  const db = await getOfflineDb();
  await db.put("catalogSnapshot", {
    id: "montaje",
    montaje,
    updatedAt,
  });
  return updatedAt;
}

export async function loadCachedMontaje(): Promise<{
  montaje: MontajeConfig;
  updatedAt: number;
} | null> {
  const db = await getOfflineDb();
  const record = await db.get("catalogSnapshot", "montaje");
  if (!record || record.id !== "montaje") {
    return null;
  }
  return {
    montaje: record.montaje,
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
