# OMP × 9Router — tổng hợp tiến độ và việc còn lại

Ngày: 2026-11-29 · OMP v19.2.1 · Phạm vi: **toàn cục OMP** (không riêng Duely)

Tài liệu gốc:
- Thiết kế đã duyệt: `/Users/henrynguyen/.omp/agent/sessions/-Duely/2026-11-28T18-14-09-114Z_01a2235d-55da-700d-8d7f-d45f49e3a22f/local/omp-9router-design.md`
- Kiểm kê hiện trạng: cùng thư mục, `omp-9router-review.md`
- Brief kết quả thử native: `/private/var/folders/41/6_42wqm52870vzm767k7676c0000gn/T/omp-routing.7EZtEWZI/omp-9router-brief-for-claude.md` (thư mục tạm, có thể bị dọn)

---

## 1. Đã làm

### 1.1 Duyệt bản thiết kế
Ba vòng review; bản cuối đạt. Các điểm đã thêm: ranh giới đọc `plan`/`research`, phiên điều phối không có `bash`, `deep` mặc định chỉ đọc, `cheap` chỉ chạy lệnh không đổi trạng thái khi lấy thông tin, push cần duyệt riêng, phân biệt hết tuyến / timeout / lỗi request / lỗi chung, phép thử `--restore`, tiêu chí hoàn tác.

### 1.2 Tra mã nguồn OMP (đọc từ binary đã cài, mã đã nén)

**Request sinh nhãn task tới `cheap`**
- Caller trong `task/executor`: chạy khi `!description && modelRegistry && settings && task text`. **Không có setting tắt.** `description` chỉ có sẵn ở đường `eval`.
- `utils/title-generator.ts` (`generateSessionTitle`) chỉ xét ứng viên đầu tiên theo thứ tự `tiny → commit → smol`. Nếu ứng viên đó là `local-inference` thì sinh nhãn trên máy, **không có online fallback**.
- `tiny` mặc định trỏ về `smol`. `--no-title`, `PI_NO_TITLE`, `title.*`, `--offline`/`models.offline` không chặn nhánh này.

**Probe reasoning (7 POST/alias, 66 khi mock từ chối)**
- `packages/ai/src/thinking-probe.ts` chỉ chạy khi model có `thinking.unverified`.
- Catalog gắn `unverified: true` cho model `openai-completions` không khai báo `reasoning` + `thinking.efforts`. `models.yml` hiện chỉ có `id` cho các alias `nine/*`, nên mọi alias đều bị gắn cờ.
- Ba cách: (a) **khai báo sẵn** capability thì không probe; (b) **cache** kết quả học được, khóa theo provider/api/baseUrl/model id, mất khi `HOME`/DB mới; (c) `reasoning: false` thì không probe nhưng tắt reasoning.

### 1.3 Thử `tiny` cục bộ rồi đã hoàn tác (QUYẾT ĐỊNH: giữ nhãn task trên `cheap`)
- Đã thử: tải `lfm2.5-230m` và đặt `tiny: local/lfm2.5-230m`. Phép thử thật qua 9Router (log `~/.omp/logs/omp.2026-11-29.43272.log`, 9Router `usageHistory` từ 20:30:48Z) cho thấy lượt dispatch chỉ có upstream của `plan` (`cx/gpt-6.2-sol` ×5) và `sonnet` (`cx/gpt-6.1-terra` ×4); `cheap` ×0.
- **Người dùng quyết định không dùng `tiny` cục bộ.** Đã hoàn tác:
  - `~/.omp/agent/config.yml` trả về `tiny: nine/cheap:low`; file giống hệt bản sao lưu `config.yml.bak.20261129-032817`; `omp config get modelRoles` xác nhận.
  - Đã xóa `~/.omp/agent/cache/tiny-models/` (214 MB).
- Hệ quả: mỗi lần dispatch `task` có **một request sinh nhãn tới `nine/cheap`**, không có tool, `maxTokens` 1024, không phải lượt thực thi hay fallback của builder. **Đây là lưu lượng được chấp nhận.**

### 1.4 Cổng routing đã nới
Cổng cũ ("lượt dispatch chỉ có request tới tuyến builder") được thay bằng:
- Lượt **thực thi** của builder chỉ đi đúng tuyến builder.
- Được phép có thêm **đúng một** request sinh nhãn tới `cheap`, nhận biết qua log OMP `title-generator: request` với `titleSessionId` bằng ID task, và request không quảng bá tool.
- Request sinh nhãn **không** được tính là vi phạm routing, fallback, hay `plan` làm thay. Mọi request `cheap` khác trong lượt dispatch vẫn là FAIL.

