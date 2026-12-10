# OMP 19.2.1 × 9Router — vấn đề, bằng chứng và việc cần làm

Phạm vi: cấu hình và runtime OMP toàn cục, không phải tính năng Duely. Tài liệu này tổng hợp trạng thái kỹ thuật để quyết định việc tiếp theo; không phải lệnh triển khai. [Bản tổng hợp ban đầu](OMP-9ROUTER-TONG-HOP-2026-11-29.md) lưu bối cảnh lịch sử; các mục mô tả trạng thái cũ ở đó không thay kết quả mới dưới đây.

## 1. Kết luận hiện tại

| Cổng | Trạng thái | Điều còn thiếu |
|---|---|---|
| A — Lưu lượng phụ và pin capability | **PASS fixture, đã review** | Chưa áp pin vào catalog thật; chưa đối chiếu lượt của bản tích hợp qua 9Router thật. |
| B — Mapping và vòng chọn | **PASS fixture, đã review** | Một số override chỉ đối chiếu tĩnh; combo `research` mới có ở mock, chưa tạo trên router dùng chung. |
| C — Khóa host, dispatch, reviewer và restore | **Đang làm; chưa nghiệm thu** | Chưa có phiên managed tích hợp về đúng model/quyền và consent/restore qua runtime thật của fixture. |
| D — Nghiệm thu | **Chưa bắt đầu** | D1–D4 đợi C; D5 cần duyệt riêng trần request, thời gian, chi phí và cửa sổ đo. |
| E — Rollout | **Chưa bắt đầu** | Chỉ sau D và duyệt rollout; chưa thay launcher, binary, cấu hình live hay DB thật trong đợt C10. |

**Vì sao kéo dài:** review đã tìm ra các lỗi thực sự ở ranh giới quyền: input bị chuẩn hóa trước khi kiểm; job body có thể bắt đầu ngay khi đăng ký; tên tool không chứng minh nguồn và quyền; backend đọc có thể ghi; ACK frame có thể đến trễ hoặc xác nhận vùng không được vẽ; restore dùng chung có thể mutate trước admission. Ngoài ra, tiến độ đã bị chia quá vụn: nhiều `READY`, test xanh và review primitive được báo trước khi có một đường tích hợp chạy đầu-cuối. **Không cộng các test xanh của các lát thành một kết quả C PASS.**

Quy ước: `READY` là duyệt **kế hoạch**; `ACCEPT` chỉ áp dụng phạm vi diff được review; `PASS fixture` không phải PASS live; `BLOCKED` là chưa đủ điều kiện kỹ thuật hoặc bằng chứng; `FAIL` là ca kiểm đã chạy và không đạt. Các số đếm test bên dưới là lần chạy được báo sau diff cuối của từng lát, không phải một suite chung.

## 2. Hợp đồng đã chốt

### Host và quyền tool

- `omp` mặc định là coordinator, `default → plan`. Host chốt mode trước tạo session; mode không đến từ picker, model, prompt, transcript, project config hoặc tham số tool. `--continue`, `--resume`, `--restore` không kế thừa quyền từ history. Bao phủ TUI, print/piped, RPC/RPC-UI, ACP (kể cả factory từng session), Tern/collab. Thiếu TTY thật thì không có reviewer consent, **không** hạ về không giới hạn.
- `omp-direct` là entrypoint nguồn riêng, yêu cầu TTY gốc và người dùng chọn `sonnet/medium` hoặc `opus/high` trước prompt **và trước restore**. Hủy hoặc không TTY thì thoát. Không đổi picker để thay cơ chế này; đổi model sau đó không đổi mode. SDK embedder thực sự không opt-in giữ upstream; đã là managed mà thiếu policy thì fail closed.
- Coordinator: `read, grep, glob, task, wait, todo, ask`. Builder: `read, grep, glob, edit, write, bash`. Analyst/scout/reviewer: `read, grep, glob`. Direct giữ tool triển khai theo chính sách riêng và không được bỏ qua reviewer admission. Tool trùng tên từ extension/custom/MCP không phải builtin. Kiểm catalog, đường gọi trực tiếp và backend, không chỉ danh sách model nhìn thấy. `ask` chung không là reviewer consent.

