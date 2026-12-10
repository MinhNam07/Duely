# Spec: Thay module "Đếm khoảng & chia sẻ" bằng tray "Khoảng ngày"

Ngày: 2026-11-28 · Mode: Operate (app UI) · Giữ nguyên hệ thiết kế "Điều Phối · Calm Workspace" trong `DESIGN.md`.

## 0. Tóm tắt quyết định

- **Tên mới:** "Khoảng ngày" (bỏ hẳn chữ "Đếm khoảng" khỏi UI).
- **Nội dung (hướng A):** hai ô `Từ → Đến` vừa để xem vừa để bấm chọn lại mốc, con số chính lớn, dòng phụ "N tuần M ngày · K ngày làm việc", checkbox "Tính cả hai đầu", danh sách việc trong khoảng (thu gọn được), nút "Tạo việc cho khoảng", nút ✕ bỏ chọn.
- **UX (hướng B):** không có thẻ cố định. Tray **ẩn khi chưa chọn khoảng**, chỉ hiện khi đang chọn hoặc đã có khoảng. Tray **dock ngay dưới lưới lịch, bên trong thẻ lịch** (`#calCenter`): đẩy nội dung xuống dưới, không che ô lịch, không làm lịch đổi chiều rộng.
- **Chia sẻ** tách ra thành hộp thoại riêng `#shareDialog`, mở từ menu Công cụ (desktop) và thẻ Công cụ (mobile). Không còn hiển thị link chia sẻ trong module khoảng.
- **Cột phải desktop bị bỏ:** ≥1440px chuyển từ 3 cột thành 2 cột (`280px | 1fr`), lịch rộng hơn. `#rightRail` chỉ còn dùng cho thẻ Công cụ trên mobile.

## 1. Trạng thái hiện tại (đã làm dở, cần rà lại)

Đã có sẵn, omp **tiếp tục từ đây**, không viết lại từ đầu:

1. `src/ui/state.ts`
   - Thêm biến `edgePickTemp` (cạnh `awaitEnd`).
   - Thêm hàm `pickRangeEdge(edge: "start" | "end")`: lấy `range()`, đặt `sel` = mốc **còn giữ** (chọn lại "start" thì neo `r[1]`, chọn lại "end" thì neo `r[0]`), `end = null`, `awaitEnd = true`; nếu `rangeMode` đang tắt thì bật tạm và đặt `edgePickTemp = true`.
   - Trong `select()`, nhánh `rangeMode && awaitEnd`: sau khi đặt `end`, nếu `edgePickTemp` thì tắt `rangeMode` và reset `edgePickTemp`.
   - `toggleRangeMode()` và `clearRange()` reset `edgePickTemp = false`.
   - Export `pickRangeEdge` trong object trả về của controller.
   - Focus target nhánh `where === "range"` đổi thành `"#rangeTray .rt-actions button", "#rangeTray .rt-slot"`.
2. `src/ui/range-tray.ts` (file mới) có:
   - `countWeekdays(a, b)`: đếm T2–T6 trong `[a, b]`.
   - `renderRangeTray(ctx)`: render tray vào `#rangeTray`, toggle class `has-range` trên `#calCenter`.
   - `renderShareDialog(ctx)`, `openShareDialog(ctx)`.
   - Lưu `inclusive` (`duely.range.inclusive`) và trạng thái mở danh sách (`duely.range.listOpen`) vào localStorage.

**Chưa làm:** HTML, CSS, nối vào `main.ts`, gỡ `renderRangeModule`, sửa `calendar.ts`, test, docs. Xem mục 3 trở đi.

> Rà `range-tray.ts` theo mục 2 dưới đây. File có thể đã bị sửa tay sau đó, nên đọc lại bản hiện tại trước khi sửa.

## 2. Đặc tả hành vi tray

### 2.1 Khi nào hiện

| Trạng thái controller | Tray |
|---|---|
| `range() === null && !rangeMode` | `hidden`, rỗng |
| `rangeMode && !awaitEnd` (vừa bật, chưa bấm ngày nào) | Hiện. Cả hai ô ghi "Chọn ngày…", ô **Từ** được tô là đang chờ. Hint: "Bấm ngày đầu trên lịch, rồi ngày cuối." |
| `awaitEnd && !range()` | Hiện. Một ô có ngày neo (`s.sel`), ô còn lại "Chọn ngày…" và được tô đang chờ. Hint: "Bấm ngày cuối trên lịch.", hoặc "Bấm ngày bắt đầu mới trên lịch." khi đang chọn lại mốc Từ |
| `range()` có giá trị | Hiện đầy đủ: ô ngày, con số, meta, checkbox, hành động, danh sách |
| Đang kéo chuột hoặc kéo chạm (`setRangePreview` → `onRangePreview`) | Cập nhật trực tiếp trong lúc kéo (gọi `renderRangeTray` trong `onRangePreview`) |