**Giới hạn còn lại:** 9Router chỉ ghi upstream, không ghi combo hay phiên OMP. Để tách request sinh nhãn khỏi việc khảo sát phụ thật của `cheap`, phải đối chiếu theo thời điểm với log OMP. Probe reasoning chưa được chứng minh gì (lần thử không thấy probe, có thể do cache).

---

## 2. Hiện trạng cấu hình còn lệch thiết kế

`~/.omp/agent/config.yml`:
```yaml
modelRoles:
  smol: nine/cheap:low
  commit: nine/cheap:low        # sinh commit message vẫn đi cheap
  tiny: nine/cheap:low          # giữ nguyên: nhãn task đi cheap (đã chấp nhận)
  slow: nine/deep:high
  default: nine/plan:medium
  plan: nine/plan:medium
  memory: nine/cheap:low        # memory.backend: "off" nên không dùng
  task: nine/plan:medium
  vision: nine/vision
task:
  agentModelOverrides:
    scout / sonic: nine/cheap:low
    sonnet-builder: nine/sonnet:medium
    opus-builder: nine/deep:high     # thiết kế: nine/opus:high
    opus-reviewer: nine/opus:high    # thiết kế: nine/deep:high
    reviewer: nine/opus:high         # thiết kế: nine/deep:high
    security-reviewer: nine/opus:high # thiết kế: nine/deep:high
```
9Router combo hiện có: `plan`, `opus`, `sonnet`, `cheap`, `deep`, `vision`. **Chưa có `research`.**

---

## 3. Còn cần làm

Mỗi mục cần kế hoạch và duyệt riêng trước khi sửa.

### A. Lưu lượng phụ
1. **Pin capability trong `models.yml`** cho từng alias `nine/*` (`reasoning: true`, `thinking.efforts`, `compat.thinkingFormat: openai`, `compat.supportsReasoningEffort: true`). `vision` có thể cân nhắc `reasoning: false`. Danh sách `efforts` phải khớp với những gì upstream thật chấp nhận. Rủi ro: sai schema thì OMP tắt **toàn bộ** provider tùy biến, kể cả `nine`. Phép thử: `HOME` mới, mock trả `400` cho probe, kết quả phải là 0 POST probe, không có `Learned thinking capability`, request chính vẫn mang `reasoning_effort`.
2. ~~Phép thử model cục bộ lỗi~~: bỏ, vì không dùng `tiny` cục bộ. Thay bằng: nghiệm thu theo cổng đã nới ở mục 1.4, tức đúng một request sinh nhãn tới `cheap` cho mỗi lần dispatch, có log `title-generator` khớp ID task. **Không** đổi role `tiny`/`commit`/`smol` hay cài model cục bộ để loại request này.

### B. Mapping và vòng chọn
3. Đảo tuyến: `opus-builder` sang `nine/opus:high`; `opus-reviewer`, `reviewer`, `security-reviewer` sang `nine/deep:high`.
4. Tạo combo `research` trên 9Router dùng chung (`cx/gpt-6.2-sol` → `ag/gemini-3.8-flash`), phạm vi tối thiểu, có cách hoàn tác riêng; khai báo alias trong `models.yml`; `deep-analyst` sang `nine/research:medium`.
5. Thêm role `sonnet`, `opus`, `research` và `cycleOrder: [smol, default, slow, sonnet, opus, research, vision]`, kiểm tra ở cả hai chế độ.

### C. Khóa phiên điều phối
6. Allowlist cha: `read,grep,glob,task,wait,todo,ask`. `--mode rpc` lỗi với `ask`; `rpc-ui` cần overlay `dev.autoqa: false` để bỏ `report_issue`. Còn phải xác định allowlist hoạt động ra sao ở TUI tương tác, là chế độ thực sự dùng.
7. Đường khởi chạy mặc định: khóa phải áp dụng khi gõ `omp` bình thường, khi `--resume`/`--restore`, và mọi lối mở khác (kể cả Tern nếu dùng). Dùng cờ trong một lần chạy không chứng minh được khóa mặc định. Ứng viên: launcher bọc `omp` cộng lệnh `omp-direct`, `--profile` và `--config`; không cái nào trong số này tự tạo ranh giới quyền.
8. Setting `task.*` cho phiên cha: `perCallModel: off`, `disabledAgents: [task]`, `maxRecursionDepth: 1`. Chưa chứng minh đủ chặn đường gián tiếp.
9. Admission: reviewer `deep` chỉ được dispatch sau khi duyệt thật qua `ask`; từ chối agent ngoài danh sách, `model` truyền theo từng lần gọi, nested spawn, project shadowing; áp lại khi restore. `eval` phải vắng khỏi allowlist cha.
10. Nếu cơ chế native không đạt: trình phương án launcher/hook/extension riêng (chặn ở đâu, kiểm tra thế nào, gỡ thế nào). **Chưa được cài.**

