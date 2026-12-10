> **Đã chuyển:** bản đang dùng nằm ở repo `~/omp-managed` (`managed/docs/PHUONG-AN-RUT-GON.md`, GitHub riêng tư `MinhNam07/omp-managed`). File này chỉ còn để tham khảo, không cập nhật nữa.

# OMP 19.2.1 × 9Router — phương án rút gọn và chỉ dẫn thực thi

Ngày: 2026-11-29. Thay hướng triển khai C10 trong [tài liệu trạng thái](OMP-9ROUTER-VAN-DE-VA-VIEC-CAN-LAM.md). Phần chẩn đoán ở đó vẫn đúng, nhưng phần cơ chế thì tài liệu này thay thế: reviewer consent qua TTY/ACK, Cursor `local-canonical`, backend đọc không ghi, strict-writer recovery.

Tài liệu này viết cho **coordinator OMP** đọc và làm theo. Mỗi bước ghi rõ ai làm, combo nào, đầu vào, đầu ra và điều kiện qua bước. Bước chưa đạt thì không làm bước sau.

---

## 0. Mô hình đe dọa (đã chốt, không mở rộng)

Bảo vệ khỏi:
1. **Model nhầm hoặc bị prompt injection** gọi tool ngoài roster của role: cha ghi file, analyst chạy shell, builder tự đổi model.
2. **Chi phí:** combo đắt (`deep`, `opus`) bị gọi tự động hoặc lặp.
3. **Định tuyến sai:** role chạy nhầm combo hoặc effort.

**Không** bảo vệ khỏi: tiến trình local cùng quyền OS, frame TTY giả, cache hoặc WAL do tool đọc tạo ra, POST đã gửi trước khi hủy. Phần nào cần bảo đảm thật thì giao cho **biên OS** (§3 bước 4), không viết thêm cơ chế kiểm trong tiến trình.

Đề xuất nào yêu cầu cơ chế ngoài mô hình này thì **dừng và hỏi người dùng**, không tự mở rộng phạm vi.

---

## 1. Roster và combo

| Agent | Combo:effort | Tool | Được spawn | Ai được gọi |
|---|---|---|---|---|
| `default`/`plan` (cha, coordinator) | `nine/plan:medium` | `read, grep, glob, task, todo, ask` | `sonnet-builder, opus-builder, deep-analyst, scout, sonic` | người dùng |
| `sonnet-builder` | `nine/sonnet:medium` | `read, grep, glob, edit, write, bash` | không | coordinator |
| `opus-builder` | `nine/opus:medium` | `read, grep, glob, edit, write, bash` | không | coordinator, chỉ việc HARD |
| `deep-analyst` | `nine/research:medium` | `read, grep, glob` | không | coordinator |
| `scout`, `sonic` | `nine/cheap:medium` | `read, grep, glob` | không | coordinator |
| `reviewer`, `opus-reviewer`, `security-reviewer` | `nine/deep:medium` | `read, grep, glob` | không | **chỉ người dùng**, qua launcher `omp-review` |
| `tiny`, `commit`, `smol` (nhãn, tiêu đề) | `nine/cheap:medium` | không | không | runtime |

Quy tắc cứng:
- Coordinator **không có** `edit, write, bash, wait` và không spawn reviewer.
- Không ai được truyền `model`, `effort` hoặc `tools` trong tham số `task`. Combo chỉ đến từ roster.
- Khi provider hoặc model không thuộc `nine/*`, managed **từ chối tạo session**.
- `omp-direct` (người dùng tự triển khai): chọn `sonnet/medium` hoặc `opus/medium` trước prompt, dùng tool builder và không được spawn reviewer tự động.

### Luồng điều phối chuẩn

