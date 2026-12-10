// Dữ liệu hiển thị lịch âm và ngày lễ cho một ô ngày. Thuần logic, không đụng DOM.

import { holidaysOf, type HolidayKind } from "../../shared/holidays-vn";
import { lunarLong, lunarShort, solarToLunar } from "../../shared/lunar";

export interface DayHolidayView {
  lunar: { text: string; leap: boolean; accent: boolean };
  offday: boolean;
  foot: { name: string; short: string; kind: HolidayKind } | null;
  aria: string;
}

const KIND_LABEL: Record<HolidayKind, string> = { off: "ngày nghỉ", obs: "ngày kỷ niệm", work: "làm bù" };

export function holidayAria(k: string): string {
  return holidaysOf(k)
    .map((h) => (h.kind === "work" ? ", làm bù" : ", " + h.name + ", " + KIND_LABEL[h.kind]))
    .join("");
}

export function dayHolidayView(k: string): DayHolidayView {
  const l = solarToLunar(k);
  const list = holidaysOf(k);
  const first = list[0];
  return {
    lunar: lunarShort(l),
    offday: list.some((h) => h.kind === "off"),
    foot: first ? { name: first.name, short: first.short, kind: first.kind } : null,
    aria: ", " + lunarLong(l) + holidayAria(k),
  };
}
