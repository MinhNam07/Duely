# Lịch âm và ngày lễ Việt Nam — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mọi ô lịch Tháng hiện ngày âm; ngày nghỉ lễ tô nền san hô và ghi tên ở đáy ô; ngày kỷ niệm ghi chữ xám; Chi tiết ngày có ngày âm đầy đủ và giới thiệu lễ; lịch Năm tô ngày nghỉ.

**Architecture:** Hai module thuần logic trong `shared/`: `lunar.ts` đổi dương sang âm (thuật toán Hồ Ngọc Đức, múi giờ +7 cố định) và `holidays-vn.ts` (danh sách lễ, bảng từng năm, `holidaysOf`). Một module thuần trong `src/ui/holiday-view.ts` biến kết quả thành dữ liệu hiển thị cho ô, để test được trong môi trường node. Sau đó `calendar.ts`, `sidebar.ts`, `styles.css` chỉ việc vẽ.

**Tech Stack:** TypeScript strict, Vite, DOM thuần qua `el()` (`src/ui/dom.ts`), Vitest (`environment: "node"`, `test/**/*.test.ts`).

**Spec:** `docs/superpowers/specs/2026-12-10-lich-am-ngay-le-design.md`

## Global Constraints

- Không thêm thư viện. Chạy offline. Không gọi mạng.
- Ngày âm tính theo múi giờ **+7 cố định**, không phụ thuộc múi giờ của máy. Chỉ đọc y/m/d từ key `YYYY-MM-DD`, không dùng `Date` để tính.
- Mọi hàm mới nhận và trả về key dạng `YYYY-MM-DD`.
- Chữ không nhỏ hơn **11px**.
- Màu sáng: `--hol: #B5402A; --hol-wash: #FFEDE8;` · màu tối: `--hol: #F08C76; --hol-wash: #3A211C;`. Ngày âm thường trong ô ngày nghỉ dùng `--muted`.
- Ngày lễ không đi vào `.ics`, Xuất/Nhập JSON, đồng bộ hay link `#plan=`. Không sửa `shared/types.ts`, `sync-merge.ts`, `api/`.
- Nền ngày đang chọn, nền khoảng ngày (`.rng`) và số ngày hôm nay luôn đè lên nền lễ.
- Bảng từng năm theo lịch khối công chức (Bộ Nội vụ), ghi đè theo **từng dịp**. Dịp chưa có trong bảng thì dùng cờ nghỉ mặc định. Không đoán ngày nghỉ bù.

## Review Focus

1. **Ngày trước Tết thuộc năm âm trước:** 5/2/2027 phải là "29 tháng Chạp năm **Bính Ngọ**", không phải Đinh Mùi. Test ở Task 1.
2. **Giao thừa là ngày liền trước mùng 1 Tết,** dù tháng Chạp có 29 hay 30 ngày. Đừng cứng là ngày 30. Test ở Task 2 (năm 2027 rơi vào 29, năm 2025 kiểm theo dữ liệu).
3. **Ngày nghỉ trùng ngày kỷ niệm:** 14/2/2026 nằm trong kỳ nghỉ Tết và cũng là Lễ tình nhân. Ô ghi "Nghỉ Tết", Chi tiết ngày liệt kê cả hai. Test ở Task 2.
4. **Máy đặt múi giờ khác (ví dụ UTC−5):** kết quả không được đổi. Test ở Task 1 bằng cách đặt `process.env.TZ`.
5. **Ô hôm nay, ô đang chọn hoặc khoảng ngày rơi vào ngày nghỉ:** nền chọn hoặc khoảng ngày thắng nền lễ, số hôm nay vẫn chữ trắng trên nền đỏ, tên lễ vẫn đọc được. Kiểm tra bằng mắt ở Task 3.

---

### Task 1: Đổi dương lịch sang âm lịch

**Files:**
- Create: `shared/lunar.ts`
- Test: `test/lunar.test.ts`

