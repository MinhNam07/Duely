# Project memory
Cập nhật lần cuối: 2026-11-29

## Mục tiêu & người dùng
- Duely: lịch deadline cá nhân, PWA offline cho máy tính và điện thoại. Chủ lịch chỉnh sửa; người nhận link chỉ xem.
- Giao diện tiếng Việt; tuần bắt đầu Thứ Hai. Không làm lịch tuần, âm lịch, ngày lễ hay đăng nhập.

## Phạm vi hiện tại
- Lịch Tháng/Năm, dải mật độ 12 tháng, đi tới ngày, đếm/chọn khoảng ngày và tìm kiếm (`/`). Ẩn dải mật độ trong chế độ Năm.
- Kéo hoặc `Shift`+bấm để chọn khoảng; mobile vuốt để đổi kỳ và nhấn giữ để kéo chọn. Giữ ở mép để chọn xuyên tháng/năm.
- Với khoảng đã chốt thông thường, bấm vùng trống hoặc ngày ngoài khoảng chỉ bỏ chọn; bấm ngày trong khoảng mở Quick-Add điền hai mốc. Sau khi chọn lại một mốc bằng chế độ tạm, lần bấm ngày thường tiếp theo mở Chi tiết ngày.
- Tray Khoảng ngày chỉ hiện khi chọn hoặc có khoảng: kéo, `Shift`+bấm hoặc nút Chọn khoảng; bấm Từ/Đến để chọn lại một mốc, ✕/Esc để bỏ chọn. Luôn đếm sau ngày bắt đầu đến hết ngày cuối, ngày làm việc chỉ tính T2–T6 (trước: tùy chọn Tính cả hai đầu mặc định tắt; đổi ngày 2026-11-29). Quick-Add giữ một việc kéo dài hoặc mỗi ngày một việc (tối đa 60 ngày). Tổng số và quá hạn đếm một lần theo ngày chót.
- Việc có giờ 24h, nhãn, mức gấp, checklist và lặp ngày/tuần/tháng/ngày làm việc. Hoàn thành việc lặp tạo kỳ kế tiếp và giữ checklist con.
- Nhập thông minh ở cả hai form thêm: nhận diện ngày, giờ, nhãn có sẵn, gấp và chu kỳ tiếng Việt; có chip gợi ý. Nhãn ở Chi tiết ngày và Quick-Add chọn bằng chip, không có ô nhập tự do; giữ Quản lý nhãn.
- Danh sách việc hiện đủ kết quả theo bộ lọc khi đổi ngày; giữ `7 ngày tới`, `Chưa xong`, `Đã xong`, lọc nhãn và tìm kiếm. Việc quá hạn ở mục riêng, có Lên lại kế hoạch.
- Thao tác `+1 ngày` (phím `M`) tính từ hạn hiện tại, giữ độ dài khoảng. Trong thiết kế khóa đã duyệt, `+1 tuần` chỉ giữ trong Lên lại kế hoạch; bỏ nút trên dòng và phím `W` (trước: giữ nút và phím tắt; đổi ngày 2026-11-29).
- Khóa việc (đã triển khai và kiểm tra cục bộ): nút `Khóa` thay `+1 tuần` trên dòng; hiện ổ khóa cạnh tên. Chặn tick/xóa từ dòng, phím tắt và Lên lại kế hoạch; vẫn cho sửa tên, dời hạn và làm checklist. Lưu khóa cùng việc, kể cả offline và qua đồng bộ. Mở khóa yêu cầu nhập `xác nhận đã làm xong` và đúng tên việc (bỏ khoảng trắng hai đầu); Hủy/Esc không đổi trạng thái. Xác nhận chỉ mở khóa, không tự tick hay xóa.
- Đã duyệt triển khai [kế hoạch khóa việc](../docs/superpowers/plans/2026-11-29-task-lock.md), gồm lưu offline và kiểm migration SQLite bằng file tạm; không deploy hoặc chạy migration trên dữ liệu thật.
- Link `#plan=` chỉ xem, mở hộp thoại `#shareDialog` từ Công cụ. Xuất JSON v2, nhập v1/v2 (Gộp hoặc Thay thế, giữ tombstone), xuất `.ics` theo `Asia/Ho_Chi_Minh`.

