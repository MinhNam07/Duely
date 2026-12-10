# Lịch Deadline

Ứng dụng web tĩnh (Static Web + PWA) theo dõi deadline cá nhân theo giao diện **Điều Phối · Calm Workspace**. Không cần backend, không thư viện ngoài, không bước build; chạy offline qua Service Worker và lưu dữ liệu cục bộ trên trình duyệt.

## Tính năng chính

### 1. Lịch tháng, Xem năm & Điều hướng nhanh
- Chuyển đổi nhanh giữa **Tháng** (lưới 7 cột bắt đầu từ Thứ Hai) và **Năm** (lưới 12 tháng đầy đủ các ngày, phím tắt `V`) ngay đầu thẻ lịch.
- Điều hướng tháng/năm ngay đầu lịch (`‹ Trước`, popover chọn nhanh Tháng/Năm, `Sau ›`, nút `Hôm nay`), kèm phím tắt `[` / `PageUp`, `]` / `PageDown`, `T` (hôm nay), `N` (thêm việc), `/` (tìm kiếm), `Esc` (thoát chỉnh sửa/xóa khoảng), và phím mũi tên di chuyển ngày trên lưới.
- **Lịch âm & ngày lễ Việt Nam**: mỗi ô hiện ngày âm (mùng 1 và rằm tô màu), ngày nghỉ lễ tô nền san hô kèm tên lễ, ngày kỷ niệm ghi chữ xám; lịch Năm tô ngày nghỉ; Chi tiết ngày có ngày âm đầy đủ và giới thiệu lễ. Lịch nghỉ theo thông báo hằng năm của Bộ Nội vụ (`shared/holidays-vn.ts`).
- Dải mật độ 12 tháng ở chế độ Tháng giúp quan sát phân bổ deadline theo từng tháng trong năm; bấm tiêu đề tháng ở Xem Năm hoặc ô tháng trên dải mật độ để nhảy thẳng về tháng đó.
- **Khoảng ngày**: dùng `Chọn khoảng`, giữ `Shift` + click hoặc kéo qua hai mốc trên lịch (kể cả xuyên tháng trong Xem Năm) để mở tray ngay dưới lịch. Bấm Từ/Đến để chọn lại một mốc; tray đếm ngày, tuần và ngày làm việc (T2–T6) từ sau mốc đầu đến hết mốc cuối, và hiển thị danh sách việc trong khoảng. Bấm `+ Deadline` hoặc ngày được tô trong khoảng mở Quick-Add với hai mốc điền sẵn, chọn tạo **1 việc kéo dài (`startDate → date`)** hoặc **mỗi ngày 1 việc** (tối đa 60 ngày, 1 lần Hoàn tác); bấm ngoài khoảng chỉ bỏ chọn.

### 2. Quản lý Deadline (v2)
- Thêm, sửa, đánh dấu hoàn thành, dời ngày hoặc xóa deadline; mỗi mục hỗ trợ tên việc, ngày bắt đầu tùy chọn (`startDate`), hạn chót (`date`), giờ đến hạn (`HH:MM`), mức ưu tiên (`Thường` / `Gấp`) và nhãn. Việc kéo dài nhiều ngày hiển thị nhãn tiến độ (`BĐ`, `Ngày X/Y`, `Hạn`) nhưng chỉ tính 1 lần trong các bộ đếm theo hạn chót.
- **Bộ chọn giờ đồng hồ 24h**: mặt đồng hồ 2 vòng (01–12 vòng ngoài, 13–23 & 00 vòng trong), chọn giờ tự chuyển sang phút, kèm các mốc gợi ý nhanh (`09:00`, `12:00`, `17:00`, `21:00`, `23:59`).
- **Quá hạn & Danh sách việc**:
  - Tự động phát hiện việc quá hạn (`QUÁ N NGÀY`, `QUÁ GIỜ`, `HÔM NAY`, `CÒN N NGÀY`) và nút `Lên lại kế hoạch`: hộp thoại đi qua từng việc quá hạn, gợi ý ngày cụ thể (`Hôm nay` / `Ngày mai` / `Đầu tuần sau` / `+1 tuần` / chọn ngày, phím tắt `1`–`4`) kèm số việc đang có ở ngày đó (cảnh báo nhẹ "đã nhiều" từ 5 việc), hoặc `Đã xong rồi` / `Không làm nữa` / `Để sau`; cả phiên hoàn tác được một lần. Lựa chọn phụ "Dời cả N việc còn lại sang hôm nay" vẫn có.
  - Bộ lọc Danh sách việc: `7 ngày tới`, `Chưa xong`, `Đã xong` (việc quá hạn chỉ hiện ở mục `Quá hạn`, không lặp lại), lọc theo nhãn và tìm kiếm toàn cục (`/`).
  - Hỗ trợ `Hoàn tác` (Undo) cho thao tác sửa/xóa gần nhất và `Dọn đã xong`.

