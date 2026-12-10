import { clampPointToRect, getEdgeDir, MONTH_WHEEL_SETTLE_MS, MonthWheelBurst, shouldCommitSwipe, wheelPixels } from "./gesture";
import {
  addDays,
  allTags,
  dayInfo,
  fmtDM,
  isOverdue,
  key,
  longFmt,
  pad,
  parse,
  sortDay,
  spanInfo,
  tagKey,
} from "../../shared/logic";
import type { ControllerState } from "./state";
import { $, chevronIcon, el, isMobile, mqCompact, setRefocus, svgIcon, warnIcon } from "./dom";
import type { UiContext } from "./ui-context";
import { createWheelTrace } from "./wheel-trace";
import { openDayDetail } from "./sidebar";
import { dayHolidayView, holidayAria } from "./holiday-view";
import { holidaysOf, isOffDay } from "../../shared/holidays-vn";

function dayTitles(list: ReturnType<typeof sortDay>): string {
  const titles: string[] = [];
  for (const item of list) {
    const text = item.title.trim();
    if (text) titles.push(text);
    if (titles.length === 3) break;
  }
  return titles.length ? ": " + titles.join(", ") : "";
}

function handleDayClick(ctx: UiContext, k: string, e: MouseEvent): void {
  const range = ctx.ctrl.range();
  const s = ctx.ctrl.getState();
  if (!e.shiftKey && !s.rangeMode && s.detailAfterEdge) {
    openDayDetail(ctx, k);
    return;
  }
  if (!e.shiftKey && range) {
    if (k < range[0] || k > range[1]) ctx.ctrl.clearRange();
    else if (!ctx.ctrl.getState().readonly) ctx.actions.openQuickAdd(false, range);
    return;
  }
  if (s.rangeMode || e.shiftKey) ctx.ctrl.select(k, e.shiftKey);
  else openDayDetail(ctx, k);
}

export function renderYearGrid(ctx: UiContext, s: ControllerState, r: [string, string] | null): void {
  const yg = $("yearGrid");
  yg.classList.toggle("is-range-mode", s.rangeMode);
  const stats = ctx.ctrl.monthStats(s.view.y);
  const yearPrefix = s.view.y + "-";
  const focusKey = s.sel.startsWith(yearPrefix)
    ? s.sel
    : s.T.startsWith(yearPrefix)
      ? s.T
      : yearPrefix + "01-01";
  const cards: HTMLElement[] = [];

  for (let m = 0; m < 12; m++) {
    const st = stats[m];
    const first = new Date(s.view.y, m, 1);
    const firstDow = (first.getDay() + 6) % 7;
    const totalDays = new Date(s.view.y, m + 1, 0).getDate();
    const cells: HTMLElement[] = [];
    for (let p = 0; p < firstDow; p++) {
      cells.push(el("span", { class: "ycell-pad", "aria-hidden": "true" }));
    }
    for (let day = 1; day <= totalDays; day++) {
      const k = s.view.y + "-" + pad(m + 1) + "-" + pad(day);
      const list = sortDay(ctx.ctrl.listOf(k));
      const info = dayInfo(list, s.T, s.NOW);
      const hasSpan = list.some((it) => !!it.startDate);
      const cls = ["ycell"];
      if (k === s.T) cls.push("today");
      if ((r ? k === r[0] || k === r[1] : k === s.sel)) cls.push("sel");
      if (r && k >= r[0] && k <= r[1]) cls.push("rng");
      if (r && k === r[0]) cls.push("rng-start");
      if (r && k === r[1]) cls.push("rng-end");
      if (list.length) cls.push("has-items");
      if (hasSpan) cls.push("has-span");
      if (info.overdue) cls.push("has-ov");
      if (isOffDay(k)) cls.push("hol-off");
      const hol = holidaysOf(k)[0];

      cells.push(
        el(
          "button",
          {
            type: "button",
            class: cls.join(" "),
            "data-k": k,
            tabindex: k === focusKey ? "0" : "-1",
            "aria-label":
              longFmt(k) +
              holidayAria(k) +
              (info.total ? ", " + info.total + " mục" + dayTitles(list) : "") +
              (info.overdue ? ", " + info.overdue + " quá hạn" : ""),
            title: hol ? hol.name : false,
            "aria-pressed": (r ? k === r[0] || k === r[1] : k === s.sel) ? "true" : "false",
            "aria-current": k === s.T ? "date" : false,
            onclick: (e: MouseEvent) => handleDayClick(ctx, k, e),
          },
          el("span", { class: "ynum", text: String(day) }),
          list.length
            ? el(
                "span",
                { class: "ydots", "aria-hidden": "true" },
                list.slice(0, 3).map((it) =>
                  el("span", {
                    class:
                      "ydot" +
                      (it.done ? " done" : isOverdue(it, s.T, s.NOW) ? " ov" : "") +
                      (it.startDate ? " span" : ""),
                    style: ctx.tagVarsStyle(it.tag),
                  }),
                ),
              )
            : null,
        ),
      );
    }

    cards.push(
      el(
        "section",
        { class: "ymonth" + (st.hasToday ? " is-current" : ""), "data-m": String(m) },
        el(
          "div",
          { class: "ymonth-hd" },
          el(
            "button",
            {
              type: "button",
              class: "ymonth-btn",
              title: "Mở Tháng " + (m + 1) + ", " + s.view.y,
              onclick: () => ctx.ctrl.jumpMonth(s.view.y, m),
            },
            el("span", { text: "Tháng " + (m + 1) }),
            st.hasToday ? el("span", { class: "mb-now", title: "Tháng hiện tại" }) : null,
          ),
          el(
            "span",
            { class: "ymonth-meta" },
            st.overdue ? el("span", { class: "c-ov", text: "!" + st.overdue }) : null,
            st.total ? el("span", { text: st.total + " việc" }) : null,
          ),
        ),
        el(
          "div",
          { class: "ydows", "aria-hidden": "true" },
          ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => el("span", { text: d })),
        ),
        el("div", { class: "ydays" }, cells),
      ),
    );
  }
  yg.replaceChildren(...cards);
}

