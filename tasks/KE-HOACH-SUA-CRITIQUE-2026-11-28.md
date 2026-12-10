# Kế hoạch sửa sau critique (28/11/2026)

Nguồn: `/impeccable critique` ngày 28/11/2026, điểm **29/40 (Tốt)**. Snapshot: `.impeccable/critique/2026-11-28T08-50-32Z__index-html.md`.

Đã chốt với chủ dự án:
- **Làm trước:** thống nhất hai luồng thêm việc.
- **Giọng thiết kế:** giữ nền tĩnh lặng, nhưng thêm vài chi tiết riêng của Duely.
- **Phạm vi:** sửa cả 5 vấn đề, rồi polish.

Mục tiêu sau khi sửa: **≥ 33/40**, không còn vấn đề P1.

---

## 1. Thống nhất luồng thêm việc — `/impeccable distill` (P2, làm trước)

**Vấn đề:** Inspector (`Chi tiết ngày`) và Quick-Add đang dạy hai cách khác nhau.
- Inspector có 3 dòng checklist trống luôn mở (`src/ui/task-row.ts:64`) và đã bỏ ô gõ nhãn tự do (`src/ui/sidebar.ts:410`).
- Quick-Add vẫn dùng một ô checklist kiểu cũ và ô `Nhãn` gõ tự do (`src/ui/dialogs.ts:149`, `index.html:210-214`).
- Nhấn Enter ở dòng checklist cuối chỉ thêm dòng, không lưu việc.

**Việc cần làm:**
- [ ] Gom checklist thành **một component dùng chung** cho Inspector và Quick-Add.
- [ ] Checklist ẩn sau nút `+ Các bước`; bấm vào thì mở **1 dòng**, không phải 3.
- [ ] Gom ô nhãn thành **một component dùng chung**: chip chọn nhanh và ô gõ tự do nằm ngay cạnh nhau. Quyết định có trả lại ô gõ tự do cho Inspector hay không, nhưng hai nơi phải giống nhau.
- [ ] Trong Quick-Add, đặt các chip nhãn **ngay dưới** ô `Nhãn`, không bị `Lặp lại` chen giữa. Đưa `Ngày` (bắt buộc) lên trước `Từ ngày` (tuỳ chọn).
- [ ] **Ctrl/⌘ + Enter** lưu việc từ bất kỳ ô nào trong form. Enter trong checklist vẫn thêm dòng mới.

**Kết quả khi sửa xong:**
- Thêm việc ở Inspector hay Quick-Add trông và hoạt động giống nhau.
- Form thêm việc mặc định ngắn hơn hẳn: Inspector không còn đẩy danh sách việc trong ngày xuống dưới màn hình.
- Người dùng bàn phím lưu việc được bằng Ctrl/⌘+Enter mà không phải tab tới nút.
- Heuristic 4 (Nhất quán) và 8 (Tối giản) tăng thêm khoảng +1 mỗi mục.

---

## 2. Chữ nghĩa và trạng thái đồng bộ — `/impeccable clarify` (P2)

**Vấn đề:**
- Trợ giúp vẫn ghi "Dữ liệu chỉ nằm trong trình duyệt của bạn" (`index.html:298`), sai từ khi có đồng bộ server.
- Trạng thái đồng bộ chỉ thấy khi mở `Công cụ`.
- Nhãn `Mức` mơ hồ; "Checklist (bước thực hiện)" lẫn tiếng Anh; "Ngày thứ 332 · Tuần ISO 48" chiếm chỗ đẹp nhất của Inspector.

