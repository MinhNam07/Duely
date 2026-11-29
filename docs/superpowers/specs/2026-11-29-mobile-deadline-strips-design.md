# Dải deadline trên lịch Tháng điện thoại

## Mục tiêu
Liếc qua lịch Tháng trên điện thoại là thấy ngày có deadline, không cần đọc hết tên việc.

## Phương án đã duyệt
- Chọn A: một dải nền có tên việc dưới số ngày, giống bản mẫu 390 px. Tên một dòng, cắt bằng dấu ba chấm; `+N` là số việc còn lại sau dải đầu tiên.
- Không chọn B (thanh màu chỉ có số việc): không gợi được nội dung. Không chọn C (tô cả ô): dễ lẫn nền ngày chọn và nền khoảng ngày.

## Phạm vi
- Chỉ áp dụng lưới Tháng dưới 600 px, nơi hiện chỉ thấy chấm. Giữ số ngày, dấu `!N`, bố cục bảy cột và thao tác bấm ô để xem đầy đủ. Dải không phải nút riêng.
- Giữ màu theo trạng thái/nhãn sẵn có; không đổi thứ tự việc, dữ liệu, lịch Năm hoặc cách hiển thị từ 600 px trở lên.