**Interfaces:**
- Produces:
  - `export interface LunarDate { day: number; month: number; year: number; leap: boolean }`
  - `export function solarToLunar(k: string): LunarDate`: có cache trong `Map<string, LunarDate>`.
  - `export function canChiYear(lunarYear: number): string`: ví dụ `"Đinh Mùi"`.
  - `export function lunarShort(l: LunarDate): { text: string; leap: boolean; accent: boolean }`
    - `text`: ngày thường là `"29"`; mùng 1 là `"1/1"`.
    - `leap: true` khi mùng 1 rơi vào tháng nhuận. Chữ "N" do UI thêm vào, để có thể ẩn trên điện thoại.
    - `accent`: true khi `day === 1 || day === 15`.
  - `export function lunarLong(l: LunarDate): string`: ví dụ `"Mùng 1 tháng Giêng năm Đinh Mùi"`.

- [ ] **Step 1: Viết test (sẽ fail)**

```ts
import { describe, expect, it } from "vitest";
import { solarToLunar, lunarShort, lunarLong, canChiYear } from "../shared/lunar";

describe("solarToLunar", () => {
  it.each([
    ["2026-02-17", { day: 1, month: 1, year: 2026, leap: false }],
    ["2027-02-06", { day: 1, month: 1, year: 2027, leap: false }],
    ["2007-02-17", { day: 1, month: 1, year: 2007, leap: false }], // CN ra 18/2
    ["2030-02-02", { day: 1, month: 1, year: 2030, leap: false }], // CN ra 3/2
    ["2027-02-05", { day: 29, month: 12, year: 2026, leap: false }],
    ["2028-06-23", { day: 1, month: 5, year: 2028, leap: true }],
  ])("%s", (k, want) => expect(solarToLunar(k)).toEqual(want));
});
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
it("không phụ thuộc múi giờ máy", () => {
  const old = process.env.TZ; process.env.TZ = "America/New_York";
  try { expect(solarToLunar("2030-02-02").day).toBe(1); } finally { process.env.TZ = old; }
});
```

- [ ] **Step 2: Chạy `npx vitest run test/lunar.test.ts`.** Kỳ vọng: FAIL vì chưa có module.

- [ ] **Step 3: Viết `shared/lunar.ts`**

Port nguyên thuật toán Hồ Ngọc Đức (`jdFromDate`, `getNewMoonDay`, `getSunLongitude`, `getLunarMonth11`, `getLeapMonthOffset`, `convertSolar2Lunar`) với `timeZone = 7`. Bản đã chạy đúng nằm ở `/private/tmp/claude-501/s/391293587269/scratchpad/lunar.mjs`; nếu file đó đã mất thì port từ bài gốc "Thuật toán tính âm lịch" của Hồ Ngọc Đức.

Tên gọi:
- Can: `["Canh","Tân","Nhâm","Quý","Giáp","Ất","Bính","Đinh","Mậu","Kỷ"][y % 10]`
- Chi: `["Thân","Dậu","Tuất","Hợi","Tý","Sửu","Dần","Mão","Thìn","Tỵ","Ngọ","Mùi"][y % 12]`
- Tháng: `["Giêng","Hai","Ba","Tư","Năm","Sáu","Bảy","Tám","Chín","Mười","Mười Một","Chạp"]`
- Ngày 1–10 viết `"Mùng N"`, từ 11 trở đi chỉ viết số.

- [ ] **Step 4: Chạy `npx vitest run test/lunar.test.ts`.** Kỳ vọng: PASS.

- [ ] **Step 5: Commit**: `git add shared/lunar.ts test/lunar.test.ts && git commit -m "feat: add Vietnamese lunar date conversion"`

---

### Task 2: Danh sách lễ và bảng từng năm

**Files:**
- Create: `shared/holidays-vn.ts`
- Test: `test/holidays-vn.test.ts`

**Interfaces:**
- Consumes: `solarToLunar` (Task 1). Cần tìm key của mùng 1 Tết năm âm Y: duyệt từ 21/1 đến 20/2 năm Y, lấy ngày đầu tiên có `{day:1, month:1, leap:false}`. Có cache theo năm.
- Produces:
  - `export type HolidayKind = "off" | "obs" | "work"`. Lần lượt là: ngày nghỉ, ngày kỷ niệm, ngày làm bù.
  - `export interface Holiday { name: string; short: string; note: string; kind: HolidayKind }`
  - `export function holidaysOf(k: string): Holiday[]`: thứ tự `off`, rồi `work`, rồi `obs`. Trả mảng rỗng nếu không có gì.
  - `export function isOffDay(k: string): boolean`