**Việc cần làm:**
- [ ] Thêm chỉ báo đồng bộ nhỏ trên thanh lệnh: `Đã đồng bộ · 2 phút` / `Đang đồng bộ…` / `Chưa đồng bộ — thử lại`.
- [ ] Viết lại mục "Dùng trên nhiều máy" trong `Phím tắt & mẹo` theo đồng bộ server. JSON chuyển thành "Sao lưu thủ công".
- [ ] Trong `Công cụ`, gom Xuất/Nhập JSON vào một nhóm "Sao lưu".
- [ ] Đổi `Mức` → `Ưu tiên`; "Checklist (bước thực hiện)" → `Các bước`.
- [ ] Hạ "Ngày thứ 332 · Tuần ISO 48" thành chữ phụ nhỏ, hoặc chỉ hiện khi rê chuột.

**Kết quả khi sửa xong:**
- Người dùng luôn biết dữ liệu đã đồng bộ chưa, mà không phải mở menu.
- Trợ giúp nói đúng cách app đang hoạt động.
- Nhãn đọc tự nhiên, toàn tiếng Việt.
- Heuristic 1 (Trạng thái), 2 (Ngôn ngữ) và 10 (Trợ giúp) tăng.

---

## 3. Cho lịch rộng hơn từ 1200px — `/impeccable layout` (P1)

**Vấn đề:**
- Ở 1440px, ô lịch chỉ rộng khoảng 95px, tiêu đề bị cắt sau khoảng 9 ký tự ("Rà soát gi…").
- Hai cột bên lại hiện đầy đủ đúng những việc đó, mỗi dòng 4 nút luôn hiện.
- Việc hôm nay xuất hiện 3 lần cùng lúc: Danh sách việc, ô lịch, Chi tiết ngày.

**Việc cần làm:**
- [ ] Thu hai cột bên từ 320px xuống khoảng 280px; cho cột trái thu gọn được (nhớ lựa chọn).
- [ ] Nút `Mai` / `+1 tuần` / `Sửa` / `Xóa` chỉ hiện khi rê chuột, khi focus, hoặc ở dòng đang chọn. Vẫn dùng được bằng bàn phím.
- [ ] Khi ngày đang chọn là hôm nay, Danh sách việc không lặp lại việc hôm nay (hoặc gộp thành một dòng tóm tắt).
- [ ] Bỏ dòng hướng dẫn luôn hiện ở chân lịch ("Kéo chuột qua các ô…") và các nút `Đếm khoảng` / `Quản lý nhãn` bị trùng; đưa hướng dẫn vào trợ giúp.

**Kết quả khi sửa xong:**
- Ô lịch ở 1440px rộng khoảng 120–140px; đọc được tiêu đề việc ngay trên lịch.
- Màn hình bớt rối: mỗi việc chỉ hiện đầy đủ ở một nơi, không có hàng nút ở mọi dòng.
- Đúng nguyên tắc "Hôm nay trả lời được trong một cái nhìn".
- Heuristic 8 (Tối giản) tăng; hết một vấn đề P1.

---

## 4. Khoảng 960–1199px: bấm ngày phải thấy kết quả — `/impeccable adapt` (P1)

**Vấn đề:** Ở khoảng này `Chi tiết ngày` nằm dưới lịch, gần một màn hình bên dưới. Bấm vào một ngày thì có vẻ không có gì xảy ra.

**Việc cần làm:**
- [ ] Biến cột trái thành 2 tab: `Danh sách việc` | `Chi tiết ngày`. Bấm một ngày thì tự chuyển sang `Chi tiết ngày`.
- [ ] (Phương án dự phòng) mở `Chi tiết ngày` thành panel trượt từ cạnh phải, đóng bằng Esc.
- [ ] `Đếm khoảng & chia sẻ` vẫn ở dưới lịch hoặc chuyển vào `Công cụ`.

**Kết quả khi sửa xong:**
- Bấm ngày ở bất kỳ độ rộng nào cũng thấy ngay chi tiết ngày, không phải cuộn.
- Heuristic 1 (Trạng thái) tăng; hết vấn đề P1 thứ hai.

---

## 5. Trợ năng — `/impeccable harden` (P2)

