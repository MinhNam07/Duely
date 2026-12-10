import { addDays, countWeekdays, diff, fmt, overlapsRange, parse, shortDow, sortAgenda } from "../../shared/logic";
import { countWorkdays } from "../../shared/holidays-vn";
import { $, el, isMobile, svgIcon } from "./dom";
import { renderDenseRow } from "./task-row";
import type { UiContext } from "./ui-context";

const INCLUSIVE_KEY = "duely.range.inclusive";
const LIST_KEY = "duely.range.listOpen";

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === "1";
  } catch {
    return fallback;
  }
}
function writeFlag(key: string, v: boolean): void {
  try { localStorage.setItem(key, v ? "1" : "0"); } catch { /* chỉ trong phiên */ }
}

let inclusive = readFlag(INCLUSIVE_KEY, false);
let listOpen = readFlag(LIST_KEY, true);
const slotDate = (k: string) => shortDow(k) + ", " + fmt(k).slice(0, 5);
const slotYear = (k: string) => String(parse(k).getFullYear());

function slot(
  ctx: UiContext,
  edge: "start" | "end",
  value: string | null,
  waiting: boolean,
  canPick: boolean,
): HTMLButtonElement {
  const label = edge === "start" ? "Từ" : "Đến";
  const btn = el(
    "button",
    {
      type: "button",
      class: "rt-slot",
      "data-edge": edge,
      "data-waiting": waiting ? "1" : "0",
      "aria-label": value ? label + " " + fmt(value) + (canPick ? ". Bấm để chọn lại" : "")
        : label + (waiting ? ": đang chờ chọn ngày trên lịch" : ": chưa chọn"),
      disabled: !canPick,
      onclick: () => {
        ctx.ctrl.pickRangeEdge(edge);
        const grid = $(ctx.ctrl.getState().calView === "year" ? "yearGrid" : "grid");
        grid.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
      },
    },
    el("span", { class: "rt-slot-lbl", text: label }),
    el("span", { class: "rt-slot-val", text: value ? slotDate(value) : "Chọn ngày…" }),
    value ? el("span", { class: "rt-slot-yr", text: slotYear(value) }) : null,
  );
  return btn;
}

function updateSummary(summary: HTMLElement, range: [string, string] | null, hint: string): void {
  summary.classList.toggle("is-hint", !range);
  if (!range) {
    summary.replaceChildren(el("span", { class: "rt-meta", text: hint }));
    return;
  }
  const [start, end] = range;
  const n = diff(start, end) + Number(inclusive);
  const weeks = Math.floor(n / 7), days = n % 7;
  const from = inclusive ? start : addDays(start, 1);
  const work = countWeekdays(from, end);
  const workVn = countWorkdays(from, end);
  const prefix = weeks ? `${weeks} tuần${days ? ` ${days} ngày` : ""} · ` : "";
  const extra = workVn !== work ? `, ${workVn} ngày nếu trừ lễ` : "";
  summary.replaceChildren(
    el("strong", { class: "rt-count" }, String(n), el("span", { text: " ngày" })),
    el("span", { class: "rt-meta", text: prefix + work + " ngày làm việc" + extra }),
  );
}

