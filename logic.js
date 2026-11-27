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
  const MAX_BATCH_DAYS = 60;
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
  // Gấp chữ để tìm kiếm: bỏ dấu tiếng Việt (NFD), đ → d, chữ thường. "Họp" và "hop" khớp nhau.
  function fold(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
  }
  // Khớp truy vấn với tên việc hoặc nhãn; "#" đầu truy vấn chỉ nhắm tới nhãn.
  function matchesQuery(it, q) {
    const fq = fold(q).trim();
    if (!fq) return true;
    const tagOnly = fq.startsWith("#");
    const needle = tagOnly ? fq.slice(1) : fq;
    const tag = fold(it.tag);
    if (tagOnly) return !!tag && tag.includes(needle);
    return fold(it.title).includes(needle) || (!!tag && tag.includes(needle));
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
    const startDate = validKey(raw.startDate) && raw.startDate < raw.date ? raw.startDate : null;
    return {
      id: validId(raw.id) ? raw.id : genId(),
      title,
      startDate,
      date: raw.date,
      time: typeof raw.time === "string" && TIME_RE.test(raw.time) ? raw.time : null,
      priority: raw.priority === "urgent" ? "urgent" : "normal",
      tag: typeof raw.tag === "string" ? normalizeTagName(raw.tag) : "",
      done,
      doneAt: done ? (epoch(raw.doneAt) ?? updatedAt) : null,
      updatedAt,
    };
  }

  // ---------- khoảng ngày của deadline ----------
  function spansDay(it, k) {
    if (!it || !validKey(k)) return false;
    return it.startDate ? it.startDate <= k && k <= it.date : it.date === k;
  }
  function spanInfo(it, k) {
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
  function overlapsRange(it, r0, r1) {
    if (!it) return false;
    const s = it.startDate || it.date;
    return s <= r1 && it.date >= r0;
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
    r.tombs = cleanTombs(obj.tombs, now);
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
  /* Trong một ngày: việc chưa xong trước; trong đó Gấp lên đầu, rồi theo giờ (không giờ xếp cuối) — cùng quy tắc với sortAgenda. */
  const sortDay = items => items.slice().sort((a, b) => (a.done - b.done) || (a.done ? 0 : cmpPri(a, b) || cmpTime(a, b)));
  /* Theo hạn: ngày sớm trước; trong cùng một ngày, việc Gấp lên đầu, rồi theo giờ (không giờ xếp cuối). */
  const sortAgenda = items => items.slice().sort((a, b) => cmpStr(a.date, b.date) || cmpPri(a, b) || cmpTime(a, b));
  const sortDone = items => items.slice().sort((a, b) => ((b.doneAt || 0) - (a.doneAt || 0)) || cmpStr(b.date, a.date));

  // ---------- Agenda ----------
  // "Cần làm": quá hạn + chưa xong từ hôm nay tới hết SOON_DAYS ngày tới (CÒN 0..7 NGÀY).
  const isTodo = (it, today) => !it.done && diff(today, it.date) <= SOON_DAYS;
  function agendaList(items, filter, today, nowHHMM, tag = "") {
    let list;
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

  // ---------- Lên lại kế hoạch (việc quá hạn) ----------
  const DAY_LOAD_HEAVY = 5;
  // Số việc chưa xong đang nằm ở ngày k (bỏ qua các id trong `except`, vd. chính việc đang dời).
  function openLoad(items, k, except) {
    let n = 0;
    for (const it of items) if (!it.done && it.date === k && !(except && except.has(it.id))) n++;
    return n;
  }
  // Các mốc gợi ý khi chọn ngày mới: hôm nay, ngày mai, thứ Hai tới (luôn sau hôm nay), +1 tuần.
  function replanOptions(today) {
    const dow = parse(today).getDay();
    const toMon = ((8 - dow) % 7) || 7;
    return [
      { key: "today", label: "Hôm nay", date: today },
      { key: "tomorrow", label: "Ngày mai", date: addDays(today, 1) },
      { key: "monday", label: "Đầu tuần sau", date: addDays(today, toMon) },
      { key: "week", label: "+1 tuần", date: addDays(today, 7) },
    ];
  }
  // Dời sang ngày mới: giữ giờ, trừ khi dời về hôm nay mà giờ đã qua.
  function replanTo(item, date, today, nowHHMM, now = Date.now()) {
    const time = item.time && date === today && item.time < nowHHMM ? null : item.time;
    const startDate = item.startDate ? addDays(date, -diff(item.startDate, item.date)) : null;
    return { ...item, startDate, date, time, done: false, doneAt: null, updatedAt: now };
  }

  // ---------- bia mộ (tombstone) cho mục đã xóa ----------
  // tombs = { [id]: thời điểm xóa (epoch ms) }. Dùng để phép gộp biết mục đã bị xóa ở máy khác,
  // thay vì "hồi sinh" nó từ file cũ. Giữ TOMB_TTL ngày, tối đa MAX_TOMBS mục mới nhất.
  const TOMB_TTL = 180 * 864e5;
  const MAX_TOMBS = 5000;
  function cleanTombs(src, now = Date.now()) {
    const out = {};
    if (!src || typeof src !== "object" || Array.isArray(src)) return out;
    const rows = [];
    for (const [id, ts] of Object.entries(src)) {
      if (validId(id) && epoch(ts) !== null && ts <= now + 864e5 && now - ts <= TOMB_TTL) rows.push([id, ts]);
    }
    rows.sort((a, b) => b[1] - a[1]);
    for (const [id, ts] of rows.slice(0, MAX_TOMBS)) out[id] = ts;
    return out;
  }
  function mergeTombs(a, b) {
    const out = { ...(a || {}) };
    for (const [id, ts] of Object.entries(b || {})) if (!(out[id] >= ts)) out[id] = ts;
    return out;
  }
  // So danh sách trước/sau một thao tác: id biến mất → thêm bia mộ; id xuất hiện lại (vd. Hoàn tác)
  // → bỏ bia mộ và nâng updatedAt để bản khôi phục thắng bia mộ ở máy khác.
  function trackDeletes(prevIds, list, tombs, now = Date.now()) {
    const out = { ...(tombs || {}) };
    const cur = new Set();
    const items = list.map(it => {
      cur.add(it.id);
      if (out[it.id] === undefined) return it;
      delete out[it.id];
      return it.updatedAt > now ? it : { ...it, updatedAt: now };
    });
    for (const id of prevIds) if (!cur.has(id) && out[id] === undefined) out[id] = now;
    return { items, tombs: out };
  }

  // ---------- gộp khi nhập (last-writer-wins theo từng mục) ----------
  // Quy tắc: cùng id → bản có updatedAt lớn hơn thắng; mục mới trùng nội dung (ngày+tiêu đề+giờ) bị bỏ qua;
  // bia mộ mới hơn (>=) updatedAt của mục → mục bị xóa. Kết quả không phụ thuộc thứ tự nhập và nhập lặp lại không đổi gì.
  const dupKey = it => it.date + "|" + (it.startDate || "") + "|" + it.title.trim() + "|" + (it.time || "");
  function mergeItems(local, incoming, localTombs = {}, incomingTombs = {}) {
    const tombs = mergeTombs(localTombs, incomingTombs);
    const dead = it => tombs[it.id] !== undefined && tombs[it.id] >= it.updatedAt;
    const out = [];
    let removed = 0;
    for (const it of local) {
      if (dead(it)) removed++;
      else out.push(it);
    }
    const byId = new Map(out.map((it, i) => [it.id, i]));
    const keys = new Set(out.map(dupKey));
    let added = 0, updated = 0, same = 0;
    for (const it of incoming) {
      if (dead(it)) { if (!byId.has(it.id)) same++; continue; }
      if (byId.has(it.id)) {
        const i = byId.get(it.id);
        if (it.updatedAt > out[i].updatedAt) { out[i] = it; keys.add(dupKey(it)); updated++; } else same++;
      } else if (keys.has(dupKey(it))) same++;
      else { byId.set(it.id, out.length); keys.add(dupKey(it)); out.push(it); added++; }
    }
    for (const it of out) delete tombs[it.id];
    return { items: out, tombs, added, updated, same, removed };
  }

  // ---------- xuất iCalendar (.ics, RFC 5545) để lịch hệ thống nhắc ----------
  const ICS_TZ = "Asia/Ho_Chi_Minh";
  const icsEsc = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  // Gấp dòng dài hơn 75 octet (UTF-8), không cắt giữa ký tự.
  function icsFold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const parts = [];
    let cur = "", size = 0, limit = 75;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (size + n > limit) { parts.push(cur); cur = ""; size = 0; limit = 74; }
      cur += ch; size += n;
    }
    parts.push(cur);
    return parts.join("\r\n ");
  }
  const icsStamp = ms => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  // Chỉ xuất mục chưa xong. Có giờ: sự kiện 30 phút, nhắc trước 30 phút (Gấp: thêm nhắc trước 1 ngày).
  // Không giờ: sự kiện cả ngày, nhắc 9:00 sáng hôm đó (Gấp: thêm 9:00 hôm trước).
  function toICS(items, now = Date.now()) {
    const L = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lich Deadline//VI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "X-WR-CALNAME:Lịch Deadline", "X-WR-TIMEZONE:" + ICS_TZ,
      "BEGIN:VTIMEZONE", "TZID:" + ICS_TZ, "BEGIN:STANDARD", "DTSTART:19700101T000000",
      "TZOFFSETFROM:+0700", "TZOFFSETTO:+0700", "TZNAME:ICT", "END:STANDARD", "END:VTIMEZONE",
    ];
    const alarm = (trigger, title) => ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(title), "TRIGGER;RELATED=START:" + trigger, "END:VALARM"];
    let count = 0;
    for (const it of sortAgenda(items.filter(x => !x.done))) {
      const ymd = it.date.replace(/-/g, "");
      const summary = (it.priority === "urgent" ? "[Gấp] " : "") + it.title;
      L.push("BEGIN:VEVENT", "UID:" + it.id + "@lich-deadline", "DTSTAMP:" + icsStamp(now), "LAST-MODIFIED:" + icsStamp(it.updatedAt || now));
      if (it.time) {
        const [h, m] = it.time.split(":").map(Number);
        const endMin = Math.min(h * 60 + m + 30, 23 * 60 + 59);
        L.push("DTSTART;TZID=" + ICS_TZ + ":" + ymd + "T" + pad(h) + pad(m) + "00",
          "DTEND;TZID=" + ICS_TZ + ":" + ymd + "T" + pad(Math.floor(endMin / 60)) + pad(endMin % 60) + "00");
        if (it.startDate) L.push("DESCRIPTION:" + icsEsc("Khoảng thực hiện: " + fmt(it.startDate) + " - " + fmt(it.date)));
      } else {
        const startYmd = (it.startDate || it.date).replace(/-/g, "");
        L.push("DTSTART;VALUE=DATE:" + startYmd, "DTEND;VALUE=DATE:" + addDays(it.date, 1).replace(/-/g, ""), "TRANSP:TRANSPARENT");
      }
      L.push("SUMMARY:" + icsEsc(summary));
      if (it.tag) L.push("CATEGORIES:" + icsEsc(it.tag));
      if (it.priority === "urgent") L.push("PRIORITY:1");
      L.push(...alarm(it.time ? "-PT30M" : "PT9H", summary));
      if (it.priority === "urgent") L.push(...alarm(it.time ? "-P1D" : "-PT15H", summary));
      L.push("END:VEVENT");
      count++;
    }
    L.push("END:VCALENDAR");
    return { text: L.map(icsFold).join("\r\n") + "\r\n", count };
  }

  // ---------- link chia sẻ #plan= ----------
  const toCompact = items => ({
    v: 2,
    d: items.map(it => {
      const row = [it.date, it.title, it.time || "", it.priority === "urgent" ? 1 : 0, it.tag, it.done ? 1 : 0];
      if (it.startDate) row.push(it.startDate);
      return row;
    }),
  });
  function fromCompact(payload, now = Date.now()) {
    const rows = payload && Array.isArray(payload.d) ? payload.d : [];
    return cleanV2(rows.filter(Array.isArray).map(r => ({
      date: r[0], title: r[1], time: r[2] || null, priority: r[3] === 1 ? "urgent" : "normal",
      tag: r[4], done: r[5] === 1, doneAt: null, updatedAt: now, startDate: r[6] || null,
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
    WD, WD_SHORT, STORE_V2, STORE_TAGS, LEGACY_V1, SOON_DAYS, MAX_ITEMS, MAX_TAGS, MAX_BATCH_DAYS, TITLE_MAX, TAG_MAX, TIME_RE,
    pad, key, parse, validKey, diff, addDays, fmt, fmtDM, longFmt, shortDow, isoWeek, dayOfYear, getTodayKey, getNowHHMM,
    genId, normalizeTagName, tagKey, fold, matchesQuery, normalizeHex, validHex, cleanItem, cleanV2, cleanTags, migrateV1, parseImport,
    spansDay, spanInfo, overlapsRange,
    isOverdue, badge, dayInfo, barSpec,
    sortDay, sortAgenda, sortDone, agendaList, summary, allTags,
    DAY_LOAD_HEAVY, openLoad, replanOptions, replanTo, TOMB_TTL, MAX_TOMBS, cleanTombs, mergeTombs, trackDeletes, dupKey, mergeItems, toICS, toCompact, fromCompact, encodePlan, decodeRaw, decodePlan,
  };
  if (typeof window !== "undefined") window.DL = DL;
  if (typeof module !== "undefined" && module.exports) module.exports = DL;
})();