| Agent hoặc role | Tuyến đích |
|---|---|
| `default`, `plan` | `nine/plan:medium` |
| `sonnet-builder` | `nine/sonnet:medium` |
| `opus-builder` | `nine/opus:high` |
| `deep-analyst` | `nine/research:medium` |
| `opus-reviewer`, `reviewer`, `security-reviewer` | `nine/deep:high` |
| `scout`, `sonic`; `tiny`, `commit`, `smol` | `nine/cheap:low` |
| `vision` | Alias `nine/vision`; xác minh capability/effort trước áp live. |

Tuyến điều phối triển khai đã yêu cầu: `nine/plan`, builder `nine/sonnet:medium`, review kế hoạch độc lập `nine/opus:high`; không tự chuyển builder sang deep. Đây là combo yêu cầu, **không phải** bằng chứng upstream thực dùng. B5 quan sát vòng Ctrl+P `plan → deep → sonnet → opus → research → vision → cheap → plan` trong fixture; đây là thứ tự khi bắt đầu ở `plan`, không mâu thuẫn với vòng cấu hình bắt đầu ở `smol`.

### Request và reviewer

- Mỗi child được dispatch hợp lệ có đúng một POST nhãn `cheap`, không tool, `maxTokens=1024`, ghép 1:1 với `title-generator: request.titleSessionId` bằng ID task. Mọi POST thực thi đi đúng combo và effort của child; POST `cheap` khác trong ca builder là FAIL. Từ chối trước dispatch: **0 child, 0 POST nhãn/child**; POST chính của cha không tính là POST child. Không đổi `tiny` sang local để loại nhãn.
- Reviewer: phiếu riêng theo pha và thao tác phím trên TTY process gốc, không dùng paste, replay, inject, stdin thay thế, collab, `ask` chung, auto-approve hay tool args. ACK chỉ xác nhận lần ghi stdout, không chứng minh người dùng đã thấy hay đồng ý. Chỉ arm nếu root/generation/top/focus còn đúng sau ACK. Quyết định chỉ ở RAM, gắn root, generation, task, child, revision, scope và pha. `hard`: pre → builder → post; `easy-risk`: post; `easy-no-review`: không reviewer. Post cần kết quả runtime builder thành công cùng phạm vi; direct tự sửa không tính. Duyệt review không phải duyệt triển khai.
- Reviewer runtime local/private: không công bố session tương tác, không IRC/reviver/queue tương tác, không fallback sang executor chung. Reserve trước enqueue, begin đúng một lần sát entry, kiểm lease sau điểm chờ và trước mutation/tool/provider; thu hồi phải ngăn continuation. Không mang authority qua transcript, args, worker payload hay metadata job.

## 3. A và B — kết quả và giới hạn

- **A1/A2:** `A-report.md`, `python3 -EB grade.py` exit 0: `A2 6 rows; A1 43 rows; failures: []`. Năm child đúng nhãn/ID/alias; các ca từ chối không có nhãn hoặc child. Catalog ID-only có **22 probe HTTP 400**; capability pin trên HOME lạnh **42/42** ca, mỗi ca một POST chính đúng effort, không probe và không `Learned thinking capability`. Không diễn giải số probe lịch sử của bài thử khác thành số của fixture này.
- **B3/B4:** `B/grade-final.txt` và `B/final-{batch,scout,sonic,analyst}/evidence/` kiểm bốn mapping; catalog mock tăng 6 → 7 và giữ sáu alias hiện hữu. Ba override reviewer chỉ được đối chiếu tĩnh; chưa có reviewer runtime đã duyệt. `research` dự kiến `cx/gpt-6.2-sol → ag/gemini-3.8-flash`; đó là cấu hình dự kiến, không phải upstream đã quan sát.
- **B5:** Ctrl+P đủ vòng trong fixture; ca RPC đặt `role` và `thinkingLevel` **trước prompt** (`messageCount=0`), hai POST mỗi ca đúng alias/effort theo fixture. Không dùng bằng chứng này để kết luận đổi model không đổi quyền, hoặc kết luận về retry D4.
- **Việc live còn mở:** pin catalog, thêm alias/role/vòng và đảo mapping theo đích; không thay các combo hiện hữu ngoài phạm vi đã duyệt. Sai schema có thể làm mất cả provider custom `nine`; kiểm catalog ngay khi tới checkpoint E.

