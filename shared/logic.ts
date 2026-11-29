import type {
  AgendaFilter,
  AgendaSummary,
  BarSpec,
  BarTone,
  CleanV2Result,
  CompactPayload,
  DayInfo,
  DeadlineBadge,
  DeadlineItem,
  MergeItemsResult,
  ParseImportResult,
  ReplanOption,
  RecurrenceRule,
  SpanInfo,
  TagItem,
  TagSyncEntry,
  TombMap,
} from "./types.js";

export const WD = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"] as const;
export const WD_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;
export const STORE_V2 = "calendar.deadlines.v2";
export const STORE_TAGS = "calendar.tags.v1";
export const LEGACY_V1 = "calendar.notes.v1";
export const SOON_DAYS = 7;
export const MAX_ITEMS = 2000;
export const MAX_TAGS = 60;
export const MAX_BATCH_DAYS = 60;
export const TITLE_MAX = 500;
export const TAG_MAX = 24;
export const ID_MAX = 64;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DAY_LOAD_HEAVY = 5;
export const TOMB_TTL = 180 * 864e5;
export const MAX_TOMBS = 5000;

export const DEFAULT_TAGS: TagItem[] = [
  { name: "Công việc", color: "#2383e2" },
  { name: "Họp",       color: "#8b5cf6" },
  { name: "Tài chính", color: "#d97706" },
  { name: "Báo cáo",   color: "#db2777" },
  { name: "Cá nhân",   color: "#10b981" },
  { name: "Học tập",   color: "#4f46e5" },
];

// ---------- ngày & giờ ----------
export const pad = (n: number): string => String(n).padStart(2, "0");

export const key = (d: Date): string =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export const parse = (k: string): Date => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const validKey = (k: unknown): k is string =>
  typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && key(parse(k)) === k;

const dayNum = (d: Date): number =>
  Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

export const diff = (a: string, b: string): number => dayNum(parse(b)) - dayNum(parse(a));

/** Số ngày T2–T6 trong [a, b], a <= b. */
export function countWeekdays(a: string, b: string): number {
  if (!validKey(a) || !validKey(b)) return 0;
  const total = diff(a, b) + 1;
  if (total <= 0) return 0;
  const full = Math.floor(total / 7);
  let n = full * 5;
  let dow = parse(a).getDay();
  for (let i = 0; i < total % 7; i++) {
    if (dow !== 0 && dow !== 6) n++;
    dow = (dow + 1) % 7;
  }
  return n;
}

export const addDays = (k: string, n: number): string => {
  const d = parse(k);
  d.setDate(d.getDate() + n);
  return key(d);
};

export function computeNextOccurrence(date: string, rule: RecurrenceRule): string {
  if (rule === "daily") return addDays(date, 1);
  if (rule === "weekly") return addDays(date, 7);
  if (rule === "weekdays") {
    const day = parse(date).getDay();
    return addDays(date, day === 5 ? 3 : day === 6 ? 2 : 1);
  }
  const d = parse(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return key(d);
}

export function createNextRecurrenceItem(item: DeadlineItem): DeadlineItem | null {
  if (!item.recurrence) return null;
  const date = computeNextOccurrence(item.date, item.recurrence);
  return {
    ...item,
    id: genId(),
    date,
    startDate: item.startDate ? addDays(item.startDate, diff(item.date, date)) : null,
    done: false,
    doneAt: null,
    updatedAt: Date.now(),
    ...(item.subtasks ? { subtasks: item.subtasks.map(sub => ({ ...sub, done: false })) } : {}),
  };
}

export const RECURRENCE_LABELS: Record<RecurrenceRule, string> = {
  daily: "Hàng ngày", weekly: "Hàng tuần", monthly: "Hàng tháng", weekdays: "Ngày làm việc (T2-T6)",
};

export const fmt = (k: string): string => {
  const d = parse(k);
  return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear();
};

export const fmtDM = (k: string): string => {
  const d = parse(k);
  return pad(d.getDate()) + "/" + pad(d.getMonth() + 1);
};

export const longFmt = (k: string): string => WD[parse(k).getDay()] + ", " + fmt(k);

export const shortDow = (k: string): string => WD_SHORT[parse(k).getDay()];

export const isoWeek = (k: string): number => {
  const d = parse(k);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
};

export const dayOfYear = (k: string): number => diff(parse(k).getFullYear() + "-01-01", k) + 1;

export const getTodayKey = (d: Date = new Date()): string => key(d);

export const getNowHHMM = (d: Date = new Date()): string => pad(d.getHours()) + ":" + pad(d.getMinutes());

// ---------- mô hình DeadlineItem v2 ----------
export function genId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") {
    try {
      return c.randomUUID();
    } catch {
      /* ngữ cảnh không an toàn: dùng fallback */
    }
  }
  return (
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 6)
  );
}

export const validId = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= ID_MAX;

export const epoch = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;

