import { expect, it } from "vitest";
import { dayHolidayView } from "../src/ui/holiday-view";

it("ngày nghỉ", () => {
  const v = dayHolidayView("2027-02-06");
  expect(v.offday).toBe(true);
  expect(v.lunar).toEqual({ text: "1/1", leap: false, accent: true });
  expect(v.foot?.kind).toBe("off");
  expect(v.aria).toContain("Mùng 1 tháng Giêng năm Đinh Mùi");
  expect(v.aria).toContain("Mùng 1 Tết, ngày nghỉ");
});

it("ngày kỷ niệm", () => {
  const v = dayHolidayView("2027-02-03");
  expect(v.offday).toBe(false);
  expect(v.foot).toMatchObject({ kind: "obs", name: "Thành lập Đảng" });
  expect(v.aria).toContain("Thành lập Đảng, ngày kỷ niệm");
});

it("ngày nghỉ trùng ngày kỷ niệm: ô ghi tên ngày nghỉ, aria đủ cả hai", () => {
  const v = dayHolidayView("2026-02-14");
  expect(v.foot?.name).toBe("Nghỉ Tết");
  expect(v.aria).toContain("Lễ tình nhân, ngày kỷ niệm");
});

it("ngày thường", () => {
  const v = dayHolidayView("2027-03-17");
  expect(v.offday).toBe(false);
  expect(v.foot).toBeNull();
  expect(v.aria).toBe(", Mùng 10 tháng Hai năm Đinh Mùi");
});