### D. Cổng kiểm chứng còn mở (theo brief)
11. Picker, `cycle_model`, Ctrl+P đủ bảy mục; đổi model không đổi quyền; model không tự `set_model` được.
12. `--resume` transcript điều phối lẫn transcript trực tiếp; `--restore` nối đúng child, cha vẫn bị khóa.
13. `opus-builder`, các agent chỉ đọc, và negative dispatch reviewer trước khi duyệt / sau khi từ chối / qua restore.
14. Lỗi: `503`, hết tuyến, `400` context, treo SSE. Không retry, không đổi combo, không để cha làm thay.
15. Đối chiếu log 9Router. Giới hạn: lịch sử chỉ có upstream, không có combo. Cần cách gắn request với phiên, hoặc chạy thử khi không có phiên OMP nào khác.

### E. Rollout
16. Sao lưu `config.yml`, `models.yml` và DB/combos 9Router trước mỗi bước; nêu file/setting cụ thể và lệnh hoàn tác.
17. Không ghi vào cấu hình trong lúc có tiến trình OMP đang mở, vì OMP hot-reload role/override.

---

## 4. Prompt cho OMP viết kế hoạch kỹ thuật

```text
Bạn đang ở phiên điều phối. Nhiệm vụ: VIẾT KẾ HOẠCH KỸ THUẬT, KHÔNG triển khai.
Không sửa file cấu hình, không tạo combo 9Router, không cài hook/extension, không gửi request thử. Chỉ đọc và viết kế hoạch.

Đọc trước:
1. Thiết kế đã duyệt: /Users/henrynguyen/.omp/agent/sessions/-Duely/2026-11-28T18-14-09-114Z_01a2235d-55da-700d-8d7f-d45f49e3a22f/local/omp-9router-design.md
2. Tổng hợp tiến độ: /Users/henrynguyen/Duely/tasks/OMP-9ROUTER-TONG-HOP-2026-11-29.md
3. Cấu hình hiện tại (chỉ đọc, không in ra apiKey): ~/.omp/agent/config.yml, ~/.omp/agent/models.yml

Bối cảnh đã chốt, không bàn lại:
- Nhãn task giữ trên cheap (tiny: nine/cheap:low). Mỗi lần dispatch task có đúng một request sinh nhãn không tool tới cheap; đây là lưu lượng được chấp nhận theo cổng đã nới ở mục 1.4. Không đề xuất tiny cục bộ hay đổi role để loại request này.
- Probe reasoning chỉ chạy khi model có thinking.unverified; khai báo reasoning + thinking.efforts trong models.yml thì không probe.
- Khóa phải là khóa kỹ thuật ở cấp công cụ, không dựa vào prompt.

Yêu cầu kế hoạch, theo đúng các nhóm A–E ở mục 3 của file tổng hợp:
- Mỗi bước nêu: file hoặc setting cụ thể, giá trị trước/sau, lệnh sao lưu, lệnh hoàn tác, phép thử nghiệm thu và kết quả cần thấy.
- Sắp xếp theo rủi ro tăng dần. Bước nào có thể làm mất provider nine (ví dụ sai schema models.yml) phải có phép kiểm tra ngay sau khi sửa.
- Tách rõ bước nào chạy trên fixture cô lập (HOME/agent dir/session riêng, mock loopback 127.0.0.1) và bước nào cần request thật qua 9Router; bước cần request thật phải nêu phạm vi tối thiểu để xin duyệt.
- Nhóm C (khóa phiên điều phối): đánh giá từng ứng viên native trước (--tools trong TUI tương tác, task.*, --profile/--config/launcher). Chỉ khi native không đạt mới trình phương án hook/extension, ghi rõ chặn ở đâu, kiểm tra thế nào, gỡ thế nào. Nêu cách xử lý việc `eval` và các tool có thể ghi/chạy lệnh gián tiếp.
- Nêu cách đối chiếu request trên 9Router khi lịch sử chỉ có upstream, không có tên combo.
- Đánh dấu điều gì chưa xác minh là "chưa xác minh". Không suy họ model từ tên combo.
- Mỗi nhóm ghi độ khó (dễ/khó), builder dự kiến (sonnet/opus), và có đề nghị gọi deep review không, kèm lý do, theo bảng review trong thiết kế.

Đầu ra: một file kế hoạch Markdown đặt cạnh file thiết kế (local://omp-9router-plan.md). Kết thúc bằng danh sách các quyết định tôi cần duyệt, mỗi quyết định một dòng.
```
