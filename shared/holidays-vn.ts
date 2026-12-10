// Ngày lễ Việt Nam: danh sách lễ cố định (dương và âm) + bảng lịch nghỉ thực tế từng năm.
// Tính ngay trên máy; không phải dữ liệu người dùng (không đồng bộ, không xuất).

import { addDays, parse, validKey } from "./logic";
import { solarToLunar } from "./lunar";

export type HolidayKind = "off" | "obs" | "work";

export interface Holiday {
  name: string;
  short: string;
  note: string;
  kind: HolidayKind;
}

type Occasion = "tet-dl" | "tet" | "gio-to" | "30-4" | "1-5" | "tri-an" | "quoc-khanh" | "van-hoa";

interface Def {
  name: string | ((y: number) => string);
  short: string;
  note: string;
  off?: boolean | ((y: number) => boolean);
  occ?: Occasion;
}

const FIXED: Record<string, Def> = {
  "01-01": { name: "Tết Dương lịch", short: "Tết DL", note: "Ngày đầu năm mới theo lịch dương.", off: true, occ: "tet-dl" },
  "02-03": { name: "Thành lập Đảng", short: "Thành lập Đảng", note: "Kỷ niệm ngày thành lập Đảng Cộng sản Việt Nam (1930)." },
  "02-14": { name: "Lễ tình nhân", short: "Valentine", note: "Ngày lễ tình nhân Valentine." },
  "03-08": { name: "Quốc tế Phụ nữ", short: "8/3", note: "Ngày Quốc tế Phụ nữ." },
  "03-26": { name: "Thành lập Đoàn", short: "26/3", note: "Kỷ niệm ngày thành lập Đoàn Thanh niên Cộng sản Hồ Chí Minh (1931)." },
  "04-30": { name: "Giải phóng miền Nam", short: "30/4", note: "Ngày Giải phóng miền Nam, thống nhất đất nước (1975).", off: true, occ: "30-4" },
  "05-01": { name: "Quốc tế Lao động", short: "1/5", note: "Ngày Quốc tế Lao động.", off: true, occ: "1-5" },
  "06-01": { name: "Quốc tế Thiếu nhi", short: "1/6", note: "Ngày Quốc tế Thiếu nhi." },
  "07-27": {
    name: (y) => (y >= 2027 ? "Ngày Tổ quốc tri ân" : "Ngày Thương binh Liệt sĩ"),
    short: "27/7",
    note: "Tưởng nhớ, tri ân thương binh, liệt sĩ và người có công.",
    off: (y) => y >= 2027,
    occ: "tri-an",
  },
  "09-02": { name: "Quốc khánh", short: "Quốc khánh", note: "Ngày Quốc khánh nước Việt Nam (1945).", off: true, occ: "quoc-khanh" },
  "10-20": { name: "Phụ nữ Việt Nam", short: "20/10", note: "Ngày Phụ nữ Việt Nam." },
  "11-20": { name: "Nhà giáo Việt Nam", short: "20/11", note: "Ngày Nhà giáo Việt Nam." },
  "11-24": { name: "Ngày Văn hoá Việt Nam", short: "Văn hoá", note: "Ngày Văn hoá Việt Nam.", off: (y) => y >= 2026, occ: "van-hoa" },
  "12-22": { name: "Quân đội Nhân dân", short: "22/12", note: "Ngày thành lập Quân đội Nhân dân Việt Nam (1944)." },
  "12-24": { name: "Giáng sinh", short: "Noel", note: "Đêm Giáng sinh." },
};

// Khoá "tháng-ngày" âm lịch, chỉ áp dụng cho tháng không nhuận.
const LUNAR: Record<string, Def> = {
  "1-1": { name: "Mùng 1 Tết", short: "Mùng 1", note: "Ngày đầu năm mới âm lịch, Tết Nguyên Đán.", off: true, occ: "tet" },
  "1-2": { name: "Mùng 2 Tết", short: "Mùng 2", note: "Ngày thứ hai của Tết Nguyên Đán.", off: true, occ: "tet" },
  "1-3": { name: "Mùng 3 Tết", short: "Mùng 3", note: "Ngày thứ ba của Tết Nguyên Đán.", off: true, occ: "tet" },
  "1-15": { name: "Rằm tháng Giêng", short: "Rằm", note: "Tết Nguyên Tiêu, rằm đầu tiên của năm âm lịch." },
  "3-10": { name: "Giỗ Tổ Hùng Vương", short: "Giỗ Tổ", note: "Tưởng nhớ các Vua Hùng.", off: true, occ: "gio-to" },
  "4-15": { name: "Phật đản", short: "Phật đản", note: "Ngày lễ Phật đản." },
  "5-5": { name: "Tết Đoan Ngọ", short: "Đoan Ngọ", note: "Tết giữa năm, mùng 5 tháng 5 âm lịch." },
  "7-15": { name: "Vu Lan", short: "Vu Lan", note: "Lễ Vu Lan báo hiếu, rằm tháng 7 âm lịch." },
  "8-15": { name: "Tết Trung Thu", short: "Trung Thu", note: "Rằm tháng 8 âm lịch, Tết của thiếu nhi." },
  "12-23": { name: "Ông Công ông Táo", short: "ông Táo", note: "Ngày tiễn ông Công ông Táo về trời." },
};

