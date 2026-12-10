# Ô ngày: ngày âm xuống đáy, ngày lễ thành tag màu

**Ngày:** 2026-12-11 · **Kích thước:** thay đổi nhỏ (đã duyệt trong trò chuyện)

## Ý định
Ô ngày ở chế độ Tháng nhìn chật và ngày lễ là chữ trơn khó thấy. Người dùng muốn ô gọn hơn,
ngày lễ nổi bật, đẹp mắt; liếc qua là biết hôm nào được nghỉ.

## Thiết kế
- Hàng trên: số ngày (trái) · `!N` quá hạn + nút `+` (phải).
- Giữa: các việc, giữ nguyên.
- Hàng đáy (`.c-foot`, luôn có): tag lễ (trái) · ngày âm (phải), bám đáy ô.
- Tag lễ phân cấp (A):
  - Nghỉ: nền đỏ son đặc, chữ vàng kem, đậm. Sáng `#C8102E`/`#FFF3C4`, tối `#C42B33`/`#FFF6D6`.
  - Kỷ niệm: nền vàng kim nhạt, viền + chữ vàng đậm. Sáng `#FFF1C2`/`#8A5300`, tối `#3D2F0E`/`#F5C451`.
  - Làm bù: viền nét đứt xanh ngọc. Sáng `#0B7A75`, tối `#3CCFC4`.
- Ngày âm: mùng 1 đỏ son, rằm vàng kim, còn lại chữ nhạt.
- Ô tháng khác: tag mờ 50%. Ô ngày nghỉ giữ nền đỏ nhạt.
- Ô hẹp dùng tên lễ ngắn; tên dài cắt `…`, không đè ngày âm. Điện thoại (<600px): hàng tag + âm nằm ngay dưới số ngày; tag thu thành chấm màu 8px vì ô chỉ ~50px (quyết định khi làm).

## Cách tiếp cận
Một hướng duy nhất: tag lễ vốn đã nằm ở đáy ô, chỉ gom thêm ngày âm vào cùng hàng.
Đã cân nhắc B (mọi lễ cùng kiểu tag nhạt) và bỏ vì khó phân biệt ngày được nghỉ.

## Không làm
Đổi dữ liệu ngày lễ, chế độ Năm, tooltip. Logic/aria-label giữ nguyên.
