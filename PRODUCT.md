# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Static Web + PWA, multi-file: `index.html`, `styles.css`, `logic.js` (pure functions, `window.DL` + `module.exports`), `app.js` (DOM/state), `manifest.webmanifest`, `sw.js` (cache `deadline-v30`, network-first precache, offline; bump `CACHE` on every asset change), plus icons. No libraries, no build step, no backend. Data in `localStorage` (`calendar.deadlines.v2` for deadlines and deletion tombstones, `calendar.tags.v1` for tags and colors, `calendar.meta.v1` for backup metadata, `calendar.theme` for the theme choice; legacy `calendar.notes.v1` auto-migrated), mirrored to IndexedDB (`lich-deadline`) as a fallback copy. Tests: `node --test` (`test/logic.test.js`, covers `logic.js`).

## Users
Primary: the owner, planning dates for themselves. Secondary: people the owner shares a plan with, who only view it. Mở lịch để biết ngay hôm nay là ngày mấy, thứ mấy, rồi lên kế hoạch.

## Product Purpose
Personal deadline tracker on a calendar ("Điều Phối · Calm Workspace"): switch between Month and 12-month Year views (`Tháng | Năm`), count days between dates (including cross-month selection in Year view), create single-day or range deadlines (`startDate → date` as one spanning task or daily tasks up to 60 days), find a specific date, track deadlines per day (done/not done, optional due time, `Gấp` priority, tag with quick chips, edit/move/reschedule date), see upcoming and overdue deadlines at once in Danh sách việc, scan the 12-month density strip in Month view, search with `/`, and share the plan read-only with others.

## Capabilities and Constraints
- Confirmed: month and year views (`Tháng | Năm`), prev/next/today navigation, Vietnamese labels, week starts Sunday.
- Requested (2026-11-26): day counting, date finding, per-day notes, sharing a plan with others.
- Deadline tracking (2026-11-26, updated 2026-11-28): data model v2 (title, optional startDate, due date, time, priority normal/urgent, tag, done/doneAt); range deadlines (`startDate → date`) appear across start, middle (`Ngày X/Y`), and due days while counts/overdue/stats count each item once by due `date`; overdue = not done and date before today, or today with a due time already passed; countdown badges `QUÁ N NGÀY` / `QUÁ GIỜ` / `HÔM NAY` / `CÒN N NGÀY`.
- Danh sách việc & Overdue rescue: overdue alert module with `Lên lại kế hoạch` (one-by-one replan dialog: Hôm nay / Ngày mai / Đầu tuần sau / +1 tuần / chọn ngày, each showing that day's open-item load and a soft "đã nhiều" warning at 5+; Đã xong rồi / Không làm nữa / Để sau; secondary "Dời cả N việc còn lại sang hôm nay"; neutral wording; one undo for the whole session); overdue items live only in the overdue module (never repeated in Danh sách việc; the `Quá hạn` header pill scrolls to it); Danh sách việc filters `7 ngày tới` (not-done, not overdue, within 7 days; same count as the header pill), `Chưa xong` (all not-done except overdue), `Đã xong`; optional tag filter (`Tất cả nhãn` + clickable legend); global search (`/`, diacritic-insensitive: "hop" matches "Họp"; `#` prefix searches tags only); clear completed (`Dọn đã xong`). Every data change is undoable one level (`Hoàn tác` / `Ctrl/⌘ Z`). Help: `Phím tắt & mẹo` dialog (`?`) explains shortcuts, range counting, replanning, sharing and multi-device sync.
- Responsive layout: `>= 1200px` 3-column Bento `320px | 1fr | 320px` (left `Quá hạn` + `Danh sách việc`, center calendar, right `Chi tiết ngày` + `Đếm khoảng`; page up to 1380px, 1680px from 1600px) + 12-month density strip; `960px–1199px` 2 columns (left `Quá hạn` + `Danh sách việc`, calendar right, `Chi tiết ngày` + `Đếm khoảng` side by side under the calendar); every task list (`Danh sách việc`, `Quá hạn`, calendar cells, `Chi tiết ngày`) sorts by date, then `Gấp` first within a day, then time (untimed last); narrow day cells (<150px) drop time and `Gấp` text and keep the title; `< 960px` bottom dock with 4 buttons (`Lịch` / `Việc` / `+ Mới` / `Công cụ`) + Quick-Add bottom sheet (`<dialog class="qa-sheet">`). Mobile always opens on the `Lịch` tab.
- Sharing: read-only link `#plan=` (compressed in URL, includes done items), copy or native share (`Gửi qua app`); viewer sees deadlines without setup and cannot edit.
- Sync between devices (PC ↔ phone, Safari ↔ installed PWA): Xuất/Nhập JSON (`deadline-YYYY-MM-DD.json`) with `Gộp` (last-write-wins by id/updatedAt, dedupe date+title+time) or `Thay thế toàn bộ`; imports both v2 and v1 files.
- Data safety (2026-11-27): deletions leave tombstones so a delete propagates through Xuất/Nhập and a deleted item is never resurrected by a merge; `Hoàn tác` beats its tombstone. IndexedDB mirror auto-restores when `localStorage` is lost or stale; requests `storage.persist()`; shows `Sao lưu lần cuối` and reminds to back up after 14 days.
- Calendar export (2026-11-27): `.ics` (VEVENT + VALARM, time zone Asia/Ho_Chi_Minh) for the phone/desktop calendar app; on phones the file goes through the Web Share sheet.
- Theme (2026-11-27): `Sáng` / `Tối` / `Tự động` (follows the OS), no color flash on load.
- Install (2026-11-27): Add-to-Home-Screen guidance on iOS, native install prompt on Chromium; manifest shortcuts `?action=new` / `?action=today`; `share_target` on Android.- Still out of scope unless re-requested: lunar calendar, public holidays, week view.

## Evidence on Hand
Implementation: `index.html` + `styles.css` + `logic.js` + `app.js` (Calm Workspace UI promoted on 2026-11-27, replacing the earlier single-file `calendar.html` and previous layout). No brand assets, no user data.

## Product Principles
- Today is answerable at a glance.
- A plan must survive being shared: the viewer sees notes without setup.
- Static, chạy offline, cài được: plain static files, works offline via the service worker, installable as a PWA on desktop and phone.
- Overdue is never hidden: it is always visible in the header summary, the day cell and the `Quá hạn` / `Việc` view.
