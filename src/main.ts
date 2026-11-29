import { addDays, MAX_ITEMS, pad, summary, tagKey, TITLE_MAX, validKey } from "../shared/logic";
import { isDark, mqDark, readThemePref, THEME_KEY, type ThemePref } from "./core/color";
import { bindCalGridNav, createMonthPicker, renderGrid, renderMonthsStrip } from "./ui/calendar";
import { closeClockIfOpen, initClockDialog } from "./ui/clock";
import { renderCmdBar, renderSyncStatus } from "./ui/cmdbar";
import { initHelpDialog, initQuickAddDialog, initReplanDialog, initTagManagerDialog, initUnlockDialog, type UnlockApi } from "./ui/dialogs";
import {
  $,
  captureFocus,
  el,
  focusKey,
  initDialogLightDismissFallback,
  isMobile,
  mountStaticIcons,
  mqCompact,
  restoreDialogFocus,
  restoreFocus,
  svgIcon,
} from "./ui/dom";
import { openShareDialog, renderRangeTray } from "./ui/range-tray";
import { openDayDetail, renderBackupInfo, renderDayDetailDialog, renderLeftRail } from "./ui/sidebar";
import { createController, type AppController } from "./ui/state";
import { createDefaultDrafts, createUiContext, type MobTab, type UiActions, type UiContext } from "./ui/ui-context";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

