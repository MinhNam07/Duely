# Lịch âm và ngày lễ Việt Nam trên lịch Duely

## Vì sao làm
Chủ app mở Duely hằng ngày để xem lịch. Họ muốn biết ngay hôm nay là ngày mấy âm lịch, ngày nào là lễ, ngày nào được nghỉ, kể cả ngày không có deadline. Nhờ vậy, khi đặt deadline họ thấy ngay nó có rơi vào kỳ nghỉ Tết hay ngày lễ không.

Dòng "Still out of scope unless re-requested: lunar calendar, public holidays" trong `PRODUCT.md` giờ đã được yêu cầu lại, nên phải cập nhật.

## Mục tiêu
- Mọi ô của lịch Tháng đều hiện ngày âm.
- Ngày nghỉ lễ được tô nền cả ô và ghi tên lễ ở đáy ô.
- Ngày kỷ niệm không nghỉ ghi tên lễ bằng chữ xám ở đáy ô, không tô nền.
- Hộp thoại Chi tiết ngày hiện ngày âm đầy đủ và một câu giới thiệu ngắn về lễ.
- Lịch Năm tô nền những ngày nghỉ.
- Dữ liệu ngày nghỉ bám theo thông báo lịch nghỉ hằng năm của Bộ Nội vụ (khối công chức), nhập sẵn cho từng năm.

## Không làm (lần này)
- Không cho người dùng tự chỉnh ngày nghỉ trong app. Có thể làm sau, đặt chồng lên bảng dữ liệu này.
- Không đưa ngày lễ vào file `.ics`, Xuất/Nhập JSON, đồng bộ hay link chia sẻ. Ngày lễ được tính ngay trên máy, không phải dữ liệu của người dùng.
- Không cảnh báo "ngày nghỉ" trong hộp Lên lại kế hoạch hay Quick-Add.
- Không có can chi ngày hay giờ hoàng đạo. Chỉ ghi năm can chi trong câu ngày âm đầy đủ.
- Không làm lịch nghỉ riêng của doanh nghiệp hay học sinh.

## Điều cấm (làm xong mà vẫn coi là hỏng)
- Ngày âm sai so với lịch Việt Nam. Ví dụ quen thuộc: lấy theo lịch Trung Quốc (UTC+8) nên lệch đúng một ngày, như Tết 2007 hay 2030.
- Chữ ngày âm hay tên lễ đè lên deadline, hoặc chiếm mất chỗ của deadline trong ô.
- Màu lễ trùng với màu nhãn deadline, trạng thái quá hạn, nền ngày đang chọn hoặc nền khoảng ngày.
- App cần mạng mới hiện được ngày âm hay ngày lễ.
- Chữ nhỏ hơn 11px.

## Ràng buộc
- PWA chạy offline, không thêm thư viện. Ngày âm tính ngay trên máy theo múi giờ +7. Thuật toán dùng sẵn là của Hồ Ngọc Đức, đã kiểm thử: mùng 1 Tết 2027 ra 6/2/2027.
- Ngày được lưu dạng key chuỗi `YYYY-MM-DD` (`shared/logic.ts`). Các hàm mới nhận và trả về đúng dạng này.
- Có chế độ sáng và tối, nên màu mới cần có biến CSS cho cả hai.
- Ô ngày ở lịch Tháng đã chật: tối đa 3 dòng deadline, ẩn nhãn `Gấp` dưới 150px, dưới 600px thì có dải deadline (`2026-11-29-mobile-deadline-strips-design.md`).

## Phương án đã cân nhắc
**Hiển thị trên ô** (người dùng đã xem bản mẫu tháng 2/2027):
- A: lễ là một dòng nhãn riêng đứng trên deadline. Không chọn, vì chiếm chỗ của deadline.
- **B (đã chọn):** ngày nghỉ được tô nền cả ô (màu san hô, xem phần Màu lễ), tên lễ nằm ở đáy ô. Ngày âm ghi ở góc phải trên, ngang hàng với số ngày.
- C: tên lễ ngắn đặt cạnh số ngày, ngày âm chỉ hiện ở mùng 1 và rằm. Không chọn, vì thiếu thông tin hằng ngày.

**Nguồn dữ liệu ngày nghỉ:**
- **1 (đã chọn):** bảng từng năm nằm sẵn trong code. Mỗi năm thêm một khối dữ liệu sau khi Bộ Nội vụ công bố, thường trước 30/9 hoặc vào tháng 10.
- 2: người dùng tự chỉnh trong app. Để sau, vì phải làm thêm màn cài đặt và đưa dữ liệu qua đồng bộ.
- Không chọn lấy từ dịch vụ ngày lễ trên mạng, vì cần mạng và thường thiếu các ngày nghỉ bù của Việt Nam.

