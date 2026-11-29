import {
  badge,
  genId,
  subtaskProgress,
  RECURRENCE_LABELS,
  fmtDM,
  isOverdue,
  shortDow,
  spanInfo,
  tagKey,
  TITLE_MAX,
} from "../../shared/logic";
import type { DeadlineBadge, DeadlineItem, Priority, RecurrenceRule, Subtask } from "../../shared/types";
import { buildTimeBox, parseTypedTime, setTimeInvalid } from "./clock";
import { $, chevronIcon, el, isMobile, svgIcon, warnIcon } from "./dom";
import { sentence } from "./state";
import type { AddDraft, UiContext } from "./ui-context";

const tagChipSyncMap = new WeakMap<HTMLInputElement, () => void>();
const openChecklists = new Set<string>();
const checklistUndo = new WeakMap<string[], { index: number; value: string }>();
export function collectSteps(draft: AddDraft): { steps: Subtask[]; error: string } {
  const lines = draft.steps.map(line => line.trim()).filter(Boolean);
  if (lines.length > 20) return { steps: [], error: "Các bước: tối đa 20 bước." };
  if (lines.some(line => line.length > 120)) return { steps: [], error: "Mỗi bước tối đa 120 ký tự." };
  return { steps: lines.map(text => ({ id: genId(), text, done: false })), error: "" };
}

// Capture before title, checklist and time inputs handle plain Enter.
export function bindCreateShortcut(form: HTMLFormElement): void {
  form.addEventListener("keydown", e => {
    if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    if (!e.repeat && !e.altKey && !e.shiftKey) form.requestSubmit();
  }, true);
}

export function createErrorState(draft: AddDraft, node: HTMLElement) {
  const show = (field: string, message: string) => {
    draft.error = message ? { field, message } : null;
    node.textContent = message;
    node.hidden = !message;
  };
  const restore = () => show(draft.error?.field || "", draft.error?.message || "");
  const clear = (field: string) => { if (draft.error?.field === field) show(field, ""); };
  restore();
  return { show, clear, restore };
}

