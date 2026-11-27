# Project memory
Cập nhật lần cuối: 2026-11-27

## Mục tiêu & người dùng
- Lịch Deadline cá nhân (Static Web + PWA, offline, cài được) trên máy tính và điện thoại: theo dõi deadline (xong/chưa, giờ, gấp, nhãn, đếm ngược, quá hạn), xem tháng, đếm khoảng ngày, chia sẻ chỉ xem. (trước: lịch ghi chú 1 file calendar.html, đổi 2026-11-26)
- Người dùng chính là chủ lịch; người nhận link chỉ xem.

## Phạm vi
- Bắt buộc: lưới tháng, trước/sau/hôm nay, đi tới ngày, đếm khoảng, dải mật độ 12 tháng, tìm kiếm nhanh (`/`), deadline v2 (thêm/sửa/dời/xong/xóa, giờ, Gấp, nhãn + quick chips, dời hàng loạt quá hạn về hôm nay), Agenda (Cần làm / Quá hạn / Mở / Đã xong + lọc nhãn), `<960px` bottom dock (`Lịch` / `Agenda` / `+ Mới` / `Công cụ`) + Quick-Add bottom sheet, link `#plan=` chỉ xem, Xuất/Nhập JSON (v1+v2, Gộp/Thay thế), PWA offline.
- Không làm: view tuần/năm dạng lưới, âm lịch, ngày lễ, backend/đồng bộ tự động, nút "Lưu vào lịch của tôi" ở chế độ chỉ xem, giữ thư mục `preview/`.
- Để sau: kiểm tra trên điện thoại thật sau khi deploy HTTPS.

