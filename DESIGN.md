---
name: Lịch Deadline
description: Lịch theo dõi deadline cá nhân theo hướng Điều Phối · Calm Workspace, font sans hệ thống tabular-nums, Bento 3 cột, dải mật độ 12 tháng, chạy offline như PWA.
colors:
  bg: "#F7F7F5"
  surface: "#FFFFFF"
  ink: "#37352F"
  muted: "#6F6E69"
  faint: "#A4A39F"
  faint-text: "#74736E"
  edge: "rgba(55, 53, 47, 0.09)"
  blue: "#1F6FC5"
  blue-wash: "#EEF6FF"
  blue-bd: "#CFE4FA"
  today: "#C7433D"
  overdue: "#B83A35"
  overdue-wash: "#FDF2F2"
  overdue-bd: "#F2B8B5"
  urgent: "#A65A0B"
  urgent-wash: "#FDF6EC"
  urgent-bd: "#F1DDBF"
  ok: "#0D6E60"
  ok-wash: "#ECF7F3"
  solid-blue: "#1F6FC5"
  solid-blue-hover: "#1A5FAA"
  solid-ov: "#B83A35"
  solid-ov-hover: "#9E2F2A"
  solid-today: "#C7433D"
  inv-bg: "#37352F"
  inv-fg: "#FFFFFF"
typography:
  display:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  figure:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  lg:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.25
  md:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.35
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  sm:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.35
  label:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "12px"
    fontWeight: 600
rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  sheet: "16px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "20px"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 14px"
  button-primary:
    backgroundColor: "{colors.solid-blue}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 14px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
  day-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "6px"
  day-cell-today:
    backgroundColor: "{colors.solid-today}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
  day-cell-range:
    backgroundColor: "{colors.blue-wash}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 9px"
  toast:
    backgroundColor: "{colors.inv-bg}"
    textColor: "{colors.inv-fg}"
    rounded: "{rounded.md}"
    padding: "5px 5px 5px 14px"
  bottom-dock:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    padding: "6px 8px"
---

# Design System: Lịch Deadline

## Overview

**Creative North Star: "Điều Phối · Calm Workspace"**

Không gian điều phối deadline tĩnh tại trên nền giấy ấm `#F7F7F5`, thẻ trắng `#FFFFFF`, viền hairline `rgba(55, 53, 47, 0.09)` và bo góc theo thang (`12px` / `8px` / `6px`). Hệ thống tổ chức theo Bento 3 cột từ `1600px` (Quá hạn & Danh sách việc | Lịch tháng | Chi tiết ngày & Đếm khoảng/Chia sẻ) kết hợp dải mật độ 12 tháng (`T1`–`T12`) bên dưới, giúp chủ lịch nhìn ra ngày hôm nay, việc quá hạn và nhịp tải cả năm trong một khung nhìn.

**Key Characteristics:**
- Nền ấm dịu `#F7F7F5`, thẻ trắng `#FFFFFF`, đường viền mảnh `rgba(55, 53, 47, 0.09)`, hạn chế đổ bóng (chỉ dùng bóng nhẹ cho toast trạng thái và các popover/hộp thoại nổi: chọn tháng/năm, đồng hồ 24h, quản lý nhãn).
- Font sans hệ thống với `font-variant-numeric: tabular-nums` giúp cột giờ, số ngày và thống kê thẳng hàng.
- Màu trạng thái có ngữ nghĩa rõ ràng; thẻ loại theo nhãn (`#nhãn`) dùng bảng màu dịu gồm nền, chữ, viền và chấm tròn.
- Không nhấp nháy; tôn trọng `prefers-reduced-motion`.

## Colors

### Surface & Ink
- **Nền workspace** (`#F7F7F5`): nền trang chính và các ô rỗng nhẹ.
- **Thẻ / Bề mặt** (`#FFFFFF`): các module Bento, ô lịch tháng hiện tại, thanh dock mobile, dialog.
- **Mực chính** (`#37352F`): tiêu đề, nội dung việc, số ngày.
- **Chữ phụ** (`#6F6E69`, tối `#A19F98`), **chữ mờ đọc được / `--faint-text`** (`#74736E`, tối `#8E8C84`, ≥ 4.5:1 trên `--cell-other`): mô tả phụ, placeholder, ngày ngoài tháng; **chữ/nét mờ** (`--faint`: `#A4A39F`, tối `#7C7A73`): nét vẽ phụ (vạch đồng hồ).
- **Viền hairline** (`rgba(55, 53, 47, 0.09)`): khung thẻ, đường chia lưới và control.