**Dữ liệu** (lấy đúng theo spec, mục "Danh sách ngày lễ"):
- `FIXED`: lễ theo lịch dương `{ md: "MM-DD", name, short, note, off: boolean | ((y) => boolean), nameFor?: (y) => string }`.
  - 24/11 nghỉ khi `y >= 2026`.
  - 27/7 nghỉ khi `y >= 2027`; từ 2027 đổi tên thành "Ngày Tổ quốc tri ân", trước đó là "Ngày Thương binh Liệt sĩ".
- `LUNAR`: lễ theo lịch âm `{ lm, ld, ... }`.
  - Giao thừa là trường hợp riêng: ngày liền trước mùng 1 Tết.
  - Mùng 1, 2, 3 Tết và Giỗ Tổ 10/3 là ngày nghỉ.
- `note`: một câu, giọng trung tính. Người làm tự viết.
- Mỗi lễ nghỉ thuộc một dịp: `type Occasion = "tet-dl" | "tet" | "gio-to" | "30-4" | "1-5" | "quoc-khanh" | "van-hoa"`. Ngày 27/7 cũng thuộc một dịp, đặt tên `"tri-an"`.
- `YEARS: Record<number, Partial<Record<Occasion, { off: string[]; work?: string[]; source: string }>>>`
  - **2026:**
    - `tet-dl`: nghỉ 2026-01-01 → 01-04, làm bù 2026-01-10.
    - `tet`: nghỉ 2026-02-14 → 02-22.
    - `quoc-khanh`: nghỉ 2026-08-29 → 09-02, làm bù 2026-08-22.
    - `van-hoa`: nghỉ 2026-11-24.
  - **2027:**
    - `tet`: nghỉ 2027-02-04 → 02-10, source `"TB 11483/TB-BNV 09/10/2026"`.
    - `quoc-khanh`: nghỉ 2027-09-02 → 09-05.
  - Ghi `source` cho từng khối. Với 2026 thì ghi số văn bản tra được ở Step 3.

**Quy tắc gộp** cho key `k`, năm `y`:
1. Với mỗi lễ thuộc một dịp đã có trong `YEARS[y]`, bỏ cờ nghỉ mặc định của lễ đó.
2. Rồi xét từng ngày trong `off[]`:
   - Nếu ngày đó trùng ngày của lễ, thì lễ đó là ngày nghỉ.
   - Nếu không, thêm một mục `{ kind:"off", name:"Nghỉ " + tên dịp }`. Tên dịp: Tết Dương lịch, Tết, Giỗ Tổ, lễ 30/4, lễ 1/5, Quốc khánh, Ngày Văn hoá. Mục `short` dùng tên ngắn tương ứng.
3. Mỗi ngày trong `work[]` cho một mục `{ kind:"work", name:"Làm bù", short:"Làm bù" }`.
4. Dịp chưa có trong `YEARS[y]` thì giữ cờ nghỉ mặc định.

- [ ] **Step 1: Viết test (sẽ fail)**

```ts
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
  });
  it("năm không có bảng: chỉ ngày luật ấn định", () => {
    expect(names("2030-02-01")[0]).toBe("off:Giao thừa"); // Tết 2030 = 2/2
    expect(isOffDay("2030-02-04")).toBe(true);   // mùng 3
    expect(isOffDay("2030-02-05")).toBe(false);  // mùng 4: không đoán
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
  it("ngày thường", () => expect(holidaysOf("2027-03-17")).toEqual([]));
});
```

- [ ] **Step 2: Chạy `npx vitest run test/holidays-vn.test.ts`.** Kỳ vọng: FAIL.

