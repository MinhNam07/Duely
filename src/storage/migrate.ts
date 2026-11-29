import {
  DEFAULT_TAGS,
  LEGACY_V1,
  STORE_TAGS,
  STORE_V2,
  cleanTags,
  cleanTombs,
  cleanV2,
  mergeItems,
  migrateV1,
  seedDefaultSyncTags,
  tagKey,
} from "../../shared/logic";
import { mergeTags } from "../../shared/sync-merge";
import type { DeadlineItem, LocalMeta, TagItem, TagSyncEntry, TombMap } from "../../shared/types";
import { META_STORAGE_KEY, loadIdbState, readLegacyKv, saveAllToIdb } from "./idb";

export interface MigrationResult {
  dbAvailable: boolean;
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
  meta: LocalMeta;
  migrated: boolean;
  note: [string, boolean] | null;
}

const DEFAULT_TAG_BY_KEY = new Map(DEFAULT_TAGS.map(t => [tagKey(t.name), t]));

function parseJsonSafe(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readLocalStorageSafe(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function extractLegacyItemsSource(src: unknown, now: number): { items: DeadlineItem[]; tombs: TombMap; savedAt: number; skipped: number } | null {
  if (!src || typeof src !== "object") return null;
  const obj = src as { items?: unknown; tombs?: unknown; savedAt?: unknown };
  if (!Array.isArray(obj.items)) return null;
  const cleaned = cleanV2(obj, now);
  return {
    items: cleaned.items,
    tombs: cleanTombs(obj.tombs, now),
    savedAt: Number(obj.savedAt) || 0,
    skipped: cleaned.skipped,
  };
}

function legacyTagsToSyncEntries(rawTags: TagItem[], savedAt: number, fallbackNow: number): TagSyncEntry[] {
  const out: TagSyncEntry[] = [];
  for (const t of rawTags) {
    const k = tagKey(t.name);
    if (!k) continue;
    const def = DEFAULT_TAG_BY_KEY.get(k);
    // Nhãn mẫu giữ nguyên tên & màu -> updatedAt = 0 để không ghi đè thay đổi đã xóa/đổi màu trên server
    const isUntouchedDefault = !!def && def.name === t.name && def.color.toLowerCase() === t.color.toLowerCase();
    out.push({
      tagKey: k,
      name: t.name,
      color: t.color,
      updatedAt: isUntouchedDefault ? 0 : savedAt > 0 ? savedAt : fallbackNow,
      deletedAt: null,
    });
  }
  return out;
}

function extractLegacyTagsSource(src: unknown, fallbackNow: number): { tags: TagSyncEntry[]; savedAt: number } | null {
  if (!src || typeof src !== "object") return null;
  const obj = src as { tags?: unknown; savedAt?: unknown };
  if (!Array.isArray(obj.tags)) return null;
  const cleaned = cleanTags(obj.tags);
  const savedAt = Number(obj.savedAt) || 0;
  return {
    tags: legacyTagsToSyncEntries(cleaned, savedAt, fallbackNow),
    savedAt,
  };
}

function extractMetaFields(src: unknown): { lastBackupAt: number; nudgedAt: number } {
  if (!src || typeof src !== "object") return { lastBackupAt: 0, nudgedAt: 0 };
  const obj = src as { lastBackupAt?: unknown; nudgedAt?: unknown };
  return {
    lastBackupAt: Number(obj.lastBackupAt) || 0,
    nudgedAt: Number(obj.nudgedAt) || 0,
  };
}

/**
 * Chuyển dữ liệu một lần (idempotent) từ localStorage & IDB v1 ("kv") sang IDB v2.
 * Không xóa calendar.theme; giữ lại kv khi upgrade để đọc an toàn ngoài upgrade transaction.
 */
export async function migrateIfNeeded(now = Date.now()): Promise<MigrationResult> {
  const { dbAvailable, state } = await loadIdbState();

  if (state.meta.migratedToIdbV2) {
    let tags = state.tags;
    // Nếu kho nhãn hoàn toàn trống (chưa có nhãn hoạt động lẫn tombstone) -> seed nhãn mẫu updatedAt=0
    if (tags.length === 0) {
      tags = seedDefaultSyncTags();
      if (dbAvailable) {
        await saveAllToIdb({ ...state, tags }, state);
      }
    }
    return {
      dbAvailable,
      items: state.items,
      tombs: state.tombs,
      tags,
      meta: state.meta,
      migrated: false,
      note: null,
    };
  }

  const lsV2 = extractLegacyItemsSource(parseJsonSafe(readLocalStorageSafe(STORE_V2)), now);
  const lsV1Raw = !lsV2 ? parseJsonSafe(readLocalStorageSafe(LEGACY_V1)) : null;
  const lsV1 = lsV1Raw ? migrateV1(lsV1Raw, now) : null;
  const lsTags = extractLegacyTagsSource(parseJsonSafe(readLocalStorageSafe(STORE_TAGS)), now);
  const lsMeta = extractMetaFields(parseJsonSafe(readLocalStorageSafe(META_STORAGE_KEY)));

  const kv = await readLegacyKv();
  const kvV2 = kv ? extractLegacyItemsSource(kv.deadlines, now) : null;
  const kvTags = kv ? extractLegacyTagsSource(kv.tags, now) : null;
  const kvMeta = kv ? extractMetaFields(kv.meta) : { lastBackupAt: 0, nudgedAt: 0 };

  let mergedItems = state.items;
  let mergedTombs = state.tombs;
  let note: [string, boolean] | null = null;

  const itemSources: Array<{ items: DeadlineItem[]; tombs: TombMap; savedAt: number }> = [];
  if (lsV2) itemSources.push(lsV2);
  if (kvV2) itemSources.push(kvV2);
  if (!lsV2 && !kvV2 && lsV1 && lsV1.items.length > 0) {
    itemSources.push({ items: lsV1.items, tombs: {}, savedAt: now });
    note = lsV1.skipped
      ? [`Đã chuyển ${lsV1.items.length} ghi chú cũ; bỏ qua ${lsV1.skipped} mục vượt giới hạn.`, true]
      : [`Đã chuyển ${lsV1.items.length} ghi chú cũ.`, false];
  }

  // Sắp xếp nguồn cũ -> mới để tie-break ưu tiên nguồn mới hơn khi cùng updatedAt
  itemSources.sort((a, b) => a.savedAt - b.savedAt);
  for (const src of itemSources) {
    const m = mergeItems(mergedItems, src.items, mergedTombs, src.tombs);
    mergedItems = m.items;
    mergedTombs = m.tombs;
  }

  // Gộp nhãn từ IDB v2 + localStorage + IDB v1 kv
  let mergedTags: TagSyncEntry[] = state.tags;
  const tagSources = [lsTags, kvTags].filter((s): s is { tags: TagSyncEntry[]; savedAt: number } => s !== null);
  tagSources.sort((a, b) => a.savedAt - b.savedAt);
  for (const src of tagSources) {
    mergedTags = mergeTags(mergedTags, src.tags);
  }
  if (mergedTags.length === 0 && !lsTags && !kvTags) {
    mergedTags = seedDefaultSyncTags();
  }

  const mergedMeta: LocalMeta = {
    ...state.meta,
    lastBackupAt: Math.max(Number(state.meta.lastBackupAt) || 0, lsMeta.lastBackupAt, kvMeta.lastBackupAt) || undefined,
    nudgedAt: Math.max(Number(state.meta.nudgedAt) || 0, lsMeta.nudgedAt, kvMeta.nudgedAt) || undefined,
    lastExportAt: state.meta.lastExportAt,
    migratedToIdbV2: true,
  };

  await saveAllToIdb({
    items: mergedItems,
    tombs: mergedTombs,
    tags: mergedTags,
    meta: mergedMeta,
  }, state);

  if (!note && mergedItems.length > 0 && itemSources.length > 0 && state.items.length === 0) {
    note = [`Đã chuyển ${mergedItems.length} deadline sang kho lưu trữ mới.`, false];
  }

  return {
    dbAvailable,
    items: mergedItems,
    tombs: mergedTombs,
    tags: mergedTags,
    meta: mergedMeta,
    migrated: true,
    note,
  };
}
