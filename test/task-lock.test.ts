import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_ITEMS } from "../shared/logic";
import { loadIdbState, resetIdbCacheForTest, saveMetaToIdb } from "../src/storage/idb";
import type { AppController } from "../src/ui/state";

const title = "Hủy gói ChatGPT";
const phrase = "xác nhận đã làm xong";
const date = "2020-01-03";

describe("khóa việc", () => {
  let ctrl: AppController;
  let id: string;
  // Controller writes are queued. Await a metadata write on the same IDB queue before reading.
  async function persisted() {
    expect(await saveMetaToIdb({})).toBe(true);
    const result = await loadIdbState();
    expect(result.dbAvailable).toBe(true);
    return result.state;
  }

  beforeEach(async () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), addEventListener: vi.fn() });
    vi.stubGlobal("document", { activeElement: null, addEventListener: vi.fn() });
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubGlobal("BroadcastChannel", undefined);
    vi.stubGlobal("indexedDB", new IDBFactory());
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] });
    resetIdbCacheForTest();
    // state imports browser-dependent UI modules; install the browser globals before loading it.
    const { createController } = await import("../src/ui/state");
    ctrl = createController({ render: vi.fn() });
    ctrl.addItem({ title, recurrence: "monthly", startDate: "2020-01-01", subtasks: [{ id: "sub", text: "Kiểm tra", done: false }] }, date);
    id = ctrl.getState().items[0].id;
  });
  afterEach(async () => {
    await persisted();
    resetIdbCacheForTest();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("khóa chặn tick, xóa và hai thao tác tương ứng trong Lên lại kế hoạch trước khi ghi", async () => {
    const before = ctrl.getState().items[0].updatedAt;
    expect(ctrl.lockItem(id)).toBe(true);
    const locked = structuredClone(ctrl.getState().items);
    expect(locked[0].updatedAt).toBeGreaterThan(before);
    expect(ctrl.lockItem(id)).toBe(false);
    ctrl.undoLast(); // Không thể Hoàn tác việc thêm để xóa việc vừa khóa.
    ctrl.toggleDone(id, true);
    ctrl.deleteItem(id);
    expect(ctrl.beginReplan()).toContain(id);
    expect(ctrl.replanStep(id, "done")).toBe(false);
    expect(ctrl.replanStep(id, "drop")).toBe(false);
    ctrl.endReplan();
    expect(ctrl.getState().lastUndo).toBeNull();
    expect(ctrl.getState().items).toEqual(locked);
    expect(locked[0].locked).toBe(true);
    expect(await persisted()).toMatchObject({ items: locked, tombs: {} });
  });

  it("vẫn sửa tên, checklist, dời khoảng; chỉ tên hiện tại và cụm từ đúng mới mở khóa", async () => {
    ctrl.lockItem(id);
    const currentTitle = title + " Plus";
    ctrl.saveEdit(id, { ...ctrl.getState().items[0], title: currentTitle });
    ctrl.toggleSubtask(id, "sub", true);
    ctrl.rescheduleItem(id, "plus1");
    const locked = structuredClone(ctrl.getState().items[0]);
    expect(locked).toMatchObject({ locked: true, date: "2020-01-04", startDate: "2020-01-02", subtasks: [{ done: true }] });
    expect(ctrl.unlockItem(id, phrase, title)).toBe(false);
    expect(ctrl.unlockItem(id, phrase.toUpperCase(), currentTitle)).toBe(false);
    expect(ctrl.getState().items[0]).toEqual(locked);
    expect(ctrl.unlockItem(id, ` ${phrase} `, ` ${currentTitle} `)).toBe(true);
    ctrl.undoLast();
    const { locked: _lock, updatedAt, ...unchanged } = locked;
    const [open] = ctrl.getState().items;
    expect(open.updatedAt).toBeGreaterThan(updatedAt);
    expect(open).toEqual({ ...unchanged, updatedAt: open.updatedAt });
    expect(await persisted()).toMatchObject({ items: [open], tombs: {} });
    ctrl.toggleDone(id, true);
    expect(ctrl.getState().items).toHaveLength(2); // Chỉ tick riêng mới tạo kỳ mới.
    expect(ctrl.lockItem(id)).toBe(false);
  });

  it("không hoàn tác một phần khi giữ việc khóa sẽ vượt giới hạn", async () => {
    const full = Array.from({ length: MAX_ITEMS }, (_, i) => ({ id: `old-${i}`, title: `Việc ${i}`, date }));
    await ctrl.prepareImport(new File([JSON.stringify({ version: 2, items: full })], "full.json"));
    ctrl.applyImport("replace");
    expect(ctrl.getState().items).toHaveLength(MAX_ITEMS);
    const replacement = [{ id: "new", title: "Giữ khóa", date, locked: true }];
    await ctrl.prepareImport(new File([JSON.stringify({ version: 2, items: replacement })], "new.json"));
    ctrl.applyImport("replace");
    const before = structuredClone(ctrl.getState().items);
    ctrl.undoLast();
    expect(ctrl.getState().items).toEqual(before);
    expect((await persisted()).items).toEqual(before);
  });

  it("Hoàn tác phiên lên kế hoạch cũ không phục hồi bản chưa khóa hay xóa việc khóa mới", () => {
    ctrl.beginReplan();
    ctrl.lockItem(id);
    ctrl.addItem({ title: "Việc khác" }, date);
    const otherId = ctrl.getState().items[1].id;
    ctrl.lockItem(otherId);
    const lockedAt = ctrl.getState().items[0].updatedAt;
    expect(ctrl.replanStep(id, "move", "2030-01-01")).toBe(true);
    expect(ctrl.getState().items[0].updatedAt).toBeGreaterThan(lockedAt);
    ctrl.endReplan();
    const expected = structuredClone(ctrl.getState().items);
    ctrl.undoLast();
    expect(ctrl.getState().items).toEqual(expected);
  });
});
