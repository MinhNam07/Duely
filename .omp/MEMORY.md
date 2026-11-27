# Project memory
Cập nhật lần cuối: 2026-11-27

## Mục tiêu & người dùng
- Lịch Deadline cá nhân (Static Web + PWA, offline, cài được) trên máy tính và điện thoại: theo dõi deadline (xong/chưa, giờ, gấp, nhãn, đếm ngược, quá hạn), xem tháng, đếm khoảng ngày, chia sẻ chỉ xem. (trước: lịch ghi chú 1 file calendar.html, đổi 2026-11-26)
- Người dùng chính là chủ lịch; người nhận link chỉ xem.

## Phạm vi
- Bắt buộc: lưới tháng + chế độ Xem Năm (`Tháng | Năm` trong `.cal-center`, lưới 12 tháng đầy đủ các ngày, kéo/Shift+bấm chọn khoảng xuyên tháng), đặt deadline theo khoảng ngày (`startDate` tùy chọn, tạo từ Đếm khoảng dạng 1 việc kéo dài `startDate → date` hoặc mỗi ngày 1 việc `<= 60` ngày, hiển thị `Bắt đầu` / `Đang diễn ra · Ngày X/Y` / `Hạn chót`, tổng số/quá hạn đếm 1 lần theo `date`), trước/sau/hôm nay (header thống nhất trong `.cal-center`), đi tới ngày, đếm khoảng, dải mật độ 12 tháng (ẩn khi ở Xem Năm), tìm kiếm nhanh (`/`), deadline v2 (thêm/sửa/dời/xong/xóa, giờ 24h, Gấp, nhãn + quick chips, `Lên lại kế hoạch` từng việc & dời hàng loạt), `Danh sách việc` (`7 ngày tới` / `Chưa xong` / `Đã xong` + lọc nhãn; việc quá hạn chỉ ở `Quá hạn`), `<960px` bottom dock (`Lịch` / `Việc` / `Mới` / `Công cụ`) + Quick-Add bottom sheet, link `#plan=` chỉ xem, Xuất/Nhập JSON (v1+v2, Gộp/Thay thế, tombstone), xuất `.ics`, Sáng/Tối/Tự động, PWA offline, và kiến trúc mới Vite + Vanilla TypeScript + IndexedDB (migrate từ `localStorage`) + đồng bộ đa thiết bị qua Vercel Serverless (`api/`) + Turso (SQLite/libSQL), 1 người dùng không mật khẩu.
- Không làm: view tuần, âm lịch, ngày lễ, màn hình đăng nhập/mật khẩu, nút "Lưu vào lịch của tôi" ở chế độ chỉ xem, giữ thư mục `preview/`. (trước: không làm backend/đồng bộ tự động, đổi 2026-11-27)
- Để sau: kiểm tra trên điện thoại thật sau khi deploy HTTPS.

## Thiết kế (theme, màu, font, bố cục)
- Hướng "Điều Phối · Calm Workspace" (2026-11-27): font sans hệ thống `tabular-nums` (`--fs-xs` `12px` .. `--fs-xl` `22px`), nền `#F7F7F5`, thẻ `#FFFFFF`, chữ `#37352F`, viền hairline `rgba(55,53,47,0.09)`, bo góc `--r: 12px` / `--r-sm: 8px` / `--r-xs: 6px`; hỗ trợ Dark Mode ("giấy đêm": `#191918`, `#21211F`, `#E6E4DF`) với token `--solid-*` và `--inv-*` riêng.
- Màu trạng thái: xanh `#1F6FC5` (chọn/khoảng/focus/CTA chính), hôm nay `#C7433D`, quá hạn `#B83A35` (nền `#FDF2F2`, viền `#F2B8B5`), gấp `#A65A0B` (nền `#FDF6EC`), xong `#0D6E60`; 9 màu nhãn Calm + picker tự do WCAG AA (`>= 4.5:1`).
- Bố cục: `>=1600px` (trang tối đa `1680px`) Bento 3 cột (trái Quá hạn & Danh sách việc, giữa Lịch tháng, phải Chi tiết ngày & Đếm khoảng/Chia sẻ) + dải 12 tháng. `960px–1599px` (tối đa `1380px`) lịch + cột phải `320px` (Quá hạn → Chi tiết ngày → Đếm khoảng) và `Danh sách việc` 2 cột trải ngang bên dưới (thứ tự Tab theo mã nguồn chấp nhận theo Q3). `<960px` bottom dock 4 nút (`Lịch` / `Việc` / `Mới` / `Công cụ`; 3 nút khi chỉ xem) + Quick-Add bottom sheet (`>=44px` touch target gồm `.micro`/`.djump`, input `16px`).
- Tiếng Việt, tuần bắt đầu Chủ nhật.