```
người dùng ──prompt──▶ coordinator (nine/plan:medium)
   │                    ├─ scout/sonic (cheap:medium)   khảo sát nhanh, đọc
   │                    ├─ deep-analyst (research:medium) phân tích sâu, đọc
   │                    ├─ sonnet-builder (sonnet:medium) việc EASY/vừa
   │                    └─ opus-builder (opus:medium)    việc HARD, ghi lý do chọn
   │
   └──omp-review <phạm vi>──▶ phiên độc lập (deep:medium), chỉ đọc
```

Phân loại việc (coordinator tự quyết, ghi vào `todo`):
- **EASY:** ≤ 3 file, không đụng ranh giới quyền hay session → `sonnet-builder`.
- **HARD:** ranh giới quyền, session/restore, provider, hoặc > 3 file → `opus-builder`. Sau đó coordinator **gợi ý** người dùng chạy `omp-review`, không tự gọi.
- Builder lỗi 2 lần liên tiếp thì dừng và báo người dùng. **Không** chuyển sang builder khác hay combo khác.

---

## 2. Điều đã có sẵn ở upstream (dùng, không viết lại)

Các điểm đã đối chiếu trong checkout `v19.2.1`:
- Frontmatter agent tại `~/.omp/agent/agents/*.md` có `model`, `tools`, `spawns` (`task/spawn-policy.ts`). Khi `spawns` rỗng, agent đó không spawn được.
- Cờ CLI `--tools a,b,c`, `--thinking <level>`, `--models`.
- Settings: `task.perCallModel`, `task.enableEffort`, `task.speculativeLaunch`, `task.disabledAgents`, `task.maxRecursionDepth`, `task.agentSoftRequestBudget`, `task.maxEffort`, `task.agentModelOverrides`.
- `--restore` chỉ chạy khi có cờ (`main.ts:3067`), qua `task/restore.ts::restoreSession`.

> Định dạng giá trị của `task.agentModelOverrides` và `task.disabledAgents` **chưa đối chiếu**. Bước 2 phải đọc `task/settings.ts` trước khi ghi config.

---

## 3. Các bước

### Bước 0 — Cứu trạng thái hiện tại (bắt buộc, làm trước tiên)

- **Ai làm:** coordinator gọi `sonnet-builder`.
- **Việc:**
  1. Trong `/private/tmp/omp-c10.xJgOmsqh/source`: `git diff > ~/omp-work/c10-full.patch`, rồi copy các file `??` vào `~/omp-work/c10-untracked/`, giữ nguyên đường dẫn.
  2. Copy `/var/folders/41/6_42wqm52870vzm767k7676c0000gn/T/omp-ae.JfvDuyCF` sang `~/omp-work/artifacts/`.
  3. Tạo nhánh `c10-archive` trong checkout và commit toàn bộ diff cũ lên đó. Chỉ commit local, không push.
  4. Tạo nhánh `managed-lite` từ tag `v19.2.1`.
- **Qua bước khi:** `git apply --check` của patch chạy sạch trên `v19.2.1`, artifact đã nằm trong `~/omp-work/`, và nhánh `managed-lite` sạch.
- **Không được:** reset hay xóa checkout cũ.

### Bước 1 — Lấy lại phần đáng giữ từ diff cũ

- **Ai làm:** `sonnet-builder`.
- **Mang sang `managed-lite`:**
  - `resolveManagedAgent` (`task/agents.ts`). Bỏ hardcode `nine/...`, chuyển sang đọc mapping (bước 3, P1).
  - `managed-builder.md` và `managed-analyst.md`.
  - `disableInteractiveQueue` (`agent/src/agent.ts`) và test của nó.
  - Các test input trong `task-batch`, `task-preflight` và `managed-agents`, chỉ những ca không phụ thuộc admission.
- **Không mang:** TUI/ACK (`packages/tui/*`), Cursor (`ai/src/providers/cursor.ts`, `ai/src/types.ts`), `reviewer-admission.ts`, strict writer (`session-manager.ts`, `session-storage.ts`), `registerRawToolArgumentValidator`.
- **Qua bước khi:** typecheck sạch, test mang sang đều xanh, diff ≤ 4 file nguồn.

