import { once } from "node:events";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TAGS, LEGACY_V1, MAX_TOMBS, STORE_TAGS, STORE_V2, TOMB_TTL, cleanItem, tagKey } from "../shared/logic";
import { IDB_NAME, META_STORAGE_KEY, loadIdbState, openIdb, resetIdbCacheForTest, saveAllToIdb, saveItemsAndTombs } from "../src/storage/idb";
import { migrateIfNeeded } from "../src/storage/migrate";

function createLocalStorageMock(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  };
}

async function seedLegacyIdbV1(payload: { deadlines?: unknown; tags?: unknown; meta?: unknown }): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("kv", "readwrite");
      const kv = tx.objectStore("kv");
      if (payload.deadlines !== undefined) kv.put(payload.deadlines, "deadlines");
      if (payload.tags !== undefined) kv.put(payload.tags, "tags");
      if (payload.meta !== undefined) kv.put(payload.meta, "meta");
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

describe("IndexedDB v1 -> v2 & localStorage migration", () => {
  let prevIndexedDb: IDBFactory | undefined;
  let prevLocalStorage: Storage | undefined;

  beforeEach(() => {
    prevIndexedDb = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    prevLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;
    (globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
    (globalThis as { localStorage: Storage }).localStorage = createLocalStorageMock();
    resetIdbCacheForTest();
  });

  afterEach(() => {
    resetIdbCacheForTest();
    if (prevIndexedDb !== undefined) (globalThis as { indexedDB: IDBFactory }).indexedDB = prevIndexedDb;
    else delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    if (prevLocalStorage !== undefined) (globalThis as { localStorage: Storage }).localStorage = prevLocalStorage;
    else delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it.each(["local", "sync"])("%s: tab cũ sửa Y không ghi đè khóa X; xung đột X vẫn dùng LWW", async path => {
    const now = Date.now();
    const [x, y] = ["x", "y"].map(id => cleanItem({ id, title: id, date: "2026-12-01", updatedAt: now })!);
    expect(await saveItemsAndTombs([x, y], {}, "replace")).toBe(true);
    const { state: base } = await loadIdbState();
    expect(await saveItemsAndTombs([{ ...x, locked: true, updatedAt: now + 2 }, y], {}, base)).toBe(true);
    const next = { ...base, items: [{ ...x }, { ...y, title: "Y mới", updatedAt: now + 1 }] };
    expect(await (path === "local" ? saveItemsAndTombs(next.items, {}, base) : saveAllToIdb(next, base))).toBe(true);
    const reload = async () => (await loadIdbState()).state;
    expect((await reload()).items).toMatchObject([{ id: "x", locked: true }, { id: "y", title: "Y mới" }]);
    expect(await saveItemsAndTombs([{ ...x, updatedAt: now + 1 }, y], {}, base)).toBe(true);
    expect((await reload()).items[0].locked).toBe(true);
    expect(await saveItemsAndTombs([{ ...x, updatedAt: now + 3 }, y], {}, base)).toBe(true);
    expect((await reload()).items[0]).not.toHaveProperty("locked");
    expect(await saveItemsAndTombs([y], { x: now + 4 }, base)).toBe(true);
    expect((await reload()).items.map(it => it.id)).toEqual(["y"]);
    expect((await reload()).tombs.x).toBe(now + 4);
    expect(await saveItemsAndTombs([x], {}, "replace")).toBe(true);
    expect(await reload()).toMatchObject({ items: [x], tombs: {} });
  });

  it("lần ghi đã xếp hàng thử lại các thay đổi chưa lưu, kể cả sau hai giao dịch lỗi", async () => {
    const x = cleanItem({ id: "x", title: "X", date: "2026-12-01" })!;
    const y = { ...x, id: "y", title: "Y" };
    expect(await saveItemsAndTombs([x, y], {}, "replace")).toBe(true);
    const { state: base } = await loadIdbState();
    const lock = { ...base, items: [{ ...x, locked: true as const, updatedAt: x.updatedAt + 1 }, y] };
    const removed = { ...lock, items: [lock.items[0]], tombs: { y: y.updatedAt + 1 } };
    const z = { ...y, id: "z", title: "Z" };
    const db = (await openIdb())!;
    const transaction = db.transaction.bind(db);
    const tx = vi.spyOn(db, "transaction");
    try {
      tx.mockImplementationOnce((...args) => {
        const aborted = transaction(...args);
        queueMicrotask(() => aborted.abort());
        return aborted;
      })
        .mockImplementationOnce(() => { throw new Error("quota"); });
      // Queue all three before the first failure is reported to the caller.
      expect(await Promise.all([
        saveItemsAndTombs(lock.items, {}, base),
        saveAllToIdb(removed, lock),
        saveItemsAndTombs([...removed.items, z], removed.tombs, removed),
      ])).toEqual([false, false, true]);
    } finally {
      tx.mockRestore();
    }
    expect((await loadIdbState()).state).toMatchObject({ items: [lock.items[0], z], tombs: removed.tombs });
  });

  it("Thay thế lỗi không xóa lại kho khi sửa Y sau khi tab khác thêm Z", async () => {
    const x = cleanItem({ id: "x", title: "X", date: "2026-12-01" })!;
    const y = { ...x, id: "y", title: "Y" };
    const z = { ...x, id: "z", title: "Z" };
    expect(await saveItemsAndTombs([x, y], {}, "replace")).toBe(true);
    const db = (await openIdb())!;
    const fail = vi.spyOn(db, "transaction").mockImplementationOnce(() => { throw new Error("quota"); })
      .mockImplementationOnce(() => { throw new Error("quota"); });
    try {
      expect(await saveItemsAndTombs([{ ...x, locked: true, updatedAt: x.updatedAt + 1 }, y], {}, { items: [x, y], tombs: {} })).toBe(false);
      expect(await saveItemsAndTombs([{ ...y, title: "Thay thế" }], {}, "replace")).toBe(false);
    } finally {
      fail.mockRestore();
    }
    // Independent writer: no access to this tab's retry queue.
    const tx = db.transaction("items", "readwrite");
    tx.objectStore("items").put(z);
    await once(tx, "complete");
    const { state: base } = await loadIdbState();
    const edited = base.items.map(it => it.id === "y" ? { ...it, title: "Y mới", updatedAt: it.updatedAt + 2 } : it);
    expect(await saveItemsAndTombs(edited, {}, base)).toBe(true);
    expect((await loadIdbState()).state.items).toMatchObject([{ id: "x", locked: true }, { id: "y", title: "Y mới" }, z]);
  });

  it("hai tab thêm bia mộ từ cùng baseline chỉ giữ MAX_TOMBS mới nhất trên đĩa", async () => {
    const now = Date.now();
    const x = cleanItem({ id: "x", title: "X", date: "2026-12-01", updatedAt: now - MAX_TOMBS - 5 })!;
    const seed = Object.fromEntries(Array.from({ length: MAX_TOMBS - 2 }, (_, i) => [`seed-${i}`, now - i - 1]));
    seed.x = x.updatedAt + 1;
    expect(await saveItemsAndTombs([], seed, "replace")).toBe(true);
    const { state: base } = await loadIdbState();
    expect(await Promise.all(["a", "b"].map(id => saveItemsAndTombs([], { ...base.tombs, [id]: now }, base)))).toEqual([true, true]);
    const db = (await openIdb())!;
    const request = db.transaction("tombs").objectStore("tombs").getAllKeys();
    await once(request, "success");
    const keys = request.result;
    expect(keys).toHaveLength(MAX_TOMBS);
    expect(keys).not.toContain("x");
    const { state: reload } = await loadIdbState();
    expect(reload.tombs).toMatchObject({ a: now, b: now });
    expect(await saveItemsAndTombs([x], reload.tombs, reload)).toBe(true);
    expect((await loadIdbState()).state.items).toEqual([x]);
  });

  it("cho gộp lại việc cũ sau khi bia mộ trên đĩa hết hạn, nhưng bia mộ còn hạn thắng khi bằng giờ", async () => {
    const expired = Date.now() - TOMB_TTL - 1;
    const live = Date.now() - 1000;
    const x = cleanItem({ id: "x", title: "X", date: "2026-12-01", updatedAt: expired - 1 })!;
    const y = { ...x, id: "y", updatedAt: live };
    const db = (await openIdb())!;
    const tx = db.transaction("tombs", "readwrite");
    tx.objectStore("tombs").put({ id: "x", deletedAt: expired });
    tx.objectStore("tombs").put({ id: "y", deletedAt: live });
    await once(tx, "complete");
    const { state: base } = await loadIdbState();
    expect(base.tombs).toEqual({ y: live });
    expect(await saveItemsAndTombs([x, y], {}, { items: [], tombs: {} })).toBe(true);
    expect((await loadIdbState()).state).toMatchObject({ items: [x], tombs: { y: live } });
  });

  it("thiết bị mới hoàn toàn: seed 6 nhãn mẫu với updatedAt = 0 và giữ nguyên calendar.theme", async () => {
    localStorage.setItem("calendar.theme", "dark");
    const res = await migrateIfNeeded(1_700_000_000_000);
    expect(res.dbAvailable).toBe(true);
    expect(res.migrated).toBe(true);
    expect(res.items).toEqual([]);
    expect(res.tags.length).toBe(DEFAULT_TAGS.length);
    expect(res.tags.every((t) => t.updatedAt === 0 && t.deletedAt === null)).toBe(true);
    expect(localStorage.getItem("calendar.theme")).toBe("dark");
  });

  it("nâng cấp từ IDB v1 (store 'kv') + localStorage mà không mất dữ liệu và idempotent", async () => {
    const now = 1_750_000_000_000;
    await seedLegacyIdbV1({
      deadlines: {
        version: 2,
        savedAt: now - 5000,
        items: [
          {
            id: "kv1",
            title: "Nộp đồ án",
            date: "2026-12-01",
            time: "17:00",
            priority: "urgent",
            tag: "Học tập",
            done: false,
            updatedAt: now - 5000,
          },
        ],
        tombs: { old1: now - 10_000 },
      },
      tags: {
        version: 1,
        savedAt: now - 4000,
        tags: [
          { name: "Học tập", color: "#4f46e5" },
          { name: "Custom", color: "#123456" },
        ],
      },
      meta: { savedAt: now - 3000, lastBackupAt: now - 2000, nudgedAt: now - 1000 },
    });

    localStorage.setItem(
      STORE_V2,
      JSON.stringify({
        version: 2,
        savedAt: now - 2000,
        items: [
          {
            id: "ls1",
            title: "Họp nhóm",
            date: "2026-12-02",
            priority: "normal",
            tag: "",
            done: false,
            updatedAt: now - 2000,
          },
        ],
        tombs: {},
      }),
    );
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify({ lastBackupAt: now - 1500, nudgedAt: 0 }));
    localStorage.setItem("calendar.theme", "light");

    const first = await migrateIfNeeded(now);
    expect(first.migrated).toBe(true);
    expect(first.items.map((x) => x.id).sort()).toEqual(["kv1", "ls1"]);
    expect(first.tombs).toEqual({ old1: now - 10_000 });
    expect(first.meta.migratedToIdbV2).toBe(true);
    expect(first.meta.lastBackupAt).toBe(now - 1500);
    expect(first.meta.nudgedAt).toBe(now - 1000);
    expect(localStorage.getItem("calendar.theme")).toBe("light");

    const customTag = first.tags.find((t) => t.tagKey === "custom");
    const defaultTag = first.tags.find((t) => t.tagKey === tagKey("Học tập"));
    expect(customTag?.color).toBe("#123456");
    expect(customTag?.updatedAt).toBe(now - 4000);
    // Nhãn mẫu giữ nguyên màu mặc định -> updatedAt = 0 để không đè server
    expect(defaultTag?.updatedAt).toBe(0);

    // Chạy lại lần 2 -> không migrated lại
    const second = await migrateIfNeeded(now + 1000);
    expect(second.migrated).toBe(false);
    expect(second.items.map((x) => x.id).sort()).toEqual(["kv1", "ls1"]);

    const reloaded = await loadIdbState();
    expect(reloaded.state.items.length).toBe(2);
  });

  it("migrates legacy v1 localStorage notes when v2 does not exist", async () => {
    const now = 1_750_000_000_000;
    localStorage.setItem(
      LEGACY_V1,
      JSON.stringify({
        version: 1,
        notes: { "2026-11-28": ["Nhắc cũ 1", "Nhắc cũ 2"] },
      }),
    );
    localStorage.setItem(
      STORE_TAGS,
      JSON.stringify({
        version: 1,
        savedAt: now - 1000,
        tags: [{ name: "Riêng tư", color: "#aa5500" }],
      }),
    );

    const res = await migrateIfNeeded(now);
    expect(res.items.map((i) => i.title)).toEqual(["Nhắc cũ 1", "Nhắc cũ 2"]);
    expect(res.tags.find((t) => t.tagKey === "rieng-tu")?.color).toBe("#aa5500");
  });
});