### Semantic Status
- **Xanh điều phối** (`#1F6FC5`, nền `#EEF6FF`, viền `#CFE4FA`, nền đặc `--solid-blue`: `#1F6FC5` / hover `#1A5FAA`): ngày đang chọn, khoảng ngày, focus ring, nút CTA chính (`+ Deadline`, `Mới`, `Lưu`, `Gộp`).
- **Đỏ hôm nay** (`#C7433D`, nền đặc `--solid-today`: `#C7433D`): viên tròn số ngày hôm nay trên lưới và chấm chỉ báo tháng hiện tại trên dải 12 tháng.
- **Đỏ quá hạn** (`#B83A35`, nền `#FDF2F2`, viền `#F2B8B5`, nền đặc `--solid-ov`: `#B83A35` / hover `#9E2F2A`): thẻ cảnh báo quá hạn, viền nút `Lên lại kế hoạch` (nút nền trắng, chữ thường, không báo động), badge `!N`, dòng quá hạn, banner lỗi. Quá hạn giữ độ nổi bật rõ ràng ("ồn ào") để không bị bỏ sót.
- **Hổ phách Gấp** (`#A65A0B`, nền `#FDF6EC`, viền `#F1DDBF`): nhãn `Gấp` cho deadline ưu tiên cao chưa hoàn thành, cảnh báo sao lưu quá hạn (`.stale`), và cảnh báo link chia sẻ.
- **Xanh ngọc Hoàn thành** (`#0D6E60`, nền `#ECF7F3`): chỉ số `Đã xong` và dấu tích hoàn thành.
- **Nền đảo** (`--inv-bg` / `--inv-fg`: `#37352F` / `#FFFFFF`; tối `#E6E4DF` / `#191918`): dùng cho banner chỉ-xem (`#banner`) và toast trạng thái (`.statusbar.has-msg`).

### Dark Mode ("giấy đêm")
Kích hoạt theo `prefers-color-scheme: dark` (trừ khi chọn Sáng) hoặc `data-theme="dark"` trên `<html>` (nút Giao diện: Tự động / Sáng / Tối, lưu ở `calendar.theme`). Token tối: nền `#191918`, bề mặt `#21211F`, chữ `#E6E4DF`, phụ `#A19F98`, `--faint-text` `#8E8C84`, `--faint` `#7C7A73`, viền `rgba(255,255,255,0.08)`; màu chữ trạng thái sáng hơn để đạt AA trên nền tối (xanh `#6AA8EC`, quá hạn `#EF7B74`, gấp `#E3A35A`, xong `#4CC3AE`). Nền đặc mang chữ trắng dùng token riêng `--solid-blue` (`#2A6FBD`, hover `#2363A9`), `--solid-ov` (`#B83A35`, hover `#C9463F`), `--solid-today` (`#C7433D`); banner & toast dùng `--inv-bg` / `--inv-fg`. Màu nhãn tối: nền pha 16% màu gốc vào bề mặt, chữ/chấm được làm sáng tới khi đạt 4.5:1 / 3:1.

### Tag Palette & Named Rules
- **Bảng màu nhãn** (9 màu Calm: `cobalt`, `plum`, `amber`, `emerald`, `rose`, `indigo`, `teal`, `coral`, `stone`, kèm chọn màu tự do qua color picker/mã hex): ánh xạ tự động từ tên nhãn (`công-việc`, `họp`, `tài-chính`, `báo-cáo`, `cá-nhân`, `học-tập`, hoặc băm ổn định cho nhãn tùy chọn) và tự tính nền nhạt/viền/chữ đạt WCAG AA `>= 4.5:1`.
- **The Not-Color-Alone Rule:** Mọi trạng thái đều có dấu hiệu phụ ngoài màu: icon tam giác cảnh báo cho quá hạn, badge `!N`, chữ `Gấp`, gạch ngang + giảm độ mờ khi xong, badge `Quá N ngày` / `Quá giờ` / `Hôm nay` / `Còn N ngày`, chấm tròn + ký tự `#` cho nhãn.

