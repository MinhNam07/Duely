# Duyệt dự án Duely (28/11/2026)

Phạm vi: toàn bộ thay đổi chưa commit trên nhánh `feat/duely-combined`, đối chiếu với [KE-HOACH-SUA-CRITIQUE-2026-11-28.md](KE-HOACH-SUA-CRITIQUE-2026-11-28.md).

Cách duyệt: đọc diff và chạy kiểm tra tự động. Lần này **không** chạy thử trên trình duyệt.

---

## 1. Tình trạng chung

| Kiểm tra | Kết quả |
|---|---|
| `npm run typecheck` | ✅ Sạch |
| `vitest run` | ✅ 86/86 test pass (4 file) |
| `vite build` | ✅ Thành công: JS ~154 KB (gzip ~51 KB), CSS 65 KB, PWA precache 14 mục |
| Điểm critique | 29 → **32/40**, 0 P0, 0 P1 (bản critique lúc 11:26 và 13:27). Chưa đạt mốc ≥ 33/40. |

**Git:**
- 16 file sửa chưa commit (+628 / −245 dòng).
- Chưa commit: 3 bản critique mới trong `.impeccable/critique/` và file kế hoạch.
- Một đợt việc lớn đang chỉ nằm trên máy, **nên commit sớm**.

---

## 2. Tiến độ so với kế hoạch

| Nhóm | Trạng thái | Ghi chú |
|---|---|---|
| 1. Thống nhất luồng thêm việc | ✅ Xong | Có `createChecklist` và `createTagField` dùng chung cho Inspector và Quick-Add. `+ Các bước` gập sẵn. Ctrl/⌘+Enter lưu việc (`bindCreateShortcut`). Form **sửa** việc vẫn dùng `checklistEditor` cũ. |
| 2. Chữ nghĩa và đồng bộ | ✅ Xong | Chỉ báo đồng bộ trên thanh lệnh (`#syncStatus`) kèm nút `Thử lại` khi lỗi. Phân biệt chờ gửi / đang đồng bộ / lỗi / ngoại tuyến. Đã đổi `Mức` → `Ưu tiên`, "Checklist (bước thực hiện)" → `Các bước`. Trợ giúp "Dùng trên nhiều máy" viết lại đúng (`index.html:308`). |
| 3. Lịch rộng hơn | ✅ Xong | Cột trái thu gọn được (`#railToggle`, lưu ở `duely.railCollapsed`). Ô lịch ở 1440px khoảng 121px (thu cột thì khoảng 160px), trước đây khoảng 95px. Đã bỏ chân lịch trùng (hướng dẫn, `Đếm khoảng`, `Quản lý nhãn`). |
| 4. Khoảng 960–1439px | ✅ Xong | Tab `Danh sách` / `Chi tiết` (`#railTabs`, có điều hướng bằng phím mũi tên / Home / End). Bấm vào ngày thì tự chuyển sang `Chi tiết`. |
| 5. Trợ năng | ✅ Xong | Nút trên dòng việc có `aria-label` ("Xóa: {tiêu đề}"…) và `aria-keyshortcuts`. Nhãn ô lịch kèm tối đa 3 tên việc. Focus được giữ lại khi đổi bố cục. |
| 6. Chất riêng Duely | ❌ Chưa làm | Việc hôm nay vẫn tô nền xanh của trạng thái "đang chọn" (`styles.css:1068`, `--item-today`), trong khi mốc hôm nay màu đỏ. |
| 7. Polish và tài liệu | ◐ Một phần | PRODUCT.md đã ghi tuần bắt đầu Thứ Hai. Dải 12 tháng có dòng tóm tắt và ẩn "0 việc". Chưa critique lại sau nhóm 6. |

---

## 3. Vấn đề phát hiện khi đọc code

### [P2] Inspector có thể ngầm tạo nhiều việc, mỗi ngày một việc

**Vị trí:** `src/ui/sidebar.ts:286`