- [ ] **Step 3: Tra lịch nghỉ chính thức năm 2026 cho Giỗ Tổ (26/4) và 30/4–1/5.** Nguồn: thông báo của Bộ Nội vụ, baochinhphu.vn, xaydungchinhsach.chinhphu.vn. Kết quả:
  - Có văn bản thì thêm khối `gio-to`, `30-4`, `1-5` vào `YEARS[2026]`, ghi số văn bản vào `source`.
  - Không có thì để trống. Khi đó app tự dùng cờ mặc định.
  - Cuối cùng, ghi kết quả tra vào commit message.

- [ ] **Step 4: Viết `shared/holidays-vn.ts`** theo phần Interfaces, Dữ liệu và Quy tắc gộp ở trên. Có cache kết quả `holidaysOf` theo key.

- [ ] **Step 5: Chạy `npx vitest run`.** Kỳ vọng: PASS toàn bộ, kể cả các test cũ.

- [ ] **Step 6: Commit**: `git add shared/holidays-vn.ts test/holidays-vn.test.ts && git commit -m "feat: add Vietnamese holiday data and per-year schedule"`

---

### Task 3: Ô lịch Tháng

**Files:**
- Create: `src/ui/holiday-view.ts`
- Test: `test/holiday-view.test.ts`
- Modify: `src/ui/calendar.ts`, hàm `renderMonthCells` (khoảng dòng 161–305)
- Modify: `styles.css`: thêm token ở `:root` (khoảng dòng 3–57) và trong khối `prefers-color-scheme: dark` (dòng 63), cùng các selector chế độ tối thủ công nếu có (tìm theo `--urg-wash`); thêm style ô; thêm luật trong `@media (max-width: 599.98px)` (dòng 2013).

**Interfaces:**
- Consumes: `solarToLunar`, `lunarShort`, `lunarLong` (Task 1); `holidaysOf` (Task 2).
- Produces:
  - `export interface DayHolidayView { lunar: { text: string; leap: boolean; accent: boolean }; offday: boolean; foot: { name: string; short: string; kind: HolidayKind } | null; aria: string }`
  - `export function dayHolidayView(k: string): DayHolidayView`
    - `foot` là `holidaysOf(k)[0]`, hoặc `null` nếu ngày đó không có lễ.
    - `aria` có dạng `", " + lunarLong(...)`, nối thêm `", " + tên lễ + ", ngày nghỉ" | ", ngày kỷ niệm" | ", làm bù"` cho mỗi lễ.

- [ ] **Step 1: Viết test (sẽ fail)**

```ts
import { expect, it } from "vitest";
import { dayHolidayView } from "../src/ui/holiday-view";
it("ngày nghỉ", () => {
  const v = dayHolidayView("2027-02-06");
  expect(v.offday).toBe(true);
  expect(v.lunar).toEqual({ text: "1/1", leap: false, accent: true });
  expect(v.foot?.kind).toBe("off");
  expect(v.aria).toContain("Mùng 1 tháng Giêng năm Đinh Mùi");
  expect(v.aria).toContain("ngày nghỉ");
});
it("ngày kỷ niệm", () => {
  const v = dayHolidayView("2027-02-03");
  expect(v.offday).toBe(false);
  expect(v.foot).toMatchObject({ kind: "obs", name: "Thành lập Đảng" });
});
it("ngày thường", () => {
  const v = dayHolidayView("2027-03-17");
  expect(v.offday).toBe(false);
  expect(v.foot).toBeNull();
});
```

  Tên trong `FIXED` phải đúng là `"Thành lập Đảng"`.

- [ ] **Step 2: Chạy `npx vitest run test/holiday-view.test.ts`.** Kỳ vọng: FAIL.

- [ ] **Step 3: Viết `src/ui/holiday-view.ts`.** Module này không được import gì từ DOM.

- [ ] **Step 4: Chạy lại test.** Kỳ vọng: PASS.

- [ ] **Step 5: Vẽ trong `renderMonthCells`.** Áp dụng cho cả ô tương tác lẫn `month-face`, tức các trang vẽ sẵn khi vuốt.
  - Ô ngày nghỉ (`v.offday`) thêm class `hol-off`.
  - Trong `.c-head`, đặt `<span class="c-lunar[ is-accent]">{text}<span class="c-lunar-leap">N</span></span>`. Phần `c-lunar-leap` chỉ có khi `leap`. Span này nằm trong cụm bên phải, trước `!N` và nút `+`.
  - Cuối ô thêm `<span class="c-hol c-hol-{kind}"><span class="c-hol-full">{name}</span><span class="c-hol-short">{short}</span></span>` khi có `foot`, với `aria-hidden="true"`.
  - Nối `v.aria` vào `aria-label` ngay sau `longFmt(k)`.

