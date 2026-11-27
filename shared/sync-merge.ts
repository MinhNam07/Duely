import {
  MAX_ITEMS,
  MAX_TAGS,
  MAX_TOMBS,
  TOMB_TTL,
  cleanSyncTags,
  cleanTombs,
  cleanV2,
  mergeItems,
} from "./logic";
import type { DeadlineItem, TagSyncEntry, TombMap } from "./types";

export interface SyncStateSnapshot {
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
}

export interface MergedFullState extends SyncStateSnapshot {
  stats: {
    added: number;
    updated: number;
    same: number;
    removed: number;
  };
}

// Gộp 2 danh sách TagSyncEntry theo quy tắc LWW: so updatedAt vs deletedAt trên từng tagKey.
export function mergeTags(
  local: TagSyncEntry[],
  incoming: TagSyncEntry[],
  now = Date.now(),
): TagSyncEntry[] {
  const map = new Map<string, TagSyncEntry>();

  const apply = (entry: TagSyncEntry): void => {
    const prev = map.get(entry.tagKey);
    if (!prev) {
      map.set(entry.tagKey, { ...entry });
      return;
    }
    // Chọn name/color theo bản có updatedAt lớn hơn (giữ thứ tự xuất hiện ổn định).
    const winner = entry.updatedAt > prev.updatedAt ? entry : prev;
    const maxUpdated = Math.max(prev.updatedAt, entry.updatedAt);
    const maxDeleted =
      prev.deletedAt === null && entry.deletedAt === null
        ? null
        : Math.max(prev.deletedAt ?? -1, entry.deletedAt ?? -1);
    const isAlive = maxDeleted === null || maxUpdated > maxDeleted;
    map.set(entry.tagKey, {
      tagKey: entry.tagKey,
      name: winner.name || prev.name || entry.name,
      color: winner.color || prev.color || entry.color,
      updatedAt: maxUpdated,
      deletedAt: isAlive ? null : maxDeleted,
    });
  };

  for (const t of local) apply(t);
  for (const t of incoming) apply(t);

  const active: TagSyncEntry[] = [];
  const tombs: TagSyncEntry[] = [];
  for (const e of map.values()) {
    if (e.deletedAt === null) {
      if (!e.name) continue;
      active.push(e);
    } else {
      if (e.deletedAt > now + 864e5 || now - e.deletedAt > TOMB_TTL) continue;
      tombs.push(e);
    }
  }

  // Giới hạn MAX_TAGS nhãn đang hoạt động (ưu tiên các nhãn mới sửa nhất nếu vượt ngưỡng).
  let keptActive = active;
  if (active.length > MAX_TAGS) {
    const newest = active
      .map((e, idx) => ({ e, idx }))
      .sort((a, b) => b.e.updatedAt - a.e.updatedAt || a.idx - b.idx)
      .slice(0, MAX_TAGS)
      .sort((a, b) => a.idx - b.idx);
    keptActive = newest.map(x => x.e);
  }

  tombs.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  return [...keptActive, ...tombs.slice(0, MAX_TOMBS)];
}

// Gộp toàn bộ trạng thái (items, tombs, tags) hai chiều, dọn chéo và lọc quá hạn tombstone.
export function mergeFullState(
  local: { items: unknown; tombs: unknown; tags: unknown },
  incoming: { items: unknown; tombs: unknown; tags: unknown },
  now = Date.now(),
): MergedFullState {
  const localTombs = cleanTombs(local.tombs, now);
  const incTombs = cleanTombs(incoming.tombs, now);
  const localItems = cleanV2(local.items, now).items;
  const incItems = cleanV2(incoming.items, now).items;

  const merged = mergeItems(localItems, incItems, localTombs, incTombs);
  let items = merged.items;
  if (items.length > MAX_ITEMS) {
    items = items
      .slice()
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_ITEMS);
  }
  const tombs = cleanTombs(merged.tombs, now);
  for (const it of items) delete tombs[it.id];

  const localTags = cleanSyncTags(local.tags, now);
  const incTags = cleanSyncTags(incoming.tags, now);
  const tags = mergeTags(localTags, incTags, now);

  return {
    items,
    tombs,
    tags,
    stats: {
      added: merged.added,
      updated: merged.updated,
      same: merged.same,
      removed: merged.removed,
    },
  };
}
