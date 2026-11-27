/* Lịch Deadline — Calm Workspace PWA. Cần logic.js (window.DL). */
(function () {
  "use strict";

  const DL = window.DL;
  if (!DL) throw new Error("app.js requires window.DL (logic.js)");

  const $ = id => document.getElementById(id);

  function el(tag, attrs = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [a, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (a === "class") node.className = v;
      else if (a === "text") node.textContent = v;
      else if (a.startsWith("on")) node.addEventListener(a.slice(2), v);
      else node.setAttribute(a, v === true ? "" : String(v));
    }
    for (const k of kids.flat(Infinity)) {
      if (k != null && k !== false) node.append(k);
    }
    return node;
  }

  function svgIcon(name, size = 16) {
    const ns = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(ns, "svg");
    s.setAttribute("width", String(size));
    s.setAttribute("height", String(size));
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    const paths = {
      prev: ["M15 18l-6-6 6-6"],
      next: ["M9 18l6-6-6-6"],
      plus: ["M12 5v14", "M5 12h14"],
      search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M21 21l-4.35-4.35"],
      calendar: ["M3 9h18", "M8 2v4", "M16 2v4", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"],
      share: ["M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8", "M16 6l-4-4-4 4", "M12 2v13"],
      download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
      upload: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"],
      import: ["M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4", "M10 17l5-5-5-5", "M15 12H3"],
      undo: ["M3 7v6h6", "M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"],
      close: ["M18 6L6 18", "M6 6l12 12"],
      sliders: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M1 14h6", "M9 8h6", "M17 16h6"],
      check: ["M20 6L9 17l-5-5"],
      clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"],
      tag: ["M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z", "M7 7h.01"],
      forward: ["M5 12h14", "M13 6l6 6-6 6"],
      pencil: ["M12 20h9", "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"],
      trash: ["M3 6h18", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6", "M10 11v6", "M14 11v6"],
      more: ["M5 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z", "M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z", "M19 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z"],
    };
    for (const d of paths[name] || []) {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      s.append(p);
    }
    return s;
  }

  function pathIcon(paths, size) {
    const ns = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(ns, "svg");
    s.setAttribute("width", String(size));
    s.setAttribute("height", String(size));
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2.2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    for (const d of paths) {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      s.append(p);
    }
    return s;
  }
  const warnIcon = size => pathIcon(["M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z", "M12 9v4", "M12 17h.01"], size || 12);
  const chevronIcon = size => pathIcon(["M6 9l6 6 6-6"], size || 14);
  const listIcon = size => pathIcon(["M8 6h13", "M8 12h13", "M8 18h13", "M3 6h.01", "M3 12h.01", "M3 18h.01"], size || 16);
  const eyeIcon = size => pathIcon(["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"], size || 16);

  // ---- Bảng màu Calm (9 màu) & tính màu tùy chỉnh WCAG AA ----
  const CALM_SWATCHES = [
    { id: "cobalt",  label: "Xanh dương", hex: "#2383e2", bg: "#EEF6FF", fg: "#1B5FAB", dot: "#2383E2", bd: "#CFE4FA" },
    { id: "plum",    label: "Tím mận",    hex: "#8b5cf6", bg: "#F5F0FD", fg: "#65379C", dot: "#8B5CF6", bd: "#E3D7FA" },
    { id: "amber",   label: "Hổ phách",   hex: "#d97706", bg: "#FDF5E9", fg: "#984F08", dot: "#D97706", bd: "#F6DFC0" },
    { id: "emerald", label: "Ngọc lục",   hex: "#10b981", bg: "#ECF7F3", fg: "#0D6E60", dot: "#10B981", bd: "#CBECE1" },
    { id: "rose",    label: "Hồng cánh",  hex: "#db2777", bg: "#FDF0F5", fg: "#A62B5C", dot: "#DB2777", bd: "#F6D2E0" },
    { id: "indigo",  label: "Chàm",       hex: "#4f46e5", bg: "#EFF2FE", fg: "#3B49B8", dot: "#4F46E5", bd: "#D5DCFB" },
    { id: "teal",    label: "Xanh mòng",  hex: "#0d9488", bg: "#EAF7F6", fg: "#0A665E", dot: "#0D9488", bd: "#C4EBE7" },
    { id: "coral",   label: "San hô",     hex: "#e15b3e", bg: "#FDF1EE", fg: "#A83B23", dot: "#E15B3E", bd: "#F7D5CD" },
    { id: "stone",   label: "Xám đá",     hex: "#7a7872", bg: "#F3F2EE", fg: "#4B4943", dot: "#7A7872", bd: "#E4E2DC" },
  ];
  const SWATCH_BY_HEX = new Map(CALM_SWATCHES.map(s => [s.hex, s]));
  const DEFAULT_TAGS = [
    { name: "Công việc", color: "#2383e2" },
    { name: "Họp",       color: "#8b5cf6" },
    { name: "Tài chính", color: "#d97706" },
    { name: "Báo cáo",   color: "#db2777" },
    { name: "Cá nhân",   color: "#10b981" },
    { name: "Học tập",   color: "#4f46e5" },
  ];
  const HASH_ORDER = CALM_SWATCHES.slice(0, 8).map(s => s.hex);
  const TAG_COLOR = {
    "cong-viec": "#2383e2",
    "hop": "#8b5cf6",
    "tai-chinh": "#d97706",
    "ca-nhan": "#10b981",
    "bao-cao": "#db2777",
    "hoc-tap": "#4f46e5",
    "su-kien": "#4f46e5",
  };
  const COLOR_SPEC_CACHE = new Map();
  const RGB_WHITE = [255, 255, 255];
  const RGB_INK_DARK = [31, 30, 26];
  const RGB_BORDER_DARK = [55, 53, 47];
  const hexToRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgbToHex = rgb => "#" + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function chanLum(c) {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }
  function relLum(rgb) {
    return 0.2126 * chanLum(rgb[0]) + 0.7152 * chanLum(rgb[1]) + 0.0722 * chanLum(rgb[2]);
  }
  function contrastRatio(a, b) {
    const l1 = relLum(a);
    const l2 = relLum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  // ---- Giao diện Sáng / Tối / Tự động ----
  const THEME_KEY = "calendar.theme";
  const mqDark = window.matchMedia("(prefers-color-scheme: dark)");
  let themePref = "auto";
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === "light" || t === "dark") themePref = t;
  } catch { /* localStorage bị chặn: dùng Tự động */ }
  const isDark = () => themePref === "dark" || (themePref === "auto" && mqDark.matches);

  // Màu nhãn trên nền tối: nền pha 16% màu gốc vào bề mặt tối, chữ/chấm được làm sáng dần tới khi đạt AA.
  const RGB_SURF_DARK = [33, 33, 31];
  const RGB_INK_LIGHT = [240, 238, 233];
  function colorSpecDark(norm) {
    const base = hexToRgb(norm);
    const bgRgb = mixRgb(RGB_SURF_DARK, base, 0.16);
    const bdRgb = mixRgb(RGB_SURF_DARK, base, 0.4);
    const lift = (min) => {
      for (let step = 0; step <= 25; step++) {
        const cand = mixRgb(base, RGB_INK_LIGHT, step * 0.04);
        if (contrastRatio(cand, bgRgb) >= min && contrastRatio(cand, RGB_SURF_DARK) >= min) return cand;
      }
      return RGB_INK_LIGHT;
    };
    return { bg: rgbToHex(bgRgb), fg: rgbToHex(lift(4.5)), dot: rgbToHex(lift(3)), bd: rgbToHex(bdRgb) };
  }

  function colorSpecFromHex(hex) {
    const norm = DL.normalizeHex(hex) || "#7a7872";
    if (isDark()) {
      const ck = "d" + norm;
      if (!COLOR_SPEC_CACHE.has(ck)) COLOR_SPEC_CACHE.set(ck, colorSpecDark(norm));
      return COLOR_SPEC_CACHE.get(ck);
    }
    const preset = SWATCH_BY_HEX.get(norm);
    if (preset) return { bg: preset.bg, fg: preset.fg, dot: preset.dot, bd: preset.bd };
    const hit = COLOR_SPEC_CACHE.get(norm);
    if (hit) return hit;

    const base = hexToRgb(norm);
    const bgRgb = mixRgb(RGB_WHITE, base, 0.10);
    let bdRgb = mixRgb(RGB_WHITE, base, 0.24);
    if (relLum(bdRgb) > 0.90) {
      const bdStart = bdRgb;
      for (let step = 1; step <= 20; step++) {
        const cand = mixRgb(bdStart, RGB_BORDER_DARK, step * 0.04);
        bdRgb = cand;
        if (relLum(cand) <= 0.90) break;
      }
    }
    let dotRgb = base;
    if (contrastRatio(dotRgb, bgRgb) < 3.0 || contrastRatio(dotRgb, RGB_WHITE) < 2.5) {
      dotRgb = RGB_INK_DARK;
      for (let step = 1; step <= 25; step++) {
        const cand = mixRgb(base, RGB_INK_DARK, step * 0.04);
        if (contrastRatio(cand, bgRgb) >= 3.0 && contrastRatio(cand, RGB_WHITE) >= 2.5) {
          dotRgb = cand;
          break;
        }
      }
    }
    let fgRgb = base;
    if (contrastRatio(fgRgb, bgRgb) < 4.5 || contrastRatio(fgRgb, RGB_WHITE) < 4.5) {
      fgRgb = RGB_INK_DARK;
      for (let step = 1; step <= 25; step++) {
        const cand = mixRgb(base, RGB_INK_DARK, step * 0.04);
        if (contrastRatio(cand, bgRgb) >= 4.5 && contrastRatio(cand, RGB_WHITE) >= 4.5) {
          fgRgb = cand;
          break;
        }
      }
    }
    const spec = { bg: rgbToHex(bgRgb), fg: rgbToHex(fgRgb), dot: rgbToHex(dotRgb), bd: rgbToHex(bdRgb) };
    COLOR_SPEC_CACHE.set(norm, spec);
    return spec;
  }
  function defaultHexForTag(tag) {
    const k = DL.tagKey(tag);
    if (!k) return "#7a7872";
    if (TAG_COLOR[k]) return TAG_COLOR[k];
    let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return HASH_ORDER[h % HASH_ORDER.length];
  }
  let getCatalogTags = () => DEFAULT_TAGS;
  function typeColor(tag) {
    const k = DL.tagKey(tag);
    if (!k) return colorSpecFromHex("#7a7872");
    const entry = getCatalogTags().find(t => DL.tagKey(t.name) === k);
    return colorSpecFromHex(entry ? entry.color : defaultHexForTag(tag));
  }
  function varsForSpec(c) {
    return "--t-bg:" + c.bg + ";--t-fg:" + c.fg + ";--t-dot:" + c.dot + ";--t-bd:" + c.bd + ";";
  }
  function typeVars(tag) {
    return varsForSpec(typeColor(tag));
  }
  function sentence(s) {
    const t = String(s || "").toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function monthStats(year, items, today, nowHHMM) {
    const out = [];
    for (let m = 0; m < 12; m++) {
      out.push({ m, label: "T" + (m + 1), total: 0, open: 0, overdue: 0, done: 0, hasToday: false });
    }
    const todayDate = DL.parse(today);
    if (todayDate.getFullYear() === year) out[todayDate.getMonth()].hasToday = true;
    for (const it of items) {
      const d = DL.parse(it.date);
      if (d.getFullYear() !== year) continue;
      const cell = out[d.getMonth()];
      cell.total++;
      if (it.done) cell.done++;
      else if (DL.isOverdue(it, today, nowHHMM)) cell.overdue++;
      else cell.open++;
    }
    return out;
  }

  // ---- Bản sao IndexedDB (kv đơn giản) ----
  // Không bao giờ ném lỗi ra ngoài: IndexedDB có thể bị tắt (chế độ riêng tư, file://) hoặc treo khi mở.
  const META_KEY = "calendar.meta.v1";
  const IDB = (() => {
    let dbp = null;
    const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
    function open() {
      if (!dbp) {
        dbp = withTimeout(new Promise((res, rej) => {
          if (!window.indexedDB) { rej(new Error("no-idb")); return; }
          const r = indexedDB.open("lich-deadline", 1);
          r.onupgradeneeded = () => r.result.createObjectStore("kv");
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
          r.onblocked = () => rej(new Error("blocked"));
        }), 2000).catch(e => { dbp = null; throw e; });
      }
      return dbp;
    }
    function run(mode, fn) {
      return open().then(db => new Promise((res, rej) => {
        const tx = db.transaction("kv", mode);
        const req = fn(tx.objectStore("kv"));
        tx.oncomplete = () => res(req && req.result);
        tx.onerror = tx.onabort = () => rej(tx.error);
      }));
    }
    let chain = Promise.resolve();
    return {
      get: k => withTimeout(run("readonly", s => s.get(k)), 2000).catch(() => undefined),
      // Ghi tuần tự để bản mới nhất luôn là bản ghi cuối.
      put: (k, v) => { chain = chain.then(() => run("readwrite", s => s.put(v, k))).catch(() => {}); return chain; },
    };
  })();

  // ---- Trạng thái UI & focus ----
  const mqCompact = window.matchMedia("(max-width: 959.98px)");
  const isMobile = () => mqCompact.matches;

  let mobTab = "cal";
  const addDraft = { title: "", startDate: "", date: "", time: "", priority: "normal", tag: "" };
  const resetAddDraft = () => Object.assign(addDraft, { title: "", startDate: "", date: "", time: "", priority: "normal", tag: "" });
  const rangeDraft = { title: "", time: "", priority: "normal", tag: "", mode: "span" };
  const resetRangeDraft = () => Object.assign(rangeDraft, { title: "", time: "", priority: "normal", tag: "", mode: "span" });
  let editDraft = null;
  // Mobile: chỉ một dòng việc mở hàng thao tác tại một thời điểm (giữ qua các lần vẽ lại)
  let openActsId = null;
  // Form thêm nhanh ở Chi tiết ngày: thu gọn còn ô tên việc cho tới khi được focus
  let inspAddOpen = false;
  let isSearchOpen = false;
  let toastKey = "";
  let toastHidden = false;
  let toastTimer = null;
  let lastStatusMsg = "";
  let lastFocus = null;
  let refocus = null;

  function captureFocus() {
    const a = document.activeElement;
    lastFocus = a instanceof HTMLElement && a !== document.body && a !== document.documentElement ? a : null;
  }

  function restoreDialogFocus() {
    const target = lastFocus;
    lastFocus = null;
    if (target && target.isConnected && target.getClientRects().length > 0) {
      target.focus();
      return;
    }
    for (const sel of ["#toolsSummary", "#btnNew", "#dockTools"]) {
      const node = document.querySelector(sel);
      if (node && node.getClientRects().length > 0) {
        node.focus();
        return;
      }
    }
  }

  // Khóa ổn định cho phần tử đang focus, để tìm lại nó sau khi vẽ lại toàn bộ DOM (vẽ nền mỗi 60s,
  // quay lại cửa sổ, đổi dữ liệu từ tab khác). Neo vào id, ô ngày (data-k) hoặc dòng việc (data-id).
  function focusKey(node) {
    if (!node || node === document.body || !node.isConnected) return null;
    const esc = s => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
    const parts = [];
    let cur = node;
    while (cur && cur !== document.body) {
      if (cur.id) { parts.unshift("#" + esc(cur.id)); return parts.join(" > "); }
      if (cur.dataset && cur.dataset.k && (cur.classList.contains("cell") || cur.classList.contains("ycell"))) { parts.unshift((cur.classList.contains("ycell") ? "#yearGrid .ycell" : "#grid .cell") + '[data-k="' + esc(cur.dataset.k) + '"]'); return parts.join(" > "); }
      if (cur.matches && cur.matches("li.ditem[data-id]")) {
        const ul = cur.closest("ul.dlist[data-where]");
        parts.unshift((ul ? 'ul.dlist[data-where="' + esc(ul.dataset.where) + '"] > ' : "") + 'li.ditem[data-id="' + esc(cur.dataset.id) + '"]');
        return parts.join(" > ");
      }
      const parent = cur.parentElement;
      if (!parent) return null;
      parts.unshift(cur.tagName.toLowerCase() + ":nth-child(" + ([...parent.children].indexOf(cur) + 1) + ")");
      cur = parent;
    }
    return null;
  }
  function restoreFocus(key) {
    if (!key) return;
    const a = document.activeElement;
    if (a && a !== document.body && a.isConnected) return;
    let node = null;
    try { node = document.querySelector(key); } catch { node = null; }
    if (node && node.getClientRects().length > 0) node.focus({ preventScroll: true });
  }

  function applyFocus() {
    if (!refocus) return;
    const list = refocus;
    refocus = null;
    for (const s of list) {
      let node = null;
      try { node = document.querySelector(s); } catch { node = null; }
      if (node && node.getClientRects().length > 0) {
        node.focus();
        return;
      }
    }
  }

  // ---- Gắn icon tĩnh ----
  document.querySelector(".cmd-search").prepend(svgIcon("search", 14));
  $("clearSearch").append(svgIcon("close", 13));
  $("toolsSummary").append(chevronIcon(14));
  $("btnNew").prepend(svgIcon("plus", 14));
  $("btnTags").prepend(svgIcon("tag", 14));
  $("btnShare").prepend(svgIcon("share", 14));
  $("btnExport").prepend(svgIcon("download", 14));
  $("btnImport").prepend(svgIcon("import", 14));
  $("btnExportIcs").prepend(svgIcon("calendar", 14));
  $("btnInstall").prepend(svgIcon("plus", 14));
  $("btnReadonly").replaceChildren(eyeIcon(14), el("span", { id: "readonlyLbl", text: "Xem trước bản chia sẻ" }));
  $("btnMobSearch").append(svgIcon("search", 18));
  $("mpPrevYear").append(svgIcon("prev", 14));
  $("mpNextYear").append(svgIcon("next", 14));
  $("dockCalIco").append(svgIcon("calendar", 20));
  $("dockAgendaIco").prepend(listIcon(20));
  $("dockToolsIco").append(svgIcon("sliders", 20));
  $("dockNew").prepend(svgIcon("plus", 16));
  $("mobBtnShare").prepend(svgIcon("share", 16));
  $("mobBtnExport").prepend(svgIcon("download", 16));
  $("mobBtnImport").prepend(svgIcon("import", 16));
  $("mobBtnExportIcs").prepend(svgIcon("calendar", 16));
  $("mobBtnInstall").prepend(svgIcon("plus", 16));
  $("mobBtnReadonly").replaceChildren(eyeIcon(16), el("span", { id: "mobReadonlyLbl", text: "Xem trước bản chia sẻ" }));
  $("qaTimeBtn").append(svgIcon("clock", 16));
  $("mobBtnTags").prepend(svgIcon("tag", 16));
  $("tagMgrClose").append(svgIcon("close", 16));

  const toolsPop = $("toolsPop");
  function closeTools(shouldFocus) {
    if (!toolsPop.open) return false;
    toolsPop.open = false;
    if (shouldFocus) $("toolsSummary").focus();
    return true;
  }
  document.addEventListener("click", e => {
    if (toolsPop.open && !toolsPop.contains(e.target)) closeTools(false);
  });
  toolsPop.querySelectorAll(".tm-item").forEach(b => b.addEventListener("click", () => closeTools(false)));

  // ---- Controller ----
  function createController(hooks) {
    let T = DL.getTodayKey();
    let NOW = DL.getNowHHMM();
    let sel = T;
    let end = null;
    let rangeMode = false;
    let awaitEnd = false;
    let view = { y: DL.parse(T).getFullYear(), m: DL.parse(T).getMonth() };
    let calView = "month";
    let readonly = false;
    let shared = [];
    let items = [];
    let tags = [];
    let tagsNeedSeedSave = false;
    let shareLink = "";
    let agendaFilter = "soon";
    let agendaTag = "";
    let searchQuery = "";
    let editingId = null;
    let editingWhere = null;
    let lastUndo = null;
    let idx = new Map();
    let byDueDate = new Map();
    let longSpans = [];
    let pendingImport = null;
    let pendingConfirm = null;
    let pointerDown = false;
    let pendingRender = false;
    let statusMsg = "";
    let statusErr = false;

    let tombs = {};
    let savedIds = new Set();
    let lsSavedAt = 0;
    let meta = loadMeta();
    let storagePersisted = null;
    let itemsDirty = false;
    let tagsDirty = false;
    let mirrorDone = false;

    const notify = () => { if (typeof hooks.render === "function") hooks.render(); };

    function loadMeta() {
      try {
        const m = JSON.parse(localStorage.getItem(META_KEY) || "{}");
        return { lastBackupAt: Number(m.lastBackupAt) || 0, nudgedAt: Number(m.nudgedAt) || 0 };
      } catch {
        return { lastBackupAt: 0, nudgedAt: 0 };
      }
    }
    function saveMeta() {
      try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* bỏ qua */ }
      IDB.put("meta", meta);
    }
    function markBackup() {
      meta.lastBackupAt = Date.now();
      saveMeta();
    }

    // Ghi localStorage (kho chính, đồng bộ giữa các tab) + bản sao IndexedDB (dự phòng khi localStorage bị xóa/đầy).
    function persist(list, tombList) {
      const payload = { version: 2, savedAt: Date.now(), items: list, tombs: tombList || {} };
      IDB.put("deadlines", payload);
      try {
        localStorage.setItem(DL.STORE_V2, JSON.stringify(payload));
        lsSavedAt = payload.savedAt;
        return true;
      } catch {
        say("Không lưu được vào localStorage (bị chặn hoặc đầy). Bản sao IndexedDB vẫn được ghi nếu trình duyệt cho phép.", true);
        return false;
      }
    }

    // Mọi thao tác đổi danh sách đều đi qua đây: mục biến mất → bia mộ, mục quay lại (Hoàn tác) → bỏ bia mộ.
    function save() {
      itemsDirty = true;
      const tr = DL.trackDeletes(savedIds, items, tombs);
      items = tr.items;
      tombs = DL.cleanTombs(tr.tombs);
      savedIds = new Set(items.map(it => it.id));
      return persist(items, tombs);
    }
    const data = () => (readonly ? shared : items);

    function loadItems() {
      let raw = null;
      let legacy = null;
      try {
        raw = localStorage.getItem(DL.STORE_V2);
        if (raw === null) legacy = localStorage.getItem(DL.LEGACY_V1);
      } catch {
        say("Trình duyệt đang chặn localStorage: dữ liệu sẽ không được lưu.", true);
        return { items: [], tombs: {}, savedAt: 0, note: null };
      }
      if (raw !== null) {
        let r, parsed;
        try {
          parsed = JSON.parse(raw);
          r = DL.cleanV2(parsed);
        } catch {
          return { items: [], tombs: {}, savedAt: 0, note: ["Dữ liệu lưu trong trình duyệt bị lỗi định dạng.", true] };
        }
        return {
          items: r.items,
          tombs: DL.cleanTombs(parsed && parsed.tombs),
          savedAt: (parsed && Number(parsed.savedAt)) || 0,
          note: r.skipped ? ["Vượt giới hạn " + DL.MAX_ITEMS + " deadline: bỏ qua " + r.skipped + " mục.", true] : null,
        };
      }
      if (legacy) {
        let r = null;
        try { r = DL.migrateV1(JSON.parse(legacy)); } catch { r = null; }
        if (r && r.items.length) {
          persist(r.items, {});
          return {
            tombs: {},
            savedAt: lsSavedAt,
            items: r.items,
            note: r.skipped
              ? ["Đã chuyển " + r.items.length + " ghi chú cũ; bỏ qua " + r.skipped + " mục vượt giới hạn " + DL.MAX_ITEMS + ".", true]
              : ["Đã chuyển " + r.items.length + " ghi chú cũ.", false],
          };
        }
      }
      return { items: [], tombs: {}, savedAt: 0, note: null };
    }

    function persistTags(list) {
      IDB.put("tags", { version: 1, savedAt: Date.now(), tags: list });
      try {
        localStorage.setItem(DL.STORE_TAGS, JSON.stringify({ version: 1, tags: list }));
        return true;
      } catch {
        say("Không lưu được danh sách nhãn vào trình duyệt.", true);
        return false;
      }
    }
    const saveTags = () => {
      tagsDirty = true;
      tagsNeedSeedSave = false;
      return persistTags(tags);
    };
    const snapshotTags = () => tags.map(t => ({ ...t }));

    function seedDefaultTags(loadedItems) {
      const out = DEFAULT_TAGS.map(t => ({ ...t }));
      const seen = new Set(out.map(t => DL.tagKey(t.name)));
      for (const it of loadedItems || []) {
        if (out.length >= DL.MAX_TAGS) break;
        const clean = DL.normalizeTagName(it.tag);
        const k = DL.tagKey(clean);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        out.push({ name: clean, color: defaultHexForTag(clean) });
      }
      return out;
    }

    function loadTags(loadedItems) {
      let raw = null;
      try {
        raw = localStorage.getItem(DL.STORE_TAGS);
      } catch {
        return { tags: seedDefaultTags(loadedItems), needsSave: false };
      }
      if (raw !== null) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.tags)) {
            return { tags: DL.cleanTags(parsed.tags), needsSave: false };
          }
        } catch {
          // fallback to seed below
        }
      }
      return { tags: seedDefaultTags(loadedItems), needsSave: true };
    }

    function appendMissingItemTags(tagList, itemList) {
      const out = tagList.map(t => ({ ...t }));
      const seen = new Set(out.map(t => DL.tagKey(t.name)));
      for (const it of itemList) {
        if (out.length >= DL.MAX_TAGS) break;
        const clean = DL.normalizeTagName(it.tag);
        const k = DL.tagKey(clean);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        out.push({ name: clean, color: defaultHexForTag(clean) });
      }
      return out;
    }

    function registerTagFromDraft(rawTag) {
      const clean = DL.normalizeTagName(rawTag);
      const k = DL.tagKey(clean);
      if (!k) return "";
      const existing = tags.find(t => DL.tagKey(t.name) === k);
      if (existing) return existing.name;
      if (tags.length < DL.MAX_TAGS) {
        tags.push({ name: clean, color: defaultHexForTag(clean) });
        saveTags();
      }
      return clean;
    }

    function rebuildIndex() {
      const m = new Map();
      const due = new Map();
      const ls = [];
      for (const it of data()) {
        const dArr = due.get(it.date);
        if (dArr) dArr.push(it);
        else due.set(it.date, [it]);

        if (it.startDate && it.startDate < it.date) {
          const days = DL.diff(it.startDate, it.date);
          if (days > 90) {
            ls.push(it);
          } else {
            for (let i = 0; i <= days; i++) {
              const k = DL.addDays(it.startDate, i);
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

    function listOf(k) {
      const base = idx.get(k);
      if (!longSpans.length) return base || [];
      const extra = longSpans.filter(it => it.startDate <= k && k <= it.date);
      if (!extra.length) return base || [];
      return base ? base.concat(extra) : extra;
    }

    function dueListOf(k) {
      return byDueDate.get(k) || [];
    }

    function range() {
      if (!end || end === sel) return null;
      return sel < end ? [sel, end] : [end, sel];
    }

    function say(msg, err = false, keepUndo = false) {
      if (!keepUndo && err) lastUndo = null;
      statusMsg = msg || "";
      statusErr = !!err;
      if (typeof hooks.onStatus === "function") hooks.onStatus(statusMsg, statusErr, lastUndo);
    }

    function renderAll() {
      T = DL.getTodayKey();
      NOW = DL.getNowHHMM();
      pendingRender = false;
      rebuildIndex();
      const keepFocus = refocus ? null : focusKey(document.activeElement);
      notify();
      if (keepFocus) restoreFocus(keepFocus);
      if (typeof hooks.onStatus === "function") hooks.onStatus(statusMsg, statusErr, lastUndo);
      applyFocus();
    }

    function select(k, extend = false) {
      if (!DL.validKey(k)) return;
      if (extend) {
        end = k === sel ? null : k;
        awaitEnd = false;
      } else if (rangeMode && !awaitEnd) {
        sel = k;
        end = null;
        awaitEnd = true;
      } else if (rangeMode && awaitEnd) {
        end = k === sel ? null : k;
        awaitEnd = false;
      } else {
        sel = k;
        end = null;
        awaitEnd = false;
      }
      const d = DL.parse(k);
      if (d.getFullYear() !== view.y || d.getMonth() !== view.m) {
        view = { y: d.getFullYear(), m: d.getMonth() };
      }
      renderAll();
    }

    function setRangePreview(anchor, target) {
      if (!DL.validKey(anchor) || !DL.validKey(target)) return false;
      const nextEnd = target === anchor ? null : target;
      if (sel === anchor && end === nextEnd) return false;
      sel = anchor;
      end = nextEnd;
      awaitEnd = false;
      if (typeof hooks.onRangePreview === "function") hooks.onRangePreview(range());
      else renderAll();
      return true;
    }

    function setCalView(v) {
      const next = v === "year" ? "year" : "month";
      if (calView === next) return;
      calView = next;
      renderAll();
    }

    function stepView(delta) {
      if (calView === "year") {
        view = { y: view.y + delta, m: view.m };
        renderAll();
      } else {
        moveView(delta);
      }
    }

    function moveView(delta) {
      const d = new Date(view.y, view.m + delta, 1);
      view = { y: d.getFullYear(), m: d.getMonth() };
      renderAll();
    }

    function jumpMonth(y, m) {
      view = { y, m };
      sel = y + "-" + DL.pad(m + 1) + "-01";
      end = null;
      awaitEnd = false;
      calView = "month";
      renderAll();
    }

    function goToday() {
      T = DL.getTodayKey();
      end = null;
      awaitEnd = false;
      select(T, false);
    }

    function gotoDate(k) {
      if (!DL.validKey(k)) return;
      end = null;
      awaitEnd = false;
      select(k, false);
    }

    function toggleRangeMode() {
      rangeMode = !rangeMode;
      awaitEnd = false;
      if (!rangeMode) end = null;
      renderAll();
    }

    function clearRange() {
      end = null;
      awaitEnd = false;
      if (rangeMode) rangeMode = false;
      renderAll();
    }

    function setAgendaFilter(f) {
      agendaFilter = f === "todo" ? "soon" : f === "open" ? "upcoming" : f;
      renderAll();
    }

    function setAgendaTag(t) {
      agendaTag = t;
      renderAll();
    }

    function setSearchQuery(q, silent = false) {
      searchQuery = q;
      if (!silent) renderAll();
    }

    function snapshotItems() {
      return items.map(it => ({ ...it }));
    }

    function addItem(draft, date, where) {
      if (readonly) return false;
      const title = (draft.title || "").trim();
      if (!title) {
        say("Nhập tên việc trước khi thêm.", true);
        return false;
      }
      if (!DL.validKey(date)) {
        say("Ngày không hợp lệ.", true);
        return false;
      }
      const rawStart = draft.startDate ? String(draft.startDate).trim() : "";
      if (rawStart) {
        if (!DL.validKey(rawStart)) {
          say("Ngày bắt đầu không hợp lệ.", true);
          return false;
        }
        if (rawStart > date) {
          say("Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.", true);
          return false;
        }
      }
      if (items.length >= DL.MAX_ITEMS) {
        say("Tối đa " + DL.MAX_ITEMS + " deadline. Hãy dọn việc đã xong.", true);
        return false;
      }
      const undoSnap = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags() };
      const resolvedTag = registerTagFromDraft(draft.tag);
      const it = DL.cleanItem({
        ...draft,
        title,
        startDate: rawStart && rawStart < date ? rawStart : null,
        date,
        tag: resolvedTag,
        done: false,
        updatedAt: Date.now(),
      });
      items.push(it);
      lastUndo = { ...undoSnap, label: "thêm \"" + it.title + "\"", soft: true };
      const rangeLbl = it.startDate ? DL.fmtDM(it.startDate) + " → " + DL.fmtDM(date) : DL.fmtDM(date);
      if (save()) say("Đã thêm deadline " + rangeLbl + ".", false, true);
      if (date !== sel && where !== "agenda" && where !== "range") sel = date;
      renderAll();
      return true;
    }

    function addRangeItems(draft, r0, r1, mode = "span") {
      if (readonly) return false;
      const title = (draft.title || "").trim();
      if (!title) {
        say("Nhập tên việc trước khi thêm.", true);
        return false;
      }
      if (!DL.validKey(r0) || !DL.validKey(r1)) {
        say("Khoảng ngày không hợp lệ.", true);
        return false;
      }
      const start = r0 <= r1 ? r0 : r1;
      const due = r0 <= r1 ? r1 : r0;
      if (mode !== "daily") {
        return addItem({ ...draft, startDate: start < due ? start : null }, due, "range");
      }
      const totalDays = DL.diff(start, due) + 1;
      if (totalDays > DL.MAX_BATCH_DAYS) {
        say("Tối đa " + DL.MAX_BATCH_DAYS + " ngày mỗi lần tạo hàng loạt (" + totalDays + " ngày đang chọn). Hãy chọn kiểu 1 việc kéo dài hoặc thu hẹp khoảng.", true);
        return false;
      }
      if (items.length + totalDays > DL.MAX_ITEMS) {
        say("Sẽ vượt giới hạn " + DL.MAX_ITEMS + " deadline (cần thêm " + totalDays + " mục). Hãy dọn việc đã xong.", true);
        return false;
      }
      const undoSnap = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags() };
      const resolvedTag = registerTagFromDraft(draft.tag);
      const now = Date.now();
      for (let i = 0; i < totalDays; i++) {
        const d = DL.addDays(start, i);
        items.push(DL.cleanItem({
          ...draft,
          title,
          startDate: null,
          date: d,
          tag: resolvedTag,
          done: false,
          updatedAt: now,
        }));
      }
      lastUndo = { ...undoSnap, label: "thêm " + totalDays + " deadline (" + DL.fmtDM(start) + "–" + DL.fmtDM(due) + ")", soft: true };
      if (save()) say("Đã thêm " + totalDays + " deadline (" + DL.fmtDM(start) + "–" + DL.fmtDM(due) + ").", false, true);
      renderAll();
      return true;
    }

    function updateItem(id, patch) {
      const i = items.findIndex(it => it.id === id);
      if (i < 0) return false;
      items[i] = DL.cleanItem({ ...items[i], ...patch, updatedAt: Date.now() }) || items[i];
      return save();
    }

    function toggleDone(id, done) {
      if (readonly) return;
      const it = items.find(x => x.id === id);
      if (!it) return;
      lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags(), label: (done ? "đánh dấu xong \"" : "mở lại \"") + it.title + "\"", soft: true };
      if (updateItem(id, { done, doneAt: done ? Date.now() : null })) {
        say(done ? "Đã xong: " + it.title + "." : "Đã mở lại: " + it.title + ".", false, true);
      }
      renderAll();
    }

    function deleteItem(id) {
      if (readonly) return;
      const it = items.find(x => x.id === id);
      if (!it) return;
      lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags(), label: "xóa \"" + it.title + "\"" };
      items = items.filter(x => x.id !== id);
      if (editingId === id) {
        editingId = null;
        editingWhere = null;
        editDraft = null;
      }
      if (save()) say("Đã xóa: " + it.title + ".", false, true);
      renderAll();
    }

    function startEdit(id, where) {
      if (readonly) return;
      editingId = id;
      editingWhere = where || "day";
      if (!refocus) {
        const esc = s => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
        refocus = ['ul.dlist[data-where="' + esc(editingWhere) + '"] > li.ditem.ditem-edit input[type="text"]'];
      }
      renderAll();
    }

    function cancelEdit() {
      editingId = null;
      editingWhere = null;
      renderAll();
    }

    function saveEdit(id, draft) {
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
      if (!DL.validKey(draft.date)) {
        say("Ngày không hợp lệ.", true);
        return false;
      }
      const rawStart = draft.startDate ? String(draft.startDate).trim() : "";
      if (rawStart) {
        if (!DL.validKey(rawStart)) {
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
      const undoSnap = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags() };
      const resolvedTag = registerTagFromDraft(draft.tag);
      lastUndo = { ...undoSnap, label: (moved ? "dời \"" : "sửa \"") + it.title + "\"", soft: true };
      const saved = updateItem(id, {
        title,
        startDate,
        date: draft.date,
        time: draft.time || null,
        priority: draft.priority === "urgent" ? "urgent" : "normal",
        tag: resolvedTag,
      });
      editingId = null;
      editingWhere = null;
      if (saved) say(moved ? "Đã cập nhật lịch sang " + DL.fmtDM(draft.date) + "." : "Đã lưu thay đổi.", false, true);
      renderAll();
      return true;
    }

    function addTag(name, color) {
      if (readonly) return { ok: false, err: "Đang ở chế độ chỉ xem." };
      const cleanName = DL.normalizeTagName(name);
      const k = DL.tagKey(cleanName);
      if (!k) return { ok: false, err: "Nhập tên nhãn." };
      if (tags.some(t => DL.tagKey(t.name) === k)) return { ok: false, err: "Nhãn này đã tồn tại." };
      if (tags.length >= DL.MAX_TAGS) return { ok: false, err: "Tối đa " + DL.MAX_TAGS + " nhãn." };
      const hex = DL.normalizeHex(color) || defaultHexForTag(cleanName);
      tags.push({ name: cleanName, color: hex });
      lastUndo = null;
      if (saveTags()) say("Đã thêm nhãn #" + cleanName + ".");
      renderAll();
      return { ok: true };
    }

    function updateTag(oldName, newName, newColor) {
      if (readonly) return { ok: false, err: "Đang ở chế độ chỉ xem." };
      const oldKey = DL.tagKey(oldName);
      if (!oldKey) return { ok: false, err: "Nhãn không hợp lệ." };
      const idxTag = tags.findIndex(t => DL.tagKey(t.name) === oldKey);
      if (idxTag < 0) return { ok: false, err: "Không tìm thấy nhãn." };
      const cleanNew = DL.normalizeTagName(newName);
      const newKey = DL.tagKey(cleanNew);
      if (!newKey) return { ok: false, err: "Tên nhãn không được để trống." };
      if (tags.some((t, i) => i !== idxTag && DL.tagKey(t.name) === newKey)) {
        return { ok: false, err: "Đã có nhãn trùng tên này." };
      }
      const prevEntry = tags[idxTag];
      const hex = DL.normalizeHex(newColor) || prevEntry.color;
      if (cleanNew === prevEntry.name && hex === prevEntry.color) return { ok: true };

      lastUndo = {
        itemsSnapshot: snapshotItems(),
        tagsSnapshot: snapshotTags(),
        label: "sửa nhãn #" + prevEntry.name,
      };
      tags[idxTag] = { name: cleanNew, color: hex };
      let itemsChanged = false;
      const now = Date.now();
      items = items.map(it => {
        if (DL.tagKey(it.tag) === oldKey && it.tag !== cleanNew) {
          itemsChanged = true;
          return { ...it, tag: cleanNew, updatedAt: now };
        }
        return it;
      });
      if (DL.tagKey(agendaTag) === oldKey) agendaTag = cleanNew;
      if (typeof hooks.onTagRenamed === "function") hooks.onTagRenamed(oldKey, cleanNew);
      let ok = saveTags();
      if (itemsChanged) ok = save() && ok;
      if (ok) say("Đã cập nhật nhãn #" + cleanNew + ".", false, true);
      renderAll();
      return { ok: true };
    }

    function deleteTag(name) {
      if (readonly) return;
      const k = DL.tagKey(name);
      if (!k) return;
      const entry = tags.find(t => DL.tagKey(t.name) === k);
      if (!entry) return;
      let affected = 0;
      for (const it of items) {
        if (DL.tagKey(it.tag) === k) affected++;
      }
      lastUndo = {
        itemsSnapshot: snapshotItems(),
        tagsSnapshot: snapshotTags(),
        label: "xóa nhãn #" + entry.name,
      };
      tags = tags.filter(t => DL.tagKey(t.name) !== k);
      if (affected > 0) {
        const now = Date.now();
        items = items.map(it => DL.tagKey(it.tag) === k ? { ...it, tag: "", updatedAt: now } : it);
      }
      if (DL.tagKey(agendaTag) === k) agendaTag = "";
      if (typeof hooks.onTagDeleted === "function") hooks.onTagDeleted(k);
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

    function resetDefaultTags() {
      if (readonly) return;
      lastUndo = {
        itemsSnapshot: snapshotItems(),
        tagsSnapshot: snapshotTags(),
        label: "đặt lại nhãn mẫu",
      };
      const next = DEFAULT_TAGS.map(t => ({ ...t }));
      const seen = new Set(next.map(t => DL.tagKey(t.name)));
      const oldByKey = new Map(tags.map(t => [DL.tagKey(t.name), t]));
      for (const it of items) {
        if (next.length >= DL.MAX_TAGS) break;
        const clean = DL.normalizeTagName(it.tag);
        const k = DL.tagKey(clean);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        const prev = oldByKey.get(k);
        next.push({ name: prev ? prev.name : clean, color: prev ? prev.color : defaultHexForTag(clean) });
      }
      tags = next;
      if (saveTags()) say("Đã đặt lại danh sách nhãn mẫu.", false, true);
      renderAll();
    }

    function rescheduleItem(id, mode) {
      if (readonly) return;
      const it = items.find(x => x.id === id);
      if (!it) return;
      T = DL.getTodayKey();
      const targetDate = mode === "tomorrow"
        ? DL.addDays(T, 1)
        : DL.addDays(it.date < T ? T : it.date, 7);
      const startDate = it.startDate ? DL.addDays(targetDate, -DL.diff(it.startDate, it.date)) : null;
      lastUndo = {
        itemsSnapshot: snapshotItems(),
        tagsSnapshot: snapshotTags(),
        label: "dời \"" + it.title + "\"",
      };
      if (updateItem(id, { startDate, date: targetDate, done: false, doneAt: null })) {
        say("Đã dời \"" + it.title + "\" sang " + DL.fmtDM(targetDate) + ".", false, true);
      }
      renderAll();
    }

    // ---- Phiên "Lên lại kế hoạch": xử lý từng việc quá hạn, một lần Hoàn tác cho cả phiên ----
    let replanSession = null;
    function beginReplan() {
      if (readonly) return [];
      T = DL.getTodayKey();
      NOW = DL.getNowHHMM();
      replanSession = { snapshot: snapshotItems(), tagsSnapshot: snapshotTags(), moved: 0, done: 0, dropped: 0, skipped: 0 };
      return DL.sortAgenda(items.filter(it => DL.isOverdue(it, T, NOW))).map(it => it.id);
    }
    function replanStep(id, action, date) {
      if (readonly || !replanSession) return false;
      const i = items.findIndex(x => x.id === id);
      if (i < 0) return false;
      T = DL.getTodayKey();
      NOW = DL.getNowHHMM();
      const now = Date.now();
      if (action === "move") {
        if (!DL.validKey(date)) return false;
        items[i] = DL.replanTo(items[i], date, T, NOW, now);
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
    function endReplan() {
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

    function rescheduleAllOverdueToday() {
      if (readonly) return;
      T = DL.getTodayKey();
      NOW = DL.getNowHHMM();
      const overdueItems = items.filter(it => DL.isOverdue(it, T, NOW));
      if (!overdueItems.length) {
        say("Không có việc nào đang quá hạn.");
        return;
      }
      lastUndo = {
        itemsSnapshot: snapshotItems(),
        tagsSnapshot: snapshotTags(),
        label: "dời " + overdueItems.length + " việc quá hạn về hôm nay",
      };
      const ids = new Set(overdueItems.map(it => it.id));
      const now = Date.now();
      items = items.map(it => (ids.has(it.id) ? DL.replanTo(it, T, T, NOW, now) : it));
      if (save()) say("Đã dời " + overdueItems.length + " việc quá hạn về hôm nay (" + DL.fmtDM(T) + ").", false, true);
      renderAll();
    }

    function undoLast() {
      if (readonly || !lastUndo) return;
      items = DL.cleanV2(lastUndo.itemsSnapshot).items;
      let ok = save();
      if (Array.isArray(lastUndo.tagsSnapshot)) {
        tags = DL.cleanTags(lastUndo.tagsSnapshot);
        ok = saveTags() && ok;
      }
      const lbl = lastUndo.label;
      lastUndo = null;
      if (ok) say("Đã hoàn tác " + lbl + ".");
      renderAll();
      if (typeof hooks.onUndo === "function") hooks.onUndo();
    }

    function filteredAgenda(filterOverride) {
      const f = filterOverride || agendaFilter;
      const all = data();
      const usedTags = DL.allTags(all);
      if (agendaTag && !usedTags.some(t => DL.tagKey(t) === DL.tagKey(agendaTag))) agendaTag = "";
      const list = DL.agendaList(all, f, T, NOW, agendaTag);
      if (!searchQuery.trim()) return list;
      // Không phân biệt dấu: người dùng điện thoại thường gõ "hop" cho "Họp"
      return list.filter(it => DL.matchesQuery(it, searchQuery));
    }

    // Trên điện thoại (có Web Share với file): mở bảng chia sẻ để gửi qua Zalo/AirDrop/Lưu vào Tệp;
    // ngược lại tải file xuống. Trả về true nếu đã chia sẻ/tải, false nếu người dùng hủy.
    async function deliverFile(text, name, type) {
      const blob = new Blob([text], { type });
      if (hooks.preferShare && hooks.preferShare() && typeof navigator.share === "function" && typeof File === "function") {
        const file = new File([blob], name, { type });
        let can = false;
        try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch { can = false; }
        if (can) {
          try {
            await navigator.share({ files: [file], title: name });
            return true;
          } catch (err) {
            if (err && err.name === "AbortError") return false;
          }
        }
      }
      const a = el("a", { href: URL.createObjectURL(blob), download: name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return true;
    }

    async function exportJSON() {
      const list = data();
      const payload = readonly
        ? { version: 2, exportedAt: Date.now(), items: list }
        : { version: 2, exportedAt: Date.now(), items: list, tombs, tags: snapshotTags() };
      const ok = await deliverFile(JSON.stringify(payload, null, 2), "deadline-" + DL.getTodayKey() + ".json", "application/json");
      if (!ok) return;
      if (!readonly) markBackup();
      say("Đã xuất file JSON (" + list.length + " deadline). Giữ file này ở nơi khác (Drive, iCloud, Zalo Cloud) làm bản sao lưu.");
      renderAll();
    }

    async function exportICS() {
      const r = DL.toICS(data());
      if (!r.count) {
        say("Không có deadline nào chưa xong để xuất ra lịch.", true);
        return;
      }
      const ok = await deliverFile(r.text, "deadline-" + DL.getTodayKey() + ".ics", "text/calendar");
      if (ok) say("Đã xuất " + r.count + " deadline chưa xong ra file .ics. Mở file bằng app Lịch để được nhắc trước giờ hạn.");
    }

    const backupInfo = () => ({ lastBackupAt: meta.lastBackupAt, persisted: storagePersisted });

    async function prepareImport(file) {
      if (!file) return null;
      let parsed;
      try {
        parsed = DL.parseImport(JSON.parse(await file.text()));
      } catch {
        say("File không đúng định dạng hoặc không có deadline nào hợp lệ.", true);
        return null;
      }
      const merged = DL.mergeItems(items, parsed.items, tombs, parsed.tombs);
      pendingImport = parsed;
      const info = {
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
      if (typeof hooks.onOpenImport === "function") hooks.onOpenImport(info);
      return info;
    }

    function applyImport(mode) {
      const r = pendingImport;
      pendingImport = null;
      if (!r || (mode !== "merge" && mode !== "replace")) return;
      lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags(), label: "nhập JSON" };
      if (mode === "merge") {
        const m = DL.mergeItems(items, r.items, tombs, r.tombs);
        const cut = Math.max(0, m.items.length - DL.MAX_ITEMS);
        items = m.items.slice(0, DL.MAX_ITEMS);
        tombs = m.tombs;
        let nextTags = tags.map(t => ({ ...t }));
        if (r.tags && r.tags.length) {
          const idxByKey = new Map(nextTags.map((t, i) => [DL.tagKey(t.name), i]));
          for (const t of r.tags) {
            const k = DL.tagKey(t.name);
            if (!k) continue;
            if (idxByKey.has(k)) {
              nextTags[idxByKey.get(k)].color = t.color;
            } else if (nextTags.length < DL.MAX_TAGS) {
              idxByKey.set(k, nextTags.length);
              nextTags.push({ ...t });
            }
          }
        }
        tags = appendMissingItemTags(nextTags, items);
        const ok = save() && saveTags();
        if (ok) {
          say(
            "Đã gộp: " + m.added + " mới · " + m.updated + " cập nhật · " + m.same + " trùng/cũ hơn" +
              (m.removed ? " · " + m.removed + " xóa theo máy kia" : "") + "." +
              (cut ? " Bỏ qua " + cut + " mục vượt giới hạn " + DL.MAX_ITEMS + "." : ""),
            !!cut,
            true
          );
        }
      } else {
        items = r.items.slice();
        tags = r.tags !== null ? appendMissingItemTags(r.tags, items) : appendMissingItemTags(tags, items);
        const ok = save() && saveTags();
        if (ok) {
          say(
            "Đã thay thế toàn bộ bằng " + items.length + " deadline." +
              (r.skipped ? " Bỏ qua " + r.skipped + " mục vượt giới hạn " + DL.MAX_ITEMS + "." : ""),
            !!r.skipped,
            true
          );
        }
      }
      editingId = null;
      editingWhere = null;
      editDraft = null;
      renderAll();
    }

    function requestPurgeDone() {
      const doneList = data().filter(it => it.done);
      if (!doneList.length) return;
      pendingConfirm = {
        title: "Xóa " + doneList.length + " việc đã xong?",
        action: () => {
          lastUndo = { itemsSnapshot: snapshotItems(), tagsSnapshot: snapshotTags(), label: "dọn " + doneList.length + " việc đã xong" };
          items = items.filter(it => !it.done);
          if (save()) say("Đã dọn " + doneList.length + " việc đã xong.", false, true);
          renderAll();
        },
      };
      if (typeof hooks.onOpenConfirm === "function") hooks.onOpenConfirm(pendingConfirm.title);
      else runConfirm(true);
    }

    function runConfirm(ok) {
      const c = pendingConfirm;
      pendingConfirm = null;
      if (ok && c && typeof c.action === "function") c.action();
    }

    async function generateShareLink() {
      const list = data();
      if (!list.length) {
        say("Chưa có deadline nào để chia sẻ.", true);
        return "";
      }
      shareLink = location.href.split("#")[0] + "#plan=" + await DL.encodePlan(DL.toCompact(list));
      if (location.protocol === "file:") {
        say("Đang mở file cục bộ: link tạo ra chỉ dùng trên máy này. Hãy host hoặc dùng Xuất JSON để gửi máy khác.", true, true);
      } else if (shareLink.length > 8000) {
        say("Link khá dài (" + shareLink.length + " ký tự), một số trình duyệt có thể cắt.", true, true);
      } else {
        say("Đã tạo link chỉ xem (" + shareLink.length + " ký tự).", false, true);
      }
      renderAll();
      return shareLink;
    }

    async function toggleReadonlyPreview() {
      if (readonly) {
        exitReadonly();
        return;
      }
      const list = items;
      if (!list.length) {
        say("Chưa có dữ liệu để xem thử chế độ chỉ xem.", true);
        return;
      }
      const token = await DL.encodePlan(DL.toCompact(list));
      location.hash = "#plan=" + token;
    }

    function exitReadonly() {
      if (location.hash.startsWith("#plan=")) {
        history.replaceState(null, "", location.pathname + location.search);
      }
      applyHash();
    }

    async function applyHash() {
      const m = location.hash.match(/^#plan=([A-Za-z0-9_-]+)$/);
      editingId = null;
      editingWhere = null;
      editDraft = null;
      if (!m) {
        if (readonly) {
          sel = DL.getTodayKey();
          end = null;
          view = { y: DL.parse(sel).getFullYear(), m: DL.parse(sel).getMonth() };
        }
        readonly = false;
        shared = [];
        if (mirrorDone && tagsNeedSeedSave && persistTags(tags)) tagsNeedSeedSave = false;
        if (typeof hooks.onBanner === "function") hooks.onBanner(null, false, false);
        renderAll();
        return;
      }
      try {
        const r = await DL.decodePlan(m[1]);
        readonly = true;
        shared = r.items;
        shareLink = "";
        const today = DL.getTodayKey();
        const first = DL.sortAgenda(shared.filter(it => !it.done && it.date >= today))[0] || DL.sortAgenda(shared)[0];
        if (first) {
          sel = first.date;
          end = null;
          view = { y: DL.parse(sel).getFullYear(), m: DL.parse(sel).getMonth() };
        }
        if (typeof hooks.onBanner === "function") {
          const skipNote = r.skipped ? ", bỏ qua " + r.skipped + " mục vượt giới hạn" : "";
          hooks.onBanner("CHỈ XEM · kế hoạch được chia sẻ (" + shared.length + " deadline" + skipNote + "). Không thể chỉnh sửa.", false, true);
        }
      } catch {
        readonly = false;
        shared = [];
        if (typeof hooks.onBanner === "function") {
          hooks.onBanner("Link chia sẻ bị hỏng hoặc không đọc được. Đang hiển thị lịch của bạn.", true, false);
        }
      }
      renderAll();
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text);
        say("Đã sao chép vào clipboard.", false, true);
        return true;
      } catch {
        say("Chưa tự sao chép được — hãy nhấn Ctrl/Cmd+C.", true, true);
        return false;
      }
    }

    function bindGridDrag(gridEl, opts = {}) {
      if (!gridEl) return () => {};
      let active = false;
      let anchorKey = null;
      let lastKey = null;
      let isDragging = false;
      let suppressClick = false;
      let touchDrag = false;

      const onMove = e => {
        if (!active) return;
        const under = document.elementFromPoint(e.clientX, e.clientY);
        const cell = under && under.closest ? under.closest("[data-k]") : null;
        if (!cell || !gridEl.contains(cell)) return;
        const targetKey = cell.dataset.k;
        if (!targetKey) return;
        if (targetKey !== anchorKey) isDragging = true;
        if (isDragging) {
          if (e.cancelable) e.preventDefault();
          if (targetKey !== lastKey) {
            lastKey = targetKey;
            setRangePreview(anchorKey, targetKey);
          }
        }
      };

      const cleanup = finish => {
        if (!active) return;
        const wasDragging = isDragging;
        active = false;
        isDragging = false;
        touchDrag = false;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        gridEl.classList.remove("is-dragging");
        if (wasDragging) {
          suppressClick = true;
          setTimeout(() => { suppressClick = false; }, 40);
          if (finish && typeof opts.onDragEnd === "function") opts.onDragEnd(range());
          else if (finish) renderAll();
        }
      };

      const onUp = () => cleanup(true);
      const onCancel = () => cleanup(false);

      const onDown = e => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest("[data-no-drag]")) return;
        const cell = e.target && e.target.closest ? e.target.closest("[data-k]") : null;
        if (!cell || !gridEl.contains(cell)) return;
        if (e.pointerType === "touch" && !rangeMode) return;
        active = true;
        touchDrag = e.pointerType === "touch";
        anchorKey = cell.dataset.k;
        lastKey = anchorKey;
        isDragging = false;
        gridEl.classList.add("is-dragging");
        if (touchDrag && e.cancelable) e.preventDefault();
        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onCancel);
      };

      const onClickCapture = e => {
        if (suppressClick) {
          e.preventDefault();
          e.stopPropagation();
          suppressClick = false;
        }
      };

      gridEl.addEventListener("pointerdown", onDown);
      gridEl.addEventListener("click", onClickCapture, true);
      return () => {
        gridEl.removeEventListener("pointerdown", onDown);
        gridEl.removeEventListener("click", onClickCapture, true);
        cleanup(false);
      };
    }

    function buildRowRefocus(row) {
      const ul = row.closest("ul.dlist");
      const where = ul?.dataset?.where || "";
      const id = row.dataset.id || "";
      const esc = s => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
      const listSel = where ? 'ul.dlist[data-where="' + esc(where) + '"]' : "ul.dlist";
      const prevIds = ul ? [...ul.querySelectorAll(":scope > li.ditem[data-id]")].map(li => li.dataset.id) : [];
      const idx = prevIds.indexOf(id);
      const targets = [];
      const pushRow = itemId => {
        const selStr = listSel + ' > li.ditem[data-id="' + esc(itemId) + '"]';
        targets.push(selStr + " input.chk", selStr + " button");
      };
      if (id) pushRow(id);
      if (idx >= 0) {
        for (let i = idx + 1; i < prevIds.length; i++) pushRow(prevIds[i]);
        for (let i = idx - 1; i >= 0; i--) pushRow(prevIds[i]);
      }
      targets.push(listSel + " > li.ditem input.chk", listSel + " > li.ditem button");
      if (where === "overdue") {
        targets.push("#overdueModule .rescue-btn", '#agendaModule ul.dlist > li.ditem input.chk', '#agendaModule .ag-tab[aria-pressed="true"]');
      } else if (where === "agenda") {
        targets.push("#agendaModule .empty-box", '#agendaModule .ag-tab[aria-pressed="true"]', "#agendaModule select");
      } else if (where === "day") {
        targets.push("#inspectorModule .empty-box", '#inspectorModule .insp-add-form button[type="submit"]', "#inspectorModule .insp-qa");
      } else if (where === "range") {
        targets.push("#rangeModule .empty-box", "#rangeModule .mod-head button");
      }
      targets.push("#btnNew", "#dockNew");
      return targets;
    }

    function bindShortcuts(callbacks = {}) {
      const onKey = e => {
        if (document.querySelector("dialog[open]")) return;
        const active = document.activeElement;
        // Checkbox không nhận ký tự gõ nên không xem là ô nhập text (giữ phím tắt dòng việc và Ctrl/⌘ Z).
        const inTextInput = active && active.matches && active.matches(
          'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable]:not([contenteditable="false"])'
        );
        // Ctrl/⌘ Z: hoàn tác thao tác cuối (không chiếm Ctrl Z khi đang gõ trong ô nhập)
        if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === "z" || e.key === "Z")) {
          if (!inTextInput && lastUndo && !readonly) {
            e.preventDefault();
            const undoRow = active && active.closest ? active.closest("li.ditem[data-id]") : null;
            const emptyBox = !undoRow && active && active.matches && active.matches(".empty-box[data-where]") ? active : null;
            if (undoRow) refocus = buildRowRefocus(undoRow);
            else if (emptyBox) {
              const w = emptyBox.dataset.where || "";
              const esc = s => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
              const listSel = w ? 'ul.dlist[data-where="' + esc(w) + '"]' : "ul.dlist";
              refocus = [listSel + " > li.ditem input.chk", listSel + " > li.ditem button", "#btnNew", "#dockNew"];
            }
            undoLast();
          }
          return;
        }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const mpOpen = !document.getElementById("monthPicker")?.hidden;
        if (e.key === "Escape") {
          if (typeof callbacks.onEscape === "function") {
            callbacks.onEscape(inTextInput, active);
            return;
          }
          if (inTextInput && active.blur) active.blur();
          if (editingId) cancelEdit();
          else if (end) clearRange();
          return;
        }
        if (inTextInput) return;
        const row = active && active.closest ? active.closest("li.ditem[data-id]") : null;
        if (row && !row.classList.contains("ditem-edit") && !mpOpen && !e.shiftKey && !readonly) {
          const k = e.key;
          const kl = k.length === 1 ? k.toLowerCase() : k;
          if (kl === "x" || kl === "m" || kl === "w" || kl === "e" || k === "Delete" || k === "Backspace") {
            e.preventDefault();
            const id = row.dataset.id;
            const it = items.find(x => x.id === id);
            if (!it) return;
            if (kl === "e") {
              const ul = row.closest("ul.dlist");
              const where = ul?.dataset?.where || "day";
              const esc = s => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
              refocus = ['ul.dlist[data-where="' + esc(where) + '"] > li.ditem.ditem-edit input[type="text"]'];
              if (typeof callbacks.startEdit === "function") callbacks.startEdit(id, where);
              else startEdit(id, where);
              return;
            }
            if (kl === "x") {
              refocus = buildRowRefocus(row);
              toggleDone(id, !it.done);
              return;
            }
            if (kl === "m") {
              if (it.done) return;
              refocus = buildRowRefocus(row);
              rescheduleItem(id, "tomorrow");
              return;
            }
            if (kl === "w") {
              if (it.done) return;
              refocus = buildRowRefocus(row);
              rescheduleItem(id, "plus7");
              return;
            }
            if (k === "Delete" || k === "Backspace") {
              refocus = buildRowRefocus(row);
              deleteItem(id);
              return;
            }
          }
        }
        if (!e.shiftKey && (e.key === "[" || e.key === "PageUp")) {
          e.preventDefault();
          if (typeof callbacks.prevMonth === "function") callbacks.prevMonth();
        } else if (!e.shiftKey && (e.key === "]" || e.key === "PageDown")) {
          e.preventDefault();
          if (typeof callbacks.nextMonth === "function") callbacks.nextMonth();
        } else if (mpOpen) {
          return;
        } else if (e.key === "n" || e.key === "N") {
          e.preventDefault();
          if (typeof callbacks.focusAdd === "function") callbacks.focusAdd();
        } else if (!e.shiftKey && (e.key === "v" || e.key === "V")) {
          e.preventDefault();
          if (typeof callbacks.toggleCalView === "function") callbacks.toggleCalView();
        } else if (e.key === "t" || e.key === "T") {
          e.preventDefault();
          if (typeof callbacks.goToday === "function") callbacks.goToday();
          else goToday();
        } else if (e.key === "/") {
          e.preventDefault();
          if (typeof callbacks.focusSearch === "function") callbacks.focusSearch();
        } else if (e.key === "?") {
          e.preventDefault();
          if (typeof callbacks.openHelp === "function") callbacks.openHelp();
        }
      };
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }

    // ---- Làm mới nền & đồng bộ đa tab ----
    const isBusy = () => {
      if (editingId) return true;
      if (document.querySelector("dialog[open]")) return true;
      const mp = document.getElementById("monthPicker");
      if (mp && !mp.hidden) return true;
      const a = document.activeElement;
      return !!(a && ((a.matches && a.matches("input, select, textarea")) || (a.closest && a.closest(".insp-add-form, .compact-form"))));
    };
    const bgRefresh = () => {
      if (isBusy() || pointerDown) pendingRender = true;
      else renderAll();
    };
    const flushPending = () => setTimeout(() => {
      if (pendingRender && !pointerDown && !isBusy()) renderAll();
    }, 0);

    document.addEventListener("pointerdown", () => { pointerDown = true; }, true);
    document.addEventListener("pointerup", () => { pointerDown = false; flushPending(); }, true);
    document.addEventListener("pointercancel", () => { pointerDown = false; flushPending(); }, true);
    document.addEventListener("focusout", flushPending);
    setInterval(bgRefresh, 60000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") bgRefresh(); });
    window.addEventListener("focus", bgRefresh);
    window.addEventListener("hashchange", applyHash);
    window.addEventListener("storage", e => {
      if (e.key === META_KEY) { meta = loadMeta(); bgRefresh(); return; }
      if (e.key !== DL.STORE_V2 && e.key !== DL.STORE_TAGS && e.key !== null) return;
      if (e.key === DL.STORE_V2 || e.key === null) {
        itemsDirty = true;
        const loaded = loadItems();
        items = loaded.items;
        tombs = loaded.tombs || {};
        lsSavedAt = loaded.savedAt || 0;
        savedIds = new Set(items.map(it => it.id));
        if (editingId && !items.some(it => it.id === editingId)) {
          editingId = null;
          editingWhere = null;
          editDraft = null;
        }
      }
      if (e.key === DL.STORE_TAGS || e.key === null) {
        tagsDirty = true;
        tagsNeedSeedSave = false;
        tags = loadTags(items).tags;
      }
      lastUndo = null;
      if (!readonly) {
        bgRefresh();
        if (typeof hooks.onTagsExternalChange === "function") hooks.onTagsExternalChange();
      }
    });

    // Nếu bản IndexedDB mới hơn localStorage (localStorage bị xóa hoặc ghi lỗi) → khôi phục; ngược lại → làm mới bản sao.
    async function reconcileWithMirror() {
      let itemsChanged = false;
      let tagsChanged = false;
      let metaChanged = false;
      let note = null;
      try {
        const [mi, mt, mm] = await Promise.all([IDB.get("deadlines"), IDB.get("tags"), IDB.get("meta")]);
        const miAt = mi ? Number(mi.savedAt) || 0 : 0;
        if (!itemsDirty && mi && Array.isArray(mi.items) && miAt > lsSavedAt) {
          const r = DL.cleanV2(mi);
          if (r.items.length || !items.length) {
            items = r.items;
            tombs = DL.cleanTombs(mi.tombs);
            savedIds = new Set(items.map(it => it.id));
            persist(items, tombs);
            itemsChanged = true;
            if (items.length) note = ["Đã khôi phục " + items.length + " deadline từ bản sao dự phòng trong trình duyệt.", false];
          }
        } else if (!itemsDirty && (items.length || Object.keys(tombs).length)) {
          IDB.put("deadlines", { version: 2, savedAt: lsSavedAt || Date.now(), items, tombs });
        }
        if (mt && Array.isArray(mt.tags) && tagsNeedSeedSave && !tagsDirty) {
          tags = appendMissingItemTags(DL.cleanTags(mt.tags), items);
          tagsNeedSeedSave = false;
          persistTags(tags);
          tagsChanged = true;
        } else if (!tagsNeedSeedSave && !tagsDirty && !mt) {
          IDB.put("tags", { version: 1, savedAt: Date.now(), tags });
        }
        if (mm && Number(mm.lastBackupAt) > meta.lastBackupAt) {
          meta.lastBackupAt = Number(mm.lastBackupAt);
          saveMeta();
          metaChanged = true;
        }
      } finally {
        mirrorDone = true;
        // Đảm bảo nhãn trong các việc vừa khôi phục (nếu chưa có bản sao nhãn) cũng được lưu xuống localStorage
        if (itemsChanged && !tagsChanged && tagsNeedSeedSave && !tagsDirty) {
          tags = appendMissingItemTags(tags, items);
        }
        if (tagsNeedSeedSave && !tagsDirty && !readonly && persistTags(tags)) {
          tagsNeedSeedSave = false;
        }
      }
      if (metaChanged && typeof hooks.onBackupInfo === "function") hooks.onBackupInfo();
      if (itemsChanged || tagsChanged) {
        if (note && !readonly) say(note[0], note[1]);
        if (!readonly || tagsChanged) bgRefresh();
        if (tagsChanged && typeof hooks.onTagsExternalChange === "function") hooks.onTagsExternalChange();
      }
      return note;
    }

    async function checkPersist() {
      const prev = storagePersisted;
      try {
        if (!navigator.storage || typeof navigator.storage.persisted !== "function") return;
        storagePersisted = await navigator.storage.persisted();
        if (!storagePersisted && typeof navigator.storage.persist === "function") storagePersisted = await navigator.storage.persist();
      } catch {
        storagePersisted = null;
      }
      if (storagePersisted !== prev) {
        if (typeof hooks.onBackupInfo === "function") hooks.onBackupInfo();
        else bgRefresh();
      }
    }

    function backupNudge() {
      if (readonly || items.length < 3) return null;
      const now = Date.now();
      if (now - meta.nudgedAt < 3 * 864e5) return null;
      const days = meta.lastBackupAt ? Math.floor((now - meta.lastBackupAt) / 864e5) : null;
      if (days !== null && days < 14) return null;
      meta.nudgedAt = now;
      saveMeta();
      return [
        (days === null ? "Bạn chưa sao lưu lần nào." : "Đã " + days + " ngày chưa sao lưu.") +
          " Dữ liệu chỉ nằm trong trình duyệt này: vào Công cụ → Xuất JSON để giữ một bản an toàn.",
        false,
      ];
    }

    async function init() {
      const boot = loadItems();
      items = boot.items;
      tombs = boot.tombs || {};
      lsSavedAt = boot.savedAt || 0;
      savedIds = new Set(items.map(it => it.id));
      const tagBoot = loadTags(items);
      tags = tagBoot.tags;
      tagsNeedSeedSave = tagBoot.needsSave;

      const hasPlan = location.hash.startsWith("#plan=");
      if (hasPlan) {
        // Chờ giải mã #plan= trước lần vẽ đầu để người xem không thấy lịch cá nhân chớp qua
        await applyHash();
        const note = boot.note || backupNudge();
        if (note) say(note[0], note[1]);
      } else {
        // Vẽ ngay từ localStorage, không chờ IndexedDB hay Storage API
        if (typeof hooks.onBanner === "function") hooks.onBanner(null, false, false);
        const note = boot.note || backupNudge();
        if (note) say(note[0], note[1]);
        renderAll();
      }

      checkPersist();
      reconcileWithMirror().catch(() => null);
    }

    return {
      init,
      getState: () => ({
        T, NOW, sel, end, rangeMode, awaitEnd, view: { ...view }, calView, readonly,
        agendaFilter, agendaTag, searchQuery, editingId, editingWhere,
        shareLink, lastUndo, items, data: data(),
      }),
      range,
      listOf,
      dueListOf,
      monthStats: y => monthStats(y, data(), T, NOW),
      filteredAgenda,
      select,
      setRangePreview,
      setCalView,
      stepView,
      moveView,
      jumpMonth,
      gotoDate,
      toggleRangeMode,
      clearRange,
      setAgendaFilter,
      setAgendaTag,
      setSearchQuery,
      addItem,
      addRangeItems,
      toggleDone,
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
      getTags: () => tags.map(t => ({ ...t })),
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
      bindGridDrag,
      bindShortcuts,
      renderAll,
    };
  }

  const mqCoarse = window.matchMedia("(pointer: coarse)");
  const ctrl = createController({
    render,
    preferShare: () => isMobile() || mqCoarse.matches,
    onStatus(msg, err, lastUndo) {
      lastStatusMsg = msg || "";
      const bar = $("statusBar");
      const key = (err ? "!" : "") + (msg || "") + "|" + (lastUndo ? lastUndo.label : "");
      if (key !== toastKey) {
        toastKey = key;
        toastHidden = false;
        clearTimeout(toastTimer);
        toastTimer = null;
        // Thao tác nhẹ (thêm, xong, sửa) có Hoàn tác nhưng tự ẩn sau 8s, Ctrl/⌘ Z vẫn dùng được.
        // Thao tác nặng (xóa, nhập, lên lại kế hoạch, dọn đã xong) giữ toast tới khi người dùng xử lý.
        if (msg && (!lastUndo || lastUndo.soft)) {
          toastTimer = setTimeout(() => {
            toastHidden = true;
            bar.classList.remove("has-msg");
            bar.replaceChildren();
          }, lastUndo ? 8000 : 4000);
        }
      }
      const show = !!(msg || lastUndo) && !toastHidden;
      bar.className = "statusbar" + (err ? " err" : "") + (show ? " has-msg" : "");
      if (!show) { bar.replaceChildren(); return; }
      const nodes = [el("span", { class: "sb-msg", text: msg || ("Có thể hoàn tác " + lastUndo.label + ".") })];
      if (lastUndo) {
        nodes.push(el("button", {
          type: "button",
          class: "cbtn sm sb-undo",
          title: "Hoàn tác (Ctrl/⌘ Z)",
          onclick: () => ctrl.undoLast(),
        }, svgIcon("undo", 13), "Hoàn tác"));
      }
      nodes.push(el("button", {
        type: "button",
        class: "sb-close",
        "aria-label": "Đóng thông báo",
        text: "×",
        onclick: () => {
          toastHidden = true;
          clearTimeout(toastTimer);
          toastTimer = null;
          bar.className = "statusbar";
          bar.replaceChildren();
        },
      }));
      bar.replaceChildren(...nodes);
    },
    onBanner(msg, err, readonly) {
      const b = $("banner");
      b.replaceChildren();
      b.className = "banner" + (err ? " err" : "");
      if (!msg) { b.hidden = true; return; }
      b.hidden = false;
      b.append(
        el("span", { text: msg }),
        readonly
          ? el("button", { type: "button", text: "Thoát chỉ xem", onclick: () => ctrl.exitReadonly() })
          : el("button", { type: "button", text: "Đóng", onclick: () => { b.hidden = true; } })
      );
    },
    onOpenImport(info) {
      $("importStats").textContent =
        "File có " + info.total + " mục: " + info.added + " mới · " + info.updated + " cập nhật · " + info.same + " trùng/cũ hơn" +
        (info.removed ? " · " + info.removed + " sẽ bị xóa (đã xóa ở máy kia)" : "") + "." +
        (info.tagCount ? " Kèm " + info.tagCount + " nhãn." : "");
      $("importWarn").textContent = "Thay thế sẽ xóa " + info.currentCount + " deadline hiện có trên máy này.";
      $("importReplace").textContent = info.currentCount
        ? "Thay thế (xóa " + info.currentCount + " mục hiện có)"
        : "Thay thế toàn bộ";
      const skip = $("importSkip");
      skip.hidden = !info.skipped && !info.invalid;
      skip.textContent = [
        info.skipped ? "Bỏ qua " + info.skipped + " mục vượt giới hạn " + DL.MAX_ITEMS + "." : "",
        info.invalid ? "Bỏ qua " + info.invalid + " mục lỗi." : "",
      ].filter(Boolean).join(" ");
      const dlg = $("importDialog");
      dlg.returnValue = "";
      dlg.showModal();
      $("importMerge").focus();
    },
    onOpenConfirm(title) {
      captureFocus();
      $("confirmTitle").textContent = title;
      const dlg = $("confirmDialog");
      dlg.returnValue = "";
      dlg.showModal();
      $("confirmOk").focus();
    },
    onRangePreview(r) {
      const s = ctrl.getState();
      for (const containerId of ["grid", "yearGrid"]) {
        const box = $(containerId);
        if (!box) continue;
        for (const cell of box.querySelectorAll("[data-k]")) {
          const k = cell.dataset.k;
          cell.classList.toggle("sel", k === s.sel || k === s.end);
          cell.classList.toggle("rng", !!(r && k >= r[0] && k <= r[1]));
          cell.classList.toggle("rng-start", !!(r && k === r[0]));
          cell.classList.toggle("rng-end", !!(r && k === r[1]));
        }
      }
      $("appRoot").dataset.range = r || s.rangeMode ? "1" : "0";
      renderRangeModule();
    },
    onTagRenamed(oldKey, newName) {
      if (DL.tagKey(addDraft.tag) === oldKey) {
        addDraft.tag = newName;
        if (qaTag) qaTag.value = newName;
      }
      if (editDraft && DL.tagKey(editDraft.tag) === oldKey) {
        editDraft.tag = newName;
      }
    },
    onTagDeleted(key) {
      if (DL.tagKey(addDraft.tag) === key) {
        addDraft.tag = "";
        if (qaTag) qaTag.value = "";
      }
      if (editDraft && DL.tagKey(editDraft.tag) === key) {
        editDraft.tag = "";
      }
    },
    onUndo() {
      renderQaChips();
      if (tagMgrDlg && tagMgrDlg.open) renderTagManager();
    },
    onTagsExternalChange() {
      renderQaChips();
      if (tagMgrDlg && tagMgrDlg.open) renderTagManager();
    },
    onBackupInfo() {
      renderBackupInfo();
    },
  });
  getCatalogTags = () => ctrl.getTags();

  function dedupeTagsByKey(rawList) {
    const byKey = new Map();
    const cat = new Map(ctrl.getTags().map(t => [DL.tagKey(t.name), t.name]));
    for (const raw of rawList) {
      const k = DL.tagKey(raw);
      if (!k || byKey.has(k)) continue;
      byKey.set(k, cat.get(k) || DL.normalizeTagName(raw));
    }
    return [...byKey.values()].sort((a, b) => a.localeCompare(b, "vi"));
  }

  function renderCmdBar() {
    const s = ctrl.getState();
    const sm = DL.summary(s.data, s.T, s.NOW);
    const doneCnt = s.data.filter(it => it.done).length;
    const goAgenda = filter => {
      if (isMobile()) mobTab = "agenda";
      ctrl.setAgendaFilter(filter);
    };
    // Việc quá hạn chỉ có một nơi: mục Quá hạn. Pill đưa tới đó thay vì lọc Agenda.
    const goOverdue = () => {
      if (isMobile()) mobTab = "agenda";
      ctrl.renderAll();
      const mod = $("overdueModule");
      if (mod.hidden) return;
      requestAnimationFrame(() => {
        mod.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        const target = mod.querySelector(".rescue-btn") || mod.querySelector("h2");
        if (target) {
          if (!target.matches("button")) target.tabIndex = -1;
          target.focus({ preventScroll: true });
        }
      });
    };
    $("telemetry").replaceChildren(
      el("button", {
        type: "button",
        id: "pillOverdue",
        class: "t-pill" + (sm.overdue ? " ov" : ""),
        "aria-label": "Quá hạn: " + sm.overdue + " việc, tới mục Quá hạn",
        onclick: () => goOverdue(),
      }, sm.overdue ? warnIcon(12) : null, "Quá hạn ", el("b", { text: String(sm.overdue) })),
      el("button", {
        type: "button",
        class: "t-pill",
        "aria-pressed": s.agendaFilter === "soon" ? "true" : "false",
        onclick: () => goAgenda("soon"),
      }, "7 ngày tới ", el("b", { text: String(sm.soon) })),
      el("button", {
        type: "button",
        class: "t-pill ok",
        "aria-pressed": s.agendaFilter === "done" ? "true" : "false",
        onclick: () => goAgenda("done"),
      }, "Đã xong ", el("b", { text: String(doneCnt) }))
    );
    $("gotoDate").value = s.sel;
    $("btnNew").hidden = s.readonly;
    $("btnImport").hidden = s.readonly;
    $("btnTags").hidden = s.readonly;
    $("readonlyLbl").textContent = s.readonly ? "Thoát xem trước" : "Xem trước bản chia sẻ";
    $("btnReadonly").setAttribute("aria-pressed", s.readonly ? "true" : "false");
    $("clearSearch").hidden = !s.searchQuery;
    const datalistTags = dedupeTagsByKey(ctrl.getTags().map(t => t.name).concat(DL.allTags(s.data)));
    $("tagList").replaceChildren(...datalistTags.map(t => el("option", { value: t })));

    const root = $("appRoot");
    root.dataset.mob = mobTab;
    root.dataset.range = ctrl.range() || s.rangeMode ? "1" : "0";
    root.dataset.calView = s.calView;
    $("btnViewMonth").setAttribute("aria-pressed", s.calView === "month" ? "true" : "false");
    $("btnViewYear").setAttribute("aria-pressed", s.calView === "year" ? "true" : "false");
    $("skipToCal").setAttribute("href", s.calView === "year" ? "#yearGrid" : "#grid");
    const searchShown = !!(isSearchOpen || s.searchQuery);
    root.dataset.search = searchShown ? "1" : "0";
    $("btnMobSearch").setAttribute("aria-expanded", searchShown ? "true" : "false");

    for (const [id, tab] of [["dockCal", "cal"], ["dockAgenda", "agenda"], ["dockTools", "tools"]]) {
      $(id).setAttribute("aria-pressed", mobTab === tab ? "true" : "false");
    }
    const badge = $("dockAgendaBadge");
    // Badge khớp đúng một con số đang hiện trên màn: số Quá hạn (đỏ) nếu có, không thì số 7 ngày tới (trung tính).
    const badgeN = sm.overdue > 0 ? sm.overdue : sm.soon;
    badge.hidden = !badgeN;
    badge.textContent = badgeN > 99 ? "99+" : String(badgeN);
    badge.classList.toggle("ov", sm.overdue > 0);
    $("dockAgenda").setAttribute("aria-label", "Danh sách việc, " + sm.todo + " việc cần làm" + (sm.overdue ? ", " + sm.overdue + " quá hạn" : ""));
    $("dockNew").hidden = s.readonly;
    $("mobDock").dataset.ro = s.readonly ? "1" : "0";

    const mobGoto = $("mobGoto");
    if (document.activeElement !== mobGoto) mobGoto.value = s.sel;
    $("mobBtnImport").hidden = s.readonly;
    $("mobBtnTags").hidden = s.readonly;
    $("mobReadonlyLbl").textContent = s.readonly ? "Thoát xem trước" : "Xem trước bản chia sẻ";
    $("mobBtnReadonly").setAttribute("aria-pressed", s.readonly ? "true" : "false");
  }

  function syncChipGroup(wrap, draft) {
    const cur = DL.tagKey(draft.tag);
    for (const b of wrap.children) {
      if (!b.dataset.k) continue;
      b.setAttribute("aria-pressed", cur && b.dataset.k === cur ? "true" : "false");
    }
  }

  function tagChips(draft, input, opts) {
    const wrap = el("div", { class: "tchips", role: "group", "aria-label": "Chọn nhanh loại" });
    const sync = () => syncChipGroup(wrap, draft);
    const catalog = ctrl.getTags();
    for (const t of catalog) {
      const k = DL.tagKey(t.name);
      wrap.append(el("button", {
        type: "button",
        class: "tchip",
        "data-k": k,
        style: typeVars(t.name),
        "aria-pressed": "false",
        onclick: () => {
          draft.tag = DL.tagKey(draft.tag) === k ? "" : t.name;
          input.value = draft.tag;
          sync();
        },
      }, el("span", { class: "lg-dot" }), t.name));
    }
    if (!ctrl.getState().readonly) {
      wrap.append(el("button", {
        type: "button",
        class: "tchip tchip-manage",
        onclick: e => openTagManager(e.currentTarget, { reopenQuickAdd: !!(opts && opts.fromQuickAdd) }),
      }, "+ Quản lý"));
    }
    input._tagChipSync = sync;
    if (!input._tagChipBound) {
      input.addEventListener("input", () => { if (input._tagChipSync) input._tagChipSync(); });
      input._tagChipBound = true;
    }
    sync();
    return wrap;
  }

  function badgeNode(b) {
    if (!b) return null;
    return el("span", { class: "dbadge " + b.kind }, b.kind === "over" ? warnIcon(11) : null, sentence(b.text));
  }

  function parseTypedTime(raw) {
    const t = String(raw || "").trim();
    if (!t) return { ok: true, value: "" };
    if (DL.TIME_RE.test(t)) return { ok: true, value: t };
    let m = t.match(/^(\d):([0-5]\d)$/);
    if (m) return { ok: true, value: "0" + m[1] + ":" + m[2] };
    m = t.match(/^([01]\d|2[0-3])([0-5]\d)$/);
    if (m) return { ok: true, value: m[1] + ":" + m[2] };
    m = t.match(/^(\d)([0-5]\d)$/);
    if (m) return { ok: true, value: "0" + m[1] + ":" + m[2] };
    return { ok: false, value: t };
  }

  function setTimeInvalid(input, invalid) {
    if (!input) return;
    const box = input.closest(".time-box");
    if (invalid) {
      input.setAttribute("aria-invalid", "true");
      if (box) box.setAttribute("data-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
      if (box) box.removeAttribute("data-invalid");
    }
  }

  function attachTimeInputBehavior(input, onValueChange, clearErr) {
    input.addEventListener("input", e => {
      const v = input.value;
      if ((!e.inputType || !e.inputType.startsWith("delete")) && /^\d{3,}$/.test(v)) {
        input.value = v.slice(0, 2) + ":" + v.slice(2, 4);
      }
      setTimeInvalid(input, false);
      if (clearErr) clearErr();
      if (onValueChange) onValueChange(input.value);
    });
    input.addEventListener("blur", () => {
      const raw = input.value.trim();
      if (!raw) {
        if (input.value !== "") {
          input.value = "";
          if (onValueChange) onValueChange("");
        }
        setTimeInvalid(input, false);
        return;
      }
      const res = parseTypedTime(raw);
      if (res.ok) {
        setTimeInvalid(input, false);
        if (res.value !== input.value) {
          input.value = res.value;
          if (onValueChange) onValueChange(res.value);
        }
      } else {
        setTimeInvalid(input, true);
      }
    });
  }

  function buildTimeBox({ id, value, ariaLabel, onChange, onClearErr }) {
    const inp = el("input", {
      type: "text",
      id: id || null,
      inputmode: "numeric",
      maxlength: "5",
      size: "5",
      placeholder: "HH:MM",
      autocomplete: "off",
      value: value || "",
      "aria-label": ariaLabel || null,
    });
    const btn = el("button", {
      type: "button",
      class: "time-pick-btn",
      "aria-label": "Chọn giờ trên đồng hồ",
      "aria-haspopup": "dialog",
    }, svgIcon("clock", 15));
    attachTimeInputBehavior(inp, onChange, onClearErr);
    btn.addEventListener("click", () => {
      openClockPicker(
        inp,
        btn,
        val => {
          inp.value = val;
          setTimeInvalid(inp, false);
          if (onChange) onChange(val);
        },
        onClearErr
      );
    });
    return { box: el("div", { class: "time-box" }, inp, btn), input: inp, button: btn };
  }

  function renderDenseRow(it, where, showDate, contextDate = null) {
    const s = ctrl.getState();
    if (!s.readonly && s.editingId === it.id && s.editingWhere === where) {
      if (!editDraft || editDraft._id !== it.id) {
        editDraft = { _id: it.id, title: it.title, startDate: it.startDate || "", date: it.date, time: it.time || "", priority: it.priority, tag: it.tag };
      }
      const editTag = el("input", { type: "text", list: "tagList", value: editDraft.tag, oninput: e => { editDraft.tag = e.target.value; } });
      const editErr = el("p", { class: "cf-err full", role: "alert", hidden: true });
      const clearEditErr = () => { editErr.hidden = true; editErr.textContent = ""; };
      const editTimeBox = buildTimeBox({
        value: editDraft.time,
        ariaLabel: "Giờ",
        onChange: v => { editDraft.time = v; },
        onClearErr: clearEditErr,
      });
      return el("li", { class: "ditem ditem-edit", "data-id": it.id },
        el("form", {
          class: "compact-form",
          style: "margin:0;",
          novalidate: true,
          onsubmit: e => {
            e.preventDefault();
            clearEditErr();
            const pt = parseTypedTime(editDraft.time);
            if (!pt.ok) {
              setTimeInvalid(editTimeBox.input, true);
              editErr.textContent = "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)";
              editErr.hidden = false;
              ctrl.say("Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)", true);
              editTimeBox.input.focus();
              return;
            }
            if (editDraft.startDate && editDraft.startDate > editDraft.date) {
              editErr.textContent = "Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.";
              editErr.hidden = false;
              ctrl.say(editErr.textContent, true);
              return;
            }
            if (ctrl.saveEdit(it.id, {
              title: editDraft.title,
              startDate: editDraft.startDate || null,
              date: editDraft.date,
              time: pt.value || null,
              priority: editDraft.priority,
              tag: editDraft.tag,
            })) editDraft = null;
          },
        },
          el("div", { class: "cf-fld full" },
            el("label", { text: "Tên việc" }),
            el("input", { type: "text", value: editDraft.title, maxlength: String(DL.TITLE_MAX), oninput: e => { editDraft.title = e.target.value; } })
          ),
          el("div", { class: "cf-fld" },
            el("label", { text: "Từ ngày (tùy chọn)" }),
            el("input", { type: "date", value: editDraft.startDate, oninput: e => { editDraft.startDate = e.target.value; clearEditErr(); } })
          ),
          el("div", { class: "cf-fld" },
            el("label", { text: "Đến ngày" }),
            el("input", { type: "date", value: editDraft.date, oninput: e => { editDraft.date = e.target.value; clearEditErr(); } })
          ),
          el("div", { class: "cf-fld" },
            el("label", { text: "Giờ" }),
            editTimeBox.box
          ),
          el("div", { class: "cf-fld" },
            el("label", { text: "Mức" }),
            el("select", { onchange: e => { editDraft.priority = e.target.value; } },
              el("option", { value: "normal", text: "Thường", selected: editDraft.priority !== "urgent" }),
              el("option", { value: "urgent", text: "Gấp", selected: editDraft.priority === "urgent" })
            )
          ),
          el("div", { class: "cf-fld" },
            el("label", { text: "Nhãn" }),
            editTag
          ),
          el("div", { class: "full" }, tagChips(editDraft, editTag)),
          editErr,
          el("div", { class: "full", style: "display:flex;gap:6px;margin-top:2px;" },
            el("button", { type: "submit", class: "cbtn cbtn-pri", text: "Lưu" }),
            el("button", { type: "button", class: "cbtn", text: "Hủy", onclick: () => { editDraft = null; ctrl.cancelEdit(); } })
          )
        )
      );
    }

    const b = DL.badge(it, s.T, s.NOW);
    const ov = !it.done && DL.isOverdue(it, s.T, s.NOW);
    const today = !it.done && !ov && it.date === s.T;
    const urg = !it.done && it.priority === "urgent";
    const cls = ["ditem"];
    if (it.done) cls.push("done");
    else {
      if (ov) cls.push("ov");
      else if (today) cls.push("today");
      if (urg) cls.push("urg");
    }
    const actsOpen = !s.readonly && openActsId === it.id;
    if (actsOpen) cls.push("acts-open");
    const rowAttrs = { class: cls.join(" "), "data-id": it.id };
    if (it.tag) rowAttrs.style = typeVars(it.tag);
    return el("li", rowAttrs,
      s.readonly
        ? el("span", { class: "chk-hit" }, it.done ? svgIcon("check", 15) : null)
        : el("label", { class: "chk-hit" },
            el("input", {
              type: "checkbox",
              class: "chk",
              checked: it.done,
              "aria-label": "Hoàn thành: " + it.title,
              onchange: e => ctrl.toggleDone(it.id, e.target.checked),
            })
          ),
      el("div", { class: "dbody" },
        el("div", { class: "dl1" },
          it.time ? el("span", { class: "dtm", text: it.time }) : null,
          it.priority === "urgent" && !it.done ? el("span", { class: "pill-urg", text: "Gấp" }) : null,
          el("span", { class: "dttl", text: it.title })
        ),
        (() => {
          const sp = it.startDate ? DL.spanInfo(it, contextDate || it.date) : null;
          const hasSpanChip = sp && sp.isSpan && sp.role !== "outside" && !!contextDate;
          const roleText = hasSpanChip ? (sp.role === "start" ? "Bắt đầu" : sp.role === "end" ? "Hạn chót" : "Ngày " + sp.dayIndex + "/" + sp.totalDays) : "";
          const dateText = it.startDate ? (DL.fmtDM(it.startDate) + " → " + DL.fmtDM(it.date)) : (DL.shortDow(it.date) + " " + DL.fmtDM(it.date));
          if (!showDate && !b && !it.tag && !it.startDate) return null;
          return el("div", { class: "dl2" },
            showDate ? el("button", {
              type: "button",
              class: "djump",
              text: dateText,
              onclick: () => {
                if (isMobile()) mobTab = "cal";
                ctrl.gotoDate(it.date);
                if (isMobile()) requestAnimationFrame(() => $("inspectorModule").scrollIntoView({ behavior: "smooth", block: "start" }));
              },
            }) : (it.startDate ? el("span", { class: "d-span-range", text: dateText }) : null),
            hasSpanChip ? el("span", { class: "d-span-chip role-" + sp.role, text: roleText }) : null,
            badgeNode(b),
            it.tag ? el("span", { class: "dtag", style: typeVars(it.tag), text: "#" + it.tag }) : null
          );
        })(),
        !s.readonly ? el("div", { class: "dacts", id: "acts-" + where + "-" + it.id },
          !it.done ? el("button", { type: "button", class: "micro", title: "Dời sang mai (M)", text: "Mai", onclick: () => ctrl.rescheduleItem(it.id, "tomorrow") }) : null,
          !it.done ? el("button", { type: "button", class: "micro", title: "+1 tuần (W)", text: "+1 tuần", onclick: () => ctrl.rescheduleItem(it.id, "plus7") }) : null,
          el("button", { type: "button", class: "micro", title: "Sửa (E)", text: "Sửa", onclick: () => { editDraft = null; ctrl.startEdit(it.id, where); } }),
          el("button", { type: "button", class: "micro del", title: "Xóa (Del)", text: "Xóa", onclick: () => ctrl.deleteItem(it.id) })
        ) : null
      ),
      // Mobile: 4 nút 44px luôn hiện làm mỗi dòng cao ~130px; gom vào một nút "⋯" mở hàng thao tác tại chỗ.
      !s.readonly ? el("button", {
        type: "button",
        class: "dmore",
        "aria-label": "Thao tác: " + it.title,
        "aria-expanded": actsOpen ? "true" : "false",
        "aria-controls": "acts-" + where + "-" + it.id,
        onclick: e => {
          const li = e.currentTarget.closest("li.ditem");
          const open = !li.classList.contains("acts-open");
          document.querySelectorAll("li.ditem.acts-open").forEach(n => {
            n.classList.remove("acts-open");
            n.querySelector(".dmore")?.setAttribute("aria-expanded", "false");
          });
          openActsId = open ? it.id : null;
          li.classList.toggle("acts-open", open);
          e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
          if (open) {
            // Chặn chạm vào hàng nút trong 350ms đầu: chạm đúp vào "⋯" không thể rơi trúng nút nào
            const acts = li.querySelector(".dacts");
            if (acts) {
              acts.classList.add("arming");
              setTimeout(() => acts.classList.remove("arming"), 350);
            }
            // Chỉ cuộn khi hàng nút thực sự bị dock che; cuộn đúng phần bị che, không cuộn khi đã thấy
            const dock = $("mobDock");
            const dockTop = dock && dock.getClientRects().length ? dock.getBoundingClientRect().top : window.innerHeight;
            const overlap = li.getBoundingClientRect().bottom + 8 - dockTop;
            if (overlap > 0) window.scrollBy({ top: overlap, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }
        },
      }, svgIcon("more", 18)) : null
    );
  }

  function renderLeftRail() {
    const s = ctrl.getState();
    const ovMod = $("overdueModule");
    const ovList = ctrl.filteredAgenda("overdue");
    const rawOvCount = DL.agendaList(s.data, "overdue", s.T, s.NOW, "").length;
    const hasSearch = !!s.searchQuery.trim();
    if (rawOvCount > 0) {
      ovMod.hidden = false;
      ovMod.replaceChildren(
        el("div", { class: "mod-head" },
          el("h2", {}, warnIcon(14), hasSearch ? "Quá hạn (" + ovList.length + "/" + rawOvCount + ")" : "Quá hạn (" + rawOvCount + ")"),
          !s.readonly ? el("button", {
            type: "button",
            class: "rescue-btn",
            text: "Lên lại kế hoạch",
            onclick: e => openReplan(e.currentTarget),
          }) : null
        ),
        el("div", { class: "mod-body" },
          ovList.length
            ? el("ul", { class: "dlist", "data-where": "overdue" }, ovList.map(it => renderDenseRow(it, "overdue", true)))
            : el("div", { class: "empty-box", text: "Không có việc quá hạn khớp bộ lọc." })
        )
      );
    } else {
      ovMod.hidden = true;
      ovMod.replaceChildren();
    }

    const agMod = $("agendaModule");
    const tags = dedupeTagsByKey(DL.allTags(s.data));
    // Không có tab Quá hạn: việc quá hạn đã nằm ở mục Quá hạn phía trên, Agenda không lặp lại.
    const FILTERS = [
      ["soon", "7 ngày tới"],
      ["upcoming", "Chưa xong"],
      ["done", "Đã xong"],
    ];
    const agList = ctrl.filteredAgenda();
    const EMPTY_AGENDA = {
      soon: "Không có việc nào trong 7 ngày tới.",
      upcoming: "Không còn việc nào chưa xong.",
      done: "Chưa có việc nào xong.",
    };

    agMod.replaceChildren(
      el("div", { class: "mod-head" },
        el("h2", { id: "agendaHeading", tabindex: "-1", text: "Danh sách việc" }),
        el("span", { class: "ag-count", text: agList.length + " mục" })
      ),
      el("div", { class: "mod-body" },
        el("div", { class: "ag-filters", role: "group", "aria-label": "Bộ lọc danh sách việc" },
          FILTERS.map(([k, lbl]) => {
            const cnt = ctrl.filteredAgenda(k).length;
            return el("button", {
              type: "button",
              class: "ag-tab",
              "aria-pressed": s.agendaFilter === k ? "true" : "false",
              onclick: () => ctrl.setAgendaFilter(k),
            }, el("span", { text: lbl }), el("span", { class: "ag-cnt", text: String(cnt) }));
          })
        ),
        (tags.length || (s.agendaFilter === "done" && !s.readonly && agList.length))
          ? el("div", { class: "ag-subbar" },
              tags.length ? el("select", {
                "aria-label": "Lọc theo nhãn",
                onchange: e => ctrl.setAgendaTag(e.target.value),
              },
                el("option", { value: "", text: "Tất cả nhãn", selected: !s.agendaTag }),
                tags.map(t => el("option", { value: t, text: "#" + t, selected: DL.tagKey(t) === DL.tagKey(s.agendaTag) }))
              ) : el("span"),
              s.agendaFilter === "done" && !s.readonly && agList.length
                ? el("button", { type: "button", class: "micro del", text: "Dọn đã xong", onclick: () => ctrl.requestPurgeDone() })
                : null
            )
          : null,
        agList.length
          ? el("ul", { class: "dlist", "data-where": "agenda" }, agList.map(it => renderDenseRow(it, "agenda", true)))
          : el("div", { class: "empty-box", "data-where": "agenda", tabindex: "-1", text: s.searchQuery ? "Không khớp \"" + s.searchQuery + "\"." : (EMPTY_AGENDA[s.agendaFilter] || EMPTY_AGENDA.soon) })
      )
    );
  }

  function renderYearGrid(s, r) {
    const yg = $("yearGrid");
    yg.classList.toggle("is-range-mode", s.rangeMode);
    const stats = ctrl.monthStats(s.view.y);
    const yearPrefix = s.view.y + "-";
    const focusKey = s.sel.startsWith(yearPrefix) ? s.sel : (s.T.startsWith(yearPrefix) ? s.T : yearPrefix + "01-01");
    const cards = [];

    for (let m = 0; m < 12; m++) {
      const st = stats[m];
      const first = new Date(s.view.y, m, 1);
      const firstDow = first.getDay();
      const totalDays = new Date(s.view.y, m + 1, 0).getDate();
      const cells = [];
      for (let p = 0; p < firstDow; p++) {
        cells.push(el("span", { class: "ycell-pad", "aria-hidden": "true" }));
      }
      for (let day = 1; day <= totalDays; day++) {
        const k = s.view.y + "-" + DL.pad(m + 1) + "-" + DL.pad(day);
        const list = DL.sortDay(ctrl.listOf(k));
        const info = DL.dayInfo(list, s.T, s.NOW);
        const hasSpan = list.some(it => !!it.startDate);
        const cls = ["ycell"];
        if (k === s.T) cls.push("today");
        if (k === s.sel || k === s.end) cls.push("sel");
        if (r && k >= r[0] && k <= r[1]) cls.push("rng");
        if (r && k === r[0]) cls.push("rng-start");
        if (r && k === r[1]) cls.push("rng-end");
        if (list.length) cls.push("has-items");
        if (hasSpan) cls.push("has-span");
        if (info.overdue) cls.push("has-ov");

        cells.push(el("button", {
          type: "button",
          class: cls.join(" "),
          "data-k": k,
          tabindex: k === focusKey ? "0" : "-1",
          "aria-label": DL.longFmt(k) + (info.total ? ", " + info.total + " mục" : "") + (info.overdue ? ", " + info.overdue + " quá hạn" : ""),
          "aria-pressed": k === s.sel || k === s.end ? "true" : "false",
          "aria-current": k === s.T ? "date" : false,
          onclick: e => ctrl.select(k, e.shiftKey),
        },
          el("span", { class: "ynum", text: String(day) }),
          list.length ? el("span", { class: "ydots", "aria-hidden": "true" },
            list.slice(0, 3).map(it => el("span", {
              class: "ydot" + (it.done ? " done" : DL.isOverdue(it, s.T, s.NOW) ? " ov" : "") + (it.startDate ? " span" : ""),
              style: typeVars(it.tag),
            }))
          ) : null
        ));
      }

      cards.push(el("section", { class: "ymonth" + (st.hasToday ? " is-current" : ""), "data-m": String(m) },
        el("div", { class: "ymonth-hd" },
          el("button", {
            type: "button",
            class: "ymonth-btn",
            title: "Mở Tháng " + (m + 1) + ", " + s.view.y,
            onclick: () => ctrl.jumpMonth(s.view.y, m),
          },
            el("span", { text: "Tháng " + (m + 1) }),
            st.hasToday ? el("span", { class: "mb-now", title: "Tháng hiện tại" }) : null
          ),
          el("span", { class: "ymonth-meta" },
            st.overdue ? el("span", { class: "c-ov", text: "!" + st.overdue }) : null,
            st.total ? el("span", { text: st.total + " việc" }) : null
          )
        ),
        el("div", { class: "ydows", "aria-hidden": "true" },
          ["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map(d => el("span", { text: d }))
        ),
        el("div", { class: "ydays" }, cells)
      ));
    }
    yg.replaceChildren(...cards);
  }

  function renderGrid() {
    const s = ctrl.getState();
    const r = ctrl.range();
    const isYear = s.calView === "year";
    const dowsEl = document.querySelector(".cal-dows");
    if (dowsEl) dowsEl.hidden = isYear;
    $("grid").hidden = isYear;
    $("yearGrid").hidden = !isYear;

    const calPrevBtn = $("calPrev");
    const mpBtn = $("btnMonthPicker");
    const calNextBtn = $("calNext");

    if (isYear) {
      calPrevBtn.replaceChildren(svgIcon("prev", 14), el("span", { text: String(s.view.y - 1) }));
      calPrevBtn.setAttribute("aria-label", "Năm trước: " + (s.view.y - 1));
      mpBtn.replaceChildren(el("span", { text: "Năm " + s.view.y }), chevronIcon(14));
      mpBtn.setAttribute("aria-label", "Chọn tháng và năm, đang xem năm " + s.view.y);
      calNextBtn.replaceChildren(el("span", { text: String(s.view.y + 1) }), svgIcon("next", 14));
      calNextBtn.setAttribute("aria-label", "Năm sau: " + (s.view.y + 1));
      const yearPrefix = s.view.y + "-";
      const yearCount = s.data.filter(it => it.date.startsWith(yearPrefix)).length;
      $("calModCount").textContent = isMobile()
        ? yearCount + " việc trong năm" + (s.rangeMode ? "" : " · vuốt để đổi")
        : yearCount + " việc trong năm";
      if (!mpEl.hidden) renderMonthPicker();
      renderYearGrid(s, r);
    } else {
      const first = new Date(s.view.y, s.view.m, 1);
      const totalDays = new Date(s.view.y, s.view.m + 1, 0).getDate();
      const rows = Math.ceil((first.getDay() + totalDays) / 7);
      const cellCount = rows * 7;
      const startKey = DL.key(new Date(s.view.y, s.view.m, 1 - first.getDay()));

      const prevDate = new Date(s.view.y, s.view.m - 1, 1);
      const nextDate = new Date(s.view.y, s.view.m + 1, 1);
      calPrevBtn.replaceChildren(svgIcon("prev", 14), el("span", { text: "T" + (prevDate.getMonth() + 1) }));
      calPrevBtn.setAttribute("aria-label", "Tháng trước: Tháng " + (prevDate.getMonth() + 1) + ", " + prevDate.getFullYear());
      mpBtn.replaceChildren(el("span", { text: "Tháng " + (s.view.m + 1) + ", " + s.view.y }), chevronIcon(14));
      mpBtn.setAttribute("aria-label", "Chọn tháng và năm, đang xem Tháng " + (s.view.m + 1) + " năm " + s.view.y);
      calNextBtn.replaceChildren(el("span", { text: "T" + (nextDate.getMonth() + 1) }), svgIcon("next", 14));
      calNextBtn.setAttribute("aria-label", "Tháng sau: Tháng " + (nextDate.getMonth() + 1) + ", " + nextDate.getFullYear());
      const monthPrefix = s.view.y + "-" + DL.pad(s.view.m + 1);
      const monthCount = s.data.filter(it => it.date.startsWith(monthPrefix)).length;
      $("calModCount").textContent = isMobile()
        ? monthCount + " việc trong tháng" + (s.rangeMode ? "" : " · vuốt để đổi")
        : monthCount + " việc trong tháng";
      if (!mpEl.hidden) renderMonthPicker();

      const keys = [];
      for (let i = 0; i < cellCount; i++) keys.push(DL.addDays(startKey, i));

      let focusKey = keys[0];
      if (keys.includes(s.sel)) focusKey = s.sel;
      else if (keys.includes(s.T)) focusKey = s.T;
      else {
        const firstOfMonth = monthPrefix + "-01";
        if (keys.includes(firstOfMonth)) focusKey = firstOfMonth;
      }

      const grid = $("grid");
      grid.classList.toggle("is-range-mode", s.rangeMode);
      grid.replaceChildren();

      for (const k of keys) {
        const d = DL.parse(k);
        const list = DL.sortDay(ctrl.listOf(k));
        const info = DL.dayInfo(list, s.T, s.NOW);

        const cls = ["cell"];
        if (d.getMonth() !== s.view.m) cls.push("other");
        if (k === s.T) cls.push("today");
        if (k === s.sel || k === s.end) cls.push("sel");
        if (r && k >= r[0] && k <= r[1]) cls.push("rng");
        if (r && k === r[0]) cls.push("rng-start");
        if (r && k === r[1]) cls.push("rng-end");

        const rowEls = list.slice(0, 3).map(it => {
          const ov = !it.done && DL.isOverdue(it, s.T, s.NOW);
          const urg = it.priority === "urgent" && !it.done;
          const sp = it.startDate ? DL.spanInfo(it, k) : null;
          const rc = ["c-row"];
          if (it.done) rc.push("done");
          else if (ov) rc.push("ov");
          if (urg) rc.push("urg");
          if (sp && sp.isSpan) rc.push("is-span", "is-span-" + sp.role);
          const spanTag = sp && sp.isSpan
            ? (sp.role === "start" ? "BĐ" : sp.role === "end" ? "Hạn" : sp.dayIndex + "/" + sp.totalDays)
            : "";
          return el("span", { class: rc.join(" "), style: typeVars(it.tag) },
            ov ? warnIcon(11) : null,
            it.time ? el("span", { class: "tm", text: it.time }) : null,
            el("span", { class: "tx", text: it.title }),
            spanTag ? el("span", { class: "c-span-idx", text: spanTag }) : null,
            urg ? el("span", { class: "gp", text: "Gấp" }) : null,
            ov && it.tag ? el("span", { class: "tdot" }) : null
          );
        });

        grid.append(
          el("button", {
            type: "button",
            class: cls.join(" "),
            "data-k": k,
            tabindex: k === focusKey ? "0" : "-1",
            "aria-label": DL.longFmt(k) + (info.total ? ", " + info.total + " mục" : "") + (info.overdue ? ", " + info.overdue + " quá hạn" : "") + (!s.readonly && k === s.sel ? ", bấm N để thêm việc" : ""),
            "aria-pressed": k === s.sel || k === s.end ? "true" : "false",
            "aria-current": k === s.T ? "date" : false,
            onclick: e => ctrl.select(k, e.shiftKey),
          },
            el("span", { class: "c-head" },
              el("span", { class: "c-num", text: d.getDate() }),
              el("span", { style: "display:inline-flex;align-items:center;gap:4px;" },
                info.overdue ? el("span", { class: "c-ov", text: "!" + (info.overdue > 9 ? "9+" : info.overdue) }) : null,
                !s.readonly ? el("span", {
                  class: "c-add",
                  "aria-hidden": "true",
                  "data-no-drag": "true",
                  title: "Thêm vào " + DL.fmtDM(k),
                  onclick: e => {
                    e.stopPropagation();
                    ctrl.select(k, false);
                    focusAdd();
                  },
                }, svgIcon("plus", 12)) : null
              )
            ),
            list.length ? el("span", { class: "c-rows", "aria-hidden": "true" },
              rowEls,
              list.length > 3 ? el("span", { class: "c-more", text: "+" + (list.length - 3) + " mục khác" }) : null
            ) : null,
            list.length ? el("span", { class: "c-dots", "aria-hidden": "true" },
              list.slice(0, 3).map(it => el("span", {
                class: "cd" + (it.done ? " done" : DL.isOverdue(it, s.T, s.NOW) ? " ov" : ""),
                style: typeVars(it.tag),
              })),
              list.length > 3 ? el("span", { class: "cd-more", text: "+" + (list.length - 3) }) : null
            ) : null
          )
        );
      }
    }

    const tags = dedupeTagsByKey(DL.allTags(s.data));
    const legendBtns = tags.map(t => el("button", {
      type: "button",
      class: "lg-btn",
      style: typeVars(t),
      "aria-pressed": DL.tagKey(s.agendaTag) === DL.tagKey(t) ? "true" : "false",
      title: "Lọc danh sách việc theo #" + t,
      onclick: () => {
        const next = DL.tagKey(s.agendaTag) === DL.tagKey(t) ? "" : t;
        if (next && isMobile()) mobTab = "agenda";
        ctrl.setAgendaTag(next);
      },
    }, el("span", { class: "lg-dot" }), t));
    const legendEl = el("div", { class: "legend", role: "group", "aria-label": "Chú giải loại deadline" }, legendBtns);

    const actions = el("div", { class: "foot-actions" },
      el("button", {
        type: "button",
        class: "cbtn sm",
        "aria-pressed": s.rangeMode ? "true" : "false",
        text: "Đếm khoảng",
        onclick: () => ctrl.toggleRangeMode(),
      }),
      r ? el("button", { type: "button", class: "cbtn sm", text: "Bỏ khoảng", onclick: () => ctrl.clearRange() }) : null,
      !s.readonly ? el("button", {
        type: "button",
        class: "cbtn sm",
        id: "btnManageTags",
        text: "Quản lý nhãn",
        onclick: e => openTagManager(e.currentTarget),
      }) : null
    );

    let mobHint;
    if (r) mobHint = DL.fmtDM(r[0]) + " – " + DL.fmtDM(r[1]) + " · " + DL.diff(r[0], r[1]) + " ngày";
    else if (s.rangeMode) mobHint = s.awaitEnd ? "Chạm ngày cuối của khoảng." : "Chạm ngày đầu, rồi ngày cuối.";
    else mobHint = "";
    const footMob = el("div", { class: "foot-mob" },
      el("span", { text: mobHint }),
      r && !s.readonly ? el("button", { type: "button", class: "cbtn sm cbtn-pri", text: "Đặt deadline", onclick: () => openQuickAdd(false, r) }) : null,
      r ? el("button", { type: "button", class: "cbtn sm", text: "Bỏ khoảng", onclick: () => ctrl.clearRange() }) : null,
      s.rangeMode ? el("button", { type: "button", class: "cbtn sm", text: "Tắt đếm", onclick: () => ctrl.toggleRangeMode() }) : null
    );

    $("calFoot").replaceChildren(
      legendEl,
      actions,
      el("span", { class: "foot-hint", text: s.rangeMode ? "Đếm khoảng đang bật: chạm hoặc kéo để chọn ngày đầu và cuối." : "Kéo chuột qua các ô để đếm khoảng, hoặc Shift + bấm. Bấm một loại để lọc danh sách việc." }),
      footMob
    );
  }

  function renderInspector() {
    const s = ctrl.getState();
    const mod = $("inspectorModule");
    const off = DL.diff(s.T, s.sel);
    const rel = off === 0 ? "Hôm nay" : off > 0 ? "Còn " + off + " ngày" : "Qua " + (-off) + " ngày";
    const fullDayList = DL.sortDay(ctrl.listOf(s.sel));
    // Hôm nay: việc đã quá giờ đã có ở mục Quá hạn, ở đây chỉ còn một dòng tóm tắt dẫn tới đó (không liệt kê hai lần).
    const ovToday = s.sel === s.T && !s.readonly ? fullDayList.filter(it => DL.isOverdue(it, s.T, s.NOW)) : [];
    const dayList = ovToday.length ? fullDayList.filter(it => !ovToday.includes(it)) : fullDayList;

    let form = null;
    if (!s.readonly) {
      const tagInp = el("input", { type: "text", id: "inspAddTag", list: "tagList", placeholder: "vd: công-việc", value: addDraft.tag, oninput: e => { addDraft.tag = e.target.value; } });
      const inspErr = el("p", { class: "cf-err full", role: "alert", hidden: true });
      const clearInspErr = () => { inspErr.hidden = true; inspErr.textContent = ""; };
      const inspTimeBox = buildTimeBox({
        id: "inspAddTime",
        value: addDraft.time,
        onChange: v => { addDraft.time = v; },
        onClearErr: clearInspErr,
      });
      const draftEmpty = () => !addDraft.title.trim() && !addDraft.startDate && !addDraft.time && !addDraft.tag.trim() && addDraft.priority !== "urgent";
      form = el("form", {
        class: "insp-add-form" + (inspAddOpen || !draftEmpty() ? " open" : ""),
        novalidate: true,
        // Mở rộng khi focus vào form; thu lại khi focus rời đi mà chưa nhập gì (không đụng tới khi đang mở đồng hồ chọn giờ).
        onfocusin: e => {
          const f = e.currentTarget;
          // Focus vào ô tên trống chưa mở rộng (giữ danh sách của ngày trong tầm nhìn); gõ chữ hoặc focus ô khác mới mở.
          if (e.target.id === "inspAddTitle" && draftEmpty()) return;
          if (!f.classList.contains("open")) {
            inspAddOpen = true;
            f.classList.add("open");
            // Ở 960–1599px Chi tiết ngày tự cuộn: kéo cả nút Thêm vào tầm nhìn khi form vừa mở ra
            requestAnimationFrame(() => f.scrollIntoView({ block: "nearest" }));
          }
        },
        onfocusout: e => {
          const f = e.currentTarget;
          setTimeout(() => {
            if (!f.isConnected || f.contains(document.activeElement) || document.querySelector("dialog[open]") || !draftEmpty()) return;
            inspAddOpen = false;
            f.classList.remove("open");
          }, 0);
        },
        // Bấm nút trong form (chip nhãn, nút giờ) không lấy focus khỏi ô nhập, tránh form thu lại giữa cú bấm trên Safari.
        onmousedown: e => {
          if (e.target.closest && e.target.closest("button") && !e.target.closest(".time-pick-btn")) e.preventDefault();
        },
        onsubmit: e => {
          e.preventDefault();
          const pt = parseTypedTime(addDraft.time);
          if (!pt.ok) {
            setTimeInvalid(inspTimeBox.input, true);
            inspErr.textContent = "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)";
            inspErr.hidden = false;
            ctrl.say("Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)", true);
            inspTimeBox.input.focus();
            return;
          }
          if (addDraft.startDate && addDraft.startDate > s.sel) {
            inspErr.textContent = "Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.";
            inspErr.hidden = false;
            ctrl.say(inspErr.textContent, true);
            return;
          }
          const ok = ctrl.addItem({
            title: addDraft.title,
            startDate: addDraft.startDate || null,
            time: pt.value || null,
            priority: addDraft.priority,
            tag: addDraft.tag,
          }, s.sel, "day");
          if (ok) {
            resetAddDraft();
            // Thêm xong: thu form lại để thấy ngay việc vừa thêm, làm nổi dòng mới trong giây lát
            inspAddOpen = false;
            const st = ctrl.getState();
            const newest = st.data.reduce((a, b) => (b.updatedAt >= (a ? a.updatedAt : -1) ? b : a), null);
            render();
            focusAdd();
            if (newest) {
              const row = document.querySelector('#inspectorModule li.ditem[data-id="' + (window.CSS && CSS.escape ? CSS.escape(newest.id) : newest.id) + '"]');
              if (row) {
                row.classList.add("just-added");
                row.scrollIntoView({ block: "nearest" });
                setTimeout(() => row.classList.remove("just-added"), 1600);
              }
            }
          }
        },
      },
        el("div", { class: "cf-fld full cf-title" },
          el("label", { for: "inspAddTitle", text: "Thêm vào " + DL.fmtDM(s.sel) }),
          el("input", {
            type: "text",
            id: "inspAddTitle",
            placeholder: "Tên việc, Enter để thêm",
            value: addDraft.title,
            maxlength: String(DL.TITLE_MAX),
            oninput: e => {
              addDraft.title = e.target.value;
              const f = e.target.form;
              if (f && !f.classList.contains("open") && e.target.value.trim()) {
                inspAddOpen = true;
                f.classList.add("open");
                f.scrollIntoView({ block: "nearest" });
              }
            },
            // Enter gửi form kể cả khi nút Thêm đang ẩn (form thu gọn)
            onkeydown: e => {
              if (e.key === "Enter" && !e.isComposing) {
                e.preventDefault();
                e.currentTarget.form.requestSubmit();
              }
            },
          })
        ),
        el("div", { class: "cf-fld" },
          el("label", { for: "inspAddTime", text: "Giờ" }),
          inspTimeBox.box
        ),
        el("div", { class: "cf-fld" },
          el("label", { for: "inspAddPri", text: "Mức" }),
          el("select", { id: "inspAddPri", onchange: e => { addDraft.priority = e.target.value; } },
            el("option", { value: "normal", text: "Thường", selected: addDraft.priority !== "urgent" }),
            el("option", { value: "urgent", text: "Gấp", selected: addDraft.priority === "urgent" })
          )
        ),
        el("div", { class: "cf-fld" },
          el("label", { for: "inspAddStart", text: "Từ ngày (tùy chọn)" }),
          el("input", {
            type: "date",
            id: "inspAddStart",
            max: s.sel,
            value: addDraft.startDate,
            oninput: e => { addDraft.startDate = e.target.value; clearInspErr(); },
          })
        ),
        el("div", { class: "cf-fld" },
          el("label", { for: "inspAddTag", text: "Nhãn" }),
          tagInp
        ),
        el("div", { class: "full" }, tagChips(addDraft, tagInp)),
        inspErr,
        el("div", { class: "full" },
          el("button", { type: "submit", class: "cbtn cbtn-pri", style: "width:100%;" }, svgIcon("plus", 14), "Thêm deadline")
        )
      );
    }

    mod.replaceChildren(
      el("div", { class: "mod-head" },
        el("h2", { text: "Chi tiết ngày" }),
        el("span", { class: "c-more", text: fullDayList.length + " việc" }),
        !s.readonly ? el("button", {
          type: "button",
          class: "cbtn cbtn-pri insp-qa",
          onclick: () => openQuickAdd(),
        }, svgIcon("plus", 14), "Thêm vào " + DL.fmtDM(s.sel)) : null
      ),
      el("div", { class: "mod-body" },
        el("p", { class: "insp-date", text: DL.longFmt(s.sel) }),
        // Đỏ chỉ khi ngày đã qua còn việc chưa xong (quá hạn thật); ngày đã qua trống chỉ nhạt đi.
        el("div", { class: "insp-rel" + (off < 0 ? (fullDayList.some(it => !it.done) ? " past ov" : " past") : ""), text: rel }),
        el("p", { class: "insp-meta", text: "Ngày thứ " + DL.dayOfYear(s.sel) + " · Tuần ISO " + DL.isoWeek(s.sel) }),
        form,
        ovToday.length ? el("button", {
          type: "button",
          class: "ov-summary",
          onclick: () => { const p = $("pillOverdue"); if (p) p.click(); },
        }, warnIcon(14), el("span", { text: ovToday.length + " việc đã quá giờ" }), el("span", { class: "ov-summary-go", text: "Xem ở Quá hạn" })) : null,
        dayList.length
          ? el("ul", { class: "dlist", "data-where": "day" }, dayList.map(it => renderDenseRow(it, "day", false, s.sel)))
          : (ovToday.length ? null : el("div", { class: "empty-box", "data-where": "day", tabindex: "-1", text: "Chưa có deadline trong ngày này." }))
      )
    );
    const body = mod.querySelector(".mod-body");
    const syncMore = () => body.classList.toggle("more-below", body.scrollHeight - body.scrollTop - body.clientHeight > 4);
    body.addEventListener("scroll", syncMore, { passive: true });
    syncMore();
  }

  function renderRangeModule() {
    const s = ctrl.getState();
    const r = ctrl.range();
    const mod = $("rangeModule");

    let rangeContent;
    if (r) {
      const n = DL.diff(r[0], r[1]);
      const spanDays = n + 1;
      const w = Math.floor(n / 7);
      const d = n % 7;
      const sorted = DL.sortAgenda(s.data.filter(it => DL.overlapsRange(it, r[0], r[1])));

      let rangeForm = null;
      if (!s.readonly) {
        const rcErr = el("p", { class: "cf-err full", role: "alert", hidden: true });
        const clearRcErr = () => { rcErr.hidden = true; rcErr.textContent = ""; };
        const rcTag = el("input", { type: "text", id: "rcTag", list: "tagList", placeholder: "vd: công-việc", value: rangeDraft.tag, oninput: e => { rangeDraft.tag = e.target.value; } });
        const rcTimeBox = buildTimeBox({
          id: "rcTime",
          value: rangeDraft.time,
          onChange: v => { rangeDraft.time = v; },
          onClearErr: clearRcErr,
        });
        const overBatch = spanDays > DL.MAX_BATCH_DAYS;
        if (overBatch && rangeDraft.mode === "daily") rangeDraft.mode = "span";
        rangeForm = el("form", {
          id: "rangeCreateForm",
          class: "compact-form range-add-box",
          novalidate: true,
          onsubmit: e => {
            e.preventDefault();
            clearRcErr();
            const pt = parseTypedTime(rangeDraft.time);
            if (!pt.ok) {
              setTimeInvalid(rcTimeBox.input, true);
              rcErr.textContent = "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)";
              rcErr.hidden = false;
              ctrl.say(rcErr.textContent, true);
              rcTimeBox.input.focus();
              return;
            }
            const ok = ctrl.addRangeItems({
              title: rangeDraft.title,
              time: pt.value || null,
              priority: rangeDraft.priority,
              tag: rangeDraft.tag,
            }, r[0], r[1], rangeDraft.mode);
            if (ok) {
              resetRangeDraft();
              render();
            } else if (lastStatusMsg) {
              rcErr.textContent = lastStatusMsg;
              rcErr.hidden = false;
            }
          },
        },
          el("div", { class: "cf-fld full" },
            el("label", { for: "rcTitle", text: "Đặt deadline cho khoảng " + DL.fmtDM(r[0]) + " → " + DL.fmtDM(r[1]) }),
            el("input", {
              type: "text",
              id: "rcTitle",
              placeholder: "Tên việc cho khoảng này...",
              value: rangeDraft.title,
              maxlength: String(DL.TITLE_MAX),
              oninput: e => { rangeDraft.title = e.target.value; clearRcErr(); },
            })
          ),
          el("div", { class: "cf-fld full" },
            el("label", { for: "rcMode", text: "Kiểu tạo" }),
            el("select", { id: "rcMode", onchange: e => { rangeDraft.mode = e.target.value; clearRcErr(); } },
              el("option", { value: "span", text: "1 việc kéo dài (" + DL.fmtDM(r[0]) + " → " + DL.fmtDM(r[1]) + ")", selected: rangeDraft.mode !== "daily" }),
              el("option", {
                value: "daily",
                text: overBatch
                  ? "Mỗi ngày 1 việc (tối đa " + DL.MAX_BATCH_DAYS + " ngày)"
                  : "Mỗi ngày 1 việc (" + spanDays + " mục)",
                disabled: overBatch,
                selected: rangeDraft.mode === "daily",
              })
            )
          ),
          el("div", { class: "cf-fld" },
            el("label", { for: "rcTime", text: "Giờ" }),
            rcTimeBox.box
          ),
          el("div", { class: "cf-fld" },
            el("label", { for: "rcPri", text: "Mức" }),
            el("select", { id: "rcPri", onchange: e => { rangeDraft.priority = e.target.value; } },
              el("option", { value: "normal", text: "Thường", selected: rangeDraft.priority !== "urgent" }),
              el("option", { value: "urgent", text: "Gấp", selected: rangeDraft.priority === "urgent" })
            )
          ),
          el("div", { class: "cf-fld full" },
            el("label", { for: "rcTag", text: "Nhãn" }),
            rcTag
          ),
          el("div", { class: "full" }, tagChips(rangeDraft, rcTag)),
          rcErr,
          el("div", { class: "full" },
            el("button", { type: "submit", class: "cbtn cbtn-pri", style: "width:100%;" }, svgIcon("plus", 14), "Thêm vào khoảng")
          )
        );
      }

      rangeContent = el("div", {},
        el("div", { class: "range-readout" },
          el("strong", { text: n + " ngày · " + [w ? w + " tuần" : "", d || !w ? d + " ngày" : ""].filter(Boolean).join(" ") }),
          el("span", { text: spanDays + " ngày tính cả hai đầu · " + DL.fmt(r[0]) + " đến " + DL.fmt(r[1]) })
        ),
        rangeForm,
        sorted.length
          ? el("ul", { class: "dlist", "data-where": "range", style: "max-height:240px;" }, sorted.map(it => renderDenseRow(it, "range", true)))
          : el("div", { class: "empty-box", "data-where": "range", tabindex: "-1", text: "Không có deadline trong khoảng này." })
      );
    } else {
      rangeContent = el("div", { class: "empty-box", text: "Kéo chuột qua các ô lịch để đếm nhanh số ngày, số tuần và đặt deadline theo khoảng." });
    }

    let shareEl = null;
    let shareNoteEl = null;
    if (s.shareLink) {
      const inp = el("input", { type: "text", readonly: true, value: s.shareLink, "aria-label": "Link chia sẻ chỉ xem" });
      shareEl = el("div", { class: "share-row" },
        inp,
        el("button", { type: "button", class: "cbtn", text: "Chép", onclick: () => { inp.select(); ctrl.copyText(inp.value); } }),
        typeof navigator.share === "function"
          ? el("button", {
              type: "button",
              class: "cbtn",
              text: "Gửi qua app",
              onclick: () => navigator.share({ title: "Lịch Deadline", url: inp.value }).catch(() => {}),
            })
          : null
      );
      if (location.protocol === "file:") {
        shareNoteEl = el("p", {
          class: "share-note warn",
          text: "Đang mở file cục bộ: link tạo ra chỉ dùng trên máy này. Hãy host hoặc dùng Xuất JSON để gửi máy khác.",
        });
      } else if (s.shareLink.length > 8000) {
        shareNoteEl = el("p", {
          class: "share-note warn",
          text: "Link khá dài (" + s.shareLink.length + " ký tự), một số trình duyệt có thể cắt.",
        });
      }
    }

    mod.replaceChildren(
      el("div", { class: "mod-head" },
        el("h2", { text: "Đếm khoảng & chia sẻ" }),
        el("div", { style: "display:flex;gap:4px;" },
          el("button", {
            type: "button",
            class: "micro",
            "aria-pressed": s.rangeMode ? "true" : "false",
            text: s.rangeMode ? "Đang đếm" : "Đếm khoảng",
            onclick: () => {
              if (isMobile() && !s.rangeMode) mobTab = "cal";
              ctrl.toggleRangeMode();
            },
          }),
          r ? el("button", { type: "button", class: "micro", text: "Bỏ", onclick: () => ctrl.clearRange() }) : null
        )
      ),
      el("div", { class: "mod-body" }, rangeContent, shareEl, shareNoteEl)
    );
  }

  function renderMonthsStrip() {
    const s = ctrl.getState();
    if (s.calView === "year") return;
    const stats = ctrl.monthStats(s.view.y);
    $("yearHeading").textContent = "Mật độ năm " + s.view.y;
    const maxTotal = Math.max(1, ...stats.map(x => x.total));
    $("mstripGrid").replaceChildren(...stats.map(st => {
      const pct = Math.round((st.total / maxTotal) * 100);
      return el("button", {
        type: "button",
        class: "mblock",
        "aria-current": st.m === s.view.m ? "true" : "false",
        onclick: () => {
          const mob = isMobile();
          if (mob) mobTab = "cal";
          ctrl.jumpMonth(s.view.y, st.m);
          if (mob) window.scrollTo(0, 0);
        },
      },
        el("div", { class: "mb-top" },
          el("span", {}, st.label, st.hasToday ? el("span", { class: "mb-now", title: "Có hôm nay" }) : null),
          st.overdue ? el("span", { class: "mb-ov", text: "!" + st.overdue }) : null
        ),
        el("div", { class: "mb-bar" },
          el("div", { class: "mb-fill", style: "width:" + pct + "%" })
        ),
        el("span", { class: "mb-cnt", text: st.total + " việc" })
      );
    }));
  }

  function focusAdd() {
    if (isMobile()) {
      if (!ctrl.getState().readonly) openQuickAdd();
      return;
    }
    const inp = $("inspAddTitle");
    if (inp) { inp.focus(); inp.scrollIntoView({ block: "nearest" }); }
  }

  function focusSearch() {
    if (isMobile() && !isSearchOpen) {
      isSearchOpen = true;
      renderCmdBar();
    }
    const inp = $("globalSearch");
    if (inp) { inp.focus(); inp.select(); }
  }

  function stepMonth(delta) {
    const s = ctrl.getState();
    if (s.calView === "year") {
      ctrl.stepView(delta);
      return;
    }
    if (!isMobile() || s.rangeMode) {
      ctrl.moveView(delta);
      return;
    }
    const d = new Date(s.view.y, s.view.m + delta, 1);
    const p = d.getFullYear() + "-" + DL.pad(d.getMonth() + 1);
    ctrl.gotoDate(s.T.startsWith(p + "-") ? s.T : p + "-01");
  }

  // ---- Quick-Add bottom sheet ----
  const qaDlg = $("quickAddDialog");
  const qaErr = $("qaErr");
  const qaTag = $("qaTag");
  $("qaTitle").maxLength = DL.TITLE_MAX;
  $("qaTitle").addEventListener("input", e => { addDraft.title = e.target.value; qaErr.hidden = true; });
  attachTimeInputBehavior($("qaTime"), val => { addDraft.time = val; }, () => { qaErr.hidden = true; });
  $("qaTimeBtn").addEventListener("click", () => {
    openClockPicker(
      $("qaTime"),
      $("qaTimeBtn"),
      val => {
        $("qaTime").value = val;
        addDraft.time = val;
        setTimeInvalid($("qaTime"), false);
        qaErr.hidden = true;
      },
      () => { qaErr.hidden = true; }
    );
  });
  function syncQaRangeUI() {
    const sd = $("qaStartDate").value;
    const ed = $("qaDate").value;
    $("qaDateLbl").textContent = sd ? "Đến ngày" : "Ngày";
    const isRange = !!(sd && ed && sd < ed);
    $("qaRangeModeWrap").hidden = !isRange;
  }
  $("qaStartDate").addEventListener("change", e => { addDraft.startDate = e.target.value; qaErr.hidden = true; syncQaRangeUI(); });
  $("qaDate").addEventListener("change", e => { addDraft.date = e.target.value; qaErr.hidden = true; syncQaRangeUI(); });
  $("qaPriority").addEventListener("change", e => { addDraft.priority = e.target.value; });
  qaTag.addEventListener("input", e => { addDraft.tag = e.target.value; });

  function renderQaChips() {
    $("qaChips").replaceChildren(tagChips(addDraft, qaTag, { fromQuickAdd: true }));
  }
  renderQaChips();

  let suppressQaRestoreFocus = false;
  function syncQaViewport() {
    if (!window.visualViewport) return;
    const kb = Math.max(0, Math.round(window.innerHeight - window.visualViewport.height));
    qaDlg.style.setProperty("--kb-inset", kb + "px");
  }
  function openQuickAdd(reopening = false, rangeOverride = null) {
    const s = ctrl.getState();
    if (s.readonly || qaDlg.open) return;
    if (!reopening) captureFocus();
    if (Array.isArray(rangeOverride) && rangeOverride.length === 2) {
      addDraft.startDate = rangeOverride[0];
      addDraft.date = rangeOverride[1];
    } else if (!reopening) {
      addDraft.startDate = "";
    }
    $("qaTitle").value = addDraft.title;
    $("qaStartDate").value = addDraft.startDate || "";
    const dateVal = (Array.isArray(rangeOverride) && rangeOverride[1]) || (reopening && addDraft.date) ? addDraft.date : (s.sel || s.T);
    $("qaDate").value = dateVal;
    addDraft.date = dateVal;
    $("qaRangeMode").value = "span";
    syncQaRangeUI();
    $("qaTime").value = addDraft.time;
    setTimeInvalid($("qaTime"), false);
    $("qaPriority").value = addDraft.priority === "urgent" ? "urgent" : "normal";
    qaTag.value = addDraft.tag;
    renderQaChips();
    qaErr.hidden = true;
    qaDlg.showModal();
    syncQaViewport();
    if (window.visualViewport) window.visualViewport.addEventListener("resize", syncQaViewport);
    if (reopening) qaTag.focus();
    else $("qaTitle").focus();
  }

  $("qaForm").addEventListener("submit", e => {
    e.preventDefault();
    const startDate = $("qaStartDate").value;
    const date = $("qaDate").value;
    const pt = parseTypedTime($("qaTime").value);
    if (!pt.ok) {
      setTimeInvalid($("qaTime"), true);
      qaErr.textContent = "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)";
      qaErr.hidden = false;
      $("qaTime").focus();
      return;
    }
    if (startDate && !DL.validKey(startDate)) {
      qaErr.textContent = "Ngày bắt đầu không hợp lệ.";
      qaErr.hidden = false;
      $("qaStartDate").focus();
      return;
    }
    if (startDate && startDate > date) {
      qaErr.textContent = "Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.";
      qaErr.hidden = false;
      $("qaStartDate").focus();
      return;
    }
    const draftPayload = {
      title: $("qaTitle").value,
      time: pt.value || null,
      priority: $("qaPriority").value === "urgent" ? "urgent" : "normal",
      tag: qaTag.value,
    };
    const ok = startDate && startDate < date
      ? ctrl.addRangeItems(draftPayload, startDate, date, $("qaRangeMode").value)
      : ctrl.addItem({ ...draftPayload, startDate: null }, date, "day");
    if (!ok) {
      qaErr.textContent = lastStatusMsg || "Không thêm được deadline.";
      qaErr.hidden = false;
      $("qaTitle").focus();
      return;
    }
    resetAddDraft();
    qaDlg.close();
    const st = ctrl.getState();
    if (st.calView === "month" && date.slice(0, 7) !== st.view.y + "-" + DL.pad(st.view.m + 1)) ctrl.gotoDate(date);
    else render();
  });
  $("qaCancel").addEventListener("click", () => qaDlg.close());
  qaDlg.addEventListener("click", e => {
    if (e.target !== qaDlg) return;
    const b = qaDlg.getBoundingClientRect();
    if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) qaDlg.close();
  });
  qaDlg.addEventListener("close", () => {
    if (window.visualViewport) window.visualViewport.removeEventListener("resize", syncQaViewport);
    qaDlg.style.setProperty("--kb-inset", "0px");
    if (suppressQaRestoreFocus) {
      suppressQaRestoreFocus = false;
      return;
    }
    restoreDialogFocus();
  });

  // ---- Modal Quản lý nhãn ----
  const tagMgrDlg = $("tagManagerDialog");
  const tagNewName = $("tagNewName");
  const tagNewColor = $("tagNewColor");
  const tagNewHex = $("tagNewHex");
  const tagNewSwatches = $("tagNewSwatches");
  const tagNewPreview = $("tagNewPreview");
  const tagAddErr = $("tagAddErr");
  const tagMgrList = $("tagMgrList");
  const tagMgrCount = $("tagMgrCount");

  let tagMgrEditKey = null;
  let tagMgrEditDraft = null;
  let tagMgrConfirmDelKey = null;
  let tagMgrReturnEl = null;
  let tagMgrReturnSelector = null;
  let tagMgrReopenQuickAdd = false;
  const tagAddState = { name: "", color: CALM_SWATCHES[0].hex, hexText: CALM_SWATCHES[0].hex };

  function buildSwatchGroup(selectedHex, onPick) {
    const norm = DL.normalizeHex(selectedHex);
    return CALM_SWATCHES.map(sw => el("button", {
      type: "button",
      class: "tm-swatch",
      style: "--sw:" + sw.dot + ";--sw-bd:" + sw.bd,
      "aria-label": sw.label + " (" + sw.hex + ")",
      title: sw.label,
      "aria-pressed": norm === sw.hex ? "true" : "false",
      onclick: () => onPick(sw.hex),
    }));
  }

  function syncAddPreview() {
    const clean = DL.normalizeTagName(tagAddState.name);
    tagNewPreview.textContent = "#" + (clean || "nhãn-mới");
    tagNewPreview.setAttribute("style", varsForSpec(colorSpecFromHex(tagAddState.color)));
  }

  function syncAddControls() {
    tagNewName.value = tagAddState.name;
    tagNewColor.value = tagAddState.color;
    tagNewHex.value = tagAddState.hexText;
    tagNewHex.classList.remove("is-invalid");
    tagNewSwatches.replaceChildren(...buildSwatchGroup(tagAddState.color, hex => {
      tagAddState.color = hex;
      tagAddState.hexText = hex;
      tagNewColor.value = hex;
      tagNewHex.value = hex;
      tagNewHex.classList.remove("is-invalid");
      tagAddErr.hidden = true;
      syncAddSwatchesPressed();
      syncAddPreview();
    }));
    syncAddPreview();
  }

  function syncAddSwatchesPressed() {
    const norm = DL.normalizeHex(tagAddState.color);
    let i = 0;
    for (const btn of tagNewSwatches.children) {
      const sw = CALM_SWATCHES[i++];
      if (sw) btn.setAttribute("aria-pressed", norm === sw.hex ? "true" : "false");
    }
  }

  function countTagUsage(dataList) {
    const map = new Map();
    for (const it of dataList) {
      const k = DL.tagKey(it.tag);
      if (!k) continue;
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }

  function renderTagManager() {
    const s = ctrl.getState();
    const catalog = ctrl.getTags();
    const usage = countTagUsage(s.data);
    tagMgrCount.textContent = catalog.length + "/" + DL.MAX_TAGS + " nhãn";
    syncAddPreview();

    if (tagMgrEditKey && !catalog.some(t => DL.tagKey(t.name) === tagMgrEditKey)) {
      tagMgrEditKey = null;
      tagMgrEditDraft = null;
    }
    if (tagMgrConfirmDelKey && !catalog.some(t => DL.tagKey(t.name) === tagMgrConfirmDelKey)) {
      tagMgrConfirmDelKey = null;
    }

    if (!catalog.length) {
      tagMgrList.replaceChildren(
        el("li", { class: "empty-box", text: "Chưa có nhãn nào. Thêm nhãn mới ở trên hoặc bấm \"Đặt lại nhãn mẫu\"." })
      );
      return;
    }

    const rows = catalog.map(entry => {
      const k = DL.tagKey(entry.name);
      const cnt = usage.get(k) || 0;

      if (tagMgrEditKey === k && tagMgrEditDraft) {
        const draft = tagMgrEditDraft;
        const errP = el("p", { class: "cf-err", role: "alert", hidden: !draft.err, text: draft.err || "" });
        const previewPill = el("span", {
          class: "dtag",
          style: varsForSpec(colorSpecFromHex(draft.color)),
          text: "#" + (DL.normalizeTagName(draft.name) || entry.name),
        });
        const nameInp = el("input", {
          type: "text",
          maxlength: String(DL.TAG_MAX),
          value: draft.name,
          "aria-label": "Tên nhãn",
          oninput: e => {
            draft.name = e.target.value;
            draft.err = "";
            errP.hidden = true;
            previewPill.textContent = "#" + (DL.normalizeTagName(draft.name) || entry.name);
          },
        });
        const hexInp = el("input", {
          type: "text",
          class: "tm-hex",
          maxlength: "7",
          value: draft.hexText,
          spellcheck: "false",
          autocomplete: "off",
          "aria-label": "Mã màu hex",
        });
        const colorInp = el("input", {
          type: "color",
          value: draft.color,
          "aria-label": "Chọn màu tự do",
        });
        const swatchRow = el("div", { class: "tm-swatches", role: "group", "aria-label": "Màu gợi ý" });
        const syncRowColor = (nextHex, updateHexInp) => {
          draft.color = nextHex;
          colorInp.value = nextHex;
          if (updateHexInp) {
            draft.hexText = nextHex;
            hexInp.value = nextHex;
          }
          hexInp.classList.remove("is-invalid");
          draft.err = "";
          errP.hidden = true;
          previewPill.setAttribute("style", varsForSpec(colorSpecFromHex(nextHex)));
          let i = 0;
          for (const b of swatchRow.children) {
            const sw = CALM_SWATCHES[i++];
            if (sw) b.setAttribute("aria-pressed", nextHex === sw.hex ? "true" : "false");
          }
        };
        swatchRow.append(...buildSwatchGroup(draft.color, hex => syncRowColor(hex, true)));
        colorInp.addEventListener("input", e => syncRowColor(e.target.value, true));
        hexInp.addEventListener("input", e => {
          draft.hexText = e.target.value;
          const norm = DL.normalizeHex(e.target.value);
          if (norm) {
            syncRowColor(norm, false);
          } else {
            hexInp.classList.add("is-invalid");
          }
        });

        const submitEdit = e => {
          e.preventDefault();
          const hexCheck = DL.normalizeHex(draft.hexText);
          if (!hexCheck) {
            draft.err = "Mã màu hex không hợp lệ (dùng #RRGGBB).";
            errP.textContent = draft.err;
            errP.hidden = false;
            hexInp.classList.add("is-invalid");
            hexInp.focus();
            return;
          }
          const res = ctrl.updateTag(entry.name, draft.name, hexCheck);
          if (!res.ok) {
            draft.err = res.err;
            errP.textContent = res.err;
            errP.hidden = false;
            nameInp.focus();
            return;
          }
          tagMgrEditKey = null;
          tagMgrEditDraft = null;
          renderTagManager();
        };

        return el("li", { class: "tm-item is-editing" },
          el("form", { class: "tm-edit-form", novalidate: true, onsubmit: submitEdit },
            el("div", { class: "tm-edit-top" }, nameInp, previewPill),
            swatchRow,
            el("div", { class: "tm-color-row" },
              colorInp,
              hexInp,
              el("div", { class: "tm-edit-btns" },
                el("button", { type: "submit", class: "cbtn cbtn-pri sm", text: "Lưu" }),
                el("button", {
                  type: "button",
                  class: "cbtn sm",
                  text: "Hủy",
                  onclick: () => { tagMgrEditKey = null; tagMgrEditDraft = null; renderTagManager(); },
                })
              )
            ),
            errP
          )
        );
      }

      if (tagMgrConfirmDelKey === k) {
        return el("li", { class: "tm-item is-confirm" },
          el("div", { class: "tm-confirm-row" },
            el("span", { class: "tm-confirm-msg" },
              "Xóa ",
              el("strong", { text: "#" + entry.name }),
              " và gỡ khỏi ",
              el("strong", { text: String(cnt) }),
              " deadline?"
            ),
            el("div", { class: "tm-row-acts" },
              el("button", {
                type: "button",
                class: "micro del",
                text: "Xóa nhãn",
                onclick: () => {
                  tagMgrConfirmDelKey = null;
                  ctrl.deleteTag(entry.name);
                  renderTagManager();
                },
              }),
              el("button", {
                type: "button",
                class: "micro",
                text: "Hủy",
                onclick: () => { tagMgrConfirmDelKey = null; renderTagManager(); },
              })
            )
          )
        );
      }

      return el("li", { class: "tm-item" },
        el("div", { class: "tm-row-main" },
          el("span", { class: "dtag", style: typeVars(entry.name), text: "#" + entry.name }),
          el("span", { class: "tm-cnt", text: cnt + " việc" })
        ),
        el("div", { class: "tm-row-acts" },
          el("button", {
            type: "button",
            class: "micro",
            text: "Sửa",
            onclick: () => {
              tagMgrConfirmDelKey = null;
              tagMgrEditKey = k;
              tagMgrEditDraft = { name: entry.name, color: entry.color, hexText: entry.color, err: "" };
              renderTagManager();
              const editInp = tagMgrList.querySelector(".tm-edit-top input");
              if (editInp) { editInp.focus(); editInp.select(); }
            },
          }),
          el("button", {
            type: "button",
            class: "micro del",
            text: "Xóa",
            onclick: () => {
              if (cnt === 0) {
                ctrl.deleteTag(entry.name);
                renderTagManager();
              } else {
                tagMgrEditKey = null;
                tagMgrEditDraft = null;
                tagMgrConfirmDelKey = k;
                renderTagManager();
              }
            },
          })
        )
      );
    });

    tagMgrList.replaceChildren(...rows);
  }

  function openTagManager(triggerEl, opts) {
    if (ctrl.getState().readonly) return;
    tagMgrReopenQuickAdd = !!(opts && opts.reopenQuickAdd);
    if (tagMgrReopenQuickAdd && qaDlg.open) {
      addDraft.title = $("qaTitle").value;
      addDraft.date = $("qaDate").value;
      addDraft.time = $("qaTime").value;
      addDraft.priority = $("qaPriority").value;
      addDraft.tag = qaTag.value;
      suppressQaRestoreFocus = true;
      qaDlg.close();
      tagMgrReturnEl = null;
      tagMgrReturnSelector = null;
    } else {
      tagMgrReturnEl = triggerEl instanceof HTMLElement
        ? triggerEl
        : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      tagMgrReturnSelector = tagMgrReturnEl && tagMgrReturnEl.id ? "#" + tagMgrReturnEl.id : null;
    }
    tagMgrEditKey = null;
    tagMgrEditDraft = null;
    tagMgrConfirmDelKey = null;
    tagAddState.name = "";
    tagAddState.color = CALM_SWATCHES[0].hex;
    tagAddState.hexText = CALM_SWATCHES[0].hex;
    tagAddErr.hidden = true;
    syncAddControls();
    renderTagManager();
    tagMgrDlg.showModal();
    tagNewName.focus();
  }

  tagNewName.addEventListener("input", e => {
    tagAddState.name = e.target.value;
    tagAddErr.hidden = true;
    syncAddPreview();
  });
  tagNewColor.addEventListener("input", e => {
    tagAddState.color = e.target.value;
    tagAddState.hexText = e.target.value;
    tagNewHex.value = e.target.value;
    tagNewHex.classList.remove("is-invalid");
    tagAddErr.hidden = true;
    syncAddSwatchesPressed();
    syncAddPreview();
  });
  tagNewHex.addEventListener("input", e => {
    tagAddState.hexText = e.target.value;
    const norm = DL.normalizeHex(e.target.value);
    if (norm) {
      tagAddState.color = norm;
      tagNewColor.value = norm;
      tagNewHex.classList.remove("is-invalid");
      tagAddErr.hidden = true;
      syncAddSwatchesPressed();
      syncAddPreview();
    } else {
      tagNewHex.classList.add("is-invalid");
    }
  });
  $("tagAddForm").addEventListener("submit", e => {
    e.preventDefault();
    const hex = DL.normalizeHex(tagAddState.hexText);
    if (!hex) {
      tagAddErr.textContent = "Mã màu hex không hợp lệ (dùng #RRGGBB).";
      tagAddErr.hidden = false;
      tagNewHex.classList.add("is-invalid");
      tagNewHex.focus();
      return;
    }
    const res = ctrl.addTag(tagNewName.value, hex);
    if (!res.ok) {
      tagAddErr.textContent = res.err;
      tagAddErr.hidden = false;
      tagNewName.focus();
      return;
    }
    tagAddState.name = "";
    tagAddErr.hidden = true;
    syncAddControls();
    renderTagManager();
    tagNewName.focus();
  });
  $("tagResetDefault").addEventListener("click", () => {
    tagMgrEditKey = null;
    tagMgrEditDraft = null;
    tagMgrConfirmDelKey = null;
    ctrl.resetDefaultTags();
    renderTagManager();
  });
  $("tagMgrClose").addEventListener("click", () => tagMgrDlg.close());
  $("tagMgrDone").addEventListener("click", () => tagMgrDlg.close());
  tagMgrDlg.addEventListener("click", e => {
    if (e.target !== tagMgrDlg) return;
    const b = tagMgrDlg.getBoundingClientRect();
    if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) tagMgrDlg.close();
  });
  tagMgrDlg.addEventListener("close", () => {
    tagMgrEditKey = null;
    tagMgrEditDraft = null;
    tagMgrConfirmDelKey = null;
    if (tagMgrReopenQuickAdd) {
      tagMgrReopenQuickAdd = false;
      tagMgrReturnEl = null;
      tagMgrReturnSelector = null;
      openQuickAdd(true);
      return;
    }
    const elTarget = tagMgrReturnEl;
    const selFallback = tagMgrReturnSelector;
    tagMgrReturnEl = null;
    tagMgrReturnSelector = null;
    const isTagTargetVis = el => !!el && el.isConnected && el.getClientRects().length > 0
      && (!el.checkVisibility || el.checkVisibility())
      && !(toolsPop.contains(el) && el !== $("toolsSummary") && !toolsPop.open);
    if (isTagTargetVis(elTarget)) {
      elTarget.focus();
      return;
    }
    const fromToolsPop = !!(elTarget && toolsPop.contains(elTarget));
    for (const sel of [selFallback, fromToolsPop ? "#toolsSummary" : null, "#btnManageTags", "#mobBtnTags", "#btnNew", "#dockTools"]) {
      if (!sel) continue;
      const node = document.querySelector(sel);
      if (isTagTargetVis(node)) {
        node.focus();
        return;
      }
    }
  });

  // ---- Bộ chọn giờ đồng hồ 24h ----
  const clockDlg = $("clockDialog");
  const clockTitle = $("clockDlgTitle");
  const clockHourBtn = $("clockHourBtn");
  const clockMinBtn = $("clockMinBtn");
  const clockDial = $("clockDial");
  const clockSvg = $("clockSvg");
  let clockState = null;
  let clockReturnFocus = null;
  let dialDragging = false;
  let dialPointerId = null;

  function svgNode(tag, attrs = {}, text) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v != null && v !== false) n.setAttribute(k, String(v));
    }
    if (text != null) n.textContent = text;
    return n;
  }

  function renderClock() {
    if (!clockState) return;
    const { h, m, mode } = clockState;
    clockTitle.textContent = mode === "hour" ? "Chọn giờ" : "Chọn phút";
    clockHourBtn.textContent = DL.pad(h);
    clockMinBtn.textContent = DL.pad(m);
    clockHourBtn.setAttribute("aria-pressed", mode === "hour" ? "true" : "false");
    clockMinBtn.setAttribute("aria-pressed", mode === "minute" ? "true" : "false");

    clockDial.setAttribute("aria-label", mode === "hour" ? "Chọn giờ" : "Chọn phút");
    clockDial.setAttribute("aria-valuemin", "0");
    clockDial.setAttribute("aria-valuemax", mode === "hour" ? "23" : "59");
    clockDial.setAttribute("aria-valuenow", String(mode === "hour" ? h : m));
    clockDial.setAttribute("aria-valuetext", mode === "hour" ? DL.pad(h) + " giờ" : DL.pad(m) + " phút");

    const nodes = [svgNode("circle", { cx: 120, cy: 120, r: 114, class: "clock-face" })];

    if (mode === "hour") {
      const isInner = h === 0 || h >= 13;
      const sector = isInner ? (h === 0 ? 0 : h - 12) : (h % 12);
      const rSel = isInner ? 60 : 92;
      const rad = (sector * 30 - 90) * Math.PI / 180;
      const hx = 120 + rSel * Math.cos(rad);
      const hy = 120 + rSel * Math.sin(rad);
      nodes.push(
        svgNode("line", { x1: 120, y1: 120, x2: hx.toFixed(2), y2: hy.toFixed(2), class: "clock-hand" }),
        svgNode("circle", { cx: 120, cy: 120, r: 3.5, class: "clock-center" }),
        svgNode("circle", { cx: hx.toFixed(2), cy: hy.toFixed(2), r: isInner ? 14 : 16, class: "clock-sel" })
      );
      for (let k = 0; k < 12; k++) {
        const a = (k * 30 - 90) * Math.PI / 180;
        const outVal = k === 0 ? 12 : k;
        const ox = 120 + 92 * Math.cos(a);
        const oy = 120 + 92 * Math.sin(a);
        nodes.push(svgNode("text", {
          x: ox.toFixed(2),
          y: oy.toFixed(2),
          "text-anchor": "middle",
          "dominant-baseline": "central",
          class: "clock-num" + (h === outVal ? " is-active" : ""),
        }, String(outVal)));

        const inVal = k === 0 ? 0 : k + 12;
        const ix = 120 + 60 * Math.cos(a);
        const iy = 120 + 60 * Math.sin(a);
        nodes.push(svgNode("text", {
          x: ix.toFixed(2),
          y: iy.toFixed(2),
          "text-anchor": "middle",
          "dominant-baseline": "central",
          class: "clock-num is-in" + (h === inVal ? " is-active" : ""),
        }, inVal === 0 ? "00" : String(inVal)));
      }
    } else {
      for (let i = 0; i < 60; i++) {
        const a = (i * 6 - 90) * Math.PI / 180;
        const major = i % 5 === 0;
        const r1 = major ? 101 : 104;
        const r2 = 108;
        nodes.push(svgNode("line", {
          x1: (120 + r1 * Math.cos(a)).toFixed(2),
          y1: (120 + r1 * Math.sin(a)).toFixed(2),
          x2: (120 + r2 * Math.cos(a)).toFixed(2),
          y2: (120 + r2 * Math.sin(a)).toFixed(2),
          class: major ? "clock-tick major" : "clock-tick",
        }));
      }
      const rad = (m * 6 - 90) * Math.PI / 180;
      const mx = 120 + 90 * Math.cos(rad);
      const my = 120 + 90 * Math.sin(rad);
      if (m % 5 === 0) {
        nodes.push(
          svgNode("line", { x1: 120, y1: 120, x2: mx.toFixed(2), y2: my.toFixed(2), class: "clock-hand" }),
          svgNode("circle", { cx: 120, cy: 120, r: 3.5, class: "clock-center" }),
          svgNode("circle", { cx: mx.toFixed(2), cy: my.toFixed(2), r: 16, class: "clock-sel" })
        );
      } else {
        nodes.push(
          svgNode("circle", { cx: mx.toFixed(2), cy: my.toFixed(2), r: 11, class: "clock-sel-soft" }),
          svgNode("line", { x1: 120, y1: 120, x2: mx.toFixed(2), y2: my.toFixed(2), class: "clock-hand" }),
          svgNode("circle", { cx: 120, cy: 120, r: 3.5, class: "clock-center" }),
          svgNode("circle", { cx: mx.toFixed(2), cy: my.toFixed(2), r: 5, class: "clock-sel" })
        );
      }
      for (let i = 0; i < 12; i++) {
        const val = i * 5;
        const a = (i * 30 - 90) * Math.PI / 180;
        const x = 120 + 90 * Math.cos(a);
        const y = 120 + 90 * Math.sin(a);
        nodes.push(svgNode("text", {
          x: x.toFixed(2),
          y: y.toFixed(2),
          "text-anchor": "middle",
          "dominant-baseline": "central",
          class: "clock-num" + (m === val ? " is-active" : ""),
        }, DL.pad(val)));
      }
    }
    clockSvg.replaceChildren(...nodes);
  }

  function pickFromDial(e) {
    if (!clockState) return;
    const rect = clockDial.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const scale = 240 / (rect.width || 240);
    const dist = Math.hypot(dx, dy) * scale;
    let deg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    if (deg < 0) deg += 360;
    if (clockState.mode === "hour") {
      const sector = Math.round(deg / 30) % 12;
      clockState.h = dist < 76 ? (sector === 0 ? 0 : sector + 12) : (sector === 0 ? 12 : sector);
    } else {
      clockState.m = Math.round(deg / 6) % 60;
    }
    renderClock();
  }

  function commitClock(val) {
    if (!clockState) return;
    const { onCommit, onClearErr } = clockState;
    if (onClearErr) onClearErr();
    if (onCommit) onCommit(val);
    clockDlg.close();
  }

  function openClockPicker(input, anchorBtn, onCommit, onClearErr) {
    if (clockDlg.open) clockDlg.close();
    if (isMobile() && document.activeElement === input) input.blur();
    const active = document.activeElement;
    clockReturnFocus = anchorBtn || (active instanceof HTMLElement ? active : null);

    const pt = parseTypedTime(input ? input.value : "");
    let h;
    let m;
    if (pt.ok && pt.value !== "") {
      [h, m] = pt.value.split(":").map(Number);
    } else {
      const nowH = Number(DL.getNowHHMM().split(":")[0]);
      h = nowH >= 23 ? 9 : nowH + 1;
      m = 0;
    }
    clockState = { h, m, mode: "hour", onCommit, onClearErr };
    renderClock();

    if (!isMobile() && anchorBtn) {
      clockDlg.classList.add("is-popover");
      clockDlg.showModal();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 8;
      const a = anchorBtn.getBoundingClientRect();
      const b = clockDlg.getBoundingClientRect();
      let x = a.left;
      if (x + b.width > vw - pad) x = a.right - b.width;
      x = Math.max(pad, Math.min(x, vw - b.width - pad));
      let y = a.bottom + 6;
      if (y + b.height > vh - pad) {
        const above = a.top - b.height - 6;
        y = above >= pad ? above : Math.max(pad, vh - b.height - pad);
      }
      clockDlg.style.setProperty("--clk-x", Math.round(x) + "px");
      clockDlg.style.setProperty("--clk-y", Math.round(y) + "px");
    } else {
      clockDlg.classList.remove("is-popover");
      clockDlg.style.removeProperty("--clk-x");
      clockDlg.style.removeProperty("--clk-y");
      clockDlg.showModal();
    }
    clockHourBtn.focus();
  }

  clockHourBtn.addEventListener("click", () => {
    if (!clockState) return;
    clockState.mode = "hour";
    renderClock();
  });
  clockMinBtn.addEventListener("click", () => {
    if (!clockState) return;
    clockState.mode = "minute";
    renderClock();
  });

  clockDial.addEventListener("pointerdown", e => {
    if (!clockState || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    dialDragging = true;
    dialPointerId = e.pointerId;
    try { clockDial.setPointerCapture(e.pointerId); } catch {}
    pickFromDial(e);
  });
  clockDial.addEventListener("pointermove", e => {
    if (!dialDragging || e.pointerId !== dialPointerId) return;
    pickFromDial(e);
  });
  clockDial.addEventListener("pointerup", e => {
    if (!dialDragging || e.pointerId !== dialPointerId) return;
    dialDragging = false;
    dialPointerId = null;
    pickFromDial(e);
    if (clockState && clockState.mode === "hour") {
      clockState.mode = "minute";
      renderClock();
    }
  });
  clockDial.addEventListener("pointercancel", e => {
    if (e.pointerId === dialPointerId) {
      dialDragging = false;
      dialPointerId = null;
    }
  });

  clockDial.addEventListener("keydown", e => {
    if (!clockState) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (clockState.mode === "hour") {
        clockState.mode = "minute";
        renderClock();
      } else {
        commitClock(DL.pad(clockState.h) + ":" + DL.pad(clockState.m));
      }
      return;
    }
    const dir = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (clockState.mode === "hour") {
      clockState.h = (clockState.h + dir + 24) % 24;
    } else {
      const step = e.shiftKey ? 5 : 1;
      clockState.m = (clockState.m + dir * step + 60) % 60;
    }
    renderClock();
  });

  clockDlg.querySelectorAll(".clock-preset").forEach(btn => {
    btn.addEventListener("click", () => commitClock(btn.dataset.time || ""));
  });
  $("clockClear").addEventListener("click", () => commitClock(""));
  $("clockCancel").addEventListener("click", () => clockDlg.close());
  $("clockOk").addEventListener("click", () => {
    if (!clockState) return;
    commitClock(DL.pad(clockState.h) + ":" + DL.pad(clockState.m));
  });
  clockDlg.addEventListener("click", e => {
    if (e.target !== clockDlg) return;
    const b = clockDlg.getBoundingClientRect();
    if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) clockDlg.close();
  });
  clockDlg.addEventListener("close", () => {
    dialDragging = false;
    dialPointerId = null;
    clockDlg.classList.remove("is-popover");
    clockDlg.style.removeProperty("--clk-x");
    clockDlg.style.removeProperty("--clk-y");
    clockState = null;
    const target = clockReturnFocus;
    clockReturnFocus = null;
    if (target && target.isConnected && target.getClientRects().length > 0) target.focus();
  });

  // ---- Popover chọn Tháng / Năm ----
  const mpEl = $("monthPicker");
  const btnMonthPicker = $("btnMonthPicker");
  let pickerYear = new Date().getFullYear();
  const isMonthPickerOpen = () => !mpEl.hidden;

  function renderMonthPicker() {
    const s = ctrl.getState();
    const stats = ctrl.monthStats(pickerYear);
    $("mpYear").textContent = String(pickerYear);
    $("mpGrid").replaceChildren(...stats.map(st => el("button", {
      type: "button",
      class: "mp-m",
      "aria-pressed": pickerYear === s.view.y && st.m === s.view.m ? "true" : "false",
      "aria-label": "Tháng " + (st.m + 1) + " năm " + pickerYear + (st.total ? ", " + st.total + " việc" : ""),
      onclick: () => {
        ctrl.jumpMonth(pickerYear, st.m);
        closeMonthPicker(true);
      },
    }, el("span", { text: st.label }), st.hasToday ? el("span", { class: "mb-now", title: "Tháng hiện tại" }) : null)));
  }

  function positionMonthPicker() {
    const rect = btnMonthPicker.getBoundingClientRect();
    const popW = mpEl.offsetWidth || 296;
    const popH = mpEl.offsetHeight || 280;
    let left = rect.left + (rect.width - popW) / 2;
    left = Math.max(10, Math.min(left, window.innerWidth - popW - 10));
    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - 10) {
      const above = rect.top - popH - 6;
      top = above >= 10 ? above : Math.max(10, window.innerHeight - popH - 10);
    }
    mpEl.style.left = Math.round(left) + "px";
    mpEl.style.top = Math.round(top) + "px";
  }

  function openMonthPicker() {
    closeTools(false);
    pickerYear = ctrl.getState().view.y;
    renderMonthPicker();
    mpEl.hidden = false;
    btnMonthPicker.setAttribute("aria-expanded", "true");
    positionMonthPicker();
    const cur = mpEl.querySelector('.mp-m[aria-pressed="true"]');
    if (cur) cur.focus();
    else $("mpPrevYear").focus();
  }

  function closeMonthPicker(restoreFocus) {
    if (mpEl.hidden) return false;
    mpEl.hidden = true;
    btnMonthPicker.setAttribute("aria-expanded", "false");
    if (restoreFocus) btnMonthPicker.focus();
    return true;
  }

  btnMonthPicker.addEventListener("click", () => {
    if (isMonthPickerOpen()) closeMonthPicker(false);
    else openMonthPicker();
  });
  $("mpPrevYear").addEventListener("click", () => { pickerYear--; renderMonthPicker(); });
  $("mpNextYear").addEventListener("click", () => { pickerYear++; renderMonthPicker(); });
  $("mpGoCurrent").addEventListener("click", () => {
    ctrl.goToday();
    closeMonthPicker(true);
  });
  document.addEventListener("click", e => {
    if (isMonthPickerOpen() && !mpEl.contains(e.target) && !btnMonthPicker.contains(e.target)) {
      closeMonthPicker(false);
    }
  });
  function renderBackupInfo() {
    const s = ctrl.getState();
    const b = ctrl.backupInfo();
    let txt;
    let stale = false;
    if (s.readonly) txt = "Đang ở chế độ chỉ xem: dữ liệu không được lưu trên máy này.";
    else {
      const days = b.lastBackupAt ? Math.floor((Date.now() - b.lastBackupAt) / 864e5) : null;
      stale = s.items.length > 0 && (days === null || days >= 14);
      txt = "Sao lưu lần cuối: " + (days === null ? "chưa có" : days === 0 ? "hôm nay" : days + " ngày trước") + ".";
      if (b.persisted === true) txt += " Trình duyệt đã cấp lưu trữ bền.";
      else if (b.persisted === false) txt += " Trình duyệt có thể tự xóa dữ liệu nếu lâu không mở: nên sao lưu định kỳ.";
    }
    if (stale && b.persisted !== false) txt += " Xuất JSON để giữ một bản an toàn.";
    for (const id of ["backupInfo", "mobBackupInfo"]) {
      const node = $(id);
      node.textContent = txt;
      node.classList.toggle("stale", stale);
    }
  }

  function render() {
    renderBackupInfo();
    renderCmdBar();
    renderLeftRail();
    renderGrid();
    renderInspector();
    renderRangeModule();
    renderMonthsStrip();
    renderQaChips();
  }

  // ---- Sự kiện điều khiển ----
  $("calPrev").addEventListener("click", () => { closeMonthPicker(false); stepMonth(-1); });
  $("calNext").addEventListener("click", () => { closeMonthPicker(false); stepMonth(1); });
  $("calToday").addEventListener("click", () => { closeMonthPicker(false); ctrl.goToday(); });
  $("btnViewMonth").addEventListener("click", () => { closeMonthPicker(false); ctrl.setCalView("month"); });
  $("btnViewYear").addEventListener("click", () => { closeMonthPicker(false); ctrl.setCalView("year"); });
  $("btnToday").addEventListener("click", () => {
    closeMonthPicker(false);
    if (isMobile()) mobTab = "cal";
    ctrl.goToday();
  });
  $("gotoDate").addEventListener("change", e => {
    if (DL.validKey(e.target.value)) { ctrl.gotoDate(e.target.value); closeTools(false); }
  });
  $("btnNew").addEventListener("click", focusAdd);
  $("btnShare").addEventListener("click", async () => {
    await ctrl.generateShareLink();
    const inp = document.querySelector("#rangeModule .share-row input");
    if (inp && inp.getClientRects().length > 0) { inp.focus(); inp.select(); }
  });
  $("btnExport").addEventListener("click", () => ctrl.exportJSON());
  $("btnExportIcs").addEventListener("click", () => { closeTools(false); ctrl.exportICS(); });
  $("btnImport").addEventListener("click", () => { captureFocus(); $("importFile").click(); });
  $("btnReadonly").addEventListener("click", () => ctrl.toggleReadonlyPreview());
  $("btnTags").addEventListener("click", () => openTagManager($("btnTags")));

  // Thẻ Chi tiết ngày đổi chiều cao theo cửa sổ: cập nhật lại dấu "còn việc bên dưới"
  window.addEventListener("resize", () => {
    const b = document.querySelector("#inspectorModule .mod-body");
    if (b) b.classList.toggle("more-below", b.scrollHeight - b.scrollTop - b.clientHeight > 4);
  }, { passive: true });

  // ---- Phím tắt & mẹo (phím ?) ----
  function openHelp() {
    const dlg = $("helpDialog");
    if (dlg.open) return;
    if (toolsPop.open) toolsPop.open = false;
    captureFocus();
    dlg.showModal();
  }
  $("helpDialog").addEventListener("close", restoreDialogFocus);
  $("btnHelp").addEventListener("click", () => openHelp());
  $("mobBtnHelp").addEventListener("click", () => openHelp());
  $("kbdHintMore").addEventListener("click", () => openHelp());
  // Bỏ qua phần đầu trang: đưa focus thẳng vào ô ngày đang chọn của lưới
  $("skipToCal").addEventListener("click", e => {
    e.preventDefault();
    const isYear = ctrl.getState().calView === "year";
    const cell = isYear
      ? (document.querySelector('#yearGrid .ycell[tabindex="0"]') || document.querySelector("#yearGrid .ycell"))
      : (document.querySelector('#grid .cell[tabindex="0"]') || document.querySelector("#grid .cell"));
    if (cell) { cell.focus({ preventScroll: true }); cell.scrollIntoView({ block: "nearest" }); }
  });

  $("globalSearch").addEventListener("input", e => {
    if (isMobile() && e.target.value.trim()) mobTab = "agenda";
    ctrl.setSearchQuery(e.target.value);
  });
  $("clearSearch").addEventListener("click", () => {
    ctrl.setSearchQuery("");
    $("globalSearch").value = "";
    $("globalSearch").focus();
  });

  $("btnMobSearch").addEventListener("click", () => {
    const inp = $("globalSearch");
    if (isSearchOpen || ctrl.getState().searchQuery) {
      isSearchOpen = false;
      if (ctrl.getState().searchQuery) {
        inp.value = "";
        ctrl.setSearchQuery("");
      } else {
        renderCmdBar();
      }
      return;
    }
    isSearchOpen = true;
    renderCmdBar();
    inp.focus();
  });

  for (const [id, tab] of [["dockCal", "cal"], ["dockAgenda", "agenda"], ["dockTools", "tools"]]) {
    $(id).addEventListener("click", () => {
      closeMonthPicker(false);
      mobTab = tab;
      render();
      window.scrollTo(0, 0);
    });
  }
  $("dockNew").addEventListener("click", () => openQuickAdd());
  $("mobBtnGoto").addEventListener("click", () => {
    const v = $("mobGoto").value;
    if (!DL.validKey(v)) return;
    mobTab = "cal";
    ctrl.gotoDate(v);
    window.scrollTo(0, 0);
  });
  $("mobBtnShare").addEventListener("click", async () => {
    await ctrl.generateShareLink();
    const row = document.querySelector("#rangeModule .share-row");
    if (row) row.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $("mobBtnExport").addEventListener("click", () => ctrl.exportJSON());
  $("mobBtnExportIcs").addEventListener("click", () => ctrl.exportICS());
  $("mobBtnImport").addEventListener("click", () => { captureFocus(); $("importFile").click(); });
  $("mobBtnTags").addEventListener("click", () => openTagManager($("mobBtnTags")));
  $("mobBtnReadonly").addEventListener("click", () => ctrl.toggleReadonlyPreview());

  $("importFile").addEventListener("change", async e => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) await ctrl.prepareImport(f);
  });
  $("importDialog").addEventListener("close", () => {
    ctrl.applyImport($("importDialog").returnValue);
    restoreDialogFocus();
  });
  $("confirmDialog").addEventListener("close", () => {
    ctrl.runConfirm($("confirmDialog").returnValue === "ok");
    restoreDialogFocus();
  });

  // ---- Điều hướng bàn phím, kéo chọn khoảng & vuốt mobile ----
  const gridEl = $("grid");
  const yearGridEl = $("yearGrid");
  function bindCalGridNav(elGrid, itemSel) {
    elGrid.addEventListener("keydown", e => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      const s = ctrl.getState();
      const k = DL.addDays(e.shiftKey && s.end ? s.end : s.sel, step);
      refocus = [itemSel + '[data-k="' + k + '"]'];
      ctrl.select(k, e.shiftKey);
    });
    ctrl.bindGridDrag(elGrid, { onDragEnd: () => render() });

    let swipe = null;
    let suppressClick = false;
    elGrid.addEventListener("pointerdown", e => {
      if (e.pointerType !== "touch" || ctrl.getState().rangeMode) return;
      if (swipe && swipe.id !== e.pointerId) { swipe = null; return; }
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    elGrid.addEventListener("pointerup", e => {
      if (!swipe || e.pointerId !== swipe.id) return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) <= 1.4 * Math.abs(dy)) return;
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 40);
      stepMonth(dx < 0 ? 1 : -1);
    });
    elGrid.addEventListener("pointercancel", () => { swipe = null; });
    elGrid.addEventListener("click", e => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }
  bindCalGridNav(gridEl, "#grid .cell");
  bindCalGridNav(yearGridEl, "#yearGrid .ycell");

  ctrl.bindShortcuts({
    focusAdd: () => {
      const cell = document.activeElement && document.activeElement.closest
        ? document.activeElement.closest("#grid .cell[data-k], #yearGrid .ycell[data-k]")
        : null;
      if (cell && cell.dataset.k) {
        const st = ctrl.getState();
        if (!st.readonly && !st.rangeMode && cell.dataset.k !== st.sel) {
          ctrl.select(cell.dataset.k, false);
        }
      }
      focusAdd();
    },
    startEdit: (id, where) => { editDraft = null; ctrl.startEdit(id, where); },
    openHelp: () => openHelp(),
    goToday: () => {
      const inGrid = document.activeElement && document.activeElement.closest && document.activeElement.closest("#grid, #yearGrid");
      const isYear = ctrl.getState().calView === "year";
      ctrl.goToday();
      // Focus đang ở lưới thì đi theo ô hôm nay, tránh viền focus nằm ở ô cũ
      if (inGrid) {
        const selStr = isYear
          ? '#yearGrid .ycell[data-k="' + ctrl.getState().T + '"]'
          : '#grid .cell[data-k="' + ctrl.getState().T + '"]';
        const cell = document.querySelector(selStr);
        if (cell) cell.focus({ preventScroll: true });
      }
    },
    focusSearch,
    prevMonth: () => { closeMonthPicker(false); stepMonth(-1); },
    nextMonth: () => { closeMonthPicker(false); stepMonth(1); },
    toggleCalView: () => { closeMonthPicker(false); ctrl.setCalView(ctrl.getState().calView === "year" ? "month" : "year"); },
    onEscape: (inInput, active) => {
      if (closeMonthPicker(true)) return;
      if (closeTools(true)) return;
      if (inInput && active.id === "globalSearch" && ctrl.getState().searchQuery) {
        active.value = "";
        ctrl.setSearchQuery("");
        return;
      }
      if (isSearchOpen && isMobile() && (!inInput || active.id === "globalSearch")) {
        isSearchOpen = false;
        if (inInput && active.blur) active.blur();
        renderCmdBar();
        const btn = $("btnMobSearch");
        if (btn && !btn.hidden) btn.focus();
        return;
      }
      // Esc trong ô thêm ở Chi tiết ngày: trả focus về ô ngày đang chọn thay vì rơi về đầu trang
      const fromInspAdd = inInput && active.closest && active.closest(".insp-add-form");
      if (inInput && active.blur) active.blur();
      if (fromInspAdd) {
        const isYear = ctrl.getState().calView === "year";
        const cell = document.querySelector(isYear ? '#yearGrid .ycell[tabindex="0"]' : '#grid .cell[tabindex="0"]');
        if (cell) cell.focus({ preventScroll: true });
      }
      if (ctrl.getState().editingId) ctrl.cancelEdit();
      else if (ctrl.range()) ctrl.clearRange();
    },
  });

  function handleViewportChange() {
    closeMonthPicker(false);
    if (clockDlg.open) {
      clockDlg.classList.remove("is-popover");
      clockDlg.close();
    }
    render();
  }
  mqCompact.addEventListener("change", handleViewportChange);

  // ---- Giao diện Sáng / Tối / Tự động (UI) ----
  function syncThemeUI() {
    for (const b of document.querySelectorAll("[data-theme-val]")) {
      b.setAttribute("aria-pressed", String(b.dataset.themeVal === themePref));
    }
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
      const forDark = themePref === "auto" ? (m.getAttribute("media") || "").includes("dark") : isDark();
      m.setAttribute("content", forDark ? "#191918" : "#F7F7F5");
    }
  }
  function onThemeChanged() {
    syncThemeUI();
    render();
    if (tagMgrDlg && tagMgrDlg.open) renderTagManager();
    // Hộp Lên lại kế hoạch: chỉ tô lại màu nhãn, giữ nguyên focus và ngày đang chọn.
    if (rpDlg.open) rpDlg.querySelectorAll("[data-rp-tag]").forEach(n => { n.style.cssText = typeVars(n.dataset.rpTag); });
    if (qaDlg && qaDlg.open) renderQaChips();
  }
  function setTheme(v) {
    if (v !== "auto" && v !== "light" && v !== "dark") return;
    themePref = v;
    try {
      if (v === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, v);
    } catch { /* chỉ áp dụng cho phiên này */ }
    // Tắt transition trong lúc đổi theme: không để chữ tối nằm trên nền tối ~150ms
    document.documentElement.classList.add("theme-switching");
    if (v === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", v);
    onThemeChanged();
    setTimeout(() => document.documentElement.classList.remove("theme-switching"), 50);
  }
  for (const b of document.querySelectorAll("[data-theme-val]")) {
    b.addEventListener("click", () => setTheme(b.dataset.themeVal));
  }
  mqDark.addEventListener("change", () => {
    if (themePref !== "auto") return;
    document.documentElement.classList.add("theme-switching");
    onThemeChanged();
    setTimeout(() => document.documentElement.classList.remove("theme-switching"), 50);
  });
  window.addEventListener("storage", e => {
    if (e.key !== THEME_KEY) return;
    setTheme(e.newValue === "light" || e.newValue === "dark" ? e.newValue : "auto");
  });
  syncThemeUI();

  // ---- Lên lại kế hoạch: từng việc quá hạn → một ngày cụ thể, kèm số việc đang có ở ngày đó ----
  const rpDlg = $("replanDialog");
  const rp = { queue: [], idx: 0 };
  $("replanClose").append(svgIcon("close", 16));

  function rpCurrent() {
    const items = ctrl.getState().items;
    while (rp.idx < rp.queue.length) {
      const it = items.find(x => x.id === rp.queue[rp.idx]);
      if (it && !it.done) return it;
      rp.idx++;
    }
    return null;
  }
  function rpLoadText(n) {
    if (n === 0) return "Chưa có việc";
    return n + " việc" + (n >= DL.DAY_LOAD_HEAVY ? " · đã nhiều" : "");
  }
  function rpAct(action, date) {
    const it = rpCurrent();
    if (!it) return;
    ctrl.replanStep(it.id, action, date);
    rp.idx++;
    renderReplan(true);
  }
  function rpMoveRestToday() {
    const s = ctrl.getState();
    for (; rp.idx < rp.queue.length; rp.idx++) {
      const it = s.items.find(x => x.id === rp.queue[rp.idx]);
      if (it && !it.done) ctrl.replanStep(it.id, "move", s.T);
    }
    renderReplan(true);
  }

  function renderReplan(focusFirst) {
    const it = rpCurrent();
    if (!it) {
      if (rpDlg.open) rpDlg.close();
      return;
    }
    const s = ctrl.getState();
    const total = rp.queue.length;
    const left = total - rp.idx;
    $("replanProgress").textContent = "Việc " + (rp.idx + 1) + "/" + total + " · chọn một ngày cụ thể, không cần dồn hết vào hôm nay.";
    const self = new Set([it.id]);
    const late = -DL.diff(s.T, it.date);
    const opts = DL.replanOptions(s.T).map((o, i) => {
      const n = DL.openLoad(s.items, o.date, self);
      return el("button", {
        type: "button",
        class: "rp-opt" + (n >= DL.DAY_LOAD_HEAVY ? " heavy" : ""),
        "aria-keyshortcuts": String(i + 1),
        onclick: () => rpAct("move", o.date),
      },
        el("span", { class: "rp-opt-top" }, el("strong", { text: o.label }), el("kbd", { text: String(i + 1) })),
        el("span", { class: "rp-opt-date", text: DL.shortDow(o.date) + " " + DL.fmtDM(o.date) }),
        el("span", { class: "rp-opt-load", text: rpLoadText(n) })
      );
    });
    const custom = el("input", { type: "date", id: "rpDate", min: s.T, value: DL.addDays(s.T, 2), "aria-label": "Chọn ngày khác" });
    const customLoad = el("span", { class: "rp-custom-load" });
    const syncCustom = () => {
      customLoad.textContent = DL.validKey(custom.value) ? rpLoadText(DL.openLoad(s.items, custom.value, self)) : "";
    };
    custom.addEventListener("input", syncCustom);
    syncCustom();

    // replaceChildren() in null thành chữ "null", nên lọc bỏ phần tử vắng mặt trước khi gắn.
    $("replanBody").replaceChildren(...[
      el("div", { class: "rp-item", style: it.tag ? typeVars(it.tag) : null, "data-rp-tag": it.tag || null },
        el("p", { class: "rp-title", text: it.title }),
        el("p", { class: "rp-meta" },
          el("span", { text: "Hạn cũ: " + DL.longFmt(it.date) + (it.time ? " · " + it.time : "") }),
          el("span", { class: "rp-late", text: late > 0 ? "đã qua " + late + " ngày" : "đã qua giờ" }),
          it.priority === "urgent" ? el("span", { class: "pill-urg", text: "Gấp" }) : null,
          it.tag ? el("span", { class: "dtag", style: typeVars(it.tag), "data-rp-tag": it.tag, text: "#" + it.tag }) : null
        )
      ),
      el("p", { class: "rp-q", text: "Bạn sẽ làm việc này vào ngày nào?" }),
      el("div", { class: "rp-opts" }, opts),
      el("form", {
        class: "rp-custom",
        onsubmit: e => { e.preventDefault(); if (DL.validKey(custom.value)) rpAct("move", custom.value); },
      }, custom, customLoad, el("button", { type: "submit", class: "cbtn", text: "Dời tới ngày này" })),
      el("div", { class: "rp-alt" },
        el("button", { type: "button", class: "cbtn", onclick: () => rpAct("done") }, svgIcon("check", 14), "Đã xong rồi"),
        el("button", { type: "button", class: "cbtn", text: "Không làm nữa", onclick: () => rpAct("drop") }),
        el("button", { type: "button", class: "cbtn", text: "Để sau", onclick: () => rpAct("skip") })
      ),
      ...(() => {
        const restIds = new Set();
        for (let i = rp.idx; i < rp.queue.length; i++) {
          const r = s.items.find(x => x.id === rp.queue[i]);
          if (r && !r.done) restIds.add(r.id);
        }
        const restCount = restIds.size;
        if (restCount <= 1) return [];
        const todayAfterMove = DL.openLoad(s.items, s.T, restIds) + restCount;
        const suffix = todayAfterMove >= DL.DAY_LOAD_HEAVY ? " · hôm nay sẽ có " + todayAfterMove + " việc" : "";
        return [el("button", { type: "button", class: "rp-rest", text: "Dời cả " + restCount + " việc còn lại sang hôm nay" + suffix, onclick: rpMoveRestToday })];
      })(),
    ].filter(Boolean));
    if (focusFirst) {
      const first = $("replanBody").querySelector(".rp-opt");
      if (first) first.focus();
    }
  }

  let rpTrigger = null;
  function isFocusVis(el) {
    return !!el && el.isConnected && (el.offsetParent !== null || el.getClientRects().length > 0)
      && (!el.checkVisibility || el.checkVisibility());
  }
  function restoreReplanFocus() {
    const t = rpTrigger;
    rpTrigger = null;
    if (isFocusVis(t)) {
      t.focus();
      return;
    }
    // Sau endReplan(), renderLeftRail() thay nút .rescue-btn mới nếu vẫn còn việc quá hạn
    if (t && t.classList && t.classList.contains("rescue-btn")) {
      const fresh = document.querySelector("#overdueModule .rescue-btn");
      if (isFocusVis(fresh)) {
        fresh.focus();
        return;
      }
    }
    const ovPill = $("pillOverdue");
    if (isFocusVis(ovPill)) {
      ovPill.focus();
      return;
    }
    const agHead = document.querySelector("#agendaModule h2");
    if (isFocusVis(agHead)) {
      if (!agHead.hasAttribute("tabindex")) agHead.tabIndex = -1;
      agHead.focus();
    }
  }
  function openReplan(trigger) {
    if (ctrl.getState().readonly || rpDlg.open) return;
    rp.queue = ctrl.beginReplan();
    rp.idx = 0;
    if (!rp.queue.length) { ctrl.endReplan(); return; }
    rpTrigger = trigger instanceof HTMLElement
      ? trigger
      : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (trigger && trigger.blur) trigger.blur();
    renderReplan(false);
    rpDlg.showModal();
    const first = $("replanBody").querySelector(".rp-opt");
    if (first) first.focus();
  }
  $("replanClose").addEventListener("click", () => rpDlg.close());
  rpDlg.addEventListener("close", () => {
    ctrl.endReplan();
    restoreReplanFocus();
  });
  rpDlg.addEventListener("keydown", e => {
    if (e.target.matches && e.target.matches("input, textarea, select")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 4) {
      const btn = $("replanBody").querySelectorAll(".rp-opt")[n - 1];
      if (btn) { e.preventDefault(); btn.click(); }
    }
  });

  // ---- Cài đặt PWA: prompt của Chromium hoặc hướng dẫn thủ công trên iOS ----
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let installPrompt = null;
  function syncInstallUI() {
    const show = !isStandalone() && (!!installPrompt || isIOS);
    $("btnInstall").hidden = !show;
    $("mobBtnInstall").hidden = !show;
  }
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    installPrompt = e;
    syncInstallUI();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    syncInstallUI();
    ctrl.say("Đã cài Lịch Deadline. Mở từ biểu tượng ứng dụng để dùng như app.");
  });
  async function startInstall(trigger) {
    closeTools(false);
    if (installPrompt) {
      const p = installPrompt;
      installPrompt = null;
      p.prompt();
      try { await p.userChoice; } catch { /* bỏ qua */ }
      syncInstallUI();
      return;
    }
    captureFocus();
    $("installDialog").showModal();
    if (trigger) trigger.blur();
  }
  $("btnInstall").addEventListener("click", e => startInstall(e.currentTarget));
  $("mobBtnInstall").addEventListener("click", e => startInstall(e.currentTarget));
  $("installDialog").addEventListener("close", restoreDialogFocus);
  syncInstallUI();

  // ---- Mở từ shortcut (?action=new|today) hoặc từ menu Chia sẻ của Android (share_target: title/text/url) ----
  function handleLaunchParams() {
    const q = new URLSearchParams(location.search);
    const action = q.get("action");
    const sharedText = [q.get("title"), q.get("text"), q.get("url")].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
    if (!action && !sharedText) return;
    history.replaceState(null, "", location.pathname + location.hash);
    if (ctrl.getState().readonly) return;
    if (action === "today") {
      mobTab = "cal";
      ctrl.goToday();
      return;
    }
    if (sharedText) addDraft.title = sharedText.slice(0, DL.TITLE_MAX);
    render();
    focusAdd();
  }

  // ---- Khởi động PWA ----
  ctrl.init().then(handleLaunchParams);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
  }
})();