export function normalizeTagName(s: unknown): string {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^#+/, "")
    .slice(0, TAG_MAX)
    .trim();
}

// Gấp chữ để tìm kiếm: bỏ dấu tiếng Việt (NFD), đ → d, chữ thường. "Họp" và "hop" khớp nhau.
export function fold(s: unknown): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase();
}

// Khớp truy vấn với tên việc hoặc nhãn; "#" đầu truy vấn chỉ nhắm tới nhãn.
export function matchesQuery(it: Pick<DeadlineItem, "title" | "tag">, q: unknown): boolean {
  const fq = fold(q).trim();
  if (!fq) return true;
  const tagOnly = fq.startsWith("#");
  const needle = tagOnly ? fq.slice(1) : fq;
  const tag = fold(it.tag);
  if (tagOnly) return !!tag && tag.includes(needle);
  return fold(it.title).includes(needle) || (!!tag && tag.includes(needle));
}

export function tagKey(s: unknown): string {
  const norm = normalizeTagName(s);
  if (!norm) return "";
  const slug = norm
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "raw:" + norm.toLowerCase();
}

export interface QuickAddParsed {
  cleanTitle: string;
  date?: string;
  time?: string;
  tag?: string;
  urgent?: boolean;
  recurrence?: RecurrenceRule;
  matched: { dateText?: string; timeText?: string; tagText?: string; urgentText?: string; recurrenceText?: string };
}