## Stack & dữ liệu
- Stack hiện tại (đã chuyển đổi 2026-11-27): `Vite 6` + Vanilla `TypeScript 5.8` + `vite-plugin-pwa` (Workbox tự sinh `sw.js` & `manifest.webmanifest`, icon trong `public/`), chia module `shared/` (`logic.ts`, `sync-merge.ts`, `types.ts`), `src/` (`core/`, `storage/`, `sync/`, `ui/`), `api/` (`_db.ts`, `health.ts`, `sync.ts`), giữ nguyên `styles.css` (Calm Workspace). (trước: HTML/CSS/JS thuần, không thư viện, không build, đổi 2026-11-27)
- Lưu trữ cục bộ (offline-first): `IndexedDB` (`lich-deadline` v2: `items`, `tags`, `tombs`, `meta`; giữ `"kv"` khi upgrade để migrate) + migrate 1 lần idempotent từ `localStorage` (`calendar.deadlines.v2`, `calendar.notes.v1`, `calendar.tags.v1`, `calendar.meta.v1`) và IDB v1 (`kv`: `deadlines`, `tags`, `meta`), giữ `calendar.theme` ở `localStorage` chống chớp màu; mobile luôn mở ở tab `Lịch`.
- Đồng bộ từ xa: Vercel Serverless (`api/*.ts`) + Turso (`@libsql/client`, SQLite/libSQL), full-state LWW trong `db.transaction("write")` (`items`, `item_tombs`, `tags` có `updated_at`/`deleted_at`), `clockOffset` + `in-flight revision`; `/api/sync` mở không mật khẩu/đăng nhập (giới hạn body `<= 512 KB`, sanitize schema, `503 not_configured` nếu thiếu env Turso, `Cache-Control: no-store`); tắt sync ở `#plan=`.
- JSON xuất: `{version:2, exportedAt, items, tags?, tombs?}` (ẩn tags ở chỉ xem), tên `deadline-YYYY-MM-DD.json`. Nhập nhận v1/v2. Link chia sẻ `#plan=z/r...` chỉ xem. Xuất `.ics` (Asia/Ho_Chi_Minh).
- SW chỉ đăng ký trên `https`/`localhost`/`127.0.0.1`.

## Quy ước
- Trả lời tiếng Việt. Dev/preview cục bộ: `npm run dev` (`vite`) hoặc `npm run build && npx vite preview --host 127.0.0.1 --port 4173` (cần `vercel dev` + env Turso để chạy `/api/*`).
- Kiểm tra: `npm run typecheck` (`tsconfig.app.json` + `tsconfig.api.json`), `npm test` (`vitest run`: `logic.test.ts`, `migrate.test.ts`, `sync.test.ts`), `npm run build`, `impeccable detect --json`, headless browser (`1440×900`, `1280×800`, `768×900`, `375×812`, `320×660`; dọn `localStorage`/`indexedDB` trước/sau đo).
- Git: `.gitignore` bỏ qua `.DS_Store`, `.vercel`, `.claude/`, `.env*`, `node_modules`, `dist`; nhánh chính `main`, repo GitHub `MinhNam07/Duely`.
- Deploy: Vercel project `duely` (team `nam-duong-tea`), Production URL `https://duely-two.vercel.app`, build `npm run build` → `dist/`, cần env `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN`.