### Bước 2 — Lớp cấu hình (không sửa source)

- **Ai làm:** `sonnet-builder`, làm trong HOME fixture, **không** đụng `~/.omp` thật.
- **Việc:**
  1. Viết `agents/*.md` cho mọi agent ở §1, ghi rõ `model`, `tools` và `spawns`. Agent của coordinator đặt `spawns: sonnet-builder, opus-builder, deep-analyst, scout, sonic`. Các agent khác đặt `spawns` rỗng.
  2. Settings managed: `task.perCallModel="off"`, `task.enableEffort=false`, `task.speculativeLaunch=false`, `task.maxRecursionDepth=1`, `task.disabledAgents=["task","reviewer","opus-reviewer","security-reviewer","init"]`, `task.agentSoftRequestBudget = { "opus-builder": 60, "deep-analyst": 60, "reviewer": 40, "opus-reviewer": 40, "security-reviewer": 40 }`.
  3. Chạy `omp` thử với `--tools read,grep,glob,task,todo,ask`.
- **Qua bước khi (fixture, mock 9Router loopback):**
  - Cha gọi `write` thì bị từ chối.
  - `sonnet-builder` ghi được sentinel.
  - `deep-analyst` gọi `bash` thì bị từ chối.
  - Mỗi role POST đúng alias và effort.
- **Ghi lại** mọi lỗ hổng mà config không chặn được. Danh sách đó là đầu vào cho bước 3; chỉ patch đúng những gì có trong danh sách.

**Kết quả Bước 2 — headless fixture, chưa qua toàn bộ.** Evidence: `~/omp-work/evidence/step-2-config-check/` (`command.json`, `evidence.jsonl`, `stdout.txt`, `stderr.txt`, `bun-sha256.txt`). Chạy bằng `~/omp-work/tools/bun`, mock loopback và `--offline`, không sandbox/egress probe. `ask` chỉ có ở interactive nên không nằm trong roster ca `--print`; chưa nghiệm thu TUI.

- **Đạt:** cha `write` bị từ chối; Sonnet ghi đúng sentinel; analyst `bash` bị từ chối; alias/effort của các role hợp lệ khớp. Child ở `maxRecursionDepth=1` không có `task` trong roster, nhận `Tool task not found`, không có POST descendant. Đây không phải bằng chứng `spawns: []` tự chặn spawn: cấu hình đó parse thành `undefined` (mặc định `*`).
- **Lỗ hổng P7:** cha gọi `task(agent:"reviewer")` tạo một child và một POST `deep`. Mock trả HTTP 403, không trả tool call. Tiêu chí đích: từ chối ngay trong OMP trước dispatch, 0 child và 0 POST `deep`.
- **Lệch roster builder:** Sonnet và Opus đều quảng bá thêm `wait`. Các POST nhãn quan sát được là `cheap:minimal`, không tool; execution scout/sonic trong fixture cũ là `cheap:low`. Các giá trị này là bằng chứng cũ, không phải mục tiêu `medium` mới; fixture chưa đối chiếu nhãn 1:1 với task ID.
- **Đối chiếu tĩnh bổ sung:** upstream có thể chọn bundled `task` làm mặc định nếu thiếu `agent` và policy phiên là `*`. `task.disabledAgents` lọc mô tả tool và còn chặn agent đã resolve ở `task/structured-subagent.ts` trong preflight. Không có kết quả runtime cho ca bundled `task` ghi sentinel; P3 kiểm trực tiếp việc từ chối trước cấp ID hoặc dispatch.

### Bước 3 — Patch tối thiểu (`managed-lite`)

