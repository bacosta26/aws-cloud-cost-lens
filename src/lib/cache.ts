import Dexie, { type EntityTable } from "dexie";

const CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

interface CacheEntry {
  key: string;
  data: string; // JSON-serialized
  timestamp: number;
}

const db = new Dexie("CloudCostLensCache") as Dexie & {
  costCache: EntityTable<CacheEntry, "key">;
};

db.version(1).stores({
  costCache: "key",
});

/**
 * Get a cached value if it exists and hasn't expired.
 * Returns null on cache miss or expiration.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const entry = await db.costCache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
      await db.costCache.delete(key);
      return null;
    }

    return JSON.parse(entry.data) as T;
  } catch {
    return null;
  }
}

/**
 * Store a value in cache with the current timestamp.
 */
export async function cacheSet<T>(key: string, data: T): Promise<void> {
  try {
    await db.costCache.put({
      key,
      data: JSON.stringify(data),
      timestamp: Date.now(),
    });
  } catch {
    // Silently fail — cache is a best-effort optimization
  }
}

/**
 * Remove all expired entries from the cache.
 */
export async function cachePurgeExpired(): Promise<void> {
  const cutoff = Date.now() - CACHE_TTL_MS;
  await db.costCache.where("timestamp").below(cutoff).delete();
}

/**
 * Clear the entire cache.
 */
export async function cacheClear(): Promise<void> {
  await db.costCache.clear();
}