### 2.2 Ô Từ / Đến (`button.rt-slot`)

- Nội dung: nhãn nhỏ (`Từ` / `Đến`), giá trị `T7, 28/11` (dùng `shortDow` + `dd/mm`), năm nhỏ bên dưới `2026`.
- Bấm ô đã có ngày: đặt `pendingEdge = edge` (biến module) rồi gọi `ctx.ctrl.pickRangeEdge(edge)`. Ô đó chuyển sang "Chọn ngày…" (đang chờ), ô kia giữ nguyên ngày. Bấm một ngày trên lịch thì khoảng mới = mốc giữ lại + ngày vừa bấm (controller tự sắp thứ tự). Sau đó nếu trước đó không ở rangeMode thì rangeMode tắt lại.
- Ô đang chờ: `data-waiting="1"`: viền `--blue`, nền `--blue-wash`, chữ "Chọn ngày…" màu `--blue`. Ô trống và không chờ: `disabled`.
- `aria-label`: "Từ 28/11/2026. Bấm để chọn lại", hoặc "Từ: đang chờ chọn ngày trên lịch".

### 2.3 Con số & meta

- `gap = diff(r[0], r[1])`. Hiển thị `n = inclusive ? gap + 1 : gap`.
- Con số: `<strong class="rt-count">26<span> ngày</span></strong>`, số dùng `--fs-xl` (22px), weight 700, `tabular-nums`, màu `--blue`. Chữ " ngày" dùng `--fs-sm`, màu `--ink`, weight 600.
- Meta (`--fs-xs`/`--fs-sm`, `--muted`): ghép bằng ` · `:
  - phần tuần (chỉ khi `n ≥ 7`): `3 tuần` hoặc `3 tuần 5 ngày`;
  - ngày làm việc: `countWeekdays(inclusive ? r[0] : addDays(r[0], 1), r[1]) + " ngày làm việc"`.
  - Ví dụ: 28/11/2026 (T7) → 24/12/2026 (T5), không tính hai đầu: `26 ngày`, `3 tuần 5 ngày · 19 ngày làm việc`. Tính cả hai đầu: `27 ngày`, `3 tuần 6 ngày · 19 ngày làm việc` (28/11 là T7 nên không cộng ngày làm việc).
- Vùng tóm tắt có `role="status" aria-live="polite"`.

### 2.4 Checkbox "Tính cả hai đầu"

- Chỉ hiện khi đã có khoảng. Mặc định **tắt** (giữ cách đếm cũ: 0 ngày khi chọn 1 ngày).
- Đổi trạng thái thì lưu `localStorage["duely.range.inclusive"] = "1" | "0"` và render lại tray.
- Dùng checkbox gốc, `accent-color: var(--blue)`, cao tối thiểu 44px trên mobile.

### 2.5 Hành động (`.rt-actions`)

- `Tạo việc cho khoảng` (`.cbtn.cbtn-pri`, icon `plus` 14px): gọi `ctx.actions.openQuickAdd(false, r)`. Ẩn khi `readonly` hoặc chưa có khoảng.
- ✕ (`button.rt-close`, icon `close` 16px, 32×32px desktop, 44×44px mobile): `ctx.ctrl.clearRange()`. `aria-label` = "Bỏ chọn khoảng" (có khoảng) hoặc "Hủy chọn khoảng" (đang chờ). `title` thêm "(Esc)".
- **Esc:** kiểm tra trong `bindShortcuts` (state.ts) xem Esc đã gọi `clearRange` chưa. Nếu chưa, thêm: Esc khi `range()` hoặc `rangeMode` (và không có dialog/popover nào đang mở, focus không nằm trong input) thì `clearRange()`.

### 2.6 Danh sách việc trong khoảng