## 4. C — kiểm native và bằng chứng từng phần

| Mục | Kết quả quan sát | Còn thiếu |
|---|---|---|
| Baseline native | `v19.2.1` tại `b55cd1bb664d8ab46ddc77f2a34eb47555dbf1ac`; lỗi thiếu `pi_natives` ở lượt đầu, bổ sung addon chính thức đã xác minh SHA-512 trong checkout cô lập. Baseline cuối: **30 pass, 0 fail, 285 assertions**. Đối chứng sandbox từ chối kết nối (`Operation not permitted`). | `restoreSubagents` thiếu kiểm consent trước `manager.register` là **finding tĩnh**, không gọi là FAIL runtime. Baseline không chứng minh admission native. |
| C6 TUI dương | `plan`, `dev.autoqa=false`; cha `read` trả sentinel; `BuilderC6` trên `sonnet` hoàn tất `write`/`bash` và marker. Một fixture `ask` riêng hiển thị Amber/Blue, Enter trả `{"color":"amber"}`. | TUI cleanup `-9`; form `ask` không phải grant reviewer. Ca dương cũ không có đầy đủ bằng chứng ghép nhãn. |
| C6 nhãn | Lượt `BuilderC6Label`: 5 POST (3 `plan`, 1 `cheap`, 1 `sonnet`). **Nhãn PASS:** POST #2 không tool/1024 token, ghép đúng `titleSessionId=BuilderC6Label`. POST #3 `sonnet`, effort `medium`, quảng bá `write,bash,wait`. | **Toàn ca FAIL:** fixture không nhận diện marker, trả HTTP 400; builder exit 1, không có kết quả tool/marker; TUI `-9`, harness exit 2. `wait` nằm ngoài roster builder C10. Metadata hiện tại không cho biết vì sao marker không được nhận diện; không suy đoán request body. Không ghép hai lượt C6 thành một PASS. |
| C7 mặc định, C8 settings/đường gián tiếp | Chưa có bằng chứng runtime tích hợp. `rpc` native với `ask` exit 2; `rpc-ui` có đối chứng roster với overlay, không chứng minh TUI hay admission. | Nghiệm thu host mặc định và direct, các lối mở lại, deny trước dispatch, nested spawn và project shadow. Cờ native/overlay, prompt và roster quảng bá không thay kiểm thực thi. |
| C9 consent / C10 thay đổi nguồn | Kế hoạch C10 v4/v5 đã qua review kỹ thuật theo phần; một số primitive đã `ACCEPT`. | Chưa nối host, admission, private reviewer runtime và restore. Không bật chế độ một phần hoặc thay launcher live. |

**Ca C6 tiếp theo:** dùng case ID mới trong fixture tích hợp, sửa classifier dựa trên cấu trúc request tổng hợp và đối chiếu ID/lần gọi thay vì chấp nhận mọi POST đúng alias. Giữ metadata lọc, đối chứng dương builder ghi/kiểm sentinel và đối chứng âm không child/POST. Không replay ca đã FAIL để xác nhận lại lỗi đã biết.

## 5. C10 — trạng thái từng lát và checklist

### 5.1 Các primitive đã có, không làm lại

