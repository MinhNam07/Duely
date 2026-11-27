/* Lịch Deadline — hàm thuần (không chạm DOM). Dùng chung cho trình duyệt (window.DL) và Node (module.exports). */
(function () {
  "use strict";

  const WD = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const WD_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const STORE_V2 = "calendar.deadlines.v2";
  const STORE_TAGS = "calendar.tags.v1";
  const LEGACY_V1 = "calendar.notes.v1";
  const SOON_DAYS = 7;
  const MAX_ITEMS = 2000;
  const MAX_TAGS = 60;
  const TITLE_MAX = 500;
  const TAG_MAX = 24;
  const ID_MAX = 64;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

  // ---------- ngày & giờ ----------
  const pad = n => String(n).padStart(2, "0");
  const key = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const validKey = k => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && key(parse(k)) === k;
  const dayNum = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const diff = (a, b) => dayNum(parse(b)) - dayNum(parse(a));
  const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const fmt = k => { const d = parse(k); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear(); };
  const fmtDM = k => { const d = parse(k); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1); };
  const longFmt = k => WD[parse(k).getDay()] + ", " + fmt(k);
  const shortDow = k => WD_SHORT[parse(k).getDay()];
  const isoWeek = k => {
    const d = parse(k); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
  };
  const dayOfYear = k => diff(parse(k).getFullYear() + "-01-01", k) + 1;
  const getTodayKey = (d = new Date()) => key(d);
  const getNowHHMM = (d = new Date()) => pad(d.getHours()) + ":" + pad(d.getMinutes());

  // ---------- mô hình DeadlineItem v2 ----------
  function genId() {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === "function") {
      try { return c.randomUUID(); } catch { /* ngữ cảnh không an toàn: dùng fallback */ }
    }
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  }
  const validId = v => typeof v === "string" && v.length > 0 && v.length <= ID_MAX;
  const epoch = v => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);

  function normalizeTagName(s) {
    return String(s || "").trim().replace(/\s+/g, " ").replace(/^#+/, "").slice(0, TAG_MAX).trim();
  }
  function tagKey(s) {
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
    return slug || ("raw:" + norm.toLowerCase());
  }
  function normalizeHex(c) {
    if (typeof c !== "string") return null;
    const m = c.trim().match(/^#?([0-9a-fA-F]{6})$/);
    return m ? "#" + m[1].toLowerCase() : null;
  }
  const validHex = c => normalizeHex(c) !== null;

  function cleanItem(raw, now = Date.now()) {
    if (!raw || typeof raw !== "object") return null;
    const title = typeof raw.title === "string" ? raw.title.trim().slice(0, TITLE_MAX) : "";
    if (!title || !validKey(raw.date)) return null;
    const done = raw.done === true;
    const updatedAt = epoch(raw.updatedAt) ?? now;
    return {
      id: validId(raw.id) ? raw.id : genId(),
      title,
      date: raw.date,
      time: typeof raw.time === "string" && TIME_RE.test(raw.time) ? raw.time : null,
      priority: raw.priority === "urgent" ? "urgent" : "normal",
      tag: typeof raw.tag === "string" ? normalizeTagName(raw.tag) : "",
      done,
      doneAt: done ? (epoch(raw.doneAt) ?? updatedAt) : null,
      updatedAt,
    };
  }

  // Nhận { version: 2, items } hoặc mảng; trả { items, skipped (vượt MAX_ITEMS), invalid }.
  function cleanV2(src, now = Date.now()) {
    const list = Array.isArray(src) ? src : src && Array.isArray(src.items) ? src.items : null;
    const items = [], seen = new Set();
    let skipped = 0, invalid = 0;
    if (!list) return { items, skipped, invalid };
    for (const raw of list) {
      const it = cleanItem(raw, now);
      if (!it) { invalid++; continue; }
      if (items.length >= MAX_ITEMS) { skipped++; continue; }
      if (seen.has(it.id)) it.id = genId();
      seen.add(it.id);
      items.push(it);
    }
    return { items, skipped, invalid };
  }

  function cleanTags(src) {
    const list = Array.isArray(src) ? src : src && Array.isArray(src.tags) ? src.tags : null;
    if (!list) return [];
    const out = [], seen = new Set();
    for (const raw of list) {
      if (!raw || typeof raw !== "object") continue;
      const name = typeof raw.name === "string" ? normalizeTagName(raw.name) : "";
      const k = tagKey(name);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push({ name, color: normalizeHex(raw.color) || "#7a7872" });
      if (out.length >= MAX_TAGS) break;
    }
    return out;
  }

  // Nhận { "YYYY-MM-DD": string[] } hoặc { version: 1, notes }.
  function migrateV1(src, now = Date.now()) {
    let notes = src;
    if (src && typeof src === "object" && src.notes && typeof src.notes === "object") notes = src.notes;
    if (!notes || typeof notes !== "object" || Array.isArray(notes)) return { items: [], skipped: 0, invalid: 0 };
    const out = [];
    for (const k of Object.keys(notes).sort()) {
      if (!validKey(k) || !Array.isArray(notes[k])) continue;
      for (const t of notes[k]) {
        if (typeof t !== "string") continue;
        out.push({ title: t, date: k, time: null, priority: "normal", tag: "", done: false, doneAt: null, updatedAt: now });
      }
    }
    return cleanV2(out, now);
  }

  // JSON nhập: v2 ({version:2, items}), v1 ({version:1, notes}) hoặc object v1 trần. Ném lỗi nếu không có mục hợp lệ.
  function parseImport(obj, now = Date.now()) {
    if (!obj || typeof obj !== "object") throw new Error("format");
    const r = obj.version === 2 || Array.isArray(obj.items) || Array.isArray(obj) ? cleanV2(obj, now) : migrateV1(obj, now);
    if (!r.items.length) throw new Error("empty");
    r.tags = Array.isArray(obj.tags) ? cleanTags(obj.tags) : null;
    return r;
  }

  // ---------- quá hạn, đếm ngược, trạng thái ngày ----------
  function isOverdue(item, today, nowHHMM) {
    if (item.done) return false;
    return item.date < today || (item.date === today && item.time !== null && item.time < nowHHMM);
  }

  function badge(item, today, nowHHMM) {
    if (item.done) return null;
    const n = diff(today, item.date);
    if (n < 0) return { text: "QUÁ " + (-n) + " NGÀY", kind: "over" };
    if (n === 0) return isOverdue(item, today, nowHHMM) ? { text: "QUÁ GIỜ", kind: "over" } : { text: "HÔM NAY", kind: "today" };
    return { text: "CÒN " + n + " NGÀY", kind: "left" };
  }

  // open = chưa xong & chưa quá hạn; overdue = chưa xong & quá hạn; done = đã xong.
  function dayInfo(list, today, nowHHMM) {
    const info = { total: list.length, open: 0, overdue: 0, done: 0 };
    for (const it of list) {
      if (it.done) info.done++;
      else if (isOverdue(it, today, nowHHMM)) info.overdue++;
      else info.open++;
    }
    return info;
  }

  // Quy tắc vạch #bars, ưu tiên theo thứ tự; vạch chọn/khoảng giữ chiều cao gốc và đổi sang xanh.
  function barSpec(info, o) {
    let h, tone;
    if (o.isToday) { h = 56; tone = "ink"; }
    else if (info.overdue) { h = 48; tone = "red"; }
    else if (info.open) { h = 44; tone = "ink"; }
    else if (info.done) { h = 36; tone = "gray"; }
    else if (o.monthStart) { h = 32; tone = "ink"; }
    else { h = 18; tone = "ink"; }
    if (o.isSel) tone = "blue";
    return { h, tone };
  }

  // ---------- sắp xếp (Array.prototype.sort ổn định) ----------
  const cmpTime = (a, b) => (a.time === b.time ? 0 : a.time === null ? 1 : b.time === null ? -1 : a.time < b.time ? -1 : 1);
  const cmpPri = (a, b) => (b.priority === "urgent") - (a.priority === "urgent");
  const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const sortDay = items => items.slice().sort((a, b) => (a.done - b.done) || (a.done ? 0 : cmpTime(a, b) || cmpPri(a, b)));
  const sortAgenda = items => items.slice().sort((a, b) => cmpStr(a.date, b.date) || cmpTime(a, b) || cmpPri(a, b));
  const sortDone = items => items.slice().sort((a, b) => ((b.doneAt || 0) - (a.doneAt || 0)) || cmpStr(b.date, a.date));

  // ---------- Agenda ----------
  // "Cần làm": quá hạn + chưa xong từ hôm nay tới hết SOON_DAYS ngày tới (CÒN 0..7 NGÀY).
  const isTodo = (it, today) => !it.done && diff(today, it.date) <= SOON_DAYS;
  function agendaList(items, filter, today, nowHHMM, tag = "") {
    let list;
    if (filter === "overdue") list = items.filter(it => isOverdue(it, today, nowHHMM));
    else if (filter === "open") list = items.filter(it => !it.done);
    else if (filter === "done") list = items.filter(it => it.done);
    else list = items.filter(it => isTodo(it, today));
    const tk = tagKey(tag);
    if (tk) list = list.filter(it => tagKey(it.tag) === tk);
    return filter === "done" ? sortDone(list) : sortAgenda(list);
  }
  function summary(items, today, nowHHMM) {
    let overdue = 0, todo = 0;
    for (const it of items) {
      if (!isTodo(it, today)) continue;
      todo++;
      if (isOverdue(it, today, nowHHMM)) overdue++;
    }
    return { overdue, soon: todo - overdue, todo };
  }
  const allTags = items => [...new Set(items.map(it => it.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));

  // ---------- gộp khi nhập ----------
  const dupKey = it => it.date + "|" + it.title.trim() + "|" + (it.time || "");
  function mergeItems(local, incoming) {
    const out = local.slice();
    const byId = new Map(out.map((it, i) => [it.id, i]));
    const keys = new Set(out.map(dupKey));
    let added = 0, updated = 0, same = 0;
    for (const it of incoming) {
      if (byId.has(it.id)) {
        const i = byId.get(it.id);
        if (it.updatedAt > out[i].updatedAt) { out[i] = it; keys.add(dupKey(it)); updated++; } else same++;
      } else if (keys.has(dupKey(it))) same++;
      else { byId.set(it.id, out.length); keys.add(dupKey(it)); out.push(it); added++; }
    }
    return { items: out, added, updated, same };
  }

  // ---------- link chia sẻ #plan= ----------
  const toCompact = items => ({ v: 2, d: items.map(it => [it.date, it.title, it.time || "", it.priority === "urgent" ? 1 : 0, it.tag, it.done ? 1 : 0]) });
  function fromCompact(payload, now = Date.now()) {
    const rows = payload && Array.isArray(payload.d) ? payload.d : [];
    return cleanV2(rows.filter(Array.isArray).map(r => ({
      date: r[0], title: r[1], time: r[2] || null, priority: r[3] === 1 ? "urgent" : "normal",
      tag: r[4], done: r[5] === 1, doneAt: null, updatedAt: now,
    })), now);
  }

  function b64u(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    const b = typeof btoa === "function" ? btoa(s) : Buffer.from(s, "binary").toString("base64");
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64u(str) {
    const b = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const s = typeof atob === "function" ? atob(b) : Buffer.from(b, "base64").toString("binary");
    return Uint8Array.from(s, c => c.charCodeAt(0));
  }
  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  async function encodePlan(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof globalThis.CompressionStream === "function") {
      try { return "z" + b64u(await pipe(bytes, new globalThis.CompressionStream("deflate-raw"))); } catch { /* không hỗ trợ deflate-raw */ }
    }
    return "r" + b64u(bytes);
  }
  async function decodeRaw(str) {
    let bytes = unb64u(str.slice(1));
    if (str[0] === "z") bytes = await pipe(bytes, new globalThis.DecompressionStream("deflate-raw"));
    else if (str[0] !== "r") throw new Error("format");
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  // Đọc cả payload v2 ({v:2, d}) lẫn object v1 cũ ({"YYYY-MM-DD": [...]}); trả { items, skipped, invalid }.
  async function decodePlan(str, now = Date.now()) {
    const obj = await decodeRaw(str);
    if (obj && obj.v === 2) return fromCompact(obj, now);
    return migrateV1(obj, now);
  }

  const DL = {
    WD, WD_SHORT, STORE_V2, STORE_TAGS, LEGACY_V1, SOON_DAYS, MAX_ITEMS, MAX_TAGS, TITLE_MAX, TAG_MAX, TIME_RE,
    pad, key, parse, validKey, diff, addDays, fmt, fmtDM, longFmt, shortDow, isoWeek, dayOfYear, getTodayKey, getNowHHMM,
    genId, normalizeTagName, tagKey, normalizeHex, validHex, cleanItem, cleanV2, cleanTags, migrateV1, parseImport,
    isOverdue, badge, dayInfo, barSpec,
    sortDay, sortAgenda, sortDone, agendaList, summary, allTags,
    dupKey, mergeItems, toCompact, fromCompact, encodePlan, decodeRaw, decodePlan,
  };
  if (typeof window !== "undefined") window.DL = DL;
  if (typeof module !== "undefined" && module.exports) module.exports = DL;
})();
