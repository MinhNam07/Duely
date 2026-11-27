---
name: Lịch Deadline
description: Lịch theo dõi deadline cá nhân theo hướng Điều Phối · Calm Workspace, font sans hệ thống tabular-nums, Bento 3 cột, dải mật độ 12 tháng, chạy offline như PWA.
colors:
  bg: "#F7F7F5"
  surface: "#FFFFFF"
  ink: "#37352F"
  muted: "#6F6E69"
  faint: "#A4A39F"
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
typography:
  display:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  figure:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: "12px"
    fontWeight: 600
rounded:
  md: "12px"
  sm: "8px"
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
    padding: "0 12px"
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "#FFFFFF"
  card:
    backgroundColor: "{colors.surface}"
    border: "1px solid {colors.edge}"
    rounded: "{rounded.md}"
  day-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "6px 7px"
  day-cell-today:
    badgeBackgroundColor: "{colors.today}"
    textColor: "#FFFFFF"
  day-cell-range:
    backgroundColor: "{colors.blue-wash}"
    textColor: "{colors.ink}"
---

# Design System: Lịch Deadline

## Overview

**Creative North Star: "Điều Phối · Calm Workspace"**

Không gian điều phối deadline tĩnh tại trên nền giấy ấm `#F7F7F5`, thẻ trắng `#FFFFFF`, viền hairline `rgba(55, 53, 47, 0.09)` và bo góc `12px` / `8px`. Hệ thống tổ chức theo Bento 3 cột (Quá hạn & Agenda | Lịch tháng | Chi tiết ngày & Đếm khoảng/Chia sẻ) kết hợp dải mật độ 12 tháng (`T1`–`T12`) bên dưới, giúp chủ lịch nhìn ra ngày hôm nay, việc quá hạn và nhịp tải cả năm trong một khung nhìn.

**Key Characteristics:**
- Nền ấm dịu `#F7F7F5`, thẻ trắng `#FFFFFF`, đường viền mảnh `rgba(55, 53, 47, 0.09)`, hạn chế đổ bóng (chỉ dùng bóng nhẹ cho toast nổi trên mobile và popover Công cụ).
- Font sans hệ thống với `font-variant-numeric: tabular-nums` giúp cột giờ, số ngày và thống kê thẳng hàng.
- Màu trạng thái có ngữ nghĩa rõ ràng; thẻ loại theo nhãn (`#nhãn`) dùng bảng màu dịu gồm nền, chữ, viền và chấm tròn.
- Không nhấp nháy; tôn trọng `prefers-reduced-motion`.

## Colors

### Surface & Ink
- **Nền workspace** (`#F7F7F5`): nền trang chính và các ô rỗng nhẹ.
- **Thẻ / Bề mặt** (`#FFFFFF`): các module Bento, ô lịch tháng hiện tại, thanh dock mobile, dialog.
- **Mực chính** (`#37352F`): tiêu đề, nội dung việc, số ngày.
- **Chữ phụ** (`#6F6E69`) và **chữ mờ** (`#A4A39F`): mô tả phụ, ngày ngoài tháng.
- **Viền hairline** (`rgba(55, 53, 47, 0.09)`): khung thẻ, đường chia lưới và control.

### Semantic Status
- **Xanh điều phối** (`#1F6FC5`, nền `#EEF6FF`, viền `#CFE4FA`): ngày đang chọn, khoảng ngày, focus ring, nút CTA chính (`+ Deadline`, `Mới`, `Lưu`, `Gộp`).
- **Đỏ hôm nay** (`#C7433D`): viên tròn số ngày hôm nay trên lưới và chấm chỉ báo tháng hiện tại trên dải 12 tháng.
- **Đỏ quá hạn** (`#B83A35`, nền `#FDF2F2`, viền `#F2B8B5`): thẻ cảnh báo quá hạn, viền nút `Lên lại kế hoạch` (nút nền trắng, chữ thường, không báo động), badge `!N`, dòng quá hạn, banner lỗi.
- **Hổ phách Gấp** (`#A65A0B`, nền `#FDF6EC`, viền `#F1DDBF`): nhãn `Gấp` cho deadline ưu tiên cao chưa hoàn thành và cảnh báo link chia sẻ.
- **Xanh ngọc Hoàn thành** (`#0D6E60`, nền `#ECF7F3`): chỉ số `Đã xong` và dấu tích hoàn thành.

