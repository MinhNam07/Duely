import type { Client } from "@libsql/client";
import { ensureSchema, getDbClient, sendJson, type ApiRequest, type ApiResponse } from "./_db.js";

export interface HealthDeps {
  getClient?: () => Client | null;
  ensureSchema?: (db: Client) => Promise<void>;
}

export function createHealthHandler(deps: HealthDeps = {}) {
  const resolveClient = deps.getClient ?? getDbClient;
  const initSchema = deps.ensureSchema ?? ensureSchema;

  return async function healthHandler(req: ApiRequest, res: ApiResponse): Promise<void> {
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "method_not_allowed" }, { Allow: "GET" });
      return;
    }

    const db = resolveClient();
    if (!db) {
      sendJson(res, 503, { ok: false, error: "not_configured" });
      return;
    }

    try {
      await initSchema(db);
      await db.execute("SELECT 1 AS ok");
      sendJson(res, 200, { ok: true, serverTime: Date.now() });
    } catch (err) {
      console.error("[api/health]", err);
      sendJson(res, 500, { ok: false, error: "db_error" });
    }
  };
}

export default createHealthHandler();
