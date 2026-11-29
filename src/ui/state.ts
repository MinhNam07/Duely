import {
  DEFAULT_TAGS,
  MAX_BATCH_DAYS,
  MAX_ITEMS,
  MAX_TAGS,
  addDays,
  agendaList,
  allTags,
  cleanItem,
  cleanSyncTags,
  cleanTombs,
  cleanV2,
  createNextRecurrenceItem,
  decodePlan,
  diff,
  encodePlan,
  fmtDM,
  getNowHHMM,
  getTodayKey,
  isOverdue,
  matchesQuery,
  matchesUnlockConfirmation,
  mergeItems,
  normalizeHex,
  normalizeTagName,
  pad,
  parse,
  parseImport,
  replanTo,
  sortAgenda,
  tagKey,
  toActiveTags,
  toCompact,
  toICS,
  trackDeletes,
  validKey,
} from "../../shared/logic";
import type {
  AgendaFilter,
  CalView,
  DeadlineItem,
  ExportJsonV2,
  LocalMeta,
  Priority,
  RecurrenceRule,
  TagItem,
  Subtask,
  TagSyncEntry,
  TombMap,
} from "../../shared/types";
import { defaultHexForTag } from "../core/color";
import {
  type ItemBaseline,
  loadIdbState,
  saveAllToIdb,
  saveItemsAndTombs,
  saveMetaToIdb,
  saveTagsToIdb,
} from "../storage/idb";
import { migrateIfNeeded } from "../storage/migrate";
import { SyncClient, type SyncStatusInfo } from "../sync/client";
import { applyFocus, focusKey, getRefocus, restoreFocus, setRefocus } from "./dom";

export interface UndoEntry {
  itemsSnapshot: DeadlineItem[];
  tagsSnapshot: TagSyncEntry[];
  label: string;
  soft?: boolean;
}

export interface ImportSummary {
  total: number;
  added: number;
  updated: number;
  same: number;
  removed: number;
  currentCount: number;
  skipped: number;
  invalid: number;
  tagCount: number;
}

export interface MonthStatCell {
  m: number;
  label: string;
  total: number;
  open: number;
  overdue: number;
  done: number;
  hasToday: boolean;
}

export interface ItemDraft {
  title: string;
  startDate?: string | null;
  date?: string;
  time?: string | null;
  priority?: Priority;
  tag?: string;
  recurrence?: RecurrenceRule | null;
  subtasks?: Subtask[];
}

export interface ControllerState {
  T: string;
  NOW: string;
  sel: string;
  end: string | null;
  preview: [string, string] | null;
  edgePick: { edge: "start" | "end"; temporary: boolean } | null;
  detailAfterEdge: boolean;
  rangeMode: boolean;
  awaitEnd: boolean;
  view: { y: number; m: number };
  calView: CalView;
  readonly: boolean;
  agendaFilter: AgendaFilter;
  agendaTag: string;
  searchQuery: string;
  editingId: string | null;
  editingWhere: string | null;
  lastUndo: UndoEntry | null;
  items: DeadlineItem[];
  data: DeadlineItem[];
}

export interface ControllerHooks {
  render: () => void;
  preferShare?: () => boolean;
  onStatus?: (msg: string, err: boolean, lastUndo: UndoEntry | null) => void;
  onBanner?: (msg: string | null, err: boolean, readonly: boolean) => void;
  onOpenImport?: (info: ImportSummary) => void;
  onOpenConfirm?: (title: string) => void;
  onDayReselected?: () => void;
  onRangeCommitted?: () => void;
  onRangePreview?: (r: [string, string] | null) => void;
  onTagRenamed?: (oldKey: string, newName: string) => void;
  onTagDeleted?: (key: string) => void;
  onUndo?: () => void;
  onTagsExternalChange?: () => void;
  onBackupInfo?: () => void;
  onSyncStatus?: (status: SyncStatusInfo) => void;
  onClearEditDraft?: () => void;
}

export interface ShortcutCallbacks {
  onEscape?: (inTextInput: boolean, active: Element | null) => void;
  startEdit?: (id: string, where: string) => void;
  prevMonth?: () => void;
  nextMonth?: () => void;
  focusAdd?: () => void;
  toggleCalView?: () => void;
  goToday?: () => void;
  focusSearch?: () => void;
  openHelp?: () => void;
}

