import { describe, expect, it } from "vitest";
import { addDays, countWeekdays } from "../shared/logic";
import { countWorkdays } from "../shared/holidays-vn";

// Tray mặc định đếm từ ngày sau ngày bắt đầu; bật "tính cả ngày đầu" thì đếm từ ngày bắt đầu.
const tray = (start: string, end: string) => ({
  weekdays: countWeekdays(addDays(start, 1), end),
  workdays: countWorkdays(addDays(start, 1), end),
});

describe("countWorkdays", () => {
  it("trừ ngày nghỉ Tết 2027 (nghỉ 4–10/2) trong khoảng 3–8/2/2027", () => {
    expect(tray("2027-02-03", "2027-02-08")).toEqual({ weekdays: 3, workdays: 0 });
    expect(countWorkdays("2027-02-03", "2027-02-08")).toBe(1);
  });

  it("cộng ngày làm bù thứ Bảy 10/1/2026 và trừ nghỉ Tết Dương lịch 1–2/1", () => {
    expect(tray("2025-12-31", "2026-01-10")).toEqual({ weekdays: 7, workdays: 6 });
    expect(countWorkdays("2026-01-10", "2026-01-10")).toBe(1);
    expect(countWorkdays("2026-01-05", "2026-01-11")).toBe(6);
  });

  it("bằng countWeekdays khi khoảng không có lễ", () => {
    expect(countWorkdays("2026-03-02", "2026-03-31")).toBe(countWeekdays("2026-03-02", "2026-03-31"));
  });

  it("trả 0 cho khoảng ngược hoặc key sai", () => {
    expect(countWorkdays("2026-03-10", "2026-03-01")).toBe(0);
    expect(countWorkdays("x", "2026-03-01")).toBe(0);
  });
});