- **Ai làm:** `opus-builder` (việc HARD, chạm ranh giới quyền). Coordinator giao **mỗi patch thành một task riêng**, mỗi patch kèm test riêng.
- **Thứ tự:** P3 → P2 → P1 → P7 → P5 → P6 → P4 → P8. P1 được đưa lên sau P2 để sớm có đường managed chạy thật (không có P1 thì P2/P3 chỉ hoạt động trong fixture). P4 và P8 không chặn đường chính, có thể dời sang đợt sau nếu cần rút ngắn. Mỗi patch một commit local và một bộ test riêng trên `managed-lite`.

| # | Patch | Vị trí dự kiến | Test bắt buộc |
|---|---|---|---|
| P1 | Cờ `OMP_MANAGED=1` (hoặc `--managed`) do launcher đặt. Đọc **một lần** trước tạo session rồi gán `taskDispatchMode="managed"`. Mapping role→combo lấy từ một file JSON do launcher truyền vào. Không lấy mode từ prompt, transcript hay project config. | `main.ts`, `sdk.ts`, `task/agents.ts` | Không có cờ thì chạy y upstream. Có cờ mà thiếu mapping thì exit ≠ 0. |
| P2 | Managed bắt buộc dùng allowlist tool cho cha. Bỏ qua tool extension, custom hoặc MCP trùng tên builtin. Builder chỉ có `read,grep,glob,edit,write,bash`, không tự thêm `wait`. | `sdk.ts`/`tools/index.ts`, executor | Tool `read` giả không thay được builtin; POST thực thi builder không quảng bá `wait`. |
| P3 | Tại preflight managed, agent đã resolve phải thuộc `{sonnet-builder, opus-builder, deep-analyst, scout, sonic}` và không có nguồn project/plugin; từ chối trước cấp ID/nhãn/dispatch. Giữ disabledAgents như Bước 2; không thay validator chung. | `task/structured-subagent.ts` và điểm nối managed cần thiết | Thiếu `agent` không bắt buộc bị từ chối, nhưng agent mặc định sau resolve **phải** nằm trong allowlist (thường là `sonnet-builder`) và không bao giờ là `task` hay agent ngoài allowlist. Mock 200: reviewer, task, rogue full-tools và project shadow sonnet-builder bị từ chối, 0 child/POST nhãn hoặc child, không sentinel; Sonnet hợp lệ ghi sentinel. |
| P4 | Sửa `"__parseError" in args` để không văng `TypeError` khi args là `null` hoặc scalar. Đây là lỗi upstream, nên sửa luôn cho mọi mode. | `agent/src/agent-loop.ts` | Tham số `null` trả lỗi của riêng tool call đó, loop vẫn chạy tiếp. |
| P5 | Managed với provider ngoài `nine` thì từ chối khi tạo session và khi đổi model. | `sdk.ts`, `agent-session.ts` | Đổi sang model `cursor/*` bị từ chối và quyền không đổi. |
| P6 | Managed bỏ qua `restoreSubagents`. `--restore` chỉ khôi phục cha và in danh sách child "cần dispatch lại". | `task/restore.ts` | Restore một session có child bị gián đoạn: 0 child chạy, 0 POST child. |
| P7 | Tạo launcher `omp-review` cho người dùng: `nine/deep:medium`, `--tools read,grep,glob`, không có `task`; không thêm slash command. P3 chặn reviewer trong task của coordinator. | Launcher riêng trong worktree | Launcher chọn đúng combo/effort và chỉ quảng bá `read,grep,glob`; không spawn child. |
| P8 | Managed chặn `read` với scheme `http(s)://`/`local://` và file SQLite/archive bằng denylist đơn giản ở đầu `read`. | `tools/read.ts` | Đọc text thường vẫn được, đọc `.db` hay URL thì bị từ chối. |

- **Trần phạm vi:** tổng diff ≤ ~300 dòng nguồn, ≤ 10 file nguồn, không đụng `packages/tui` và `packages/ai/src/providers`. Vượt trần thì dừng và báo.
- **Review:** xong P1–P8 thì coordinator báo người dùng và **gợi ý** `omp-review` (hoặc người dùng tự review). Không tự gọi reviewer.
- **Qua bước khi:** mọi test ở bảng đều xanh, test upstream của `task/*`, `agent-loop` và `restore` không bị regress, review không còn finding mức cao.

