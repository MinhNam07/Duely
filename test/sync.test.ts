import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import type { Client, InArgs, InStatement, ResultSet, Transaction } from "@libsql/client";
import { describe, expect, it, vi } from "vitest";
import { createSyncHandler } from "../api/sync";
import { ensureSchema, getDbConfig } from "../api/_db";
import type { ApiRequest, ApiResponse } from "../api/_db";
import { seedDefaultSyncTags } from "../shared/logic";
import { mergeFullState, mergeTags } from "../shared/sync-merge";
import type { DeadlineItem, TagSyncEntry, TombMap } from "../shared/types";
import { SyncClient } from "../src/sync/client";

const NOW = 1_750_000_000_000;

function makeItem(o: Partial<DeadlineItem> = {}): DeadlineItem {
  return {
    id: "i1",
    title: "Việc 1",
    startDate: null,
    date: "2026-11-27",
    time: null,
    priority: "normal",
    tag: "",
    done: false,
    doneAt: null,
    updatedAt: NOW,
    ...o,
  };
}

class InMemoryLibsqlMock {
  items = new Map<string, Record<string, unknown>>();
  tombs = new Map<string, number>();
  tags = new Map<string, Record<string, unknown>>();
  meta = new Map<string, string>();

  async execute(stmt: InStatement): Promise<ResultSet> {
    const sql = typeof stmt === "string" ? stmt : stmt.sql;
    const args: InArgs = typeof stmt === "string" ? [] : stmt.args ?? [];
    const params = Array.isArray(args) ? args : [];

    if (sql.includes("FROM items")) {
      return {
        columns: ["id", "title", "start_date", "date", "time", "priority", "tag", "done", "done_at", "updated_at", "locked"],
        columnTypes: [],
        rows: Array.from(this.items.values()) as unknown as ResultSet["rows"],
        rowsAffected: 0,
        lastInsertRowid: undefined,
        toJSON: () => ({}),
      };
    }
    if (sql.includes("FROM item_tombs")) {
      return {
        columns: ["id", "deleted_at"],
        columnTypes: [],
        rows: Array.from(this.tombs.entries()).map(([id, deleted_at]) => ({
          id,
          deleted_at,
        })) as unknown as ResultSet["rows"],
        rowsAffected: 0,
        lastInsertRowid: undefined,
        toJSON: () => ({}),
      };
    }
    if (sql.includes("FROM tags")) {
      return {
        columns: ["tag_key", "name", "color", "updated_at", "deleted_at"],
        columnTypes: [],
        rows: Array.from(this.tags.values()) as unknown as ResultSet["rows"],
        rowsAffected: 0,
        lastInsertRowid: undefined,
        toJSON: () => ({}),
      };
    }
    if (sql.startsWith("DELETE FROM items WHERE id =")) {
      this.items.delete(String(params[0]));
    } else if (sql.startsWith("INSERT INTO items")) {
      const id = String(params[0]);
      this.items.set(id, {
        id,
        title: params[1],
        start_date: params[2],
        date: params[3],
        time: params[4],
        priority: params[5],
        tag: params[6],
        done: params[7],
        done_at: params[8],
        updated_at: params[9],
        locked: params[10],
      });
    } else if (sql.startsWith("DELETE FROM item_tombs WHERE id =")) {
      this.tombs.delete(String(params[0]));
    } else if (sql.startsWith("INSERT INTO item_tombs")) {
      this.tombs.set(String(params[0]), Number(params[1]));
    } else if (sql.startsWith("DELETE FROM tags WHERE tag_key =")) {
      this.tags.delete(String(params[0]));
    } else if (sql.startsWith("INSERT INTO tags")) {
      const key = String(params[0]);
      this.tags.set(key, {
        tag_key: key,
        name: params[1],
        color: params[2],
        updated_at: params[3],
        deleted_at: params[4],
      });
    } else if (sql.startsWith("INSERT INTO sync_meta")) {
      this.meta.set("last_sync_at", String(params[0]));
    }

    return {
      columns: [],
      columnTypes: [],
      rows: [],
      rowsAffected: 1,
      lastInsertRowid: undefined,
      toJSON: () => ({}),
    };
  }

