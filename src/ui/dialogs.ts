import {
  addDays,
  DAY_LOAD_HEAVY,
  diff,
  fmtDM,
  longFmt,
  matchesUnlockConfirmation,
  MAX_TAGS,
  normalizeHex,
  normalizeTagName,
  openLoad,
  pad,
  parseQuickAdd,
  replanOptions,
  shortDow,
  TAG_MAX,
  tagKey,
  TITLE_MAX,
  UNLOCK_PHRASE,
  validKey,
} from "../../shared/logic";
import type { Priority } from "../../shared/types";
import { CALM_SWATCHES, colorSpecFromHex, varsForSpec } from "../core/color";
import { attachTimeInputBehavior, openClockPicker, parseTypedTime, setTimeInvalid } from "./clock";
import { $, captureFocus, el, focusKey, isFocusVis, restoreDialogFocus, svgIcon } from "./dom";
import { quickAddHints } from "./sidebar";
import { bindCreateShortcut, collectSteps, createChecklist, createErrorState, createTagField, recurrenceSelect } from "./task-row";
import type { UiContext } from "./ui-context";

export interface QuickAddApi {
  openQuickAdd: (reopening?: boolean, rangeOverride?: [string, string] | null) => void;
  renderQaChips: () => void;
  isQaOpen: () => boolean;
  setSuppressQaRestoreFocus: (v: boolean) => void;
}

