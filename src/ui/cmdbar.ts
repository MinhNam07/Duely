import { allTags, agendaList, summary } from "../../shared/logic";
import type { AgendaFilter } from "../../shared/types";
import type { SyncStatusInfo } from "../sync/client";
import { $, $opt, el, isMobile, warnIcon } from "./dom";
import type { MobTab, UiContext } from "./ui-context";

export function renderCmdBar(ctx: UiContext): void {
  const s = ctx.ctrl.getState();
  const sm = summary(s.data, s.T, s.NOW);
  const doneCnt = s.data.filter((it) => it.done).length;
  const goAgenda = (filter: AgendaFilter) => {
    ctx.actions.revealPanel("list");
    if (isMobile()) ctx.drafts.mobTab = "agenda";
    ctx.ctrl.setAgendaFilter(filter);
  };
  // Việc quá hạn chỉ có một nơi: mục Quá hạn. Pill đưa tới đó thay vì lọc Agenda.
  const goOverdue = () => {
    ctx.actions.revealPanel("list");
    if (isMobile()) ctx.drafts.mobTab = "agenda";
    ctx.ctrl.renderAll();
    const mod = $("overdueModule");
    if (mod.hidden) return;
    requestAnimationFrame(() => {
      mod.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
      const target = (mod.querySelector(".rescue-btn") || mod.querySelector("h2")) as HTMLElement | null;
      if (target) {
        if (!target.matches("button")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    });
  };

  $("telemetry").replaceChildren(
    el(
      "button",
      {
        type: "button",
        id: "pillOverdue",
        class: "t-pill" + (sm.overdue ? " ov" : ""),
        "aria-label": "Quá hạn: " + sm.overdue + " việc, tới mục Quá hạn",
        onclick: () => goOverdue(),
      },
      sm.overdue ? warnIcon(12) : null,
      "Quá hạn ",
      el("b", { text: String(sm.overdue) }),
    ),
    el(
      "button",
      {
        type: "button",
        class: "t-pill",
        "aria-pressed": s.agendaFilter === "soon" ? "true" : "false",
        onclick: () => goAgenda("soon"),
      },
      "7 ngày tới ",
      el("b", { text: String(sm.soon) }),
    ),
    el(
      "button",
      {
        type: "button",
        class: "t-pill ok",
        "aria-pressed": s.agendaFilter === "done" ? "true" : "false",
        onclick: () => goAgenda("done"),
      },
      "Đã xong ",
      el("b", { text: String(doneCnt) }),
    ),
  );

  $<HTMLInputElement>("gotoDate").value = s.sel;
  $("btnNew").hidden = s.readonly;
  $("btnImport").hidden = s.readonly;
  $("btnTags").hidden = s.readonly;
  $("btnSyncNow").hidden = s.readonly;
  $("readonlyLbl").textContent = s.readonly ? "Thoát xem trước" : "Xem trước bản chia sẻ";
  $("btnReadonly").setAttribute("aria-pressed", s.readonly ? "true" : "false");
  $("clearSearch").hidden = !s.searchQuery;

  const datalistTags = ctx.dedupeTagsByKey(ctx.ctrl.getTags().map((t) => t.name).concat(allTags(s.data)));
  $("tagList").replaceChildren(...datalistTags.map((t) => el("option", { value: t })));

  const root = $("appRoot");
  root.dataset.mob = ctx.drafts.mobTab;
  $("btnRangeMode").setAttribute("aria-pressed", String(s.rangeMode));
  $("rangeModeLbl").textContent = s.rangeMode ? "Đang chọn…" : "Chọn khoảng";
  root.dataset.range = s.preview || ctx.ctrl.range() || s.rangeMode ? "1" : "0";
  root.dataset.calView = s.calView;
  $("btnViewMonth").setAttribute("aria-pressed", s.calView === "month" ? "true" : "false");
  $("btnViewYear").setAttribute("aria-pressed", s.calView === "year" ? "true" : "false");
  $("skipToCal").setAttribute("href", s.calView === "year" ? "#yearGrid" : "#grid");
  const searchShown = !!(ctx.drafts.isSearchOpen || s.searchQuery);
  root.dataset.search = searchShown ? "1" : "0";
  $("btnMobSearch").setAttribute("aria-expanded", searchShown ? "true" : "false");

  const dockTabs: [string, MobTab][] = [
    ["dockCal", "cal"],
    ["dockAgenda", "agenda"],
    ["dockTools", "tools"],
  ];
  for (const [id, tab] of dockTabs) {
    $(id).setAttribute("aria-pressed", ctx.drafts.mobTab === tab ? "true" : "false");
  }
  const badge = $("dockAgendaBadge");
  // Badge khớp đúng một con số đang hiện trên màn: số Quá hạn (đỏ) nếu có, không thì số 7 ngày tới.
  const badgeN = sm.overdue > 0 ? sm.overdue : sm.soon;
  badge.hidden = !badgeN;
  badge.textContent = badgeN > 99 ? "99+" : String(badgeN);
  badge.classList.toggle("ov", sm.overdue > 0);
  $("dockAgenda").setAttribute(
    "aria-label",
    "Danh sách việc, " +
      agendaList(s.data, "todo", s.T, s.NOW, "").length +
      " việc cần làm" +
      (sm.overdue ? ", " + sm.overdue + " quá hạn" : ""),
  );
  $("dockNew").hidden = s.readonly;
  $("mobDock").dataset.ro = s.readonly ? "1" : "0";

  const mobGoto = $<HTMLInputElement>("mobGoto");
  if (document.activeElement !== mobGoto) mobGoto.value = s.sel;
  $("mobBtnImport").hidden = s.readonly;
  $("mobBtnTags").hidden = s.readonly;
  $("mobBtnSyncNow").hidden = s.readonly;
  $("mobReadonlyLbl").textContent = s.readonly ? "Thoát xem trước" : "Xem trước bản chia sẻ";
  $("mobBtnReadonly").setAttribute("aria-pressed", s.readonly ? "true" : "false");

}

export function renderSyncStatus(ctx: UiContext, status: SyncStatusInfo): void {
  const readonly = ctx.ctrl.getState().readonly;
  const syncing = status.kind === "syncing";
  for (const btnId of ["btnSyncNow", "mobBtnSyncNow"]) {
    const btn = $opt<HTMLButtonElement>(btnId);
    if (!btn) continue;
    btn.hidden = readonly;
    btn.disabled = syncing;
  }
  const label = readonly ? "Chỉ xem" : status.kind === "error" ? "Lỗi đồng bộ" :
    status.kind === "unconfigured" ? "Chưa bật đồng bộ" : status.text;
  const node = $("syncStatus");
  const details: string[] = [label];
  if (!readonly && status.kind !== "ok") {
    if (status.pending && status.kind !== "idle") details.push("Có thay đổi chờ gửi");
    if (status.lastSyncAt) details.push("Xác nhận gần nhất: " + new Date(status.lastSyncAt).toLocaleString("vi", {
      hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit",
    }));
  }
  const text = details.join(" · ");
  if (node.textContent !== text) node.textContent = text;
  node.title = readonly ? "Không đồng bộ bản chỉ xem" : [status.text,
    status.pending ? "Còn thay đổi chờ gửi" : "",
    status.lastSyncAt ? "Máy chủ xác nhận lần cuối: " + new Date(status.lastSyncAt).toLocaleString("vi") : "",
  ].filter(Boolean).join(" · ");
  $("syncRetry").hidden = readonly || status.kind !== "error";
}