### 3. Quản lý Nhãn & Tùy chỉnh màu
- Hộp thoại **Quản lý nhãn** mở từ popover `Công cụ` trên desktop, footer lịch, chip `+ Quản lý` trong form thêm việc, hoặc mục Công cụ trên di động.
- Seed sẵn 6 nhãn mặc định lần đầu (`Công việc`, `Họp`, `Tài chính`, `Báo cáo`, `Cá nhân`, `Học tập`), cho phép tạo tối đa 60 nhãn (hỗ trợ tiếng Việt có dấu và ký tự/emoji).
- Chọn màu từ bảng 9 màu Calm hoặc chọn màu tự do bằng Color Picker / mã Hex (`#RRGGBB`); tự động tính nền nhạt, viền và màu chữ đạt chuẩn tương phản WCAG AA (`>= 4.5:1`).
- Đổi tên hoặc đổi màu nhãn tự động đồng bộ sang mọi deadline hiện có, bộ lọc và legend; xóa nhãn đang có việc dùng xác nhận trực tiếp trên dòng kèm hỗ trợ hoàn tác.

### 4. Giao diện thích ứng (Desktop & Mobile)
- **Desktop (`>= 1440px`)**: bố cục Bento hai cột (280px Quá hạn & Danh sách việc | Lịch) + dải 12 tháng; cột trái thu gọn được.
- **Laptop & tablet ngang (`960px–1439px`)**: 2 cột — Quá hạn & Danh sách việc bên trái; lịch bên phải, tray Khoảng ngày chỉ hiện dưới lưới khi đang chọn hoặc đã có khoảng.
- **Mobile (`< 960px`)**: thanh điều hướng đáy 4 nút (`Lịch` / `Việc` / `+ Mới` / `Công cụ`) cùng bottom sheet thêm nhanh.
- **Chi tiết ngày**: bấm một ngày mở hộp thoại Chi tiết ngày (desktop) hoặc bottom sheet (mobile).

### 5. Lưu trữ, Chia sẻ & Offline PWA
- **Lưu cục bộ (`localStorage`)**:
  - `calendar.deadlines.v2`: danh sách deadline (tối đa 2.000 mục), tự động migrate từ `calendar.notes.v1`.
  - `calendar.tags.v1`: danh sách nhãn và màu tùy chỉnh (tối đa 60 nhãn).
  - `calendar.meta.v1`: thời điểm sao lưu gần nhất. `calendar.theme`: giao diện (`light` / `dark`, không có = Tự động).
  - **Bản sao IndexedDB** (`lich-deadline` → `kv`): mỗi lần lưu cũng ghi một bản vào IndexedDB; khi mở app, nếu bản này mới hơn localStorage (localStorage bị xóa hoặc ghi lỗi) thì tự khôi phục. App xin `navigator.storage.persist()`, hiện "Sao lưu lần cuối" trong Công cụ và nhắc sao lưu khi quá 14 ngày.
  - **Bia mộ (tombstone)**: mục bị xóa được ghi `tombs: { id: thời điểm xóa }` (giữ 180 ngày) để khi Gộp file từ máy khác, mục đã xóa không bị "hồi sinh"; bản sửa mới hơn thời điểm xóa vẫn thắng.
