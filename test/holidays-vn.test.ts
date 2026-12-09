import { describe, expect, it } from "vitest";
import { holidaysOf, isOffDay } from "../shared/holidays-vn";

const names = (k: string) => holidaysOf(k).map((h) => h.kind + ":" + h.name);

describe("holidaysOf", () => {
  it("Tết 2027 theo bảng", () => {
    expect(isOffDay("2027-02-04")).toBe(true);
    expect(names("2027-02-04")).toEqual(["off:Nghỉ Tết"]);
    expect(names("2027-02-05")[0]).toBe("off:Giao thừa");
    expect(names("2027-02-06")[0]).toMatch(/^off:.*Tết/);
    expect(isOffDay("2027-02-10")).toBe(true);
    expect(isOffDay("2027-02-11")).toBe(false);
  });

  it("ngày nghỉ đứng trước ngày kỷ niệm", () => {
    expect(names("2026-02-14")).toEqual(["off:Nghỉ Tết", "obs:Lễ tình nhân"]);
  });

  it("làm bù", () => expect(names("2026-01-10")).toEqual(["work:Làm bù"]));

  it("24/11 và 27/7 theo năm", () => {
    expect(isOffDay("2026-11-24")).toBe(true);
    expect(isOffDay("2025-11-24")).toBe(false);
    expect(holidaysOf("2025-11-24")[0].kind).toBe("obs");
    expect(isOffDay("2026-07-27")).toBe(false);
    expect(isOffDay("2027-07-27")).toBe(true);
    expect(holidaysOf("2027-07-27")[0].name).toBe("Ngày Tổ quốc tri ân");
    expect(holidaysOf("2026-07-27")[0].name).toBe("Ngày Thương binh Liệt sĩ");
  });

  it("năm không có bảng: chỉ ngày luật ấn định", () => {
    expect(names("2030-02-01")[0]).toBe("off:Giao thừa"); // Tết 2030 = 2/2
    expect(isOffDay("2030-02-04")).toBe(true); // mùng 3
    expect(isOffDay("2030-02-05")).toBe(false); // mùng 4: không đoán
    expect(isOffDay("2030-09-02")).toBe(true);
    expect(isOffDay("2030-09-03")).toBe(false);
  });

  it("giao thừa là ngày liền trước mùng 1", () => {
    expect(names("2025-01-28")[0]).toBe("off:Giao thừa"); // Tết 2025 = 29/1
  });

  it("dịp chưa có trong bảng của năm có bảng → cờ mặc định", () => {
    expect(isOffDay("2027-04-30")).toBe(true);
    expect(isOffDay("2027-05-01")).toBe(true);
  });

  it("lễ âm lịch không nghỉ", () => {
    expect(names("2027-02-20")).toEqual(["obs:Rằm tháng Giêng"]);
  });

  it("ngày thường", () => expect(holidaysOf("2027-03-17")).toEqual([]));
});
