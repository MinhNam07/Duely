# Project memory
Cập nhật lần cuối: 2026-11-28

## Mục tiêu & người dùng
- Duely: lịch deadline cá nhân, PWA offline cho máy tính và điện thoại. Chủ lịch chỉnh sửa; người nhận link chỉ xem.
- Giao diện tiếng Việt; tuần bắt đầu Thứ Hai. Không làm lịch tuần, âm lịch, ngày lễ hay đăng nhập.

## Phạm vi hiện tại
- Lịch Tháng/Năm, dải mật độ 12 tháng, đi tới ngày, đếm/chọn khoảng ngày và tìm kiếm (`/`). Ẩn dải mật độ trong chế độ Năm.
- Kéo hoặc `Shift`+bấm để chọn khoảng; mobile vuốt để đổi kỳ và nhấn giữ để kéo chọn. Giữ ở mép để chọn xuyên tháng/năm.
- Khi đã chọn nhiều ngày, bấm vùng trống hoặc ô ngày ngoài khoảng sẽ bỏ chọn; lần bấm đó không mở Chi tiết ngày. Giữ thao tác chọn khoảng và các nút tác động lên khoảng.
- Bấm ngày trong khoảng đã chọn mở Quick‑Add với hai mốc điền sẵn; tạo một việc kéo dài hoặc mỗi ngày một việc (tối đa 60 ngày). Đếm khoảng giữ thống kê, danh sách việc và chia sẻ, không có form thêm. Tổng số và quá hạn đếm một lần theo ngày chót.
- Việc có giờ 24h, nhãn, mức gấp, checklist và lặp ngày/tuần/tháng/ngày làm việc. Hoàn thành việc lặp tạo kỳ kế tiếp và giữ checklist con.
- Nhập thông minh ở cả hai form thêm: nhận diện ngày, giờ, nhãn có sẵn, gấp và chu kỳ tiếng Việt; có chip gợi ý. Nhãn ở Chi tiết ngày và Quick-Add chọn bằng chip, không có ô nhập tự do; giữ Quản lý nhãn.
- Danh sách việc hiện đủ kết quả theo bộ lọc khi đổi ngày; giữ `7 ngày tới`, `Chưa xong`, `Đã xong`, lọc nhãn và tìm kiếm. Việc quá hạn ở mục riêng, có Lên lại kế hoạch.
- Thao tác `+1 ngày` (phím `M`) tính từ hạn hiện tại, giữ độ dài khoảng. Trong thiết kế khóa đã duyệt, `+1 tuần` chỉ giữ trong Lên lại kế hoạch; bỏ nút trên dòng và phím `W` (trước: giữ nút và phím tắt; đổi ngày 2026-11-29).
- Khóa việc (đã triển khai và kiểm tra cục bộ): nút `Khóa` thay `+1 tuần` trên dòng; hiện ổ khóa cạnh tên. Chặn tick/xóa từ dòng, phím tắt và Lên lại kế hoạch; vẫn cho sửa tên, dời hạn và làm checklist. Lưu khóa cùng việc, kể cả offline và qua đồng bộ. Mở khóa yêu cầu nhập `xác nhận đã làm xong` và đúng tên việc (bỏ khoảng trắng hai đầu); Hủy/Esc không đổi trạng thái. Xác nhận chỉ mở khóa, không tự tick hay xóa.
- Đã duyệt triển khai [kế hoạch khóa việc](../docs/superpowers/plans/2026-11-29-task-lock.md), gồm lưu offline và kiểm migration SQLite bằng file tạm; không deploy hoặc chạy migration trên dữ liệu thật.
- Link `#plan=` chỉ xem. Xuất JSON v2, nhập v1/v2 (Gộp hoặc Thay thế, giữ tombstone), xuất `.ics` theo `Asia/Ho_Chi_Minh`.