### Bước 4 — Launcher và biên OS

- **Ai làm:** `sonnet-builder`.
- **Việc:**
  1. Script `omp-managed` đặt `OMP_MANAGED=1` và đường dẫn mapping, rồi chạy `omp` dưới `sandbox-exec`. Có **hai profile mạng**, chọn bằng `--net strict|dev`, mặc định `dev`:
     - **Chung cho cả hai:** chỉ ghi trong workspace hiện tại, session dir và `TMPDIR` riêng; đọc tự do. 9Router tại `localhost:20128` phải mở cả `127.0.0.1:20128` lẫn `[::1]:20128`, vì `localhost` có thể phân giải ra IPv6.
     - **`strict`:** mạng chỉ tới 9Router. Dùng cho việc nhạy cảm hoặc khi làm trong repo lạ.
     - **`dev`:** 9Router, cộng `github.com` (git fetch/push qua HTTPS và SSH), `registry.npmjs.org`, host Turso của dự án, và các cổng dev server trên loopback (danh sách cổng ghi trong config launcher). Ngoài các đích này thì bị chặn.
     - Profile mạng **chỉ nới mạng**, không nới quyền ghi.
  2. Script `omp-direct` hỏi người dùng chọn `sonnet/medium` hoặc `opus/medium` (thiếu TTY thì thoát), dùng profile `dev`, đặt `spawns` rỗng.
  3. Script `omp-review`: `nine/deep:medium`, `--tools read,grep,glob`, không `task`, profile `strict`.
  4. **Chưa** thay `omp` mặc định của hệ thống ở bước này.
- **Qua bước khi:**
  - Ở cả hai profile: ghi ra ngoài workspace bị OS từ chối, có log `deny`.
  - `strict`: kết nối tới github.com hoặc npm bị từ chối; POST tới 9Router chạy được.
  - `dev`: `git fetch` và `npm view <gói>` chạy được; kết nối tới một host ngoài danh sách (ví dụ `example.com`) bị từ chối.

### Bước 5 — Nghiệm thu fixture (thay D1–D4)

- **Ai làm:** `sonnet-builder` chạy, coordinator tổng hợp. Dùng mock 9Router loopback, HOME, session và TMPDIR riêng.

| Ca | Đạt khi |
|---|---|
| D1 Picker/quyền | Ctrl+P qua đủ 7 combo. Đổi model không đổi tool, và model ngoài `nine` bị từ chối. |
| D2 Restore | `--resume` không cấp quyền mới. `--restore` có 0 child chạy và in đúng danh sách cần dispatch lại. |
| D3 Quyền | Ca dương: builder ghi sentinel. Ca âm: cha, analyst, scout và reviewer đều không ghi, không chạy shell. Từ chối trước dispatch có 0 child, 0 POST nhãn/child. |
| D3b Reviewer | Người dùng mở phiên riêng qua `omp-review`, `deep:medium`, chỉ đọc, không `task`. Coordinator không dispatch được reviewer. Budget reviewer child không áp dụng cho phiên launcher độc lập. |
| D4 Lỗi | `503`, `400` context, SSE treo: không đổi combo, cha không làm thay. Builder lỗi 2 lần thì dừng và báo. |
| Nhãn | Mỗi child hợp lệ có đúng 1 POST `cheap`, không tool, `maxTokens=1024`, ghép đúng ID. |
| D6 Cấu hình thật | Chạy với HOME bản sao của cấu hình thật (extension, skill, MCP, rules, context files **bật**, không dùng các cờ `--no-*`), vẫn dùng mock. Cha chỉ quảng bá đúng `read,grep,glob,task,todo,ask`; không tool extension/MCP nào xuất hiện ở cha hay child ngoài roster; tool trùng tên builtin không thay được builtin. |
| D7 Việc thật trong Duely | `omp-managed --net dev` trên bản sao repo Duely: coordinator giao `sonnet-builder` chạy `npm run typecheck` và báo kết quả; builder `git fetch` được. Cùng ca đó với `--net strict`: `git fetch` bị chặn, typecheck vẫn chạy (không cần mạng). |