- `items = sortAgenda(s.data.filter(it => overlapsRange(it, r[0], r[1])))`.
- Có việc: `<details class="rt-list" open?>` + `<summary>N việc trong khoảng</summary>` + `<ul class="dlist" data-where="range">` dùng `renderDenseRow(ctx, it, "range", true)`. Ghi nhớ trạng thái mở (`duely.range.listOpen`, mặc định mở). `ul` có `max-height: 240px; overflow: auto`.
- Không có việc: `<p class="rt-empty">Chưa có việc nào trong khoảng này.</p>` (`--fs-xs`, `--muted`).

## 3. Thay đổi theo file

### 3.1 `index.html`

1. Trong `#calCenter`, **giữa** `.cal-stage` và `#calFoot`, thêm:
   ```html
   <div class="rtray" id="rangeTray" role="region" aria-label="Khoảng ngày" hidden></div>
   ```
2. Trong `.cal-head-meta`, **trước** `.cal-view-seg`, thêm nút vào chế độ chọn khoảng (lối vào chính trên mobile, lối vào cho bàn phím trên desktop):
   ```html
   <button type="button" class="cal-range-btn" id="btnRangeMode" aria-pressed="false" title="Chọn khoảng ngày — hoặc kéo qua các ô / Shift + bấm">Chọn khoảng</button>
   ```
   Style giống `.cal-today` (32px, viền `--edge`). Khi `aria-pressed="true"` dùng nền `--blue-wash`, chữ `--blue`, viền `--blue-bd`, nhãn đổi thành "Đang chọn…". Có icon `calendar` 14px phía trước (thêm trong `dom.ts`, cùng chỗ các icon khác được prepend).
3. Xóa `<section class="mod" id="rangeModule"></section>` khỏi `#rightRail`. Đổi `aria-label` của `#rightRail` thành `"Công cụ"`.
4. Thêm dialog chia sẻ (đặt cạnh `#installDialog`, theo đúng pattern `.dlg`):
   ```html
   <dialog id="shareDialog" aria-labelledby="shareTitle" closedby="any">
     <form method="dialog" class="dlg">
       <h2 id="shareTitle">Chia sẻ link chỉ xem</h2>
       <p class="dlg-note">Người nhận mở link là thấy kế hoạch, không sửa được. Link chứa sẵn dữ liệu tại thời điểm tạo: sau khi bạn sửa lịch, hãy tạo link mới.</p>
       <div id="shareBody"></div>
       <div class="dlg-actions">
         <button type="submit" value="close" class="cbtn">Đóng</button>
       </div>
     </form>
   </dialog>
   ```
5. Hộp `Phím tắt & mẹo` (dòng `<li><strong>Đếm khoảng &amp; việc nhiều ngày:</strong>…`): đổi thành `<strong>Khoảng ngày &amp; việc nhiều ngày:</strong>` và cập nhật mô tả: kéo qua các ô, Shift + bấm, hoặc nút **Chọn khoảng**. Bấm ô Từ/Đến để chọn lại một mốc. Esc để bỏ chọn.

### 3.2 `src/main.ts`

1. Import: bỏ `renderRangeModule` khỏi import `./ui/sidebar`; thêm `import { openShareDialog, renderRangeTray } from "./ui/range-tray";`.
2. Trong `render()`: thay `renderRangeModule(ctx)` bằng `renderRangeTray(ctx)`.
3. Trong hook `onRangePreview(r)`: thay `renderRangeModule(ctx)` bằng `renderRangeTray(ctx)`.
4. Handler `btnShare`: thay toàn bộ thân bằng `closeTools(false); await openShareDialog(ctx);`.
5. Handler `mobBtnShare`: thay bằng `await openShareDialog(ctx);`.
6. Thêm handler `btnRangeMode`: `click` → `if (isMobile() && !ctrl.getState().rangeMode) drafts.mobTab = "cal"; ctrl.toggleRangeMode();`.
7. Khi đóng `#shareDialog`, trả focus về nút đã mở nó. Dùng cơ chế `captureFocus`/restore có sẵn nếu phù hợp, không thì lưu `document.activeElement` trước `showModal()` rồi focus lại trong sự kiện `close`.

### 3.3 `src/ui/cmdbar.ts`

Trong hàm render command bar (nơi đang đặt `root.dataset.range`), thêm:
```ts
$("btnRangeMode").setAttribute("aria-pressed", s.rangeMode ? "true" : "false");
$("rangeModeLbl").textContent = s.rangeMode ? "Đang chọn…" : "Chọn khoảng";
```
Nút vẫn hiện ở chế độ chỉ xem (chỉ đếm, không tạo việc). Span `#rangeModeLbl` được tạo trong `dom.ts` (mục 3.7), giống `readonlyLbl`.