const GIAO_THUA: Def = { name: "Giao thừa", short: "Giao thừa", note: "Ngày cuối cùng của năm âm lịch.", off: true, occ: "tet" };

const OCC_NAME: Record<Occasion, string> = {
  "tet-dl": "Tết Dương lịch",
  tet: "Tết",
  "gio-to": "Giỗ Tổ",
  "30-4": "lễ 30/4",
  "1-5": "lễ 1/5",
  "tri-an": "Ngày Tổ quốc tri ân",
  "quoc-khanh": "Quốc khánh",
  "van-hoa": "Ngày Văn hoá",
};

interface YearBlock {
  off: string[];
  work?: string[];
  source: string;
}

const range = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
};

// Lịch nghỉ thực tế của khối công chức, viên chức (Bộ Nội vụ). Ghi đè theo từng dịp;
// dịp không có ở đây dùng cờ nghỉ mặc định. Thêm năm mới sau khi Bộ Nội vụ công bố (thường tháng 9–10).
const YEARS: Record<number, Partial<Record<Occasion, YearBlock>>> = {
  2026: {
    "tet-dl": { off: range("2026-01-01", "2026-01-04"), work: ["2026-01-10"], source: "Bộ Nội vụ, lịch nghỉ Tết Dương lịch 2026" },
    tet: { off: range("2026-02-14", "2026-02-22"), source: "TB 9441/TB-BNV" },
    "gio-to": { off: range("2026-04-25", "2026-04-27"), source: "CV 3383/BNV-CVL 10/04/2026" },
    "30-4": { off: ["2026-04-30", "2026-05-02", "2026-05-03"], source: "CV 3383/BNV-CVL 10/04/2026" },
    "1-5": { off: ["2026-05-01"], source: "CV 3383/BNV-CVL 10/04/2026" },
    "quoc-khanh": { off: range("2026-08-29", "2026-09-02"), work: ["2026-08-22"], source: "TB 9441/TB-BNV" },
    "van-hoa": { off: ["2026-11-24"], source: "CV 10065/VPCP-KGVX" },
  },
  2027: {
    tet: { off: range("2027-02-04", "2027-02-10"), source: "TB 11483/TB-BNV 09/10/2026" },
    "quoc-khanh": { off: range("2027-09-02", "2027-09-05"), source: "TB 11483/TB-BNV 09/10/2026" },
  },
};

const ORDER: Record<HolidayKind, number> = { off: 0, work: 1, obs: 2 };
const cache = new Map<string, Holiday[]>();

function baseDefs(k: string): Def[] {
  const defs: Def[] = [];
  const fixed = FIXED[k.slice(5)];
  if (fixed) defs.push(fixed);
  const l = solarToLunar(k);
  if (!l.leap) {
    const lunar = LUNAR[l.month + "-" + l.day];
    if (lunar) defs.push(lunar);
    if (l.month === 12) {
      const next = solarToLunar(addDays(k, 1));
      if (next.day === 1 && next.month === 1 && !next.leap) defs.push(GIAO_THUA);
    }
  }
  return defs;
}

export function holidaysOf(k: string): Holiday[] {
  const hit = cache.get(k);
  if (hit) return hit;
  const y = Number(k.slice(0, 4));
  const table = YEARS[y] ?? {};
  const out: Holiday[] = [];
  const coveredOcc = new Set<Occasion>();

  for (const d of baseDefs(k)) {
    const block = d.occ ? table[d.occ] : undefined;
    const statutory = typeof d.off === "function" ? d.off(y) : !!d.off;
    const off = block ? block.off.includes(k) : statutory;
    if (off && d.occ) coveredOcc.add(d.occ);
    out.push({
      name: typeof d.name === "function" ? d.name(y) : d.name,
      short: d.short,
      note: d.note,
      kind: off ? "off" : "obs",
    });
  }

  for (const [occ, block] of Object.entries(table) as [Occasion, YearBlock][]) {
    if (block.off.includes(k) && !coveredOcc.has(occ)) {
      out.push({ name: "Nghỉ " + OCC_NAME[occ], short: "Nghỉ", note: "Trong đợt nghỉ " + OCC_NAME[occ] + " theo lịch của Bộ Nội vụ.", kind: "off" });
    }
    if (block.work?.includes(k)) {
      out.push({ name: "Làm bù", short: "Làm bù", note: "Ngày đi làm bù cho đợt nghỉ " + OCC_NAME[occ] + ".", kind: "work" });
    }
  }

  out.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  cache.set(k, out);
  return out;
}

export const isOffDay = (k: string): boolean => holidaysOf(k).some((h) => h.kind === "off");

/** Số ngày làm việc trong [a, b] theo lịch công chức: T2–T6 trừ ngày nghỉ lễ, cộng ngày làm bù. */
export function countWorkdays(a: string, b: string): number {
  if (!validKey(a) || !validKey(b)) return 0;
  let n = 0;
  for (let k = a; k <= b; k = addDays(k, 1)) {
    const dow = parse(k).getDay();
    const weekday = dow !== 0 && dow !== 6;
    if (holidaysOf(k).some((h) => h.kind === "work") || (weekday && !isOffDay(k))) n++;
  }
  return n;
}
