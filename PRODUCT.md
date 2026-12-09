# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Duely is an installable Vite + TypeScript web app. UI code lives in `src/ui`, shared deadline and merge logic in `shared`. IndexedDB is the primary device store. A Vercel `/api/sync` endpoint can synchronize with Turso when configured; read-only shared plans do not sync. Export/import JSON is a manual backup or transfer, not the sync protocol. Theme preference stays in `localStorage`. Tests use Vitest.

## Users
Primary: the owner, planning dates for themselves. Secondary: people the owner shares a plan with, who only view it. Mở lịch để biết ngay hôm nay là ngày mấy, thứ mấy, rồi lên kế hoạch.

## Product Purpose
Personal deadline tracker on a calendar ("Điều Phối · Calm Workspace"): switch between Month and 12-month Year views (`Tháng | Năm`), count days between dates (including cross-month selection in Year view), create single-day or range deadlines (`startDate → date` as one spanning task or daily tasks up to 60 days), find a specific date, track deadlines per day (done/not done, optional due time, `Gấp` priority, tag with quick chips, edit/move/reschedule date), see upcoming and overdue deadlines at once in Danh sách việc, scan the 12-month density strip in Month view, search with `/`, and share the plan read-only with others.

## Capabilities and Constraints
- Confirmed: month and year views (`Tháng | Năm`), prev/next/today navigation, Vietnamese labels, week starts Monday (`T2…CN`).
- Requested (2026-11-26): day counting, date finding, per-day notes, sharing a plan with others.
- Deadline tracking (2026-11-26, updated 2026-11-28): data model v2 (title, optional startDate, due date, time, priority normal/urgent, tag, done/doneAt); range deadlines (`startDate → date`) appear across start, middle (`Ngày X/Y`), and due days while counts/overdue/stats count each item once by due `date`; overdue = not done and date before today, or today with a due time already passed; countdown badges `QUÁ N NGÀY` / `QUÁ GIỜ` / `HÔM NAY` / `CÒN N NGÀY`.
- Danh sách việc & Overdue rescue: overdue alert module with `Lên lại kế hoạch` (one-by-one replan dialog: Hôm nay / Ngày mai / Đầu tuần sau / +1 tuần / chọn ngày, each showing that day's open-item load and a soft "đã nhiều" warning at 5+; Đã xong rồi / Không làm nữa / Để sau; secondary "Dời cả N việc còn lại sang hôm nay"; neutral wording; one undo for the whole session); overdue items live only in the overdue module (never repeated in Danh sách việc; the `Quá hạn` header pill scrolls to it); Danh sách việc filters `7 ngày tới` (not-done, not overdue, within 7 days; same count as the header pill), `Chưa xong` (all not-done except overdue), `Đã xong`; optional tag filter (`Tất cả nhãn` + clickable legend); global search (`/`, diacritic-insensitive: "hop" matches "Họp"; `#` prefix searches tags only); clear completed (`Dọn đã xong`). Every data change is undoable one level (`Hoàn tác` / `Ctrl/⌘ Z`). Help: `Phím tắt & mẹo` dialog (`?`) explains shortcuts, range counting, replanning, sharing and multi-device sync.
- Responsive layout: from `960px`, two columns (`280px | minmax(0,1fr)`) hold the overdue/agenda rail and the calendar. At `≥1440px` the left rail can collapse (page cap 1680px). The range tray docks under the calendar only while choosing, previewing or displaying a range. Day Detail opens in a dialog. Lists sort by date, then `Gấp` first within a day, then time (untimed last). Day cells hide the `Gấp` label below 150px and the time below 128px. Below 960px, the bottom dock (`Lịch` / `Việc` / `+ Mới` / `Công cụ`) opens on `Lịch`; `+ Mới` opens the Quick-Add sheet.
- Sharing: read-only link `#plan=` (compressed in URL, includes done items), generated as a snapshot in the separate Tools share dialog (`#shareDialog`), with copy or native share (`Gửi qua app`); viewer sees deadlines without setup and cannot edit.
- Manual backup and transfer: Xuất/Nhập JSON (`deadline-YYYY-MM-DD.json`) with `Gộp` (last-write-wins by id/updatedAt, dedupe date+title+time) or `Thay thế toàn bộ`; imports both v2 and v1 files.
- Data safety (2026-11-27): deletions leave tombstones so a delete propagates through Xuất/Nhập and a deleted item is never resurrected by a merge; `Hoàn tác` beats its tombstone. Duely requests `storage.persist()`; shows `Sao lưu lần cuối` and reminds to back up after 14 days.
- Calendar export (2026-11-27): `.ics` (VEVENT + VALARM, time zone Asia/Ho_Chi_Minh) for the phone/desktop calendar app; on phones the file goes through the Web Share sheet.
- Theme (2026-11-27): `Sáng` / `Tối` / `Tự động` (follows the OS), no color flash on load.
- Install (2026-11-27): Add-to-Home-Screen guidance on iOS, native install prompt on Chromium; manifest shortcuts `?action=new` / `?action=today`; `share_target` on Android.
- Lịch âm & ngày lễ (2026-12-10): mọi ô lịch Tháng hiện ngày âm (tính trên máy theo giờ Việt Nam, offline); ngày nghỉ lễ tô nền san hô cả ô và ghi tên ở đáy ô, ngày kỷ niệm ghi chữ xám, ngày làm bù ghi `Làm bù`; lịch Năm tô ngày nghỉ; Chi tiết ngày có ngày âm đầy đủ (kèm năm can chi) và giới thiệu lễ. Ngày nghỉ theo bảng từng năm của khối công chức (Bộ Nội vụ) trong `shared/holidays-vn.ts`, ghi đè theo từng dịp; năm/dịp chưa có trong bảng chỉ tô ngày luật ấn định. **Mỗi năm cập nhật bảng sau khi Bộ Nội vụ công bố lịch nghỉ năm sau (thường tháng 9–10).** Ngày lễ không đi vào `.ics`, JSON, đồng bộ hay link chia sẻ.
- Still out of scope unless re-requested: week view; tự chỉnh ngày nghỉ trong app.

## Evidence on Hand
Implementation: `index.html`, `styles.css`, `src/main.ts`, `src/ui`, `src/sync`, `shared` and `api`. The command bar uses the Duely logo.

## Product Principles
- Today is answerable at a glance.
- A plan must survive being shared: the viewer sees notes without setup.
- Static, chạy offline, cài được: Vite-built frontend works offline via the service worker, installable as a PWA on desktop and phone.
- Overdue is never hidden: it is always visible in the header summary, the day cell and the `Quá hạn` / `Việc` view.