// renderGrid can run independently of input (e.g. sync or a clock tick).
// Invalidate before replacing real cells, without resetting the wheel tail lock.
const invalidateMonthWheel = new WeakMap<UiContext, () => void>();

function renderMonthCells(
  ctx: UiContext, s: ControllerState, r: [string, string] | null,
  grid: HTMLElement, view: ControllerState["view"], interactive: boolean,
): void {
  const first = new Date(view.y, view.m, 1);
  const totalDays = new Date(view.y, view.m + 1, 0).getDate();
  const firstDow = (first.getDay() + 6) % 7;
  const rows = Math.ceil((firstDow + totalDays) / 7);
  const cellCount = rows * 7;
  const startKey = key(new Date(view.y, view.m, 1 - firstDow));

  const keys: string[] = [];
  for (let i = 0; i < cellCount; i++) keys.push(addDays(startKey, i));

  let fKey = keys[0];
  if (keys.includes(s.sel)) fKey = s.sel;
  else if (keys.includes(s.T)) fKey = s.T;
  else {
    const firstOfMonth = key(first);
    if (keys.includes(firstOfMonth)) fKey = firstOfMonth;
  }

  if (interactive) grid.classList.toggle("is-range-mode", s.rangeMode);
  grid.replaceChildren();

  for (const k of keys) {
    const d = parse(k);
    const list = sortDay(ctx.ctrl.listOf(k));
    const info = dayInfo(list, s.T, s.NOW);
    const hv = dayHolidayView(k);

    const cls = [interactive ? "cell" : "month-face"];
    if (hv.offday) cls.push("hol-off");
    if (d.getMonth() !== view.m) cls.push("other");
    if (k === s.T) cls.push("today");
    if ((r ? k === r[0] || k === r[1] : k === s.sel)) cls.push("sel");
    if (r && k >= r[0] && k <= r[1]) cls.push("rng");
    if (r && k === r[0]) cls.push("rng-start");
    if (r && k === r[1]) cls.push("rng-end");

    const rowEls = list.slice(0, 3).map((it, index) => {
      const ov = !it.done && isOverdue(it, s.T, s.NOW);
      const urg = it.priority === "urgent" && !it.done;
      const sp = it.startDate ? spanInfo(it, k) : null;
      const rc = ["c-row"];
      if (it.done) rc.push("done");
      else if (ov) rc.push("ov");
      if (urg) rc.push("urg");
      if (sp && sp.isSpan) rc.push("is-span", "is-span-" + sp.role);
      const spanTag =
        sp && sp.isSpan
          ? sp.role === "start"
            ? "BĐ"
            : sp.role === "end"
              ? "Hạn"
              : sp.dayIndex + "/" + sp.totalDays
          : "";
      return el(
        "span",
        { class: rc.join(" "), style: ctx.tagVarsStyle(it.tag) },
        ov ? warnIcon(11) : null,
        it.time ? el("span", { class: "tm", text: it.time }) : null,
        el("span", { class: "tx", text: it.title }),
        spanTag ? el("span", { class: "c-span-idx", text: spanTag }) : null,
        urg ? el("span", { class: "gp", text: "Gấp" }) : null,
        ov && it.tag ? el("span", { class: "tdot" }) : null,
        index === 0 && list.length > 1 ? el("span", { class: "c-row-more", text: "+" + (list.length - 1) }) : null,
      );
    });

    grid.append(
      el(
        interactive ? "button" : "div",
        interactive ? {
          type: "button",
          class: cls.join(" "),
          "data-k": k,
          tabindex: k === fKey ? "0" : "-1",
          "aria-label":
            longFmt(k) +
            hv.aria +
            (info.total ? ", " + info.total + " mục" + dayTitles(list) : "") +
            (info.overdue ? ", " + info.overdue + " quá hạn" : "") +
            (!s.readonly && k === s.sel ? ", bấm N để thêm việc" : ""),
          "aria-pressed": (r ? k === r[0] || k === r[1] : k === s.sel) ? "true" : "false",
          "aria-current": k === s.T ? "date" : false,
          onclick: (e: MouseEvent) => handleDayClick(ctx, k, e),
        } : { class: cls.join(" ") },
        el(
          "span",
          { class: "c-head" },
          el("span", { class: "c-num", text: d.getDate() }),
          el(
            "span",
            { class: "c-head-end" },
            info.overdue
              ? el("span", { class: "c-ov" }, "!", el("span", { class: "c-ov-n", text: info.overdue > 9 ? "9+" : String(info.overdue) }))
              : null,
            interactive && !s.readonly
              ? el(
                  "span",
                  {
                    class: "c-add",
                    "aria-hidden": "true",
                    "data-no-drag": "true",
                    title: "Thêm vào " + fmtDM(k),
                    onclick: (e: Event) => {
                      e.stopPropagation();
                      const range = ctx.ctrl.range();
                      if (range) {
                        if (k < range[0] || k > range[1]) ctx.ctrl.clearRange();
                        else ctx.actions.openQuickAdd(false, range);
                      } else {
                        ctx.ctrl.gotoDate(k);
                        ctx.actions.focusAdd();
                      }
                    },
                  },
                  svgIcon("plus", 12),
                )
              : null,
          ),
        ),
        list.length
          ? el(
              "span",
              { class: "c-rows", "aria-hidden": "true" },
              rowEls,
              list.length > 3 ? el("span", { class: "c-more", text: "+" + (list.length - 3) + " mục khác" }) : null,
            )
          : null,
        list.length
          ? el(
              "span",
              { class: "c-dots", "aria-hidden": "true" },
              list.slice(0, 3).map((it) =>
                el("span", {
                  class: "cd" + (it.done ? " done" : isOverdue(it, s.T, s.NOW) ? " ov" : ""),
                  style: ctx.tagVarsStyle(it.tag),
                }),
              ),
              list.length > 3 ? el("span", { class: "cd-more", text: "+" + (list.length - 3) }) : null,
            )
          : null,
        el(
          "span",
          { class: "c-foot", "aria-hidden": "true" },
          hv.foot
            ? el(
                "span",
                { class: "c-hol c-hol-" + hv.foot.kind },
                el("span", { class: "c-hol-full", text: hv.foot.name }),
                el("span", { class: "c-hol-short", text: hv.foot.short }),
              )
            : null,
          el(
            "span",
            {
              // Mùng 1 hiển thị "1/M" (có dấu /), rằm là "15": tô khác màu nhau.
              class:
                "c-lunar" +
                (hv.lunar.accent ? (hv.lunar.text.includes("/") ? " is-accent is-new" : " is-accent is-full") : ""),
            },
            hv.lunar.text,
            hv.lunar.leap ? el("span", { class: "c-lunar-leap", text: "N" }) : null,
          ),
        ),
      ),
    );
  }
}