export function initQuickAddDialog(ctx: UiContext): QuickAddApi {
  const qaDlg = $<HTMLDialogElement>("quickAddDialog");
  const qaErr = $("qaErr");
  const { field, refresh: renderQaChips } = createTagField(ctx, "qaTag", true);
  $("qaTagMount").replaceWith(field);
  const error = createErrorState(ctx.drafts.addDraft, qaErr);
  bindCreateShortcut($<HTMLFormElement>("qaForm"));
  const qaTitle = $<HTMLInputElement>("qaTitle");
  const qaStartDate = $<HTMLInputElement>("qaStartDate");
  const qaDate = $<HTMLInputElement>("qaDate");
  const qaRangeMode = $<HTMLSelectElement>("qaRangeMode");
  const qaTime = $<HTMLInputElement>("qaTime");
  const qaTimeBtn = $<HTMLButtonElement>("qaTimeBtn");
  const qaPriority = $<HTMLSelectElement>("qaPriority");
  const qaChecklist = el("div");
  field.insertAdjacentElement("afterend", qaChecklist);
  const qaRecurrence = recurrenceSelect(null, value => { ctx.drafts.addDraft.recurrence = value; }, "qaRecurrence");
  field.insertAdjacentElement("beforebegin", el("div", { class: "cf-fld" }, el("label", { for: "qaRecurrence", text: "Lặp lại" }), qaRecurrence));

  const renderQuickAddHints = quickAddHints(qaTitle, ctx, () => ctx.ctrl.getState().T);
  qaTitle.maxLength = TITLE_MAX;
  qaTitle.addEventListener("input", () => {
    ctx.drafts.addDraft.title = qaTitle.value;
    error.clear("title");
  });

  attachTimeInputBehavior(
    qaTime,
    (val) => {
      ctx.drafts.addDraft.time = val;
    },
    () => {
      error.clear("time");
    },
  );

  qaTimeBtn.addEventListener("click", () => {
    openClockPicker(
      qaTime,
      qaTimeBtn,
      (val) => {
        qaTime.value = val;
        ctx.drafts.addDraft.time = val;
        setTimeInvalid(qaTime, false);
        error.clear("time");
      },
      () => {
        error.clear("time");
      },
    );
  });

  function syncQaRangeUI(): void {
    const sd = qaStartDate.value;
    const ed = qaDate.value;
    $("qaDateLbl").textContent = sd ? "Đến ngày" : "Ngày";
    const isRange = !!(sd && ed && sd < ed);
    $("qaRangeModeWrap").hidden = !isRange;
  }

  qaStartDate.addEventListener("change", () => {
    ctx.drafts.addDraft.startDate = qaStartDate.value;
    error.clear("date");
    syncQaRangeUI();
  });
  qaDate.addEventListener("change", () => {
    ctx.drafts.addDraft.date = qaDate.value;
    error.clear("date");
    syncQaRangeUI();
  });
  qaPriority.addEventListener("change", () => {
    ctx.drafts.addDraft.priority = (qaPriority.value === "urgent" ? "urgent" : "normal") as Priority;
  });
  qaRangeMode.addEventListener("change", () => {
    ctx.drafts.addDraft.rangeMode = qaRangeMode.value === "daily" ? "daily" : "span";
  });

  let suppressQaRestoreFocus = false;
  function syncQaViewport(): void {
    if (!window.visualViewport) return;
    const kb = Math.max(0, Math.round(window.innerHeight - window.visualViewport.height));
    qaDlg.style.setProperty("--kb-inset", kb + "px");
  }

  function openQuickAdd(reopening = false, rangeOverride: [string, string] | null = null): void {
    const s = ctx.ctrl.getState();
    if (s.readonly || qaDlg.open) return;
    if (!reopening) captureFocus();
    const addDraft = ctx.drafts.addDraft;
    if (Array.isArray(rangeOverride) && rangeOverride.length === 2) {
      addDraft.startDate = rangeOverride[0];
      addDraft.date = rangeOverride[1];
    }
    qaTitle.value = addDraft.title;
    renderQuickAddHints();
    qaStartDate.value = addDraft.startDate || "";
    qaDate.value = addDraft.date || s.sel || s.T;
    qaRangeMode.value = addDraft.rangeMode;
    syncQaRangeUI();
    qaTime.value = addDraft.time;
    setTimeInvalid(qaTime, addDraft.error?.field === "time");
    qaPriority.value = addDraft.priority === "urgent" ? "urgent" : "normal";
    qaRecurrence.value = addDraft.recurrence || "";
    qaChecklist.replaceChildren(createChecklist(addDraft, "qaSteps", msg => msg ? error.show("checklist", msg) : error.clear("checklist")));
    renderQaChips();
    error.restore();
    qaDlg.showModal();
    syncQaViewport();
    if (window.visualViewport) window.visualViewport.addEventListener("resize", syncQaViewport);
    const returnChip = reopening
      ? field.querySelector<HTMLButtonElement>('.tchip[aria-pressed="true"]') ?? field.querySelector<HTMLButtonElement>(".tchip-manage")
      : null;
    (returnChip ?? qaTitle).focus();
  }

  $("qaForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const parsed = parseQuickAdd(qaTitle.value, ctx.ctrl.getState().T, ctx.ctrl.getTags());
    const startDate = qaStartDate.value;
    const date = parsed.date || qaDate.value;
    const pt = parseTypedTime(qaTime.value);
    if (!pt.ok) {
      setTimeInvalid(qaTime, true);
      error.show("time", "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)");
      qaTime.focus();
      return;
    }
    if (startDate && !validKey(startDate)) {
      error.show("date", "Ngày bắt đầu không hợp lệ.");
      qaStartDate.focus();
      return;
    }
    if (startDate && startDate > date) {
      error.show("date", "Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.");
      qaStartDate.focus();
      return;
    }
    const pending = collectSteps(ctx.drafts.addDraft);
    if (pending.error) { error.show("checklist", pending.error); return; }
    const draftPayload = {
      title: parsed.cleanTitle,
      time: pt.value || parsed.time || null,
      priority: (qaPriority.value === "urgent" || parsed.urgent ? "urgent" : "normal") as Priority,
      tag: ctx.drafts.addDraft.tag || parsed.tag || "",
      recurrence: ctx.drafts.addDraft.recurrence || parsed.recurrence || null,
      subtasks: pending.steps,
    };
    const mode = qaRangeMode.value === "daily" ? "daily" : "span";
    const ok =
      startDate && startDate < date
        ? ctx.ctrl.addRangeItems(draftPayload, startDate, date, mode)
        : ctx.ctrl.addItem({ ...draftPayload, startDate: null }, date, "day");
    if (!ok) {
      error.show("title", ctx.drafts.lastStatusMsg || "Không thêm được deadline.");
      qaTitle.focus();
      return;
    }
    ctx.resetAddDraft();
    qaDlg.close();
    const st = ctx.ctrl.getState();
    if (st.calView === "month" && date.slice(0, 7) !== st.view.y + "-" + pad(st.view.m + 1)) {
      ctx.ctrl.gotoDate(date);
    } else {
      ctx.actions.render();
    }
  });

  $("qaCancel").addEventListener("click", () => qaDlg.close());
  qaDlg.addEventListener("close", () => {
    if (window.visualViewport) window.visualViewport.removeEventListener("resize", syncQaViewport);
    qaDlg.style.setProperty("--kb-inset", "0px");
    if (suppressQaRestoreFocus) {
      suppressQaRestoreFocus = false;
      return;
    }
    ctx.actions.render();
    restoreDialogFocus();
  });

  return {
    openQuickAdd,
    renderQaChips,
    isQaOpen: () => qaDlg.open,
    setSuppressQaRestoreFocus: (v: boolean) => {
      suppressQaRestoreFocus = v;
    },
  };
}