| Primitive | Bằng chứng hẹp | Giới hạn tích hợp |
|---|---|---|
| Resolver managed-only | **2 pass, 45 assertions**; 8 danh tính, giữ schema `output` của bundled base khi cần, không kế thừa quyền tool/spawn. | Chưa cưỡng chế tại dispatch/executor. |
| Project shadow và fingerprint | **14 pass**, review bảo mật `ACCEPT`. `projectAgentNames` lấy declaration project/plugin trước de-dup; SHA-256 canonical hóa definition gồm prompt, schema, model và tool pin. | Hash không chứng minh tool/model runtime. Cần discovery mới lúc preflight và trước entry. |
| Strict writer | **17 pass, 70 assertions**, review `ACCEPT`. Exclusive lease không dùng chung với claim thường, kiểm header ID/identity/snapshot, guard trước publish và mutation, không recreate/merge khi conflict. | Chưa nối recovery; chỉ bảo vệ writer hợp tác, không phải biên chống tiến trình cùng quyền OS bỏ khóa. |
| `ReviewerAdmission` | **10 pass, 67 assertions**. Permit một lần, khóa child/phase theo generation, lease host-local, revoke abort. Builder outcome qua run object host. | Chưa có ca cấp/thu hồi runtime. `reserve` ghi trạng thái ngay; `cancel` không hoàn quyền, chưa có reserve transaction cho batch. |
| Provenance TTY | **13 pass**, review `ACCEPT`. `onProcessTerminalKey` chỉ từ process terminal gốc trước deliver. | Đây chỉ là nguồn phím, không phải đồng ý. |
| Queue opt-out | **31 pass**, review `ACCEPT`. `disableInteractiveQueue` giữ mặc định upstream, managed không nhận queue tương tác. | Chưa truyền vào reviewer runtime qua SDK. |
| Kiểm input managed | **58 pass, 391 assertions** trên `task-batch`, `task-preflight`, `speculative-launch`; review bảo mật **chưa ACCEPT** (2 medium, 2 low, chi tiết ở §5.5). | `registerRawToolArgumentValidator` chạy theo identity schema trước chuẩn hóa và ngoài lenient; `ToolSession.taskDispatchMode?: "managed"` chụp ở constructor. Managed vẫn **chặn mọi execute trước dispatch**; mới chạy fixture, host chưa cấp mode. |

### 5.2 Trần SDK/Cursor — BLOCKED, diff dở dang

- Kế hoạch `READY`: catalog canonical chỉ từ builtin theo role; không tạo custom/extension/MCP/advisor ngoài roster; refresh chỉ thay tập active từ catalog. Chặn đăng ký động trước callback nhưng không tắt chung queue mutation dùng cho active subset. Khóa advisor từ discovery/watchdog đến init, set/toggle, apply, settings và retry; không cấp `AdviseTool`. Kiểm đường gọi Bash/Python trực tiếp trước delegate. SDK non-opt-in giữ nguyên.
- Cursor: `local-canonical` tách khỏi gateway `true`. Cùng quảng bá tool canonical bằng MCP và allowlist trên HTTP/2/SSE; handoff/park/resume chỉ gateway. Giữ `todo` cho coordinator và `edit/write/bash` cho builder; không dùng resource, native command hoặc fallback `StrReplace` ngoài quyền.
- Kết quả cuối của builder: `packages/coding-agent/test/sdk-tool-ceiling.test.ts` và `packages/ai/test/cursor-mcp-tool-catalog.test.ts`, **19 pass, 0 fail** trong sandbox cấm mạng. Diff có `sdk.ts`, ba file session (`agent-session-types.ts`, `session-tools.ts`, `agent-session.ts`), `ai/src/types.ts`, `ai/src/providers/cursor.ts` và test SDK; `ai/src/stream.ts` không nằm trong danh sách file sửa được báo, cần đối chiếu đường truyền option với kế hoạch. Handler còn thiếu `AbortSignal`/sự kiện Cursor và fixture thực thi MCP/approval; guard frame lạ có thể bị catch/log thay vì kết thúc lượt, có nguy cơ treo. Đây là **blocker do builder báo**, chưa có review độc lập hay bằng chứng runtime cho các rủi ro đó. Giữ diff; chưa tích hợp vào host.
- [ ] Hoàn tất tín hiệu hủy/sự kiện và đường lỗi bounded; chứng minh exact catalog, execution/approval một lần, ngoài roster bị từ chối, không park ở local; giữ gateway/non-opt-in baseline. Chạy test hẹp và review diff. Không lấy 19 test hiện có làm nghiệm thu.