### Tag Palette & Named Rules
- **Bảng màu nhãn** (`cobalt`, `plum`, `amber`, `emerald`, `rose`, `indigo`, `stone`): ánh xạ tự động từ tên nhãn (`công-việc`, `họp`, `tài-chính`, `báo-cáo`, `cá-nhân`, `học-tập`, hoặc băm ổn định cho nhãn tùy chọn).
- **The Not-Color-Alone Rule:** Mọi trạng thái đều có dấu hiệu phụ ngoài màu: icon tam giác cảnh báo cho quá hạn, badge `!N`, chữ `Gấp`, gạch ngang + giảm độ mờ khi xong, badge `Quá N ngày` / `Quá giờ` / `Hôm nay` / `Còn N ngày`, chấm tròn + ký tự `#` cho nhãn.

## Typography

**Font:** `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` với `font-variant-numeric: tabular-nums`.

### Hierarchy
- **Display** (`20px`, `700`, `1.15`, `-0.015em`; mobile `18px`): tiêu đề ứng dụng `Lịch Deadline` trên command bar.
- **Figure** (`22px`, `700`, `-0.015em`): số ngày tương đối ở Inspector (`Hôm nay`, `Còn N ngày`, `Qua N ngày`); kết quả đếm khoảng `18px`.
- **Module Title** (`14px`, `650`): tiêu đề các thẻ Bento và dải 12 tháng.
- **Body** (`14px`, `400`, `1.45`; dòng danh sách `13.5px`): tên việc, nút, nội dung dialog.
- **Label / Meta** (`12px`–`12.5px`, `600`): nhãn form, ngày thứ, đếm số mục.

## Layout & Responsive

- **Command bar trên cùng:** tiêu đề `Lịch Deadline` (trên mobile kèm nút `Hôm nay` và tìm kiếm), ô tìm kiếm toàn cục (`/`), popover `Công cụ` (`Đi tới ngày`, `Chia sẻ`, `Xuất JSON`, `Nhập JSON`, `Chỉ xem`), nút `+ Deadline`, và hàng telemetry pills (`Quá hạn N`, `7 ngày tới N`, `Đã xong N`).
- **Desktop (`>= 1200px`):** Bento 3 cột `320px minmax(0, 1fr) 320px`:
  - Trái: Thẻ `Quá hạn` (ẩn khi không có) + `Agenda` (4 bộ lọc `Cần làm`, `Quá hạn`, `Mở`, `Xong` + lọc nhãn + `Dọn đã xong`).
  - Giữa: Lịch tháng 7 cột (bắt đầu Chủ nhật); đầu thẻ có cụm điều hướng tháng thống nhất (`‹ T{prev}`, nút `Tháng X, YYYY ▾` mở popover chọn tháng/năm, `T{next} ›`), số lượng deadline trong tháng và nút `Hôm nay` (desktop); chân lưới có chú giải nhãn bấm lọc nhanh và nút `Đếm khoảng`.
  - Phải: `Chi tiết ngày` (form thêm nhanh + danh sách việc trong ngày) + `Đếm khoảng & chia sẻ`.
  - Dưới cùng: dải mật độ 12 tháng (`T1`–`T12`) dạng lưới 12 cột + statusbar có nút `Hoàn tác`.
