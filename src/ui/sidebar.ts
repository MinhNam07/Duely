import {
  agendaList,
  allTags,
  dayOfYear,
  diff,
  fmt,
  fmtDM,
  isoWeek,
  isOverdue,
  longFmt,
  MAX_BATCH_DAYS,
  overlapsRange,
  parseQuickAdd,
  RECURRENCE_LABELS,
  sortAgenda,
  sortDay,
  tagKey,
  TITLE_MAX,
} from "../../shared/logic";
import type { AgendaFilter, Priority } from "../../shared/types";
import { buildTimeBox, parseTypedTime, setTimeInvalid } from "./clock";
import { $, el, isMobile, svgIcon, warnIcon } from "./dom";
import { bindCreateShortcut, collectSteps, createChecklist, createErrorState, createTagField, recurrenceSelect, renderDenseRow, tagChips } from "./task-row";
import type { UiContext } from "./ui-context";

export function quickAddHints(input: HTMLInputElement, ctx: UiContext, baseDate: () => string): () => void {
  const hints = el("div", { class: "qa-hint-chips", role: "group", "aria-label": "Gợi ý nhập thông minh" });
  input.insertAdjacentElement("afterend", hints);
  const render = () => {
    const parsed = parseQuickAdd(input.value, baseDate(), ctx.ctrl.getTags());
    const entries: Array<[string | undefined, string | undefined, string]> = [
      [parsed.matched.dateText, parsed.date && fmtDM(parsed.date), "Ngày"],
      [parsed.matched.timeText, parsed.time, "Giờ"],
      [parsed.matched.tagText, parsed.tag, "Nhãn"],
      [parsed.matched.urgentText, parsed.urgent ? "Gấp" : undefined, "Ưu tiên"],
      [parsed.matched.recurrenceText, parsed.recurrence && RECURRENCE_LABELS[parsed.recurrence], "🔄 Lặp"],
    ];
    hints.replaceChildren(...entries.flatMap(([token, value, label]) => token && value ? [el("button", {
      type: "button", class: "qa-chip", text: `${label}: ${value} ×`,
      "aria-label": `Bỏ ${label.toLocaleLowerCase("vi")} ${value}`,
      onclick: () => {
        const index = input.value.indexOf(token);
        if (index < 0) return;
        input.value = (input.value.slice(0, index) + input.value.slice(index + token.length)).replace(/\s+/g, " ").trim();
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      },
    })] : []));
    hints.hidden = !hints.childElementCount;
  };
  input.addEventListener("input", render);
  render();
  return render;
}
 
 

