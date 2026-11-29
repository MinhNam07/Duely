import type { Client, InStatement, ResultSet, Transaction } from "@libsql/client";
import { cleanSyncTags, cleanTombs, cleanV2 } from "../shared/logic.js";
import { mergeFullState } from "../shared/sync-merge.js";
import type { DeadlineItem, TagSyncEntry, TombMap } from "../shared/types.js";
import {
  HttpError,
  MAX_SYNC_BYTES,
  ensureSchema,
  getDbClient,
  readJsonBody,
  sendJson,
  withWriteTxRetry,
  type ApiRequest,
  type ApiResponse,
} from "./_db.js";

export interface SyncDeps {
  getClient?: () => Client | null;
  ensureSchema?: (db: Client) => Promise<void>;
  now?: () => number;
}

type QueryRunner = Pick<Client, "execute"> | Pick<Transaction, "execute">;

function rowToItem(row: Record<string, unknown>): DeadlineItem {
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? ""),
    startDate: row.start_date == null ? null : String(row.start_date),
    date: String(row.date ?? ""),
    time: row.time == null ? null : String(row.time),
    priority: row.priority === "urgent" ? "urgent" : "normal",
    tag: String(row.tag ?? ""),
    done: Number(row.done) === 1,
    doneAt: row.done_at == null ? null : Number(row.done_at),
    ...(Number(row.locked) === 1 && Number(row.done) !== 1 ? { locked: true as const } : {}),
    updatedAt: Number(row.updated_at ?? 0),
  };
}

function rowToTag(row: Record<string, unknown>): TagSyncEntry {
  return {
    tagKey: String(row.tag_key ?? ""),
    name: String(row.name ?? ""),
    color: String(row.color ?? "#7a7872"),
    updatedAt: Number(row.updated_at ?? 0),
    deletedAt: row.deleted_at == null ? null : Number(row.deleted_at),
  };
}

function sameItem(a: DeadlineItem, b: DeadlineItem): boolean {
  return (
    a.id === b.id &&
    a.title === b.title &&
    a.startDate === b.startDate &&
    a.date === b.date &&
    a.time === b.time &&
    a.priority === b.priority &&
    a.tag === b.tag &&
    a.done === b.done &&
    a.locked === b.locked &&
    a.doneAt === b.doneAt &&
    a.updatedAt === b.updatedAt
  );
}

function sameTag(a: TagSyncEntry, b: TagSyncEntry): boolean {
  return (
    a.tagKey === b.tagKey &&
    a.name === b.name &&
    a.color === b.color &&
    a.updatedAt === b.updatedAt &&
    a.deletedAt === b.deletedAt
  );
}

async function readSnapshot(runner: QueryRunner, now: number): Promise<{
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
}> {
  const [itemRs, tombRs, tagRs]: [ResultSet, ResultSet, ResultSet] = await Promise.all([
    runner.execute(
      "SELECT id, title, start_date, date, time, priority, tag, done, done_at, updated_at, locked FROM items",
    ),
    runner.execute("SELECT id, deleted_at FROM item_tombs"),
    runner.execute("SELECT tag_key, name, color, updated_at, deleted_at FROM tags"),
  ]);

  const rawItems = itemRs.rows.map(r => rowToItem(r as unknown as Record<string, unknown>));
  const rawTombs: TombMap = {};
  for (const r of tombRs.rows) {
    const rec = r as unknown as Record<string, unknown>;
    const id = String(rec.id ?? "");
    const deletedAt = Number(rec.deleted_at);
    if (id && Number.isFinite(deletedAt)) rawTombs[id] = deletedAt;
  }
  const rawTags = tagRs.rows.map(r => rowToTag(r as unknown as Record<string, unknown>));

  return {
    items: cleanV2(rawItems, now).items,
    tombs: cleanTombs(rawTombs, now),
    tags: cleanSyncTags(rawTags, now),
  };
}

function validateIncomingShape(body: Record<string, unknown>): void {
  if (body.items !== undefined && !Array.isArray(body.items)) {
    throw new HttpError(400, "invalid_payload");
  }
  if (body.tombs !== undefined && (!body.tombs || typeof body.tombs !== "object" || Array.isArray(body.tombs))) {
    throw new HttpError(400, "invalid_payload");
  }
  if (body.tags !== undefined && !Array.isArray(body.tags)) {
    throw new HttpError(400, "invalid_payload");
  }
}