(function bootstrapApp() {
  mountStaticIcons();
  initClockDialog();
  initDialogLightDismissFallback();

  const toolsPop = $<HTMLDetailsElement>("toolsPop");
  function closeTools(shouldFocus = false): boolean {
    if (!toolsPop.open) return false;
    toolsPop.open = false;
    if (shouldFocus) $("toolsSummary").focus();
    return true;
  }
  document.addEventListener("click", (e) => {
    const target = e.target as Node | null;
    if (toolsPop.open && target && !toolsPop.contains(target)) closeTools(false);
  });
  toolsPop.querySelectorAll(".tm-item").forEach((b) => b.addEventListener("click", () => closeTools(false)));

  const drafts = createDefaultDrafts(readThemePref());
  let toastKey = "";
  let toastHidden = false;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  const mqCoarse = window.matchMedia("(pointer: coarse)");

  let ctrl!: AppController;
  let ctx!: UiContext;
  let qaApi!: ReturnType<typeof initQuickAddDialog>;
  let tagApi!: ReturnType<typeof initTagManagerDialog>;
  let replanApi!: ReturnType<typeof initReplanDialog>;
  let unlockApi!: UnlockApi;
  let mpApi!: ReturnType<typeof createMonthPicker>;

  const mqTabs = window.matchMedia("(min-width: 960px) and (max-width: 1439.98px)");
  const mqWide = window.matchMedia("(min-width: 1440px)");
  let activePanel: "list" | "detail" = "list";
  let collapsed = false;
  try { collapsed = localStorage.getItem("duely.railCollapsed") === "1"; } catch { /* private storage */ }

  function layoutRails(): void {
    const tabbed = mqTabs.matches;
    $("railTabs").hidden = true;
    $("railToggle").hidden = !mqWide.matches;
    $("railToggle").setAttribute("aria-expanded", String(!collapsed));
    $("leftRail").hidden = mqWide.matches && collapsed;
    $("bento").classList.toggle("rail-collapsed", mqWide.matches && collapsed);
    for (const key of ["list", "detail"] as const) {
      const panel = $(key + "Panel"), tab = $(key + "Tab");
      const selected = activePanel === key;
      panel.hidden = key === "detail";
      if (tabbed) {
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", tab.id);
      } else {
        panel.removeAttribute("role");
        panel.removeAttribute("aria-labelledby");
      }
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
    }
  }

  function setCollapsed(value: boolean): void {
    collapsed = value;
    try { localStorage.setItem("duely.railCollapsed", value ? "1" : "0"); } catch { /* session only */ }
  }

  function revealPanel(panel: "list" | "detail"): void {
    if (mqTabs.matches && activePanel !== panel) activePanel = panel;
    else if (mqWide.matches && panel === "list" && collapsed) setCollapsed(false);
    else return;
    layoutRails();
    if (mqWide.matches) updateRailToggle();
  }

  function updateRailToggle(): void {
    const { data, T, NOW } = ctrl.getState();
    const count = collapsed ? summary(data, T, NOW).overdue : 0;
    $("railToggle").textContent = collapsed ? "Mở danh sách" + (count ? " · " + count + " quá hạn" : "") : "Thu danh sách";
  }

  let lastSelectedDate: string | null = null;
  function clearDraftDates(): void {
    const draft = drafts.addDraft;
    draft.date = "";
    draft.startDate = "";
    draft.rangeMode = "span";
    if (draft.error?.field === "date") draft.error = null;
  }

  function render(): void {
    const { sel, awaitEnd } = ctrl.getState();
    unlockApi.refresh();
    if (!awaitEnd) {
      if (lastSelectedDate !== null && lastSelectedDate !== sel) clearDraftDates();
      lastSelectedDate = sel;
    }
    layoutRails();
    if (mqWide.matches) updateRailToggle();
    renderBackupInfo(ctx);
    renderCmdBar(ctx);
    renderDayDetailDialog(ctx);
    renderLeftRail(ctx);
    renderGrid(ctx);
    renderRangeTray(ctx);
    renderMonthsStrip(ctx);
    qaApi.renderQaChips();
    renderSyncStatus(ctx, ctrl.getSyncStatus());
  }

  function focusAdd(): void {
    if (ctrl.getState().readonly) return;
    const dialog = $<HTMLDialogElement>("dayDetailDialog");
    if (!dialog.open) openDayDetail(ctx, ctrl.getState().sel);
    const inp = document.getElementById("dayDlgAddTitle");
    if (inp) {
      inp.focus();
      inp.scrollIntoView({ block: "nearest" });
    }
  }

  function focusSearch(): void {
    revealPanel("list");
    if (isMobile() && !drafts.isSearchOpen) {
      drafts.isSearchOpen = true;
      renderCmdBar(ctx);
    }
    const inp = $<HTMLInputElement>("globalSearch");
    inp.focus();
    inp.select();
  }

  function stepMonth(delta: number): void {
    const s = ctrl.getState();
    if (s.calView === "year") {
      ctrl.stepView(delta);
      return;
    }
    if (ctrl.range()) {
      ctrl.moveView(delta);
      return;
    }
    if (!isMobile() || s.rangeMode) {
      ctrl.moveView(delta);
      return;
    }
    const d = new Date(s.view.y, s.view.m + delta, 1);
    const p = d.getFullYear() + "-" + pad(d.getMonth() + 1);
    ctrl.gotoDate(s.T.startsWith(p + "-") ? s.T : p + "-01");
  }

  function syncThemeUI(): void {
    for (const b of document.querySelectorAll<HTMLElement>("[data-theme-val]")) {
      b.setAttribute("aria-pressed", String(b.dataset.themeVal === drafts.themePref));
    }
    for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      const forDark =
        drafts.themePref === "auto" ? (m.getAttribute("media") || "").includes("dark") : isDark(drafts.themePref);
      m.setAttribute("content", forDark ? "#191918" : "#F7F7F5");
    }
  }

  function onThemeChanged(): void {
    syncThemeUI();
    render();
    if (tagApi.isTagMgrOpen()) tagApi.renderTagManager();
    replanApi.recolorReplanTags();
    if (qaApi.isQaOpen()) qaApi.renderQaChips();
  }

  function setTheme(v: ThemePref): void {
    if (v !== "auto" && v !== "light" && v !== "dark") return;
    drafts.themePref = v;
    try {
      if (v === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, v);
    } catch {
      /* chỉ áp dụng cho phiên này */
    }
    // Tắt transition trong lúc đổi theme: không để chữ tối nằm trên nền tối ~150ms
    document.documentElement.classList.add("theme-switching");
    if (v === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", v);
    document
      .querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
      ?.setAttribute("content", v === "auto" ? "light dark" : v);
    onThemeChanged();
    setTimeout(() => document.documentElement.classList.remove("theme-switching"), 50);
  }

  const actions: UiActions = {
    render: () => render(),
    renderCmdBar: () => renderCmdBar(ctx),
    renderTagManager: () => tagApi.renderTagManager(),
    renderQaChips: () => qaApi.renderQaChips(),
    renderSyncStatus: (st) => renderSyncStatus(ctx, st),
    renderBackupInfo: () => renderBackupInfo(ctx),
    openQuickAdd: (reopening, rangeOverride) => qaApi.openQuickAdd(reopening, rangeOverride),
    openTagManager: (triggerEl, opts) => tagApi.openTagManager(triggerEl, opts),
    openReplan: (trigger) => replanApi.openReplan(trigger),
    openUnlock: (id, trigger) => unlockApi.openUnlock(id, trigger),
    focusAdd,
    revealPanel,
    stepMonth,
    closeTools,
    closeMonthPicker: (restore) => mpApi.closeMonthPicker(restore),
    isMonthPickerOpen: () => mpApi.isMonthPickerOpen(),
    renderMonthPicker: () => mpApi.renderMonthPicker(),
    setTheme,
  };

  ctrl = createController({
    render: () => render(),
    onDayReselected: clearDraftDates,
    preferShare: () => isMobile() || mqCoarse.matches,
    onStatus(msg, err, lastUndo) {
      drafts.lastStatusMsg = msg || "";
      const bar = $("statusBar");
      const keyStr = (err ? "!" : "") + (msg || "") + "|" + (lastUndo ? lastUndo.label : "");
      if (keyStr !== toastKey) {
        toastKey = keyStr;
        toastHidden = false;
        if (toastTimer) clearTimeout(toastTimer);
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
      if (!show) {
        bar.replaceChildren();
        return;
      }
      const nodes: (HTMLElement | string)[] = [
        el("span", { class: "sb-msg", text: msg || "Có thể hoàn tác " + lastUndo?.label + "." }),
      ];
      if (lastUndo) {
        nodes.push(
          el(
            "button",
            {
              type: "button",
              class: "cbtn sm sb-undo",
              title: "Hoàn tác (Ctrl/⌘ Z)",
              onclick: () => ctrl.undoLast(),
            },
            svgIcon("undo", 13),
            "Hoàn tác",
          ),
        );
      }
      nodes.push(
        el("button", {
          type: "button",
          class: "sb-close",
          "aria-label": "Đóng thông báo",
          text: "×",
          onclick: () => {
            toastHidden = true;
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = null;
            bar.className = "statusbar";
            bar.replaceChildren();
          },
        }),
      );
      bar.replaceChildren(...nodes);
    },
    onBanner(msg, err, readonly) {
      const b = $("banner");
      b.replaceChildren();
      b.className = "banner" + (err ? " err" : "");
      if (!msg) {
        b.hidden = true;
        return;
      }
      b.hidden = false;
      b.append(
        el("span", { text: msg }),
        readonly
          ? el("button", { type: "button", text: "Thoát chỉ xem", onclick: () => ctrl.exitReadonly() })
          : el("button", {
              type: "button",
              text: "Đóng",
              onclick: () => {
                b.hidden = true;
              },
            }),
      );
    },
    onOpenImport(info) {
      $("importStats").textContent =
        "File có " +
        info.total +
        " mục: " +
        info.added +
        " mới · " +
        info.updated +
        " cập nhật · " +
        info.same +
        " trùng/cũ hơn" +
        (info.removed ? " · " + info.removed + " sẽ bị xóa (đã xóa ở máy kia)" : "") +
        "." +
        (info.tagCount ? " Kèm " + info.tagCount + " nhãn." : "");
      $("importWarn").textContent = "Thay thế sẽ xóa " + info.currentCount + " deadline hiện có trên máy này.";
      $("importReplace").textContent = info.currentCount
        ? "Thay thế (xóa " + info.currentCount + " mục hiện có)"
        : "Thay thế toàn bộ";
      const skip = $("importSkip");
      skip.hidden = !info.skipped && !info.invalid;
      skip.textContent = [
        info.skipped ? "Bỏ qua " + info.skipped + " mục vượt giới hạn " + MAX_ITEMS + "." : "",
        info.invalid ? "Bỏ qua " + info.invalid + " mục lỗi." : "",
      ]
        .filter(Boolean)
        .join(" ");
      const dlg = $<HTMLDialogElement>("importDialog");
      dlg.returnValue = "";
      dlg.showModal();
      $("importMerge").focus();
    },
    onOpenConfirm(title) {
      captureFocus();
      $("confirmTitle").textContent = title;
      const dlg = $<HTMLDialogElement>("confirmDialog");
      dlg.returnValue = "";
      dlg.showModal();
      $("confirmOk").focus();
    },
    onRangeCommitted() {
      if (!isMobile() || drafts.mobTab !== "cal") return;
      const tray = $("rangeTray");
      const rect = tray.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > $("mobDock").getBoundingClientRect().top) {
        tray.scrollIntoView({ block: "nearest" });
      }
    },
    onRangePreview(r) {
      const s = ctrl.getState();
      const containerId = s.calView === "year" ? "yearGrid" : "grid";
      const box = document.getElementById(containerId);
      if (box) for (const cell of box.querySelectorAll<HTMLElement>("[data-k]")) {
        const k = cell.dataset.k || "";
        const selected = r ? k === r[0] || k === r[1] : k === s.sel;
        cell.classList.toggle("sel", selected);
        cell.setAttribute("aria-pressed", String(selected));
        cell.classList.toggle("rng", !!(r && k >= r[0] && k <= r[1]));
        cell.classList.toggle("rng-start", !!(r && k === r[0]));
        cell.classList.toggle("rng-end", !!(r && k === r[1]));
      }
      $("appRoot").dataset.range = r || s.rangeMode ? "1" : "0";
      renderRangeTray(ctx);
    },
    onTagRenamed(oldKey, newName) {
      if (tagKey(drafts.addDraft.tag) === oldKey) {
        drafts.addDraft.tag = newName;
      }
      if (drafts.editDraft && tagKey(drafts.editDraft.tag) === oldKey) {
        drafts.editDraft.tag = newName;
      }
    },
    onTagDeleted(k) {
      if (tagKey(drafts.addDraft.tag) === k) {
        drafts.addDraft.tag = "";
      }
      if (drafts.editDraft && tagKey(drafts.editDraft.tag) === k) {
        drafts.editDraft.tag = "";
      }
    },
    onUndo() {
      qaApi.renderQaChips();
      if (tagApi.isTagMgrOpen()) tagApi.renderTagManager();
    },
    onTagsExternalChange() {
      unlockApi.refresh();
      qaApi.renderQaChips();
      if (tagApi.isTagMgrOpen()) tagApi.renderTagManager();
    },
    onBackupInfo() {
      renderBackupInfo(ctx);
    },
    onSyncStatus(st) {
      renderSyncStatus(ctx, st);
    },
    onClearEditDraft() {
      drafts.editDraft = null;
    },
  });

  ctx = createUiContext(ctrl, drafts, actions);
  qaApi = initQuickAddDialog(ctx);
  tagApi = initTagManagerDialog(ctx, qaApi);
  replanApi = initReplanDialog(ctx);
  unlockApi = initUnlockDialog(ctx);
  mpApi = createMonthPicker(ctx);
  const { openHelp } = initHelpDialog(toolsPop);
  const dayDialog = $<HTMLDialogElement>("dayDetailDialog");
  const dayBody = $("dayDlgBody");
  let daySlideTimer: number | undefined;
  const stepDay = (delta: number) => {
    ctrl.select(addDays(ctrl.getState().sel, delta), false);
    clearTimeout(daySlideTimer);
    dayBody.classList.remove("slide-prev", "slide-next");
    void dayBody.offsetWidth;
    dayBody.classList.add(delta < 0 ? "slide-prev" : "slide-next");
    daySlideTimer = window.setTimeout(() => dayBody.classList.remove("slide-prev", "slide-next"), 160);
  };
  $("dayDlgPrev").addEventListener("click", () => stepDay(-1));
  $("dayDlgNext").addEventListener("click", () => stepDay(1));
  $("dayDlgClose").addEventListener("click", () => dayDialog.close());
  dayDialog.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable=true]")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      stepDay(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key.toLowerCase() === "n") {
      event.preventDefault();
      event.stopPropagation();
      document.getElementById("dayDlgAddTitle")?.focus();
    }
  });
  let daySwipe: { id: number; x: number; y: number } | null = null;
  for (const surface of [$("dayDlgHandle"), dayDialog.querySelector<HTMLElement>(".day-dlg-head")!]) {
    surface.addEventListener("pointerdown", (event) => {
      if (!dayDialog.open || !isMobile() || event.pointerType !== "touch" || daySwipe || (event.target as HTMLElement).closest("button")) return;
      daySwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener("pointerup", (event) => {
      if (!daySwipe || daySwipe.id !== event.pointerId) return;
      const dx = event.clientX - daySwipe.x;
      const dy = event.clientY - daySwipe.y;
      daySwipe = null;
      if (dy > 60 && dy > Math.abs(dx)) dayDialog.close();
    });
    surface.addEventListener("pointercancel", (event) => {
      if (daySwipe?.id === event.pointerId) daySwipe = null;
    });
    surface.addEventListener("lostpointercapture", (event) => {
      if (daySwipe?.id === event.pointerId) daySwipe = null;
    });
  }
  dayDialog.addEventListener("close", () => restoreDialogFocus());

  // Tab activation never changes the selected date or reconstructs either module.
  for (const key of ["list", "detail"] as const) {
    const tab = $(key + "Tab");
    tab.addEventListener("click", () => revealPanel(key));
    tab.addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === "Home" ? "list" : e.key === "End" ? "detail" : key === "list" ? "detail" : "list";
      revealPanel(next);
      $(next + "Tab").focus();
    });
  }
  $("railToggle").addEventListener("click", () => {
    setCollapsed(!collapsed);
    layoutRails();
    updateRailToggle();
  });
  function adaptRails(): void {
    const active = document.activeElement;
    const key = focusKey(active);
    const inDetail = !!active?.closest("#dayDetailDialog");
    const inList = !!active?.closest("#listPanel");
    if (mqTabs.matches && (inDetail || inList)) activePanel = inDetail ? "detail" : "list";
    render();
    restoreFocus(key);
    if (key && document.activeElement === document.body) {
      if (isMobile()) $(drafts.mobTab === "agenda" ? "dockAgenda" : drafts.mobTab === "tools" ? "dockTools" : "dockCal").focus();
      else if (mqTabs.matches) $(activePanel + "Tab").focus();
      else $("railToggle").focus();
    }
  }
  mqWide.addEventListener("change", adaptRails);

  // ---- Sự kiện điều khiển ----
  $("calPrev").addEventListener("click", () => {
    mpApi.closeMonthPicker(false);
    stepMonth(-1);
  });
  $("calNext").addEventListener("click", () => {
    mpApi.closeMonthPicker(false);
    stepMonth(1);
  });
  $("calToday").addEventListener("click", () => {
    mpApi.closeMonthPicker(false);
    revealPanel("detail");
    ctrl.goToday();
  });
  $("btnViewMonth").addEventListener("click", () => {
    mpApi.closeMonthPicker(false);
    ctrl.setCalView("month");
  });
  $("btnViewYear").addEventListener("click", () => {
    mpApi.closeMonthPicker(false);
    ctrl.setCalView("year");
  });
  $("btnToday").addEventListener("click", () => {
    mpApi.closeMonthPicker(false);
    if (isMobile()) drafts.mobTab = "cal";
    revealPanel("detail");
    ctrl.goToday();
  });
  $("gotoDate").addEventListener("change", (e) => {
    const val = (e.target as HTMLInputElement).value;
    if (validKey(val)) {
      revealPanel("detail");
      ctrl.gotoDate(val);
      closeTools(false);
    }
  });
  $("btnNew").addEventListener("click", focusAdd);
  $("syncRetry").addEventListener("click", () => void ctrl.syncNow("manual"));
  $("btnSyncNow").addEventListener("click", () => {
    closeTools(false);
    void ctrl.syncNow("manual");
  });
  for (const id of ["btnShare", "mobBtnShare"]) {
    const trigger = $(id);
    trigger.addEventListener("click", () => {
      if (id === "btnShare") closeTools(false);
      void openShareDialog(ctx, trigger);
    });
  }
  $("btnRangeMode").addEventListener("click", () => {
    if (isMobile() && !ctrl.getState().rangeMode) drafts.mobTab = "cal";
    ctrl.toggleRangeMode();
  });
  $("btnExport").addEventListener("click", () => ctrl.exportJSON());
  $("btnExportIcs").addEventListener("click", () => {
    closeTools(false);
    ctrl.exportICS();
  });
  $("btnImport").addEventListener("click", () => {
    captureFocus();
    $("importFile").click();
  });
  $("btnReadonly").addEventListener("click", () => ctrl.toggleReadonlyPreview());
  $("btnTags").addEventListener("click", () => tagApi.openTagManager($("btnTags")));


  // Bỏ qua phần đầu trang: đưa focus thẳng vào ô ngày đang chọn của lưới
  $("skipToCal").addEventListener("click", (e) => {
    e.preventDefault();
    const isYear = ctrl.getState().calView === "year";
    const cell = isYear
      ? document.querySelector<HTMLElement>('#yearGrid .ycell[tabindex="0"]') ||
        document.querySelector<HTMLElement>("#yearGrid .ycell")
      : document.querySelector<HTMLElement>('#grid .cell[tabindex="0"]') ||
        document.querySelector<HTMLElement>("#grid .cell");
    if (cell) {
      cell.focus({ preventScroll: true });
      cell.scrollIntoView({ block: "nearest" });
    }
  });

  $("globalSearch").addEventListener("input", (e) => {
    const val = (e.target as HTMLInputElement).value;
    if (val.trim()) revealPanel("list");
    if (isMobile() && val.trim()) drafts.mobTab = "agenda";
    ctrl.setSearchQuery(val);
  });
  $("clearSearch").addEventListener("click", () => {
    ctrl.setSearchQuery("");
    const inp = $<HTMLInputElement>("globalSearch");
    inp.value = "";
    inp.focus();
  });

  $("btnMobSearch").addEventListener("click", () => {
    const inp = $<HTMLInputElement>("globalSearch");
    if (drafts.isSearchOpen || ctrl.getState().searchQuery) {
      drafts.isSearchOpen = false;
      if (ctrl.getState().searchQuery) {
        inp.value = "";
        ctrl.setSearchQuery("");
      } else {
        renderCmdBar(ctx);
      }
      return;
    }
    drafts.isSearchOpen = true;
    renderCmdBar(ctx);
    inp.focus();
  });

  const mobTabs: [string, MobTab][] = [
    ["dockCal", "cal"],
    ["dockAgenda", "agenda"],
    ["dockTools", "tools"],
  ];
  for (const [id, tab] of mobTabs) {
    $(id).addEventListener("click", () => {
      mpApi.closeMonthPicker(false);
      drafts.mobTab = tab;
      render();
      window.scrollTo(0, 0);
    });
  }
  $("dockNew").addEventListener("click", () => qaApi.openQuickAdd());
  $("mobBtnGoto").addEventListener("click", () => {
    const v = $<HTMLInputElement>("mobGoto").value;
    if (!validKey(v)) return;
    drafts.mobTab = "cal";
    ctrl.gotoDate(v);
    window.scrollTo(0, 0);
  });
  $("mobBtnSyncNow").addEventListener("click", () => {
    void ctrl.syncNow("manual");
  });
  $("mobBtnExport").addEventListener("click", () => ctrl.exportJSON());
  $("mobBtnExportIcs").addEventListener("click", () => ctrl.exportICS());
  $("mobBtnImport").addEventListener("click", () => {
    captureFocus();
    $("importFile").click();
  });
  $("mobBtnTags").addEventListener("click", () => tagApi.openTagManager($("mobBtnTags")));
  $("mobBtnReadonly").addEventListener("click", () => ctrl.toggleReadonlyPreview());

  $("importFile").addEventListener("change", async (e) => {
    const inp = e.target as HTMLInputElement;
    const f = inp.files?.[0];
    inp.value = "";
    if (f) await ctrl.prepareImport(f);
  });
  $("importDialog").addEventListener("close", () => {
    const dlg = $<HTMLDialogElement>("importDialog");
    const val = dlg.returnValue;
    dlg.returnValue = "";
    ctrl.applyImport(val);
    restoreDialogFocus();
  });
  $("confirmDialog").addEventListener("close", () => {
    const dlg = $<HTMLDialogElement>("confirmDialog");
    const ok = dlg.returnValue === "ok";
    dlg.returnValue = "";
    ctrl.runConfirm(ok);
    restoreDialogFocus();
  });

  const cancelGridGesture = bindCalGridNav(ctx);

  document.addEventListener("click", (e) => {
    if (!ctrl.range() || e.shiftKey || document.querySelector("dialog[open]")) return;
    const target = e.target;
    if (!(target instanceof Element) || !target.isConnected) return;
    if (target.closest("dialog, #rangeTray, #grid .cell, #yearGrid .ycell, button, a, input, select, textarea, label, summary, [role='button'], [role='link'], [contenteditable], [data-no-drag]")) return;
    ctrl.clearRange();
  });

  ctrl.bindShortcuts({
    focusAdd: () => {
      const cell = document.activeElement?.closest<HTMLElement>("#grid .cell[data-k], #yearGrid .ycell[data-k]");
      if (cell && cell.dataset.k) {
        const st = ctrl.getState();
        if (!st.readonly && !st.rangeMode && cell.dataset.k !== st.sel) {
          ctrl.select(cell.dataset.k, false);
        }
      }
      focusAdd();
    },
    startEdit: (id, where) => {
      drafts.editDraft = null;
      ctrl.startEdit(id, where);
    },
    openHelp: () => openHelp(),
    goToday: () => {
      const inGrid = !!document.activeElement?.closest("#grid, #yearGrid");
      const isYear = ctrl.getState().calView === "year";
      revealPanel("detail");
      ctrl.goToday();
      // Focus đang ở lưới thì đi theo ô hôm nay, tránh viền focus nằm ở ô cũ
      if (inGrid) {
        const selStr = isYear
          ? '#yearGrid .ycell[data-k="' + ctrl.getState().T + '"]'
          : '#grid .cell[data-k="' + ctrl.getState().T + '"]';
        document.querySelector<HTMLElement>(selStr)?.focus({ preventScroll: true });
      }
    },
    focusSearch,
    prevMonth: () => {
      mpApi.closeMonthPicker(false);
      stepMonth(-1);
    },
    nextMonth: () => {
      mpApi.closeMonthPicker(false);
      stepMonth(1);
    },
    toggleCalView: () => {
      mpApi.closeMonthPicker(false);
      ctrl.setCalView(ctrl.getState().calView === "year" ? "month" : "year");
    },
    onEscape: (inInput, active) => {
      if (mpApi.closeMonthPicker(true)) return;
      if (closeTools(true)) return;
      if (inInput && active instanceof HTMLInputElement && active.id === "globalSearch" && ctrl.getState().searchQuery) {
        active.value = "";
        ctrl.setSearchQuery("");
        return;
      }
      if (drafts.isSearchOpen && isMobile() && (!inInput || active?.id === "globalSearch")) {
        drafts.isSearchOpen = false;
        if (inInput && active instanceof HTMLElement) active.blur();
        renderCmdBar(ctx);
        const btn = $("btnMobSearch");
        if (!btn.hidden) btn.focus();
        return;
      }
      // Esc trong ô thêm ở Chi tiết ngày: trả focus về ô ngày đang chọn thay vì rơi về đầu trang
      const fromInspAdd = inInput && !!active?.closest(".insp-add-form");
      if (inInput && active instanceof HTMLElement) active.blur();
      if (fromInspAdd) {
        const isYear = ctrl.getState().calView === "year";
        const cell = document.querySelector<HTMLElement>(
          isYear ? '#yearGrid .ycell[tabindex="0"]' : '#grid .cell[tabindex="0"]',
        );
        cell?.focus({ preventScroll: true });
      }
      if (ctrl.getState().editingId) ctrl.cancelEdit();
      else if (!inInput) {
        const { preview, rangeMode } = ctrl.getState();
        const fromTray = !!active?.closest("#rangeTray");
        cancelGridGesture();
        if (!(active instanceof HTMLInputElement) && (preview || rangeMode || ctrl.range())) {
          ctrl.clearRange();
          if (fromTray && $("btnRangeMode").getClientRects().length) $("btnRangeMode").focus();
        }
      }
    },
  });

  mqCompact.addEventListener("change", () => {
    mpApi.closeMonthPicker(false);
    closeClockIfOpen();
    adaptRails();
  });

  // ---- Giao diện Sáng / Tối / Tự động (UI) ----
  for (const b of document.querySelectorAll<HTMLElement>("[data-theme-val]")) {
    b.addEventListener("click", () => {
      const v = b.dataset.themeVal;
      if (v === "auto" || v === "light" || v === "dark") setTheme(v);
    });
  }
  mqDark.addEventListener("change", () => {
    if (drafts.themePref !== "auto") return;
    document.documentElement.classList.add("theme-switching");
    onThemeChanged();
    setTimeout(() => document.documentElement.classList.remove("theme-switching"), 50);
  });
  window.addEventListener("storage", (e) => {
    if (e.key !== THEME_KEY) return;
    setTheme(e.newValue === "light" || e.newValue === "dark" ? e.newValue : "auto");
  });
  syncThemeUI();

  // ---- Cài đặt PWA: prompt của Chromium hoặc hướng dẫn thủ công trên iOS ----
  const isIOS =
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = (): boolean =>
    window.matchMedia("(display-mode: standalone)").matches || (navigator as NavigatorWithStandalone).standalone === true;
  let installPrompt: BeforeInstallPromptEvent | null = null;
  function syncInstallUI(): void {
    const show = !isStandalone() && (!!installPrompt || isIOS);
    $("btnInstall").hidden = !show;
    $("mobBtnInstall").hidden = !show;
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installPrompt = e as BeforeInstallPromptEvent;
    syncInstallUI();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    syncInstallUI();
    ctrl.say("Đã cài Duely. Mở từ biểu tượng ứng dụng để dùng như app.");
  });
  async function startInstall(trigger: HTMLElement | null): Promise<void> {
    closeTools(false);
    if (installPrompt) {
      const p = installPrompt;
      installPrompt = null;
      await p.prompt();
      try {
        await p.userChoice;
      } catch {
        /* bỏ qua */
      }
      syncInstallUI();
      return;
    }
    captureFocus();
    $<HTMLDialogElement>("installDialog").showModal();
    trigger?.blur();
  }
  $("btnInstall").addEventListener("click", (e) => void startInstall(e.currentTarget as HTMLElement));
  $("mobBtnInstall").addEventListener("click", (e) => void startInstall(e.currentTarget as HTMLElement));
  $("installDialog").addEventListener("close", restoreDialogFocus);
  syncInstallUI();

  // ---- Mở từ shortcut (?action=new|today) hoặc từ menu Chia sẻ của Android ----
  function handleLaunchParams(): void {
    const q = new URLSearchParams(location.search);
    const action = q.get("action");
    const sharedText = [q.get("title"), q.get("text"), q.get("url")]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (!action && !sharedText) return;
    history.replaceState(null, "", location.pathname + location.hash);
    if (ctrl.getState().readonly) return;
    if (action === "today") {
      drafts.mobTab = "cal";
      revealPanel("detail");
      ctrl.goToday();
      return;
    }
    if (sharedText) drafts.addDraft.title = sharedText.slice(0, TITLE_MAX);
    render();
    focusAdd();
  }

  // ---- Khởi động PWA (vite-plugin-pwa tự đăng ký sw.js qua injectRegister: "auto") ----
  void ctrl.init().then(() => {
    renderSyncStatus(ctx, ctrl.getSyncStatus());
    handleLaunchParams();
  });
})();