## Những gì đã quyết
### Ô ngày, lịch Tháng
- Số dương ở bên trái, ngày âm ở bên phải trong `.c-head`. Nút `+` và dấu `!N` vẫn giữ.
- Cách ghi ngày âm:
  - Ngày thường chỉ ghi số, ví dụ `29`.
  - Mùng 1 ghi `ngày/tháng`, ví dụ `1/1`. Tháng nhuận có thêm chữ "N", ví dụ `1/4N`.
  - Mùng 1 và rằm (15) được tô màu nhấn của lễ, chữ đậm.
- **Ngày nghỉ:** tô nền cam nhạt cả ô, số dương màu cam, tên lễ màu cam ở đáy ô.
- **Ngày kỷ niệm:** tên lễ chữ xám ở đáy ô, không tô nền.
- **Ngày làm bù:** chữ xám "Làm bù" ở đáy ô, ví dụ thứ Bảy 10/1/2026 và 22/8/2026.
- Ngày có nhiều tên (nghỉ và kỷ niệm trùng nhau) chỉ hiện một tên. Tên ngày nghỉ được ưu tiên. Danh sách đầy đủ nằm trong Chi tiết ngày.
- Thứ tự ưu tiên khi trùng trạng thái: nền ngày đang chọn, nền khoảng ngày và vòng hôm nay vẫn đè lên nền lễ. Tên lễ ở đáy ô vẫn phải đọc được.
- Ô thuộc tháng khác (`.other`) vẫn hiện ngày âm và lễ, chỉ nhạt đi như phần còn lại của ô.
- Điện thoại (dưới 600px): vẫn hiện ngày âm. Tên lễ dùng bản ngắn (`short`, ví dụ "Mùng 1"). Nếu ô quá chật thì ẩn tên, chỉ giữ nền.
- *(Claude quyết)* Hàng trên của ô trên điện thoại rộng khoảng 50px, nên khi chật thì bớt theo thứ tự sau:
  1. Ngày âm bỏ chữ "N" của tháng nhuận. Chữ này vẫn có trong Chi tiết ngày và `aria-label`.
  2. Dấu `!N` thu gọn còn `!`.
  3. Nếu vẫn không đủ chỗ thì ngày âm xuống dòng thứ hai, nằm cạnh tên lễ ở đáy ô, không đẩy dải deadline xuống.

  Kiểm tra ở các khổ 360px, 375px và 390px.
- `aria-label` của ô thêm ngày âm và tên lễ, ví dụ "…, mùng 1 tháng Giêng, Tết Nguyên Đán, ngày nghỉ".

### Màu lễ
Người dùng đã chọn **A2, màu san hô**, sau khi xem bản mẫu đặt cạnh việc `Gấp`, nhãn "Tài chính", việc quá hạn, ô hôm nay và ô đang chọn. Không chọn cam như bản mẫu đầu, vì nền cam gần như trùng với `--urg-wash`.

Mã màu:
- Chế độ sáng: `--hol #B5402A`, `--hol-wash #FFEDE8`. Chữ trên nền đạt tương phản 4.97:1.
- Chế độ tối: `--hol #F08C76`, `--hol-wash #3A211C`. Chữ trên nền đạt 6.16:1.

Trong ô ngày nghỉ, ngày âm thường dùng màu `--muted` thay cho `--faint`, để đủ tương phản 4.5:1 trên nền lễ. Mùng 1 và rằm vẫn dùng màu `--hol`.

Ô hôm nay vẫn giữ số trên nền đỏ đặc, chữ trắng. Ô đang chọn vẫn giữ viền xanh, nằm đè lên nền lễ.

Ghi các màu này vào `DESIGN.md`.

### Chi tiết ngày (`#dayDetailDialog`)
Dưới tiêu đề có thêm một dòng ngày âm đầy đủ, ví dụ "Mùng 1 tháng Giêng năm Đinh Mùi". Nếu ngày đó có lễ thì liệt kê tên lễ, kèm một câu giới thiệu ngắn và nhãn "Ngày nghỉ" hoặc "Ngày kỷ niệm".

### Lịch Năm
Ngày nghỉ được tô nền cam nhạt trên `.ycell`. Không ghi ngày âm, không ghi tên lễ, chỉ đưa vào `aria-label` và `title`.

### Danh sách ngày lễ
Mỗi lễ có tên đầy đủ, tên ngắn, một câu giới thiệu, và cờ cho biết là ngày nghỉ hay ngày kỷ niệm.

**Cố định theo lịch dương:**
- 1/1: Tết Dương lịch (nghỉ)
- 3/2: Thành lập Đảng
- 14/2: Lễ tình nhân
- 8/3: Quốc tế Phụ nữ
- 26/3: Thành lập Đoàn
- 30/4: Giải phóng miền Nam (nghỉ)
- 1/5: Quốc tế Lao động (nghỉ)
- 1/6: Quốc tế Thiếu nhi
- 27/7: Thương binh Liệt sĩ, từ 2027 là "Ngày Tổ quốc tri ân" và là ngày nghỉ
- 2/9: Quốc khánh (nghỉ)
- 20/10: Phụ nữ Việt Nam
- 20/11: Nhà giáo Việt Nam
- 24/11: Ngày Văn hoá Việt Nam (nghỉ từ 2026)
- 22/12: Quân đội Nhân dân
- 24/12: Giáng sinh

