export type IconName =
  | "prev"
  | "next"
  | "plus"
  | "search"
  | "calendar"
  | "share"
  | "download"
  | "upload"
  | "import"
  | "undo"
  | "close"
  | "sliders"
  | "check"
  | "clock"
  | "tag"
  | "forward"
  | "pencil"
  | "trash"
  | "lock"
  | "more";

export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

export function $opt<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

type ElChild = Node | string | number | boolean | null | undefined | ElChild[];

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, unknown> = {},
  ...kids: ElChild[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [a, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (a === "class") node.className = String(v);
    else if (a === "text") node.textContent = String(v);
    else if (a === "value" && ("value" in node)) (node as HTMLInputElement | HTMLSelectElement).value = String(v);
    else if (a === "checked" && ("checked" in node)) (node as HTMLInputElement).checked = Boolean(v);
    else if (a === "selected" && ("selected" in node)) (node as HTMLOptionElement).selected = Boolean(v);
    else if (a.startsWith("on") && typeof v === "function") {
      node.addEventListener(a.slice(2), v as EventListener);
    } else {
      node.setAttribute(a, v === true ? "" : String(v));
    }
  }
  const appendFlat = (item: ElChild) => {
    if (Array.isArray(item)) {
      for (const sub of item) appendFlat(sub);
    } else if (item != null && item !== false && item !== true) {
      node.append(typeof item === "number" ? String(item) : item);
    }
  };
  for (const k of kids) appendFlat(k);
  return node;
}

const SVG_NS = "http://www.w3.org/2000/svg";

const ICON_PATHS: Record<IconName, string[]> = {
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
  lock: ["M7 10V7a5 5 0 0 1 10 0v3", "M5 10h14v11H5z", "M12 14v3"],
  more: ["M5 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z", "M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z", "M19 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z"],
};

export function svgIcon(name: IconName, size = 16): SVGSVGElement {
  const s = document.createElementNS(SVG_NS, "svg");
  s.setAttribute("width", String(size));
  s.setAttribute("height", String(size));
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "2");
  s.setAttribute("stroke-linecap", "round");
  s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("aria-hidden", "true");
  for (const d of ICON_PATHS[name] || []) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    s.append(p);
  }
  return s;
}

function pathIcon(paths: string[], size: number): SVGSVGElement {
  const s = document.createElementNS(SVG_NS, "svg");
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
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    s.append(p);
  }
  return s;
}

export const warnIcon = (size = 12): SVGSVGElement =>
  pathIcon(["M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z", "M12 9v4", "M12 17h.01"], size);

export const chevronIcon = (size = 14): SVGSVGElement =>
  pathIcon(["M6 9l6 6 6-6"], size);

export const listIcon = (size = 16): SVGSVGElement =>
  pathIcon(["M8 6h13", "M8 12h13", "M8 18h13", "M3 6h.01", "M3 12h.01", "M3 18h.01"], size);

export const eyeIcon = (size = 16): SVGSVGElement =>
  pathIcon(["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"], size);

export const mqCompact = window.matchMedia("(max-width: 959.98px)");
export const isMobile = (): boolean => mqCompact.matches;

let lastFocus: HTMLElement | null = null;
let lastFocusSelector: string | null = null;
let refocus: string[] | null = null;

export function getRefocus(): string[] | null {
  return refocus;
}

export function setRefocus(list: string[] | null): void {
  refocus = list;
}

export function captureFocus(): void {
  const a = document.activeElement;
  lastFocus = a instanceof HTMLElement && a !== document.body && a !== document.documentElement ? a : null;
  lastFocusSelector = focusKey(lastFocus);
}
export function isFocusVis(node: Element | null): boolean {
  if (!(node instanceof HTMLElement)) return false;
  return (
    node.isConnected &&
    (node.offsetParent !== null || node.getClientRects().length > 0) &&
    (!node.checkVisibility || node.checkVisibility())
  );
}

export function restoreDialogFocus(): void {
  const target = lastFocus?.isConnected ? lastFocus : lastFocusSelector ? document.querySelector<HTMLElement>(lastFocusSelector) : null;
  lastFocus = null;
  lastFocusSelector = null;
  if (target && target.isConnected && target.getClientRects().length > 0) {
    target.focus();
    return;
  }
  for (const sel of ["#toolsSummary", "#btnNew", "#dockTools"]) {
    const node = document.querySelector<HTMLElement>(sel);
    if (node && node.getClientRects().length > 0) {
      node.focus();
      return;
    }
  }
}