export function createChecklist(draft: AddDraft, id: string, onError: (message: string) => void, undoEnabled = false): HTMLElement {
  const rows = draft.steps;
  const rowsNode = el("div", { class: "insp-checklist-rows" });
  const more = el("button", { type: "button", class: "micro insp-checklist-more", onclick: () => addRow() }, svgIcon("plus", 12), "Thêm bước");
  const capacity = el("span", { id: id + "Capacity", class: "insp-checklist-capacity", text: "Checklist tối đa 20 dòng.", hidden: true });
  const status = undoEnabled ? el("span", { class: "sr-only", role: "status" }) : null;
  const undoReason = undoEnabled ? el("span", { id: id + "UndoReason", class: "sr-only", text: "Xóa nội dung một dòng trước khi hoàn tác; checklist tối đa 20 dòng." }) : null;
  const undo = undoEnabled ? el("button", { type: "button", class: "micro insp-checklist-undo", text: "Hoàn tác", onclick: () => {
    const removed = checklistUndo.get(rows);
    if (!removed) return;
    let index = Math.min(removed.index, rows.length);
    if (rows.length >= 20) {
      const blank = rows.findLastIndex(row => !row.trim());
      if (blank < 0) return;
      rows.splice(blank, 1);
      if (blank < index) index--;
    }
    rows.splice(index, 0, removed.value);
    checklistUndo.delete(rows);
    renderRows();
    focusRow(index);
    if (status) status.textContent = "Đã khôi phục bước.";
  } }) : null;
  const focusRow = (index: number) => rowsNode.querySelectorAll<HTMLInputElement>("input")[index]?.focus();
  const addRow = () => {
    if (rows.length >= 20) return;
    rows.push("");
    renderRows();
    focusRow(rows.length - 1);
  };
  const syncUndo = () => {
    if (undo) {
      undo.hidden = !checklistUndo.has(rows);
      undo.disabled = rows.length >= 20 && !rows.some(row => !row.trim());
      if (undo.disabled) {
        undo.setAttribute("aria-describedby", id + "UndoReason");
        undo.title = "Xóa nội dung một dòng trước khi hoàn tác; checklist tối đa 20 dòng.";
      } else {
        undo.removeAttribute("aria-describedby");
        undo.removeAttribute("title");
      }
    }
  };
  const renderRows = () => {
    more.disabled = rows.length >= 20;
    capacity.hidden = !more.disabled;
    if (more.disabled) more.setAttribute("aria-describedby", id + "Capacity");
    else more.removeAttribute("aria-describedby");
    syncUndo();
    rowsNode.replaceChildren(...rows.map((value, index) => {
      const input = el("input", {
        type: "text", maxlength: "120", value,
        placeholder: index === 0 ? "Nhập bước thực hiện" : "",
        "aria-label": "Bước thực hiện " + (index + 1),
        oninput: (e: Event) => {
          rows[index] = (e.target as HTMLInputElement).value;
          if (undoEnabled) syncUndo();
          onError("");
        },
        onkeydown: (e: KeyboardEvent) => {
          if (e.key !== "Enter" || e.isComposing) return;
          e.preventDefault();
          if (index + 1 < rows.length) focusRow(index + 1);
          else addRow();
        },
        onpaste: (e: ClipboardEvent) => {
          const text = e.clipboardData?.getData("text/plain") ?? "";
          if (!/[\r\n]/.test(text)) return;
          e.preventDefault();
          const lines = text.split(/\r\n|\r|\n/)
            .map(line => line.replace(/^\s*(?:[•○‣◦▪●*+\-]|\d+[.)])(?:\s+|$)/, "").trim())
            .filter(Boolean);
          if (!lines.length) return;
          const start = input.selectionStart ?? 0;
          const end = input.selectionEnd ?? start;
          lines[0] = input.value.slice(0, start) + lines[0];
          lines[lines.length - 1] += input.value.slice(end);
          const next = rows.slice();
          next[index] = lines[0];
          let target = index;
          for (const line of lines.slice(1)) {
            target++;
            if (target < next.length && !next[target].trim()) next[target] = line;
            else next.splice(target, 0, line);
          }
          if (next.length > 20) {
            onError("Các bước: tối đa 20 bước.");
            return;
          }
          if (lines.some(line => line.length > 120)) {
            onError("Mỗi bước tối đa 120 ký tự.");
            return;
          }
          rows.splice(0, rows.length, ...next);
          onError("");
          renderRows();
          focusRow(target);
        },
      });
      return el("div", { class: "insp-checklist-row" }, input,
        el("button", { type: "button", class: "micro del", text: "Xóa", "aria-label": "Xóa bước " + (index + 1), onclick: () => {
          if (undoEnabled && rows[index].trim()) {
            checklistUndo.set(rows, { index, value: rows[index] });
            if (status) status.textContent = "Đã xóa bước. Có thể hoàn tác.";
          }
          rows.splice(index, 1);
          onError("");
          renderRows();
          if (rows.length) focusRow(Math.min(index, rows.length - 1)); else more.focus();
        } }));
    }));
  };
  const body = el("div", { id, role: "group", "aria-label": "Các bước", hidden: !draft.stepsOpen }, rowsNode,
    el("div", { class: "insp-checklist-actions" }, more, undo, undoReason, status, capacity));
  const toggle: HTMLButtonElement = el("button", { type: "button", class: "micro steps-toggle", "aria-expanded": String(draft.stepsOpen),
    "aria-controls": id, onclick: () => {
      draft.stepsOpen = !draft.stepsOpen;
      body.hidden = !draft.stepsOpen;
      editor.classList.toggle("insp-checklist-box", draft.stepsOpen);
      toggle.setAttribute("aria-expanded", String(draft.stepsOpen));
      if (draft.stepsOpen) { if (!rows.length) addRow(); else focusRow(0); }
    } }, "Checklist", chevronIcon(12));
  const editor = el("div", { class: "checklist-editor full" + (draft.stepsOpen ? " insp-checklist-box" : "") }, toggle, body);
  renderRows();
  return editor;
}

export function createTagField(ctx: UiContext, id: string, quick = false) {
  const chips = el("div", { id });
  const refresh = () => chips.replaceChildren(tagChips(ctx, ctx.drafts.addDraft, undefined, { fromQuickAdd: quick }));
  refresh();
  return { field: el("div", { class: "cf-fld full" }, el("span", { class: "create-tag-label", text: "Nhãn" }), chips), refresh };
}