### 3.4 `src/ui/sidebar.ts`

- Xóa hàm `renderRangeModule` và các import chỉ hàm này dùng (`overlapsRange`, `diff`, `fmt`… **chỉ khi** không còn chỗ khác trong file dùng: kiểm tra bằng `tsc`).

### 3.5 `src/ui/calendar.ts`

1. Footer (`renderGrid` → đoạn dựng `footMob`): **xóa hẳn `footMob`**, vì tray thay thế nó. `$("calFoot").replaceChildren(legendEl)`.
2. Trên desktop, nếu legend rỗng (không có nhãn nào) thì thêm một dòng gợi ý mờ: `el("span", { class: "foot-hint", text: "Mẹo: kéo qua các ngày hoặc Shift + bấm để xem khoảng ngày." })`. Chỉ hiện khi tray đang ẩn.
3. Dòng có `setTimeout(... 350)` (long-press bắt đầu kéo trên cảm ứng) đang ghi text vào `.foot-mob > span`. Đổi thành: bỏ phần ghi hint đó, vì `setRangePreview` → `onRangePreview` → `renderRangeTray` đã hiện tray với khoảng 1 ngày. Giữ `navigator.vibrate?.(12)`.

### 3.6 `styles.css`

**Layout:**
- Rule `@media (min-width: 1440px)`: `.bento { grid-template-columns: 280px minmax(0, 1fr); }` và `.bento.rail-collapsed { grid-template-columns: minmax(0, 1fr); }`.
- Rule `960–1439px`: xóa dòng `.bento > .rail-right { grid-column: 2; grid-row: 2; }`; cột trái không cần `span 2` nữa (để `grid-row: 1`).
- `@media (min-width: 960px)`: thay `.rail-right { display: flex; … }` bằng `.rail-right { display: none; }`.
- Mobile `< 960px`: xóa hai rule `#rangeModule` (`order: -1` và `.mod-body { display: none }`); thêm `#appRoot[data-mob="cal"] .rail-right { display: none; }`.
- Mobile: xóa các rule `.foot-mob…`, và `#appRoot[data-range="0"] .cal-bar-foot` / `[data-dragging="1"] .cal-bar-foot` / nền xanh của `.cal-bar-foot`. Trên mobile ẩn hẳn `.cal-bar-foot` (legend đã có ở chỗ khác hoặc không cần), **hoặc** giữ legend nếu thấy cần. Mặc định: ẩn.
- Xóa `.range-readout*` (không còn dùng). Giữ `.share-row`, `.share-note` (dialog chia sẻ dùng lại).
- Xóa class `.foot-mob` khỏi rule `.mob-ico, .insp-qa, .foot-mob, #mobToolsCard, .mob-dock { display: none; }`.

