import { describe, expect, it } from "vitest";
import { canChiYear, lunarLong, lunarShort, solarToLunar } from "../shared/lunar";

describe("solarToLunar", () => {
  it.each([
    ["2026-02-17", { day: 1, month: 1, year: 2026, leap: false }],
    ["2027-02-06", { day: 1, month: 1, year: 2027, leap: false }],
    ["2007-02-17", { day: 1, month: 1, year: 2007, leap: false }], // lịch Trung Quốc ra 18/2
    ["2030-02-02", { day: 1, month: 1, year: 2030, leap: false }], // lịch Trung Quốc ra 3/2
    ["2027-02-05", { day: 29, month: 12, year: 2026, leap: false }],
    ["2028-06-23", { day: 1, month: 5, year: 2028, leap: true }],
  ])("%s", (k, want) => expect(solarToLunar(k)).toEqual(want));

  it("không phụ thuộc múi giờ máy", () => {
    const old = process.env.TZ;
    process.env.TZ = "America/New_York";
    try {
      expect(solarToLunar("2030-02-02").day).toBe(1);
      expect(solarToLunar("2030-02-01").day).toBe(29);
    } finally {
      process.env.TZ = old;
    }
  });
});

describe("tên gọi", () => {
  it("canChiYear", () => {
    expect(canChiYear(2026)).toBe("Bính Ngọ");
    expect(canChiYear(2027)).toBe("Đinh Mùi");
    expect(canChiYear(2028)).toBe("Mậu Thân");
  });

  it("lunarShort", () => {
    expect(lunarShort(solarToLunar("2027-02-05"))).toEqual({ text: "29", leap: false, accent: false });
    expect(lunarShort(solarToLunar("2027-02-06"))).toEqual({ text: "1/1", leap: false, accent: true });
    expect(lunarShort(solarToLunar("2027-02-20"))).toEqual({ text: "15", leap: false, accent: true });
    expect(lunarShort(solarToLunar("2028-06-23"))).toEqual({ text: "1/5", leap: true, accent: true });
  });

  it("lunarLong", () => {
    expect(lunarLong(solarToLunar("2027-02-06"))).toBe("Mùng 1 tháng Giêng năm Đinh Mùi");
    expect(lunarLong(solarToLunar("2027-02-05"))).toBe("29 tháng Chạp năm Bính Ngọ");
    expect(lunarLong(solarToLunar("2028-06-23"))).toBe("Mùng 1 tháng Năm nhuận năm Mậu Thân");
  });
});
