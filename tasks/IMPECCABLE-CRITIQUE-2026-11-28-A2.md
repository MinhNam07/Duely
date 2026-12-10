# Impeccable critique — Duely sau A2

Method: dual-agent (DuelyA2Design + DuelyA2Evidence), tổng hợp và đối chiếu trực tiếp bằng WebKit và CLI.

## Duely — 32/40 · 0 P0 · 0 P1

Hai lỗi đã sửa không còn tái hiện: chọn Hôm nay không làm mất các dòng Agenda, và Hoàn tác dùng được ô trống ở giới hạn 20. Điểm giữ nguyên khi chấm cùng tiêu chí lần trước: phục hồi một bước tốt hơn, nhưng khi cả 20 ô có chữ, lý do khóa vẫn không hiện cạnh nút; Quick-Add mobile và form sửa không có Hoàn tác bước. Chưa đạt mục tiêu 33/40.

| Heuristic Nielsen | Điểm | Căn cứ |
|---|---:|---|
| Hiển thị trạng thái | 3 | Có chỉ báo sync và thông báo khôi phục; lý do nút khóa chỉ có tooltip và mô tả trợ năng. |
| Ngôn ngữ quen thuộc | 3 | Hôm nay, Quá hạn, Các bước rõ; Tuần ISO chưa có ngữ cảnh. |
| Kiểm soát và tự do | 3 | Agenda không đổi theo ngày chọn; Hoàn tác một mức, chỉ trong nháp Chi tiết ngày desktop. |
| Nhất quán | 3 | Hai form tạo chung mẫu checklist; form sửa dùng cách nhập khác. |
| Ngăn lỗi | 3 | Kiểm tra giờ, thứ tự ngày, giới hạn bước; không ghi đè ô có chữ. |
| Nhận biết thay vì nhớ | 3 | Bộ lọc và lựa chọn rõ; phím gửi nhanh không hiện cạnh nút. |
| Linh hoạt và hiệu quả | 4 | Lịch dùng được bằng bàn phím, chọn khoảng, dán nhiều bước và gửi nhanh. |
| Thẩm mỹ và tối giản | 4 | Lịch giữ vai trò chính; các trường phụ mở khi cần. |
| Phục hồi sau lỗi | 3 | Giữ nháp, sync có Thử lại; khi đủ 20 ô có chữ, cách mở lại Hoàn tác chưa dễ thấy. |
| Trợ giúp | 3 | Có Phím tắt & mẹo; ngày trống không chỉ bước thêm việc. |
| **Tổng** | **32/40** | |

**Bản sắc:** lịch trung tâm, dải mật độ 12 tháng và luồng lên lại kế hoạch cho việc quá hạn tạo cấu trúc riêng. Agenda là danh sách theo bộ lọc; Chi tiết ngày là một lát cắt theo ngày. Việc cả hai cùng hiện một mục Hôm nay là chủ đích, không phải dữ liệu trùng.

**WebKit:** ở 1568 px, cùng 4 việc theo đúng thứ tự trước và sau khi chọn 28/11; Chi tiết ngày chỉ hiện 3 việc của ngày đó. Ở 1100 px, Hoàn tác khóa khi 20 ô có chữ, bật lại ngay khi làm trống ô thứ hai, giữ nguyên ô mới có nội dung và đưa focus về bước khôi phục; vẫn đúng 20 ô. Tab riêng dùng sync fixture, đã đóng. Không dùng overlay, không kiểm VoiceOver hoặc xác nhận WCAG bằng lượt này. CLI trực tiếp: 3 cảnh báo `cramped-padding` ở hai cụm theme và cụm Tháng/Năm trong `index.html` (exit 2); `src/ui` không có cảnh báo (exit 0). Cảnh báo ở vỏ cụm nút không chứng minh vùng bấm quá nhỏ.

### Còn lại, theo ưu tiên

1. **P2 — Khi 20 ô đều có chữ, nút Hoàn tác bị khóa mà form không hiện lý do.** Tooltip trên nút disabled không thay cho hướng dẫn nhìn thấy được. Hiện lời nhắc “Xóa nội dung một ô để có chỗ hoàn tác” cạnh nút, chỉ khi bị khóa. `$impeccable harden`.
2. **P3 — Chi tiết ngày trống chưa chỉ bước kế tiếp.** “Chưa có deadline trong ngày này” nêu trạng thái nhưng chưa hướng tới ô nhập phía trên; bổ sung một câu ngắn, không cần nút mới. `$impeccable clarify`.
3. **P3 — Phím gửi nhanh khó tự khám phá.** `aria-keyshortcuts` không phải gợi ý trực quan; đặt nhãn phím cạnh nút gửi nếu muốn tăng khả năng khám phá trên desktop. `$impeccable polish`.

**Tải nhận thức:** Agenda không còn đổi mặt khi chọn Hôm nay. Điểm vướng còn lại là phải tự tìm cách mở lại Hoàn tác ở trạng thái đầy và tự phát hiện phím gửi. Không ghi nhận P1 trên mobile chỉ vì Agenda không lặp lại ngày đang chọn; Agenda không lọc theo ngày đó. Loại nhận định bố cục ba cột ở 960–1199 px vì dải này dùng hai cột với tab đổi panel.

Chỉ đánh giá và lưu báo cáo trên `feat/duely-combined`; không sửa mã, không đụng `main`.
