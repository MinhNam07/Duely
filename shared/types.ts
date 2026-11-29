export type Priority = "normal" | "urgent";
export type RecurrenceRule = "daily" | "weekly" | "monthly" | "weekdays";

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface DeadlineItem {
  id: string;
  title: string;
  startDate: string | null;
  date: string;
  time: string | null;
  priority: Priority;
  tag: string;
  done: boolean;
  doneAt: number | null;
  locked?: true;
  recurrence?: RecurrenceRule | null;
  subtasks?: Subtask[];
  updatedAt: number;
}

export interface TagItem {
  name: string;
  color: string;
}

export interface TagSyncEntry {
  tagKey: string;
  name: string;
  color: string;
  updatedAt: number;
  deletedAt: number | null;
}

export type TombMap = Record<string, number>;

export type SpanRole = "single" | "outside" | "start" | "mid" | "end";

export interface SpanInfo {
  isSpan: boolean;
  totalDays: number;
  dayIndex: number;
  role: SpanRole;
}

export type BadgeKind = "over" | "today" | "left";

export interface DeadlineBadge {
  text: string;
  kind: BadgeKind;
}

export interface DayInfo {
  total: number;
  open: number;
  overdue: number;
  done: number;
}

export type BarTone = "ink" | "red" | "gray" | "blue";

export interface BarSpec {
  h: number;
  tone: BarTone;
}

export type CalView = "month" | "year";
export type AgendaFilter = "overdue" | "open" | "done" | "soon" | "upcoming" | "todo";

export interface AgendaSummary {
  overdue: number;
  soon: number;
  todo: number;
}

export interface ReplanOption {
  key: string;
  label: string;
  date: string;
}

export interface CleanV2Result {
  items: DeadlineItem[];
  skipped: number;
  invalid: number;
}

export interface ParseImportResult {
  items: DeadlineItem[];
  skipped: number;
  invalid: number;
  tags: TagItem[] | null;
  tombs: TombMap;
}

export interface MergeItemsResult {
  items: DeadlineItem[];
  tombs: TombMap;
  added: number;
  updated: number;
  same: number;
  removed: number;
}

export interface CompactPayload {
  v: 2;
  d: (string | number | Subtask[])[][];
}

export interface SyncPayload {
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
  clientTime?: number;
}

export interface SyncResponse {
  items: DeadlineItem[];
  tombs: TombMap;
  tags: TagSyncEntry[];
  serverTime: number;
}

export type SyncStatusKind = "idle" | "syncing" | "ok" | "offline" | "unconfigured" | "error";

export interface LocalMeta {
  lastBackupAt?: number;
  nudgedAt?: number;
  lastExportAt?: number;
  migratedToIdbV2?: boolean;
  lastSyncAt?: number;
  clockOffset?: number;
}

export interface ExportJsonV2 {
  version: 2;
  exportedAt: number;
  items: DeadlineItem[];
  tags?: TagItem[];
  tombs?: TombMap;
}
