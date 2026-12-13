import { Capacitor } from '@capacitor/core';
import type {
  CourierOrder,
  CourierSession,
  QueuedDeliverySubmission,
  RejectedQueueNotice,
} from '../types/courier';

const DB_NAME = 'safir_zabilo_secure_db';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';

const KEY_SESSION = 'courier_session';
const KEY_ACTIVE_MISSIONS = 'active_missions_cache';
const KEY_QUEUE = 'offline_delivery_queue';
const KEY_REJECTED = 'offline_rejected_notices';
const KEY_TODAY_DELIVERED_COUNT = 'today_delivered_count';

interface NativeKeystoreBridge {
  getItem?: (key: string) => Promise<string | null> | string | null;
  setItem?: (key: string, value: string) => Promise<void> | void;
  removeItem?: (key: string) => Promise<void> | void;
}

declare global {
  interface Window {
    ZabiloKeystore?: NativeKeystoreBridge;
  }
}

const memoryFallback = new Map<string, string>();

function openSecureDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openSecureDb();
  if (!db) return memoryFallback.get(key) ?? null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(typeof req.result === 'string' ? req.result : null);
      };
      req.onerror = () => resolve(memoryFallback.get(key) ?? null);
    } catch {
      resolve(memoryFallback.get(key) ?? null);
    }
  });
}

async function idbSet(key: string, value: string): Promise<void> {
  memoryFallback.set(key, value);
  const db = await openSecureDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbRemove(key: string): Promise<void> {
  memoryFallback.delete(key);
  const db = await openSecureDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function readSecureItem(key: string): Promise<string | null> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform() && window.ZabiloKeystore?.getItem) {
    try {
      const val = await window.ZabiloKeystore.getItem(key);
      if (typeof val === 'string') return val;
    } catch {
      // Fallback to IndexedDB within native WebView sandbox (never localStorage)
    }
  }
  return idbGet(key);
}

async function writeSecureItem(key: string, value: string): Promise<void> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform() && window.ZabiloKeystore?.setItem) {
    try {
      await window.ZabiloKeystore.setItem(key, value);
    } catch {
      // Continue to IndexedDB backup
    }
  }
  await idbSet(key, value);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform() && window.ZabiloKeystore?.removeItem) {
    try {
      await window.ZabiloKeystore.removeItem(key);
    } catch {
      // Ignore native keystore removal error
    }
  }
  await idbRemove(key);
}

export async function saveCourierSession(session: CourierSession): Promise<void> {
  await writeSecureItem(KEY_SESSION, JSON.stringify(session));
}

export async function loadCourierSession(): Promise<CourierSession | null> {
  const raw = await readSecureItem(KEY_SESSION);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CourierSession>;
    if (
      typeof parsed?.token === 'string' &&
      parsed.token.length > 0 &&
      parsed.courier &&
      typeof parsed.courier.id === 'number'
    ) {
      return parsed as CourierSession;
    }
  } catch {
    // Corrupted session entry
  }
  return null;
}

export async function clearCourierSession(): Promise<void> {
  await deleteSecureItem(KEY_SESSION);
}

export interface CachedMissionsSnapshot {
  orders: CourierOrder[];
  cachedAt: string;
  serverDateTehran: string;
}

/**
 * Stores only active (non-completed, non-cancelled) missions locally for weak-network resilience.
 * Completed orders are stripped so customer details are not kept after delivery (Spec §7).
 */
export async function saveActiveMissionsCache(
  orders: CourierOrder[],
  serverDateTehran: string
): Promise<void> {
  const activeOnly = orders.filter(
    (o) => o.missionStatus === 'assigned' || o.missionStatus === 'on_the_way'
  );
  const snapshot: CachedMissionsSnapshot = {
    orders: activeOnly,
    cachedAt: new Date().toISOString(),
    serverDateTehran,
  };
  await writeSecureItem(KEY_ACTIVE_MISSIONS, JSON.stringify(snapshot));
}

export async function loadActiveMissionsCache(): Promise<CachedMissionsSnapshot | null> {
  const raw = await readSecureItem(KEY_ACTIVE_MISSIONS);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CachedMissionsSnapshot;
    if (Array.isArray(parsed?.orders)) {
      return {
        orders: parsed.orders.filter(
          (o) => o.missionStatus === 'assigned' || o.missionStatus === 'on_the_way'
        ),
        cachedAt: parsed.cachedAt || '',
        serverDateTehran: parsed.serverDateTehran || '',
      };
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function removeMissionFromCache(orderId: number): Promise<void> {
  const existing = await loadActiveMissionsCache();
  if (!existing) return;
  const filtered = existing.orders.filter((o) => o.orderId !== orderId);
  await saveActiveMissionsCache(filtered, existing.serverDateTehran);
}

export async function saveTodayDeliveredCount(dateYmd: string, count: number): Promise<void> {
  await writeSecureItem(KEY_TODAY_DELIVERED_COUNT, JSON.stringify({ dateYmd, count }));
}

export async function loadTodayDeliveredCount(dateYmd: string): Promise<number> {
  const raw = await readSecureItem(KEY_TODAY_DELIVERED_COUNT);
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw) as { dateYmd?: string; count?: number };
    if (parsed.dateYmd === dateYmd && typeof parsed.count === 'number') {
      return parsed.count;
    }
  } catch {
    // Ignore
  }
  return 0;
}

export async function loadOfflineQueue(): Promise<QueuedDeliverySubmission[]> {
  const raw = await readSecureItem(KEY_QUEUE);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveOfflineQueue(items: QueuedDeliverySubmission[]): Promise<void> {
  await writeSecureItem(KEY_QUEUE, JSON.stringify(items));
}

export async function loadRejectedNotices(): Promise<RejectedQueueNotice[]> {
  const raw = await readSecureItem(KEY_REJECTED);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveRejectedNotices(items: RejectedQueueNotice[]): Promise<void> {
  await writeSecureItem(KEY_REJECTED, JSON.stringify(items));
}

export async function clearAllLocalCourierData(): Promise<void> {
  await Promise.all([
    deleteSecureItem(KEY_SESSION),
    deleteSecureItem(KEY_ACTIVE_MISSIONS),
    deleteSecureItem(KEY_QUEUE),
    deleteSecureItem(KEY_REJECTED),
    deleteSecureItem(KEY_TODAY_DELIVERED_COUNT),
  ]);
}