- [ ] **Step 6: CSS**
  - Thêm token màu theo Global Constraints.
  - `.cell.hol-off, .month-face.hol-off { background: var(--hol-wash) }`. Đặt **trước** các luật `.cell.rng` và `.cell:hover` (khoảng dòng 726–729), hoặc dùng độ ưu tiên thấp hơn, để nền chọn và nền khoảng ngày thắng.
  - `.hol-off .c-num { color: var(--hol) }`, trừ ô `.today`.
  - `.c-lunar { font-size: 11px; color: var(--faint-text); font-variant-numeric: tabular-nums }`
  - `.hol-off .c-lunar:not(.is-accent) { color: var(--muted) }`
  - `.c-lunar.is-accent { color: var(--hol); font-weight: 700 }`
  - `.c-hol { margin-top: auto; font-size: 11px; ellipsis một dòng }`
    - `.c-hol-off`: màu `--hol`, `font-weight: 600`.
    - `.c-hol-obs` và `.c-hol-work`: màu `--muted`.
  - `.c-hol-short { display: none }`
  - Trong `@media (max-width: 599.98px)`, theo thứ tự trong spec:
    - `.c-hol-full { display: none }`, `.c-hol-short { display: inline }`
    - `.c-lunar-leap { display: none }`
    - Thu `.c-ov` còn `!`, theo cách hiện có trong `calendar.ts`. Ví dụ render thêm `<span class="c-ov-n">` cho phần số, rồi ẩn span đó trên điện thoại.
    - Nếu ở 360px hàng `.c-head` vẫn tràn thì cho `.c-lunar` xuống dòng, nằm cạnh `.c-hol` ở đáy ô, nhưng không đẩy `.c-rows` xuống.

- [ ] **Step 7: Kiểm tra bằng mắt.** Chạy dev server (`npm run dev`, qua `preview_start`), mở tháng 2/2027 ở khổ desktop, 390px, 375px và 360px, cả chế độ sáng lẫn tối. Phải thấy:
  - Các ô 4–10/2 có nền san hô, ô 5/2 ghi "Giao thừa", ô 6/2 có ngày âm `1/1` tô màu nhấn.
  - Ô 3/2 có chữ xám "Thành lập Đảng".
  - Bấm chọn ô 6/2: viền hoặc nền chọn hiện đè lên nền lễ.
  - Chọn khoảng ngày 3–8/2: nền khoảng ngày thắng nền lễ.
  - Mở tháng hiện tại: ô hôm nay vẫn có số chữ trắng trên nền đỏ đặc.
  - Không có ô nào bị tràn chữ.
  - Chụp màn hình làm bằng chứng.

- [ ] **Step 8: Chạy `npm run typecheck && npx vitest run`.** Kỳ vọng: không lỗi, toàn bộ test PASS.

- [ ] **Step 9: Commit**: `git add src/ui/holiday-view.ts test/holiday-view.test.ts src/ui/calendar.ts styles.css && git commit -m "feat: show lunar dates and holidays in month cells"`

---

### Task 4: Chi tiết ngày và lịch Năm

**Files:**
- Modify: `index.html:187`: trong `.day-dlg-heading`, thêm `<p id="dayDlgLunar" class="day-dlg-lunar"></p>` ngay sau `#dayDlgRel`, và `<ul id="dayDlgHolidays" class="day-dlg-hols" hidden></ul>` ở đầu `#dayDlgBody`.
- Modify: `src/ui/sidebar.ts:380`: ngay sau dòng `$("dayDlgTitle").textContent = longFmt(s.sel);`.
- Modify: `src/ui/calendar.ts`: `renderYearGrid` (khoảng dòng 48–155).
- Modify: `styles.css`.