## Typography

**Font:** `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` với `font-variant-numeric: tabular-nums`.

### Hierarchy & Scale
Thang cỡ chữ trong `:root`: `--fs-xs` (`12px`), `--fs-sm` (`13px`), `--fs-base` (`14px`), `--fs-md` (`16px`), `--fs-lg` (`18px`), `--fs-xl` (`22px`).
- **Display** (`--fs-xl` `22px`, `700`, `1.15`, `-0.015em` trên cả desktop và mobile): tiêu đề ứng dụng `Lịch Deadline` trên command bar.
- **Figure** (`--fs-xl` `22px`, `700`, `-0.015em`): số ngày tương đối ở Inspector (`Hôm nay`, `Còn N ngày`, `Qua N ngày`); kết quả đếm khoảng và đồng hồ chọn giờ `--fs-lg` (`18px`).
- **Dialog / Section Heading** (`--fs-md` `16px`, `650`): tiêu đề hộp thoại; các input/select trên mobile `< 960px` giữ `16px` (`--fs-md`) chống zoom iOS.
- **Module Title** (`--fs-base` `14px`, `650`): tiêu đề các thẻ Bento, dải 12 tháng, ngày đang chọn ở Inspector.
- **Body** (`--fs-base` `14px`, `400`, `1.45`): tên việc, đoạn văn bản, mục cài đặt.
- **Control / Input** (`--fs-sm` `13px`): nút `.cbtn`, ô nhập desktop, nút chuyển tháng, số ngày trên lưới.
- **Label / Meta** (`--fs-xs` `12px`): nhãn form, ngày thứ, pill, tag, chú thích, nút thao tác dòng. Ngoại lệ vi mô: `.c-ov` / `.cd-more` trên mobile (`9.5px` vì ô lịch hẹp ~42–50px) và `.dock-badge` (`10px` trong pill `17×17px`).

## Layout

- **Command bar trên cùng:** tiêu đề `Lịch Deadline` (trên mobile kèm nút `Hôm nay` và tìm kiếm), ô tìm kiếm toàn cục (`/`), popover `Công cụ` (`Đi tới ngày`, `Cài thành ứng dụng`, `Quản lý nhãn`, `Chia sẻ link chỉ xem`, `Sao lưu (xuất JSON)`, `Xuất ra app Lịch (.ics)`, `Nhập JSON`, `Chỉ xem`, chọn `Giao diện` Tự động/Sáng/Tối, thông tin sao lưu gần nhất), nút `+ Deadline`, và hàng telemetry pills (`Quá hạn N`, `7 ngày tới N`, `Đã xong N`).
- **Màn hình rất rộng (`>= 1600px`, trang tối đa `1680px`):** Bento 3 cột `296px minmax(0, 1fr) 320px`:
  - Trái: Thẻ `Quá hạn` (ẩn khi không có) + `Danh sách việc` (`#agendaModule`, 3 bộ lọc `7 ngày tới`, `Chưa xong`, `Đã xong` + lọc nhãn + `Dọn đã xong`). Việc quá hạn chỉ nằm trong thẻ `Quá hạn`, không lặp lại trong `Danh sách việc`; pill `Quá hạn` trên command bar cuộn tới thẻ đó.
  - Giữa: Lịch tháng 7 cột (bắt đầu Chủ nhật); đầu thẻ có cụm điều hướng tháng thống nhất (`‹ T{prev}`, nút `Tháng X, YYYY ▾` mở popover chọn tháng/năm, `T{next} ›`), số lượng việc trong tháng và nút `Hôm nay` (desktop); chân lưới có chú giải nhãn bấm lọc nhanh và nút `Đếm khoảng`.
  - Phải: `Chi tiết ngày` (form thêm nhanh + danh sách việc trong ngày) + `Đếm khoảng & chia sẻ`.
  - Dưới cùng: dải mật độ 12 tháng (`T1`–`T12`) dạng lưới 12 cột + dòng gợi ý phím tắt (`#kbdHint`). Thông báo và nút `Hoàn tác` (kèm `Ctrl/⌘ Z`, hỗ trợ hoàn tác thao tác đơn và hoàn tác cả phiên `Lên lại kế hoạch`) hiện thành toast nổi giữa đáy màn hình ở mọi kích thước, có nút `×` để đóng; toast có Hoàn tác giữ tới thao tác kế tiếp (hoặc khi hoàn tác/đóng), toast thường tự ẩn sau 4 giây.