export function renderLeftRail(ctx: UiContext): void {
  const s = ctx.ctrl.getState();
  const ovMod = $("overdueModule");
  const ovList = ctx.ctrl.filteredAgenda("overdue");
  const rawOvCount = agendaList(s.data, "overdue", s.T, s.NOW, "").length;
  const hasSearch = !!s.searchQuery.trim();
  if (rawOvCount > 0) {
    ovMod.hidden = false;
    ovMod.replaceChildren(
      el(
        "div",
        { class: "mod-head" },
        el(
          "h2",
          {},
          warnIcon(14),
          hasSearch ? "Quá hạn (" + ovList.length + "/" + rawOvCount + ")" : "Quá hạn (" + rawOvCount + ")",
        ),
        !s.readonly
          ? el("button", {
              type: "button",
              class: "rescue-btn",
              text: "Lên lại kế hoạch",
              onclick: (e: Event) => ctx.actions.openReplan(e.currentTarget as HTMLElement),
            })
          : null,
      ),
      el(
        "div",
        { class: "mod-body" },
        ovList.length
          ? el(
              "ul",
              { class: "dlist", "data-where": "overdue" },
              ovList.map((it) => renderDenseRow(ctx, it, "overdue", true)),
            )
          : el("div", { class: "empty-box", text: "Không có việc quá hạn khớp bộ lọc." }),
      ),
    );
  } else {
    ovMod.hidden = true;
    ovMod.replaceChildren();
  }

  const agMod = $("agendaModule");
  const tags = ctx.dedupeTagsByKey(allTags(s.data));
  // Không có tab Quá hạn: việc quá hạn đã nằm ở mục Quá hạn phía trên, Agenda không lặp lại.
  const FILTERS: [AgendaFilter, string][] = [
    ["soon", "7 ngày tới"],
    ["upcoming", "Chưa xong"],
    ["done", "Đã xong"],
  ];
  const agList = ctx.ctrl.filteredAgenda();
  const EMPTY_AGENDA: Record<string, string> = {
    soon: "Không có việc nào trong 7 ngày tới.",
    upcoming: "Không còn việc nào chưa xong.",
    done: "Chưa có việc nào xong.",
  };

  agMod.replaceChildren(
    el(
      "div",
      { class: "mod-head" },
      el("h2", { id: "agendaHeading", tabindex: "-1", text: "Danh sách việc" }),
      el("span", { class: "ag-count", text: agList.length + " mục" }),
    ),
    el(
      "div",
      { class: "mod-body" },
      el(
        "div",
        { class: "ag-filters", role: "group", "aria-label": "Bộ lọc danh sách việc" },
        FILTERS.map(([k, lbl]) => {
          const cnt = ctx.ctrl.filteredAgenda(k).length;
          return el(
            "button",
            {
              type: "button",
              class: "ag-tab",
              "aria-pressed": s.agendaFilter === k ? "true" : "false",
              onclick: () => ctx.ctrl.setAgendaFilter(k),
            },
            el("span", { text: lbl }),
            el("span", { class: "ag-cnt", text: String(cnt) }),
          );
        }),
      ),
      tags.length || (s.agendaFilter === "done" && !s.readonly && agList.length)
        ? el(
            "div",
            { class: "ag-subbar" },
            tags.length
              ? el(
                  "select",
                  {
                    "aria-label": "Lọc theo nhãn",
                    onchange: (e: Event) => ctx.ctrl.setAgendaTag((e.target as HTMLSelectElement).value),
                  },
                  el("option", { value: "", text: "Tất cả nhãn", selected: !s.agendaTag }),
                  tags.map((t) =>
                    el("option", {
                      value: t,
                      text: "#" + t,
                      selected: tagKey(t) === tagKey(s.agendaTag),
                    }),
                  ),
                )
              : el("span"),
            s.agendaFilter === "done" && !s.readonly && agList.length
              ? el("button", {
                  type: "button",
                  class: "micro del",
                  text: "Dọn đã xong",
                  onclick: () => ctx.ctrl.requestPurgeDone(),
                })
              : null,
          )
        : null,
      agList.length
        ? el(
            "ul",
            { class: "dlist", "data-where": "agenda" },
            agList.map((it) => renderDenseRow(ctx, it, "agenda", true)),
          )
        : el("div", {
            class: "empty-box",
            "data-where": "agenda",
            tabindex: "-1",
            text: s.searchQuery ? 'Không khớp "' + s.searchQuery + '".' : EMPTY_AGENDA[s.agendaFilter] || EMPTY_AGENDA.soon,
          }),
    ),
  );
}