export interface TagManagerApi {
  openTagManager: (triggerEl?: HTMLElement | null, opts?: { reopenQuickAdd?: boolean }) => void;
  renderTagManager: () => void;
  isTagMgrOpen: () => boolean;
}

export function initTagManagerDialog(ctx: UiContext, qaApi: QuickAddApi): TagManagerApi {
  const tagMgrDlg = $<HTMLDialogElement>("tagManagerDialog");
  const tagNewName = $<HTMLInputElement>("tagNewName");
  const tagNewColor = $<HTMLInputElement>("tagNewColor");
  const tagNewHex = $<HTMLInputElement>("tagNewHex");
  const tagNewSwatches = $("tagNewSwatches");
  const tagNewPreview = $("tagNewPreview");
  const tagAddErr = $("tagAddErr");
  const tagMgrList = $("tagMgrList");
  const tagMgrCount = $("tagMgrCount");
  const toolsPop = $<HTMLDetailsElement>("toolsPop");

  let tagMgrEditKey: string | null = null;
  let tagMgrEditDraft: { name: string; color: string; hexText: string; err: string } | null = null;
  let tagMgrConfirmDelKey: string | null = null;
  let tagMgrReturnEl: HTMLElement | null = null;
  let tagMgrReturnSelector: string | null = null;
  let tagMgrReopenQuickAdd = false;
  const tagAddState = { name: "", color: CALM_SWATCHES[0].hex, hexText: CALM_SWATCHES[0].hex };

  function buildSwatchGroup(selectedHex: string, onPick: (hex: string) => void): HTMLButtonElement[] {
    const norm = normalizeHex(selectedHex);
    return CALM_SWATCHES.map((sw) =>
      el("button", {
        type: "button",
        class: "tm-swatch",
        style: "--sw:" + sw.dot + ";--sw-bd:" + sw.bd,
        "aria-label": sw.label + " (" + sw.hex + ")",
        title: sw.label,
        "aria-pressed": norm === sw.hex ? "true" : "false",
        onclick: () => onPick(sw.hex),
      }),
    );
  }

  function syncAddPreview(): void {
    const clean = normalizeTagName(tagAddState.name);
    tagNewPreview.textContent = "#" + (clean || "nhãn-mới");
    tagNewPreview.setAttribute("style", varsForSpec(colorSpecFromHex(tagAddState.color, ctx.isDarkTheme())));
  }

  function syncAddSwatchesPressed(): void {
    const norm = normalizeHex(tagAddState.color);
    let i = 0;
    for (const btn of tagNewSwatches.children) {
      const sw = CALM_SWATCHES[i++];
      if (sw) btn.setAttribute("aria-pressed", norm === sw.hex ? "true" : "false");
    }
  }

  function syncAddControls(): void {
    tagNewName.value = tagAddState.name;
    tagNewColor.value = tagAddState.color;
    tagNewHex.value = tagAddState.hexText;
    tagNewHex.classList.remove("is-invalid");
    tagNewSwatches.replaceChildren(
      ...buildSwatchGroup(tagAddState.color, (hex) => {
        tagAddState.color = hex;
        tagAddState.hexText = hex;
        tagNewColor.value = hex;
        tagNewHex.value = hex;
        tagNewHex.classList.remove("is-invalid");
        tagAddErr.hidden = true;
        syncAddSwatchesPressed();
        syncAddPreview();
      }),
    );
    syncAddPreview();
  }

  function countTagUsage(dataList: ReturnType<UiContext["ctrl"]["getState"]>["data"]): Map<string, number> {
    const map = new Map<string, number>();
    for (const it of dataList) {
      const k = tagKey(it.tag);
      if (!k) continue;
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }

  function renderTagManager(): void {
    const s = ctx.ctrl.getState();
    const catalog = ctx.ctrl.getTags();
    const usage = countTagUsage(s.data);
    tagMgrCount.textContent = catalog.length + "/" + MAX_TAGS + " nhãn";
    syncAddPreview();

    if (tagMgrEditKey && !catalog.some((t) => tagKey(t.name) === tagMgrEditKey)) {
      tagMgrEditKey = null;
      tagMgrEditDraft = null;
    }
    if (tagMgrConfirmDelKey && !catalog.some((t) => tagKey(t.name) === tagMgrConfirmDelKey)) {
      tagMgrConfirmDelKey = null;
    }

    if (!catalog.length) {
      tagMgrList.replaceChildren(
        el("li", {
          class: "empty-box",
          text: 'Chưa có nhãn nào. Thêm nhãn mới ở trên hoặc bấm "Đặt lại nhãn mẫu".',
        }),
      );
      return;
    }

    const rows = catalog.map((entry) => {
      const k = tagKey(entry.name);
      const cnt = usage.get(k) || 0;

      if (tagMgrEditKey === k && tagMgrEditDraft) {
        const draft = tagMgrEditDraft;
        const errP = el("p", { class: "cf-err", role: "alert", hidden: !draft.err, text: draft.err || "" });
        const previewPill = el("span", {
          class: "dtag",
          style: varsForSpec(colorSpecFromHex(draft.color, ctx.isDarkTheme())),
          text: "#" + (normalizeTagName(draft.name) || entry.name),
        });
        const nameInp = el("input", {
          type: "text",
          maxlength: String(TAG_MAX),
          value: draft.name,
          "aria-label": "Tên nhãn",
          oninput: (e: Event) => {
            draft.name = (e.target as HTMLInputElement).value;
            draft.err = "";
            errP.hidden = true;
            previewPill.textContent = "#" + (normalizeTagName(draft.name) || entry.name);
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
        const syncRowColor = (nextHex: string, updateHexInp: boolean) => {
          draft.color = nextHex;
          colorInp.value = nextHex;
          if (updateHexInp) {
            draft.hexText = nextHex;
            hexInp.value = nextHex;
          }
          hexInp.classList.remove("is-invalid");
          draft.err = "";
          errP.hidden = true;
          previewPill.setAttribute("style", varsForSpec(colorSpecFromHex(nextHex, ctx.isDarkTheme())));
          let i = 0;
          for (const b of swatchRow.children) {
            const sw = CALM_SWATCHES[i++];
            if (sw) b.setAttribute("aria-pressed", nextHex === sw.hex ? "true" : "false");
          }
        };
        swatchRow.append(...buildSwatchGroup(draft.color, (hex) => syncRowColor(hex, true)));
        colorInp.addEventListener("input", () => syncRowColor(colorInp.value, true));
        hexInp.addEventListener("input", () => {
          draft.hexText = hexInp.value;
          const norm = normalizeHex(hexInp.value);
          if (norm) {
            syncRowColor(norm, false);
          } else {
            hexInp.classList.add("is-invalid");
          }
        });

        const submitEdit = (e: Event) => {
          e.preventDefault();
          const hexCheck = normalizeHex(draft.hexText);
          if (!hexCheck) {
            draft.err = "Mã màu hex không hợp lệ (dùng #RRGGBB).";
            errP.textContent = draft.err;
            errP.hidden = false;
            hexInp.classList.add("is-invalid");
            hexInp.focus();
            return;
          }
          const res = ctx.ctrl.updateTag(entry.name, draft.name, hexCheck);
          if (!res.ok) {
            draft.err = res.err || "Không cập nhật được nhãn.";
            errP.textContent = draft.err;
            errP.hidden = false;
            nameInp.focus();
            return;
          }
          tagMgrEditKey = null;
          tagMgrEditDraft = null;
          renderTagManager();
        };

        return el(
          "li",
          { class: "tm-item is-editing" },
          el(
            "form",
            { class: "tm-edit-form", novalidate: true, onsubmit: submitEdit },
            el("div", { class: "tm-edit-top" }, nameInp, previewPill),
            swatchRow,
            el(
              "div",
              { class: "tm-color-row" },
              colorInp,
              hexInp,
              el(
                "div",
                { class: "tm-edit-btns" },
                el("button", { type: "submit", class: "cbtn cbtn-pri sm", text: "Lưu" }),
                el("button", {
                  type: "button",
                  class: "cbtn sm",
                  text: "Hủy",
                  onclick: () => {
                    tagMgrEditKey = null;
                    tagMgrEditDraft = null;
                    renderTagManager();
                  },
                }),
              ),
            ),
            errP,
          ),
        );
      }

      if (tagMgrConfirmDelKey === k) {
        return el(
          "li",
          { class: "tm-item is-confirm" },
          el(
            "div",
            { class: "tm-confirm-row" },
            el(
              "span",
              { class: "tm-confirm-msg" },
              "Xóa ",
              el("strong", { text: "#" + entry.name }),
              " và gỡ khỏi ",
              el("strong", { text: String(cnt) }),
              " deadline?",
            ),
            el(
              "div",
              { class: "tm-row-acts" },
              el("button", {
                type: "button",
                class: "micro del",
                text: "Xóa nhãn",
                onclick: () => {
                  tagMgrConfirmDelKey = null;
                  ctx.ctrl.deleteTag(entry.name);
                  renderTagManager();
                },
              }),
              el("button", {
                type: "button",
                class: "micro",
                text: "Hủy",
                onclick: () => {
                  tagMgrConfirmDelKey = null;
                  renderTagManager();
                },
              }),
            ),
          ),
        );
      }

      return el(
        "li",
        { class: "tm-item" },
        el(
          "div",
          { class: "tm-row-main" },
          el("span", { class: "dtag", style: ctx.tagVarsStyle(entry.name), text: "#" + entry.name }),
          el("span", { class: "tm-cnt", text: cnt + " việc" }),
        ),
        el(
          "div",
          { class: "tm-row-acts" },
          el("button", {
            type: "button",
            class: "micro",
            text: "Sửa",
            onclick: () => {
              tagMgrConfirmDelKey = null;
              tagMgrEditKey = k;
              tagMgrEditDraft = { name: entry.name, color: entry.color, hexText: entry.color, err: "" };
              renderTagManager();
              const editInp = tagMgrList.querySelector<HTMLInputElement>(".tm-edit-top input");
              if (editInp) {
                editInp.focus();
                editInp.select();
              }
            },
          }),
          el("button", {
            type: "button",
            class: "micro del",
            text: "Xóa",
            onclick: () => {
              if (cnt === 0) {
                ctx.ctrl.deleteTag(entry.name);
                renderTagManager();
              } else {
                tagMgrEditKey = null;
                tagMgrEditDraft = null;
                tagMgrConfirmDelKey = k;
                renderTagManager();
              }
            },
          }),
        ),
      );
    });

    tagMgrList.replaceChildren(...rows);
  }

  function openTagManager(triggerEl?: HTMLElement | null, opts?: { reopenQuickAdd?: boolean }): void {
    if (ctx.ctrl.getState().readonly) return;
    tagMgrReopenQuickAdd = !!opts?.reopenQuickAdd;
    if (tagMgrReopenQuickAdd && qaApi.isQaOpen()) {
      ctx.drafts.addDraft.title = $<HTMLInputElement>("qaTitle").value;
      ctx.drafts.addDraft.time = $<HTMLInputElement>("qaTime").value;
      const priVal = $<HTMLSelectElement>("qaPriority").value;
      ctx.drafts.addDraft.priority = (priVal === "urgent" ? "urgent" : "normal") as Priority;
      qaApi.setSuppressQaRestoreFocus(true);
      $<HTMLDialogElement>("quickAddDialog").close();
      tagMgrReturnEl = null;
      tagMgrReturnSelector = null;
    } else {
      tagMgrReturnEl =
        triggerEl instanceof HTMLElement
          ? triggerEl
          : document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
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

  tagNewName.addEventListener("input", () => {
    tagAddState.name = tagNewName.value;
    tagAddErr.hidden = true;
    syncAddPreview();
  });
  tagNewColor.addEventListener("input", () => {
    tagAddState.color = tagNewColor.value;
    tagAddState.hexText = tagNewColor.value;
    tagNewHex.value = tagNewColor.value;
    tagNewHex.classList.remove("is-invalid");
    tagAddErr.hidden = true;
    syncAddSwatchesPressed();
    syncAddPreview();
  });
  tagNewHex.addEventListener("input", () => {
    tagAddState.hexText = tagNewHex.value;
    const norm = normalizeHex(tagNewHex.value);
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
  $("tagAddForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const hex = normalizeHex(tagAddState.hexText);
    if (!hex) {
      tagAddErr.textContent = "Mã màu hex không hợp lệ (dùng #RRGGBB).";
      tagAddErr.hidden = false;
      tagNewHex.classList.add("is-invalid");
      tagNewHex.focus();
      return;
    }
    const res = ctx.ctrl.addTag(tagNewName.value, hex);
    if (!res.ok) {
      tagAddErr.textContent = res.err || "Không thêm được nhãn.";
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
    ctx.ctrl.resetDefaultTags();
    renderTagManager();
  });
  $("tagMgrClose").addEventListener("click", () => tagMgrDlg.close());
  $("tagMgrDone").addEventListener("click", () => tagMgrDlg.close());
  tagMgrDlg.addEventListener("close", () => {
    tagMgrEditKey = null;
    tagMgrEditDraft = null;
    tagMgrConfirmDelKey = null;
    if (tagMgrReopenQuickAdd) {
      tagMgrReopenQuickAdd = false;
      tagMgrReturnEl = null;
      tagMgrReturnSelector = null;
      qaApi.openQuickAdd(true);
      return;
    }
    const elTarget = tagMgrReturnEl;
    const selFallback = tagMgrReturnSelector;
    tagMgrReturnEl = null;
    tagMgrReturnSelector = null;
    const isTagTargetVis = (node: HTMLElement | null): node is HTMLElement =>
      isFocusVis(node) && !(toolsPop.contains(node) && node !== $("toolsSummary") && !toolsPop.open);
    if (isTagTargetVis(elTarget)) {
      elTarget.focus();
      return;
    }
    const fromToolsPop = !!(elTarget && toolsPop.contains(elTarget));
    for (const sel of [selFallback, fromToolsPop ? "#toolsSummary" : null, "#inspAddTag .tchip-manage", "#mobBtnTags", "#btnNew", "#dockTools"]) {
      if (!sel) continue;
      const node = document.querySelector<HTMLElement>(sel);
      if (isTagTargetVis(node)) {
        node.focus();
        return;
      }
    }
  });

  return {
    openTagManager,
    renderTagManager,
    isTagMgrOpen: () => tagMgrDlg.open,
  };
}

export interface UnlockApi {
  openUnlock(id: string, trigger: HTMLElement): void;
  refresh(): void;
}

export function initUnlockDialog(ctx: UiContext): UnlockApi {
  const dialog = $<HTMLDialogElement>("unlockDialog");
  const form = $<HTMLFormElement>("unlockForm");
  const phrase = $<HTMLInputElement>("unlockPhrase");
  const title = $<HTMLTextAreaElement>("unlockTitle");
  const submit = $<HTMLButtonElement>("unlockSubmit");
  const expected = $("unlockExpectedTitle");
  $("unlockExpectedPhrase").textContent = UNLOCK_PHRASE;
  let id: string | null = null;
  let rowKey: string | null = null;

  function refresh(): void {
    if (!dialog.open) return;
    const state = ctx.ctrl.getState();
    const it = state.items.find(item => item.id === id);
    if (state.readonly || !it?.locked) {
      dialog.close();
      return;
    }
    expected.textContent = it.title;
    submit.disabled = !matchesUnlockConfirmation(it.title, phrase.value, title.value);
  }

  form.addEventListener("input", refresh);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (id && ctx.ctrl.unlockItem(id, phrase.value, title.value)) dialog.close();
    else refresh();
  });
  $("unlockCancel").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    id = null;
    const row = rowKey ? document.querySelector(rowKey) : null;
    rowKey = null;
    for (const target of [row?.querySelector<HTMLElement>(".task-lock"), row?.querySelector<HTMLElement>(".dmore"),
      document.querySelector<HTMLElement>("#dayDetailDialog[open] #dayDlgClose"), $("btnNew"), $("dockNew")]) {
      if (target && isFocusVis(target)) {
        target.focus({ preventScroll: true });
        break;
      }
    }
  });

  return {
    refresh,
    openUnlock(itemId: string, trigger: HTMLElement): void {
      const state = ctx.ctrl.getState();
      if (dialog.open || state.readonly || !state.items.find(it => it.id === itemId)?.locked) return;
      id = itemId;
      rowKey = focusKey(trigger.closest("li.ditem"));
      form.reset();
      dialog.showModal();
      refresh();
      phrase.focus();
    },
  };
}

export interface ReplanApi {
  openReplan: (trigger?: HTMLElement | null) => void;
  recolorReplanTags: () => void;
  isReplanOpen: () => boolean;
}

export function initReplanDialog(ctx: UiContext): ReplanApi {
  const rpDlg = $<HTMLDialogElement>("replanDialog");
  const rp: { queue: string[]; idx: number } = { queue: [], idx: 0 };
  $("replanClose").append(svgIcon("close", 16));

  function rpCurrent() {
    const items = ctx.ctrl.getState().items;
    while (rp.idx < rp.queue.length) {
      const it = items.find((x) => x.id === rp.queue[rp.idx]);
      if (it && !it.done) return it;
      rp.idx++;
    }
    return null;
  }

  function rpLoadText(n: number): string {
    if (n === 0) return "Chưa có việc";
    return n + " việc" + (n >= DAY_LOAD_HEAVY ? " · đã nhiều" : "");
  }

  function rpAct(id: string, updatedAt: number, action: "move" | "done" | "drop" | "skip", date?: string): void {
    const current = rpCurrent();
    if (current?.id === id && current.updatedAt === updatedAt && ctx.ctrl.replanStep(id, action, date)) rp.idx++;
    renderReplan(true);
  }

  function rpMoveRestToday(): void {
    const s = ctx.ctrl.getState();
    for (; rp.idx < rp.queue.length; rp.idx++) {
      const it = s.items.find((x) => x.id === rp.queue[rp.idx]);
      if (it && !it.done) ctx.ctrl.replanStep(it.id, "move", s.T);
    }
    renderReplan(true);
  }

  function renderReplan(focusFirst: boolean): void {
    const it = rpCurrent();
    if (!it) {
      if (rpDlg.open) rpDlg.close();
      return;
    }
    const s = ctx.ctrl.getState();
    const total = rp.queue.length;
    $("replanProgress").textContent =
      "Việc " + (rp.idx + 1) + "/" + total + " · chọn một ngày cụ thể, không cần dồn hết vào hôm nay.";
    const self = new Set([it.id]);
    const late = -diff(s.T, it.date);
    const opts = replanOptions(s.T).map((o, i) => {
      const n = openLoad(s.items, o.date, self);
      return el(
        "button",
        {
          type: "button",
          class: "rp-opt" + (n >= DAY_LOAD_HEAVY ? " heavy" : ""),
          "aria-keyshortcuts": String(i + 1),
          onclick: () => rpAct(it.id, it.updatedAt, "move", o.date),
        },
        el("span", { class: "rp-opt-top" }, el("strong", { text: o.label }), el("kbd", { text: String(i + 1) })),
        el("span", { class: "rp-opt-date", text: shortDow(o.date) + " " + fmtDM(o.date) }),
        el("span", { class: "rp-opt-load", text: rpLoadText(n) }),
      );
    });

    const custom = el("input", {
      type: "date",
      id: "rpDate",
      min: s.T,
      value: addDays(s.T, 2),
      "aria-label": "Chọn ngày khác",
    });
    const customLoad = el("span", { class: "rp-custom-load" });
    const syncCustom = () => {
      customLoad.textContent = validKey(custom.value) ? rpLoadText(openLoad(s.items, custom.value, self)) : "";
    };
    custom.addEventListener("input", syncCustom);
    syncCustom();

    const restIds = new Set<string>();
    for (let i = rp.idx; i < rp.queue.length; i++) {
      const r = s.items.find((x) => x.id === rp.queue[i]);
      if (r && !r.done) restIds.add(r.id);
    }
    const restCount = restIds.size;
    let restBtn: HTMLButtonElement | null = null;
    if (restCount > 1) {
      const todayAfterMove = openLoad(s.items, s.T, restIds) + restCount;
      const suffix = todayAfterMove >= DAY_LOAD_HEAVY ? " · hôm nay sẽ có " + todayAfterMove + " việc" : "";
      restBtn = el("button", {
        type: "button",
        class: "rp-rest",
        text: "Dời cả " + restCount + " việc còn lại sang hôm nay" + suffix,
        onclick: () => {
          const current = rpCurrent();
          if (current?.id === it.id && current.updatedAt === it.updatedAt) rpMoveRestToday();
          else renderReplan(true);
        },
      });
    }

    const bodyChildren: HTMLElement[] = [
      el(
        "div",
        {
          class: "rp-item",
          style: it.tag ? ctx.tagVarsStyle(it.tag) : null,
          "data-rp-tag": it.tag || null,
        },
        el("p", { class: "rp-title", text: it.title }),
        el(
          "p",
          { class: "rp-meta" },
          el("span", { text: "Hạn cũ: " + longFmt(it.date) + (it.time ? " · " + it.time : "") }),
          el("span", { class: "rp-late", text: late > 0 ? "đã qua " + late + " ngày" : "đã qua giờ" }),
          it.priority === "urgent" ? el("span", { class: "pill-urg", text: "Gấp" }) : null,
          it.locked ? el("span", { text: "Đã khóa" }) : null,
          it.tag
            ? el("span", {
                class: "dtag",
                style: ctx.tagVarsStyle(it.tag),
                "data-rp-tag": it.tag,
                text: "#" + it.tag,
              })
            : null,
        ),
      ),
      el("p", { class: "rp-q", text: "Bạn sẽ làm việc này vào ngày nào?" }),
      el("div", { class: "rp-opts" }, opts),
      el(
        "form",
        {
          class: "rp-custom",
          onsubmit: (e: Event) => {
            e.preventDefault();
            if (validKey(custom.value)) rpAct(it.id, it.updatedAt, "move", custom.value);
          },
        },
        custom,
        customLoad,
        el("button", { type: "submit", class: "cbtn", text: "Dời tới ngày này" }),
      ),
      el(
        "div",
        { class: "rp-alt" },
        el("button", { type: "button", class: "cbtn", disabled: it.locked, onclick: () => rpAct(it.id, it.updatedAt, "done") }, svgIcon("check", 14), "Đã xong rồi"),
        el("button", { type: "button", class: "cbtn", disabled: it.locked, text: "Không làm nữa", onclick: () => rpAct(it.id, it.updatedAt, "drop") }),
        el("button", { type: "button", class: "cbtn", text: "Để sau", onclick: () => rpAct(it.id, it.updatedAt, "skip") }),
      ),
    ];
    if (restBtn) bodyChildren.push(restBtn);

    $("replanBody").replaceChildren(...bodyChildren);
    if (focusFirst) {
      $("replanBody").querySelector<HTMLElement>(".rp-opt")?.focus();
    }
  }

  let rpTrigger: HTMLElement | null = null;
  function restoreReplanFocus(): void {
    const t = rpTrigger;
    rpTrigger = null;
    if (t && isFocusVis(t)) {
      t.focus();
      return;
    }
    if (t && t.classList && t.classList.contains("rescue-btn")) {
      const fresh = document.querySelector<HTMLElement>("#overdueModule .rescue-btn");
      if (fresh && isFocusVis(fresh)) {
        fresh.focus();
        return;
      }
    }
    const ovPill = document.getElementById("pillOverdue");
    if (ovPill && isFocusVis(ovPill)) {
      ovPill.focus();
      return;
    }
    const agHead = document.querySelector<HTMLElement>("#agendaModule h2");
    if (agHead && isFocusVis(agHead)) {
      if (!agHead.hasAttribute("tabindex")) agHead.tabIndex = -1;
      agHead.focus();
    }
  }

  function openReplan(trigger?: HTMLElement | null): void {
    if (ctx.ctrl.getState().readonly || rpDlg.open) return;
    rp.queue = ctx.ctrl.beginReplan();
    rp.idx = 0;
    if (!rp.queue.length) {
      ctx.ctrl.endReplan();
      return;
    }
    rpTrigger =
      trigger instanceof HTMLElement
        ? trigger
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    if (trigger && trigger.blur) trigger.blur();
    renderReplan(false);
    rpDlg.showModal();
    $("replanBody").querySelector<HTMLElement>(".rp-opt")?.focus();
  }

  $("replanClose").addEventListener("click", () => rpDlg.close());
  rpDlg.addEventListener("close", () => {
    ctx.ctrl.endReplan();
    restoreReplanFocus();
  });
  rpDlg.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement | null;
    if (t?.matches && t.matches("input, textarea, select")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 4) {
      const btn = $("replanBody").querySelectorAll<HTMLElement>(".rp-opt")[n - 1];
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    }
  });

  return {
    openReplan,
    recolorReplanTags: () => {
      if (!rpDlg.open) return;
      rpDlg.querySelectorAll<HTMLElement>("[data-rp-tag]").forEach((n) => {
        n.style.cssText = ctx.tagVarsStyle(n.dataset.rpTag || "");
      });
    },
    isReplanOpen: () => rpDlg.open,
  };
}

export function initHelpDialog(toolsPop: HTMLDetailsElement): { openHelp: () => void } {
  const helpDlg = $<HTMLDialogElement>("helpDialog");
  function openHelp(): void {
    if (helpDlg.open) return;
    if (toolsPop.open) toolsPop.open = false;
    captureFocus();
    helpDlg.showModal();
  }
  helpDlg.addEventListener("close", restoreDialogFocus);
  $("btnHelp").addEventListener("click", () => openHelp());
  $("mobBtnHelp").addEventListener("click", () => openHelp());
  $("kbdHintMore").addEventListener("click", () => openHelp());
  return { openHelp };
}