**Tray (thêm mới, gần khối `.cal-bar-foot`):**
```css
.rtray { border-top: 1px solid var(--blue-bd); background: var(--blue-wash); padding: 12px 14px; display: grid; gap: 10px; }
.rtray[hidden] { display: none; }
.rt-main { display: flex; align-items: center; gap: 12px 16px; flex-wrap: wrap; }
.rt-slots { display: flex; align-items: stretch; gap: 6px; }
.rt-slot { display: grid; grid-template-areas: "lbl lbl" "val yr"; justify-items: start; align-items: baseline; column-gap: 6px; min-width: 116px; padding: 6px 10px; border: 1px solid var(--blue-bd); border-radius: var(--r-sm); background: var(--surface); color: var(--ink); font: inherit; text-align: left; cursor: pointer; font-variant-numeric: tabular-nums; }
.rt-slot:hover:not(:disabled) { border-color: var(--blue); }
.rt-slot:disabled { cursor: default; opacity: .7; }
.rt-slot[data-waiting="1"] { border-color: var(--blue); box-shadow: 0 0 0 1px var(--blue); }
.rt-slot[data-waiting="1"] .rt-slot-val { color: var(--blue); }
.rt-slot-lbl { grid-area: lbl; font: 600 var(--fs-xs)/1.2 var(--sans); color: var(--muted); }
.rt-slot-val { grid-area: val; font: 650 var(--fs-sm)/1.3 var(--sans); }
.rt-slot-yr { grid-area: yr; font-size: var(--fs-xs); color: var(--muted); }
.rt-arrow { display: inline-flex; align-items: center; color: var(--blue); }
.rt-sum { display: grid; gap: 2px; min-width: 0; }
.rt-count { font: 700 var(--fs-xl)/1.1 var(--sans); letter-spacing: -0.015em; color: var(--blue); font-variant-numeric: tabular-nums; }
.rt-count span { font: 600 var(--fs-sm)/1 var(--sans); color: var(--ink); letter-spacing: 0; }
.rt-meta { font-size: var(--fs-xs); color: var(--muted); }
.rt-sum.is-hint .rt-meta { font-size: var(--fs-sm); color: var(--ink); font-weight: 500; }
.rt-incl { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-xs); color: var(--ink); cursor: pointer; }
.rt-incl input { accent-color: var(--blue); margin: 0; }
.rt-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; }
.rt-create { display: inline-flex; align-items: center; gap: 6px; }
.rt-close { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid transparent; border-radius: var(--r-sm); background: transparent; color: var(--muted); cursor: pointer; }
.rt-close:hover { background: var(--surface); color: var(--ink); border-color: var(--edge); }
.rt-list summary { cursor: pointer; font: 600 var(--fs-xs)/1 var(--sans); color: var(--ink); padding: 4px 0; }
.rt-list .dlist { max-height: 240px; overflow: auto; margin-top: 6px; background: var(--surface); border: 1px solid var(--edge); border-radius: var(--r-sm); }
.rt-empty { margin: 0; font-size: var(--fs-xs); color: var(--muted); }
.cal-range-btn { /* copy style .cal-today */ display: inline-flex; align-items: center; gap: 6px; }
.cal-range-btn[aria-pressed="true"] { background: var(--blue-wash); color: var(--blue); border-color: var(--blue-bd); }
```
- Thêm `.cal-range-btn` vào selector chung `.cal-step, .cal-month-btn, .cal-today` (cả `:hover`, `:active`).
- Thêm dòng `@media (prefers-reduced-motion: no-preference)`: tray hiện bằng animation `rt-in` (opacity 0 → 1, `translateY(-4px)` → 0, 160ms, `cubic-bezier(.2,.8,.2,1)`). **Không** animate khi chỉ render lại trong lúc kéo (chỉ chạy lúc tray chuyển từ `hidden` sang hiện: dùng `@starting-style` hoặc thêm class một lần).
- Dark mode: chỉ dùng token, không hardcode màu. Kiểm tra chữ `--muted` trên `--blue-wash` đạt ≥ 4.5:1 ở cả hai theme; nếu không đạt thì đổi `.rt-meta`/`.rt-slot-lbl` sang `--ink` với opacity cao hơn, hoặc dùng `--blue` cho nhãn.

**Mobile `< 960px`:**
```css
.rtray { padding: 10px; }
.rt-main { display: grid; grid-template-columns: 1fr auto; }
.rt-slots { grid-column: 1 / -1; }
.rt-slot { flex: 1; min-width: 0; min-height: 52px; }
.rt-actions { grid-column: 1 / -1; margin-left: 0; }
.rt-create { flex: 1; min-height: 44px; justify-content: center; }
.rt-close { width: 44px; height: 44px; }
.rt-incl { min-height: 44px; }
.cal-range-btn { min-height: 44px; padding: 0 12px; }
```
- Sau khi bấm "Chọn khoảng" trên mobile, nếu tray nằm ngoài viewport thì không cuộn tự động (tránh nhảy trang). Chỉ cuộn `scrollIntoView({block:"nearest"})` **sau khi** đã có khoảng.

### 3.7 `src/ui/dom.ts`

- Prepend `svgIcon("calendar", 14)` cho `#btnRangeMode` và bọc chữ trong `<span id="rangeModeLbl">`, cùng chỗ đang `prepend` icon cho `btnShare`.

## 4. Test (Vitest, `test/`)

1. `countWeekdays`: 
   - `("2026-11-28","2026-11-28")` (T7) → 0
   - `("2026-11-30","2026-12-06")` (T2→CN) → 5
   - `("2026-11-29","2026-12-24")` → 19; `("2026-11-28","2026-12-24")` → 19; `("2026-11-27","2026-12-24")` (T6) → 20
   - `("2026-01-01","2026-12-31")` → 261
