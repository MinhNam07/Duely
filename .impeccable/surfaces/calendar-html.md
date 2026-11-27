---
version: 2
slug: "calendar-html"
primary_target: "index.html"
related_targets: ["styles.css", "app.js"]
---

# Surface brief: index.html (Lịch Deadline)

Mode: Operate. Personal deadline tracker (Static Web + PWA) in the "Điều Phối · Calm Workspace" direction; product truth in `PRODUCT.md`.

## Direction contract

THESIS: A calm, warm-paper deadline coordination workspace (`#F7F7F5` canvas, `#FFFFFF` cards, hairline borders, `12px`/`8px` radius, system sans with `tabular-nums`) organized as a 3-column Bento plus a 12-month density strip so today, overdue items, daily details, and annual load stay legible at once.

OWN-WORLD: Warm paper `#F7F7F5`, white surface `#FFFFFF`, primary ink `#37352F`, hairline border `rgba(55, 53, 47, 0.09)`. Semantic colors: `#1F6FC5` (selection/range/focus/primary CTA), `#C7433D` (today pill), `#B83A35` (overdue `#FDF2F2` wash / `#F2B8B5` border), `#A65A0B` (`Gấp` `#FDF6EC` wash), `#0D6E60` (done `#ECF7F3` wash), plus muted tag chips with colored dots (`#nhãn`). Every state uses non-color cues (warning triangles, `!N` badges, `Gấp` pill, strikethrough, countdown badges).

STORY: Visitor sees today, overdue count, and 7-day load immediately on the command bar, inspects overdue items and replans them one by one (`Lên lại kế hoạch` dialog with concrete dates and per-day load), adds/edits/completes/reschedules deadlines (`Mai`, `+1 tuần`), filters Agenda (`Cần làm`, `Quá hạn`, `Mở`, `Xong`) or searches (`/`), drags across cells to count a date range, scans the 12-month density strip (`T1`–`T12`), and shares a read-only `#plan=` link or syncs via JSON export/import (`Gộp` / `Thay thế toàn bộ`).

FIRST VIEWPORT: Top command bar (`Tháng M, YYYY`, prev/Hôm nay/next, `/` search, `Công cụ` popover, `+ Deadline`, telemetry pills `Quá hạn` / `7 ngày tới` / `Đã xong`). Desktop `>= 1200px` 3-column Bento: left rail (`Quá hạn` alert module when >0 + `Agenda`), center (`Lịch tháng` 7-column Sunday-first grid + tag legend + `Đếm khoảng`), right rail (`Chi tiết ngày` with inline add form + `Đếm khoảng & chia sẻ`). Tablet `960px–1199px`: 2-column Bento with right rail modules side-by-side below the grid. Bottom full width: 12-month density strip (`T1`–`T12`) + statusbar with `Hoàn tác`.

MOBILE (< 960px): Bottom dock with 4 buttons (`Lịch` / `Agenda` with todo/overdue badge / `+ Mới` / `Công cụ`; 3 buttons in read-only mode), always opening on `Lịch` (never persisted). `+ Mới` or `+ Thêm vào DD/MM` opens a Quick-Add bottom sheet (`<dialog class="qa-sheet">`). Statusbar becomes a floating toast above the dock. Controls `>= 44px`, inputs `16px`, safe-area padding; `< 600px` cells shrink to `52px` showing dots + `!N` overdue badges.