## Tiêu chí "xong"
- Mở `index.html` thấy Calm Workspace tháng hiện tại với dữ liệu thật (`calendar.deadlines.v2` / migrate `v1`); thêm/sửa/xong/xóa/dời deadline; `Lên lại kế hoạch` quá hạn; `Danh sách việc` & tìm kiếm đúng; `<960px` bottom dock + Quick-Add mượt không tràn ngang ở 375px/320px; `#plan=` chỉ xem; xuất/nhập JSON & `.ics`; Sáng/Tối; offline trên localhost/https; `node --test` và `impeccable detect` đạt.

## Quyết định đã chốt
- 2026-11-26 – chỉ xem tháng, nút điều hướng, Chủ nhật đầu tuần.
- 2026-11-26 – thiết kế lại theo hướng mã vạch; thêm đếm ngày, tìm ngày, ghi chú, chia sẻ.
- 2026-11-26 – link chia sẻ chỉ xem (không chép về lịch người nhận), kèm xuất JSON.
- 2026-11-26 – hoàn thành thiết kế lại giao diện điện thoại `<960px` cho `preview/option-2b.html` qua `opus-builder` (giữ đồng bộ Calm Workspace; desktop `>=960px` giữ nguyên; backup gốc tại `/tmp/option-2b.html.bak`, chưa commit git).
- 2026-11-26 – duyệt kế hoạch Lịch Deadline PWA (local://deadline-tracker-plan.md): tách đa file, model v2, Agenda, tab mobile, Gộp/Thay thế khi nhập, xóa calendar.html. Builder: opus-builder.
- 2026-11-26 – builder tự chọn: "7 ngày tới" tính cả hôm nay tới hết ngày thứ 7; mục đã xong không có badge; chế độ chỉ xem mở ở deadline chưa xong gần nhất; không có icon maskable.
- 2026-11-27 – UX bộ chọn giờ đồng hồ: đồng hồ 2 vòng 24h (vòng ngoài 01–12, vòng trong 13–23 & 00), chọn Giờ tự chuyển Phút (chia vạch 5 phút + kéo/chạm từng phút lẻ) kèm chip gợi ý nhanh (09:00, 12:00, 17:00, 21:00, 23:59), ô nhập text `HH:MM` + 1 nút icon đồng hồ bên phải trong cùng box, áp dụng cả 3 chỗ (Chi tiết ngày, Sửa inline, Quick-Add mobile).
- 2026-11-27 – UX làm nổi bật Agenda & nội dung deadline: áp dụng cả danh sách việc (Agenda, Quá hạn, Chi tiết ngày, Khoảng) lẫn dòng việc trên ô Lịch tháng (`all_surfaces`); thẻ việc `li.ditem` nền nhẹ + vạch trái `3.5px` theo trạng thái/tag (`calm_cards`), `.dttl` 14.5px desktop / 15px mobile, `.dtm` & `.djump` dạng pill, `.ditem-edit` 1 cột; bộ lọc `.ag-tab` có pill đếm `.ag-cnt` / `.ov-has`, desktop nới `#agendaModule ul.dlist` tới `min(56vh, 520px)` và mobile giữ `max-height: none` (`scannable_expanded`); `sw.js` `CACHE = "deadline-v4"`.
- 2026-11-27 – Đổi cách chuyển tháng: PA1 (đưa cụm chuyển tháng `‹ T{prev}` · `Tháng X, YYYY ▾` · `T{next} ›` + popover chọn Tháng/Năm `#monthPicker` + nút `Hôm nay` vào đầu thẻ Lịch `.cal-center` cho cả desktop & mobile; góc trên trái giữ `Lịch Deadline`), thêm phím tắt `[` / `]` và `PageUp` / `PageDown`, bump cache SW. Builder: `sonnet-builder`.
- 2026-11-27 – Hoàn thành Quản lý nhãn & màu tùy chỉnh (`opus-builder` + sửa layout mobile 320px qua `sonnet-builder`): hộp thoại "Quản lý nhãn" (`modal`) mở từ footer lịch, chip `+ Quản lý` (tạm đóng Quick-Add trên mobile để tránh stacked modal iOS), & mục Công cụ mobile; 9 màu Calm + color picker/hex tự do (`palette_plus_picker`) tự tính nền nhạt/viền/chữ WCAG AA (`>= 4.5:1`); `calendar.tags.v1` tách khỏi `STORE_V2` (`logic.js`: `STORE_TAGS`, `MAX_TAGS=60`, `normalizeTagName`, `tagKey` fallback `"raw:"`, `validHex`, `cleanTags`, `parseImport`); sửa/xóa nhãn đồng bộ lên `items`/`agendaTag`/drafts kèm xác nhận inline & `lastUndo`; Xuất/Nhập JSON tương thích ngược; bump cache SW (hiện tại là `deadline-v20`).
- 2026-11-27 – Q1–Q4 trong `tasks/VIEC-CON-LAI.md` và T1–T8 trên nhánh `ux/remaining`: giữ nguyên "quá hạn giữ ồn ào" (không hạ nổi bật thẻ/badge quá hạn); tách `Danh sách việc` (`#agendaModule`) 3 tab (`7 ngày tới`, `Chưa xong`, `Đã xong`); thêm `Lên lại kế hoạch`, `.ics`, IndexedDB fallback; chuẩn hóa token `--solid-*`, `--inv-*`, `--faint-text`, `--fs-*`, `--r-*`; chấp nhận ngoại lệ `9.5px` cho `.c-ov`/`.cd-more` trên `<960px` và thứ tự Tab `960–1599px` (Q3).
- 2026-11-28 – Duyệt kế hoạch Chế độ Xem Năm (Year View) & Đặt deadline theo khoảng ngày (`local://year-view-range-deadline-plan.md`): `range_mode = "both"` (mặc định 1 việc kéo dài `startDate → date`, tùy chọn mỗi ngày 1 việc `<= 60` ngày, 1 Undo), `span_display = "full_span"` (hiển thị Bắt đầu / Ngày X/Y / Hạn chót, đếm số/quá hạn 1 lần theo `date`), `year_layout = "center_replace_mstrip"` (`Tháng | Năm` ở đầu `.cal-center`, ẩn `.mstrip` khi ở Năm), `year_interaction = "drag_dots"` (ô ngày có số + chấm/viền + nền dải, kéo/Shift+bấm xuyên 12 tháng), `CACHE = "deadline-v30"`.

## Giả định chưa xác nhận
- Tab mặc định dưới 960px luôn là `"cal"`; giữ `Chỉ xem` trong Công cụ và bộ icon PWA hiện tại; `barSpec` nằm trong `shared/logic.ts`.
- [giả định] `SOON_DAYS = 7` dùng chung cho tóm tắt header, bộ lọc `7 ngày tới`, số trên tab `Việc`.
- Đồng bộ đa thiết bị qua `/api/sync` (Turso) khi có cấu hình env; luôn giữ Xuất/Nhập JSON & `.ics` dự phòng.

- 2026-11-28 – Đã hoàn thành Chế độ Xem Năm (Year View) & Đặt deadline theo khoảng ngày (`sw.js` `CACHE = "deadline-v30"`, 18/18 unit test, `impeccable detect --json` `[]`, headless Chromium kiểm tra `1440×900`, `1280×800`, `768×900`, `375×812`, `320×660` đều 0 lỗi và `overflowX: 0`).
- 2026-11-27 – Chuẩn bị repo, commit tài liệu đánh giá/nghiên cứu (`34e1f2d`), push `origin/main` và deploy production lên Vercel (`https://duely-two.vercel.app`).
- 2026-11-27 – Chốt hướng chuyển đổi kiến trúc + đồng bộ: Vite + Vanilla TypeScript + `vite-plugin-pwa`, IndexedDB làm kho chính trên trình duyệt (tự migrate từ `localStorage`), đồng bộ qua Vercel Serverless (`api/`) + Turso SQLite (`@libsql/client`), giữ `/api/sync` mở không mật khẩu/xác thực (chấp nhận rủi ro URL công khai, giới hạn dung lượng & sanitize payload).
- 2026-11-27 – Hoàn thành chuyển đổi Vite + Vanilla TypeScript + `vite-plugin-pwa` + IndexedDB v2 + Vercel Serverless Turso qua `opus-builder` (`typecheck` 0 lỗi, `vitest` 28/28 pass, `vite build` tạo `dist/sw.js` 14 entries, headless WebKit 5 viewport & migrate IDB v1→v2 & `#plan=` đạt; còn cấu hình `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` trên Vercel để bật sync live).