export function renderGrid(ctx: UiContext): void {
  invalidateMonthWheel.get(ctx)?.();
  const s = ctx.ctrl.getState();
  const r = s.preview ?? ctx.ctrl.range();
  const isYear = s.calView === "year";
  const dowsEl = document.querySelector<HTMLElement>(".cal-dows");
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
    const yearCount = s.data.filter((it) => it.date.startsWith(yearPrefix)).length;
    $("calModCount").textContent = isMobile()
      ? yearCount + " việc trong năm" + (s.rangeMode ? "" : " · vuốt để đổi")
      : yearCount + " việc trong năm";
    if (ctx.actions.isMonthPickerOpen()) ctx.actions.renderMonthPicker();
    renderYearGrid(ctx, s, r);
  } else {
    const prevDate = new Date(s.view.y, s.view.m - 1, 1);
    const nextDate = new Date(s.view.y, s.view.m + 1, 1);
    calPrevBtn.replaceChildren(svgIcon("prev", 14), el("span", { text: "T" + (prevDate.getMonth() + 1) }));
    calPrevBtn.setAttribute(
      "aria-label",
      "Tháng trước: Tháng " + (prevDate.getMonth() + 1) + ", " + prevDate.getFullYear(),
    );
    mpBtn.replaceChildren(
      el("span", { text: "Tháng " + (s.view.m + 1) + ", " + s.view.y }),
      chevronIcon(14),
    );
    mpBtn.setAttribute(
      "aria-label",
      "Chọn tháng và năm, đang xem Tháng " + (s.view.m + 1) + " năm " + s.view.y,
    );
    calNextBtn.replaceChildren(el("span", { text: "T" + (nextDate.getMonth() + 1) }), svgIcon("next", 14));
    calNextBtn.setAttribute(
      "aria-label",
      "Tháng sau: Tháng " + (nextDate.getMonth() + 1) + ", " + nextDate.getFullYear(),
    );
    const monthPrefix = s.view.y + "-" + pad(s.view.m + 1);
    const monthCount = s.data.filter((it) => it.date.startsWith(monthPrefix)).length;
    $("calModCount").textContent = isMobile()
      ? monthCount + " việc trong tháng" + (s.rangeMode ? "" : " · vuốt để đổi")
      : monthCount + " việc trong tháng";
    if (ctx.actions.isMonthPickerOpen()) ctx.actions.renderMonthPicker();

    renderMonthCells(ctx, s, r, $("grid"), s.view, true);
  }

  const tags = ctx.dedupeTagsByKey(allTags(s.data));
  const legendBtns = tags.map((t) =>
    el(
      "button",
      {
        type: "button",
        class: "lg-btn",
        style: ctx.tagVarsStyle(t),
        "aria-pressed": tagKey(s.agendaTag) === tagKey(t) ? "true" : "false",
        title: "Lọc danh sách việc theo #" + t,
        onclick: () => {
          const next = tagKey(s.agendaTag) === tagKey(t) ? "" : t;
          if (next && isMobile()) ctx.drafts.mobTab = "agenda";
          ctx.actions.revealPanel("list");
          ctx.ctrl.setAgendaTag(next);
        },
      },
      el("span", { class: "lg-dot" }),
      t,
    ),
  );
  const legendEl = el("div", { class: "legend", role: "group", "aria-label": "Chú giải loại deadline" }, legendBtns);

  if (!legendBtns.length) legendEl.append(el("span", {
    class: "foot-hint", text: "Mẹo: kéo qua các ngày hoặc Shift + bấm để xem khoảng ngày.",
  }));
  $("calFoot").replaceChildren(legendEl);
}