export function recurrenceSelect(value: RecurrenceRule | null, onChange: (value: RecurrenceRule | null) => void, id?: string): HTMLSelectElement {
  return el("select", { id, "aria-label": "Lặp lại", onchange: (e: Event) => onChange(((e.target as HTMLSelectElement).value || null) as RecurrenceRule | null) },
    el("option", { value: "", text: "Không lặp", selected: !value }),
    (Object.keys(RECURRENCE_LABELS) as RecurrenceRule[]).map(rule => el("option", { value: rule, text: RECURRENCE_LABELS[rule], selected: value === rule })));
}

export function checklistEditor(subtasks: Subtask[]): HTMLElement {
  const list = el("div", { class: "checklist-list" });
  let renderRows = () => {};
  const renderList = () => {
    list.replaceChildren(...subtasks.map((sub, index) => el("div", { class: "checklist-item" },
      el("input", { type: "checkbox", checked: sub.done, "aria-label": "Hoàn thành: " + sub.text, onchange: (e: Event) => { sub.done = (e.target as HTMLInputElement).checked; } }),
      el("span", { text: sub.text }),
      el("button", { type: "button", class: "micro del", text: "Xóa", "aria-label": "Xóa: " + sub.text, onclick: () => { subtasks.splice(index, 1); renderList(); renderRows(); } }),
    )));
  };
  const input = el("input", { type: "text", maxlength: "120", placeholder: "Thêm bước thực hiện", "aria-label": "Bước thực hiện mới" });
  renderRows = () => { input.disabled = subtasks.length >= 20; };
  const add = () => {
    const text = input.value.trim();
    if (!text || subtasks.length >= 20) return;
    subtasks.push({ id: genId(), text, done: false });
    input.value = "";
    renderList();
    renderRows();
    input.focus();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
  renderList();
  renderRows();
  return el("div", { class: "checklist-editor full" }, el("label", { text: "Các bước" }), list,
    el("div", { class: "checklist-add" }, input, el("button", { type: "button", class: "micro", text: "Thêm", onclick: add })));
}
const tagChipBoundSet = new WeakSet<HTMLInputElement>();

export interface TagChipDraft {
  tag: string;
}

export function syncChipGroup(wrap: HTMLElement, draft: TagChipDraft): void {
  const cur = tagKey(draft.tag);
  for (const child of wrap.children) {
    const b = child as HTMLElement;
    if (!b.dataset.k) continue;
    b.setAttribute("aria-pressed", cur && b.dataset.k === cur ? "true" : "false");
  }
}

export function tagChips(
  ctx: UiContext,
  draft: TagChipDraft,
  input?: HTMLInputElement,
  opts?: { fromQuickAdd?: boolean },
): HTMLDivElement {
  const wrap = el("div", { class: "tchips", role: "group", "aria-label": "Chọn nhanh loại" });
  const sync = () => syncChipGroup(wrap, draft);
  const catalog = ctx.ctrl.getTags();
  for (const t of catalog) {
    const k = tagKey(t.name);
    wrap.append(
      el(
        "button",
        {
          type: "button",
          class: "tchip",
          "data-k": k,
          style: ctx.tagVarsStyle(t.name),
          "aria-pressed": "false",
          onclick: () => {
            draft.tag = tagKey(draft.tag) === k ? "" : t.name;
            if (input) input.value = draft.tag;
            sync();
          },
        },
        el("span", { class: "lg-dot" }),
        t.name,
      ),
    );
  }
  if (!ctx.ctrl.getState().readonly) {
    wrap.append(
      el(
        "button",
        {
          type: "button",
          class: "tchip tchip-manage",
          onclick: (e: Event) => {
            ctx.actions.openTagManager(e.currentTarget as HTMLElement, {
              reopenQuickAdd: !!opts?.fromQuickAdd,
            });
          },
        },
        "+ Quản lý",
      ),
    );
  }
  if (input) {
    tagChipSyncMap.set(input, sync);
    if (!tagChipBoundSet.has(input)) {
      input.addEventListener("input", () => {
        tagChipSyncMap.get(input)?.();
      });
      tagChipBoundSet.add(input);
    }
  }
  sync();
  return wrap;
}

export function badgeNode(b: DeadlineBadge | null): HTMLSpanElement | null {
  if (!b) return null;
  return el(
    "span",
    { class: "dbadge " + b.kind },
    b.kind === "over" ? warnIcon(11) : null,
    sentence(b.text),
  );
}

export function renderDenseRow(
  ctx: UiContext,
  it: DeadlineItem,
  where: string,
  showDate: boolean,
  contextDate: string | null = null,
): HTMLLIElement {
  const s = ctx.ctrl.getState();
  if (!s.readonly && s.editingId === it.id && s.editingWhere === where) {
    if (!ctx.drafts.editDraft || ctx.drafts.editDraft._id !== it.id) {
      ctx.drafts.editDraft = {
        _id: it.id,
        title: it.title,
        startDate: it.startDate || "",
        date: it.date,
        time: it.time || "",
        priority: it.priority,
        tag: it.tag,
        recurrence: it.recurrence || null,
        subtasks: (it.subtasks || []).map((sub) => ({ ...sub })),
      };
    }
    const editDraft = ctx.drafts.editDraft;
    const editTag = el("input", {
      type: "text",
      list: "tagList",
      value: editDraft.tag,
      oninput: (e: Event) => {
        editDraft.tag = (e.target as HTMLInputElement).value;
      },
    });
    const editErr = el("p", { class: "cf-err full", role: "alert", hidden: true });
    const clearEditErr = () => {
      editErr.hidden = true;
      editErr.textContent = "";
    };
    const editTimeBox = buildTimeBox({
      value: editDraft.time,
      ariaLabel: "Giờ",
      onChange: (v) => {
        editDraft.time = v;
      },
      onClearErr: clearEditErr,
    });
    return el(
      "li",
      { class: "ditem ditem-edit", "data-id": it.id },
      el(
        "form",
        {
          class: "compact-form",
          style: "margin:0;",
          novalidate: true,
          onsubmit: (e: Event) => {
            e.preventDefault();
            clearEditErr();
            const pt = parseTypedTime(editDraft.time);
            if (!pt.ok) {
              setTimeInvalid(editTimeBox.input, true);
              editErr.textContent = "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)";
              editErr.hidden = false;
              ctx.ctrl.say("Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)", true);
              editTimeBox.input.focus();
              return;
            }
            if (editDraft.startDate && editDraft.startDate > editDraft.date) {
              editErr.textContent = "Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.";
              editErr.hidden = false;
              ctx.ctrl.say(editErr.textContent, true);
              return;
            }
            if (
              ctx.ctrl.saveEdit(it.id, {
                title: editDraft.title,
                startDate: editDraft.startDate || null,
                subtasks: editDraft.subtasks,
                date: editDraft.date,
                time: pt.value || null,
                priority: editDraft.priority,
                tag: editDraft.tag,
                recurrence: editDraft.recurrence,
              })
            ) {
              ctx.drafts.editDraft = null;
            }
          },
        },
        el(
          "div",
          { class: "cf-fld full" },
          el("label", { text: "Tên việc" }),
          el("input", {
            type: "text",
            value: editDraft.title,
            maxlength: String(TITLE_MAX),
            oninput: (e: Event) => {
              editDraft.title = (e.target as HTMLInputElement).value;
            },
          }),
        ),
        el(
          "div",
          { class: "cf-fld" },
          el("label", { text: "Từ ngày (tùy chọn)" }),
          el("input", {
            type: "date",
            value: editDraft.startDate,
            oninput: (e: Event) => {
              editDraft.startDate = (e.target as HTMLInputElement).value;
              clearEditErr();
            },
          }),
        ),
        el(
          "div",
          { class: "cf-fld" },
          el("label", { text: "Đến ngày" }),
          el("input", {
            type: "date",
            value: editDraft.date,
            oninput: (e: Event) => {
              editDraft.date = (e.target as HTMLInputElement).value;
              clearEditErr();
            },
          }),
        ),
        el("div", { class: "cf-fld" }, el("label", { text: "Giờ" }), editTimeBox.box),
        el(
          "div",
          { class: "cf-fld" },
          el("label", { text: "Ưu tiên" }),
          el(
            "select",
            {
              onchange: (e: Event) => {
                const v = (e.target as HTMLSelectElement).value;
                editDraft.priority = (v === "urgent" ? "urgent" : "normal") as Priority;
              },
            },
            el("option", { value: "normal", text: "Thường", selected: editDraft.priority !== "urgent" }),
            el("option", { value: "urgent", text: "Gấp", selected: editDraft.priority === "urgent" }),
          ),
        ),
        el("div", { class: "cf-fld" }, el("label", { text: "Lặp lại" }), recurrenceSelect(editDraft.recurrence, value => { editDraft.recurrence = value; })),
        el("div", { class: "cf-fld" }, el("label", { text: "Nhãn" }), editTag),
        el("div", { class: "full" }, tagChips(ctx, editDraft, editTag)),
        editErr,
        checklistEditor(editDraft.subtasks),
        el(
          "div",
          { class: "full", style: "display:flex;gap:6px;margin-top:2px;" },
          el("button", { type: "submit", class: "cbtn cbtn-pri", text: "Lưu" }),
          el("button", {
            type: "button",
            class: "cbtn",
            text: "Hủy",
            onclick: () => {
              ctx.drafts.editDraft = null;
              ctx.ctrl.cancelEdit();
            },
          }),
        ),
      ),
    );
  }

  const b = badge(it, s.T, s.NOW);
  const ov = !it.done && isOverdue(it, s.T, s.NOW);
  const today = !it.done && !ov && it.date === s.T;
  const urg = !it.done && it.priority === "urgent";
  const cls = ["ditem"];
  if (it.done) cls.push("done");
  else {
    if (ov) cls.push("ov");
    else if (today) cls.push("today");
    if (urg) cls.push("urg");
  }
  const actsOpen = !s.readonly && ctx.drafts.openActsId === it.id;
  if (actsOpen) cls.push("acts-open");
  const rowAttrs: Record<string, unknown> = { class: cls.join(" "), "data-id": it.id };
  if (it.tag) rowAttrs.style = ctx.tagVarsStyle(it.tag);

  const sp = it.startDate ? spanInfo(it, contextDate || it.date) : null;
  const hasSpanChip = Boolean(sp && sp.isSpan && sp.role !== "outside" && !!contextDate);
  const roleText =
    sp && hasSpanChip
      ? sp.role === "start"
        ? "Bắt đầu"
        : sp.role === "end"
          ? "Hạn chót"
          : "Ngày " + sp.dayIndex + "/" + sp.totalDays
      : "";
  const dateText = it.startDate
    ? fmtDM(it.startDate) + " → " + fmtDM(it.date)
    : shortDow(it.date) + " " + fmtDM(it.date);
  const progress = subtaskProgress(it);
  const checklist = progress ? el("div", { class: "checklist-mini", hidden: !openChecklists.has(it.id) },
    (it.subtasks || []).map((sub) => el("label", { class: "checklist-item" },
      el("input", { type: "checkbox", checked: sub.done, disabled: s.readonly, "aria-label": "Hoàn thành: " + sub.text,
        onchange: (e: Event) => ctx.ctrl.toggleSubtask(it.id, sub.id, (e.target as HTMLInputElement).checked) }),
      el("span", { text: sub.text }),
    ))) : null;

  return el(
    "li",
    rowAttrs,
    s.readonly
      ? el("span", { class: "chk-hit" }, it.done ? svgIcon("check", 15) : null)
      : el(
          "label",
          { class: "chk-hit" },
          el("input", {
            type: "checkbox",
            class: "chk",
            checked: it.done,
            disabled: it.locked,
            "aria-label": "Hoàn thành: " + it.title,
            onchange: (e: Event) => ctx.ctrl.toggleDone(it.id, (e.target as HTMLInputElement).checked),
          }),
        ),
    el(
      "div",
      { class: "dbody" },
      el(
        "div",
        { class: "dl1" },
        it.time ? el("span", { class: "dtm", text: it.time }) : null,
        it.priority === "urgent" && !it.done ? el("span", { class: "pill-urg", text: "Gấp" }) : null,
        el("span", { class: "dttl", text: it.title }),
        it.locked ? el("span", { class: "dlock", role: "img", "aria-label": "Đã khóa", title: "Đã khóa" }, svgIcon("lock", 14)) : null,
      ),
      !showDate && !b && !it.tag && !it.startDate && !progress && !it.recurrence
        ? null
        : el(
            "div",
            { class: "dl2" },
            showDate
              ? el("button", {
                  type: "button",
                  class: "djump",
                  text: dateText,
                  onclick: () => {
                    if (isMobile()) ctx.drafts.mobTab = "cal";
                    ctx.ctrl.gotoDate(it.date);
                    const dialog = $<HTMLDialogElement>("dayDetailDialog");
                    if (!dialog.open) dialog.showModal();
                  },
                })
              : it.startDate
                ? el("span", { class: "d-span-range", text: dateText })
                : null,
            hasSpanChip && sp ? el("span", { class: "d-span-chip role-" + sp.role, text: roleText }) : null,
            badgeNode(b),
            it.tag ? el("span", { class: "dtag", style: ctx.tagVarsStyle(it.tag), text: "#" + it.tag }) : null,
            it.recurrence ? el("span", { class: "recurrence-pill", text: "🔄 " + RECURRENCE_LABELS[it.recurrence] }) : null,
            progress && checklist ? el("button", { type: "button", class: "checklist-pill", text: `☑ ${progress.done}/${progress.total}`,
              "aria-expanded": openChecklists.has(it.id) ? "true" : "false", "aria-label": `Checklist ${progress.done}/${progress.total}`,
              onclick: (e: Event) => { const open = checklist.hidden; checklist.hidden = !open; if (open) openChecklists.add(it.id); else openChecklists.delete(it.id); (e.currentTarget as HTMLElement).setAttribute("aria-expanded", String(open)); } }) : null,
          ),
      progress ? el("div", { class: "checklist-progress", "aria-hidden": "true" }, el("div", { style: `width:${progress.pct}%` })) : null,
      checklist,
      !s.readonly
        ? el(
            "div",
            { class: "dacts", id: "acts-" + where + "-" + it.id },
            !it.done
              ? el("button", {
                  type: "button",
                  class: "micro",
                  title: "Dời thêm 1 ngày (M)",
                  "aria-label": "Dời thêm 1 ngày: " + it.title,
                  "aria-keyshortcuts": "M",
                  text: "+1 ngày",
                  onclick: () => ctx.ctrl.rescheduleItem(it.id, "plus1"),
                })
              : null,
            !it.done
              ? el("button", {
                  type: "button",
                  class: "micro task-lock",
                  "aria-label": (it.locked ? "Mở khóa: " : "Khóa: ") + it.title,
                  text: it.locked ? "Mở khóa" : "Khóa",
                  onclick: (e: Event) => {
                    if (it.locked) ctx.actions.openUnlock(it.id, e.currentTarget as HTMLElement);
                    else ctx.ctrl.lockItem(it.id);
                  },
                })
              : null,
            el("button", {
              type: "button",
              class: "micro",
              title: "Sửa (E)",
              "aria-label": "Sửa: " + it.title,
              "aria-keyshortcuts": "E",
              text: "Sửa",
              onclick: () => {
                ctx.drafts.editDraft = null;
                ctx.ctrl.startEdit(it.id, where);
              },
            }),
            el("button", {
              type: "button",
              class: "micro del",
              disabled: it.locked,
              title: "Xóa (Del)",
              "aria-label": "Xóa: " + it.title,
              "aria-keyshortcuts": "Delete",
              text: "Xóa",
              onclick: () => ctx.ctrl.deleteItem(it.id),
            }),
          )
        : null,
    ),
    // Mobile: gom 4 nút thao tác vào nút "⋯" mở hàng thao tác tại chỗ để dòng gọn gàng
    !s.readonly
      ? el(
          "button",
          {
            type: "button",
            class: "dmore",
            "aria-label": "Thao tác: " + it.title,
            "aria-expanded": actsOpen ? "true" : "false",
            "aria-controls": "acts-" + where + "-" + it.id,
            onclick: (e: Event) => {
              const btn = e.currentTarget as HTMLButtonElement;
              const li = btn.closest("li.ditem") as HTMLLIElement | null;
              if (!li) return;
              const open = !li.classList.contains("acts-open");
              document.querySelectorAll("li.ditem.acts-open").forEach((n) => {
                n.classList.remove("acts-open");
                n.querySelector(".dmore")?.setAttribute("aria-expanded", "false");
              });
              ctx.drafts.openActsId = open ? it.id : null;
              li.classList.toggle("acts-open", open);
              btn.setAttribute("aria-expanded", open ? "true" : "false");
              if (open) {
                // Chặn chạm vào hàng nút trong 350ms đầu: chạm đúp vào "⋯" không thể rơi trúng nút nào
                const acts = li.querySelector(".dacts");
                if (acts) {
                  acts.classList.add("arming");
                  setTimeout(() => acts.classList.remove("arming"), 350);
                }
                const dock = $("mobDock");
                const dockTop =
                  dock && dock.getClientRects().length ? dock.getBoundingClientRect().top : window.innerHeight;
                const overlap = li.getBoundingClientRect().bottom + 8 - dockTop;
                if (overlap > 0) {
                  window.scrollBy({
                    top: overlap,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                  });
                }
              }
            },
          },
          svgIcon("more", 18),
        )
      : null,
  );
}