export function parseQuickAdd(rawTitle: string, baseDate: string, existingTags: TagItem[]): QuickAddParsed {
  const result: QuickAddParsed = { cleanTitle: rawTitle, matched: {} };
  const ranges: Array<[number, number]> = [];
  const accept = (match: RegExpExecArray, field: keyof QuickAddParsed["matched"]) => {
    const start = match.index + match[1].length;
    const end = start + match[2].length;
    if (ranges.some(([a, b]) => start < b && end > a)) return false;
    ranges.push([start, end]);
    result.matched[field] = match[2];
    return true;
  };
  const recurrenceRe = /(^|[^\p{L}\p{N}])((?:lặp\s+hàng\s+ngày|mỗi\s+ngày|lặp\s+hàng\s+tuần|mỗi\s+tuần|lặp\s+hàng\s+tháng|mỗi\s+tháng|(?:lặp\s+)?ngày\s+làm\s+việc))(?![\p{L}\p{N}])/giu;
  for (const m of rawTitle.matchAll(recurrenceRe)) {
    if (!accept(m, "recurrenceText")) continue;
    const text = m[2].toLocaleLowerCase("vi");
    result.recurrence = /làm\s+việc/u.test(text) ? "weekdays" : /tuần/u.test(text) ? "weekly" : /tháng/u.test(text) ? "monthly" : "daily";
    break;
  }
  if (validKey(baseDate)) {
    const dateRe = /(^|[^\p{L}\p{N}])((?:ngày\s+kia|ngày\s+mai|hôm\s+nay|thứ\s*[2-7]|chủ\s+nhật|t[2-7]|cn|nay|mai|mốt|\d{1,2}\/\d{1,2}(?:\/\d{4})?))(?![\p{L}\p{N}/])/giu;
    for (const m of rawTitle.matchAll(dateRe)) {
      const text = m[2].toLocaleLowerCase("vi").replace(/\s+/g, " ");
      let date: string | undefined;
      if (text === "hôm nay" || text === "nay") date = baseDate;
      else if (text === "ngày mai" || text === "mai") date = addDays(baseDate, 1);
      else if (text === "ngày kia" || text === "mốt") date = addDays(baseDate, 2);
      else if (/^(?:thứ\s*[2-7]|t[2-7]|chủ nhật|cn)$/.test(text)) {
        const target = text === "cn" || text === "chủ nhật" ? 0 : Number(text.slice(-1)) - 1;
        date = addDays(baseDate, (target - parse(baseDate).getDay() + 7) % 7);
      } else {
        const parts = text.split("/").map(Number);
        let year = parts[2] ?? Number(baseDate.slice(0, 4));
        let candidate = `${year}-${pad(parts[1])}-${pad(parts[0])}`;
        if (validKey(candidate) && parts.length === 2 && candidate < baseDate) {
          year++;
          candidate = `${year}-${pad(parts[1])}-${pad(parts[0])}`;
        }
        if (validKey(candidate)) date = candidate;
      }
      if (date && accept(m, "dateText")) { result.date = date; break; }
    }
  }
  const timeRe = /(^|[^\p{L}\p{N}])((?:\d{1,2}:\d{2}|\d{1,2}h(?:\d{1,2})?(?:\s*(?:sáng|chiều|tối))?|\d{1,2}\s*(?:am|pm)))(?![\p{L}\p{N}:])/giu;
  for (const m of rawTitle.matchAll(timeRe)) {
    const parts = /^(\d{1,2})(?::(\d{2})|h(\d{1,2})?)?\s*(sáng|chiều|tối|am|pm)?$/iu.exec(m[2]);
    if (!parts) continue;
    let hour = Number(parts[1]);
    const minute = Number(parts[2] ?? parts[3] ?? 0);
    const period = parts[4]?.toLocaleLowerCase("vi");
    if (period) {
      if (hour < 1 || hour > 12) continue;
      if (period === "pm" || period === "chiều" || period === "tối") hour = hour % 12 + 12;
      else hour %= 12;
    }
    if (hour > 23 || minute > 59) continue;
    if (accept(m, "timeText")) { result.time = `${pad(hour)}:${pad(minute)}`; break; }
  }
  const tagRe = /(^|[^\p{L}\p{N}_#])(#[\p{L}\p{N}_-]+)(?![\p{L}\p{N}_-])/gu;
  for (const m of rawTitle.matchAll(tagRe)) {
    const tag = existingTags.find(t => tagKey(t.name) === tagKey(m[2].slice(1)));
    if (tag && accept(m, "tagText")) { result.tag = tag.name; break; }
  }
  const urgentRe = /(^|[^\p{L}\p{N}_])(!(?:gap|urgent))(?![\p{L}\p{N}_])|(^|[\p{L}\p{N}])(!)(?![\p{L}\p{N}_!])/giu;
  for (const found of rawTitle.matchAll(urgentRe)) {
    const m = [found[0], found[1] ?? found[3], found[2] ?? found[4]] as unknown as RegExpExecArray;
    m.index = found.index;
    if (accept(m, "urgentText")) { result.urgent = true; break; }
  }
  result.cleanTitle = ranges.sort((a, b) => b[0] - a[0]).reduce((text, [a, b]) => text.slice(0, a) + text.slice(b), rawTitle).replace(/\s+/g, " ").trim();
  return result;
}

export function normalizeHex(c: unknown): string | null {
  if (typeof c !== "string") return null;
  const m = c.trim().match(/^#?([0-9a-fA-F]{6})$/);
  return m ? "#" + m[1].toLowerCase() : null;
}

export const validHex = (c: unknown): boolean => normalizeHex(c) !== null;

export const UNLOCK_PHRASE = "xác nhận đã làm xong";

export function matchesUnlockConfirmation(taskTitle: string, phrase: string, title: string): boolean {
  // A textarea exposes CRLF and CR as LF; all other internal characters stay exact.
  return phrase.trim() === UNLOCK_PHRASE && title.trim().replace(/\r\n?/g, "\n") === taskTitle.trim().replace(/\r\n?/g, "\n");
}

export function cleanItem(raw: unknown, now = Date.now()): DeadlineItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const title = typeof r.title === "string" ? r.title.trim().slice(0, TITLE_MAX) : "";
  if (!title || !validKey(r.date)) return null;
  const done = r.done === true;
  const updatedAt = epoch(r.updatedAt) ?? now;
  const startDate = validKey(r.startDate) && r.startDate < r.date ? r.startDate : null;
  const subtasks: NonNullable<DeadlineItem["subtasks"]> = [];
  const ids = new Set<string>();
  if (Array.isArray(r.subtasks)) {
    for (const value of r.subtasks) {
      if (!value || typeof value !== "object") continue;
      const sub = value as Record<string, unknown>;
      const text = typeof sub.text === "string" ? sub.text.trim().slice(0, 120).trim() : "";
      if (!text) continue;
      let id = validId(sub.id) ? sub.id : genId();
      while (ids.has(id)) id = genId();
      ids.add(id);
      subtasks.push({ id, text, done: sub.done === true });
      if (subtasks.length === 20) break;
    }
  }
  return {
    id: validId(r.id) ? r.id : genId(),
    title,
    startDate,
    date: r.date,
    time: typeof r.time === "string" && TIME_RE.test(r.time) ? r.time : null,
    priority: r.priority === "urgent" ? "urgent" : "normal",
    tag: typeof r.tag === "string" ? normalizeTagName(r.tag) : "",
    done,
    doneAt: done ? (epoch(r.doneAt) ?? updatedAt) : null,
    ...(!done && r.locked === true ? { locked: true as const } : {}),
    recurrence: r.recurrence === "daily" || r.recurrence === "weekly" || r.recurrence === "monthly" || r.recurrence === "weekdays" ? r.recurrence : null,
    ...(subtasks.length ? { subtasks } : {}),
    updatedAt,
  };
}

export function subtaskProgress(it: DeadlineItem): { total: number; done: number; pct: number } | null {
  const total = it.subtasks?.length || 0;
  if (!total) return null;
  const done = it.subtasks!.filter((sub) => sub.done).length;
  return { total, done, pct: Math.round(done * 100 / total) };
}

// ---------- khoảng ngày của deadline ----------
export function spansDay(it: DeadlineItem | null | undefined, k: string): boolean {
  if (!it || !validKey(k)) return false;
  return it.startDate ? it.startDate <= k && k <= it.date : it.date === k;
}

export function spanInfo(it: DeadlineItem | null | undefined, k: string): SpanInfo {
  if (!it || !it.startDate) {
    return { isSpan: false, totalDays: 1, dayIndex: k === it?.date ? 1 : 0, role: "single" };
  }
  const totalDays = diff(it.startDate, it.date) + 1;
  if (k < it.startDate || k > it.date) {
    return { isSpan: true, totalDays, dayIndex: 0, role: "outside" };
  }
  const dayIndex = diff(it.startDate, k) + 1;
  const role = k === it.startDate ? "start" : k === it.date ? "end" : "mid";
  return { isSpan: true, totalDays, dayIndex, role };
}

export function overlapsRange(it: DeadlineItem | null | undefined, r0: string, r1: string): boolean {
  if (!it) return false;
  const s = it.startDate || it.date;
  return s <= r1 && it.date >= r0;
}

// Nhận { version: 2, items } hoặc mảng; trả { items, skipped (vượt MAX_ITEMS), invalid }.
export function cleanV2(src: unknown, now = Date.now()): CleanV2Result {
  const list = Array.isArray(src)
    ? src
    : src && typeof src === "object" && Array.isArray((src as Record<string, unknown>).items)
      ? ((src as Record<string, unknown>).items as unknown[])
      : null;
  const items: DeadlineItem[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  let invalid = 0;
  if (!list) return { items, skipped, invalid };
  for (const raw of list) {
    const it = cleanItem(raw, now);
    if (!it) {
      invalid++;
      continue;
    }
    if (items.length >= MAX_ITEMS) {
      skipped++;
      continue;
    }
    if (seen.has(it.id)) it.id = genId();
    seen.add(it.id);
    items.push(it);
  }
  return { items, skipped, invalid };
}

export function cleanTags(src: unknown): TagItem[] {
  const list = Array.isArray(src)
    ? src
    : src && typeof src === "object" && Array.isArray((src as Record<string, unknown>).tags)
      ? ((src as Record<string, unknown>).tags as unknown[])
      : null;
  if (!list) return [];
  const out: TagItem[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const name = typeof r.name === "string" ? normalizeTagName(r.name) : "";
    const k = tagKey(name);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push({ name, color: normalizeHex(r.color) || "#7a7872" });
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

export function seedDefaultSyncTags(): TagSyncEntry[] {
  return DEFAULT_TAGS.map(t => ({
    tagKey: tagKey(t.name),
    name: t.name,
    color: t.color,
    updatedAt: 0,
    deletedAt: null,
  }));
}

export function toActiveTags(entries: TagSyncEntry[]): TagItem[] {
  const out: TagItem[] = [];
  for (const e of entries) {
    if (e.deletedAt !== null) continue;
    if (!e.name) continue;
    out.push({ name: e.name, color: e.color });
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

export function cleanSyncTags(src: unknown, now = Date.now()): TagSyncEntry[] {
  const list = Array.isArray(src)
    ? src
    : src && typeof src === "object" && Array.isArray((src as Record<string, unknown>).tags)
      ? ((src as Record<string, unknown>).tags as unknown[])
      : null;
  if (!list) return [];
  const byKey = new Map<string, TagSyncEntry>();
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const name = typeof r.name === "string" ? normalizeTagName(r.name) : "";
    const rawKey = typeof r.tagKey === "string" ? r.tagKey.trim().slice(0, ID_MAX) : "";
    const rawDel = epoch(r.deletedAt);
    const k = tagKey(name) || (rawDel !== null && rawKey ? rawKey : "");
    if (!k) continue;
    const updatedAt = epoch(r.updatedAt) ?? now;
    let deletedAt = rawDel !== null && rawDel <= now + 864e5 ? rawDel : null;
    if (deletedAt !== null && updatedAt > deletedAt) deletedAt = null;
    if (deletedAt !== null && now - deletedAt > TOMB_TTL) continue;
    if (deletedAt === null && !name) continue;
    const entry: TagSyncEntry = {
      tagKey: k,
      name: name || rawKey,
      color: normalizeHex(r.color) || "#7a7872",
      updatedAt,
      deletedAt,
    };
    const prev = byKey.get(k);
    if (!prev) {
      byKey.set(k, entry);
    } else {
      const prevScore = Math.max(prev.updatedAt, prev.deletedAt ?? 0);
      const nextScore = Math.max(entry.updatedAt, entry.deletedAt ?? 0);
      if (nextScore > prevScore) byKey.set(k, entry);
    }
  }
  const active: TagSyncEntry[] = [];
  const tombs: TagSyncEntry[] = [];
  for (const e of byKey.values()) {
    if (e.deletedAt === null) {
      if (active.length < MAX_TAGS) active.push(e);
    } else {
      tombs.push(e);
    }
  }
  tombs.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  return [...active, ...tombs.slice(0, MAX_TOMBS)];
}

// Nhận { "YYYY-MM-DD": string[] } hoặc { version: 1, notes }.
export function migrateV1(src: unknown, now = Date.now()): CleanV2Result {
  let notes = src;
  if (src && typeof src === "object" && !Array.isArray(src)) {
    const rec = src as Record<string, unknown>;
    if (rec.notes && typeof rec.notes === "object") notes = rec.notes;
  }
  if (!notes || typeof notes !== "object" || Array.isArray(notes)) {
    return { items: [], skipped: 0, invalid: 0 };
  }
  const map = notes as Record<string, unknown>;
  const out: Record<string, unknown>[] = [];
  for (const k of Object.keys(map).sort()) {
    if (!validKey(k) || !Array.isArray(map[k])) continue;
    for (const t of map[k] as unknown[]) {
      if (typeof t !== "string") continue;
      out.push({
        title: t,
        date: k,
        time: null,
        priority: "normal",
        tag: "",
        done: false,
        doneAt: null,
        updatedAt: now,
      });
    }
  }
  return cleanV2(out, now);
}

// JSON nhập: v2 ({version:2, items}), v1 ({version:1, notes}) hoặc object v1 trần. Ném lỗi nếu không có mục hợp lệ.
export function parseImport(obj: unknown, now = Date.now()): ParseImportResult {
  if (!obj || typeof obj !== "object") throw new Error("format");
  const rec = obj as Record<string, unknown>;
  const isV2 = rec.version === 2 || Array.isArray(rec.items) || Array.isArray(obj);
  const r = isV2 ? cleanV2(obj, now) : migrateV1(obj, now);
  if (!r.items.length) throw new Error("empty");
  return {
    items: r.items,
    skipped: r.skipped,
    invalid: r.invalid,
    tags: Array.isArray(rec.tags) ? cleanTags(rec.tags) : null,
    tombs: cleanTombs(rec.tombs, now),
  };
}

// ---------- quá hạn, đếm ngược, trạng thái ngày ----------
export function isOverdue(item: DeadlineItem, today: string, nowHHMM: string): boolean {
  if (item.done) return false;
  return item.date < today || (item.date === today && item.time !== null && item.time < nowHHMM);
}

export function badge(item: DeadlineItem, today: string, nowHHMM: string): DeadlineBadge | null {
  if (item.done) return null;
  const n = diff(today, item.date);
  if (n < 0) return { text: "QUÁ " + -n + " NGÀY", kind: "over" };
  if (n === 0) {
    return isOverdue(item, today, nowHHMM)
      ? { text: "QUÁ GIỜ", kind: "over" }
      : { text: "HÔM NAY", kind: "today" };
  }
  return { text: "CÒN " + n + " NGÀY", kind: "left" };
}

// open = chưa xong & chưa quá hạn; overdue = chưa xong & quá hạn; done = đã xong.
export function dayInfo(list: DeadlineItem[], today: string, nowHHMM: string): DayInfo {
  const info: DayInfo = { total: list.length, open: 0, overdue: 0, done: 0 };
  for (const it of list) {
    if (it.done) info.done++;
    else if (isOverdue(it, today, nowHHMM)) info.overdue++;
    else info.open++;
  }
  return info;
}

// Quy tắc vạch #bars, ưu tiên theo thứ tự; vạch chọn/khoảng giữ chiều cao gốc và đổi sang xanh.
export function barSpec(info: DayInfo, o: { isToday?: boolean; monthStart?: boolean; isSel?: boolean }): BarSpec {
  let h: number;
  let tone: BarTone;
  if (o.isToday) {
    h = 56;
    tone = "ink";
  } else if (info.overdue) {
    h = 48;
    tone = "red";
  } else if (info.open) {
    h = 44;
    tone = "ink";
  } else if (info.done) {
    h = 36;
    tone = "gray";
  } else if (o.monthStart) {
    h = 32;
    tone = "ink";
  } else {
    h = 18;
    tone = "ink";
  }
  if (o.isSel) tone = "blue";
  return { h, tone };
}

// ---------- sắp xếp (Array.prototype.sort ổn định) ----------
const cmpTime = (a: DeadlineItem, b: DeadlineItem): number =>
  a.time === b.time ? 0 : a.time === null ? 1 : b.time === null ? -1 : a.time < b.time ? -1 : 1;
const cmpPri = (a: DeadlineItem, b: DeadlineItem): number =>
  (b.priority === "urgent" ? 1 : 0) - (a.priority === "urgent" ? 1 : 0);
const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/* Trong một ngày: việc chưa xong trước; trong đó Gấp lên đầu, rồi theo giờ (không giờ xếp cuối) — cùng quy tắc với sortAgenda. */
export const sortDay = (items: DeadlineItem[]): DeadlineItem[] =>
  items.toSorted((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.done ? 0 : cmpPri(a, b) || cmpTime(a, b)));

/* Theo hạn: ngày sớm trước; trong cùng một ngày, việc Gấp lên đầu, rồi theo giờ (không giờ xếp cuối). */
export const sortAgenda = (items: DeadlineItem[]): DeadlineItem[] =>
  items.toSorted((a, b) => cmpStr(a.date, b.date) || cmpPri(a, b) || cmpTime(a, b));

export const sortDone = (items: DeadlineItem[]): DeadlineItem[] =>
  items.toSorted((a, b) => (b.doneAt || 0) - (a.doneAt || 0) || cmpStr(b.date, a.date));

// ---------- Agenda ----------
// "Cần làm": quá hạn + chưa xong từ hôm nay tới hết SOON_DAYS ngày tới (CÒN 0..7 NGÀY).
const isTodo = (it: DeadlineItem, today: string): boolean => !it.done && diff(today, it.date) <= SOON_DAYS;

export function agendaList(
  items: DeadlineItem[],
  filter: AgendaFilter,
  today: string,
  nowHHMM: string,
  tag = "",
): DeadlineItem[] {
  let list: DeadlineItem[];
  if (filter === "overdue") list = items.filter(it => isOverdue(it, today, nowHHMM));
  else if (filter === "open") list = items.filter(it => !it.done);
  else if (filter === "done") list = items.filter(it => it.done);
  // "soon" / "upcoming": như "todo" / "open" nhưng bỏ việc quá hạn (đã có mục Quá hạn riêng, không liệt kê hai lần)
  else if (filter === "soon") list = items.filter(it => isTodo(it, today) && !isOverdue(it, today, nowHHMM));
  else if (filter === "upcoming") list = items.filter(it => !it.done && !isOverdue(it, today, nowHHMM));
  else list = items.filter(it => isTodo(it, today));
  const tk = tagKey(tag);
  if (tk) list = list.filter(it => tagKey(it.tag) === tk);
  return filter === "done" ? sortDone(list) : sortAgenda(list);
}

export function summary(items: DeadlineItem[], today: string, nowHHMM: string): AgendaSummary {
  let overdue = 0;
  let todo = 0;
  for (const it of items) {
    if (!isTodo(it, today)) continue;
    todo++;
    if (isOverdue(it, today, nowHHMM)) overdue++;
  }
  return { overdue, soon: todo - overdue, todo };
}

export const allTags = (items: DeadlineItem[]): string[] =>
  [...new Set(items.map(it => it.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));

// ---------- Lên lại kế hoạch (việc quá hạn) ----------
// Số việc chưa xong đang nằm ở ngày k (bỏ qua các id trong `except`, vd. chính việc đang dời).
export function openLoad(items: DeadlineItem[], k: string, except?: Set<string>): number {
  let n = 0;
  for (const it of items) if (!it.done && it.date === k && !(except && except.has(it.id))) n++;
  return n;
}

// Các mốc gợi ý khi chọn ngày mới: hôm nay, ngày mai, thứ Hai tới (luôn sau hôm nay), +1 tuần.
export function replanOptions(today: string): ReplanOption[] {
  const dow = parse(today).getDay();
  const toMon = (8 - dow) % 7 || 7;
  return [
    { key: "today", label: "Hôm nay", date: today },
    { key: "tomorrow", label: "Ngày mai", date: addDays(today, 1) },
    { key: "monday", label: "Đầu tuần sau", date: addDays(today, toMon) },
    { key: "week", label: "+1 tuần", date: addDays(today, 7) },
  ];
}

// Dời sang ngày mới: giữ giờ, trừ khi dời về hôm nay mà giờ đã qua.
export function replanTo(
  item: DeadlineItem,
  date: string,
  today: string,
  nowHHMM: string,
  now = Date.now(),
): DeadlineItem {
  const time = item.time && date === today && item.time < nowHHMM ? null : item.time;
  const startDate = item.startDate ? addDays(date, -diff(item.startDate, item.date)) : null;
  return { ...item, startDate, date, time, done: false, doneAt: null, updatedAt: now };
}

// ---------- bia mộ (tombstone) cho mục đã xóa ----------
// tombs = { [id]: thời điểm xóa (epoch ms) }. Dùng để phép gộp biết mục đã bị xóa ở máy khác,
// thay vì "hồi sinh" nó từ file cũ. Giữ TOMB_TTL ngày, tối đa MAX_TOMBS mục mới nhất.
export function cleanTombs(src: unknown, now = Date.now()): TombMap {
  const out: TombMap = {};
  if (!src || typeof src !== "object" || Array.isArray(src)) return out;
  const rows: [string, number][] = [];
  for (const [id, ts] of Object.entries(src as Record<string, unknown>)) {
    const t = epoch(ts);
    if (validId(id) && t !== null && t <= now + 864e5 && now - t <= TOMB_TTL) rows.push([id, t]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  for (const [id, ts] of rows.slice(0, MAX_TOMBS)) out[id] = ts;
  return out;
}

export function mergeTombs(a?: TombMap | null, b?: TombMap | null): TombMap {
  const out: TombMap = { ...(a || {}) };
  for (const [id, ts] of Object.entries(b || {})) {
    if (!(out[id] >= ts)) out[id] = ts;
  }
  return out;
}

// So danh sách trước/sau một thao tác: id biến mất → thêm bia mộ; id xuất hiện lại (vd. Hoàn tác)
// → bỏ bia mộ và nâng updatedAt để bản khôi phục thắng bia mộ ở máy khác.
export function trackDeletes(
  previous: Iterable<DeadlineItem>,
  list: DeadlineItem[],
  tombs: TombMap,
  now = Date.now(),
): { items: DeadlineItem[]; tombs: TombMap } {
  const out: TombMap = { ...(tombs || {}) };
  const cur = new Set<string>();
  const items = list.map(it => {
    cur.add(it.id);
    const deletedAt = out[it.id];
    if (deletedAt === undefined) return it;
    delete out[it.id];
    const updatedAt = Math.max(now, deletedAt + 1, it.updatedAt);
    return it.updatedAt === updatedAt ? it : { ...it, updatedAt };
  });
  for (const { id, updatedAt } of previous) {
    if (!cur.has(id) && out[id] === undefined) out[id] = Math.max(now, updatedAt);
  }
  return { items, tombs: out };
}

// ---------- gộp khi nhập (last-writer-wins theo từng mục) ----------
// Quy tắc: cùng id → bản có updatedAt lớn hơn thắng; mục mới trùng nội dung (ngày+tiêu đề+giờ) bị bỏ qua;
// bia mộ mới hơn (>=) updatedAt của mục → mục bị xóa. Kết quả không phụ thuộc thứ tự nhập và nhập lặp lại không đổi gì.
export const dupKey = (it: DeadlineItem): string =>
  it.date + "|" + (it.startDate || "") + "|" + it.title.trim() + "|" + (it.time || "");

export function mergeItems(
  local: DeadlineItem[],
  incoming: DeadlineItem[],
  localTombs: TombMap = {},
  incomingTombs: TombMap = {},
): MergeItemsResult {
  const tombs = mergeTombs(localTombs, incomingTombs);
  const dead = (it: DeadlineItem): boolean => tombs[it.id] !== undefined && tombs[it.id] >= it.updatedAt;
  const out: DeadlineItem[] = [];
  let removed = 0;
  for (const it of local) {
    if (dead(it)) removed++;
    else out.push(it);
  }
  const byId = new Map<string, number>(out.map((it, i) => [it.id, i]));
  const keys = new Set<string>(out.map(dupKey));
  let added = 0;
  let updated = 0;
  let same = 0;
  for (const it of incoming) {
    if (dead(it)) {
      if (!byId.has(it.id)) same++;
      continue;
    }
    if (byId.has(it.id)) {
      const i = byId.get(it.id)!;
      if (it.updatedAt > out[i].updatedAt) {
        out[i] = it;
        keys.add(dupKey(it));
        updated++;
      } else {
        same++;
      }
    } else if (keys.has(dupKey(it))) {
      same++;
    } else {
      byId.set(it.id, out.length);
      keys.add(dupKey(it));
      out.push(it);
      added++;
    }
  }
  for (const it of out) delete tombs[it.id];
  return { items: out, tombs, added, updated, same, removed };
}

// ---------- xuất iCalendar (.ics, RFC 5545) để lịch hệ thống nhắc ----------
const ICS_TZ = "Asia/Ho_Chi_Minh";
const icsEsc = (s: unknown): string =>
  String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

// Gấp dòng dài hơn 75 octet (UTF-8), không cắt giữa ký tự.
function icsFold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = "";
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > limit) {
      parts.push(cur);
      cur = "";
      size = 0;
      limit = 74;
    }
    cur += ch;
    size += n;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

const icsStamp = (ms: number): string =>
  new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Chỉ xuất mục chưa xong. Có giờ: sự kiện 30 phút, nhắc trước 30 phút (Gấp: thêm nhắc trước 1 ngày).
// Không giờ: sự kiện cả ngày, nhắc 9:00 sáng hôm đó (Gấp: thêm 9:00 hôm trước).
export function toICS(items: DeadlineItem[], now = Date.now()): { text: string; count: number } {
  const L: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lich Deadline//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Lịch Deadline",
    "X-WR-TIMEZONE:" + ICS_TZ,
    "BEGIN:VTIMEZONE",
    "TZID:" + ICS_TZ,
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0700",
    "TZOFFSETTO:+0700",
    "TZNAME:ICT",
    "END:STANDARD",
    "END:VTIMEZONE",
  ];
  const alarm = (trigger: string, title: string): string[] => [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + icsEsc(title),
    "TRIGGER;RELATED=START:" + trigger,
    "END:VALARM",
  ];
  let count = 0;
  for (const it of sortAgenda(items.filter(x => !x.done))) {
    const ymd = it.date.replace(/-/g, "");
    const sum = (it.priority === "urgent" ? "[Gấp] " : "") + it.title;
    L.push(
      "BEGIN:VEVENT",
      "UID:" + it.id + "@lich-deadline",
      "DTSTAMP:" + icsStamp(now),
      "LAST-MODIFIED:" + icsStamp(it.updatedAt || now),
    );
    if (it.time) {
      const [h, m] = it.time.split(":").map(Number);
      const endMin = Math.min(h * 60 + m + 30, 23 * 60 + 59);
      L.push(
        "DTSTART;TZID=" + ICS_TZ + ":" + ymd + "T" + pad(h) + pad(m) + "00",
        "DTEND;TZID=" + ICS_TZ + ":" + ymd + "T" + pad(Math.floor(endMin / 60)) + pad(endMin % 60) + "00",
      );
      if (it.startDate) {
        L.push("DESCRIPTION:" + icsEsc("Khoảng thực hiện: " + fmt(it.startDate) + " - " + fmt(it.date)));
      }
    } else {
      const startYmd = (it.startDate || it.date).replace(/-/g, "");
      L.push(
        "DTSTART;VALUE=DATE:" + startYmd,
        "DTEND;VALUE=DATE:" + addDays(it.date, 1).replace(/-/g, ""),
        "TRANSP:TRANSPARENT",
      );
    }
    L.push("SUMMARY:" + icsEsc(sum));
    if (it.tag) L.push("CATEGORIES:" + icsEsc(it.tag));
    if (it.priority === "urgent") L.push("PRIORITY:1");
    L.push(...alarm(it.time ? "-PT30M" : "PT9H", sum));
    if (it.priority === "urgent") L.push(...alarm(it.time ? "-P1D" : "-PT15H", sum));
    L.push("END:VEVENT");
    count++;
  }
  L.push("END:VCALENDAR");
  return { text: L.map(icsFold).join("\r\n") + "\r\n", count };
}

// ---------- link chia sẻ #plan= ----------
export const toCompact = (items: DeadlineItem[]): CompactPayload => ({
  v: 2,
  d: items.map(it => {
    const row: (string | number | NonNullable<DeadlineItem["subtasks"]>)[] = [
      it.date,
      it.title,
      it.time || "",
      it.priority === "urgent" ? 1 : 0,
      it.tag,
      it.done ? 1 : 0,
    ];
    if (it.startDate || it.subtasks?.length || it.recurrence) row.push(it.startDate || "");
    if (it.subtasks?.length || it.recurrence) row.push(it.subtasks || []);
    if (it.recurrence) row.push(it.recurrence);
    return row;
  }),
});

export function fromCompact(payload: unknown, now = Date.now()): CleanV2Result {
  const rows =
    payload && typeof payload === "object" && Array.isArray((payload as Record<string, unknown>).d)
      ? ((payload as Record<string, unknown>).d as unknown[])
      : [];
  return cleanV2(
    rows.filter(Array.isArray).map(r => ({
      date: r[0],
      title: r[1],
      time: r[2] || null,
      priority: r[3] === 1 ? "urgent" : "normal",
      tag: r[4],
      done: r[5] === 1,
      doneAt: null,
      updatedAt: now,
      startDate: r[6] || null,
      subtasks: r[7],
      recurrence: r[8],
    })),
    now,
  );
}

interface NodeBufferLike {
  from(input: string, encoding: string): { toString(encoding: string): string };
}

function b64u(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  const buf = (globalThis as { Buffer?: NodeBufferLike }).Buffer;
  const b = typeof btoa === "function" ? btoa(s) : buf!.from(s, "binary").toString("base64");
  return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64u(str: string): Uint8Array {
  const b = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const buf = (globalThis as { Buffer?: NodeBufferLike }).Buffer;
  const s = typeof atob === "function" ? atob(b) : buf!.from(b, "base64").toString("binary");
  return Uint8Array.from(s, (c: string) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Uint8Array(
    await new Response(new Blob([copy]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer(),
  );
}

export async function encodePlan(obj: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof globalThis.CompressionStream === "function") {
    try {
      return "z" + b64u(await pipe(bytes, new globalThis.CompressionStream("deflate-raw")));
    } catch {
      /* không hỗ trợ deflate-raw */
    }
  }
  return "r" + b64u(bytes);
}

export async function decodeRaw(str: string): Promise<unknown> {
  let bytes = unb64u(str.slice(1));
  if (str[0] === "z") bytes = await pipe(bytes, new globalThis.DecompressionStream("deflate-raw"));
  else if (str[0] !== "r") throw new Error("format");
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Đọc cả payload v2 ({v:2, d}) lẫn object v1 cũ ({"YYYY-MM-DD": [...]}); trả { items, skipped, invalid }.
export async function decodePlan(str: string, now = Date.now()): Promise<CleanV2Result> {
  const obj = await decodeRaw(str);
  if (obj && typeof obj === "object" && (obj as Record<string, unknown>).v === 2) {
    return fromCompact(obj, now);
  }
  return migrateV1(obj, now);
}