**Vấn đề:**
- Nút trên dòng việc chỉ có chữ và `title` (`src/ui/task-row.ts:503-535`), nên trình đọc màn hình nghe "Xóa, Xóa, Xóa".
- Phím tắt M/W/E/Del chỉ nằm trong tooltip.
- Ô lịch đọc "3 mục" mà không kèm tên việc.
- Viền focus của dòng checklist mới chỉ 1px, trong khi chỗ khác là 2px.

**Việc cần làm:**
- [ ] Thêm `aria-label`: `Dời sang mai: {tiêu đề}`, `Dời 1 tuần: {tiêu đề}`, `Sửa: {tiêu đề}`, `Xóa: {tiêu đề}` (giống cách nút subtask đang làm).
- [ ] Thêm `aria-keyshortcuts` (M, W, E, Delete) cho các nút đó.
- [ ] Nhãn ô lịch kèm tối đa 2–3 tiêu đề việc, ví dụ "Thứ Bảy 28/11, 3 mục: Rà soát giao diện, …".
- [ ] Viền focus dòng checklist dùng vòng xanh 2px như chỗ khác.

**Kết quả khi sửa xong:**
- Người dùng trình đọc màn hình biết mỗi nút tác động lên việc nào.
- Phím tắt được công bố cho công nghệ hỗ trợ.
- Focus luôn nhìn thấy rõ.
- Heuristic 6 (Nhận biết thay vì nhớ) tăng.

---

## 6. Thêm chất riêng của Duely — `/impeccable colorize` (theo lựa chọn giọng thiết kế)

**Vấn đề:**
- Giao diện trông như mọi app "calm productivity" (gần bảng màu Notion), không có gì của Duely.
- Màu bị dùng hai nghĩa: việc hôm nay tô nền xanh (`--item-today`, `styles.css:1068`), nhưng xanh đang có nghĩa "đang chọn", còn mốc hôm nay lại màu đỏ.

**Việc cần làm:**
- [ ] Mỗi màu một nghĩa: việc hôm nay không dùng nền xanh của trạng thái chọn nữa (dùng đường nhấn hoặc tông ấm của "hôm nay").
- [ ] Chọn 2–3 chi tiết thương hiệu: màu nhấn riêng của Duely, mốc "hôm nay" đặc trưng, logo Duely trên thanh lệnh.
- [ ] Giữ nguyên nền giấy ấm, hairline, chữ hệ thống.

**Kết quả khi sửa xong:**
- Nhìn ảnh chụp màn hình nhận ra ngay là Duely, mà vẫn yên tĩnh.
- Màu sắc đọc được nhất quán: xanh = đang chọn, mốc hôm nay = một màu duy nhất.

---

## 7. Hoàn thiện và cập nhật tài liệu — `/impeccable polish`

**Việc cần làm:**
- [ ] Rà lại toàn bộ ở 1440 / 1100 / 375px, cả sáng và tối.
- [ ] Dải 12 tháng: khi gần như trống thì hiện trạng thái trống gọn, thay vì "0 việc" × 11.
- [ ] Cập nhật `PRODUCT.md`: stack Vite + TypeScript, có backend đồng bộ, tuần bắt đầu **Thứ Hai** (`T2…CN`).
- [ ] Cập nhật `DESIGN.md`: tên Duely, kích thước ô lịch thực tế, các token màu mới.
- [ ] Chạy lại `/impeccable critique` để so điểm.

**Kết quả khi sửa xong:**
- Tài liệu khớp với app thật, nên các lần làm sau không dựa trên thông tin cũ.
- Điểm critique mục tiêu ≥ 33/40, không còn P1.

---

## Ghi chú

Mấy điểm detector báo là báo nhầm, không cần sửa:
- `cramped-padding` trên `.theme-seg` và `.cal-view-seg`.
- `nested-cards` trên `.cal-view-seg` ở mobile.

Đó là khoảng đệm chuẩn của segmented control. Có thể thêm vào `.impeccable/critique/ignore.md`.