2. Controller `pickRangeEdge`:
   - chọn khoảng 10→20, `pickRangeEdge("start")`, `select("2026-…-05")` → `range()` = [05, 20], `rangeMode === false`.
   - chọn khoảng 10→20, `pickRangeEdge("end")`, `select(25)` → [10, 25].
   - đang ở `rangeMode` (bật tay), `pickRangeEdge` xong thì `rangeMode` vẫn `true`.
   - chọn lại mốc sang ngày nằm ngoài mốc còn giữ (vd neo 20, bấm 25) → range [20, 25] (controller tự sắp).
3. Chạy toàn bộ: `npm test`, `npx tsc -p tsconfig.app.json --noEmit` (hoặc script typecheck trong `package.json`).

## 5. Kiểm tra trên trình duyệt (bắt buộc)

Chạy dev server (`npm run dev`), kiểm tra ở **1440×900, 1024×768, 390×844**, theme **Sáng và Tối**:

- [ ] Tải trang: không thấy tray, không có cột phải trống trên desktop; lịch rộng ra (≥1440px).
- [ ] Kéo chuột qua 28/11 → 24/12: tray hiện dưới lưới **trong lúc kéo**, số cập nhật liên tục, lịch không đổi chiều rộng hay nhảy layout.
- [ ] Shift + bấm hoạt động như cũ.
- [ ] Bấm ô "Từ" → ô chuyển sang "Chọn ngày…" viền xanh → bấm 20/11 → khoảng 20/11–24/12; bấm ngày tiếp theo trên lịch mở chi tiết ngày như bình thường (rangeMode đã tắt).
- [ ] Checkbox "Tính cả hai đầu": số +1, ngày làm việc đúng; tải lại trang vẫn nhớ.
- [ ] "Tạo việc cho khoảng" mở Quick-Add với hai mốc điền sẵn.
- [ ] ✕ và Esc đều đóng tray, bỏ tô khoảng trên lịch.
- [ ] Chế độ **Năm**: kéo xuyên tháng, tray vẫn hiện dưới lưới năm.
- [ ] Mobile: nút "Chọn khoảng" ≥44px, chạm ngày đầu/cuối hoạt động; long-press kéo hiện tray; mọi nút trong tray ≥44px; không tràn ngang ở 320px.
- [ ] Chế độ chỉ xem (`Xem trước bản chia sẻ`): tray vẫn đếm được, **không** có nút tạo việc.
- [ ] Công cụ → "Chia sẻ link chỉ xem": mở `#shareDialog`, input đã được chọn sẵn, "Chép link" đổi thành "Đã chép" 1.6 giây, "Gửi qua app" chỉ hiện khi có `navigator.share`; Esc/Đóng trả focus về nút đã mở. Lịch trống thì không mở dialog, chỉ hiện toast lỗi như cũ.
- [ ] Console không có lỗi. Không còn tham chiếu `#rangeModule`: `grep -rn "rangeModule\|foot-mob\|Đếm khoảng" src index.html styles.css` phải ra rỗng (trừ comment đã cập nhật).
- [ ] Contrast chữ phụ trên nền `--blue-wash` ≥ 4.5:1 ở cả hai theme.

## 6. Cập nhật tài liệu

- `DESIGN.md`: mục Layout. Đổi Bento ≥1440px thành 2 cột; thay mọi mô tả "Đếm khoảng & chia sẻ" bằng tray "Khoảng ngày" (dock dưới lịch, ẩn khi trống, ô Từ/Đến bấm để chọn lại, ngày làm việc, tính cả hai đầu); thêm `#shareDialog`; ghi lại component `.rtray` trong phần Components.
- `PRODUCT.md`: dòng Responsive layout (`≥1440px` thành `280px | 1fr`, bỏ "range tools stay below the calendar" → "range tray docks under the calendar only while a range is active"); dòng Sharing (link hiện trong hộp thoại riêng).
- `.impeccable/surfaces/calendar-html.md`: cập nhật FIRST VIEWPORT tương ứng (bỏ right rail).
- `README.md`: nếu có nhắc "Đếm khoảng" thì đổi tên.

## 7. Ngoài phạm vi (không làm)

- Preset chip ("7 ngày tới", "Đến cuối tháng") và mặc định "Từ = hôm nay": để sau.
- Ngày lễ khi tính ngày làm việc: chỉ tính T2–T6.
- Không đổi logic tạo việc theo khoảng trong Quick-Add.

## 8. Commit

Một commit: `feat: replace range module with contextual "Khoảng ngày" tray and share dialog`.