export function focusKey(node: Element | null): string | null {
  if (!node || node === document.body || !node.isConnected) return null;
  const esc = (s: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s);
  const parts: string[] = [];
  let cur: Element | null = node;
  while (cur && cur !== document.body) {
    if (cur.id) {
      parts.unshift("#" + esc(cur.id));
      return parts.join(" > ");
    }
    const htmlCur = cur as HTMLElement;
    if (htmlCur.dataset && htmlCur.dataset.k && (cur.classList.contains("cell") || cur.classList.contains("ycell"))) {
      parts.unshift(
        (cur.classList.contains("ycell") ? "#yearGrid .ycell" : "#grid .cell") +
          '[data-k="' + esc(htmlCur.dataset.k) + '"]'
      );
      return parts.join(" > ");
    }
    if (cur.matches && cur.matches("li.ditem[data-id]")) {
      const ul = cur.closest("ul.dlist[data-where]") as HTMLElement | null;
      parts.unshift(
        (ul ? 'ul.dlist[data-where="' + esc(ul.dataset.where || "") + '"] > ' : "") +
          'li.ditem[data-id="' + esc(htmlCur.dataset.id || "") + '"]'
      );
      return parts.join(" > ");
    }
    const parent: Element | null = cur.parentElement;
    if (!parent) return null;
    parts.unshift(cur.tagName.toLowerCase() + ":nth-child(" + ([...parent.children].indexOf(cur) + 1) + ")");
    cur = parent;
  }
  return null;
}

export function restoreFocus(key: string | null): void {
  if (!key) return;
  const a = document.activeElement;
  if (a && a !== document.body && a.isConnected) return;
  let node: HTMLElement | null = null;
  try {
    node = document.querySelector<HTMLElement>(key);
  } catch {
    node = null;
  }
  if (node && node.getClientRects().length > 0) node.focus({ preventScroll: true });
}

export function applyFocus(): void {
  if (!refocus) return;
  const list = refocus;
  refocus = null;
  for (const s of list) {
    try {
      for (const node of document.querySelectorAll<HTMLElement>(s)) {
        if (node.matches(":disabled") || !isFocusVis(node)) continue;
        node.focus();
        if (document.activeElement === node) return;
      }
    } catch {
      continue;
    }
  }
}

export function mountStaticIcons(): void {
  document.querySelector(".cmd-search")?.prepend(svgIcon("search", 14));
  $("clearSearch").append(svgIcon("close", 13));
  $("toolsSummary").append(chevronIcon(14));
  $("btnNew").prepend(svgIcon("plus", 14));
  $("btnSyncNow").prepend(svgIcon("upload", 14));
  $("btnTags").prepend(svgIcon("tag", 14));
  $("btnRangeMode").replaceChildren(svgIcon("calendar", 14), el("span", { id: "rangeModeLbl", text: "Chọn khoảng" }));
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
  $("mobBtnSyncNow").prepend(svgIcon("upload", 16));
  $("mobBtnShare").prepend(svgIcon("share", 16));
  $("mobBtnExport").prepend(svgIcon("download", 16));
  $("mobBtnImport").prepend(svgIcon("import", 16));
  $("mobBtnExportIcs").prepend(svgIcon("calendar", 16));
  $("mobBtnInstall").prepend(svgIcon("plus", 16));
  $("mobBtnReadonly").replaceChildren(eyeIcon(16), el("span", { id: "mobReadonlyLbl", text: "Xem trước bản chia sẻ" }));
  $("qaTimeBtn").append(svgIcon("clock", 16));
  $("mobBtnTags").prepend(svgIcon("tag", 16));
  $("tagMgrClose").append(svgIcon("close", 16));
}

function isOutsideDialog(e: PointerEvent, dlg: HTMLDialogElement): boolean {
  const r = dlg.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export function initDialogLightDismissFallback(): void {
  for (const dlg of document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]')) {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) {
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          dlg.close();
        }
      }
    });
  }
}
