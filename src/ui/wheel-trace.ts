// Opt-in measurement log for desktop trackpad month paging. Enabled only by
// `?wheeltrace` in the URL; otherwise createWheelTrace() returns null and the
// calendar does no extra work. Never changes how the detector decides.

type Entry = Record<string, unknown> & { type: string; t: number };

export interface WheelTrace {
  log(type: string, fields?: Record<string, unknown>, t?: number): void;
  /** Detector internals, read without changing MonthWheelBurst. */
  snap(burst: object): Record<string, unknown>;
}

const QUIET_MS = 300; // Same silence that ends a burst in MonthWheelBurst.
const MAX_ENTRIES = 50000;
const round = (n: number): number => Math.round(n * 10) / 10;

export function createWheelTrace(): WheelTrace | null {
  if (typeof location === "undefined" || !new URLSearchParams(location.search).has("wheeltrace")) return null;

  const entries: Entry[] = [];
  let label = "";
  let badgeCount: HTMLElement | null = null;
  let badgeLabel: HTMLElement | null = null;

  function log(type: string, fields: Record<string, unknown> = {}, t = performance.now()): void {
    entries.push({ type, t: round(t), label, ...fields });
    if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);
    if (badgeCount) badgeCount.textContent = String(entries.filter((e) => e.type === "wheel").length);
  }

  function snap(burst: object): Record<string, unknown> {
    const b = burst as Record<string, number | string | boolean>;
    const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? round(v) : null);
    return {
      phase: b.phase,
      travel: num(b.travel),
      cand: num(b.candidate),
      floor: num(b.confirmationFloor),
      lowSince: num(b.lowSince),
      peak: num(b.peak),
      lastDx: num(b.lastDx),
      flat: b.flatEpochs,
      dip: b.sharpDip,
    };
  }

  function mark(next: string): void {
    label = next;
    log("mark", { name: next });
    if (badgeLabel) badgeLabel.textContent = next || "—";
  }

  // One row per burst (bursts split at 300 ms of silence), so the console
  // shows at a glance where a second swipe was lost.
  function summary(): Record<string, unknown>[] {
    const rows: Record<string, unknown>[] = [];
    let row: Record<string, unknown> | null = null;
    let lastWheel = -Infinity;
    for (const e of entries) {
      if (e.type === "wheel") {
        if (!row || e.t - lastWheel >= QUIET_MS) {
          row = { label: e.label, start: e.t, packets: 0, commits: 0, native: 0, tailUnpainted: 0, candidates: 0,
            maxGap: 0, maxRenderMs: 0, cancelableFlips: 0 };
          rows.push(row);
        } else row.maxGap = Math.max(row.maxGap as number, round(e.t - lastWheel));
        lastWheel = e.t;
        row.packets = (row.packets as number) + 1;
        if (e.after === "native") row.native = (row.native as number) + 1;
        if (e.out === "tail") row.tailUnpainted = (row.tailUnpainted as number) + 1;
        if (e.candAfter && !e.cand) row.candidates = (row.candidates as number) + 1;
        if (e.flip) row.cancelableFlips = (row.cancelableFlips as number) + 1;
        if (e.step) row.commits = (row.commits as number) + 1;
      } else if (row && e.type === "commit") {
        row.maxRenderMs = Math.max(row.maxRenderMs as number, e.renderMs as number);
      }
    }
    return rows.map((r) => ({ ...r, start: round(r.start as number) }));
  }

  function payload(): string {
    return JSON.stringify({
      ua: navigator.userAgent,
      dpr: devicePixelRatio,
      viewport: [innerWidth, innerHeight],
      at: new Date().toISOString(),
      entries,
    });
  }

  function download(): void {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([payload()], { type: "application/json" }));
    a.download = `wheeltrace-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function clear(): void {
    entries.length = 0;
    log("clear");
  }

  const api = {
    entries,
    mark,
    summary: () => { const rows = summary(); console.table(rows); return rows; },
    copy: () => navigator.clipboard.writeText(payload()).then(() => "đã chép JSON"),
    download,
    clear,
  };
  (window as unknown as { __wheelTrace: typeof api }).__wheelTrace = api;

  function badge(): void {
    const box = document.createElement("div");
    box.setAttribute("data-wheeltrace", "");
    box.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2147483647;display:flex;gap:6px;align-items:center;" +
      "padding:6px 8px;border-radius:8px;background:rgba(20,20,20,.88);color:#fff;font:12px/1.2 ui-monospace,monospace;";
    const btn = (text: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.style.cssText = "font:inherit;color:inherit;background:rgba(255,255,255,.14);border:0;border-radius:5px;padding:3px 6px;cursor:pointer;";
      b.addEventListener("click", onClick);
      return b;
    };
    badgeCount = document.createElement("span");
    badgeCount.textContent = "0";
    badgeLabel = document.createElement("span");
    badgeLabel.textContent = "—";
    box.append("wheeltrace ", badgeCount, " · nhãn: ", badgeLabel,
      btn("A: cú mạnh", () => mark("A-cu-manh")),
      btn("B: hai cú nhanh", () => mark("B-hai-cu-nhanh")),
      btn("Tóm tắt", () => api.summary()),
      btn("Tải JSON", download),
      btn("Xóa", clear));
    document.body.append(box);
  }
  if (document.body) badge();
  else document.addEventListener("DOMContentLoaded", badge, { once: true });

  // Page-level context, passive so it never changes scrolling: every wheel the
  // page receives (including ones that never reach the grid) and native scrolls.
  const gridBox = (): DOMRect | null => document.querySelector(".month-viewport")?.getBoundingClientRect() ?? null;
  document.addEventListener("wheel", (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const r = gridBox();
    log("docWheel", {
      dx: round(e.deltaX), dy: round(e.deltaY), c: e.cancelable,
      inGrid: !!target?.closest(".month-viewport"),
      target: target ? target.tagName.toLowerCase() + (target.id ? "#" + target.id : "") +
        (typeof target.className === "string" && target.className ? "." + target.className.trim().split(/\s+/).join(".") : "") : null,
      x: round(e.clientX), y: round(e.clientY), scrollY: round(scrollY), scrollX: round(scrollX),
      grid: r ? [round(r.top), round(r.bottom), round(innerHeight)] : null,
    }, e.timeStamp);
  }, { capture: true, passive: true });
  let lastScroll = -Infinity;
  addEventListener("scroll", (e) => {
    if (e.timeStamp - lastScroll < 16) return; // About one entry per frame.
    lastScroll = e.timeStamp;
    log("scroll", { scrollY: round(scrollY), scrollX: round(scrollX) }, e.timeStamp);
  }, { capture: true, passive: true });

  console.info("[wheeltrace] bật. Dùng __wheelTrace.mark(nhãn), .summary(), .copy(), .download(), .clear()");
  return { log, snap };
}