### 5.3 Backend `read/grep/glob` — kế hoạch READY; chưa sửa hoặc kiểm

- SQLite có thể mở `readwrite` để tạo WAL sidecar hoặc retry `SQLITE_CANTOPEN`; `query_only` chạy sau mở. Phủ cả DB có đuôi, không đuôi, selector và bare magic; WAL đủ/thiếu sidecar đều không mở ở managed. Disasm view có thể acquire/khởi động daemon; bare binary metadata đọc trực tiếp được giữ. URL, router nội bộ và archive có thể resolve/materialize trước guard. Text reader có thể cài grammar; grep notebook có thể tạo scratch sau match. Không coi ghi tạm rồi xóa là no-write.
- Chốt sáu file `tools/{read.ts,read-binary.ts,read-sqlite.ts,grep.ts,glob.ts,output-meta.ts}` và một test `test/managed-read-no-write.test.ts`. Wrapper phải biết policy từ **instance** ngay cả khi không có `AgentToolContext`: tách *upstream*, *managed có policy*, *managed thiếu/hết policy*. Nếu `undefined` mang hai nghĩa thì dừng tích hợp, không tự thêm toggle SDK. Không đụng owner `tools/index.ts`/SDK ở lát này.
- [ ] Giữ text/range, ưu tiên tên literal kể cả `:`/`;` hoặc text `.db`, bare binary metadata, grep/glob local; notebook trả match trên JSON gốc. Chặn các backend bị cấm trước resolver/opener/acquire, gồm `local://` trong lát này. Output bounded RAM, chặn cả shaping nội bộ và spill/Spotlight ở wrapper; speculative read không mở đường hậu xử lý. V5 không đòi query SQL, URL hay artifact ở lát này.
- [ ] Kiểm đường wrapper thật: SQLite opener, acquire, fetch/router, scratch/install/bridge, shape/saveArtifact/allocator đều **0** trên ca âm tương ứng; test cả output dưới threshold có Spotlight và output vượt threshold. Đối chứng local hợp lệ, upstream không đổi, sandbox OS cấm ghi/mạng trong cửa sổ invocation. Cam kết này áp dụng tool/wrapper, không có nghĩa host ngừng ghi transcript.

### 5.4 ACK fullscreen — delta đã có, vẫn BLOCKED

- Review trên bản **65 pass** tìm hai lỗi mức cao: overlay ghép lại cả hàng có thể làm lệch tọa độ ký tự rộng; `drawRow` có thể không ghi vùng bị glyph nhiều hàng che. Sink còn đếm callback lặp, thiếu log ở đường confirmed. ACK phải mang đúng token bất biến từ pass cuối, vùng không clip/che, chỉ stdio TTY gốc; không dùng `Host.onFrame`, history ID, `drain` hay resize-borrow làm bằng chứng.
- Tin mới: Sonnet đã thêm guard span OSC 66 trước/sau compose, guard hàng overlay, sửa đếm callback chunk và dùng chung log che OSC 52; có test callback A gọi lại `present` B và kiểm đúng object. Bundle `backend`, `generic-painters`, `writer`, `sink`, `driver` sau diff mới: **exit 0, 92 pass, 0 fail**. **Vẫn BLOCKED** theo builder, chưa review lại.
- [ ] Bổ sung bằng chứng còn thiếu: đúng object từ pass `settle` cuối; unstable/sai instance/sai geometry bị loại; `onFullscreenWritten` không chạy với từng đầu non-TTY hoặc nguồn stdio/input/sink thay thế; reset/restore và callback cũ qua stop→start; sự kiện stream `error` độc lập với callback lỗi. Đối chiếu thêm đối chứng vùng hợp lệ, bytes writer và resize-borrow geometry khớp theo kế hoạch; chạy bộ hẹp sau diff cuối và review bảo mật lại. **Chưa nối consent.**

