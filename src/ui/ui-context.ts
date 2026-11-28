import { normalizeTagName, tagKey } from "../../shared/logic";
import type { Priority, RecurrenceRule, Subtask, TagItem } from "../../shared/types";
import { typeColor, typeVars, type ThemePref } from "../core/color";
import type { SyncStatusInfo } from "../sync/client";
import type { AppController } from "./state";

export type MobTab = "cal" | "agenda" | "tools";

export interface AddDraft {
  title: string;
  startDate: string;
  date: string;
  time: string;
  priority: Priority;
  tag: string;
  recurrence: RecurrenceRule | null;
  steps: string[];
  stepsOpen: boolean;
  rangeMode: "span" | "daily";
  error: { field: string; message: string } | null;
}

export interface RangeDraft {
  title: string;
  time: string;
  priority: Priority;
  tag: string;
  mode: "span" | "daily";
}

export interface EditDraft {
  _id: string;
  title: string;
  startDate: string;
  date: string;
  time: string;
  priority: Priority;
  tag: string;
  recurrence: RecurrenceRule | null;
  subtasks: Subtask[];
}

export interface UiDrafts {
  mobTab: MobTab;
  isSearchOpen: boolean;
  openActsId: string | null;
  inspAddOpen: boolean;
  addDraft: AddDraft;
  rangeDraft: RangeDraft;
  editDraft: EditDraft | null;
  lastStatusMsg: string;
  themePref: ThemePref;
}

export interface UiActions {
  render: () => void;
  renderCmdBar: () => void;
  renderTagManager: () => void;
  renderQaChips: () => void;
  renderSyncStatus: (status: SyncStatusInfo) => void;
  renderBackupInfo: () => void;
  openQuickAdd: (reopening?: boolean, rangeOverride?: [string, string] | null) => void;
  openTagManager: (triggerEl?: HTMLElement | null, opts?: { reopenQuickAdd?: boolean }) => void;
  openReplan: (trigger?: HTMLElement | null) => void;
  revealPanel: (panel: "list" | "detail") => void;
  focusAdd: () => void;
  stepMonth: (delta: number) => void;
  closeTools: (shouldFocus?: boolean) => boolean;
  closeMonthPicker: (restoreFocus?: boolean) => boolean;
  isMonthPickerOpen: () => boolean;
  renderMonthPicker: () => void;
  setTheme: (pref: ThemePref) => void;
}

export interface UiContext {
  ctrl: AppController;
  drafts: UiDrafts;
  actions: UiActions;
  isDarkTheme: () => boolean;
  tagVarsStyle: (tagKeyStr: string) => string;
  tagColorValue: (tagKeyStr: string) => string;
  dedupeTagsByKey: (rawList: string[]) => string[];
  resetAddDraft: () => void;
  resetRangeDraft: () => void;
}

export function createDefaultDrafts(initialTheme: ThemePref): UiDrafts {
  return {
    mobTab: "cal",
    isSearchOpen: false,
    openActsId: null,
    inspAddOpen: false,
    addDraft: {
      title: "",
      startDate: "",
      date: "",
      time: "",
      priority: "normal",
      tag: "",
      recurrence: null,
      steps: [],
      stepsOpen: false,
      rangeMode: "span",
      error: null,
    },
    rangeDraft: {
      title: "",
      time: "",
      priority: "normal",
      tag: "",
      mode: "span",
    },
    editDraft: null,
    lastStatusMsg: "",
    themePref: initialTheme,
  };
}

export function createUiContext(
  ctrl: AppController,
  drafts: UiDrafts,
  actions: UiActions,
): UiContext {
  const isDarkTheme = (): boolean => {
    if (drafts.themePref === "dark") return true;
    if (drafts.themePref === "light") return false;
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  };

  const dedupeTagsByKey = (rawList: string[]): string[] => {
    const byKey = new Map<string, string>();
    const cat = new Map(ctrl.getTags().map((t: TagItem) => [tagKey(t.name), t.name]));
    for (const raw of rawList) {
      const k = tagKey(raw);
      if (!k || byKey.has(k)) continue;
      byKey.set(k, cat.get(k) || normalizeTagName(raw));
    }
    return [...byKey.values()].sort((a, b) => a.localeCompare(b, "vi"));
  };

  return {
    ctrl,
    drafts,
    actions,
    isDarkTheme,
    tagVarsStyle: (tagKeyStr: string) => typeVars(tagKeyStr, ctrl.getTags(), isDarkTheme()),
    tagColorValue: (tagKeyStr: string) => typeColor(tagKeyStr, ctrl.getTags(), isDarkTheme()).dot,
    dedupeTagsByKey,
    resetAddDraft: () => {
      Object.assign(drafts.addDraft, {
        title: "",
        startDate: "",
        date: "",
        time: "",
        steps: [],
        stepsOpen: false,
        rangeMode: "span",
        error: null,
        priority: "normal" as Priority,
        recurrence: null,
        tag: "",
      });
    },
    resetRangeDraft: () => {
      Object.assign(drafts.rangeDraft, {
        title: "",
        time: "",
        priority: "normal" as Priority,
        tag: "",
        mode: "span" as const,
      });
    },
  };
}
