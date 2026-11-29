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

export type ItemBaseline = Pick<IdbStateSnapshot, "items" | "tombs">;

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
// Accessed only inside the serial write queue. Keep the original comparison
// version and latest intent per changed ID until a transaction commits.
const pendingItems = new Map<string, {
  prev: DeadlineItem | undefined; prevTomb: number | undefined;
  item: DeadlineItem | undefined; tomb: number | undefined;
}>();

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
  pendingItems.clear();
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

function stageItems(next: ItemBaseline, base: ItemBaseline): void {
  const before = new Map(base.items.map(it => [it.id, it]));
  const after = new Map(next.items.map(it => [it.id, it]));
  const ids = new Set([...before.keys(), ...after.keys(), ...Object.keys(base.tombs), ...Object.keys(next.tombs)]);
  for (const id of ids) {
    const prev = before.get(id);
    const item = after.get(id);
    const prevTomb = base.tombs[id];
    const tomb = next.tombs[id];
    if (prevTomb === tomb && (prev === item || JSON.stringify(prev) === JSON.stringify(item))) continue;
    const pending = pendingItems.get(id);
    if (pending) {
      pending.item = item;
      pending.tomb = tomb;
    } else {
      pendingItems.set(id, { prev, prevTomb, item, tomb });
    }
  }
}

// IDB key order also determines which equally old records loadIdbState keeps.
async function pruneTombs(store: IDBObjectStore, now: number): Promise<TombMap> {
  const rows: TombRecord[] = await requestToPromise(store.getAll());
  const retained = cleanTombs(Object.fromEntries(rows.map(row => [row.id, row.deletedAt])), now);
  for (const { id } of rows) if (!Object.hasOwn(retained, id)) store.delete(id);
  return retained;
}

async function writeItems(tx: IDBTransaction, replacement?: ItemBaseline): Promise<void> {
  const items = tx.objectStore("items");
  const tombs = tx.objectStore("tombs");
  const now = Date.now();
  if (replacement) {
    items.clear();
    tombs.clear();
    for (const item of replacement.items) items.put(item);
    for (const [id, deletedAt] of Object.entries(replacement.tombs)) tombs.put({ id, deletedAt });
    await pruneTombs(tombs, now);
    return;
  }
  const retained = await pruneTombs(tombs, now);
  let tombWritten = false;
  const writes: Promise<void>[] = [];
  for (const [id, { prev, prevTomb, item, tomb }] of pendingItems) {
    writes.push(requestToPromise<DeadlineItem | undefined>(items.get(id)).then(stored => {
      const deleted = Object.hasOwn(retained, id) ? retained[id] : undefined;
      if (deleted !== prevTomb || JSON.stringify(stored) !== JSON.stringify(prev)) {
        // Concurrent changes use LWW; tombstones win ties. Without a conflict,
        // normal undo may intentionally restore an older snapshot.
        const storedTime = Math.max(stored?.updatedAt ?? -1, deleted ?? -1);
        const nextTime = Math.max(item?.updatedAt ?? -1, tomb ?? -1);
        if (storedTime > nextTime || (storedTime === nextTime && tomb !== nextTime)) return;
      }
      if (item) items.put(item);
      else items.delete(id);
      if (tomb !== undefined && tomb !== deleted) {
        tombs.put({ id, deletedAt: tomb });
        tombWritten = true;
      } else if (tomb === undefined && deleted !== undefined) tombs.delete(id);
    }));
  }
  await Promise.all(writes);
  if (tombWritten) await pruneTombs(tombs, now);
}

function enqueueItemWrite(next: ItemBaseline, base: ItemBaseline | "replace", all?: IdbStateSnapshot): Promise<boolean> {
  memoryFallback.items = next.items.map(it => ({ ...it }));
  memoryFallback.tombs = { ...next.tombs };
  return enqueueWrite(async () => {
    // A destructive replacement applies only to this transaction. On failure,
    // subsequent ordinary writes retry only their uncommitted per-ID changes.
    if (base !== "replace") stageItems(next, base);
    const db = await openIdb();
    if (!db) return;
    const stores = all ? ["items", "tombs", "tags", "meta"] : ["items", "tombs"];
    const tx = db.transaction(stores, "readwrite");
    const done = txDone(tx);
    try {
      if (all) {
        const tags = tx.objectStore("tags");
        tags.clear();
        for (const t of all.tags) tags.put(t);
        tx.objectStore("meta").put({ key: "localMeta", value: { ...all.meta } } satisfies MetaRecord);
      }
      await withTimeout(Promise.all([done, writeItems(tx, base === "replace" ? next : undefined)]));
    } catch (err) {
      try { tx.abort(); } catch { /* already finished */ }
      void done.catch(() => {});
      throw err;
    }
    pendingItems.clear();
  });
}

export function saveItemsAndTombs(items: DeadlineItem[], tombs: TombMap, base: ItemBaseline | "replace"): Promise<boolean> {
  return enqueueItemWrite({ items, tombs }, base);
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

export function saveAllToIdb(snapshot: IdbStateSnapshot, base: ItemBaseline): Promise<boolean> {
  memoryFallback.tags = snapshot.tags.map(t => ({ ...t }));
  memoryFallback.meta = { ...snapshot.meta };
  return enqueueItemWrite(snapshot, base, snapshot);
}
