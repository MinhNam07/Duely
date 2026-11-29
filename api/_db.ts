import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient, type Client, type Transaction } from "@libsql/client";

export const MAX_SYNC_BYTES = 512 * 1024;

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

export type ApiResponse = ServerResponse;

export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message?: string) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}

let cachedClient: Client | null = null;
let cachedConfigKey = "";
const schemaReady = new WeakMap<Client, Promise<void>>();

export function getDbConfig(): { url: string; authToken?: string } | null {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url) return null;
  // Cho phép URL SQLite cục bộ (file:...) khi chạy thử nghiệm mà không cần token đám mây.
  if (!url.startsWith("file:") && !authToken) return null;
  return authToken ? { url, authToken } : { url };
}

export function getDbClient(): Client | null {
  const cfg = getDbConfig();
  if (!cfg) return null;
  const key = cfg.url + "|" + (cfg.authToken || "");
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = createClient(cfg);
    cachedConfigKey = key;
  }
  return cachedClient;
}

export async function ensureSchema(db: Client): Promise<void> {
  let ready = schemaReady.get(db);
  if (!ready) {
    ready = (async () => {
      if (db.protocol === "file") {
        await db.execute("PRAGMA journal_mode = WAL");
        await db.execute("PRAGMA busy_timeout = 3000");
      }
      await withWriteTxRetry(db, async tx => {
        await tx.batch([
          `CREATE TABLE IF NOT EXISTS items (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            start_date TEXT,
            date TEXT NOT NULL,
            time TEXT,
            priority TEXT NOT NULL DEFAULT 'normal',
            tag TEXT NOT NULL DEFAULT '',
            done INTEGER NOT NULL DEFAULT 0,
            done_at INTEGER,
            locked INTEGER NOT NULL DEFAULT 0,
            updated_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS item_tombs (
            id TEXT PRIMARY KEY,
            deleted_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS tags (
            tag_key TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            color TEXT NOT NULL,
            updated_at INTEGER NOT NULL,
            deleted_at INTEGER
          )`,
          `CREATE TABLE IF NOT EXISTS sync_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          )`,
        ]);
        const columns = await tx.execute("PRAGMA table_info(items)");
        if (!columns.rows.some(row => row.name === "locked")) {
          await tx.execute("ALTER TABLE items ADD COLUMN locked INTEGER NOT NULL DEFAULT 0");
        }
      });
    })().catch(err => {
      schemaReady.delete(db);
      throw err;
    });
    schemaReady.set(db, ready);
  }
  return ready;
}

function isBusyError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const msg = "message" in err ? String(err.message ?? "").toUpperCase() : "";
  const code = "code" in err ? String(err.code ?? "").toUpperCase() : "";
  return msg.includes("SQLITE_BUSY") || code.includes("SQLITE_BUSY") || msg.includes("DATABASE IS LOCKED");
}

// Chạy read-merge-write trong transaction("write"), thử lại ngắn nếu gặp SQLITE_BUSY.
export async function withWriteTxRetry<T>(
  db: Client,
  fn: (tx: Transaction) => Promise<T>,
  maxAttempts = 5,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let tx: Transaction | null = null;
    try {
      tx = await db.transaction("write");
      const result = await fn(tx);
      await tx.commit();
      return result;
    } catch (err) {
      lastErr = err;
      if (tx) {
        try {
          await tx.rollback();
        } catch {
          /* transaction có thể đã tự đóng */
        }
      }
      if (!isBusyError(err) || attempt === maxAttempts) throw err;
      await new Promise(resolve => setTimeout(resolve, 30 * attempt + Math.floor(Math.random() * 25)));
    } finally {
      tx?.close();
    }
  }
  throw lastErr;
}

export function sendJson(res: ApiResponse, status: number, data: unknown, extraHeaders?: Record<string, string>): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  }
  res.end(JSON.stringify(data));
}

export async function readJsonBody(req: ApiRequest, maxBytes = MAX_SYNC_BYTES): Promise<Record<string, unknown>> {
  const clRaw = req.headers?.["content-length"];
  if (typeof clRaw === "string" && /^\d+$/.test(clRaw.trim())) {
    if (Number(clRaw.trim()) > maxBytes) {
      throw new HttpError(413, "payload_too_large");
    }
  }

  let parsed: unknown;
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > maxBytes) {
        throw new HttpError(413, "payload_too_large");
      }
      try {
        parsed = JSON.parse(req.body);
      } catch {
        throw new HttpError(400, "invalid_json");
      }
    } else if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > maxBytes) {
        throw new HttpError(413, "payload_too_large");
      }
      try {
        parsed = JSON.parse(req.body.toString("utf8"));
      } catch {
        throw new HttpError(400, "invalid_json");
      }
    } else {
      const encoded = JSON.stringify(req.body);
      if (Buffer.byteLength(encoded, "utf8") > maxBytes) {
        throw new HttpError(413, "payload_too_large");
      }
      parsed = req.body;
    }
  } else {
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      total += buf.byteLength;
      if (total > maxBytes) {
        throw new HttpError(413, "payload_too_large");
      }
      chunks.push(buf);
    }
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    if (!raw) throw new HttpError(400, "invalid_json");
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "invalid_json");
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "invalid_payload");
  }
  return parsed as Record<string, unknown>;
}