## Thiết kế (theme, màu, font, bố cục)
- Hướng "Điều Phối · Calm Workspace" (promote từ Option 2B, thay thiết kế monospace/barcode ngày 2026-11-27): font sans hệ thống `tabular-nums`, nền `#F7F7F5`, card `#FFFFFF`, chữ `#37352F`, viền hairline `rgba(55,53,47,0.09)`, bo góc `12px`/`8px`.
- Màu trạng thái: xanh `#1F6FC5` (chọn/khoảng/focus/CTA chính), hôm nay `#C7433D`, quá hạn `#B83A35` (nền `#FDF2F2`, viền `#F2B8B5`), gấp `#A65A0B` (nền `#FDF6EC`), xong `#0D6E60`; chip loại theo tag có màu + chấm + chữ.
- Bố cục desktop (`>=1200px`): command bar trên cùng + Bento 3 cột (trái Quá hạn & Agenda, giữa Lịch tháng, phải Chi tiết ngày & Đếm khoảng/Chia sẻ) + dải mật độ 12 tháng bên dưới + statusbar/hoàn tác. `960px–1199px`: 2 cột. `<960px`: bottom dock + tab Lịch/Agenda/Công cụ + Quick-Add bottom sheet (`>=44px` touch target, input `16px`).
- Tiếng Việt, tuần bắt đầu Chủ nhật.
## Stack & dữ liệu
- HTML/CSS/JS thuần, không thư viện, không build: index.html, styles.css, logic.js (hàm thuần, window.DL + module.exports), app.js (DOM/controller), manifest.webmanifest, sw.js (cache deadline-v6, network-first), icon.svg, icon-192/512.png, apple-touch-icon.png. Classic script defer (chạy được qua file://).
- localStorage: calendar.deadlines.v2 = {version:2, items} (tối đa 2000 mục) và calendar.tags.v1 = {version:1, seeded:true, tags} (tối đa 60 nhãn); tự migrate từ calendar.notes.v1 (giữ key cũ); mobile luôn mở ở tab Lịch (không lưu tab).
- JSON xuất: {version:2, exportedAt, items, tags?} (ẩn tags ở chế độ chỉ xem), tên deadline-YYYY-MM-DD.json. Nhập nhận v1 và v2 (có hoặc không có tags).
- Link chia sẻ: #plan=z/r + base64url của {v:2, d:[[date,title,time,urgent,tag,done]]}; vẫn đọc payload v1.
- SW chỉ đăng ký trên https/localhost/127.0.0.1.

## Quy ước
- Trả lời tiếng Việt. Chạy thử: `python3 -m http.server 8765` rồi mở localhost:8765 (hoặc mở index.html trực tiếp, không có SW).
- Kiểm tra logic & UI: máy không có Node/impeccable CLI → dùng Google Chrome headless (`--remote-debugging-pipe`) + Python để kiểm tra `DL.*`, responsive, persistence, migration v1→v2, JSON import/export, `#plan=`, và offline SW.
- Git: `.gitignore` bỏ qua `.DS_Store`; nhánh chính `main`.

## Tiêu chí "xong"
- Mở index.html thấy giao diện Calm Workspace tháng hiện tại với dữ liệu thật (`calendar.deadlines.v2` / migrate `v1`, không dữ liệu mẫu); thêm/sửa/xong/xóa/dời deadline; Agenda & tìm kiếm đúng; `<960px` bottom dock + Quick-Add chạy mượt không tràn ngang ở 390px/320px; `#plan=` chỉ xem; xuất/nhập JSON Gộp/Thay thế; offline sau lần mở đầu trên localhost/https; `preview/` đã xóa; commit sạch trên `main`.

## Quyết định đã chốt
- 2026-11-26 – chỉ xem tháng, nút điều hướng, Chủ nhật đầu tuần.
- 2026-11-26 – thiết kế lại theo hướng mã vạch; thêm đếm ngày, tìm ngày, ghi chú, chia sẻ.
- 2026-11-26 – link chia sẻ chỉ xem (không chép về lịch người nhận), kèm xuất JSON.
- 2026-11-26 – hoàn thành thiết kế lại giao diện điện thoại `<960px` cho `preview/option-2b.html` qua `opus-builder` (giữ đồng bộ Calm Workspace; desktop `>=960px` giữ nguyên; backup gốc tại `/tmp/option-2b.html.bak`, chưa commit git).
- 2026-11-26 – duyệt kế hoạch Lịch Deadline PWA (local://deadline-tracker-plan.md): tách đa file, model v2, Agenda, tab mobile, Gộp/Thay thế khi nhập, xóa calendar.html. Builder: opus-builder.
- 2026-11-26 – builder tự chọn: "7 ngày tới" tính cả hôm nay tới hết ngày thứ 7; mục đã xong không có badge; chế độ chỉ xem mở ở deadline chưa xong gần nhất; không có icon maskable.
- 2026-11-27 – UX bộ chọn giờ đồng hồ: đồng hồ 2 vòng 24h (vòng ngoài 01–12, vòng trong 13–23 & 00), chọn Giờ tự chuyển Phút (chia vạch 5 phút + kéo/chạm từng phút lẻ) kèm chip gợi ý nhanh (09:00, 12:00, 17:00, 21:00, 23:59), ô nhập text `HH:MM` + 1 nút icon đồng hồ bên phải trong cùng box, áp dụng cả 3 chỗ (Chi tiết ngày, Sửa inline, Quick-Add mobile).
- 2026-11-27 – UX làm nổi bật Agenda & nội dung deadline: áp dụng cả danh sách việc (Agenda, Quá hạn, Chi tiết ngày, Khoảng) lẫn dòng việc trên ô Lịch tháng (`all_surfaces`); thẻ việc `li.ditem` nền nhẹ + vạch trái `3.5px` theo trạng thái/tag (`calm_cards`), `.dttl` 14.5px desktop / 15px mobile, `.dtm` & `.djump` dạng pill, `.ditem-edit` 1 cột; bộ lọc `.ag-tab` có pill đếm `.ag-cnt` / `.ov-has`, desktop nới `#agendaModule ul.dlist` tới `min(56vh, 520px)` và mobile giữ `max-height: none` (`scannable_expanded`); `sw.js` `CACHE = "deadline-v4"`.
- 2026-11-27 – Đổi cách chuyển tháng: PA1 (đưa cụm chuyển tháng `‹ T{prev}` · `Tháng X, YYYY ▾` · `T{next} ›` + popover chọn Tháng/Năm `#monthPicker` + nút `Hôm nay` vào đầu thẻ Lịch `.cal-center` cho cả desktop & mobile; góc trên trái giữ `Lịch Deadline`), thêm phím tắt `[` / `]` và `PageUp` / `PageDown`, bump `sw.js` `CACHE = "deadline-v5"`. Builder: `sonnet-builder`.
- 2026-11-27 – Hoàn thành Quản lý nhãn & màu tùy chỉnh (`opus-builder` + sửa layout mobile 320px qua `sonnet-builder`): hộp thoại "Quản lý nhãn" (`modal`) mở từ footer lịch, chip `+ Quản lý` (tạm đóng Quick-Add trên mobile để tránh stacked modal iOS), & mục Công cụ mobile; 9 màu Calm + color picker/hex tự do (`palette_plus_picker`) tự tính nền nhạt/viền/chữ WCAG AA (`>= 4.5:1`); `calendar.tags.v1` tách khỏi `STORE_V2` (`logic.js`: `STORE_TAGS`, `MAX_TAGS=60`, `normalizeTagName`, `tagKey` fallback `"raw:"`, `validHex`, `cleanTags`, `parseImport`); sửa/xóa nhãn đồng bộ lên `items`/`agendaTag`/drafts kèm xác nhận inline & `lastUndo`; Xuất/Nhập JSON tương thích ngược; `sw.js` `CACHE = "deadline-v6"`.

## Giả định chưa xác nhận
- Tab mặc định dưới 960px luôn là "cal" (đã chốt 2026-11-27); giữ `Chỉ xem` trong Công cụ và giữ nguyên icon PWA hiện tại; `DL.barSpec` giữ nguyên trong `logic.js`.
- [giả định] SOON_DAYS = 7 dùng chung cho tóm tắt header, bộ lọc Cần làm, số trên tab Agenda.
- Đồng bộ PC ↔ điện thoại chỉ qua Xuất/Nhập JSON (localStorage tách theo origin; iOS tách Safari và PWA).

## Việc đang dở / bước tiếp theo
- 2026-11-27 – Đã kiểm tra xong E2E (desktop + mobile 390/320) cho Quản lý nhãn & tùy chỉnh màu; chờ người dùng xác nhận `git commit` lên `main`.