**Theo lịch âm:**
- Giao thừa: ngày cuối tháng Chạp, có thể là 29 hoặc 30 (nghỉ)
- Mùng 1 đến mùng 3 Tết (nghỉ)
- 15/1: Rằm tháng Giêng
- 10/3: Giỗ Tổ Hùng Vương (nghỉ)
- 15/4: Phật đản
- 5/5: Tết Đoan Ngọ
- 15/7: Vu Lan
- 15/8: Tết Trung Thu
- 23/12: Ông Công ông Táo

**Bảng từng năm** ghi lịch nghỉ thực tế (nghỉ thêm, nghỉ bù, làm bù) theo thông báo của Bộ Nội vụ. Bảng ghi đè lên các cờ nghỉ ở trên. Những ngày nghỉ thêm, như 28 Tết hay mùng 4 và 5 Tết, ghi tên theo kỳ nghỉ, ví dụ "Nghỉ Tết" hoặc "Nghỉ Quốc khánh".
- **2026:**
  - Tết Dương lịch: nghỉ 1–4/1, làm bù thứ Bảy 10/1.
  - Tết: nghỉ 14–22/2.
  - Quốc khánh: nghỉ 29/8–2/9, làm bù thứ Bảy 22/8.
  - 24/11: nghỉ 1 ngày.
  - Giỗ Tổ (26/4, Chủ nhật) và 30/4–1/5: báo chí chưa đủ nguồn chính thức, người làm phải tra lại.
- **2027:**
  - Tết: nghỉ 4–10/2 (theo thông báo 11483/TB-BNV).
  - Quốc khánh: nghỉ 2–5/9.
  - Các dịp còn lại: tra theo thông báo chính thức.
- **Năm chưa có trong bảng:** chỉ tô những ngày luật ấn định chắc chắn, gồm các ngày có cờ nghỉ ở danh sách trên. Không tự đoán ngày nghỉ bù.
- *(Claude quyết)* **Năm chỉ có một phần dữ liệu:** bảng được ghi đè theo từng dịp, không theo cả năm. Dịp nào có trong bảng thì dùng lịch trong bảng. Dịp nào chưa có thì dùng cờ nghỉ mặc định của dịp đó. Như vậy dữ liệu của mỗi năm là danh sách các dịp có lịch riêng, không phải danh sách đầy đủ cả năm.
- *(Claude quyết)* Dịp nào chưa tra được thông báo chính thức thì chỉ tô ngày luật ấn định, không thêm ngày nghỉ bù. Không chờ đủ dữ liệu mới phát hành. Người làm vẫn phải tra thông báo năm 2026 cho Giỗ Tổ và 30/4–1/5, rồi ghi số văn bản làm nguồn bên cạnh mỗi khối dữ liệu.

## Phần để người làm tự quyết
- Đặt file ở đâu. Gợi ý:
  - `shared/lunar.ts`: chuyển dương sang âm, trả về `{ day, month, year, leap }` và tên năm can chi.
  - `shared/holidays-vn.ts`: danh sách lễ, bảng từng năm, và hàm `holidaysOf(key)` trả về danh sách lễ của ngày đó (đã sắp xếp, ngày nghỉ đứng trước).
  - Hai file này thuần logic để viết test.
- Có cache kết quả theo tháng hay không. Lịch Năm vẽ 365 ô một lần, và lịch Tháng còn vẽ sẵn các trang bên cạnh khi vuốt.
- Tên biến CSS, nếu muốn khác với `--hol` và `--hol-wash`.
- Câu chữ của từng lời giới thiệu lễ: một câu, trung tính.
- Test, ít nhất phải có:
  - Ngày âm của các mốc đã biết: Tết 2026 là 17/2, Tết 2027 là 6/2. Tết 2007 là 17/2 và Tết 2030 là 2/2; cả hai năm này lịch Trung Quốc đều ra muộn hơn một ngày. Thêm 23/6/2028, là mùng 1 tháng 5 nhuận (`1/5N`).
  - Giao thừa rơi vào 29 khi tháng Chạp thiếu: 5/2/2027.
  - Bảng năm 2027 ghi đè đúng.
  - Năm không có trong bảng thì quay về các ngày luật ấn định.
- Cập nhật `PRODUCT.md` (bỏ dòng "out of scope", thêm mô tả tính năng), `DESIGN.md` (thêm màu lễ) và `README.md` nếu README có liệt kê tính năng.
- Thêm `.superpowers/` vào `.gitignore`.
