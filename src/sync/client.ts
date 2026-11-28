import { DEFAULT_TAGS, cleanSyncTags, cleanTombs, cleanV2, tagKey } from "../../shared/logic";
import { mergeFullState } from "../../shared/sync-merge";
import type { DeadlineItem, SyncPayload, SyncResponse, SyncStatusKind, TagSyncEntry, TombMap } from "../../shared/types";

export interface SyncStatusInfo {
  kind: SyncStatusKind;
  text: string;
  pending: boolean;
  lastSyncAt: number;
}

export interface SyncSnapshot {
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
}

export interface SyncClientOptions {
  endpoint?: string;
  debounceMs?: number;
  visibilityThrottleMs?: number;
  focusThrottleMs?: number;
  pollIntervalMs?: number;
  fetchImpl?: typeof fetch;
  isReadonly: () => boolean;
  getSnapshot: () => SyncSnapshot;
  getLastSyncAt: () => number;
  applyMergedState: (next: SyncSnapshot & { serverTime: number; clockOffset: number }) => Promise<void> | void;
  onStatusChange?: (status: SyncStatusInfo) => void;
}

const DEFAULT_TAG_KEYS = new Set(DEFAULT_TAGS.map(t => tagKey(t.name)));

function isPureDefaultSeed(tags: TagSyncEntry[]): boolean {
  if (tags.length !== DEFAULT_TAGS.length) return false;
  return tags.every(t => DEFAULT_TAG_KEYS.has(t.tagKey) && t.updatedAt === 0 && !t.deletedAt);
}