export function createSyncHandler(deps: SyncDeps = {}) {
  const resolveClient = deps.getClient ?? getDbClient;
  const initSchema = deps.ensureSchema ?? ensureSchema;
  const nowFn = deps.now ?? Date.now;

  return async function syncHandler(req: ApiRequest, res: ApiResponse): Promise<void> {
    if (req.method !== "GET" && req.method !== "POST") {
      sendJson(res, 405, { error: "method_not_allowed" }, { Allow: "GET, POST" });
      return;
    }

    const db = resolveClient();
    if (!db) {
      sendJson(res, 503, { error: "not_configured" });
      return;
    }

    try {
      await initSchema(db);

      if (req.method === "GET") {
        const now = nowFn();
        const snap = await readSnapshot(db, now);
        // Dọn chéo ở response nếu bảng có trạng thái cũ không khớp.
        const merged = mergeFullState(snap, { items: [], tombs: {}, tags: [] }, now);
        sendJson(res, 200, {
          items: merged.items,
          tombs: merged.tombs,
          tags: merged.tags,
          serverTime: now,
        });
        return;
      }

      const body = await readJsonBody(req, MAX_SYNC_BYTES);
      validateIncomingShape(body);

      const now = nowFn();
      const result = await withWriteTxRetry(db, async tx => {
        const current = await readSnapshot(tx, now);
        const merged = mergeFullState(
          current,
          {
            items: body.items ?? [],
            tombs: body.tombs ?? {},
            tags: body.tags ?? [],
          },
          now,
        );

        const stmts: InStatement[] = [];
        const prevItems = new Map(current.items.map(it => [it.id, it]));
        const nextItemIds = new Set(merged.items.map(it => it.id));

        for (const id of prevItems.keys()) {
          if (!nextItemIds.has(id)) {
            stmts.push({ sql: "DELETE FROM items WHERE id = ?", args: [id] });
          }
        }
        for (const it of merged.items) {
          const prev = prevItems.get(it.id);
          if (!prev || !sameItem(prev, it)) {
            stmts.push({
              sql: `INSERT INTO items (id, title, start_date, date, time, priority, tag, done, done_at, updated_at, locked)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                      title = excluded.title,
                      start_date = excluded.start_date,
                      date = excluded.date,
                      time = excluded.time,
                      priority = excluded.priority,
                      tag = excluded.tag,
                      done = excluded.done,
                      done_at = excluded.done_at,
                      locked = excluded.locked,
                      updated_at = excluded.updated_at`,
              args: [
                it.id,
                it.title,
                it.startDate,
                it.date,
                it.time,
                it.priority,
                it.tag,
                it.done ? 1 : 0,
                it.doneAt,
                it.updatedAt,
                it.locked ? 1 : 0,
              ],
            });
          }
          // Dọn chéo tuyệt đối: item thắng thì xóa khỏi item_tombs.
          if (current.tombs[it.id] !== undefined) {
            stmts.push({ sql: "DELETE FROM item_tombs WHERE id = ?", args: [it.id] });
          }
        }

        for (const id of Object.keys(current.tombs)) {
          if (merged.tombs[id] === undefined) {
            stmts.push({ sql: "DELETE FROM item_tombs WHERE id = ?", args: [id] });
          }
        }
        for (const [id, deletedAt] of Object.entries(merged.tombs)) {
          if (current.tombs[id] !== deletedAt) {
            stmts.push({
              sql: `INSERT INTO item_tombs (id, deleted_at)
                    VALUES (?, ?)
                    ON CONFLICT(id) DO UPDATE SET deleted_at = excluded.deleted_at`,
              args: [id, deletedAt],
            });
          }
        }

        const prevTags = new Map(current.tags.map(t => [t.tagKey, t]));
        const nextTagKeys = new Set(merged.tags.map(t => t.tagKey));
        for (const k of prevTags.keys()) {
          if (!nextTagKeys.has(k)) {
            stmts.push({ sql: "DELETE FROM tags WHERE tag_key = ?", args: [k] });
          }
        }
        for (const t of merged.tags) {
          const prev = prevTags.get(t.tagKey);
          if (!prev || !sameTag(prev, t)) {
            stmts.push({
              sql: `INSERT INTO tags (tag_key, name, color, updated_at, deleted_at)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(tag_key) DO UPDATE SET
                      name = excluded.name,
                      color = excluded.color,
                      updated_at = excluded.updated_at,
                      deleted_at = excluded.deleted_at`,
              args: [t.tagKey, t.name, t.color, t.updatedAt, t.deletedAt],
            });
          }
        }

        if (stmts.length > 0) {
          stmts.push({
            sql: `INSERT INTO sync_meta (key, value) VALUES ('last_sync_at', ?)
                  ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
            args: [String(now)],
          });
          await tx.batch(stmts);
        }

        return merged;
      });

      sendJson(res, 200, {
        items: result.items,
        tombs: result.tombs,
        tags: result.tags,
        serverTime: now,
      });
    } catch (err) {
      if (err instanceof HttpError) {
        sendJson(res, err.status, { error: err.code });
        return;
      }
      console.error("[api/sync]", err);
      sendJson(res, 500, { error: "sync_failed" });
    }
  };
}

export default createSyncHandler();