export function renderMonthsStrip(ctx: UiContext): void {
  const s = ctx.ctrl.getState();
  if (s.calView === "year") return;
  const stats = ctx.ctrl.monthStats(s.view.y);
  $("yearHeading").textContent = "Mật độ năm " + s.view.y;
  const occupied = stats.filter(st => st.total > 0).length;
  $("yearSummary").textContent = occupied === 0 ? "Chưa có deadline trong năm" : occupied + "/12 tháng có deadline";
  const maxTotal = Math.max(1, ...stats.map((x) => x.total));
  $("mstripGrid").replaceChildren(
    ...stats.map((st) => {
      const pct = Math.round((st.total / maxTotal) * 100);
      return el(
        "button",
        {
          type: "button",
          class: "mblock",
          "aria-current": st.m === s.view.m ? "true" : "false",
          onclick: () => {
            const mob = isMobile();
            if (mob) ctx.drafts.mobTab = "cal";
            ctx.ctrl.jumpMonth(s.view.y, st.m);
            if (mob) window.scrollTo(0, 0);
          },
        },
        el(
          "div",
          { class: "mb-top" },
          el("span", {}, st.label, st.hasToday ? el("span", { class: "mb-now", title: "Có hôm nay" }) : null),
          st.overdue ? el("span", { class: "mb-ov", text: "!" + st.overdue }) : null,
        ),
        el("div", { class: "mb-bar" }, el("div", { class: "mb-fill", style: "width:" + pct + "%" })),
        st.total ? el("span", { class: "mb-cnt", text: st.total + " việc" }) : null,
      );
    }),
  );
}