export function renderRangeTray(ctx: UiContext): void {
  const tray = $("rangeTray");
  const s = ctx.ctrl.getState();
  const committed = ctx.ctrl.range();
  const r = s.preview ?? committed;
  const active = !!r || s.rangeMode;
  tray.hidden = !active;
  $("calCenter").classList.toggle("has-range", active);
  if (!active) {
    tray.replaceChildren();
    return;
  }
  const canPick = !!committed && !s.preview && !s.awaitEnd;
  const waitEdge = r ? null : s.awaitEnd ? (s.edgePick?.edge ?? "end") : "start";
  const startVal = r?.[0] ?? (s.awaitEnd && waitEdge === "end" ? s.sel : null);
  const endVal = r?.[1] ?? (s.awaitEnd && waitEdge === "start" ? s.sel : null);
  const slots = el(
    "div",
    { class: "rt-slots" },
    slot(ctx, "start", startVal, waitEdge === "start", canPick),
    el("span", { class: "rt-arrow", "aria-hidden": "true" }, svgIcon("forward", 14)),
    slot(ctx, "end", endVal, waitEdge === "end", canPick),
  );

  let main = tray.querySelector<HTMLElement>(".rt-main");
  const summary = main?.querySelector<HTMLElement>(".rt-sum") ?? el("div", { class: "rt-sum", role: "status", "aria-live": "polite" });
  const hint = s.edgePick?.edge === "start" ? "Bấm ngày bắt đầu mới trên lịch." : s.awaitEnd
    ? "Bấm ngày cuối trên lịch." : "Bấm ngày đầu trên lịch, rồi ngày cuối.";
  updateSummary(summary, r, hint);

  const toggle = canPick
    ? el(
        "label",
        { class: "rt-incl" },
        el("input", {
          type: "checkbox",
          checked: inclusive ? true : null,
          onchange: (e: Event) => {
            inclusive = (e.target as HTMLInputElement).checked;
            writeFlag(INCLUSIVE_KEY, inclusive);
            updateSummary(summary, r, hint);
          },
        }),
        el("span", { text: "Tính cả hai đầu" }),
      )
    : null;

  const actions = el(
    "div",
    { class: "rt-actions" },
    r && canPick && !s.readonly
      ? el(
          "button",
          { type: "button", class: "cbtn cbtn-pri rt-create", onclick: () => ctx.actions.openQuickAdd(false, r) },
          svgIcon("plus", 14),
          el("span", { text: "Tạo việc cho khoảng" }),
        )
      : null,
    el(
      "button",
      {
        type: "button",
        class: "rt-close",
        "aria-label": r ? "Bỏ chọn khoảng" : "Hủy chọn khoảng",
        title: (r ? "Bỏ chọn khoảng" : "Hủy") + " (Esc)",
        onclick: () => { ctx.ctrl.clearRange(); $("btnRangeMode").focus(); },
      },
      svgIcon("close", 16),
    ),
  );

  if (!main) {
    main = el("div", { class: "rt-main" }, summary);
    tray.append(main);
  }
  for (const child of Array.from(main.children)) if (child !== summary) child.remove();
  main.prepend(slots);
  if (toggle) main.append(toggle);
  main.append(actions);

  let listEl: HTMLElement | null = null;
  if (r && canPick) {
    const items = sortAgenda(s.data.filter((it) => overlapsRange(it, r[0], r[1])));
    if (items.length) {
      const det = el(
        "details",
        { class: "rt-list", open: listOpen ? true : null },
        el("summary", {}, el("span", { text: items.length + " việc trong khoảng" })),
        el("ul", { class: "dlist", "data-where": "range" }, items.map((it) => renderDenseRow(ctx, it, "range", true))),
      ) as HTMLDetailsElement;
      det.addEventListener("toggle", () => {
        if (!det.isConnected) return;
        listOpen = det.open;
        writeFlag(LIST_KEY, listOpen);
      });
      listEl = det;
    } else {
      listEl = el("p", { class: "rt-empty", text: "Chưa có việc nào trong khoảng này." });
    }
  }

  main.nextElementSibling?.remove();
  if (listEl) tray.append(listEl);
}

export async function openShareDialog(ctx: UiContext, trigger: HTMLElement): Promise<void> {
  const dlg = $<HTMLDialogElement>("shareDialog");
  const link = await ctx.ctrl.generateShareLink();
  if (!link || dlg.open) return;
  const body = $("shareBody");
  let copyTimer: number | undefined;
  let attempt = 0;
  const inp = el("input", { type: "text", id: "shareLinkInput", readonly: true, value: link, "aria-label": "Link chia sẻ chỉ xem" });
  inp.addEventListener("focus", () => inp.select());
  const copyBtn = el("button", {
    type: "button",
    class: "cbtn cbtn-pri",
    text: "Chép link",
    onclick: async () => {
      const current = ++attempt;
      window.clearTimeout(copyTimer);
      copyBtn.textContent = "Chép link";
      inp.focus();
      inp.select();
      const copied = await ctx.ctrl.copyText(link);
      if (current !== attempt || !dlg.open) return;
      if (!copied) {
        inp.focus();
        inp.select();
        return;
      }
      copyBtn.textContent = "Đã chép";
      copyTimer = window.setTimeout(() => { copyBtn.textContent = "Chép link"; }, 1600);
    },
  });
  let note: HTMLElement | null = null;
  if (location.protocol === "file:") {
    note = el("p", { class: "share-note warn", text: "Đang mở file cục bộ: link chỉ dùng được trên máy này. Hãy host app hoặc dùng Xuất JSON để gửi máy khác." });
  } else if (link.length > 8000) {
    note = el("p", { class: "share-note warn", text: "Link khá dài (" + link.length + " ký tự), một số app nhắn tin có thể cắt mất." });
  }
  body.replaceChildren(
    el("div", { class: "share-row" },
      inp,
      copyBtn,
      typeof navigator.share === "function"
        ? el("button", { type: "button", class: "cbtn", text: "Gửi qua app", onclick: () => navigator.share({ title: "Duely", url: inp.value }).catch(() => {}) })
        : null,
    ),
    note ?? "",
  );
  dlg.addEventListener("close", () => {
    ++attempt;
    window.clearTimeout(copyTimer);
    body.replaceChildren();
    if (isMobile()) {
      ctx.drafts.mobTab = "tools";
      ctx.actions.render();
      (trigger.id === "mobBtnShare" ? trigger : $("mobBtnShare")).focus();
    } else {
      $<HTMLDetailsElement>("toolsPop").open = true;
      (trigger.id === "btnShare" ? trigger : $("btnShare")).focus();
    }
  }, { once: true });
  dlg.showModal();
  inp.focus();
  inp.select();
}