## Thiết kế
- Calm Workspace, sáng/tối/tự động; dùng token và đặc tả trong `DESIGN.md`, phạm vi sản phẩm trong `PRODUCT.md`.
- Từ 960 px dùng Bento hai cột `280px | lịch`; từ 1440 px cột trái thu gọn được. Tray Khoảng ngày nằm ngay dưới lưới trong thẻ lịch. Cột phải chỉ hiện ở tab Công cụ trên mobile.
- Đã duyệt bố cục Khoảng ngày: hai ô Từ/Đến cùng kích thước, bo 12px, ngày 18px và năm ở hàng nhãn; số ngày 32px (trước: 26px; đổi ngày 2026-11-29), đơn vị 16px. Tray rộng xếp Từ/Đến, số ngày, `+ Deadline` và ✕ trên một hàng; tray hẹp giữ hai mốc cạnh nhau ở hàng trên, số ngày và thao tác ở hàng dưới. Vùng chạm tối thiểu 44px. `+ Deadline` mở Quick-Add điền sẵn hai mốc.
- Chi tiết ngày là hộp thoại `#dayDetailDialog`: modal giữa màn hình trên desktop, bottom sheet dưới 960 px.
- Dưới 960 px mở tab Lịch mặc định; dock Lịch / Việc / Mới / Công cụ và Quick-Add dạng bottom sheet.
- Đã duyệt phương án A cho lịch Tháng điện thoại: một dải tên việc dưới số ngày, cắt `…`, thêm `+N` cho việc còn lại; giữ `!N` riêng. Bản mẫu 390 px đã được người dùng xác nhận dễ nhìn hơn chấm.
- Đã duyệt [kế hoạch triển khai dải deadline](../docs/superpowers/plans/2026-11-29-mobile-deadline-strips.md): chỉ đổi lịch Tháng dưới 600 px, giữ tương tác Chi tiết ngày và màu trạng thái; kiểm app thật ở 320, 390 và 600 px.
- Hai form tạo mở một dòng qua `+ Checklist`, hỗ trợ dán nhiều bước, giữ nháp khi lỗi và gửi bằng `Ctrl/⌘+Enter`. Form sửa giữ cách nhập bước riêng.
- Kế hoạch triển khai box checklist đã duyệt: dùng chung cho Chi tiết ngày và Quick-Add; tiêu đề gắn với khung khi mở, khi đóng giữ nhãn “Checklist” không hiện số bước và không mất nháp. Bỏ bullet rỗng, giữ thao tác nhập/xóa/Hoàn tác hiện hành; giải thích giới hạn tại nút Thêm bước khi đủ 20 dòng.
- Kế hoạch trackpad laptop đã duyệt: kéo ngang hai ngón trên lưới Tháng để thấy tháng liền kề trượt theo tay; kéo hụt hoặc đảo về giữa thì trở lại, mỗi cử chỉ tối đa một tháng kể cả quán tính. Tạm tắt khi đang Chọn khoảng, không đổi cuộn dọc, pinch-zoom, vuốt mobile, nút điều hướng hay thao tác kéo khoảng qua mép. Tôn trọng thiết lập giảm chuyển động, không thêm thư viện.
- Tinh chỉnh trackpad đã duyệt: gom cập nhật vị trí theo khung hình; khi thả, thời lượng trượt theo quãng đường còn lại, không nảy. Giữ nguyên ngưỡng lật và các đường hủy.
- Đã duyệt sửa trackpad trên phần đang dở: giữ kéo theo tay, xác định hướng từ đầu lượt, phân biệt quán tính và lượt vuốt nhanh liên tiếp thay cho khóa cứng 300 ms, chuẩn bị lưới liền kề trước khung hình kéo. Giữ ngưỡng lật, một tháng mỗi lượt và các hành vi không thuộc trackpad.
- Đã duyệt: vuốt ngang chốt tháng ngay khi đủ quãng, không phụ thuộc tốc độ và không đợi quán tính; trước ngưỡng có thể kéo ngược để hủy. Rút ngắn hoạt ảnh, nhận lượt mới trong khi đang trượt, vẫn tối đa một tháng mỗi lượt. (Trước: chờ cuối lượt mới chốt, đổi ngày 2026-11-29.)
- Đã duyệt sửa nhận lượt cùng hướng khi trackpad chỉ gửi một nhịp giảm rõ rồi tăng lại qua các nhịp kế tiếp; giữ chốt theo quãng và không lật thừa vì quán tính.
- Đã duyệt sửa Chrome: nhận quãng vuốt ngang kể cả khi sự kiện wheel không thể chặn; giữ nguyên cuộn dọc và bộ lọc quán tính.
- Đã duyệt nối hoạt ảnh chốt tháng từ độ lệch kéo tính cả gói wheel vượt ngưỡng; giữ bộ nhận diện, thời điểm chốt, cuộn dọc và reduced motion.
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
- Đã duyệt cài bộ skill Superpowers từ `obra/superpowers` ở cấp người dùng OMP (`~/.omp/agent/skills/`), không cài plugin hoặc hook; không thêm skill vào repo.
- Thiết kế OMP × 9Router, chưa triển khai: áp dụng toàn bộ OMP; chặn ở cấp công cụ để `plan` chỉ điều phối, không trực tiếp sửa file hoặc chạy lệnh triển khai.
  - `plan` chỉ đọc đủ để lập kế hoạch, không có bash; giao tra cứu ngoài repo hoặc phân tích là đầu ra chính cho `research`. Builder chạy check; `deep` mặc định chỉ đọc, chỉ chạy check độc lập nếu có giới hạn ghi đã kiểm chứng.
  - Combo `research`: ưu tiên `cx/gpt-6.2-sol`, dự phòng `ag/gemini-3.8-flash` khi tuyến đầu không khả dụng.
  - `sonnet` mặc định cho việc rõ cách làm và dễ kiểm tra; giao thẳng `opus` khi có thiết kế kiến trúc, đổi hợp đồng nhiều nơi, race, phân quyền, migration hoặc rủi ro mất dữ liệu. Nếu phát hiện việc khó ngoài dự kiến, `sonnet` dừng và bàn giao để `plan` quyết định nâng tuyến.
  - Review task khó: `plan` tự phân loại và hỏi một lần khi trình kế hoạch. Nếu người dùng đồng ý, `deep` phản biện kế hoạch trước khi sửa và review bản sửa sau đó; nếu từ chối, `opus` tự review.
  - Review task dễ: nếu có rủi ro cụ thể với dữ liệu hoặc hành vi người dùng, `plan` nêu rủi ro và hỏi một lần khi trình kế hoạch. Nếu đồng ý, `deep` chỉ review bản sửa; nếu từ chối hoặc không có rủi ro cụ thể, `sonnet` tự review và chạy check.
  - Duyệt gọi `deep` không phải duyệt triển khai. Chỉ hỏi lại nếu phản hồi review làm đổi đáng kể kế hoạch đã duyệt (phạm vi, hành vi, thư viện, migration hoặc rủi ro mới); làm rõ cách triển khai hay bổ sung check trong phạm vi thì không cần hỏi lại.
  - Khi combo hết upstream khả dụng, dừng bước bị chặn và báo người dùng; chỉ cho phép dự phòng trong cùng combo, không tự đổi combo hay để `plan` làm thay. Nếu `deep` đã được duyệt nhưng không chạy được, hỏi người dùng muốn đợi hay để builder tự review.
  - Mặc định phiên chính chỉ điều phối; quyền triển khai đi theo chế độ phiên, không đi theo combo người dùng chọn.
  - Chế độ trực tiếp chỉ bật qua lối mở phiên OMP riêng. Người dùng chọn `sonnet` hoặc `opus` trước prompt đầu tiên; cả hai dùng effort `medium` (trước: `opus:high`, đổi ngày 2026-11-29), giữ `default → plan`. Quyền chỉ tồn tại trong phiên đó, không cấp từ picker hay transcript và không đổi quyền các phiên điều phối đang mở.
  - Người dùng được tự chọn và chuyển sang bất kỳ combo nào; agent không tự đổi combo của phiên. Trong phiên trực tiếp, quyền sửa file và chạy lệnh được giữ khi người dùng đổi combo; phiên điều phối vẫn bị khóa với mọi combo.
  - `deep` là agent review riêng nhưng không bắt buộc khác họ model với builder; nếu upstream trùng họ thì báo rõ và không gọi đó là review đa model.
  - Ưu tiên khóa công cụ bằng cơ chế OMP sẵn có; nếu không đủ, được đề xuất extension kèm cách kiểm tra và gỡ, nhưng phải xin duyệt riêng trước khi cài/bật. Không thay khóa kỹ thuật bằng lời nhắc.
  - `cheap` có thể làm khảo sát phụ, việc đơn giản và thao tác Git như commit/push đã được người dùng duyệt. Nếu tra cứu/phân tích là đầu ra chính, giao `research`; không bỏ qua quy tắc xin phép Git khi giao `cheap`.
  - `cheap` chỉ sửa file với thay đổi cơ học không đổi hành vi (ví dụ typo README hoặc đường dẫn tài liệu đã biết); thay đổi code, test hoặc cấu hình ảnh hưởng cách chạy giao `sonnet` nếu dễ, `opus` nếu khó.
  - Khi ảnh là đầu vào cần thiết, tự dùng `vision` để đọc ảnh và chuyển mô tả về `plan`; `vision` không triển khai. Giữ `vision` trong vòng chọn nhanh, chọn combo không cấp quyền triển khai.
  - Vòng chọn nhanh có đủ 7 combo theo thứ tự: `smol` (`cheap`) → `default` (`plan`) → `slow` (`deep`) → `sonnet` → `opus` → `research` → `vision`.
  - Không can thiệp phiên OMP đang chạy; chính sách mới áp dụng từ lần khởi chạy tiếp theo, kể cả khi mở lại transcript cũ. Người dùng tự quyết lúc đóng/mở lại từng phiên.
  - Trước khi bật toàn cục, kiểm chứng qua 9Router thật trong phiên OMP riêng và thư mục thử nghiệm: coordinator bị chặn sửa/chạy lệnh trực tiếp, builder vẫn sửa/chạy check, log xác nhận đúng combo. Trình phạm vi request thử trước khi chạy.
  - Phiên trực tiếp giữ cùng quy tắc review: tự hỏi người dùng thay cho `plan` trước khi gọi `deep`; việc khó có hai chốt review, việc dễ có rủi ro chỉ review sau sửa.
  - Báo ngắn độ khó, combo và lý do trước khi giao việc; khi kết thúc ghi combo thực tế và upstream nếu xác minh được từ 9Router, nếu không thì nói rõ chưa xác minh. Đây là thông báo, không thêm bước duyệt tuyến builder.
  - Chính sách định tuyến và quyền OMP toàn cục ưu tiên hơn quy tắc repo: repo không được mở quyền phiên điều phối, đổi mapping đã chốt hay tự gọi `deep` khi chưa được duyệt. Nếu mâu thuẫn, báo rõ; phiên trực tiếp riêng vẫn là cách người dùng chủ động triển khai.
  - Đã chọn thử cơ chế khóa sẵn có trước; chỉ áp dụng nếu chứng minh được mặc định toàn cục, quyền builder và quyền phiên trực tiếp tách biệt. Nếu không đạt, trình phương án extension riêng để duyệt.
  - Đã duyệt triển khai A–E theo kế hoạch và các cổng nghiệm thu. Tiếp tục điều phối/phân tích bằng `nine/plan`, triển khai bằng `nine/sonnet`, review bằng `nine/opus` (trước: dùng `nine/opus` cho cả triển khai và review; đổi ngày 2026-11-29). Review A, B, C trước khi sang bước kế tiếp. Giữ điều kiện fixture, kiểm chứng live và không sửa cấu hình đang được tiến trình theo dõi.
  - C10 upstream trên checkout OMP 19.2.1 cô lập: đã duyệt setup Bun/dependency và baseline. Dùng `nine/plan` chốt kế hoạch rồi `nine/opus` review; nếu Opus thấy ổn thì triển khai, không hỏi lại người dùng về duyệt kỹ thuật C10 (đổi ngày 2026-11-29). Không mở rộng sang cài bản sửa, gửi issue, thay đổi hệ thống dùng chung hay bỏ cổng D5/E.
  - Đã duyệt bổ sung tài liệu: khảo sát phụ của `cheap` chỉ dùng lệnh không đổi trạng thái; yêu cầu khác phải qua phân loại và duyệt. Lỗi chung của 9Router không được gọi là hết upstream nếu chưa có tín hiệu xác nhận.
  - Giữ role `tiny` trên `nine/cheap:medium`, không dùng model tiny cục bộ (trước: `nine/cheap:low`, đổi ngày 2026-11-29). Cổng dispatch chấp nhận đúng một POST nhãn `cheap` không tool khớp `titleSessionId`; mọi POST `cheap` ngoài nhãn trong ca builder là FAIL. Lượt thực thi vẫn phải đi đúng combo của builder.
  - Đã duyệt thực hiện [phương án OMP managed-lite](../tasks/OMP-9ROUTER-PHUONG-AN-RUT-GON.md), thay cơ chế C10 cũ (2026-11-29). Lưu diff và artifact trước, cho phép commit local trên `c10-archive` và `managed-lite`, không push. Coordinator bỏ `wait` và không spawn reviewer; người dùng mở phiên đọc qua `omp-review` trên `nine/deep:medium` (trước: `high`, đổi ngày 2026-11-29), không thêm slash command. Restore managed chỉ mở lại cha, không tự chạy child. Không đụng cấu hình thật, router thật hay launcher hệ thống trước cổng D5/rollout được duyệt riêng.
  - Managed-lite Bước 2: mock loopback, `--offline`, HOME và dữ liệu giả riêng; không `sandbox-exec` hay egress probe (để Bước 4). Lưu nguyên stdout/stderr fixture và đọc lỗi trước khi sửa harness; dùng Bun trong `~/omp-work/tools/`. Người dùng ghi nhận `spawns: []` parse thành `undefined` (`*`); kiểm child không spawn tiếp khi `maxRecursionDepth=1`. Ca cha gọi `task(agent:"reviewer")` phải bị từ chối và có 0 POST `deep`; nếu lọt, ghi lỗ hổng cho P7.
  - Bước 3 theo thứ tự P3 → P2 → P7 → P1 → P4 → P5 → P6 → P8; mỗi patch một commit local, một bộ test; tổng tối đa 300 dòng và 10 file nguồn (launcher P7 không tính source). P3 thu nhỏ: preflight managed chỉ cho năm role coordinator và từ chối agent nguồn project/plugin, trước ID/nhãn/dispatch; không sửa `agent/src/tool-arguments.ts`. Giữ `task.disabledAgents` gồm `task`, `reviewer`, `opus-reviewer`, `security-reviewer`, `init`; P2 bỏ `wait` khỏi roster builder managed (đổi P3 ngày 2026-11-29).
  - P3: giữ `spawns` danh sách; không kiểm trước normalization. Thiếu `agent` được resolve mặc định nếu thuộc allowlist, nếu không thì bị từ chối; preflight là biên chặn, `spawns` chỉ lớp phụ. Test cả `spawns` danh sách và `*`; không giả định frontmatter `default.md` đã áp vào session cha. Đã chấp nhận dự toán 10 file (2026-11-29).
  - Tất cả model dùng thinking/effort `medium`, gồm `opus-builder` → `nine/opus:medium`, `reviewer` → `nine/deep:medium` và các role nhãn `cheap` (trước: các mức `low`/`high`, đổi ngày 2026-11-29). Không tự động gọi reviewer khi chưa hỏi và được người dùng đồng ý.
  - Catalog thật hiện không có `research`, router chưa có combo tương ứng; phiên hiện tại dùng `deep-analyst` → `nine/sonnet:medium`, không tạo combo. Catalog chỉ có ID nên phát sinh POST dò capability; pin capability thuộc checkpoint 1 Bước 6, trước mắt chỉ chuẩn bị diff `models.yml` để duyệt, không ghi cấu hình thật.

## Tiêu chí "xong"
- Hành vi người dùng yêu cầu chạy đúng và đã kiểm tra hẹp; không gây hồi quy cho dữ liệu, nháp hay luồng đang dùng. Điểm critique không phải tiêu chí nghiệm thu.

## Việc đang dở / bước tiếp theo
- Làm trực tiếp trên `main`; không push, deploy hay đổi backend nếu chưa được yêu cầu.
- iCal subscription (`/api/feed/*.ics`) là hướng đã chốt, chưa ghi nhận triển khai. Kiểm tra trên điện thoại thật khi có bản HTTPS.