- **Chia sẻ chỉ xem**: mở hộp thoại trong Công cụ để chép hoặc gửi URL `#plan=` nén dữ liệu để người nhận xem toàn bộ kế hoạch mà không cần cài đặt hay chỉnh sửa.
- **Xuất ra app Lịch (`.ics`)**: xuất các deadline chưa xong thành sự kiện iCalendar (giờ Việt Nam) kèm nhắc trước 30 phút (không có giờ: nhắc 9:00 sáng hôm đó; việc `Gấp` thêm một nhắc trước 1 ngày), để app Lịch của điện thoại/máy tính nhắc giúp kể cả khi Lịch Deadline đang đóng.
- **Xuất / Nhập JSON**: xuất file `deadline-YYYY-MM-DD.json` (kèm danh sách nhãn ở chế độ thường, ẩn nhãn riêng khi đang `Xem trước bản chia sẻ`) và nhập lại theo chế độ `Gộp` hoặc `Thay thế toàn bộ` (tương thích ngược với file v1 và v2 cũ).
- **Trên điện thoại**, Xuất JSON và `.ics` mở bảng chia sẻ của hệ thống (gửi qua Zalo, AirDrop, Lưu vào Tệp) thay vì tải xuống.
- **Cài đặt**: mục "Cài thành ứng dụng" (hướng dẫn từng bước trên iPhone/iPad, hoặc hộp thoại cài của Chrome/Edge). Manifest có shortcut `Thêm deadline` / `Hôm nay` (`?action=new|today`) và `share_target` để chia sẻ văn bản/link từ app khác vào ô thêm việc (Android).
- **Giao diện Sáng / Tối / Tự động** trong Công cụ; chế độ tối dùng bảng màu "giấy đêm" đạt WCAG AA, màu nhãn tùy chỉnh được tính lại cho nền tối.
- **PWA Offline**: `manifest.webmanifest` + `sw.js` (`deadline-v30`, chiến lược network-first kèm fallback cache khi ngoại tuyến).

## Cấu trúc mã nguồn

| File | Vai trò |
| --- | --- |
| `index.html` | Cấu trúc HTML, thanh công cụ, lịch, các hộp thoại modal và Quick-Add bottom sheet |
| `styles.css` | Hệ thống thiết kế Calm Workspace, bố cục responsive và style modal/đồng hồ/nhãn |
| `logic.js` | Các hàm thuần (không chạm DOM) dùng chung cho trình duyệt (`window.DL`) và Bun/Node (`module.exports`) |
| `app.js` | Quản lý trạng thái ứng dụng, đồng bộ `localStorage`, render DOM và xử lý sự kiện |
| `sw.js` | Service Worker precache tài nguyên và hỗ trợ chạy offline |
| `manifest.webmanifest` | Cấu hình cài đặt PWA |
| `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Bộ biểu tượng ứng dụng web và iOS |
| `vercel.json`, `.vercelignore` | Cấu hình header cache cho Service Worker/PWA và loại trừ file nội bộ khi deploy Vercel |
| `PRODUCT.md`, `DESIGN.md` | Tài liệu đặc tả sản phẩm và định hướng thiết kế |

## Cách chạy cục bộ

Chạy bằng HTTP server tĩnh bất kỳ (bắt buộc nếu muốn kiểm tra Service Worker và PWA trên `localhost` / `127.0.0.1`):

```bash
python3 -m http.server 8766
```

Sau đó mở `http://localhost:8766` trên trình duyệt. (Có thể mở trực tiếp `index.html` qua `file://`, khi đó Service Worker sẽ không đăng ký.)

## Kiểm thử

Các hàm thuần trong `logic.js` có bộ test dùng `node:test` có sẵn của Node (không cần cài gói):

```bash
node --test
```

Bộ test ở `test/logic.test.js` bao phủ: xử lý ngày, làm sạch dữ liệu (`cleanItem`, `cleanV2`, giới hạn số mục), khoảng ngày (`startDate`, `spansDay`, `spanInfo`, `overlapsRange`, `replanTo`), nhãn (`tagKey`, `cleanTags`, màu hex), migrate v1 → v2, nhập JSON, quá hạn & badge đếm ngược, sắp xếp, bộ lọc Danh sách việc, gộp khi nhập, xuất `.ics` và mã hóa/giải mã link `#plan=`.

Khi sửa `index.html`, `styles.css`, `logic.js` hoặc `app.js`, nhớ tăng `CACHE` trong `sw.js` để người dùng nhận bản mới.

## Deploy lên Vercel

Ứng dụng là web tĩnh thuần (không bước build) và đã cấu hình sẵn `vercel.json` (header `no-cache` cho `/sw.js`, `Content-Type` cho `manifest.webmanifest`, header bảo mật) cùng `.vercelignore`:

1. Vào [Vercel](https://vercel.com/new) → **Import Git Repository** chọn repo `Duely`.
2. Để **Framework Preset** là `Other`, **Build Command** trống, **Output Directory** là `.` (hoặc để mặc định), rồi bấm **Deploy**.
3. Hoặc deploy qua CLI: `npx vercel --prod`.
