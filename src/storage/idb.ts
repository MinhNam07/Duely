import { cleanSyncTags, cleanTombs, cleanV2 } from "../../shared/logic";
import type { DeadlineItem, LocalMeta, TagSyncEntry, TombMap } from "../../shared/types";

export const IDB_NAME = "lich-deadline";
export const IDB_VERSION = 2;
export const META_STORAGE_KEY = "calendar.meta.v1";
const OPEN_TIMEOUT_MS = 2000;

export interface LegacyKvData {
  deadlines: unknown;
  tags: unknown;
  meta: unknown;
}

export interface IdbStateSnapshot {
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
  meta: LocalMeta;
}

interface TombRecord {
  id: string;
  deletedAt: number;
}

interface MetaRecord {
  key: string;
  value: unknown;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let writeChain: Promise<void> = Promise.resolve();

// Fallback RAM nếu trình duyệt chặn cả IndexedDB lẫn localStorage
const memoryFallback: IdbStateSnapshot = {
  items: [],
  tombs: {},
  tags: [],
  meta: {},
};

function withTimeout<T>(promise: Promise<T>, ms = OPEN_TIMEOUT_MS): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("idb-timeout")), ms)),
  ]);
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function openIdb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = withTimeout(
    new Promise<IDBDatabase | null>((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        resolve(null);
        return;
      }
      let req: IDBOpenDBRequest;
      try {
        req = indexedDB.open(IDB_NAME, IDB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        // Giữ nguyên store "kv" của v1 nếu có để migrate.ts đọc ngoài upgrade transaction
        if (!db.objectStoreNames.contains("items")) {
          db.createObjectStore("items", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("tags")) {
          db.createObjectStore("tags", { keyPath: "tagKey" });
        }
        if (!db.objectStoreNames.contains("tombs")) {
          db.createObjectStore("tombs", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("idb-blocked"));
    }),
    OPEN_TIMEOUT_MS,
  ).catch(() => {
    dbPromise = null;
    return null;
  });
  return dbPromise;
}

export function resetIdbCacheForTest(): void {
  dbPromise = null;
  writeChain = Promise.resolve();
}

export async function readLegacyKv(): Promise<LegacyKvData | null> {
  const db = await openIdb();
  if (!db || !db.objectStoreNames.contains("kv")) return null;
  try {
    return await withTimeout(
      new Promise<LegacyKvData>((resolve, reject) => {
        const tx = db.transaction("kv", "readonly");
        const store = tx.objectStore("kv");
        const rDeadlines = store.get("deadlines");
        const rTags = store.get("tags");
        const rMeta = store.get("meta");
        tx.oncomplete = () =>
          resolve({
            deadlines: rDeadlines.result,
            tags: rTags.result,
            meta: rMeta.result,
          });
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
    );
  } catch {
    return null;
  }
}

export async function loadIdbState(): Promise<{ dbAvailable: boolean; state: IdbStateSnapshot }> {
  const db = await openIdb();
  if (!db) {
    return {
      dbAvailable: false,
      state: {
        items: memoryFallback.items.map(it => ({ ...it })),
        tombs: { ...memoryFallback.tombs },
        tags: memoryFallback.tags.map(t => ({ ...t })),
        meta: { ...memoryFallback.meta },
      },
    };
  }
  try {
    const raw = await withTimeout(
      new Promise<{ items: unknown[]; tombs: TombRecord[]; tags: unknown[]; metaRows: MetaRecord[] }>((resolve, reject) => {
        const tx = db.transaction(["items", "tombs", "tags", "meta"], "readonly");
        const rItems = tx.objectStore("items").getAll();
        const rTombs = tx.objectStore("tombs").getAll();
        const rTags = tx.objectStore("tags").getAll();
        const rMeta = tx.objectStore("meta").getAll();
        tx.oncomplete = () =>
          resolve({
            items: rItems.result || [],
            tombs: (rTombs.result as TombRecord[]) || [],
            tags: rTags.result || [],
            metaRows: (rMeta.result as MetaRecord[]) || [],
          });
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
    );

    const tombObj: TombMap = {};
    for (const row of raw.tombs) {
      if (row && typeof row.id === "string" && typeof row.deletedAt === "number") {
        tombObj[row.id] = row.deletedAt;
      }
    }
    let localMeta: LocalMeta = {};
    for (const row of raw.metaRows) {
      if (row && row.key === "localMeta" && row.value && typeof row.value === "object") {
        localMeta = { ...(row.value as LocalMeta) };
      }
    }

    return {
      dbAvailable: true,
      state: {
        items: cleanV2({ version: 2, items: raw.items }).items,
        tombs: cleanTombs(tombObj),
        tags: cleanSyncTags(raw.tags),
        meta: localMeta,
      },
    };
  } catch {
    return {
      dbAvailable: false,
      state: {
        items: memoryFallback.items.map(it => ({ ...it })),
        tombs: { ...memoryFallback.tombs },
        tags: memoryFallback.tags.map(t => ({ ...t })),
        meta: { ...memoryFallback.meta },
      },
    };
  }
}

function enqueueWrite(task: () => Promise<void>): Promise<boolean> {
  let ok = true;
  const run = writeChain.then(task).catch(() => {
    ok = false;
  });
  writeChain = run;
  return run.then(() => ok);
}

export function saveItemsAndTombs(items: DeadlineItem[], tombs: TombMap): Promise<boolean> {
  memoryFallback.items = items.map(it => ({ ...it }));
  memoryFallback.tombs = { ...tombs };
  return enqueueWrite(async () => {
    const db = await openIdb();
    if (!db) return;
    await withTimeout(
      (async () => {
        const tx = db.transaction(["items", "tombs"], "readwrite");
        const itemStore = tx.objectStore("items");
        const tombStore = tx.objectStore("tombs");
        itemStore.clear();
        for (const it of items) itemStore.put(it);
        tombStore.clear();
        for (const [id, deletedAt] of Object.entries(tombs)) {
          tombStore.put({ id, deletedAt } satisfies TombRecord);
        }
        await txDone(tx);
      })(),
    );
  });
}

export function saveTagsToIdb(tags: TagSyncEntry[]): Promise<boolean> {
  memoryFallback.tags = tags.map(t => ({ ...t }));
  return enqueueWrite(async () => {
    const db = await openIdb();
    if (!db) return;
    await withTimeout(
      (async () => {
        const tx = db.transaction("tags", "readwrite");
        const store = tx.objectStore("tags");
        store.clear();
        for (const t of tags) store.put(t);
        await txDone(tx);
      })(),
    );
  });
}

export function saveMetaToIdb(meta: LocalMeta): Promise<boolean> {
  memoryFallback.meta = { ...meta };
  try {
    localStorage.setItem(
      META_STORAGE_KEY,
      JSON.stringify({
        lastBackupAt: Number(meta.lastBackupAt) || 0,
        nudgedAt: Number(meta.nudgedAt) || 0,
      }),
    );
  } catch {
    // Bỏ qua khi localStorage bị chặn
  }
  return enqueueWrite(async () => {
    const db = await openIdb();
    if (!db) return;
    await withTimeout(
      (async () => {
        const tx = db.transaction("meta", "readwrite");
        await requestToPromise(tx.objectStore("meta").put({ key: "localMeta", value: { ...meta } } satisfies MetaRecord));
        await txDone(tx);
      })(),
    );
  });
}

export function saveAllToIdb(snapshot: IdbStateSnapshot): Promise<boolean> {
  memoryFallback.items = snapshot.items.map(it => ({ ...it }));
  memoryFallback.tombs = { ...snapshot.tombs };
  memoryFallback.tags = snapshot.tags.map(t => ({ ...t }));
  memoryFallback.meta = { ...snapshot.meta };
  return enqueueWrite(async () => {
    const db = await openIdb();
    if (!db) return;
    await withTimeout(
      (async () => {
        const tx = db.transaction(["items", "tombs", "tags", "meta"], "readwrite");
        const itemStore = tx.objectStore("items");
        const tombStore = tx.objectStore("tombs");
        const tagStore = tx.objectStore("tags");
        const metaStore = tx.objectStore("meta");
        itemStore.clear();
        for (const it of snapshot.items) itemStore.put(it);
        tombStore.clear();
        for (const [id, deletedAt] of Object.entries(snapshot.tombs)) {
          tombStore.put({ id, deletedAt } satisfies TombRecord);
        }
        tagStore.clear();
        for (const t of snapshot.tags) tagStore.put(t);
        metaStore.put({ key: "localMeta", value: { ...snapshot.meta } } satisfies MetaRecord);
        await txDone(tx);
      })(),
    );
  });
}