export function renderInspector(ctx: UiContext): void {
  const s = ctx.ctrl.getState();
  const mod = $("inspectorModule");
  const off = diff(s.T, s.sel);
  const rel = off === 0 ? "Hôm nay" : off > 0 ? "Còn " + off + " ngày" : "Qua " + -off + " ngày";
  const fullDayList = sortDay(ctx.ctrl.listOf(s.sel));
  // Hôm nay: việc đã quá giờ đã có ở mục Quá hạn, ở đây chỉ còn một dòng tóm tắt dẫn tới đó (không liệt kê hai lần).
  const ovToday = s.sel === s.T && !s.readonly ? fullDayList.filter((it) => isOverdue(it, s.T, s.NOW)) : [];
  const dayList = ovToday.length ? fullDayList.filter((it) => !ovToday.includes(it)) : fullDayList;

  let form: HTMLFormElement | null = null;
  if (!s.readonly) {
    const addDraft = ctx.drafts.addDraft;
    const inspErr = el("p", { class: "cf-err full", role: "alert", hidden: true });
    const error = createErrorState(addDraft, inspErr);
    const inspTimeBox = buildTimeBox({
      id: "inspAddTime",
      value: addDraft.time,
      onChange: (v) => {
        addDraft.time = v;
      },
      onClearErr: () => error.clear("time"),
    });
    setTimeInvalid(inspTimeBox.input, addDraft.error?.field === "time");
    const draftEmpty = () =>
      !addDraft.title.trim() &&
      !addDraft.date && !addDraft.startDate &&
      !addDraft.time &&
      !addDraft.tag.trim() &&
      !addDraft.recurrence &&
      !addDraft.stepsOpen && !addDraft.steps.length && !addDraft.error &&
      addDraft.priority !== "urgent";

    form = el(
      "form",
      {
        class: "insp-add-form" + (ctx.drafts.inspAddOpen || !draftEmpty() ? " open" : ""),
        novalidate: true,
        // Mở rộng khi focus vào form; thu lại khi focus rời đi mà chưa nhập gì (không đụng tới khi đang mở đồng hồ chọn giờ).
        onfocusin: (e: FocusEvent) => {
          const f = e.currentTarget as HTMLFormElement;
          const t = e.target as HTMLElement | null;
          // Focus vào ô tên trống chưa mở rộng (giữ danh sách của ngày trong tầm nhìn); gõ chữ hoặc focus ô khác mới mở.
          if (t && t.id === "inspAddTitle" && draftEmpty()) return;
          if (!f.classList.contains("open")) {
            ctx.drafts.inspAddOpen = true;
            f.classList.add("open");
            // Ở 960–1599px Chi tiết ngày tự cuộn: kéo cả nút Thêm vào tầm nhìn khi form vừa mở ra
            requestAnimationFrame(() => f.scrollIntoView({ block: "nearest" }));
          }
        },
        onfocusout: (e: FocusEvent) => {
          const f = e.currentTarget as HTMLFormElement;
          setTimeout(() => {
            if (!f.isConnected || f.contains(document.activeElement) || document.querySelector("dialog[open]") || !draftEmpty())
              return;
            ctx.drafts.inspAddOpen = false;
            f.classList.remove("open");
          }, 0);
        },
        // Bấm nút trong form (chip nhãn, nút giờ) không lấy focus khỏi ô nhập, tránh form thu lại giữa cú bấm trên Safari.
        onmousedown: (e: MouseEvent) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest && target.closest("button") && !target.closest(".time-pick-btn")) e.preventDefault();
        },
        onsubmit: (e: Event) => {
          e.preventDefault();
          const pt = parseTypedTime(addDraft.time);
          if (!pt.ok) {
            setTimeInvalid(inspTimeBox.input, true);
            error.show("time", "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)");
            inspTimeBox.input.focus();
            return;
          }
          const parsed = parseQuickAdd(addDraft.title, s.T, ctx.ctrl.getTags());
          const date = parsed.date || addDraft.date || s.sel;
          if (addDraft.startDate && addDraft.startDate > date) {
            error.show("date", "Ngày bắt đầu phải trước hoặc bằng ngày hạn chót.");
            return;
          }
          const pending = collectSteps(addDraft);
          if (pending.error) {
            error.show("checklist", pending.error);
            return;
          }
          const payload = {
            title: parsed.cleanTitle,
            startDate: addDraft.startDate || null,
            time: pt.value || parsed.time || null,
            priority: (addDraft.priority === "urgent" || parsed.urgent ? "urgent" : "normal") as Priority,
            tag: addDraft.tag || parsed.tag || "",
            recurrence: addDraft.recurrence || parsed.recurrence || null,
            subtasks: pending.steps,
          };
          const ok = ctx.ctrl.addItem(payload, date, "day");
          if (ok) {
            ctx.resetAddDraft();
            // Thêm xong: thu form lại để thấy ngay việc vừa thêm, làm nổi dòng mới trong giây lát
            ctx.drafts.inspAddOpen = false;
            const st = ctx.ctrl.getState();
            const newest = st.data.reduce<(typeof st.data)[number] | null>(
              (a, b) => (b.updatedAt >= (a ? a.updatedAt : -1) ? b : a),
              null,
            );
            ctx.actions.render();
            ctx.actions.focusAdd();
            if (newest) {
              const escId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(newest.id) : newest.id;
              const row = document.querySelector('#inspectorModule li.ditem[data-id="' + escId + '"]');
              if (row) {
                row.classList.add("just-added");
                row.scrollIntoView({ block: "nearest" });
                setTimeout(() => row.classList.remove("just-added"), 1600);
              }
            }
          } else error.show("title", ctx.drafts.lastStatusMsg || "Không thêm được deadline.");
        },
      },
      el(
        "div",
        { class: "cf-fld full cf-title" },
        el("label", { for: "inspAddTitle", text: "Thêm vào " + fmtDM(addDraft.date || s.sel) }),
        el("input", {
          type: "text",
          id: "inspAddTitle",
          placeholder: "Tên việc, Enter để thêm",
          value: addDraft.title,
          maxlength: String(TITLE_MAX),
          oninput: (e: Event) => {
            const inp = e.target as HTMLInputElement;
            addDraft.title = inp.value;
            error.clear("title");
            const f = inp.form;
            if (f && !f.classList.contains("open") && inp.value.trim()) {
              ctx.drafts.inspAddOpen = true;
              f.classList.add("open");
              f.scrollIntoView({ block: "nearest" });
            }
          },
          // Enter gửi form kể cả khi nút Thêm đang ẩn (form thu gọn)
          onkeydown: (e: KeyboardEvent) => {
            if (e.key === "Enter" && !e.isComposing) {
              e.preventDefault();
              (e.currentTarget as HTMLInputElement).form?.requestSubmit();
            }
          },
        }),
      ),
      el("div", { class: "cf-fld" }, el("label", { for: "inspAddTime", text: "Giờ" }), inspTimeBox.box),
      el(
        "div",
        { class: "cf-fld" },
        el("label", { for: "inspAddPri", text: "Ưu tiên" }),
        el(
          "select",
          {
            id: "inspAddPri",
            onchange: (e: Event) => {
              const v = (e.target as HTMLSelectElement).value;
              addDraft.priority = (v === "urgent" ? "urgent" : "normal") as Priority;
            },
          },
          el("option", { value: "normal", text: "Thường", selected: addDraft.priority !== "urgent" }),
          el("option", { value: "urgent", text: "Gấp", selected: addDraft.priority === "urgent" }),
        ),
      ),
      el(
        "div",
        { class: "cf-fld" },
        el("label", { for: "inspAddStart", text: "Từ ngày (tùy chọn)" }),
        el("input", {
          type: "date",
          id: "inspAddStart",
          max: addDraft.date || s.sel,
          value: addDraft.startDate,
          oninput: (e: Event) => {
            addDraft.startDate = (e.target as HTMLInputElement).value;
            error.clear("date");
          },
        }),
      ),
      el("div", { class: "cf-fld" }, el("label", { for: "inspRecurrence", text: "Lặp lại" }), recurrenceSelect(addDraft.recurrence, value => { addDraft.recurrence = value; }, "inspRecurrence")),
      createTagField(ctx, "inspAddTag").field,
      createChecklist(addDraft, "inspSteps", msg => msg ? error.show("checklist", msg) : error.clear("checklist"), true),
      inspErr,
      el(
        "div",
        { class: "full" },
        el("button", { type: "submit", class: "cbtn cbtn-pri", "aria-keyshortcuts": "Control+Enter Meta+Enter", style: "width:100%;" }, svgIcon("plus", 14), "Thêm deadline"),
      ),
    );
    bindCreateShortcut(form);
    const titleInput = form.querySelector<HTMLInputElement>("#inspAddTitle");
    if (titleInput) quickAddHints(titleInput, ctx, () => ctx.ctrl.getState().T);
  }

  mod.replaceChildren(
    el(
      "div",
      { class: "mod-head" },
      el("h2", { id: "inspectorHeading", tabindex: "-1", text: "Chi tiết ngày" }),
      el("span", { class: "c-more", text: fullDayList.length + " việc" }),
      !s.readonly
        ? el(
            "button",
            {
              type: "button",
              class: "cbtn cbtn-pri insp-qa",
              onclick: () => ctx.actions.openQuickAdd(),
            },
            svgIcon("plus", 14),
            "Thêm vào " + fmtDM(ctx.drafts.addDraft.date || s.sel),
          )
        : null,
    ),
    el(
      "div",
      { class: "mod-body" },
      el(
        "div",
        { class: "insp-date-line" },
        el("p", { class: "insp-date", text: longFmt(s.sel).slice(0, -5) }),
        // Đỏ chỉ khi ngày đã qua còn việc chưa xong (quá hạn thật); ngày đã qua trống chỉ nhạt đi.
        el("div", {
          class: "insp-rel" + (off < 0 ? (fullDayList.some((it) => !it.done) ? " past ov" : " past") : ""),
          text: rel,
        }),
      ),
      el("p", { class: "insp-meta", text: s.sel.slice(0, 4) + " · Ngày thứ " + dayOfYear(s.sel) + " · Tuần ISO " + isoWeek(s.sel) }),
      form,
      ovToday.length
        ? el(
            "button",
            {
              type: "button",
              class: "ov-summary",
              onclick: () => {
                document.getElementById("pillOverdue")?.click();
              },
            },
            warnIcon(14),
            el("span", { text: ovToday.length + " việc đã quá giờ" }),
            el("span", { class: "ov-summary-go", text: "Xem ở Quá hạn" }),
          )
        : null,
      dayList.length
        ? el(
            "ul",
            { class: "dlist", "data-where": "day" },
            dayList.map((it) => renderDenseRow(ctx, it, "day", false, s.sel)),
          )
        : ovToday.length
          ? null
          : el("div", { class: "empty-box", "data-where": "day", tabindex: "-1", text: "Chưa có deadline trong ngày này." }),
    ),
  );

  const body = mod.querySelector<HTMLElement>(".mod-body");
  if (body) {
    const syncMore = () => body.classList.toggle("more-below", body.scrollHeight - body.scrollTop - body.clientHeight > 4);
    body.addEventListener("scroll", syncMore, { passive: true });
    syncMore();
  }
}