export function sentence(s: string): string {
  const t = String(s || "").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function monthStats(year: number, items: DeadlineItem[], today: string, nowHHMM: string): MonthStatCell[] {
  const out: MonthStatCell[] = [];
  for (let m = 0; m < 12; m++) {
    out.push({ m, label: "T" + (m + 1), total: 0, open: 0, overdue: 0, done: 0, hasToday: false });
  }
  const todayDate = parse(today);
  if (todayDate.getFullYear() === year) out[todayDate.getMonth()].hasToday = true;
  for (const it of items) {
    const d = parse(it.date);
    if (d.getFullYear() !== year) continue;
    const cell = out[d.getMonth()];
    cell.total++;
    if (it.done) cell.done++;
    else if (isOverdue(it, today, nowHHMM)) cell.overdue++;
    else cell.open++;
  }
  return out;
}

export function createController(hooks: ControllerHooks) {
  let T = getTodayKey();
  let NOW = getNowHHMM();
  let sel = T;
  let end: string | null = null;
  let rangeMode = false;
  let awaitEnd = false;
  let beforeAnchor: string | null = null;
  let edgePick: ControllerState["edgePick"] = null;
  let detailAfterEdge = false;
  let preview: ControllerState["preview"] = null;
  let view = { y: parse(T).getFullYear(), m: parse(T).getMonth() };
  let calView: CalView = "month";
  let readonly = false;
  let shared: DeadlineItem[] = [];
  let items: DeadlineItem[] = [];
  let tagEntries: TagSyncEntry[] = [];
  let agendaFilter: AgendaFilter = "soon";
  let agendaTag = "";
  let searchQuery = "";
  let editingId: string | null = null;
  let editingWhere: string | null = null;
  let lastUndo: UndoEntry | null = null;
  let idx = new Map<string, DeadlineItem[]>();
  let byDueDate = new Map<string, DeadlineItem[]>();
  let longSpans: DeadlineItem[] = [];
  let pendingImport: ReturnType<typeof parseImport> | null = null;
  let pendingConfirm: { title: string; action: () => void } | null = null;
  let pointerDown = false;
  let pendingRender = false;
  let statusMsg = "";
  let statusErr = false;

  let tombs: TombMap = {};
  let baseline: ItemBaseline = { items: [], tombs: {} };
  let meta: LocalMeta = {};
  let storagePersisted: boolean | null = null;

  const tabId = Math.random().toString(36).slice(2, 10);
  const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("lich-deadline-sync") : null;

  const notify = () => {
    hooks.render();
  };

  function broadcastUpdate(): void {
    try {
      bc?.postMessage({ type: "sync-updated", tabId });
    } catch {
      // bỏ qua nếu BroadcastChannel bị đóng
    }
  }

  function saveMeta(): void {
    void saveMetaToIdb(meta).then(() => broadcastUpdate());
  }

  function markBackup(): void {
    meta = { ...meta, lastBackupAt: Date.now() };
    saveMeta();
  }

  function persist(list: DeadlineItem[], tombList: TombMap, before: ItemBaseline | "replace"): boolean {
    void saveItemsAndTombs(list, tombList, before).then(ok => {
      if (!ok) {
        say("Không lưu được vào bộ nhớ trình duyệt (IndexedDB bị chặn hoặc đầy).", true);
      } else {
        broadcastUpdate();
      }
    });
    syncClient.markLocalChange();
    return true;
  }

  function save(mode?: "replace"): boolean {
    const before = baseline;
    const tr = trackDeletes(before.items, items, tombs);
    items = tr.items;
    tombs = cleanTombs(tr.tombs);
    baseline = { items: items.slice(), tombs: { ...tombs } };
    return persist(baseline.items, baseline.tombs, mode ?? before);
  }

  const data = (): DeadlineItem[] => (readonly ? shared : items);

  function saveTags(): boolean {
    tagEntries = cleanSyncTags(tagEntries);
    void saveTagsToIdb(tagEntries).then(ok => {
      if (!ok) {
        say("Không lưu được danh sách nhãn vào trình duyệt.", true);
      } else {
        broadcastUpdate();
      }
    });
    syncClient.markLocalChange();
    return true;
  }

  const snapshotItems = (): DeadlineItem[] => items.map(it => ({ ...it }));
  const snapshotTagEntries = (): TagSyncEntry[] => tagEntries.map(t => ({ ...t }));

  function upsertSyncTag(
    list: TagSyncEntry[],
    entry: { tagKey: string; name: string; color: string; updatedAt: number; deletedAt: number | null }
  ): TagSyncEntry[] {
    const next = list.filter(t => t.tagKey !== entry.tagKey);
    next.push({ ...entry });
    return next;
  }

  function registerTagFromDraft(rawTag: string | undefined): string {
    const clean = normalizeTagName(rawTag || "");
    const k = tagKey(clean);
    if (!k) return "";
    const active = toActiveTags(tagEntries);
    const existing = active.find(t => tagKey(t.name) === k);
    if (existing) return existing.name;
    if (active.length < MAX_TAGS) {
      const now = Date.now();
      tagEntries = cleanSyncTags(
        upsertSyncTag(tagEntries, {
          tagKey: k,
          name: clean,
          color: defaultHexForTag(clean),
          updatedAt: now,
          deletedAt: null,
        }),
        now
      );
      saveTags();
    }
    return clean;
  }

  const syncClient = new SyncClient({
    isReadonly: () => readonly,
    getSnapshot: () => ({
      items,
      tombs,
      tags: tagEntries,
    }),
    getLastSyncAt: () => Number(meta.lastSyncAt) || 0,
    applyMergedState: async next => {
      const dataChanged =
        JSON.stringify(items) !== JSON.stringify(next.items) ||
        JSON.stringify(tombs) !== JSON.stringify(next.tombs) ||
        JSON.stringify(tagEntries) !== JSON.stringify(next.tags);
      meta = {
        ...meta,
        lastSyncAt: next.serverTime,
        clockOffset: next.clockOffset,
      };
      if (!dataChanged) {
        await saveMetaToIdb(meta);
        return;
      }
      const before = baseline;
      items = next.items;
      tombs = next.tombs;
      tagEntries = next.tags;
      baseline = { items: items.slice(), tombs: { ...tombs } };
      if (editingId && !items.some(it => it.id === editingId)) {
        editingId = null;
        editingWhere = null;
        hooks.onClearEditDraft?.();
      }
      await saveAllToIdb({
        ...baseline,
        tags: tagEntries,
        meta,
      }, before);
      broadcastUpdate();
      hooks.onTagsExternalChange?.();
      hooks.onBackupInfo?.();
      if (!readonly) bgRefresh();
    },
    onStatusChange: status => {
      hooks.onSyncStatus?.(status);
    },
  });

  function rebuildIndex(): void {
    const m = new Map<string, DeadlineItem[]>();
    const due = new Map<string, DeadlineItem[]>();
    const ls: DeadlineItem[] = [];
    for (const it of data()) {
      const dArr = due.get(it.date);
      if (dArr) dArr.push(it);
      else due.set(it.date, [it]);

      if (it.startDate && it.startDate < it.date) {
        const days = diff(it.startDate, it.date);
        if (days > 90) {
          ls.push(it);
        } else {
          for (let i = 0; i <= days; i++) {
            const k = addDays(it.startDate, i);
            const arr = m.get(k);
            if (arr) arr.push(it);
            else m.set(k, [it]);
          }
        }
      } else {
        const arr = m.get(it.date);
        if (arr) arr.push(it);
        else m.set(it.date, [it]);
      }
    }
    idx = m;
    byDueDate = due;
    longSpans = ls;
  }

  function listOf(k: string): DeadlineItem[] {
    const base = idx.get(k);
    if (!longSpans.length) return base || [];
    const extra = longSpans.filter(it => it.startDate && it.startDate <= k && k <= it.date);
    if (!extra.length) return base || [];
    return base ? base.concat(extra) : extra;
  }

  function dueListOf(k: string): DeadlineItem[] {
    return byDueDate.get(k) || [];
  }

  function range(): [string, string] | null {
    if (end === null) return null;
    return sel < end ? [sel, end] : [end, sel];
  }

  function say(msg: string, err = false, keepUndo = false): void {
    if (!keepUndo && err) lastUndo = null;
    statusMsg = msg || "";
    statusErr = !!err;
    hooks.onStatus?.(statusMsg, statusErr, lastUndo);
  }

  function renderAll(): void {
    T = getTodayKey();
    NOW = getNowHHMM();
    pendingRender = false;
    rebuildIndex();
    const keepFocus = getRefocus() ? null : focusKey(document.activeElement);
    notify();
    if (keepFocus) restoreFocus(keepFocus);
    hooks.onStatus?.(statusMsg, statusErr, lastUndo);
    applyFocus();
  }

  function finishRange(anchor: string, target: string): void {
    beforeAnchor = null;
    sel = anchor;
    end = target;
    detailAfterEdge = edgePick?.temporary === true;
    if (detailAfterEdge) rangeMode = false;
    awaitEnd = false;
    edgePick = null;
    preview = null;
  }

  function select(k: string, extend = false): void {
    if (!validKey(k)) return;
    const complete = extend || (rangeMode && awaitEnd);
    if (complete) finishRange(sel, k);
    else {
      if (rangeMode) beforeAnchor = sel;
      else if (k === sel) hooks.onDayReselected?.();
      sel = k;
      end = null;
      preview = null;
      detailAfterEdge = false;
      awaitEnd = rangeMode;
    }
    const d = parse(k);
    if (d.getFullYear() !== view.y || d.getMonth() !== view.m) {
      view = { y: d.getFullYear(), m: d.getMonth() };
    }
    renderAll();
    if (complete) hooks.onRangeCommitted?.();
  }

  function setRangePreview(anchor: string, target: string): boolean {
    if (!validKey(anchor) || !validKey(target)) return false;
    const lo = anchor < target ? anchor : target;
    const hi = anchor < target ? target : anchor;
    if (preview?.[0] === lo && preview[1] === hi) return false;
    preview = [lo, hi];
    if (hooks.onRangePreview) hooks.onRangePreview(preview);
    else renderAll();
    return true;
  }

  function cancelRangePreview(): void {
    if (!preview) return;
    preview = null;
    if (hooks.onRangePreview) hooks.onRangePreview(range());
    else renderAll();
  }

  function commitRangeGesture(anchor: string, target: string): void {
    if (!validKey(anchor) || !validKey(target)) return;
    finishRange(anchor, target);
    renderAll();
    hooks.onRangeCommitted?.();
  }

  function setCalView(v: CalView): void {
    const next: CalView = v === "year" ? "year" : "month";
    if (calView === next) return;
    calView = next;
    renderAll();
  }

  function stepView(delta: number): void {
    if (calView === "year") {
      view = { y: view.y + delta, m: view.m };
      renderAll();
    } else {
      moveView(delta);
    }
  }

  function moveView(delta: number): void {
    const d = new Date(view.y, view.m + delta, 1);
    view = { y: d.getFullYear(), m: d.getMonth() };
    renderAll();
  }

  function jumpMonth(y: number, m: number): void {
    view = { y, m };
    const first = y + "-" + pad(m + 1) + "-01";
    if (first === sel) hooks.onDayReselected?.();
    resetRange();
    sel = first;
    calView = "month";
    renderAll();
  }

  function goToday(): void {
    T = getTodayKey();
    resetRange();
    select(T, false);
  }

  function gotoDate(k: string): void {
    if (!validKey(k)) return;
    resetRange();
    select(k, false);
  }

  function pickRangeEdge(edge: "start" | "end"): void {
    const r = range();
    if (!r || preview || awaitEnd) return;
    edgePick = { edge, temporary: !rangeMode };
    detailAfterEdge = false;
    beforeAnchor = sel;
    sel = edge === "start" ? r[1] : r[0];
    end = null;
    awaitEnd = rangeMode = true;
    renderAll();
  }

  function resetRange(): void {
    // A provisional anchor is not a new selected date (or a reason to discard a date draft).
    if (beforeAnchor !== null) sel = beforeAnchor;
    beforeAnchor = null;
    end = null;
    preview = null;
    awaitEnd = rangeMode = detailAfterEdge = false;
    edgePick = null;
  }

  function toggleRangeMode(): void {
    const next = !rangeMode;
    resetRange();
    rangeMode = next;
    renderAll();
  }

  function clearRange(): void {
    resetRange();
    renderAll();
  }

  function setAgendaFilter(f: AgendaFilter): void {
    agendaFilter = f === "todo" ? "soon" : f === "open" ? "upcoming" : f;
    renderAll();
  }

  function setAgendaTag(t: string): void {
    agendaTag = t;
    renderAll();
  }

  function setSearchQuery(q: string, silent = false): void {
    searchQuery = q;
    if (!silent) renderAll();
  }

  function addItem(draft: ItemDraft, date: string, where?: string): boolean {
    if (readonly) return false;
    const title = (draft.title || "").trim();
    if (!title) {
      say("Nhập tên việc trước khi thêm.", true);
      return false;
    }
    if (!validKey(date)) {
      say("Ngày không hợp lệ.", true);
      return false;
    }
    const rawStart = draft.startDate ? String(draft.startDate).trim() : "";
    if (rawStart) {
      if (!validKey(rawStart)) {
        say("Ngày bắt đầu không hợp lệ.", true);
        return false;
      }
      if (rawStart > date) {
        say("Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.", true);
        return false;
      }
    }
    if (items.length >= MAX_ITEMS) {
      say("Tối đa " + MAX_ITEMS + " deadline. Hãy dọn việc đã xong.", true);
      return false;
    }
    const undoSnap = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries() };
    const resolvedTag = registerTagFromDraft(draft.tag);
    const it = cleanItem({
      ...draft,
      title,
      startDate: rawStart && rawStart < date ? rawStart : null,
      date,
      tag: resolvedTag,
      done: false,
      updatedAt: Date.now(),
    });
    if (!it) return false;
    items.push(it);
    lastUndo = { ...undoSnap, label: 'thêm "' + it.title + '"', soft: true };
    const rangeLbl = it.startDate ? fmtDM(it.startDate) + " → " + fmtDM(date) : fmtDM(date);
    if (save()) say("Đã thêm deadline " + rangeLbl + ".", false, true);
    if (date !== sel && where !== "agenda" && where !== "range") {
      resetRange();
      sel = date;
    }
    renderAll();
    return true;
  }

  function addRangeItems(draft: ItemDraft, r0: string, r1: string, mode: "span" | "daily" = "span"): boolean {
    if (readonly) return false;
    const title = (draft.title || "").trim();
    if (!title) {
      say("Nhập tên việc trước khi thêm.", true);
      return false;
    }
    if (!validKey(r0) || !validKey(r1)) {
      say("Khoảng ngày không hợp lệ.", true);
      return false;
    }
    const start = r0 <= r1 ? r0 : r1;
    const due = r0 <= r1 ? r1 : r0;
    if (mode !== "daily") {
      return addItem({ ...draft, startDate: start < due ? start : null }, due, "range");
    }
    const totalDays = diff(start, due) + 1;
    if (totalDays > MAX_BATCH_DAYS) {
      say(
        "Tối đa " +
          MAX_BATCH_DAYS +
          " ngày mỗi lần tạo hàng loạt (" +
          totalDays +
          " ngày đang chọn). Hãy chọn kiểu 1 việc kéo dài hoặc thu hẹp khoảng.",
        true
      );
      return false;
    }
    if (items.length + totalDays > MAX_ITEMS) {
      say("Sẽ vượt giới hạn " + MAX_ITEMS + " deadline (cần thêm " + totalDays + " mục). Hãy dọn việc đã xong.", true);
      return false;
    }
    const undoSnap = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries() };
    const resolvedTag = registerTagFromDraft(draft.tag);
    const now = Date.now();
    for (let i = 0; i < totalDays; i++) {
      const d = addDays(start, i);
      const it = cleanItem({
        ...draft,
        title,
        startDate: null,
        date: d,
        tag: resolvedTag,
        done: false,
        updatedAt: now,
      });
      if (it) items.push(it);
    }
    lastUndo = { ...undoSnap, label: "thêm " + totalDays + " deadline (" + fmtDM(start) + "–" + fmtDM(due) + ")", soft: true };
    if (save()) say("Đã thêm " + totalDays + " deadline (" + fmtDM(start) + "–" + fmtDM(due) + ").", false, true);
    renderAll();
    return true;
  }

  function updateItem(id: string, patch: Partial<DeadlineItem>): boolean {
    const i = items.findIndex(it => it.id === id);
    if (i < 0) return false;
    items[i] = cleanItem({ ...items[i], ...patch, updatedAt: Math.max(Date.now(), items[i].updatedAt + 1) }) || items[i];
    return save();
  }

  function lockItem(id: string): boolean {
    const it = items.find(x => x.id === id);
    if (readonly || !it || it.done || it.locked) return false;
    lastUndo = null;
    const saved = updateItem(id, { locked: true });
    say('Đã khóa "' + it.title + '".');
    renderAll();
    return saved;
  }

  function unlockItem(id: string, phrase: string, title: string): boolean {
    const it = items.find(x => x.id === id);
    if (readonly || !it?.locked || it.done || !matchesUnlockConfirmation(it.title, phrase, title)) return false;
    lastUndo = null;
    const saved = updateItem(id, { locked: undefined });
    say('Đã mở khóa "' + it.title + '". Việc vẫn chưa hoàn thành.');
    renderAll();
    return saved;
  }

  function toggleSubtask(id: string, subId: string, done: boolean): void {
    if (readonly) return;
    const it = items.find((item) => item.id === id);
    if (!it?.subtasks?.some((sub) => sub.id === subId)) return;
    lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries(), label: 'sửa checklist "' + it.title + '"', soft: true };
    updateItem(id, { subtasks: it.subtasks.map((sub) => sub.id === subId ? { ...sub, done } : sub) });
    renderAll();
  }

  function toggleDone(id: string, done: boolean): void {
    if (readonly) return;
    const it = items.find(x => x.id === id);
    if (!it || it.locked) return;
    const next = done && !it.done ? createNextRecurrenceItem(it) : null;
    if (next && items.length >= MAX_ITEMS) {
      say("Tối đa " + MAX_ITEMS + " deadline. Hãy dọn việc đã xong trước khi tạo chu kỳ tiếp theo.", true);
      renderAll();
      return;
    }
    lastUndo = {
      itemsSnapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      label: (done ? 'đánh dấu xong "' : 'mở lại "') + it.title + '"',
      soft: true,
    };
    if (next) items.push(next);
    if (updateItem(id, { done, doneAt: done ? Date.now() : null })) {
      say(next ? "Đã xong và tạo chu kỳ tiếp theo: " + it.title + " (" + fmtDM(next.date) + ")" : done ? "Đã xong: " + it.title + "." : "Đã mở lại: " + it.title + ".", false, true);
    }
    renderAll();
  }

  function deleteItem(id: string): void {
    if (readonly) return;
    const it = items.find(x => x.id === id);
    if (!it || it.locked) return;
    lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries(), label: 'xóa "' + it.title + '"' };
    items = items.filter(x => x.id !== id);
    if (editingId === id) {
      editingId = null;
      editingWhere = null;
      hooks.onClearEditDraft?.();
    }
    if (save()) say("Đã xóa: " + it.title + ".", false, true);
    renderAll();
  }

  function startEdit(id: string, where?: string): void {
    if (readonly) return;
    editingId = id;
    editingWhere = where || "day";
    if (!getRefocus()) {
      const esc = (s: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
      setRefocus(['ul.dlist[data-where="' + esc(editingWhere) + '"] > li.ditem.ditem-edit input[type="text"]']);
    }
    renderAll();
  }

  function cancelEdit(): void {
    editingId = null;
    editingWhere = null;
    renderAll();
  }

  function saveEdit(id: string, draft: ItemDraft): boolean {
    if (readonly) return false;
    const it = items.find(x => x.id === id);
    if (!it) {
      cancelEdit();
      return false;
    }
    const title = (draft.title || "").trim();
    if (!title) {
      say("Tên việc không được để trống.", true);
      return false;
    }
    if (!draft.date || !validKey(draft.date)) {
      say("Ngày không hợp lệ.", true);
      return false;
    }
    const rawStart = draft.startDate ? String(draft.startDate).trim() : "";
    if (rawStart) {
      if (!validKey(rawStart)) {
        say("Ngày bắt đầu không hợp lệ.", true);
        return false;
      }
      if (rawStart > draft.date) {
        say("Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.", true);
        return false;
      }
    }
    const startDate = rawStart && rawStart < draft.date ? rawStart : null;
    const moved = draft.date !== it.date || startDate !== (it.startDate || null);
    const undoSnap = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries() };
    const resolvedTag = registerTagFromDraft(draft.tag);
    lastUndo = { ...undoSnap, label: (moved ? 'dời "' : 'sửa "') + it.title + '"', soft: true };
    const saved = updateItem(id, {
      title,
      startDate,
      date: draft.date,
      time: draft.time || null,
      priority: draft.priority === "urgent" ? "urgent" : "normal",
      tag: resolvedTag,
      recurrence: draft.recurrence ?? null,
      ...(draft.subtasks !== undefined ? { subtasks: draft.subtasks } : {}),
    });
    editingId = null;
    editingWhere = null;
    if (saved) say(moved ? "Đã cập nhật lịch sang " + fmtDM(draft.date) + "." : "Đã lưu thay đổi.", false, true);
    renderAll();
    return true;
  }

  function addTag(name: string, color: string): { ok: boolean; err?: string } {
    if (readonly) return { ok: false, err: "Đang ở chế độ chỉ xem." };
    const cleanName = normalizeTagName(name);
    const k = tagKey(cleanName);
    if (!k) return { ok: false, err: "Nhập tên nhãn." };
    const active = toActiveTags(tagEntries);
    if (active.some(t => tagKey(t.name) === k)) return { ok: false, err: "Nhãn này đã tồn tại." };
    if (active.length >= MAX_TAGS) return { ok: false, err: "Tối đa " + MAX_TAGS + " nhãn." };
    const hex = normalizeHex(color) || defaultHexForTag(cleanName);
    const now = Date.now();
    tagEntries = cleanSyncTags(
      upsertSyncTag(tagEntries, { tagKey: k, name: cleanName, color: hex, updatedAt: now, deletedAt: null }),
      now
    );
    lastUndo = null;
    if (saveTags()) say("Đã thêm nhãn #" + cleanName + ".");
    renderAll();
    return { ok: true };
  }

  function updateTag(oldName: string, newName: string, newColor: string): { ok: boolean; err?: string } {
    if (readonly) return { ok: false, err: "Đang ở chế độ chỉ xem." };
    const oldKey = tagKey(oldName);
    if (!oldKey) return { ok: false, err: "Nhãn không hợp lệ." };
    const prevEntry = tagEntries.find(t => t.deletedAt === null && t.tagKey === oldKey);
    if (!prevEntry) return { ok: false, err: "Không tìm thấy nhãn." };
    const cleanNew = normalizeTagName(newName);
    const newKey = tagKey(cleanNew);
    if (!newKey) return { ok: false, err: "Tên nhãn không được để trống." };
    if (tagEntries.some(t => t.deletedAt === null && t.tagKey !== oldKey && t.tagKey === newKey)) {
      return { ok: false, err: "Đã có nhãn trùng tên này." };
    }
    const hex = normalizeHex(newColor) || prevEntry.color;
    if (cleanNew === prevEntry.name && hex === prevEntry.color) return { ok: true };

    lastUndo = {
      itemsSnapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      label: "sửa nhãn #" + prevEntry.name,
    };

    const now = Date.now();
    let nextEntries = tagEntries.map(t => ({ ...t }));
    if (oldKey !== newKey) {
      // Đánh dấu bia mộ cho khóa cũ để đồng bộ không hồi sinh nhãn cũ
      nextEntries = upsertSyncTag(nextEntries, {
        ...prevEntry,
        deletedAt: now,
      });
    }
    nextEntries = upsertSyncTag(nextEntries, {
      tagKey: newKey,
      name: cleanNew,
      color: hex,
      updatedAt: now,
      deletedAt: null,
    });
    tagEntries = cleanSyncTags(nextEntries, now);

    let itemsChanged = false;
    items = items.map(it => {
      if (tagKey(it.tag) === oldKey && it.tag !== cleanNew) {
        itemsChanged = true;
        return { ...it, tag: cleanNew, updatedAt: Math.max(now, it.updatedAt + 1) };
      }
      return it;
    });
    if (tagKey(agendaTag) === oldKey) agendaTag = cleanNew;
    hooks.onTagRenamed?.(oldKey, cleanNew);
    let ok = saveTags();
    if (itemsChanged) ok = save() && ok;
    if (ok) say("Đã cập nhật nhãn #" + cleanNew + ".", false, true);
    renderAll();
    return { ok: true };
  }

  function deleteTag(name: string): void {
    if (readonly) return;
    const k = tagKey(name);
    if (!k) return;
    const entry = tagEntries.find(t => t.deletedAt === null && t.tagKey === k);
    if (!entry) return;
    let affected = 0;
    for (const it of items) {
      if (tagKey(it.tag) === k) affected++;
    }
    lastUndo = {
      itemsSnapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      label: "xóa nhãn #" + entry.name,
    };
    const now = Date.now();
    tagEntries = cleanSyncTags(
      upsertSyncTag(tagEntries, { ...entry, deletedAt: now }),
      now
    );
    if (affected > 0) {
      items = items.map(it => (tagKey(it.tag) === k ? { ...it, tag: "", updatedAt: Math.max(now, it.updatedAt + 1) } : it));
    }
    if (tagKey(agendaTag) === k) agendaTag = "";
    hooks.onTagDeleted?.(k);
    let ok = saveTags();
    if (affected > 0) ok = save() && ok;
    if (ok) {
      say(
        "Đã xóa nhãn #" + entry.name + (affected ? " và gỡ khỏi " + affected + " deadline." : "."),
        false,
        true
      );
    }
    renderAll();
  }

  function resetDefaultTags(): void {
    if (readonly) return;
    lastUndo = {
      itemsSnapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      label: "đặt lại nhãn mẫu",
    };
    const now = Date.now();
    const oldByKey = new Map(tagEntries.filter(t => t.deletedAt === null).map(t => [t.tagKey, t]));
    const nextActive: TagItem[] = DEFAULT_TAGS.map(t => ({ ...t }));
    const seen = new Set(nextActive.map(t => tagKey(t.name)));
    for (const it of items) {
      if (nextActive.length >= MAX_TAGS) break;
      const clean = normalizeTagName(it.tag);
      const k = tagKey(clean);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const prev = oldByKey.get(k);
      nextActive.push({ name: prev ? prev.name : clean, color: prev ? prev.color : defaultHexForTag(clean) });
    }
    let nextEntries = tagEntries.map(t => {
      if (t.deletedAt === null && !seen.has(t.tagKey)) {
        return { ...t, deletedAt: now };
      }
      return { ...t };
    });
    for (const t of nextActive) {
      const k = tagKey(t.name);
      nextEntries = upsertSyncTag(nextEntries, {
        tagKey: k,
        name: t.name,
        color: t.color,
        updatedAt: now,
        deletedAt: null,
      });
    }
    tagEntries = cleanSyncTags(nextEntries, now);
    if (saveTags()) say("Đã đặt lại danh sách nhãn mẫu.", false, true);
    renderAll();
  }

  function rescheduleItem(id: string, mode: "plus1"): void {
    if (readonly || mode !== "plus1") return;
    const it = items.find(x => x.id === id);
    if (!it) return;
    const targetDate = addDays(it.date, 1);
    const startDate = it.startDate ? addDays(targetDate, -diff(it.startDate, it.date)) : null;
    lastUndo = {
      itemsSnapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      label: 'dời "' + it.title + '"',
    };
    if (updateItem(id, { startDate, date: targetDate, done: false, doneAt: null })) {
      say('Đã dời "' + it.title + '" sang ' + fmtDM(targetDate) + ".", false, true);
    }
    renderAll();
  }

  let replanSession: {
    snapshot: DeadlineItem[];
    tagsSnapshot: TagSyncEntry[];
    moved: number;
    done: number;
    dropped: number;
    skipped: number;
  } | null = null;

  function beginReplan(): string[] {
    if (readonly) return [];
    T = getTodayKey();
    NOW = getNowHHMM();
    replanSession = {
      snapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      moved: 0,
      done: 0,
      dropped: 0,
      skipped: 0,
    };
    return sortAgenda(items.filter(it => isOverdue(it, T, NOW))).map(it => it.id);
  }

  function replanStep(id: string, action: "move" | "done" | "drop" | "skip", date?: string): boolean {
    if (readonly || !replanSession) return false;
    const i = items.findIndex(x => x.id === id);
    if (i < 0) return false;
    if (items[i].done || (items[i].locked && (action === "done" || action === "drop"))) return false;
    T = getTodayKey();
    NOW = getNowHHMM();
    const now = Math.max(Date.now(), items[i].updatedAt + 1);
    if (action === "move") {
      if (!date || !validKey(date)) return false;
      items[i] = replanTo(items[i], date, T, NOW, now);
      replanSession.moved++;
    } else if (action === "done") {
      items[i] = { ...items[i], done: true, doneAt: now, updatedAt: now };
      replanSession.done++;
    } else if (action === "drop") {
      items = items.filter(x => x.id !== id);
      replanSession.dropped++;
    } else {
      replanSession.skipped++;
      return true;
    }
    lastUndo = null;
    return save();
  }

  function endReplan(): void {
    const s = replanSession;
    replanSession = null;
    if (!s) return;
    const changed = s.moved + s.done + s.dropped;
    if (changed) {
      lastUndo = { itemsSnapshot: s.snapshot, tagsSnapshot: s.tagsSnapshot, label: "lên lại kế hoạch" };
      const parts = [
        s.moved ? s.moved + " dời ngày" : "",
        s.done ? s.done + " đã xong" : "",
        s.dropped ? s.dropped + " bỏ" : "",
        s.skipped ? s.skipped + " để sau" : "",
      ].filter(Boolean);
      say("Đã lên lại kế hoạch: " + parts.join(" · ") + ".", false, true);
    } else if (s.skipped) {
      say("Đã để lại " + s.skipped + " việc. Lúc nào rảnh thì lên lại kế hoạch cũng được.");
    }
    renderAll();
  }

  function rescheduleAllOverdueToday(): void {
    if (readonly) return;
    T = getTodayKey();
    NOW = getNowHHMM();
    const overdueItems = items.filter(it => isOverdue(it, T, NOW));
    if (!overdueItems.length) {
      say("Không có việc nào đang quá hạn.");
      return;
    }
    lastUndo = {
      itemsSnapshot: snapshotItems(),
      tagsSnapshot: snapshotTagEntries(),
      label: "dời " + overdueItems.length + " việc quá hạn về hôm nay",
    };
    const ids = new Set(overdueItems.map(it => it.id));
    const now = Date.now();
    items = items.map(it => (ids.has(it.id) ? replanTo(it, T, T, NOW, Math.max(now, it.updatedAt + 1)) : it));
    if (save()) say("Đã dời " + overdueItems.length + " việc quá hạn về hôm nay (" + fmtDM(T) + ").", false, true);
    renderAll();
  }

  function undoLast(): void {
    if (readonly || !lastUndo) return;
    const now = Date.now();
    const locked = new Map(items.filter(it => it.locked).map(it => [it.id, it]));
    const restored = cleanV2(lastUndo.itemsSnapshot).items.map(snap => {
      const current = locked.get(snap.id);
      locked.delete(snap.id);
      return current && !snap.locked ? current : snap;
    });
    if (restored.length + locked.size > MAX_ITEMS) {
      say("Không thể hoàn tác: giữ các việc đang khóa sẽ vượt giới hạn " + MAX_ITEMS + " việc. Không có thay đổi nào được lưu.", true, true);
      return;
    }
    items = [...restored, ...locked.values()];
    let ok = save();
    if (Array.isArray(lastUndo.tagsSnapshot)) {
      const targetActiveKeys = new Set(lastUndo.tagsSnapshot.filter(t => t.deletedAt === null).map(t => t.tagKey));
      let nextEntries = tagEntries.map(t => {
        if (t.deletedAt === null && !targetActiveKeys.has(t.tagKey)) {
          return { ...t, deletedAt: now };
        }
        return { ...t };
      });
      for (const snap of lastUndo.tagsSnapshot) {
        if (snap.deletedAt === null) {
          nextEntries = upsertSyncTag(nextEntries, { ...snap, updatedAt: now, deletedAt: null });
        }
      }
      tagEntries = cleanSyncTags(nextEntries, now);
      ok = saveTags() && ok;
    }
    const lbl = lastUndo.label;
    lastUndo = null;
    if (ok) say("Đã hoàn tác " + lbl + ".");
    renderAll();
    hooks.onUndo?.();
  }

  function filteredAgenda(filterOverride?: AgendaFilter): DeadlineItem[] {
    const f = filterOverride || agendaFilter;
    const all = data();
    const usedTags = allTags(all);
    if (agendaTag && !usedTags.some(t => tagKey(t) === tagKey(agendaTag))) agendaTag = "";
    const list = agendaList(all, f, T, NOW, agendaTag);
    if (!searchQuery.trim()) return list;
    return list.filter(it => matchesQuery(it, searchQuery));
  }

  async function deliverFile(text: string, name: string, type: string): Promise<boolean> {
    const blob = new Blob([text], { type });
    if (hooks.preferShare && hooks.preferShare() && typeof navigator.share === "function" && typeof File === "function") {
      const file = new File([blob], name, { type });
      let can = false;
      try {
        can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      } catch {
        can = false;
      }
      if (can) {
        try {
          await navigator.share({ files: [file], title: name });
          return true;
        } catch (err) {
          if (err && typeof err === "object" && "name" in err && err.name === "AbortError") return false;
        }
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }

  async function exportJSON(): Promise<void> {
    const list = data();
    const payload: ExportJsonV2 = readonly
      ? { version: 2, exportedAt: Date.now(), items: list }
      : { version: 2, exportedAt: Date.now(), items: list, tombs, tags: toActiveTags(tagEntries) };
    const ok = await deliverFile(JSON.stringify(payload, null, 2), "deadline-" + getTodayKey() + ".json", "application/json");
    if (!ok) return;
    if (!readonly) markBackup();
    say("Đã xuất file JSON (" + list.length + " deadline). Giữ file này ở nơi khác (Drive, iCloud, Zalo Cloud) làm bản sao lưu.");
    renderAll();
  }

  async function exportICS(): Promise<void> {
    const r = toICS(data());
    if (!r.count) {
      say("Không có deadline nào chưa xong để xuất ra lịch.", true);
      return;
    }
    const ok = await deliverFile(r.text, "deadline-" + getTodayKey() + ".ics", "text/calendar");
    if (ok) say("Đã xuất " + r.count + " deadline chưa xong ra file .ics. Mở file bằng app Lịch để được nhắc trước giờ hạn.");
  }

  const backupInfo = () => ({
    lastBackupAt: Number(meta.lastBackupAt) || 0,
    persisted: storagePersisted,
    lastSyncAt: Number(meta.lastSyncAt) || 0,
  });

  async function prepareImport(file: File | undefined): Promise<ImportSummary | null> {
    if (!file) return null;
    let parsed: ReturnType<typeof parseImport>;
    try {
      parsed = parseImport(JSON.parse(await file.text()));
    } catch {
      say("File không đúng định dạng hoặc không có deadline nào hợp lệ.", true);
      return null;
    }
    const merged = mergeItems(items, parsed.items, tombs, parsed.tombs);
    pendingImport = parsed;
    const info: ImportSummary = {
      total: parsed.items.length,
      added: merged.added,
      updated: merged.updated,
      same: merged.same,
      removed: merged.removed,
      currentCount: items.length,
      skipped: parsed.skipped,
      invalid: parsed.invalid,
      tagCount: parsed.tags ? parsed.tags.length : 0,
    };
    hooks.onOpenImport?.(info);
    return info;
  }

  function appendMissingItemTagsSync(entries: TagSyncEntry[], itemList: DeadlineItem[], now: number): TagSyncEntry[] {
    let next = entries.map(t => ({ ...t }));
    const activeSet = new Set(next.filter(t => t.deletedAt === null).map(t => t.tagKey));
    for (const it of itemList) {
      if (activeSet.size >= MAX_TAGS) break;
      const clean = normalizeTagName(it.tag);
      const k = tagKey(clean);
      if (!k || activeSet.has(k)) continue;
      activeSet.add(k);
      next = upsertSyncTag(next, {
        tagKey: k,
        name: clean,
        color: defaultHexForTag(clean),
        updatedAt: now,
        deletedAt: null,
      });
    }
    return cleanSyncTags(next, now);
  }

  function applyImport(mode: "merge" | "replace" | string): void {
    const r = pendingImport;
    pendingImport = null;
    if (!r || (mode !== "merge" && mode !== "replace")) return;
    const now = Date.now();
    lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries(), label: "nhập JSON" };
    if (mode === "merge") {
      const m = mergeItems(items, r.items, tombs, r.tombs);
      const cut = Math.max(0, m.items.length - MAX_ITEMS);
      items = m.items.slice(0, MAX_ITEMS);
      tombs = m.tombs;
      let nextEntries = tagEntries.map(t => ({ ...t }));
      if (r.tags && r.tags.length) {
        const activeCount = () => nextEntries.filter(t => t.deletedAt === null).length;
        for (const t of r.tags) {
          const k = tagKey(t.name);
          if (!k) continue;
          const existing = nextEntries.find(e => e.tagKey === k && e.deletedAt === null);
          if (existing) {
            nextEntries = upsertSyncTag(nextEntries, {
              ...existing,
              color: t.color,
              updatedAt: now,
              deletedAt: null,
            });
          } else if (activeCount() < MAX_TAGS) {
            nextEntries = upsertSyncTag(nextEntries, {
              tagKey: k,
              name: t.name,
              color: t.color,
              updatedAt: now,
              deletedAt: null,
            });
          }
        }
      }
      tagEntries = appendMissingItemTagsSync(nextEntries, items, now);
      const ok = save() && saveTags();
      if (ok) {
        say(
          "Đã gộp: " +
            m.added +
            " mới · " +
            m.updated +
            " cập nhật · " +
            m.same +
            " trùng/cũ hơn" +
            (m.removed ? " · " + m.removed + " xóa theo máy kia" : "") +
            "." +
            (cut ? " Bỏ qua " + cut + " mục vượt giới hạn " + MAX_ITEMS + "." : ""),
          !!cut,
          true
        );
      }
    } else {
      items = r.items.slice();
      const targetTags = r.tags !== null ? r.tags : toActiveTags(tagEntries);
      const keepKeys = new Set(targetTags.map(t => tagKey(t.name)));
      let nextEntries = tagEntries.map(t =>
        t.deletedAt === null && !keepKeys.has(t.tagKey) ? { ...t, deletedAt: now } : { ...t }
      );
      for (const t of targetTags) {
        const k = tagKey(t.name);
        if (!k) continue;
        nextEntries = upsertSyncTag(nextEntries, {
          tagKey: k,
          name: t.name,
          color: t.color,
          updatedAt: now,
          deletedAt: null,
        });
      }
      tagEntries = appendMissingItemTagsSync(nextEntries, items, now);
      const ok = save("replace") && saveTags();
      if (ok) {
        say(
          "Đã thay thế toàn bộ bằng " +
            items.length +
            " deadline." +
            (r.skipped ? " Bỏ qua " + r.skipped + " mục vượt giới hạn " + MAX_ITEMS + "." : ""),
          !!r.skipped,
          true
        );
      }
    }
    editingId = null;
    editingWhere = null;
    hooks.onClearEditDraft?.();
    renderAll();
  }

  function requestPurgeDone(): void {
    const doneList = data().filter(it => it.done);
    if (!doneList.length) return;
    pendingConfirm = {
      title: "Xóa " + doneList.length + " việc đã xong?",
      action: () => {
        lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTagEntries(), label: "dọn " + doneList.length + " việc đã xong" };
        items = items.filter(it => !it.done);
        if (save()) say("Đã dọn " + doneList.length + " việc đã xong.", false, true);
        renderAll();
      },
    };
    if (hooks.onOpenConfirm) hooks.onOpenConfirm(pendingConfirm.title);
    else runConfirm(true);
  }

  function runConfirm(ok: boolean): void {
    const c = pendingConfirm;
    pendingConfirm = null;
    if (ok && c) c.action();
  }

  async function generateShareLink(): Promise<string> {
    const list = data();
    if (!list.length) {
      say("Chưa có deadline nào để chia sẻ.", true);
      return "";
    }
    const shareLink = location.href.split("#")[0] + "#plan=" + (await encodePlan(toCompact(list)));
    if (location.protocol === "file:") {
      say("Đang mở file cục bộ: link tạo ra chỉ dùng trên máy này. Hãy host hoặc dùng Xuất JSON để gửi máy khác.", true, true);
    } else if (shareLink.length > 8000) {
      say("Link khá dài (" + shareLink.length + " ký tự), một số trình duyệt có thể cắt.", true, true);
    } else {
      say("Đã tạo link chỉ xem (" + shareLink.length + " ký tự).", false, true);
    }
    return shareLink;
  }

  async function toggleReadonlyPreview(): Promise<void> {
    if (readonly) {
      exitReadonly();
      return;
    }
    const list = items;
    if (!list.length) {
      say("Chưa có dữ liệu để xem thử chế độ chỉ xem.", true);
      return;
    }
    const token = await encodePlan(toCompact(list));
    location.hash = "#plan=" + token;
  }

  function exitReadonly(): void {
    if (location.hash.startsWith("#plan=")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    void applyHash();
  }

  async function applyHash(): Promise<void> {
    resetRange();
    const m = location.hash.match(/^#plan=([A-Za-z0-9_-]+)$/);
    editingId = null;
    editingWhere = null;
    hooks.onClearEditDraft?.();
    if (!m) {
      const wasReadonly = readonly;
      if (wasReadonly) {
        sel = getTodayKey();
        end = null;
        view = { y: parse(sel).getFullYear(), m: parse(sel).getMonth() };
      }
      readonly = false;
      shared = [];
      hooks.onBanner?.(null, false, false);
      renderAll();
      if (wasReadonly) void syncClient.syncNow("auto");
      return;
    }
    try {
      const r = await decodePlan(m[1]);
      readonly = true;
      shared = r.items;
      resetRange();
      const today = getTodayKey();
      const first = sortAgenda(shared.filter(it => !it.done && it.date >= today))[0] || sortAgenda(shared)[0];
      if (first) {
        sel = first.date;
        end = null;
        view = { y: parse(sel).getFullYear(), m: parse(sel).getMonth() };
      }
      const skipNote = r.skipped ? ", bỏ qua " + r.skipped + " mục vượt giới hạn" : "";
      hooks.onBanner?.(
        "CHỈ XEM · kế hoạch được chia sẻ (" + shared.length + " deadline" + skipNote + "). Không thể chỉnh sửa.",
        false,
        true
      );
    } catch {
      readonly = false;
      shared = [];
      hooks.onBanner?.("Link chia sẻ bị hỏng hoặc không đọc được. Đang hiển thị lịch của bạn.", true, false);
    }
    renderAll();
  }

  async function copyText(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      say("Đã sao chép vào clipboard.", false, true);
      return true;
    } catch {
      say("Chưa tự sao chép được — hãy nhấn Ctrl/Cmd+C.", true, true);
      return false;
    }
  }


  function buildRowRefocus(row: HTMLElement): string[] {
    const ul = row.closest("ul.dlist") as HTMLElement | null;
    const where = ul?.dataset?.where || "";
    const id = row.dataset.id || "";
    const esc = (s: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
    const listSel = where ? 'ul.dlist[data-where="' + esc(where) + '"]' : "ul.dlist";
    const prevIds = ul ? [...ul.querySelectorAll<HTMLElement>(":scope > li.ditem[data-id]")].map(li => li.dataset.id || "") : [];
    const curIdx = prevIds.indexOf(id);
    const targets: string[] = [];
    const pushRow = (itemId: string) => {
      const selStr = listSel + ' > li.ditem[data-id="' + esc(itemId) + '"]';
      targets.push(selStr + " input.chk", selStr + " button");
    };
    if (id) pushRow(id);
    if (curIdx >= 0) {
      for (let i = curIdx + 1; i < prevIds.length; i++) pushRow(prevIds[i]);
      for (let i = curIdx - 1; i >= 0; i--) pushRow(prevIds[i]);
    }
    targets.push(listSel + " > li.ditem input.chk", listSel + " > li.ditem button");
    if (where === "overdue") {
      targets.push("#overdueModule .rescue-btn", '#agendaModule ul.dlist > li.ditem input.chk', '#agendaModule .ag-tab[aria-pressed="true"]');
    } else if (where === "agenda") {
      targets.push("#agendaModule .empty-box", '#agendaModule .ag-tab[aria-pressed="true"]', "#agendaModule select");
    } else if (where === "day") {
      targets.push("#dayDetailDialog .empty-box", '#dayDetailDialog .insp-add-form button[type="submit"]', "#dayDlgClose");
    } else if (where === "range") {
      targets.push("#rangeTray .rt-actions button", "#rangeTray .rt-slot");
    }
    targets.push("#btnNew", "#dockNew");
    return targets;
  }

  function bindShortcuts(callbacks: ShortcutCallbacks = {}): () => void {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const active = document.activeElement;
      const inTextInput = Boolean(
        active &&
          active.matches &&
          active.matches(
            'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable]:not([contenteditable="false"])'
          )
      );
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === "z" || e.key === "Z")) {
        if (!inTextInput && lastUndo && !readonly) {
          e.preventDefault();
          const undoRow = active && active.closest ? (active.closest("li.ditem[data-id]") as HTMLElement | null) : null;
          const emptyBox = !undoRow && active && active.matches && active.matches(".empty-box[data-where]") ? (active as HTMLElement) : null;
          if (undoRow) setRefocus(buildRowRefocus(undoRow));
          else if (emptyBox) {
            const w = emptyBox.dataset.where || "";
            const esc = (s: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
            const listSel = w ? 'ul.dlist[data-where="' + esc(w) + '"]' : "ul.dlist";
            setRefocus([listSel + " > li.ditem input.chk", listSel + " > li.ditem button", "#btnNew", "#dockNew"]);
          }
          undoLast();
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const mpOpen = !document.getElementById("monthPicker")?.hidden;
      if (e.key === "Escape") {
        if (callbacks.onEscape) {
          callbacks.onEscape(inTextInput, active);
          return;
        }
        if (inTextInput && active instanceof HTMLElement) active.blur();
        if (editingId) cancelEdit();
        else if (!inTextInput && (end || preview || rangeMode)) clearRange();
        return;
      }
      if (inTextInput) return;
      const row = active && active.closest ? (active.closest("li.ditem[data-id]") as HTMLElement | null) : null;
      if (row && !row.classList.contains("ditem-edit") && !mpOpen && !e.shiftKey && !readonly) {
        const k = e.key;
        const kl = k.length === 1 ? k.toLowerCase() : k;
        if (kl === "x" || kl === "m" || kl === "e" || k === "Delete" || k === "Backspace") {
          e.preventDefault();
          const id = row.dataset.id || "";
          const it = items.find(x => x.id === id);
          if (!it) return;
          if (kl === "e") {
            const ul = row.closest("ul.dlist") as HTMLElement | null;
            const where = ul?.dataset?.where || "day";
            const esc = (s: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
            setRefocus(['ul.dlist[data-where="' + esc(where) + '"] > li.ditem.ditem-edit input[type="text"]']);
            if (callbacks.startEdit) callbacks.startEdit(id, where);
            else startEdit(id, where);
            return;
          }
          if (kl === "x") {
            if (it.locked) return;
            setRefocus(buildRowRefocus(row));
            toggleDone(id, !it.done);
            return;
          }
          if (kl === "m") {
            if (it.done) return;
            setRefocus(buildRowRefocus(row));
            rescheduleItem(id, "plus1");
            return;
          }
          if (k === "Delete" || k === "Backspace") {
            if (it.locked) return;
            setRefocus(buildRowRefocus(row));
            deleteItem(id);
            return;
          }
        }
      }
      if (!e.shiftKey && (e.key === "[" || e.key === "PageUp")) {
        e.preventDefault();
        callbacks.prevMonth?.();
      } else if (!e.shiftKey && (e.key === "]" || e.key === "PageDown")) {
        e.preventDefault();
        callbacks.nextMonth?.();
      } else if (mpOpen) {
        return;
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        callbacks.focusAdd?.();
      } else if (!e.shiftKey && (e.key === "v" || e.key === "V")) {
        e.preventDefault();
        callbacks.toggleCalView?.();
      } else if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        if (callbacks.goToday) callbacks.goToday();
        else goToday();
      } else if (e.key === "/") {
        e.preventDefault();
        callbacks.focusSearch?.();
      } else if (e.key === "?") {
        e.preventDefault();
        callbacks.openHelp?.();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }

  const isBusy = (): boolean => {
    if (editingId) return true;
    if (document.querySelector("dialog[open]")) return true;
    const mp = document.getElementById("monthPicker");
    if (mp && !mp.hidden) return true;
    const a = document.activeElement;
    if (!a) return false;
    // Sau khi thêm xong, ô tiêu đề trống và form đã thu gọn thì không chặn render đồng bộ nền.
    if (
      a.id === "dayDlgAddTitle" &&
      !(a as HTMLInputElement).value.trim() &&
      !a.closest(".insp-add-form.open")
    ) {
      return false;
    }
    return !!(
      (a.matches && a.matches("input, select, textarea")) ||
      (a.closest && a.closest(".insp-add-form, .compact-form"))
    );
  };

  const bgRefresh = (): void => {
    if (isBusy() || pointerDown) {
      pendingRender = true;
      return;
    }
    const activeId = document.activeElement?.id || "";
    renderAll();
    if (activeId === "dayDlgAddTitle" && document.hasFocus?.()) {
      document.getElementById("dayDlgAddTitle")?.focus();
    }
  };

  const flushPending = (): void => {
    setTimeout(() => {
      if (pendingRender && !pointerDown && !isBusy()) renderAll();
    }, 0);
  };

  document.addEventListener("pointerdown", () => { pointerDown = true; }, true);
  document.addEventListener("pointerup", () => { pointerDown = false; flushPending(); }, true);
  document.addEventListener("pointercancel", () => { pointerDown = false; flushPending(); }, true);
  document.addEventListener("focusout", flushPending);
  setInterval(bgRefresh, 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") bgRefresh();
  });
  window.addEventListener("focus", bgRefresh);
  window.addEventListener("hashchange", () => {
    void applyHash();
  });

  if (bc) {
    bc.addEventListener("message", async e => {
      const msg = e.data as { type?: string; tabId?: string } | null;
      if (!msg || msg.type !== "sync-updated" || msg.tabId === tabId) return;
      const { state } = await loadIdbState();
      items = state.items;
      tombs = state.tombs;
      tagEntries = state.tags;
      meta = state.meta;
      baseline = { items: items.slice(), tombs: { ...tombs } };
      if (editingId && !items.some(it => it.id === editingId)) {
        editingId = null;
        editingWhere = null;
        hooks.onClearEditDraft?.();
      }
      lastUndo = null;
      if (!readonly) {
        bgRefresh();
        hooks.onTagsExternalChange?.();
        hooks.onBackupInfo?.();
      }
    });
  }

  async function checkPersist(): Promise<void> {
    const prev = storagePersisted;
    try {
      if (!navigator.storage || typeof navigator.storage.persisted !== "function") return;
      storagePersisted = await navigator.storage.persisted();
      if (!storagePersisted && typeof navigator.storage.persist === "function") {
        storagePersisted = await navigator.storage.persist();
      }
    } catch {
      storagePersisted = null;
    }
    if (storagePersisted !== prev) {
      if (hooks.onBackupInfo) hooks.onBackupInfo();
      else bgRefresh();
    }
  }

  function backupNudge(): [string, boolean] | null {
    if (readonly || items.length < 3) return null;
    const now = Date.now();
    const nudgedAt = Number(meta.nudgedAt) || 0;
    const lastBackupAt = Number(meta.lastBackupAt) || 0;
    if (now - nudgedAt < 3 * 864e5) return null;
    const days = lastBackupAt ? Math.floor((now - lastBackupAt) / 864e5) : null;
    if (days !== null && days < 14) return null;
    meta = { ...meta, nudgedAt: now };
    saveMeta();
    return [
      (days === null ? "Bạn chưa sao lưu lần nào." : "Đã " + days + " ngày chưa sao lưu.") +
        " Dữ liệu chỉ nằm trong trình duyệt này: vào Công cụ → Xuất JSON để giữ một bản an toàn.",
      false,
    ];
  }

  async function init(): Promise<void> {
    const mig = await migrateIfNeeded();
    items = mig.items;
    tombs = mig.tombs;
    tagEntries = mig.tags;
    meta = mig.meta;
    baseline = { items: items.slice(), tombs: { ...tombs } };

    syncClient.bindWindowEvents();

    const hasPlan = location.hash.startsWith("#plan=");
    if (hasPlan) {
      await applyHash();
      const note = mig.note || backupNudge();
      if (note) say(note[0], note[1]);
    } else {
      hooks.onBanner?.(null, false, false);
      const note = mig.note || backupNudge();
      if (note) say(note[0], note[1]);
      renderAll();
      void syncClient.syncNow("auto");
    }

    void checkPersist();
  }

  return {
    init,
    getState: (): ControllerState => ({
      T,
      NOW,
      sel,
      end,
      rangeMode,
      awaitEnd,
      view: { ...view },
      calView,
      readonly,
      agendaFilter,
      agendaTag,
      searchQuery,
      editingId,
      editingWhere,
      preview,
      edgePick,
      detailAfterEdge,
      lastUndo,
      items,
      data: data(),
    }),
    range,
    listOf,
    dueListOf,
    monthStats: (y: number) => monthStats(y, data(), T, NOW),
    filteredAgenda,
    select,
    setRangePreview,
    cancelRangePreview,
    commitRangeGesture,
    setCalView,
    stepView,
    moveView,
    jumpMonth,
    goToday,
    gotoDate,
    toggleRangeMode,
    pickRangeEdge,
    clearRange,
    setAgendaFilter,
    setAgendaTag,
    setSearchQuery,
    addItem,
    addRangeItems,
    toggleDone,
    lockItem,
    unlockItem,
    toggleSubtask,
    deleteItem,
    startEdit,
    cancelEdit,
    saveEdit,
    rescheduleItem,
    rescheduleAllOverdueToday,
    beginReplan,
    replanStep,
    endReplan,
    undoLast,
    exportJSON,
    exportICS,
    backupInfo,
    prepareImport,
    applyImport,
    requestPurgeDone,
    getTags: (): TagItem[] => toActiveTags(tagEntries),
    addTag,
    updateTag,
    deleteTag,
    resetDefaultTags,
    runConfirm,
    generateShareLink,
    toggleReadonlyPreview,
    exitReadonly,
    copyText,
    say,
    syncNow: (trigger: "auto" | "manual" = "manual") => syncClient.syncNow(trigger),
    getSyncStatus: () => syncClient.getStatus(),
    bindShortcuts,
    renderAll,
  };
}

export type AppController = ReturnType<typeof createController>;