- **Tablet / Màn hình vừa (`960px – 1199px`):** Bento 2 cột (`280px minmax(0, 1fr)`), cột trái giữ Quá hạn & Agenda, hai thẻ cột phải xếp cạnh nhau bên dưới lịch.
- **Mobile (`< 960px`):**
  - Ẩn form thêm trực tiếp ở Inspector, hiện nút `+ Thêm vào DD/MM` mở **Quick-Add bottom sheet** (`dialog.qa-sheet`).
  - **Bottom dock 4 nút** cố định đáy màn hình: `Lịch` | `Agenda` (kèm badge số việc cần làm, đỏ khi có quá hạn) | `+ Mới` | `Công cụ` (chỉ còn 3 nút khi ở chế độ chỉ xem). Tab mobile luôn mở ở `Lịch` khi tải trang (không lưu trạng thái tab).
  - Statusbar chuyển thành toast nổi phía trên dock.
  - Mọi nút/ô nhập `>= 44px`, input/select `16px` để iOS không tự zoom, tôn trọng `env(safe-area-inset-*)`.
  - **Dưới `600px`:** ô lịch cao tối thiểu `52px`, ẩn dòng trích, hiện dải chấm `.c-dots` và badge `!N`. **Từ `600px–959px`:** ô lịch cao tối thiểu `72px`, hiện 1 dòng tóm tắt đầu tiên. **Dưới `480px`:** dải 12 tháng chia 3 cột.

## Dark Mode ("giấy đêm")
Kích hoạt theo `prefers-color-scheme: dark` (trừ khi chọn Sáng) hoặc `data-theme="dark"` trên `<html>` (nút Giao diện: Tự động / Sáng / Tối, lưu ở `calendar.theme`). Token tối: nền `#191918`, bề mặt `#21211F`, chữ `#E6E4DF`, phụ `#A19F98`, viền `rgba(255,255,255,0.08)`; màu chữ trạng thái sáng hơn để đạt AA trên nền tối (xanh `#6AA8EC`, quá hạn `#EF7B74`, gấp `#E3A35A`, xong `#4CC3AE`). Nền đặc mang chữ trắng dùng token riêng `--solid-blue` / `--solid-ov` / `--solid-today`; banner & toast dùng `--inv-bg` / `--inv-fg`. Màu nhãn tối: nền pha 16% màu gốc vào bề mặt, chữ/chấm được làm sáng tới khi đạt 4.5:1 / 3:1.

## Elevation & Depth

Chủ yếu phẳng với nền ấm `#F7F7F5` tạo phân lớp tự nhiên với thẻ trắng `#FFFFFF` và viền hairline `rgba(55, 53, 47, 0.09)`. Đổ bóng chỉ xuất hiện ở popover `Công cụ` và toast nổi trên mobile.

## Shapes

- Thẻ module, dialog, nút `+ Mới` trên dock: bo `12px`.
- Nút, ô nhập, ô chọn lọc, khối tháng trên dải năm: bo `8px`.
- Quick-Add bottom sheet: bo `16px 16px 0 0`.
- Pill, badge, chấm: bo `999px` hoặc `50%`.

## Components

### Buttons & Controls
- `.cbtn`: cao `34px` (`>= 44px` trên `<960px`), bo `8px`, viền hairline. Biến thể `.cbtn-pri` (xanh `#1F6FC5`), `.cbtn-red` (đỏ `#B83A35`), `.cbtn.sm` (cao `28px`).
- `.micro`: nút thao tác nhanh trên từng dòng (`Mai`, `+1 tuần`, `Sửa`, `Xóa`).

### Checkbox hoàn thành
- `input[type="checkbox"].chk` (18×18px, vùng chạm `32×32px` trên desktop và `44×44px` trên mobile). Chế độ chỉ xem dùng icon check tĩnh.

### Day Cell
- Ô lịch dạng button có roving `tabindex`, hỗ trợ điều hướng mũi tên `←→↑↓` và `Shift + Arrow` hoặc kéo chuột để đếm khoảng.
- Trên desktop hiện tối đa 3 dòng `.c-row` kèm `+N mục khác`, huy hiệu `!N` khi có việc quá hạn, nút `+` thêm nhanh khi hover/focus.

### 12-Month Density Strip
- 12 khối `T1`–`T12` hiển thị thanh tỉ trọng tổng số việc so với tháng cao nhất trong năm đang xem, chấm đỏ tháng hiện tại và badge `!N` quá hạn. Bấm để nhảy tới tháng đó.

### Dialogs
- `quickAddDialog` (`.qa-sheet`): bottom sheet thêm deadline trên `<960px`.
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