  asClient(): Client {
    const self = this;
    const tx = {
      execute: (s: InStatement) => self.execute(s),
      batch: async (stmts: InStatement[]) => {
        const out: ResultSet[] = [];
        for (const s of stmts) out.push(await self.execute(s));
        return out;
      },
      commit: async () => {},
      rollback: async () => {},
      close: () => {},
      closed: false,
      executeMultiple: async () => {},
    } as unknown as Transaction;

    return {
      execute: (s: InStatement) => self.execute(s),
      transaction: async () => tx,
      batch: async (stmts: InStatement[]) => {
        const out: ResultSet[] = [];
        for (const s of stmts) out.push(await self.execute(s));
        return out;
      },
    } as unknown as Client;
  }
}

function createMockReq(method: string, bodyText?: string): ApiRequest {
  const chunks = bodyText !== undefined ? [Buffer.from(bodyText, "utf8")] : [];
  return {
    method,
    headers: bodyText !== undefined ? { "content-length": String(Buffer.byteLength(bodyText, "utf8")) } : {},
    [Symbol.asyncIterator]: async function* () {
      for (const c of chunks) yield c;
    },
  } as unknown as ApiRequest;
}

function createMockRes(): ApiResponse & { bodyText: () => string; headersMap: Record<string, string> } {
  const headers: Record<string, string> = {};
  let body = "";
  const res = {
    statusCode: 200,
    headersMap: headers,
    bodyText: () => body,
    setHeader(name: string, value: string | number | readonly string[]) {
      headers[name.toLowerCase()] = Array.isArray(value) ? value.join(", ") : String(value);
      return res;
    },
    end(chunk?: unknown) {
      if (typeof chunk === "string" || Buffer.isBuffer(chunk)) body += chunk.toString();
      return res;
    },
  };
  return res as unknown as ApiResponse & { bodyText: () => string; headersMap: Record<string, string> };
}

describe("sync-merge & tag LWW", () => {
  it("mergeTags xử lý xóa và đổi tên nhãn bằng deletedAt vs updatedAt", () => {
    const t0: TagSyncEntry[] = [
      { tagKey: "hoc-tap", name: "Học tập", color: "#58875b", updatedAt: 0, deletedAt: null },
    ];
    const tDeleted: TagSyncEntry[] = [
      { tagKey: "hoc-tap", name: "Học tập", color: "#58875b", updatedAt: 100, deletedAt: 1000 },
    ];
    const merged = mergeTags(t0, tDeleted, 2000);
    expect(merged[0].deletedAt).toBe(1000);

    // Nhãn mẫu updatedAt=0 không ghi đè tombstone của server
    const mergedReverse = mergeTags(tDeleted, t0, 2000);
    expect(mergedReverse[0].deletedAt).toBe(1000);

    // Tạo/sửa lại sau deletedAt -> hồi sinh hợp lệ
    const revived = mergeTags(merged, [
      { tagKey: "hoc-tap", name: "Học tập mới", color: "#123456", updatedAt: 1500, deletedAt: null },
    ], 2000);
    expect(revived[0].deletedAt).toBeNull();
    expect(revived[0].name).toBe("Học tập mới");
  });

  it("mergeFullState dọn chéo item và tombstone + giao hoán", () => {
    const a = makeItem({ id: "a", title: "A", updatedAt: 100 });
    const b = makeItem({ id: "b", title: "B", updatedAt: 100 });
    const bNew = makeItem({ id: "b", title: "B mới", updatedAt: 300 });
    const res = mergeFullState(
      { items: [a, b], tombs: { b: 200 }, tags: [] },
      { items: [bNew], tombs: { a: 150 }, tags: [] },
      500,
    );
    expect(res.items.map((i) => i.id)).toEqual(["b"]);
    expect(res.items[0].title).toBe("B mới");
    expect(res.tombs).toEqual({ a: 150 });
  });
});