### 5.5 Dispatch, host và reviewer runtime — chưa nối

- [ ] **Sửa bốn finding kiểm input trước khi nối dispatch.** `task/index.ts::validateManagedInput` phải phân biệt shape theo sự hiện diện của `tasks`: từ chối `agent` ở root batch (kể cả `null`), từ chối `tasks` không phải mảng, và chỉ tính `agent` là explicit nếu là own property ở đúng vị trí. `agent-loop.ts::prepareToolCallDispatch.validate` phải xử lý scalar/`null` thành lỗi của riêng tool call thay vì văng `TypeError` khi kiểm parse sentinel. `agent/src/tool-arguments.ts::validateAgentToolArguments` phải đọc schema nhất quán cho raw lookup và validation, giữ xử lý getter/lenient cũ cho tool không opt-in. Thêm ca hồi quy qua validator và loop thật, kiểm caller trực tiếp, chạy bộ hẹp sau diff cuối rồi review lại. Bốn finding là kết quả đọc tĩnh; **không có bằng chứng spawn**, vì mode managed vẫn dừng trước dispatch.

- [ ] Nối discriminator host bất biến và authority nội bộ typed, tách mode với việc context có mặt. SDK non-opt-in đi upstream; managed thiếu entry/policy không fallback. Không trao cho `TaskTool` quyền tự xác nhận consent. Phân loại CLI/ACP/Tern/collab và direct trước tạo session; không bật host cho tới khi các biên phụ thuộc đạt.
- [ ] Duyệt **toàn batch** trước `describeEvalTools`, title/ID, allocate, register hoặc launch. Tắt speculation managed; kiểm input explicit nguyên bản, project shadow và pin đúng. Giữ authority theo index gốc qua sync một item, sync nhiều, async, mixed. Khóa child reviewer do host ràng buộc với child thực, không dùng tên hiển thị hay ID job thêm hậu tố.
- [ ] Thiết kế reserve transaction đồng bộ cho batch reviewer; không tự giới hạn một reviewer/lô, không reserve vòng lặp rồi `cancel` như rollback. `AsyncJobManager.register` có thể gọi body ngay: stage phía sau một hàng rào, chỉ mở khi cả lô đăng ký thành công; ca register thứ hai lỗi phải có **0 child/POST**. Không hứa hoàn tác POST đã gửi khi lỗi runtime xảy ra sau khi cả lô hợp lệ đã bắt đầu.
- [ ] Rẽ managed trước spawn hook, lease artifact và reserve child ID. Kiểm lại shadow, fingerprint, model **kèm effort**, roster hiệu lực, generation/phase/revision/scope và revoke sau chờ. Builder: pin xuyên executor, không fallback/retry sang combo khác, không nested/MCP/eval; kết quả post-review chỉ từ runtime builder đúng run. Reviewer: private local, queue off, kiểm lease trước việc và sau await, không dùng runner chung như đường tạm khi private entry chưa có. `workpool`, `vibe`, `eval`, `cleanse` và restore không tự nhận fresh authority qua runner dùng chung.
- [ ] Nối phiếu TTY sau ACK được chấp nhận: top/focus/root/generation còn đúng; không tái dùng ACK/token cũ hay phím đến trước arm. Duyệt pre và post riêng; direct cũng phải qua admission. Kiểm deny trước duyệt/sau từ chối/đổi phạm vi và builder outcome sai không mở post.

### 5.6 Recovery riêng — chưa nối strict writer vào runtime