**Interfaces:**
- Consumes: `solarToLunar`, `lunarLong` (Task 1); `holidaysOf`, `isOffDay` (Task 2).

- [ ] **Step 1: Chi tiết ngày.** Gán `#dayDlgLunar.textContent = lunarLong(solarToLunar(s.sel))`. Với mỗi lễ trong `holidaysOf(s.sel)`, thêm một `<li>` vào `#dayDlgHolidays`, gồm:
  - tên lễ;
  - nhãn `"Ngày nghỉ"`, `"Ngày kỷ niệm"` hoặc `"Làm bù"`;
  - `note`, trừ khi là ngày làm bù.

  Không có lễ thì đặt `hidden`. Code đặt trong cùng hàm, nên tự cập nhật khi bấm ‹ › đổi ngày.

  CSS:
  - `.day-dlg-lunar`: 13px, màu `--muted`.
  - Nhãn "Ngày nghỉ": màu `--hol` trên nền `--hol-wash`.
  - Nhãn "Ngày kỷ niệm": màu `--muted`.

- [ ] **Step 2: Lịch Năm.**
  - Thêm class `hol-off` vào `.ycell` khi `isOffDay(k)`.
  - Nối vào `aria-label` tên các lễ, kèm loại ngày như ở Task 3.
  - Thêm `title` là tên lễ đầu tiên.
  - CSS: `.ycell.hol-off { background: var(--hol-wash) }` và `.ycell.hol-off .ynum { color: var(--hol) }`. Đặt trước các luật `.ycell.has-span` và `.ycell.rng` (khoảng dòng 947–948) để nền khoảng ngày thắng. Trường hợp `.has-span` trùng `.hol-off` thì nền lễ thắng.

- [ ] **Step 3: Kiểm tra bằng mắt.**
  - Mở Chi tiết ngày 6/2/2027: thấy dòng "Mùng 1 tháng Giêng năm Đinh Mùi", tên lễ và nhãn "Ngày nghỉ".
  - Mở ngày 14/2/2026: thấy cả hai lễ.
  - Bấm › sang ngày thường: phần lễ ẩn đi.
  - Ở lịch Năm 2027: tháng 2 tô các ngày 4–10, tháng 9 tô 2–5.
  - Kiểm tra cả chế độ sáng và tối. Chụp màn hình.

- [ ] **Step 4: Chạy `npm run typecheck && npx vitest run`.** Kỳ vọng: không lỗi, toàn bộ test PASS.

- [ ] **Step 5: Commit**: `git add index.html src/ui/sidebar.ts src/ui/calendar.ts styles.css && git commit -m "feat: show lunar date and holidays in day detail and year view"`

---

### Task 5: Tài liệu và dọn dẹp

**Files:**
- Modify: `PRODUCT.md:29`: bỏ "lunar calendar, public holidays" khỏi dòng "Still out of scope", chỉ giữ "week view". Thêm một mục `- Lịch âm & ngày lễ (2026-12-10): …` tóm tắt tính năng, trong đó nêu: bảng từng năm theo lịch công chức, mỗi năm phải cập nhật sau khi Bộ Nội vụ công bố, file `shared/holidays-vn.ts`.
- Modify: `DESIGN.md`: thêm `--hol` và `--hol-wash` cho cả sáng và tối, ghi rõ dùng cho ngày nghỉ lễ và lý do không dùng cam (trùng `--urg-wash`).
- Modify: `README.md`: chỉ sửa nếu README có liệt kê tính năng.
- Modify: `.gitignore`: thêm `.superpowers/`.

- [ ] **Step 1: Sửa các file trên.**
- [ ] **Step 2: Chạy `git status --short`.** Kỳ vọng: không còn thấy `.superpowers/`.
- [ ] **Step 3: Commit**: `git add PRODUCT.md DESIGN.md README.md .gitignore && git commit -m "docs: document lunar calendar and holidays"`

  Lưu ý: `PRODUCT.md`, `DESIGN.md`, `README.md` đang có sẵn thay đổi chưa commit của người dùng. Dùng `git add -p` để chỉ commit phần của task này, hoặc hỏi người dùng trước.