## Thiết kế
- Calm Workspace, sáng/tối/tự động; dùng token và đặc tả trong `DESIGN.md`, phạm vi sản phẩm trong `PRODUCT.md`.
- Từ 1440 px dùng Bento ba cột, rộng tối đa 1680 px; cột trái thu gọn được. 960–1439 px dùng hai cột, tab Danh sách/Chi tiết; chọn ngày mở Chi tiết.
- Dưới 960 px mở tab Lịch mặc định; dock Lịch / Việc / Mới / Công cụ và Quick-Add dạng bottom sheet.
- Hai form tạo mở một dòng qua `+ Checklist`, hỗ trợ dán nhiều bước, giữ nháp khi lỗi và gửi bằng `Ctrl/⌘+Enter`. Form sửa giữ cách nhập bước riêng.
- Kế hoạch triển khai box checklist đã duyệt: dùng chung cho Chi tiết ngày và Quick-Add; tiêu đề gắn với khung khi mở, khi đóng giữ nhãn “Checklist” không hiện số bước và không mất nháp. Bỏ bullet rỗng, giữ thao tác nhập/xóa/Hoàn tác hiện hành; giải thích giới hạn tại nút Thêm bước khi đủ 20 dòng.
- Chi tiết ngày tạo đúng một việc; nếu có ngày bắt đầu thì giữ khoảng ngày. Tạo mỗi ngày một việc chỉ ở Quick‑Add.
- Hoàn tác bước một mức chỉ trong nháp Chi tiết ngày desktop. Đủ 20 ô thì dùng ô trống nếu có, không đè nội dung; Quick-Add mobile không có Hoàn tác bước.
- Trạng thái sync trên thanh lệnh; công cụ sao lưu thủ công được nhóm riêng. Logo hiện tại lấy từ `public/Duely-Logo.png`.

## Stack & dữ liệu
- Vite + Vanilla TypeScript + `vite-plugin-pwa` (Workbox). Logic và kiểu dùng chung trong `shared/`; UI, lưu trữ, sync trong `src/`; serverless trong `api/`.
- Offline-first: IndexedDB `lich-deadline` v2 (`items`, `tags`, `tombs`, `meta`); migrate idempotent từ localStorage và IDB v1. Giữ `calendar.theme` ở localStorage.
- `/api/sync`: Vercel Serverless + Turso/libSQL, LWW trong giao dịch, giới hạn 512 KB và validate payload. Một người dùng, không đăng nhập; không đồng bộ trong chế độ chỉ xem.
- Service worker đăng ký trên HTTPS, localhost hoặc 127.0.0.1. Vercel project `nam-duong-tea/duely`; hai domain đang dùng: `duely-gold.vercel.app`, `duely-calendar.vercel.app`.

## Quy ước
- Trả lời tiếng Việt. Dev: `npm run dev`; dùng `vercel dev` với môi trường Turso khi cần API.
- Kiểm tra hẹp theo thay đổi: `npm run typecheck`, test Vitest liên quan hoặc WebKit cho UI. Dùng tab riêng với fixture `/api/sync`, không đụng dữ liệu thật.
- Critique chỉ để tham khảo, **không đặt mục tiêu điểm**.
- Chỉ đề xuất sửa P0/P1, lỗi làm sai hoặc mất dữ liệu, hoặc việc chủ dự án yêu cầu.
- P2/P3 ghi vào `tasks/BACKLOG.md` (mỗi mục một dòng), không tự đề xuất sửa.
- Hai lượt critique liên tiếp không tăng điểm thì dừng và báo **“đủ tốt”**.
- Memory ghi trạng thái hiện hành, không giữ mốc cache, URL hết hiệu lực, nhánh đã xóa hay kết quả kiểm tra cũ.

## Tiêu chí "xong"
- Hành vi người dùng yêu cầu chạy đúng và đã kiểm tra hẹp; không gây hồi quy cho dữ liệu, nháp hay luồng đang dùng. Điểm critique không phải tiêu chí nghiệm thu.

## Việc đang dở / bước tiếp theo
- Worktree `feat/duely-combined`: không đụng `main`, commit, push, deploy hay đổi backend nếu chưa được yêu cầu.
- iCal subscription (`/api/feed/*.ics`) là hướng đã chốt, chưa ghi nhận triển khai. Kiểm tra trên điện thoại thật khi có bản HTTPS.
- 2026-11-28 – Bố cục hoàn chỉnh trên `main` (commit `a0fc638`): Bố cục Bento 3 cột cân đối (Cột trái 280px: Quá hạn + Danh sách việc; Cột giữa ~740px: Lưới Lịch vừa vặn; Cột phải 280px: Đếm khoảng & chia sẻ); Chi tiết ngày mở thành Modal nổi trung tâm với vi mô animation mượt mà; Bấm ngày trong khoảng mở Quick-Add Dialog với hai mốc ngày điền sẵn; 86/86 test pass, typecheck 0 lỗi, build sản xuất hoàn tất.