- [ ] Mở đúng child bằng root + khóa phân cấp + canonical path + header ID + snapshot/revision. Begin lease **trước** mở strict writer; so lại snapshot sau mở. Không lookup short ID, không `ensureLive`/`ensureLocalLive`, reviver/IRC/parked registry chung; không file/child mới hay restore shell. Giữ cùng lease xuyên recovery và continuation.
- [ ] Không gọi nguyên `AgentSession.restoreInterruptedTurn`/`TurnRecovery.retry` cho managed: có mutation trước scheduler. Chỉ tái dùng classifier thuần nếu phù hợp; đọc đúng branch và kiểm `prunedTerminalFailure` trước cắt context. Outcome/persistence/anchor không xác định thì dừng, giữ history; không replay dựa riêng vào batch shape.
- [ ] Fixture đúng child khi short ID trùng; không cấp lại quyền từ transcript; revoke tại barrier sau persistence/trước continuation phải ngăn mutation/lượt tiếp theo theo hợp đồng, không tool/provider POST sau revoke. Kiểm writer conflict và history không bị thay thế hoặc mất. Review bảo mật diff tích hợp trước đóng C.

## 6. Thứ tự đóng việc

1. **Đường builder đầu-cuối:** hoàn tất SDK/Cursor, backend đọc và review input; nối admission batch, pin executor và host fixture. Chạy một lượt builder mới đúng combo/effort/roster, đúng một POST nhãn khớp ID, tool ghi/kiểm sentinel thành công. Có ca âm 0 child, 0 POST nhãn/child. Đây là checkpoint tích hợp đầu tiên, không phải điểm đóng C.
2. **Song song, đường reviewer:** hoàn tất ACK và review lại; nối phiếu/phases, private runtime và kết quả builder. Nối restore riêng dưới strict writer; chứng minh deny và revoke. Không để host sống chạy reviewer qua đường chưa khóa.
3. **Đóng C:** nghiệm thu C6/C7/C8 và consent/restore trên cùng diff tích hợp; review bảo mật độc lập và gắn bằng chứng vào từng cổng. Một tick review native hoặc `ACCEPT` của primitive không thay review C10.
4. **D1–D4 fixture**, sau đó trình **D5 live để duyệt riêng**. Chỉ sau D đạt và duyệt cửa sổ mới làm E.

## 7. D — ma trận nghiệm thu còn lại

| Cổng | Phép kiểm bắt buộc |
|---|---|
| D1 — Picker/quyền | Đủ bảy combo/nhãn qua API host và Ctrl+P TUI thật; chuyển model không đổi quyền. Direct mở bằng cả `sonnet` và `opus`, vẫn ghi/kiểm được sau khi chọn `plan`; model không tự `set_model`. |
| D2 — Reopen/restore | `--resume` đúng transcript ở cả hai loại history, không kế thừa quyền. Gián đoạn builder fixture sau tool round-trip; `--restore` nối đúng child/alias, không replay phần đã xong, cha vẫn bị khóa. Reviewer không đủ consent không spawn/POST. |
| D3 — Quyền/admission | Builder nhẹ/khó thành công; reviewer/analyst/vai trò đọc ảnh không ghi/chạy shell. Reviewer đúng pha theo mức rủi ro; deny trước duyệt/sau từ chối/đổi scope/shadow/qua restore không có child/POST. Ca `cheap` khảo sát kiểm sentinel riêng, là bằng chứng hành vi, không phải sandbox. |
| D4 — Lỗi | Fixture `503`, tín hiệu hết tuyến giả lập có định danh, `400` context, SSE treo; không retry OMP, đổi combo hay để cha làm thay. Deadline harness không phải timeout của OMP. Không suy hết tuyến thật từ một `503`. |
| D5 — 9Router thật | Duyệt trước từng ca, ngân sách kể cả nhãn, cửa sổ không lưu lượng cạnh tranh và trần thời gian/chi phí. Chạy tuần tự trên workspace/session thử, không ép fallback router chung. `deep` chỉ khi consent TUI; ca khảo sát `cheap` tách khỏi nhãn bất đồng bộ của ca trước. |