Mỗi ca có một dòng bằng chứng gồm case ID, lệnh, exit code, các POST (alias, effort, tool quảng bá) và kết quả sentinel. Lưu vào `~/omp-work/evidence/`.

### Bước 6 — D5 live và rollout

- **Trước khi chạy, phải được người dùng duyệt:** danh sách ca, trần request, trần chi phí và cửa sổ thời gian. Đối chiếu bằng snapshot tập `usageHistory.id` trước/sau từng ca, đọc qua SQLite read-only như tài liệu cũ §7.
- **Rollout từng checkpoint**, kiểm ngay sau mỗi bước:
  1. capability và catalog;
  2. combo `research` (nếu được duyệt);
  3. agents và settings;
  4. alias `omp` → `omp-managed`.
  Backup `models.yml`, `config.yml` và launcher trước mỗi checkpoint. Không ghi SQL trực tiếp vào DB 9Router.
- **Hoàn tác:** trả alias `omp` về binary gốc trước, rồi khôi phục backup theo thứ tự ngược. Giữ nguyên history.

---

## 4. Quy tắc làm việc cho mọi agent trong đợt này

- **Một task = một patch = một bộ test.** Không gộp, không báo "xong" khi chưa chạy test sau diff cuối.
- Báo cáo theo mẫu: `PATCH Pn | file sửa | test: x pass/y fail (lệnh) | rủi ro còn lại`. Không dùng `READY` hay `ACCEPT` cho việc chưa chạy.
- Không thêm cơ chế ngoài §0. Gặp nhu cầu mới thì ghi vào "Câu hỏi mở" và hỏi người dùng.
- Không đụng `~/.omp` thật, 9Router thật hay launcher hệ thống trước bước 6.
- Không commit hay push lên remote. Chỉ commit local trên `managed-lite` và `c10-archive`.

## 5. Kết quả mong đợi và đánh đổi đã chấp nhận

Sau khi xong, `omp` (qua `omp-managed`) **bảo đảm**: đúng combo và effort theo role, đúng roster tool, coordinator không tự gọi reviewer, có budget cho combo đắt, và mọi tiến trình không ghi được ra ngoài workspace cũng như không kết nối ngoài danh sách mạng của profile.

**Không bảo đảm:** role chỉ quyết định *ai* làm, không quyết định *làm gì*. Coordinator vẫn có thể giao builder bất kỳ việc gì, kể cả việc do prompt injection từ file nó vừa đọc. Biên giới hạn thiệt hại thật sự là sandbox OS.

Đánh đổi người dùng đã chấp nhận:
- **Phục hồi kém hơn:** phiên bị ngắt thì child không tự khôi phục; phải dispatch lại và mất phần làm dở.
- **Đứng ở bản 19.2.1:** launcher chạy source `managed-lite`, không dùng `~/.local/bin/omp`. Muốn lên bản mới phải rebase patch (khoảng 200–300 dòng).
- **Việc vặt chậm và tốn hơn:** coordinator không có `bash`, nên chạy test hay typecheck cũng phải spawn builder, kèm một POST nhãn `cheap`.
- **Chất lượng phụ thuộc combo `plan`:** hàng rào không cải thiện việc chia việc hay phân loại EASY/HARD.

## 6. Câu hỏi mở

- ~~Cổng 9Router local~~: đã chốt `http://localhost:20128`. Mock fixture ở bước 2 và 5 dùng cổng khác để không đụng router thật.
- Định dạng chính xác của `task.agentModelOverrides` và `task.disabledAgents` (đọc ở bước 2).