describe("api/sync handler", () => {
  it("migrate SQLite cũ đồng thời, rồi POST/GET khóa và mở khóa trên file tạm", async () => {
    const dir = await mkdtemp(join(tmpdir(), "duely-lock-"));
    const url = pathToFileURL(join(dir, "fixture.db")).href;
    const clients = Array.from({ length: 3 }, () => createClient({ url }));
    const [a, b, cold] = clients;
    try {
      await a.execute(`CREATE TABLE items (id TEXT PRIMARY KEY, title TEXT NOT NULL, start_date TEXT,
        date TEXT NOT NULL, time TEXT, priority TEXT NOT NULL DEFAULT 'normal', tag TEXT NOT NULL DEFAULT '',
        done INTEGER NOT NULL DEFAULT 0, done_at INTEGER, updated_at INTEGER NOT NULL)`);
      await a.execute("INSERT INTO items(id,title,date,updated_at) VALUES('old','Cũ','2026-12-01',1)");
      await Promise.all([ensureSchema(a), ensureSchema(b)]);
      await ensureSchema(cold);
      expect((await cold.execute("PRAGMA table_info(items)")).rows.filter(r => r.name === "locked")).toHaveLength(1);
      expect((await cold.execute("SELECT title, locked FROM items WHERE id='old'")).rows[0]).toMatchObject({ title: "Cũ", locked: 0 });
      const handler = createSyncHandler({ getClient: () => cold, now: () => NOW + 3 });
      const request = async (method: string, body?: unknown) => {
        const res = createMockRes();
        await handler(createMockReq(method, JSON.stringify(body)), res);
        expect(res.statusCode).toBe(200);
        return JSON.parse(res.bodyText()).items.find((it: DeadlineItem) => it.id === "i1");
      };
      await request("POST", { items: [makeItem({ locked: true })] });
      expect(await request("GET")).toMatchObject({ done: false, doneAt: null, locked: true });
      await request("POST", { items: [makeItem({ updatedAt: NOW + 1 })] });
      const open = await request("GET");
      expect(open).toMatchObject({ done: false, doneAt: null, updatedAt: NOW + 1 });
      expect(open).not.toHaveProperty("locked");
    } finally {
      clients.forEach(db => db.close());
      await rm(dir, { recursive: true, force: true });
    }
  });
  it("trả 503 not_configured và Cache-Control: no-store khi thiếu cấu hình DB", async () => {
    const handler = createSyncHandler({ getClient: () => null });
    const res = createMockRes();
    await handler(createMockReq("GET"), res);
    expect(res.statusCode).toBe(503);
    expect(res.headersMap["cache-control"]).toBe("no-store");
    expect(JSON.parse(res.bodyText())).toEqual({ error: "not_configured" });
  });

  it("từ chối body vượt quá 512 KB (413) và payload sai kiểu (400)", async () => {
    const db = new InMemoryLibsqlMock();
    const handler = createSyncHandler({
      getClient: () => db.asClient(),
      ensureSchema: async () => {},
    });

    const bigBody = JSON.stringify({ items: [], pad: "x".repeat(520 * 1024) });
    const resBig = createMockRes();
    await handler(createMockReq("POST", bigBody), resBig);
    expect(resBig.statusCode).toBe(413);

    const resBad = createMockRes();
    await handler(createMockReq("POST", JSON.stringify({ items: "not-an-array" })), resBad);
    expect(resBad.statusCode).toBe(400);
  });

  it("POST /api/sync thực hiện merge hai chiều và GET trả lại snapshot đã lưu", async () => {
    const db = new InMemoryLibsqlMock();
    let t = NOW;
    const handler = createSyncHandler({
      getClient: () => db.asClient(),
      ensureSchema: async () => {},
      now: () => t,
    });

    const item1 = makeItem({ id: "t1", title: "Nộp báo cáo", updatedAt: t });
    const tag1: TagSyncEntry = {
      tagKey: "bao-cao",
      name: "Báo cáo",
      color: "#c0622d",
      updatedAt: t,
      deletedAt: null,
    };
    const r1 = createMockRes();
    await handler(createMockReq("POST", JSON.stringify({ items: [item1], tombs: {}, tags: [tag1] })), r1);
    expect(r1.statusCode).toBe(200);
    expect(r1.headersMap["cache-control"]).toBe("no-store");

    // Client thứ hai xóa t1 và thêm t2
    t += 5000;
    const item2 = makeItem({ id: "t2", title: "Họp tuần", updatedAt: t });
    const r2 = createMockRes();
    await handler(
      createMockReq("POST", JSON.stringify({ items: [item2], tombs: { t1: t }, tags: [] })),
      r2,
    );
    expect(r2.statusCode).toBe(200);
    const body2 = JSON.parse(r2.bodyText());
    expect(body2.items.map((i: DeadlineItem) => i.id)).toEqual(["t2"]);
    expect(body2.tombs).toEqual({ t1: t });
    expect(body2.tags.map((x: TagSyncEntry) => x.tagKey)).toEqual(["bao-cao"]);

    const rGet = createMockRes();
    await handler(createMockReq("GET"), rGet);
    expect(rGet.statusCode).toBe(200);
    const bodyGet = JSON.parse(rGet.bodyText());
    expect(bodyGet.items.map((i: DeadlineItem) => i.id)).toEqual(["t2"]);
  });
});