export function renderRangeModule(ctx: UiContext): void {
  const s = ctx.ctrl.getState();
  const r = ctx.ctrl.range();
  const mod = $("rangeModule");

  let rangeContent: HTMLElement;
  if (r) {
    const n = diff(r[0], r[1]);
    const spanDays = n + 1;
    const w = Math.floor(n / 7);
    const d = n % 7;
    const sorted = sortAgenda(s.data.filter((it) => overlapsRange(it, r[0], r[1])));

    let rangeForm: HTMLFormElement | null = null;
    if (!s.readonly) {
      const rangeDraft = ctx.drafts.rangeDraft;
      const rcErr = el("p", { class: "cf-err full", role: "alert", hidden: true });
      const clearRcErr = () => {
        rcErr.hidden = true;
        rcErr.textContent = "";
      };
      const rcTag = el("input", {
        type: "text",
        id: "rcTag",
        list: "tagList",
        placeholder: "vd: công-việc",
        value: rangeDraft.tag,
        oninput: (e: Event) => {
          rangeDraft.tag = (e.target as HTMLInputElement).value;
        },
      });
      const rcTimeBox = buildTimeBox({
        id: "rcTime",
        value: rangeDraft.time,
        onChange: (v) => {
          rangeDraft.time = v;
        },
        onClearErr: clearRcErr,
      });
      const overBatch = spanDays > MAX_BATCH_DAYS;
      if (overBatch && rangeDraft.mode === "daily") rangeDraft.mode = "span";

      rangeForm = el(
        "form",
        {
          id: "rangeCreateForm",
          class: "compact-form range-add-box",
          novalidate: true,
          onsubmit: (e: Event) => {
            e.preventDefault();
            clearRcErr();
            const pt = parseTypedTime(rangeDraft.time);
            if (!pt.ok) {
              setTimeInvalid(rcTimeBox.input, true);
              rcErr.textContent = "Giờ không hợp lệ (dùng HH:MM, 00:00–23:59)";
              rcErr.hidden = false;
              ctx.ctrl.say(rcErr.textContent, true);
              rcTimeBox.input.focus();
              return;
            }
            const ok = ctx.ctrl.addRangeItems(
              {
                title: rangeDraft.title,
                time: pt.value || null,
                priority: rangeDraft.priority,
                tag: rangeDraft.tag,
              },
              r[0],
              r[1],
              rangeDraft.mode,
            );
            if (ok) {
              ctx.resetRangeDraft();
              ctx.actions.render();
            } else if (ctx.drafts.lastStatusMsg) {
              rcErr.textContent = ctx.drafts.lastStatusMsg;
              rcErr.hidden = false;
            }
          },
        },
        el(
          "div",
          { class: "cf-fld full" },
          el("label", { for: "rcTitle", text: "Đặt deadline cho khoảng " + fmtDM(r[0]) + " → " + fmtDM(r[1]) }),
          el("input", {
            type: "text",
            id: "rcTitle",
            placeholder: "Tên việc cho khoảng này...",
            value: rangeDraft.title,
            maxlength: String(TITLE_MAX),
            oninput: (e: Event) => {
              rangeDraft.title = (e.target as HTMLInputElement).value;
              clearRcErr();
            },
          }),
        ),
        el(
          "div",
          { class: "cf-fld full" },
          el("label", { for: "rcMode", text: "Kiểu tạo" }),
          el(
            "select",
            {
              id: "rcMode",
              onchange: (e: Event) => {
                const v = (e.target as HTMLSelectElement).value;
                rangeDraft.mode = v === "daily" ? "daily" : "span";
                clearRcErr();
              },
            },
            el("option", {
              value: "span",
              text: "1 việc kéo dài (" + fmtDM(r[0]) + " → " + fmtDM(r[1]) + ")",
              selected: rangeDraft.mode !== "daily",
            }),
            el("option", {
              value: "daily",
              text: overBatch ? "Mỗi ngày 1 việc (tối đa " + MAX_BATCH_DAYS + " ngày)" : "Mỗi ngày 1 việc (" + spanDays + " mục)",
              disabled: overBatch,
              selected: rangeDraft.mode === "daily",
            }),
          ),
        ),
        el("div", { class: "cf-fld" }, el("label", { for: "rcTime", text: "Giờ" }), rcTimeBox.box),
        el(
          "div",
          { class: "cf-fld" },
          el("label", { for: "rcPri", text: "Ưu tiên" }),
          el(
            "select",
            {
              id: "rcPri",
              onchange: (e: Event) => {
                const v = (e.target as HTMLSelectElement).value;
                rangeDraft.priority = (v === "urgent" ? "urgent" : "normal") as Priority;
              },
            },
            el("option", { value: "normal", text: "Thường", selected: rangeDraft.priority !== "urgent" }),
            el("option", { value: "urgent", text: "Gấp", selected: rangeDraft.priority === "urgent" }),
          ),
        ),
        el("div", { class: "cf-fld full" }, el("label", { for: "rcTag", text: "Nhãn" }), rcTag),
        el("div", { class: "full" }, tagChips(ctx, rangeDraft, rcTag)),
        rcErr,
        el(
          "div",
          { class: "full" },
          el("button", { type: "submit", class: "cbtn cbtn-pri", "aria-keyshortcuts": "Control+Enter Meta+Enter", style: "width:100%;" }, svgIcon("plus", 14), "Thêm vào khoảng"),
        ),
      );
      bindCreateShortcut(rangeForm);
    }

    rangeContent = el(
      "div",
      {},
      el(
        "div",
        { class: "range-readout" },
        el("strong", {
          text: n + " ngày · " + [w ? w + " tuần" : "", d || !w ? d + " ngày" : ""].filter(Boolean).join(" "),
        }),
        el("span", { text: spanDays + " ngày tính cả hai đầu · " + fmt(r[0]) + " đến " + fmt(r[1]) }),
      ),
      rangeForm,
      sorted.length
        ? el(
            "ul",
            { class: "dlist", "data-where": "range", style: "max-height:240px;" },
            sorted.map((it) => renderDenseRow(ctx, it, "range", true)),
          )
        : el("div", { class: "empty-box", "data-where": "range", tabindex: "-1", text: "Không có deadline trong khoảng này." }),
    );
  } else {
    rangeContent = el("div", {
      class: "empty-box",
      text: s.rangeMode ? "Chọn ngày đầu, rồi chọn ngày cuối." : "Bật Đếm khoảng hoặc kéo qua các ngày trên lịch.",
    });
  }

  let shareEl: HTMLDivElement | null = null;
  let shareNoteEl: HTMLParagraphElement | null = null;
  if (s.shareLink) {
    const inp = el("input", {
      type: "text",
      readonly: true,
      value: s.shareLink,
      "aria-label": "Link chia sẻ chỉ xem",
    });
    shareEl = el(
      "div",
      { class: "share-row" },
      inp,
      el("button", {
        type: "button",
        class: "cbtn",
        text: "Chép",
        onclick: () => {
          inp.select();
          ctx.ctrl.copyText(inp.value);
        },
      }),
      typeof navigator.share === "function"
        ? el("button", {
            type: "button",
            class: "cbtn",
            text: "Gửi qua app",
            onclick: () => navigator.share({ title: "Duely", url: inp.value }).catch(() => {}),
          })
        : null,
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
    el(
      "div",
      { class: "mod-head" },
      el("h2", { text: "Đếm khoảng & chia sẻ" }),
      el(
        "div",
        { style: "display:flex;gap:4px;" },
        el("button", {
          type: "button",
          class: "micro",
          "aria-pressed": s.rangeMode ? "true" : "false",
          text: s.rangeMode ? "Đang đếm" : "Đếm khoảng",
          onclick: () => {
            if (isMobile() && !s.rangeMode) ctx.drafts.mobTab = "cal";
            ctx.ctrl.toggleRangeMode();
          },
        }),
        r ? el("button", { type: "button", class: "micro", text: "Bỏ", onclick: () => ctx.ctrl.clearRange() }) : null,
      ),
    ),
    el("div", { class: "mod-body" }, rangeContent, shareEl, shareNoteEl),
  );
}

export function renderBackupInfo(ctx: UiContext): void {
  const s = ctx.ctrl.getState();
  const b = ctx.ctrl.backupInfo();
  let txt: string;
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