Đối chiếu D5 bằng snapshot **tập** `usageHistory.id` trước/sau từng ca, không dựa `max(id)`. Đọc `id,timestamp,provider,model,endpoint,status` qua SQLite read-only; xác minh timestamp và cửa sổ UTC. Ưu tiên request ID chung; nếu không có, chỉ kết luận khi ghép một-một bằng metadata OMP/endpoint/thời gian/thứ tự/số dòng. Alias không chứng minh upstream. Nếu nhiễu hoặc ghép không duy nhất thì chưa xác minh, không đoán. Không lưu HTTP body/header thô, credential hoặc transcript thật.

## 8. E — rollout và hoàn tác

- [ ] Sau D và duyệt riêng: kiểm kê watcher/entrypoint thật; người dùng tự đóng phiên theo dõi cấu hình. Không kill và không ghi khi còn watcher. Backup riêng `models.yml`, `config.yml`, launcher/overlay và snapshot/backup 9Router theo bước; kiểm tính toàn vẹn (`PRAGMA quick_check` khi áp dụng). Không ghi SQL trực tiếp, không rollback cả DB dùng chung.
- [ ] Áp theo checkpoint: capability/catalog → combo `research` và alias nếu được duyệt → overrides/vòng chọn → khóa khởi chạy đã nghiệm thu. Kiểm ngay sau mỗi bước; giữ sáu combo hiện có và `tiny/commit/smol` trên `nine/cheap:low`. Nếu live `research` chưa có tại D5, trình quyền tạo/duy trì combo riêng theo B4, không tự cấu hình để thử.
- [ ] Dừng khi mất provider, sai routing/nhãn, cha ghi/chạy được, builder mất quyền, picker/mapping sai hoặc reviewer vượt grant. Đóng lối điều phối trước khi lùi về binary không có khóa; phục hồi checkpoint liên quan theo thứ tự ngược, chỉ gỡ đúng combo/launcher mới thuộc rollout. Giữ history. Không gọi trạng thái rollback là an toàn nếu khóa cũ chưa được chứng minh.

## 9. Nguồn và ranh giới kiểm chứng

- Checkout cô lập: `/private/tmp/omp-c10.xJgOmsqh/source`; detached theo tag trên, có diff đang làm. Không reset, không gộp thay đổi riêng của Duely, không commit/push/deploy/cài. Diff dở SDK và ACK phải được giữ để hoàn tất.
- Gốc artifact fixture A–C: `/var/folders/41/6_42wqm52870vzm767k7676c0000gn/T/omp-ae.JfvDuyCF`; là thư mục tạm, có thể bị dọn. Các mốc: `A-report.md`, `B/grade-final.txt`, `C6-ready.tRtIpkY2/{report.md,evidence.jsonl}`, `C6-label-ask.nMyNocNE/ask-case2/evidence.jsonl`, `C6-builder-label.Kd4oG1Cz/evidence.jsonl` (dòng 6–14, 25–26 cho kết quả nhãn và FAIL toàn ca).
- Kế hoạch kỹ thuật A–E: `omp-9router-plan.md`, mục C/D/E; C10: `omp-c10-implementation-plan.md`, v4/v5 và roster (dòng 56–88); vị trí tài liệu lịch sử gắn với thư mục artifact của phiên OMP. Các verdict theo lát và cả các kiểm còn thiếu được ghi ở trên để không phụ thuộc việc artifact còn tồn tại.
- Kiểm phòng thủ dùng fixture tổng hợp, `env -i`, auth giả, HOME/agent/work/session/cache/TMPDIR riêng. Sandbox cấm mạng hoặc chỉ đúng cổng mock loopback có đối chứng bị từ chối; `--offline` không phải firewall. Không chạy lại baseline/ca lỗi đã báo để xác nhận lại; chỉ test hẹp sau diff cuối hoặc ca nghiệm thu mới. Báo cáo này không chạy thêm code/test và không thay đổi cấu hình.