- **Laptop & tablet ngang (`960px – 1599px`, trang tối đa `1380px`):** lưới 2 cột `minmax(0, 1fr) 320px` với `grid-template-areas: "cal ov" "cal insp" "cal rng" "ag ag"` (`auto auto 1fr auto`). Hai rail dùng `display: contents` để cột phải xếp `Quá hạn` → `Chi tiết ngày` → `Đếm khoảng & chia sẻ` cạnh lịch, còn `Danh sách việc` (`#agendaModule`) trải ngang bên dưới với `ul.dlist` 2 cột (kéo `Mật độ năm` lên cao và cân hai cột). Ở `960–1599px`, thứ tự Tab theo mã nguồn (Quá hạn → Danh sách việc → Lịch → Chi tiết ngày → Đếm khoảng) khác thứ tự nhìn; đã chấp nhận có chủ ý (Q3).
- **Ô lịch hẹp (container query `cell`, `< 150px`):** chỉ giữ tên việc; giờ và chữ `Gấp` ẩn (Gấp vẫn thấy qua viền trái hổ phách, giờ ở Chi tiết ngày).
- **Thao tác trên dòng việc (desktop):** `Mai` / `+1 tuần` / `Sửa` luôn hiện dạng chữ nhạt không viền, viền + nền chỉ hiện khi rê chuột/focus; `Xóa` đẩy sang mép phải.
- **Mobile (`< 960px`):**
  - Ẩn form thêm trực tiếp ở Inspector, hiện nút `+ Thêm vào DD/MM` mở **Quick-Add bottom sheet** (`dialog.qa-sheet`, hàng nút `.qa-actions` dính đáy với `--kb-inset` theo `visualViewport`).
  - **Bottom dock 4 nút** cố định đáy màn hình: `Lịch` | `Việc` (kèm badge số việc cần làm, đỏ khi có quá hạn) | `+ Mới` | `Công cụ` (chỉ còn 3 nút khi ở chế độ chỉ xem). Tab mobile luôn mở ở `Lịch` khi tải trang (không lưu trạng thái tab).
  - Toast trạng thái nằm phía trên dock; ẩn gợi ý phím tắt.
  - Mọi nút/ô nhập `>= 44px` (gồm cả `li.ditem .micro` `min-height: 44px` và `.djump::after` mở rộng vùng chạm `44px` trên tab `Việc`), input/select `16px` để iOS không tự zoom, tôn trọng `env(safe-area-inset-*)`.
  - **Dưới `600px`:** ô lịch cao tối thiểu `52px` (`padding: 4px`), ẩn dòng trích, giữ `.c-ov` (`!N`) trong `.c-head` tách hàng với dải chấm `.c-dots` (`overflow: hidden`) nên `+N` không đè `!N`; dưới `360px` thu gọn thêm padding ô, `.c-num`, `.c-ov` và `.cd` (`4.5px`) để vừa `320px`. **Từ `600px–959px`:** ô lịch cao tối thiểu `72px`, hiện 1 dòng tóm tắt đầu tiên. **Dưới `480px`:** dải 12 tháng chia 3 cột.

## Elevation & Depth

Chủ yếu phẳng với nền ấm `#F7F7F5` tạo phân lớp tự nhiên với thẻ trắng `#FFFFFF` và viền hairline `rgba(55, 53, 47, 0.09)`. Đổ bóng chỉ xuất hiện ở popover chọn tháng/năm (`.mp-pop`), hộp thoại đồng hồ 24h (`dialog.clock-dlg`), hộp thoại quản lý nhãn (`dialog.tag-dlg`) qua `--shadow-pop` (`0 12px 32px rgba(55, 53, 47, 0.14), 0 2px 8px rgba(55, 53, 47, 0.08)`; tối `rgba(0, 0, 0, 0.5)` / `0.35`), và toast trạng thái (`.statusbar.has-msg`) qua `--shadow-toast` (`0 8px 24px rgba(15, 15, 15, 0.18), 0 2px 6px rgba(15, 15, 15, 0.12)`).
## Shapes