Inspector đọc `addDraft.rangeMode` nhưng không có ô nào hiển thị chế độ này. Bản nháp dùng chung với Quick-Add và chỉ được xoá khi đổi ngày (`clearDraftDates` trong `src/main.ts`).

**Tái hiện:**
1. Mở Quick-Add, chọn `Từ ngày` sớm hơn `Ngày` và chọn chế độ "mỗi ngày một việc".
2. Đóng Quick-Add mà không lưu.
3. Gõ tiêu đề trong Inspector rồi bấm `Thêm deadline`.
4. App tạo ra hàng loạt việc, mỗi ngày một việc, trong khi người dùng tưởng chỉ tạo một.

**Cách sửa (chọn một):**
- Inspector luôn dùng `"span"` (gửi `addItem` với `startDate`).
- Hoặc hiện ô chọn chế độ trong Inspector khi `Từ ngày` có giá trị.

**Kết quả mong đợi:** những gì Inspector tạo ra luôn khớp với những gì form đang hiển thị.

### [P3] Hoàn tác xoá bước chỉ có ở Inspector

**Vị trí:** `src/ui/dialogs.ts`, `createChecklist(..., undoEnabled = false)` trong Quick-Add

Ở Quick-Add (chủ yếu dùng trên mobile), xoá nhầm một bước là mất luôn.

**Cách sửa:** bật `undoEnabled` cho Quick-Add, hoặc chỉ cho xoá bước rỗng mà không cần hoàn tác.

### [P3] Form sửa việc nhập bước kiểu khác

**Vị trí:** `src/ui/task-row.ts`, `checklistEditor`

Hai form tạo việc dùng nhiều dòng, còn form sửa dùng một ô nhập kiểu cũ. Bản critique ghi nhận đây là điều được giữ lại có chủ ý, nhưng vẫn kéo heuristic 4 (Nhất quán) ở mức 3.

**Cách sửa:** khi tiện, dùng `createChecklist` cho form sửa (cần chuyển `Subtask[]` ↔ `string[]` và giữ trạng thái `done`).

### Đã đọc và thấy ổn
- **Đồng bộ** (`src/sync/client.ts`): trạng thái `pending`; nếu người dùng sửa trong lúc request đang chạy thì đặt lịch đồng bộ lại sau 400ms và không báo "Đã đồng bộ" sớm. Có test đi kèm (`test/sync.test.ts` +56 dòng).
- **Giữ focus khi đổi bố cục** (`adaptRails`, `restoreDialogFocus` có selector dự phòng).
- **Dán nhiều dòng vào checklist:** bỏ ký hiệu đầu dòng, kiểm tra giới hạn 20 bước / 120 ký tự trước khi chèn.

---

## 4. Dọn dẹp

- [ ] Tick các mục đã xong trong `KE-HOACH-SUA-CRITIQUE-2026-11-28.md`.
- [ ] `tasks/VIEC-CON-LAI.md` còn mô tả thời `app.js` / `sw.js` / `python http.server` / `node --test`, đã lỗi thời. Nên lưu trữ hoặc xoá.
- [ ] `.claude/launch.json`: cấu hình `lich-deadline` và `lich-deadline-alt` (python http.server) không chạy được bản TypeScript. Dùng `duely-vite`.
- [ ] Thêm các báo nhầm của detector (`cramped-padding` trên `.theme-seg` / `.cal-view-seg`, `nested-cards` trên `.cal-view-seg` ở mobile) vào `.impeccable/critique/ignore.md`.

---

## 5. Việc nên làm tiếp (theo thứ tự)

1. **Commit** đợt thay đổi hiện tại trên `feat/duely-combined`.
2. Sửa lỗi **P2 rangeMode ngầm** trong Inspector.
3. Làm **nhóm 6** (`/impeccable colorize`): mỗi màu một nghĩa, thêm 2–3 chi tiết riêng của Duely.
4. Bật hoàn tác xoá bước cho Quick-Add (P3).
5. Chạy lại `/impeccable critique`. Mục tiêu ≥ 33/40.