describe("SyncClient", () => {
  it("không gửi sync khi đang readonly (#plan=) và giữ nguyên trạng thái cục bộ", async () => {
    let called = false;
    const client = new SyncClient({
      fetchImpl: async () => {
        called = true;
        return new Response("{}", { status: 200 });
      },
      isReadonly: () => true,
      getSnapshot: () => ({ items: [], tombs: {}, tags: [] }),
      getLastSyncAt: () => 0,
      applyMergedState: () => {},
    });
    const ok = await client.syncNow("manual");
    expect(ok).toBe(false);
    expect(called).toBe(false);
  });

  it("gộp dữ liệu với server, xử lý 503 unconfigured, và giữ pure default seed nếu server đã có tags", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    let localItems: DeadlineItem[] = [makeItem({ id: "loc1", updatedAt: NOW })];
    let localTombs: TombMap = {};
    let localTags: TagSyncEntry[] = seedDefaultSyncTags();
    let lastSyncAt = 0;

    // 1) Server trả 503 not_configured
    const client503 = new SyncClient({
      fetchImpl: async () => new Response(JSON.stringify({ error: "not_configured" }), { status: 503 }),
      isReadonly: () => false,
      getSnapshot: () => ({ items: localItems, tombs: localTombs, tags: localTags }),
      getLastSyncAt: () => lastSyncAt,
      applyMergedState: () => {},
    });
    expect(await client503.syncNow("manual")).toBe(false);
    expect(client503.getStatus().kind).toBe("unconfigured");

    // 2) Server có sẵn 1 việc + 1 nhãn riêng (không có 6 nhãn mẫu)
    const serverItem = makeItem({ id: "srv1", title: "Trên mây", updatedAt: NOW + 1000 });
    const serverTag: TagSyncEntry = {
      tagKey: "cloud",
      name: "Cloud",
      color: "#4d7896",
      updatedAt: NOW + 1000,
      deletedAt: null,
    };
    const clientOk = new SyncClient({
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            items: [localItems[0], serverItem],
            tombs: {},
            tags: [serverTag],
            serverTime: NOW + 2000,
          }),
          { status: 200 },
        ),
      isReadonly: () => false,
      getSnapshot: () => ({ items: localItems, tombs: localTombs, tags: localTags }),
      getLastSyncAt: () => lastSyncAt,
      applyMergedState: (next) => {
        localItems = next.items;
        localTombs = next.tombs;
        localTags = next.tags;
        lastSyncAt = next.serverTime;
      },
    });
    expect(await clientOk.syncNow("manual")).toBe(true);
    expect(clientOk.getStatus().kind).toBe("ok");
    expect(localItems.map((i) => i.id).sort()).toEqual(["loc1", "srv1"]);
    // Server đã có nhãn -> không tự hồi sinh 6 nhãn mẫu nếu server không có
    expect(localTags.map((t) => t.tagKey)).toEqual(["cloud"]);
    vi.unstubAllGlobals();
  });

  it.each(["request", "apply", "seed"] as const)("không báo đã đồng bộ trước lần gửi tiếp theo (%s)", async stage => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { onLine: true });
    try {
      let release!: () => void, entered!: () => void;
      const gate = new Promise<void>(resolve => { release = resolve; });
      const waiting = new Promise<void>(resolve => { entered = resolve; });
      let items = [makeItem()];
      let tags = stage === "seed" ? seedDefaultSyncTags() : [];
      const sent: Array<{ items: DeadlineItem[]; tags: TagSyncEntry[] }> = [];
      const states: string[] = [];
      const client = new SyncClient({
        isReadonly: () => false,
        getSnapshot: () => ({ items, tombs: {}, tags }),
        getLastSyncAt: () => 0,
        fetchImpl: async (_url, init) => {
          const payload = JSON.parse(String(init?.body));
          sent.push(payload);
          if (stage === "request" && sent.length === 1) { entered(); await gate; }
          return new Response(JSON.stringify({ ...payload, serverTime: NOW + sent.length }));
        },
        applyMergedState: async next => {
          items = next.items;
          tags = next.tags;
          if (stage === "apply" && sent.length === 1) { entered(); await gate; }
        },
        onStatusChange: st => states.push(st.kind),
      });
      client.markLocalChange();
      expect(client.getStatus()).toMatchObject({ pending: true, kind: "idle" });
      const first = client.syncNow();
      if (stage !== "seed") {
        await waiting;
        items = [...items, makeItem({ id: "later", title: "Việc mới", updatedAt: NOW + 1 })];
        client.markLocalChange();
        release();
      }
      await first;
      expect(states).not.toContain("ok");
      expect(client.getStatus()).toMatchObject({ pending: true, lastSyncAt: NOW + 1 });
      await vi.advanceTimersByTimeAsync(400);
      expect(sent).toHaveLength(2);
      if (stage === "seed") {
        expect(sent[0].tags).toHaveLength(0);
        expect(sent[1].tags).toHaveLength(seedDefaultSyncTags().length);
      } else {
        expect(sent[0].items.map(it => it.id)).not.toContain("later");
        expect(sent[1].items.map(it => it.id)).toContain("later");
      }
      expect(client.getStatus()).toMatchObject({ pending: false, kind: "ok", lastSyncAt: NOW + 2 });
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("tự động đồng bộ khi cửa sổ nhận focus và khi polling định kỳ lúc tab đang visible", async () => {
    vi.useFakeTimers();
    try {
      const listeners = new Map<string, Array<() => void>>();
      const addListener = (map: Map<string, Array<() => void>>) => (ev: string, fn: () => void) => {
        const arr = map.get(ev) || [];
        arr.push(fn);
        map.set(ev, arr);
      };
      const removeListener = (map: Map<string, Array<() => void>>) => (ev: string, fn: () => void) => {
        map.set(
          ev,
          (map.get(ev) || []).filter((f) => f !== fn),
        );
      };
      const docListeners = new Map<string, Array<() => void>>();
      vi.stubGlobal("navigator", { onLine: true });
      vi.stubGlobal("window", {
        addEventListener: addListener(listeners),
        removeEventListener: removeListener(listeners),
      });
      const docMock = {
        visibilityState: "visible",
        addEventListener: addListener(docListeners),
        removeEventListener: removeListener(docListeners),
      };
      vi.stubGlobal("document", docMock);

      let calls = 0;
      const client = new SyncClient({
        focusThrottleMs: 3000,
        pollIntervalMs: 10000,
        fetchImpl: async () => {
          calls++;
          return new Response(
            JSON.stringify({ items: [], tombs: {}, tags: [], serverTime: Date.now() }),
            { status: 200 },
          );
        },
        isReadonly: () => false,
        getSnapshot: () => ({ items: [], tombs: {}, tags: [] }),
        getLastSyncAt: () => 0,
        applyMergedState: () => {},
      });

      const unbind = client.bindWindowEvents();
      // Chưa đủ 3s sau mốc 0 -> focus kích hoạt lần đầu
      await vi.advanceTimersByTimeAsync(3500);
      for (const fn of listeners.get("focus") || []) fn();
      await Promise.resolve();
      await Promise.resolve();
      expect(calls).toBe(1);

      // Polling sau mốc 10s kể từ lần focus ở 3.5s (tick 15s >= 3.5s + 10s) -> tăng lên 2
      await vi.advanceTimersByTimeAsync(11500);
      expect(calls).toBe(2);

      // Khi tab hidden -> polling không bắn thêm
      docMock.visibilityState = "hidden";
      await vi.advanceTimersByTimeAsync(15000);
      expect(calls).toBe(2);

      unbind();
      expect((listeners.get("focus") || []).length).toBe(0);
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("getDbConfig cho phép file: URL cục bộ không cần token và bắt buộc token với Turso từ xa", () => {
    const prevUrl = process.env.TURSO_DATABASE_URL;
    const prevToken = process.env.TURSO_AUTH_TOKEN;
    try {
      process.env.TURSO_DATABASE_URL = "file:/tmp/duely-test.db";
      delete process.env.TURSO_AUTH_TOKEN;
      expect(getDbConfig()).toEqual({ url: "file:/tmp/duely-test.db" });

      process.env.TURSO_DATABASE_URL = "libsql://demo.turso.io";
      delete process.env.TURSO_AUTH_TOKEN;
      expect(getDbConfig()).toBeNull();

      process.env.TURSO_AUTH_TOKEN = "tok_123";
      expect(getDbConfig()).toEqual({ url: "libsql://demo.turso.io", authToken: "tok_123" });
    } finally {
      if (prevUrl === undefined) delete process.env.TURSO_DATABASE_URL;
      else process.env.TURSO_DATABASE_URL = prevUrl;
      if (prevToken === undefined) delete process.env.TURSO_AUTH_TOKEN;
      else process.env.TURSO_AUTH_TOKEN = prevToken;
    }
  });
});
