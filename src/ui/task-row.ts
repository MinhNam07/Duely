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
import { $, el, isMobile, svgIcon, warnIcon } from "./dom";
import { sentence } from "./state";
import type { UiContext } from "./ui-context";

const tagChipSyncMap = new WeakMap<HTMLInputElement, () => void>();
const openChecklists = new Set<string>();

export function recurrenceSelect(value: RecurrenceRule | null, onChange: (value: RecurrenceRule | null) => void, id?: string): HTMLSelectElement {
  return el("select", { id, "aria-label": "Lặp lại", onchange: (e: Event) => onChange(((e.target as HTMLSelectElement).value || null) as RecurrenceRule | null) },
    el("option", { value: "", text: "Không lặp", selected: !value }),
    (Object.keys(RECURRENCE_LABELS) as RecurrenceRule[]).map(rule => el("option", { value: rule, text: RECURRENCE_LABELS[rule], selected: value === rule })));
}

export function checklistEditor(subtasks: Subtask[]): HTMLElement {
  const list = el("div", { class: "checklist-list" });
  const input = el("input", { type: "text", maxlength: "120", placeholder: "Thêm bước thực hiện", "aria-label": "Bước thực hiện mới" });
  const add = () => {
    const text = input.value.trim();
    if (!text || subtasks.length >= 20) return;
    subtasks.push({ id: genId(), text, done: false });
    input.value = "";
    render();
    input.focus();
  };
  const render = () => {
    list.replaceChildren(...subtasks.map((sub, index) => el("div", { class: "checklist-item" },
      el("input", { type: "checkbox", checked: sub.done, "aria-label": "Hoàn thành: " + sub.text, onchange: (e: Event) => { sub.done = (e.target as HTMLInputElement).checked; } }),
      el("span", { text: sub.text }),
      el("button", { type: "button", class: "micro del", text: "Xóa", "aria-label": "Xóa: " + sub.text, onclick: () => { subtasks.splice(index, 1); render(); } }),
    )));
    input.disabled = subtasks.length >= 20;
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
  render();
  return el("div", { class: "checklist-editor full" }, el("label", { text: "Checklist (bước thực hiện)" }), list,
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
  input: HTMLInputElement,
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
            input.value = draft.tag;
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
  tagChipSyncMap.set(input, sync);
  if (!tagChipBoundSet.has(input)) {
    input.addEventListener("input", () => {
      tagChipSyncMap.get(input)?.();
    });
    tagChipBoundSet.add(input);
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
          el("label", { text: "Mức" }),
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
                    if (isMobile()) {
                      requestAnimationFrame(() =>
                        $("inspectorModule").scrollIntoView({ behavior: "smooth", block: "start" }),
                      );
                    }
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
                  title: "Dời sang mai (M)",
                  text: "Mai",
                  onclick: () => ctx.ctrl.rescheduleItem(it.id, "tomorrow"),
                })
              : null,
            !it.done
              ? el("button", {
                  type: "button",
                  class: "micro",
                  title: "+1 tuần (W)",
                  text: "+1 tuần",
                  onclick: () => ctx.ctrl.rescheduleItem(it.id, "plus7"),
                })
              : null,
            el("button", {
              type: "button",
              class: "micro",
              title: "Sửa (E)",
              text: "Sửa",
              onclick: () => {
                ctx.drafts.editDraft = null;
                ctx.ctrl.startEdit(it.id, where);
              },
            }),
            el("button", {
              type: "button",
              class: "micro del",
              title: "Xóa (Del)",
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