- Thẻ module, dialog, toast, nút `+ Mới` trên dock: bo `12px` (`--r`).
- Nút chính, ô nhập, thẻ việc lồng trong module, khối tháng trên dải năm, nút tab dock: bo `8px` (`--r-sm`).
- Nút thao tác dòng (`.micro`), chip ngày/giờ nhỏ (`.dtm`, `.djump`), mục menu, ô lịch con (`.c-row`), checkbox, nút đóng nhỏ: bo `6px` (`--r-xs`).
- Quick-Add bottom sheet: bo `16px 16px 0 0`.
- Pill, badge, thanh tỉ trọng, chấm: bo `999px` hoặc `50%`.

## Components

### Buttons & Controls
- `.cbtn`: cao `34px` (`>= 44px` trên `<960px`), bo `8px`, viền hairline. Biến thể `.cbtn-pri` (xanh `#1F6FC5`), `.cbtn-red` (đỏ `#B83A35`), `.cbtn.sm` (cao `28px`).
- `.micro`: nút thao tác nhanh trên từng dòng (`Mai`, `+1 tuần`, `Sửa`, `Xóa`).

### Checkbox hoàn thành
- `input[type="checkbox"].chk` (18×18px, vùng chạm `32×32px` trên desktop và `44×44px` trên mobile). Chế độ chỉ xem dùng icon check tĩnh.

### Day Cell
- Ô lịch dạng button có roving `tabindex`, hỗ trợ điều hướng mũi tên `←→↑↓` và `Shift + Arrow` hoặc kéo chuột để đếm khoảng.
- Trên desktop hiện tối đa 3 dòng `.c-row` kèm `+N mục khác`, huy hiệu `!N` khi có việc quá hạn, nút `+` thêm nhanh khi hover/focus. Ô lịch cao tối thiểu `112px` (`padding: 6px`), thu gọn còn `72px` ở `600–959px` và `52px` dưới `600px`.

### 12-Month Density Strip
- 12 khối `T1`–`T12` hiển thị thanh tỉ trọng tổng số việc so với tháng cao nhất trong năm đang xem, chấm đỏ tháng hiện tại và badge `!N` quá hạn. Bấm để nhảy tới tháng đó.

### Dialogs
- `quickAddDialog` (`.qa-sheet`): bottom sheet thêm deadline trên `<960px` (bo góc trên `16px`, nút hành động sticky trên bàn phím ảo).
- `replanDialog` (`.replan-dlg`): hộp thoại `Lên lại kế hoạch` đi qua từng việc quá hạn với gợi ý ngày (`1`–`4`), hiển thị tải ngày và nút hoàn tác cả phiên.
- `clockDialog` (`.clock-dlg`): bộ chọn giờ đồng hồ 2 vòng 24h + chip mốc giờ nhanh.
- `tagManagerDialog` (`.tag-dlg`): quản lý nhãn (tối đa 60 nhãn) với 9 màu Calm, color picker/hex tự do và xem trước đạt WCAG AA.
- `importDialog`: hiển thị thống kê Gộp/Thay thế, ghi chú `.dlg-note` và cảnh báo `#importSkip.warn`.
- `confirmDialog`: xác nhận `Dọn đã xong` (có thể hoàn tác).
## Do's and Don'ts

### Do:
- **Do** giữ font sans hệ thống với `tabular-nums` và bảng màu Calm Workspace.
- **Do** đảm bảo mọi trạng thái có dấu hiệu phụ ngoài màu sắc.
- **Do** giữ banner chỉ-xem (`#banner`) rõ ràng ở đầu trang khi mở link `#plan=`.

### Don't:
- **Don't** thêm thư viện ngoài hoặc bước build.
- **Don't** lưu trạng thái tab mobile giữa các lần tải trang (luôn mở ở `Lịch`).
- **Don't** tự động lưu bản sao lịch người khác vào `localStorage` khi đang ở chế độ chỉ xem.