function formatSyncTime(ts: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export class SyncClient {
  private readonly endpoint: string;
  private readonly debounceMs: number;
  private readonly visibilityThrottleMs: number;
  private readonly focusThrottleMs: number;
  private readonly pollIntervalMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly opts: SyncClientOptions;

  private revision = 0;
  private inFlight: Promise<boolean> | null = null;
  private rerunRequested = false;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastAttemptAt = 0;
  private status: SyncStatusInfo;
  private unmounted = false;

  constructor(opts: SyncClientOptions) {
    this.opts = opts;
    this.endpoint = opts.endpoint ?? "/api/sync";
    this.debounceMs = opts.debounceMs ?? 1500;
    this.visibilityThrottleMs = opts.visibilityThrottleMs ?? 15000;
    this.focusThrottleMs = opts.focusThrottleMs ?? 3000;
    this.pollIntervalMs = opts.pollIntervalMs ?? 15000;
    this.fetchImpl = opts.fetchImpl ?? fetch.bind(globalThis);
    const lastSyncAt = opts.getLastSyncAt();
    this.status = {
      kind: navigator.onLine ? "idle" : "offline",
      text: !navigator.onLine
        ? "Ngoại tuyến"
        : lastSyncAt
          ? `Đã đồng bộ lúc ${formatSyncTime(lastSyncAt)}`
          : "Chưa đồng bộ",
      pending: false,
      lastSyncAt,
    };
  }

  getStatus(): SyncStatusInfo {
    return { ...this.status };
  }

  private setStatus(kind: SyncStatusKind, text: string, lastSyncAt = this.status.lastSyncAt, pending = this.status.pending): void {
    this.status = { kind, text, lastSyncAt, pending };
    this.opts.onStatusChange?.(this.getStatus());
  }

  markLocalChange(): void {
    if (this.opts.isReadonly() || this.unmounted) return;
    this.revision++;
    const { kind, text, lastSyncAt } = this.status;
    if (this.inFlight && (kind === "ok" || kind === "idle")) this.setStatus("syncing", "Đang đồng bộ…", lastSyncAt, true);
    else if (kind === "ok" || kind === "idle") this.setStatus("idle", "Chờ đồng bộ", lastSyncAt, true);
    else this.setStatus(kind, text, lastSyncAt, true);
    this.scheduleSync();
  }

  scheduleSync(delayMs = this.debounceMs): void {
    if (this.opts.isReadonly() || this.unmounted) return;
    if (this.debounceTimer !== null) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.syncNow("auto");
    }, delayMs);
  }

  bindWindowEvents(): () => void {
    const onOnline = () => {
      if (!this.opts.isReadonly()) void this.syncNow("auto");
    };
    const onOffline = () => {
      this.setStatus("offline", "Ngoại tuyến");
    };
    const onVisibility = () => {
      if (document.visibilityState !== "visible" || this.opts.isReadonly()) return;
      if (this.status.kind === "unconfigured") return;
      if (Date.now() - this.lastAttemptAt >= this.visibilityThrottleMs) {
        void this.syncNow("auto");
      }
    };
    const onFocus = () => {
      if (this.opts.isReadonly() || this.unmounted) return;
      if (this.status.kind === "unconfigured") return;
      if (Date.now() - this.lastAttemptAt >= this.focusThrottleMs) {
        void this.syncNow("auto");
      }
    };
    if (this.pollIntervalMs > 0) {
      this.pollTimer = setInterval(() => {
        if (this.unmounted || this.opts.isReadonly()) return;
        if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
        if (typeof navigator !== "undefined" && navigator.onLine === false) return;
        if (this.status.kind === "unconfigured" || this.inFlight) return;
        if (Date.now() - this.lastAttemptAt >= this.pollIntervalMs) {
          void this.syncNow("auto");
        }
      }, Math.min(this.pollIntervalMs, 5000));
    }
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      this.unmounted = true;
      if (this.debounceTimer !== null) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }
      if (this.pollTimer !== null) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }

  async syncNow(trigger: "auto" | "manual" = "manual"): Promise<boolean> {
    if (this.opts.isReadonly() || this.unmounted) return false;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      this.setStatus("offline", "Ngoại tuyến");
      return false;
    }
    if (this.inFlight) {
      if (trigger === "manual") this.rerunRequested = true;
      return this.inFlight;
    }

    this.lastAttemptAt = Date.now();
    if (trigger === "manual" || this.status.kind !== "ok") {
      this.setStatus("syncing", "Đang đồng bộ…");
    }

    const run = async (): Promise<boolean> => {
      try {
        const startRevision = this.revision;
        const snap = this.opts.getSnapshot();
        const payload: SyncPayload = {
          items: snap.items,
          tombs: snap.tombs,
          // Nhãn mẫu updatedAt=0 chưa qua chỉnh sửa không được gửi lên để tránh hồi sinh nhãn nếu server đã có bộ nhãn riêng
          tags: isPureDefaultSeed(snap.tags) ? [] : snap.tags,
          clientTime: Date.now(),
        };

        const res = await this.fetchImpl(this.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.status === 503) {
          let errCode = "";
          try {
            const j = (await res.json()) as { error?: string };
            errCode = j.error || "";
          } catch {
            errCode = "";
          }
          if (errCode === "not_configured") {
            this.setStatus(
              "unconfigured",
              trigger === "manual" ? "Chưa cấu hình đồng bộ đám mây (Turso)" : "Đồng bộ đám mây chưa bật",
            );
            return false;
          }
        }

        if (!res.ok) {
          this.setStatus("error", `Lỗi đồng bộ (HTTP ${res.status})`);
          return false;
        }

        const data = (await res.json()) as SyncResponse;
        const serverTime = Number(data.serverTime) || Date.now();
        const clockOffset = serverTime - Date.now();
        const serverItems = cleanV2({ version: 2, items: data.items }, serverTime).items;
        const serverTombs = cleanTombs(data.tombs, serverTime);
        const serverTags = cleanSyncTags(data.tags, serverTime);

        const latestSnap = this.opts.getSnapshot();

        const pureSeedNow = isPureDefaultSeed(latestSnap.tags);
        // Hợp nhất lại với state mới nhất nếu người dùng sửa ngay khi request đang bay
        const merged = mergeFullState(
          { items: latestSnap.items, tombs: latestSnap.tombs, tags: pureSeedNow ? [] : latestSnap.tags },
          { items: serverItems, tombs: serverTombs, tags: serverTags },
          serverTime,
        );

        let finalTags = merged.tags;
        let shouldPushSeed = false;

        // Nếu server hoàn toàn trống tags và máy này chỉ đang giữ 6 nhãn mẫu updatedAt=0 -> nâng lên để đẩy lên server lần đầu
        if (serverTags.length === 0 && pureSeedNow) {
          finalTags = latestSnap.tags.map(t => ({ ...t, updatedAt: serverTime }));
          shouldPushSeed = true;
        }

        await this.opts.applyMergedState({
          items: merged.items,
          tombs: merged.tombs,
          tags: finalTags,
          serverTime,
          clockOffset,
        });

        // Persistence may have yielded to another edit after we merged the snapshot.
        if (this.revision !== startRevision || shouldPushSeed) {
          this.setStatus("idle", "Chờ đồng bộ", serverTime, true);
          this.scheduleSync(400);
        } else {
          this.setStatus("ok", `Đã đồng bộ lúc ${formatSyncTime(serverTime)}`, serverTime, false);
        }
        return true;
      } catch {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          this.setStatus("offline", "Ngoại tuyến");
        } else {
          this.setStatus("error", "Không kết nối được máy chủ đồng bộ");
        }
        return false;
      } finally {
        this.inFlight = null;
        if (this.rerunRequested) {
          this.rerunRequested = false;
          this.scheduleSync(200);
        }
      }
    };

    this.inFlight = run();
    return this.inFlight;
  }
}