export function createMonthPicker(ctx: UiContext) {
  const mpEl = $("monthPicker");
  const btnMonthPicker = $("btnMonthPicker");
  let pickerYear = new Date().getFullYear();

  const isMonthPickerOpen = () => !mpEl.hidden;

  function renderMonthPicker(): void {
    const s = ctx.ctrl.getState();
    const stats = ctx.ctrl.monthStats(pickerYear);
    $("mpYear").textContent = String(pickerYear);
    $("mpGrid").replaceChildren(
      ...stats.map((st) =>
        el(
          "button",
          {
            type: "button",
            class: "mp-m",
            "aria-pressed": pickerYear === s.view.y && st.m === s.view.m ? "true" : "false",
            "aria-label":
              "Tháng " + (st.m + 1) + " năm " + pickerYear + (st.total ? ", " + st.total + " việc" : ""),
            onclick: () => {
              ctx.ctrl.jumpMonth(pickerYear, st.m);
              closeMonthPicker(true);
            },
          },
          el("span", { text: st.label }),
          st.hasToday ? el("span", { class: "mb-now", title: "Tháng hiện tại" }) : null,
        ),
      ),
    );
  }

  function positionMonthPicker(): void {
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

  function openMonthPicker(): void {
    ctx.actions.closeTools(false);
    pickerYear = ctx.ctrl.getState().view.y;
    renderMonthPicker();
    mpEl.hidden = false;
    btnMonthPicker.setAttribute("aria-expanded", "true");
    positionMonthPicker();
    const cur = mpEl.querySelector<HTMLElement>('.mp-m[aria-pressed="true"]');
    if (cur) cur.focus();
    else $("mpPrevYear").focus();
  }

  function closeMonthPicker(restoreFocus = false): boolean {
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
  $("mpPrevYear").addEventListener("click", () => {
    pickerYear--;
    renderMonthPicker();
  });
  $("mpNextYear").addEventListener("click", () => {
    pickerYear++;
    renderMonthPicker();
  });
  $("mpGoCurrent").addEventListener("click", () => {
    ctx.actions.revealPanel("detail");
    ctx.ctrl.goToday();
    closeMonthPicker(true);
  });
  document.addEventListener("click", (e) => {
    const target = e.target as Node | null;
    if (isMonthPickerOpen() && target && !mpEl.contains(target) && !btnMonthPicker.contains(target)) {
      closeMonthPicker(false);
    }
  });

  return { isMonthPickerOpen, renderMonthPicker, closeMonthPicker };
}

function bindMonthWheel(ctx: UiContext, pointerActive: () => boolean): () => boolean {
  // Only the real grid participates in layout. Keep the existing stage free
  // for touch swipes, range edge hit testing, and the fixed weekday headings.
  const grid = $("grid");
  const track = el("div", { class: "month-track" });
  const viewport = el("div", { class: "month-viewport" }, track);
  grid.before(viewport);
  track.append(grid);

  const burst = new MonthWheelBurst();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer: number | undefined;
  let animation: Animation | null = null;
  let committing = false;
  let prepareTimer: number | undefined;
  let frame: number | undefined;
  let paintedOffset = 0;
  let origin = 0; // Only the display is rebased; burst.travel always starts fresh.
  let width = 0;
  let pages = new Map<number, HTMLElement>();
  let bridgeSide = 0;
  const trace = createWheelTrace();
  let traceDx = 0, traceDy = 0, traceStep = 0;
  let lastCancelable: boolean | null = null;

  function displayedX(): number {
    return animation ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 : paintedOffset;
  }
  function resetMotion(): void {
    window.clearTimeout(timer);
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    }
    origin = paintedOffset = 0;
    track.style.transform = "";
  }
  function pruneDistantPages(): void {
    for (const [side, page] of pages) if (Math.abs(side) > 1) {
      page.remove();
      pages.delete(side);
    }
  }
  function clear(): boolean {
    const shifted = displayedX() !== 0;
    trace?.log("clear", { shifted, phase: trace.snap(burst).phase });
    resetMotion();
    pruneDistantPages();
    burst.cancel();
    return shifted;
  }
  function eligible(s: ControllerState): boolean {
    return s.calView === "month" && !s.rangeMode && !s.preview && !isMobile() && !pointerActive()
      && !document.hidden && !ctx.actions.isMonthPickerOpen() && !document.querySelector("dialog[open]");
  }
  function pageShell(): HTMLElement {
    return el("div", { class: "month-preview", inert: true, "aria-hidden": "true" }, el("div", { class: "grid" }));
  }
  function ensurePage(s: ControllerState, side: number): void {
    if (side && !pages.has(side)) {
      const date = new Date(s.view.y, s.view.m + side, 1);
      // The wrapper fills a shorter month with surface; the inner grid keeps natural row height.
      const page = pageShell();
      const inner = page.firstElementChild as HTMLElement;
      page.style.left = `${side * 100}%`;
      renderMonthCells(ctx, s, ctx.ctrl.range(), inner, { y: date.getFullYear(), m: date.getMonth() }, false);
      pages.set(side, page);
      track.append(page);
    }
  }
  // Invalidation cancels queued builds as well as removing the old pair. A
  // render may also run synchronously inside our own committed month step.
  function refresh(): void {
    if (!committing) {
      trace?.log("refresh", { phase: trace.snap(burst).phase, animating: !!animation });
      clear();
      for (const page of pages.values()) page.remove();
      pages.clear();
      bridgeSide = 0;
    }
    window.clearTimeout(prepareTimer);
    prepareTimer = window.setTimeout(() => {
      const t0 = trace ? performance.now() : 0;
      const s = ctx.ctrl.getState();
      if (isMobile() || reduced.matches || s.calView !== "month" || s.rangeMode || s.preview) return;
      if (bridgeSide) {
        pages.get(bridgeSide)?.remove();
        pages.delete(bridgeSide);
        bridgeSide = 0;
      }
      ensurePage(s, -1);
      ensurePage(s, 1);
      trace?.log("prepare", { ms: Math.round((performance.now() - t0) * 10) / 10 }, t0);
      if (burst.tracking) queuePaint();
    }, 0);
  }
  function queuePaint(): void {
    if (frame !== undefined || reduced.matches || !pages.size) return;
    frame = requestAnimationFrame((rafAt) => {
      frame = undefined;
      const wanted = burst.offsetFrom(origin);
      let offset = wanted;
      if (offset && !pages.has(-Math.sign(offset))) offset = 0;
      if (offset !== paintedOffset) trace?.log("paint", { offset, wanted, missingPage: offset !== wanted }, rafAt);
      if (offset !== paintedOffset) {
        track.style.transform = `translateX(${offset}px)`;
        paintedOffset = offset;
      }
    });
  }
  function settleAt(x: number): void {
    resetMotion();
    if (reduced.matches || Math.abs(x) < 1) { pruneDistantPages(); return; }
    animation = track.animate([
      { transform: `translateX(${x}px)` }, { transform: "translateX(0px)" },
    ], { duration: 70 + 45 * Math.min(1, Math.abs(x) / width), easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" });
    const settling = animation;
    animation.onfinish = () => {
      if (animation !== settling) return;
      resetMotion();
      pruneDistantPages();
    };
  }
  function commit(step: number, offset: number): void {
    const x = offset + step * width;
    resetMotion();
    if (!reduced.matches) {
      // The new real grid replaces the arriving preview. Reuse its wrapper
      // for the outgoing cells, on the opposite side of the new origin.
      const oldPages = pages;
      pages = new Map();
      const outgoing = oldPages.get(step) ?? pageShell();
      oldPages.delete(step);
      outgoing.firstElementChild!.replaceChildren(...Array.from(grid.children));
      outgoing.style.left = `${-step * 100}%`;
      if (!outgoing.parentNode) track.append(outgoing);
      pages.set(-step, outgoing);
      bridgeSide = -step;
      // Two fast commits can leave part of an older page still on screen.
      for (const [side, page] of oldPages) {
        const rebased = side - step;
        if (rebased * x < 0 && Math.abs(rebased) <= Math.ceil(Math.abs(x) / width)) {
          page.style.left = `${rebased * 100}%`;
          pages.set(rebased, page);
        } else page.remove();
      }
    }
    committing = true;
    const t0 = trace ? performance.now() : 0;
    try { ctx.actions.stepMonth(step); } finally { committing = false; }
    trace?.log("commit", { step, from: offset, x, renderMs: Math.round((performance.now() - t0) * 10) / 10 }, t0);
    settleAt(x);
  }
  function settlePartial(): void {
    trace?.log("settlePartial", { painted: paintedOffset, eligible: eligible(ctx.ctrl.getState()) });
    if (!eligible(ctx.ctrl.getState())) { clear(); return; }
    burst.settle();
    settleAt(paintedOffset);
  }

  // Returns an outcome label only for the opt-in trace; behavior is unchanged.
  function handleWheel(event: WheelEvent): string {
    const s = ctx.ctrl.getState();
    const now = event.timeStamp;
    if (event.ctrlKey || event.buttons || event.defaultPrevented || !eligible(s)) {
      clear();
      burst.passThrough(now);
      return "blocked";
    }
    const mode = event.deltaMode; // Read units first (legacy wheel compatibility).
    if (!burst.tracking && !animation) width = viewport.clientWidth;
    const dx = wheelPixels(event.deltaX, mode, width);
    const dy = wheelPixels(event.deltaY, mode, mode === 2 ? viewport.clientHeight : 1);
    traceDx = dx;
    traceDy = dy;
    if (!dx && !dy) return "zero";
    if (!burst.sample(dx, dy, now, width, event.cancelable)) return "unowned";
    if (event.cancelable) event.preventDefault();
    if (!burst.tracking) return "tail"; // Claimed horizontal tail, not another page.
    if (animation) {
      const visible = displayedX();
      trace?.log("cutAnimation", { visible }, now);
      resetMotion();
      origin = paintedOffset = visible;
      track.style.transform = `translateX(${visible}px)`;
    }
    const offset = burst.offsetFrom(origin);
    const step = burst.consumeStep();
    traceStep = step;
    if (step) { commit(step, offset); return "commit"; }
    queuePaint();
    window.clearTimeout(timer);
    timer = window.setTimeout(settlePartial, MONTH_WHEEL_SETTLE_MS);
    return "track";
  }

  viewport.addEventListener("wheel", (event) => {
    if (!trace) { handleWheel(event); return; }
    const before = trace.snap(burst);
    traceDx = traceDy = traceStep = 0;
    const out = handleWheel(event);
    const after = trace.snap(burst);
    trace.log("wheel", {
      dx: Math.round(traceDx * 10) / 10, dy: Math.round(traceDy * 10) / 10, mode: event.deltaMode,
      c: event.cancelable, flip: lastCancelable === false && event.cancelable, prevented: event.defaultPrevented,
      out, step: traceStep, before: before.phase, after: after.phase,
      cand: before.cand, candAfter: after.cand, floor: after.floor, travel: after.travel,
      lowSince: after.lowSince, peak: after.peak, lastDx: after.lastDx, flat: after.flat, dip: after.dip,
      sinceEventMs: Math.round((performance.now() - event.timeStamp) * 10) / 10,
    }, event.timeStamp);
    lastCancelable = event.cancelable;
  }, { passive: false });

  invalidateMonthWheel.set(ctx, refresh);
  refresh(); // The initial grid may already have been rendered before binding.
  mqCompact.addEventListener("change", refresh);
  reduced.addEventListener("change", refresh);
  window.addEventListener("resize", clear);
  document.addEventListener("focusin", () => {
    if ((burst.tracking || animation) && !eligible(ctx.ctrl.getState())) clear();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (burst.tracking || animation)) {
      clear();
      // Cancel paging before the normal Escape shortcut clears a committed range.
      event.stopPropagation();
    }
  }, true);
  return clear;
}

export function bindCalGridNav(ctx: UiContext): () => void {
  const stepMap: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  const center = $("calCenter");
  const stage = $("calStage");
  stage.addEventListener("keydown", (e) => {
    const step = stepMap[e.key];
    const cell = (e.target as Element).closest<HTMLElement>("[data-k]");
    if (step === undefined || !cell?.dataset.k) return;
    e.preventDefault();
    const s = ctx.ctrl.getState();
    const grid = $(s.calView === "year" ? "yearGrid" : "grid");
    const k = addDays(cell.dataset.k, step);
    const selector = `#${grid.id} [data-k="${k}"]`;
    if (!e.shiftKey && s.rangeMode) {
      // Move focus without consuming the first/second tap. Enter selects the edge.
      if (!grid.querySelector(selector)) {
        ctx.ctrl.stepView(step > 0 ? 1 : -1);
      }
      const next = grid.querySelector<HTMLElement>(selector);
      if (next) {
        grid.querySelector('[tabindex="0"]')?.setAttribute("tabindex", "-1");
        next.tabIndex = 0;
        next.focus();
      }
      return;
    }
    setRefocus([selector]);
    ctx.ctrl.select(k, e.shiftKey);
  });
  type Gesture = { id: number; x: number; y: number; lastX: number; lastY: number; t: number; anchor: string | null; target: string | null; frame?: number; dragging: boolean; touchRange: boolean; swipeAxis: "x" | null; timer?: number; edgeTimer?: number; edgeRepeat?: number; edge: "prev" | "next" | null };
  let g: Gesture | null = null;
  const cancelWheel = bindMonthWheel(ctx, () => g !== null);
  let suppressClick = false;
  let slideTimer: number | undefined;
  const clearSlide = () => {
    if (slideTimer !== undefined) { window.clearTimeout(slideTimer); slideTimer = undefined; }
    stage.classList.remove("is-sliding");
  };
  const activeGrid = () => ctx.ctrl.getState().calView === "year" ? $("yearGrid") : $("grid");
  const clearEdge = () => {
    if (!g) return;
    window.clearTimeout(g.edgeTimer);
    window.clearInterval(g.edgeRepeat);
    if (g.frame !== undefined) cancelAnimationFrame(g.frame);
    g.frame = g.edgeTimer = g.edgeRepeat = undefined;
    g.edge = null;
    stage.removeAttribute("data-edge");
  };
  const cleanup = (keepSlide = false) => {
    if (!g) return;
    window.clearTimeout(g.timer);
    clearEdge();
    g = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    if (!keepSlide) { clearSlide(); stage.style.transform = ""; }
    center.classList.remove("is-dragging");
  };
  const cancel = () => {
    cancelWheel();
    if (g) suppressClick = true;
    cleanup();
    clearSlide();
    ctx.ctrl.cancelRangePreview();
  };
  const cellAt = (x: number, y: number) => {
    const grid = activeGrid();
    const [cx, cy] = clampPointToRect(x, y, grid.getBoundingClientRect());
    const node = document.elementFromPoint(cx, cy)?.closest<HTMLElement>("[data-k]");
    return node && grid.contains(node) ? node : null;
  };
  const previewAt = (key: string) => {
    if (!g?.anchor) return;
    g.target = key;
    g.dragging = true;
    center.classList.add("is-dragging");
    ctx.ctrl.setRangePreview(g.anchor, key);
  };
  const updateEdge = () => {
    if (!g?.dragging) return;
    const rect = activeGrid().getBoundingClientRect();
    const edge = getEdgeDir(g.lastX, g.lastY, rect, Math.min(28, rect.width * .08));
    if (edge === g.edge) return;
    clearEdge();
    if (!edge) return;
    g.edge = edge;
    stage.dataset.edge = edge;
    const cur = g;
    const flip = () => {
      if (g !== cur || cur.edge !== edge) return;
      ctx.ctrl.stepView(edge === "next" ? 1 : -1);
      cur.frame = requestAnimationFrame(() => {
        if (g !== cur || cur.edge !== edge) return;
        const k = cellAt(cur.lastX, cur.lastY)?.dataset.k;
        if (k) previewAt(k);
      });
    };
    cur.edgeTimer = window.setTimeout(() => {
      if (g !== cur) return;
      flip();
      cur.edgeRepeat = window.setInterval(flip, 650);
    }, 450);
  };
  const onMove = (e: PointerEvent) => {
    if (!g || e.pointerId !== g.id) return;
    g.lastX = e.clientX; g.lastY = e.clientY;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, dist = Math.hypot(dx, dy);
    if (dist > 8) window.clearTimeout(g.timer);
    if (!g.dragging && e.pointerType === "touch" && !ctx.ctrl.getState().rangeMode && Math.abs(dx) > 10 && Math.abs(dx) > 1.25 * Math.abs(dy)) g.swipeAxis = "x";
    const k = cellAt(e.clientX, e.clientY)?.dataset.k;
    const startsDrag = k !== g.target && dist > 4 && (e.pointerType !== "touch" || g.touchRange);
    if (k && g.anchor && (g.dragging || startsDrag)) previewAt(k);
    if (g.dragging) updateEdge();
    if (g.swipeAxis === "x" || g.dragging) { if (e.cancelable) e.preventDefault(); if (g.swipeAxis === "x" && !g.dragging) stage.style.transform = `translateX(${dx}px)`; }
  };
  const onUp = (e: PointerEvent) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x;
    const dt = Math.max(1, performance.now() - g.t);
    if (!g.dragging && g.swipeAxis === "x") {
      suppressClick = true;
      if (shouldCommitSwipe(dx, e.clientY - g.y, dt)) {
        const dir = dx < 0 ? 1 : -1;
        ctx.actions.stepMonth(dir);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          clearSlide();
          stage.style.transform = `translateX(${dir > 0 ? 36 : -36}px)`;
          void stage.offsetWidth;
          stage.classList.add("is-sliding");
          stage.style.transform = "";
          slideTimer = window.setTimeout(clearSlide, 220);
          cleanup(true);
        } else {
          stage.style.transform = "";
          cleanup();
        }
      } else {
        clearSlide();
        stage.classList.add("is-sliding");
        stage.style.transform = "";
        slideTimer = window.setTimeout(clearSlide, 220);
        cleanup(true);
      }
      return;
    }
    const { anchor, target, dragging } = g;
    const finalKey = dragging ? cellAt(e.clientX, e.clientY)?.dataset.k ?? target : null;
    cleanup();
    if (dragging && anchor && finalKey) {
      suppressClick = true;
      ctx.ctrl.commitRangeGesture(anchor, finalKey);
    }
  };
  const onCancel = (e: PointerEvent) => { if (g?.id === e.pointerId) cancel(); };
  // An edge flip can detach the original click target. Swallow the follow-up click
  // even if it lands on an ancestor; a fresh physical press is always independent.
  // Resetting a visible wheel preview moves cells after the browser chose this
  // press target. If that target is no longer under the pointer, drop the stale
  // press and its click instead of opening, anchoring, or quick-adding the wrong day.
  let stalePress = false;
  document.addEventListener("pointerdown", (e) => {
    stalePress = false;
    const shifted = cancelWheel();
    suppressClick = false;
    if (shifted && e.target instanceof Element) {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      // An inert preview can target the viewport, an ancestor of the *new*
      // hit. Containment alone would treat that press as empty calendar space.
      stalePress = !hit || !e.target.contains(hit) || e.target.closest("[data-k]") !== hit.closest("[data-k]");
      suppressClick = stalePress;
    }
  }, true);
  stage.addEventListener("pointerdown", (e) => {
    if (stalePress) { stalePress = false; return; }
    if (g || !e.isPrimary || e.button !== 0 || document.querySelector("dialog[open]") || ctx.actions.isMonthPickerOpen()) return;
    clearSlide();
    stage.style.transform = "";
    const target = e.target as Element;
    if (target.closest("button:not([data-k]), input, a, select, [data-no-drag]")) return;
    const cell = target.closest<HTMLElement>("[data-k]");
    const s = ctx.ctrl.getState();
    const startKey = cell?.dataset.k ?? null;
    const anchor = startKey && s.awaitEnd ? s.sel : startKey;
    const touchRange = e.pointerType === "touch" && s.rangeMode && s.calView === "month";
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY,
      anchor, target: startKey, dragging: false, touchRange, swipeAxis: null, edge: null, t: performance.now() };
    if (startKey && e.pointerType === "touch" && !s.rangeMode) {
      const cur = g;
      cur.timer = window.setTimeout(() => {
        if (g !== cur || cur.swipeAxis) return;
        previewAt(startKey);
        navigator.vibrate?.(12);
        updateEdge();
      }, 350);
    }
    window.addEventListener("pointermove", onMove, { passive: false }); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onCancel);
  });
  document.addEventListener("click", (e) => {
    if (!suppressClick || e.detail === 0) return;
    suppressClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  window.addEventListener("touchmove", (e) => { if (g && (g.dragging || g.swipeAxis === "x") && e.cancelable) e.preventDefault(); }, { passive: false });
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); });
  return cancel;
}
