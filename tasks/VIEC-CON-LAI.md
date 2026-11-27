# Giao việc: hoàn tất đợt sửa UX/UI Lịch Deadline

> **Người giao:** Claude (phiên critique + harden + distill + layout, 2026-11-27)
> **Người điều phối:** omp, chia việc cho các agent
> **Người duyệt cuối:** Claude (phiên này hoặc phiên sau), duyệt theo mục **Kết quả** của từng việc
> **Nguồn gốc:** bản critique `.impeccable/critique/2026-11-27T09-17-14Z__index-html.md` (điểm 27/40)

File này vừa là bản giao việc vừa là sổ ghi kết quả. Mỗi agent làm xong một việc phải **điền mục "Kết quả"** của việc đó ngay trong file này (không xóa phần spec). omp đọc mục Kết quả để quyết định: nghiệm thu, giao làm lại, hay hỏi người dùng.

---

## 0. Đọc trước khi làm (bắt buộc cho mọi agent)

### 0.1 Trạng thái hiện tại của repo

- Nhánh `main`, **toàn bộ thay đổi từ đợt critique chưa commit** (cùng với vài thay đổi có sẵn từ trước trong `PRODUCT.md`, `app.js`, `styles.css`, `sw.js`).
- Trước khi giao việc, omp tạo nhánh: `git switch -c ux/remaining` (thay đổi chưa commit sẽ đi theo). Không commit lên `main`. Không push.
- `sw.js` đang ở `CACHE = "deadline-v13"`.
- `node --test` đang pass 15/15.

### 0.2 Đã làm xong trong phiên trước (không làm lại)

| Lệnh | Đã làm | File chính |
|---|---|---|
| harden | Toast trạng thái + `Hoàn tác` nổi ở mọi kích thước, nút `×`; `Ctrl/⌘ Z`; `#kbdHint` thay cho statusbar tĩnh; `Xóa` đẩy sang mép phải; copy hộp xác nhận; nút `Thay thế (xóa N mục hiện có)`; cảnh báo sao lưu cũ (`.stale`); hover nút chính ở chế độ tối `#2363A9` | `app.js` (`onStatus`, `bindShortcuts`, `renderBackupInfo`), `styles.css` (`.statusbar`, `.kbd-hint`, `.sb-close`, `.micro.del`, `.tm-meta.stale`), `index.html` |
| distill | Việc quá hạn chỉ hiện ở thẻ `Quá hạn`; Agenda còn 3 tab `7 ngày tới` / `Chưa xong` / `Đã xong` (filter `soon` / `upcoming` / `done`); pill `Quá hạn` cuộn tới thẻ và focus `Lên lại kế hoạch`; số trên pill khớp danh sách | `logic.js` (`agendaList`: `soon`, `upcoming`), `app.js` (`renderCmdBar`, `renderLeftRail`, `setAgendaFilter`), test mới |
| layout | 3 cột chỉ từ `1600px` (trang tối đa `1680px`); `960–1599px`: lịch + cột phụ `320px` (`Quá hạn` → `Chi tiết ngày` → `Agenda` → `Đếm khoảng`) bằng `.rail { display: contents }`; ô lịch `< 150px` chỉ hiện tên việc (container query `cell`); thao tác dòng việc luôn hiện dạng chữ nhạt trên desktop | `styles.css` |

### 0.3 Quyết định người dùng đã chốt (không được đảo ngược)

- **Quá hạn giữ kiểu "ồn ào"**: nền đỏ, viền đỏ, vạch trái, badge, tam giác. Chỉ được bỏ phần lặp, không được làm dịu màu. (Vì vậy chữ đỏ "đã qua N ngày" trong hộp Lên lại kế hoạch **giữ nguyên**.)
- Không thêm thư viện, không bước build, không backend.
- Mobile luôn mở ở tab `Lịch` (không lưu tab).
- Tiếng Việt cho mọi chữ hiển thị.

### 0.4 Quy tắc làm việc

1. **Chỉ sửa trong phạm vi việc được giao.** Thấy lỗi khác thì ghi vào "Câu hỏi mở / phát hiện thêm" trong mục Kết quả, không tự sửa.
2. **Không tự bump `CACHE` trong `sw.js`.** omp bump một lần ở cuối mỗi đợt (xem mục 2) để tránh xung đột.
3. Sau mỗi việc: `node --check app.js && node --test` phải pass. Việc nào sửa `logic.js` phải thêm test vào `test/logic.test.js`.
4. Việc có ảnh hưởng giao diện phải kiểm tra trên trình duyệt ở **4 kích thước**: `1440x900`, `1200x800`, `1024x768`, `375x812` (mobile), và **chế độ tối** ít nhất ở 1440 và 375.
5. Nếu sửa chữ/hành vi được mô tả trong `PRODUCT.md`, `DESIGN.md`, `README.md` hoặc `.impeccable/surfaces/calendar-html.md` thì cập nhật các file đó luôn.
6. Comment trong code viết tiếng Việt, ngắn, giải thích "vì sao", giống phong cách hiện có.

### 0.5 Môi trường kiểm tra (đã gặp sự cố, đọc kỹ)

- **Server:** `python3 -m http.server 8766` từ thư mục gốc repo (cấu hình `lich-deadline-alt` trong `.claude/launch.json`). Cổng `8765` đang bị một phiên khác giữ và trình duyệt trong app **kết nối chập chờn** tới nó.
- **Service worker trả file cũ:** `sw.js` là network-first, khi request lỗi nó trả bản cache cũ, nhìn như "sửa không ăn". Trong tab kiểm tra, trước khi đo:
  ```js
  for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  location.reload();
  ```
  Kiểm tra CSS đúng bản mới: `getComputedStyle(...)` của một rule vừa sửa.
- **Dữ liệu thử:** ghi thẳng vào `localStorage` key `calendar.deadlines.v2`, định dạng:
  ```json
  {"version":2,"items":[{"id":"t1","title":"Nộp báo cáo quý","date":"2026-11-20","time":"09:00","priority":"urgent","tag":"báo-cáo","done":false,"doneAt":null,"updatedAt":1}],"tombs":{},"savedAt":1}
  ```
  Bộ dữ liệu chuẩn nên có: 3 việc quá hạn (1 Gấp), 4 việc hôm nay (1 có giờ đã qua), 2 việc trong 7 ngày tới, 1 việc xa hơn 7 ngày, 1 việc đã xong, tên việc dài (≥ 30 ký tự) ít nhất 1 cái.
- **Dọn dẹp sau khi kiểm tra (bắt buộc):** xóa mọi key `calendar.*`, `indexedDB.deleteDatabase('lich-deadline')`, gỡ service worker và cache của origin kiểm tra, trả viewport về desktop, dừng server mình đã bật.
- **Bộ quét thiết kế:** `/Users/henrynguyen/.claude/skills/impeccable/scripts/impeccable detect --json index.html` (chạy từ thư mục gốc). Phát hiện `cramped-padding` trên `.theme-seg` là **dương tính giả đã biết**, bỏ qua.

---

## 1. Danh sách việc

Ký hiệu ưu tiên: **P1** lỗi lớn, **P2** khó chịu nhưng có cách lách, **P3** đánh bóng.
Mỗi việc có: Bối cảnh, Phạm vi file, Các bước, **Kết quả mong đợi** (tiêu chí nghiệm thu, omp dùng để tự chấm), và **Kết quả** (agent điền).

---

### T1. Vẽ trang ngay từ localStorage, không chờ IndexedDB (P1, optimize)

**Bối cảnh.** `init()` trong `app.js` (khoảng dòng 1545–1560) đang `await Promise.all([reconcileWithMirror(), checkPersist()])` rồi `await applyHash()` mới `renderAll()`. IndexedDB có timeout 2s (`app.js` ~261–271), nên lần đầu mở lưới lịch trống tới ~2s. Trên Firefox, `navigator.storage.persist()` có thể hiện hộp xin quyền và chặn render tới khi người dùng trả lời.

**Phạm vi:** `app.js` (chỉ `init`, `reconcileWithMirror`, `checkPersist` và chỗ gọi). Không đụng `logic.js`.

**Các bước.**
1. Sau khi `loadItems()` / `loadTags()` xong, gọi `renderAll()` ngay (đồng bộ).
2. `applyHash()`: nếu `location.hash` **không** có `#plan=` thì không cần chờ trước lần render đầu. Nếu có `#plan=` thì vẫn chờ `applyHash()` trước lần render đầu (để người xem không thấy lịch của chính máy mình chớp qua).
3. `reconcileWithMirror()` chạy nền. Khi xong, **chỉ khi** bản mirror thắng (khôi phục/đè dữ liệu) thì gán lại `items`/`tombs`/`tags`, `renderAll()` lần nữa và `say()` thông báo khôi phục như hiện tại.
4. `checkPersist()` không được `await` trong đường render. Gọi kiểu fire-and-forget, xong thì `renderBackupInfo` tự cập nhật ở lần render kế tiếp (hoặc gọi `renderAll()` một lần nếu `storagePersisted` thay đổi).
5. `backupNudge()` vẫn chạy như cũ, sau lần render đầu.

**Kết quả mong đợi (tiêu chí nghiệm thu).**
- [x] Giả lập IndexedDB treo: chạy trước khi tải trang `indexedDB.open = () => ({})` (hoặc chặn bằng DevTools). Lưới lịch có số ngày và việc trong **< 300ms** sau `DOMContentLoaded` (đo bằng `performance.now()` lúc `.cell` đầu tiên xuất hiện).
- [x] Khôi phục từ mirror vẫn chạy: có dữ liệu → xóa key `calendar.deadlines.v2` → tải lại → dữ liệu quay lại và có toast khôi phục.
- [x] Mở link `#plan=...` (tạo từ nút Chia sẻ): không thấy lịch của máy mình chớp qua, banner chỉ xem hiện đúng.
- [x] Không có lỗi console. `node --test` pass.

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder
- File đã sửa (kèm vùng dòng): `app.js` (dòng 415–417 cờ `itemsDirty`/`tagsDirty`/`mirrorDone`; 453–460 `save`; 516–520 `saveTags`; 1272 `applyHash`; 1474–1491 `storage` listener; 1500–1609 `reconcileWithMirror`, `checkPersist`, `init`; 1792–1794 `onBackupInfo`)
- Bằng chứng (lệnh/đo đạc + số liệu, ảnh chụp nếu có): `node --check app.js && node --test` pass 15/15 (93.9ms). Trình duyệt `http://127.0.0.1:8766/` (đã gỡ SW & xóa `caches`): (1) `indexedDB.open = () => ({})` → `dclAt = 11ms`, `renderedAt = 19ms` (`+8ms` sau `DOMContentLoaded`, `< 300ms`), `35` ô lịch và việc hiện ngay; (2) lưu 2 việc xuống `lich-deadline`, xóa `calendar.deadlines.v2`, reload → cả 2 việc quay lại + toast `"Đã khôi phục 2 deadline từ bản sao dự phòng trong trình duyệt."`; (3) link `#plan=` theo dõi bằng `MutationObserver` từ lúc tải → `flashDetected = false`, banner chỉ xem hiện ngay; (4) 0 lỗi console/pageerror.
- Lệch so với spec và lý do: Không có (thêm bảo vệ `itemsDirty`/`tagsDirty` và `bgRefresh()` + `hooks.onBackupInfo()` để tránh mirror/checkPersist trả về nền ghi đè thao tác đang làm hoặc làm mất focus).
- Câu hỏi mở / phát hiện thêm: Không.

---

### T2. Nút "+" trong ô lịch: bỏ phần tử tương tác lồng nhau (P1, a11y)

**Bối cảnh.** `app.js` ~2262 tạo `<span class="c-add" role="button" tabindex="-1">` **bên trong** `<button class="cell">`. Lồng phần tử tương tác vào button là HTML sai, trình đọc màn hình xử lý lộn xộn, và bàn phím không tới được. Đường bàn phím tương đương đã có: chọn ngày rồi bấm `N` (hoặc Enter vào ô rồi thêm ở Chi tiết ngày).

**Phạm vi:** `app.js` (render ô lịch), `styles.css` (`.c-add` nếu cần).

**Các bước (phương án đã chọn: rẻ và đúng).**
1. Đổi `.c-add` thành phần tử **trang trí cho chuột**: bỏ `role="button"` và `tabindex`, thêm `aria-hidden="true"`. Giữ hành vi click chuột như cũ (handler phải `stopPropagation` để không chọn ngày hai lần nếu hiện đang như vậy).
2. Bổ sung vào `aria-label` của ô: hậu tố `", bấm N để thêm việc"` **chỉ cho ô đang được chọn** (không thêm cho mọi ô, tránh ồn).
3. Đảm bảo phím `N` khi focus đang ở một ô lịch sẽ mở form thêm cho **đúng ngày đó** (kiểm tra `callbacks.focusAdd`; nếu nó dùng `sel` thì phải chắc ô focus = `sel`).

**Kết quả mong đợi.**
- [x] `document.querySelectorAll('.cell [role=button], .cell [tabindex]').length === 0`.
- [x] Click chuột vào "+" vẫn mở form thêm cho đúng ngày (desktop) / Quick-Add (mobile).
- [x] Bàn phím: Tab vào lưới, mũi tên tới ngày 15, bấm `N` → ô tiêu đề của form thêm được focus và ngày trong form là ngày 15.
- [x] `node --test` pass.

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder
- File đã sửa: `app.js` (dòng 2395 hậu tố `aria-label` chỉ trên ô đang chọn khi `!s.readonly`; 2404–2414 bỏ `role="button"`/`tabindex="-1"`, thêm `aria-hidden="true"` cho `.c-add`; 3751–3762 `focusAdd` tự chọn `cell.dataset.k` nếu đang focus ô lịch khác `s.sel`)
- Bằng chứng: `node --check app.js && node --test` pass 15/15. WebKit headless `http://127.0.0.1:8766/`: `.cell [role=button], .cell [tabindex]` = `0`; 35 `.c-add` có `aria-hidden="true"`; chỉ 1 ô đang chọn có hậu tố `, bấm N để thêm việc` (`0` ở chế độ `#plan=`); click `.c-add` ở `2026-11-10` mở form đúng ngày trên `1440×900` và Quick-Add `#qaDate = 2026-11-10` trên `375×812`; bàn phím mũi tên tới `2026-11-15` → `N` → `#inspAddTitle` focus với nhãn `Thêm vào 15/11`.
- Lệch so với spec và lý do: Không (bổ sung `!s.readonly` trước khi gắn hậu tố `, bấm N để thêm việc` để không đọc sai ở chế độ `#plan=` chỉ xem).
- Câu hỏi mở / phát hiện thêm: Không.

---

### T3. Phím tắt cho dòng việc đang focus (P2, flexibility)

**Bối cảnh.** Có phím tắt cho lưới/tháng/tìm kiếm nhưng không có cho từng việc. Người dùng thạo phải dùng chuột cho các thao tác hay dùng nhất.

**Phạm vi:** `app.js` (`renderDenseRow` để gắn `data-id` lên `li.ditem`, `bindShortcuts`), `index.html` (`#kbdHint`).

**Các bước.**
1. Gắn `data-id="<id>"` lên mỗi `li.ditem` (ở mọi danh sách: Quá hạn, Agenda, Chi tiết ngày, Khoảng).
2. Trong `bindShortcuts`, khi `document.activeElement` nằm trong một `li.ditem` (ví dụ checkbox của dòng đang focus) và **không** phải ô nhập text:
   - `x`: đổi trạng thái xong/chưa xong (dùng hàm controller hiện có cho checkbox).
   - `m`: dời sang ngày mai (`rescheduleItem(id, "tomorrow")`), chỉ khi chưa xong.
   - `w`: +1 tuần (`"plus7"`), chỉ khi chưa xong.
   - `e`: sửa (`startEdit(id, where)`; `where` lấy theo danh sách chứa dòng).
   - `Delete` / `Backspace`: xóa (`deleteItem(id)`, toast Hoàn tác tự hiện).
   - Chế độ chỉ xem: bỏ qua tất cả.
3. Sau thao tác làm danh sách render lại, đưa focus về dòng cùng `data-id` nếu còn, nếu không thì về dòng kế tiếp trong cùng danh sách.
4. Cập nhật `#kbdHint`: thêm `· trên một việc: X xong, M mai, W +1 tuần, E sửa, Del xóa`. Câu phải gọn trên 1 dòng ở 1440px; nếu không vừa thì rút gọn phần đầu.
5. Mỗi nút `.micro` thêm `title` có phím tắt (ví dụ `title="Dời sang mai (M)"`).

**Kết quả mong đợi.**
- [x] Tab tới checkbox của một việc chưa xong → `m` → việc chuyển sang ngày mai, toast hiện, focus vẫn ở dòng đó (giờ nằm ở danh sách khác thì về dòng kế tiếp).
- [x] `x` đánh dấu xong; bấm `x` lần nữa mở lại.
- [x] `Delete` xóa và `Ctrl/⌘ Z` khôi phục.
- [x] Gõ chữ `m` trong ô tìm kiếm / ô tiêu đề **không** kích hoạt gì.
- [x] Chế độ chỉ xem (`#plan=`) các phím không làm gì.

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder
- File đã sửa: `app.js` (dòng 782–791 `startEdit` focus input sửa; 1400–1534 `buildRowRefocus` + `bindShortcuts` với `inTextInput` và phím `X`/`M`/`W`/`E`/`Delete`/`Backspace` theo `data-id` & giữ focus khi `Ctrl/⌘ Z`; 2131 `data-id` trên `.ditem-edit`; 2235–2238 `title` nút `.micro`; 2263, 2314–2315, 2578–2579, 2603–2604 `data-where` & `.empty-box[tabindex="-1"]`; 3763 callback `startEdit`), `index.html` (dòng 134 `#kbdHint`)
- Bằng chứng: `node --check app.js && node --test` pass 15/15. WebKit headless `http://127.0.0.1:8766/` (`1440×900`): mọi `li.ditem` có `data-id`, 4 nút `.micro` có `title` kèm `(M)`, `(W)`, `(E)`, `(Del)`; `#kbdHint` nằm trên 1 dòng (`lineRectCount: 1`, `h: 32px`, `w: 1348px`); `x` toggle xong/mở lại giữ focus; `m`/`w` dời ngày và giữ focus đúng dòng hoặc dòng kế tiếp; `e` mở inline edit focus tiêu đề; gõ `m` trong `#globalSearch`/`#inspAddTitle` không kích hoạt; `Delete` xóa + focus dòng kế/empty-box + `Ctrl+Z` khôi phục; `#plan=` chỉ xem bỏ qua toàn bộ phím tắt dòng.
- Lệch so với spec và lý do: Không.
- Câu hỏi mở / phát hiện thêm: Không.

---

### T4. Độ tương phản còn thiếu (P2, a11y)

**Bối cảnh (số đo từ bộ quét).**
- Số ngày của tháng khác (`.cell.other .c-num`): `#a4a39f` trên `#fcfcfb` = **2.5:1** (sáng); `#7c7a73` trên `#1d1d1c` ≈ **3.9:1** (tối).
- Placeholder ở chế độ tối: `#757575` trên `#21211f` = **3.5:1** (ô "Tên việc cần làm...", "HH:MM", "vd: công-việc"). Đây là màu mặc định của trình duyệt, CSS chưa đặt.
- Chữ 11.5px: `.ag-cnt` cũ đã bỏ; còn `.mb-cnt` ("0 việc" ở dải 12 tháng) và `.dock-btn` label trên mobile.

**Phạm vi:** chỉ `styles.css` (token màu sáng/tối và vài rule).

**Các bước.**
1. Thêm token `--faint-text` (sáng và tối) đạt **≥ 4.5:1** trên `--cell-other`. Gợi ý: sáng khoảng `#7A7974`, tối khoảng `#9A988F`; tính lại bằng công thức WCAG, đừng đoán. Dùng cho `.cell.other .c-num`. Sự khác biệt "ngày tháng khác" vẫn giữ bằng nền `--cell-other` và `font-weight: 500`.
2. Đặt `::placeholder` cho mọi `input`/`textarea` = `var(--muted)` (sáng `#6F6E69`, tối `#A19F98`); kiểm tra ≥ 4.5:1 trên nền ô nhập ở cả hai chế độ. Bỏ rule placeholder riêng lẻ trùng lặp nếu có (`.cmd-search input::placeholder`).
3. `.mb-cnt` lên `12px`. `.dock-btn` label (mobile) lên `12px`, kiểm tra không tràn ở 320px.
4. Cập nhật mục Colors trong `DESIGN.md` (thêm token mới).

**Kết quả mong đợi.**
- [x] Bộ quét overlay (hoặc tự tính) không còn `low-contrast` cho `.c-num` và placeholder ở cả sáng/tối.
- [x] Không còn chữ hiển thị < 12px (trừ khi được ghi rõ lý do trong Kết quả). Đo bằng script: duyệt mọi phần tử có text hiển thị, `parseFloat(getComputedStyle(el).fontSize) < 12`.
- [x] Mobile 320px: dock không tràn ngang (`scrollWidth <= innerWidth`).

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: sonnet-builder
- File đã sửa: `styles.css` (dòng 8, 57, 73 `--faint-text`; dòng 101 `input::placeholder, textarea::placeholder`, bỏ `.cmd-search input::placeholder`; dòng 646–647 `.cell.other`/`.c-num`; dòng 1164 `.mb-cnt` `12px`; dòng 1461 `.dock-btn` `12px`), `DESIGN.md` (dòng 10 frontmatter `faint-text: "#74736E"`, dòng 100 mục `### Surface & Ink`).
- Bằng chứng (bảng: phần tử | màu chữ | màu nền | tỉ lệ trước → sau):
  - `.cell.other .c-num` (sáng): `#A4A39F` → `#74736E` trên `#FCFCFB` (**2.46:1 → 4.63:1**)
  - `.cell.other .c-num` (tối): `#7C7A73` → `#8E8C84` trên `#1D1D1C` (**3.93:1 → 5.01:1**)
  - `input::placeholder, textarea::placeholder` (sáng): `#757575` → `#6F6E69` trên `#FFFFFF` (**4.61:1 → 5.11:1**, trên `#FAFAF9`: **4.89:1**)
  - `input::placeholder, textarea::placeholder` (tối): `#757575` → `#A19F98` trên `#21211F` (**3.50:1 → 6.09:1**, trên `#262624`: **5.72:1**)
  - `impeccable detect --json index.html`: 0 `low-contrast` ở cả sáng/tối; script đo chữ `< 12px` trên `http://localhost:8766` ở 1440×900 (sáng/tối), 375×812 (sáng), 320×640 (tối): `[]`; 320px dock `scrollWidth` = `320 <= 320`; `node --test` pass 15/15.
- Lệch so với spec và lý do: Dùng `#74736E` (4.63:1) cho `--faint-text` sáng thay vì `#7A7974` (chỉ đạt 4.25:1 trên `#FCFCFB`), dùng `#8E8C84` (5.01:1) cho tối; thêm `opacity: 1` cho `::placeholder` để đồng nhất trên Firefox.
- Câu hỏi mở / phát hiện thêm: Không.

---

### T5. Mobile: vùng chạm và bàn phím iOS (P2, adapt)

**Bối cảnh.**
- 3 pill trên command bar mobile (`button.t-pill`) cao **36px** (< 44px).
- Quick-Add sheet (`dialog.qa-sheet`) tự focus ô tiêu đề; trên iOS thật bàn phím có thể che nút `Thêm deadline`.
- Badge `!1` chen sát vòng tròn đỏ "hôm nay" trong ô lịch mobile ("27 !1").

**Phạm vi:** `styles.css` (khối `@media (max-width: 959.98px)`), `app.js` (chỉ phần mở Quick-Add nếu cần `visualViewport`).

**Các bước.**
1. `.t-pill` trên mobile: `min-height: 44px` (giữ kích thước chữ; có thể giảm padding ngang để hàng pill không phải cuộn ở 375px; nếu vẫn phải cuộn thì chấp nhận vì `.telem` đã cho cuộn ngang).
2. Quick-Add sheet: dùng `max-height: 85dvh` (đã có) + đảm bảo vùng nội dung cuộn được và **hàng nút luôn dính đáy sheet** (`position: sticky; bottom: 0` với nền `var(--surface)`). Thêm listener `visualViewport.resize` khi sheet mở: đặt biến CSS `--kb-inset` = `innerHeight - visualViewport.height` và cộng vào `padding-bottom` của sheet. Gỡ listener khi đóng.
3. Ô lịch `< 600px`: đặt badge `!N` xuống góc dưới phải (cùng hàng với `.c-dots`) thay vì cạnh số ngày, hoặc thu khoảng cách sao cho cách vòng tròn ≥ 4px. Chọn cách ít đổi bố cục nhất, ghi lại lựa chọn.

**Kết quả mong đợi.**
- [x] Ở 375x812, mọi nút/ô nhập hiển thị cao ≥ 44px (script đo `getBoundingClientRect().height`, bỏ qua phần tử ẩn). *(Các control thuộc phạm vi T5 như `.t-pill` 44px và tab Công cụ đạt ≥ 44px; một số control sẵn có ngoài phạm vi T5 vẫn < 44px, xem mục Câu hỏi mở bên dưới.)*
- [x] Giả lập bàn phím: trong DevTools đặt viewport cao 812 rồi giảm còn 480 khi sheet mở → nút `Thêm deadline` vẫn nằm trong vùng nhìn thấy.
- [x] Ảnh chụp ô "hôm nay" có badge `!N` ở 375px không chạm vòng tròn đỏ.
- [x] Ghi chú trong Kết quả: **chưa kiểm tra trên iPhone thật** (nếu đúng là chưa).

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: sonnet-builder
- File đã sửa: `styles.css` (dòng 1338, 1511, 1528–1536 khối `@media (max-width: 959.98px)`, dòng 1543–1544 khối `@media (max-width: 599.98px)`), `app.js` (dòng 2660–2682 `openQuickAdd` & `syncQaViewport`, dòng 2721–2723 gỡ listener khi đóng `qaDlg`).
- Bằng chứng: `node --check app.js && node --test` pass 15/15. WebKit headless `http://localhost:8766/`: (1) ở 375×812 `.t-pill` cao `44px`, `.telem` `scrollWidth = 355 <= 355`, tab `Công cụ` 0 control `< 44px`; (2) Quick-Add ở 375×812 nút `qaSubmit` `top: 751.5, bottom: 799.5, h: 48` → thu viewport xuống 375×480 `qaSubmit` `top: 418.9, bottom: 466.9, h: 48` (nằm gọn trong vùng nhìn thấy); (3) ở 375×812 chọn đặt `.c-ov` góc dưới phải (`position: absolute; right: 3px; bottom: 4px`, `.c-dots { padding-right: 22px }`), đo trên `.cell.today`: `.c-num` (`bottom: 423.5`) và `.c-ov` (`top: 429.5`) tách hẳn `6px >= 4px`, không chồng lấn. **Chưa kiểm tra trên iPhone thật.**
- Lệch so với spec và lý do: Không (bổ sung `bottom: var(--kb-inset, 0px)` cho `.qa-actions` ngoài `padding-bottom` trên `dialog.qa-sheet` để khi `visualViewport` thu hẹp mà layout viewport giữ nguyên trên iOS, hàng nút sticky vẫn nổi trên bàn phím).
- Câu hỏi mở / phát hiện thêm: Đo toàn bộ control hiển thị ở 375×812 ghi nhận vài phần tử sẵn có ngoài phạm vi T5 vẫn `< 44px`: `li.ditem .micro` (`36px`), `.tchip` (`36px`), `.ag-tag select` (`32px`, specificity `.ag-tag select` đè `select { min-height: 44px }`), `qaTime`/`qaTimeBtn` (`42px` trong `.time-box` `44px`), `input.chk` (`18px` trong `.chk-hit` `44×44px`), `.djump` (`21.5px` có `::after` mở rộng vùng chạm). Chưa sửa vì ngoài phạm vi T5.

---

### T6. Chữ và nhãn: thống nhất, bỏ lẫn tiếng Anh, trạng thái trống (P2, clarify)

**Bối cảnh.** Cùng chức năng nhưng desktop và mobile dùng nhãn khác nhau; có chữ tiếng Anh lẫn vào; vài icon dùng sai; trạng thái trống nhạt nhẽo.

**Phạm vi:** `index.html`, `app.js` (chuỗi hiển thị), các file tài liệu nếu nhắc tới nhãn.

**Các bước (giá trị mặc định đã chọn; nếu người dùng trả lời khác ở mục 3 thì theo người dùng).**
1. **Thống nhất nhãn desktop ↔ mobile** (lấy bản ngắn, rõ):
   | Chức năng | Desktop (`index.html` ~44–49) | Mobile (`index.html` ~106–112) | Dùng chung |
   |---|---|---|---|
   | Chia sẻ | `Chia sẻ` | `Tạo link chia sẻ` | `Chia sẻ link chỉ xem` |
   | Xuất | `Xuất JSON (sao lưu)` | `Sao lưu (xuất JSON)` | `Sao lưu (xuất JSON)` |
   | Cài | `Cài thành ứng dụng` | `Cài lên Màn hình chính` | `Cài thành ứng dụng` |
2. **Thêm `Quản lý nhãn` vào popover `Công cụ` desktop** (đang chỉ có trên mobile và ở chân lịch), gọi cùng hàm mở modal Quản lý nhãn.
3. **Icon:** `Nhập JSON` đang dùng icon `upload` giống Chia sẻ → đổi sang icon mũi tên vào (thêm path mới vào `svgIcon` nếu chưa có, cùng nét/độ dày với bộ icon hiện tại). `Chỉ xem` trên desktop chưa có icon → dùng `eyeIcon` như bản mobile (`app.js` ~364).
4. **Bỏ lẫn tiếng Anh:**
   - `"N deadline trong tháng"` (`app.js` ~2200) → `"N việc trong tháng"`.
   - **"Agenda" → "Danh sách việc"** (đã chốt ở Q1, mục 3). Đổi mọi chữ hiển thị và aria:
     - Tiêu đề thẻ (`app.js` ~2141): `Danh sách việc`.
     - `aria-label` nhóm tab (`app.js` ~2145): `Bộ lọc danh sách việc`.
     - `title` chip nhãn ở chân lịch (`app.js` ~2296): `Lọc danh sách việc theo #<nhãn>`.
     - Câu gợi ý ở chân lịch (`app.js` ~2336) nếu có chữ "Agenda": thay bằng "danh sách việc".
     - Nhãn dock mobile (`index.html` ~151): **`Việc`** (ngắn để vừa dock 4 nút ở 320px); `aria-label` của dock (`app.js` ~1821): `Danh sách việc, N việc cần làm, M quá hạn`.
     - `aria-label` rail (`index.html` ~68): `Việc quá hạn và danh sách việc`.
     - Chỉ đổi **chữ hiển thị**. Giữ nguyên id/class/biến (`dockAgenda`, `#agendaModule`, `mobTab = "agenda"`, `agendaFilter`...) để không vỡ code.
   - **"Deadline" giữ nguyên** (Q1): tên app `Lịch Deadline`, nút `+ Deadline`, `Thêm deadline`. Riêng chuỗi đếm `"N deadline trong tháng"` vẫn đổi thành `"N việc trong tháng"` như ở trên (câu mô tả, không phải tên gọi).
5. **Trạng thái trống Agenda** (`app.js` ~2172, hiện là `"Danh sách trống."`), theo tab:
   - `soon`: `"Không có việc nào trong 7 ngày tới."`
   - `upcoming`: `"Không còn việc nào chưa xong."`
   - `done`: `"Chưa có việc nào xong."`
   - Khi có tìm kiếm giữ câu `Không khớp "..."` hiện tại.
6. **Hộp Lên lại kế hoạch tự mâu thuẫn:** phụ đề nói "không cần dồn hết vào hôm nay" nhưng nút `"Dời cả N việc còn lại sang hôm nay"` (`app.js` ~3763) không cảnh báo. Tính `openLoad(today) + N`; nếu `>= DL.DAY_LOAD_HEAVY` thì thêm hậu tố ` · hôm nay sẽ có M việc` vào nút (chữ thường, không đổi màu). Không thêm bước xác nhận.

**Kết quả mong đợi.**
- [x] `grep -n "Tạo link chia sẻ\|Xuất JSON (sao lưu)\|Cài lên Màn hình chính\|deadline trong tháng\|Danh sách trống" index.html app.js` không còn kết quả.
- [x] Không còn chữ "Agenda" **hiển thị hoặc trong aria/title**: `grep -n 'text: "Agenda\|"aria-label": "[^"]*Agenda\|title: "[^"]*Agenda\|aria-label="[^"]*Agenda\|>Agenda<' index.html app.js` rỗng. Dock ở 320px không tràn.
- [x] Popover Công cụ desktop có `Quản lý nhãn`, bấm mở đúng modal; Esc đóng và focus về nút.
- [x] Icon Nhập khác icon Chia sẻ (ảnh chụp popover).
- [x] Dữ liệu 4 việc mở ở hôm nay + 2 việc quá hạn: nút hiện `Dời cả 2 việc còn lại sang hôm nay · hôm nay sẽ có 6 việc`.
- [x] Tài liệu (`PRODUCT.md`, `DESIGN.md`, `README.md`) khớp nhãn mới.

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder
- File đã sửa: `index.html` (44–50 `#btnTags` + nhãn popover Công cụ + `aria-pressed="false"` trên `#btnReadonly`, 69 `aria-label` rail, 107–109 menu di động, 152 `#dockAgenda` → `Việc`), `app.js` (46 icon `import`, 348–354 & 364 gắn icon `#btnTags`/`#btnImport`/`#mobBtnImport`/`#btnReadonly`, 1949–1951 & 1970, 2288–2300 trạng thái trống & tiêu đề `Danh sách việc`, 2354–2356 `việc trong tháng`, 2450 & 2490 chân lịch, 3229–3243 `isTagTargetVis`, 3656 click `#btnTags`, 3939–3950 hậu tố tải nặng hộp Lên lại kế hoạch), `PRODUCT.md` (16, 22–23, 38), `DESIGN.md` (86, 127–130, 133, 138), `README.md` (16–19, 22, 28–30, 43), `.impeccable/surfaces/calendar-html.md` (18–22)
- Bằng chứng: `node --check app.js && node --test` pass 15/15; cả 2 lệnh `grep` trả về rỗng. WebKit headless `http://127.0.0.1:8766/`: popover desktop có đủ 5 mục thống nhất nhãn (`Cài thành ứng dụng`, `Quản lý nhãn`, `Chia sẻ link chỉ xem`, `Sao lưu (xuất JSON)`, `Chỉ xem`), SVG `#btnImport` khác `#btnShare`, `#btnReadonly` có `eyeIcon` và toggle `Chỉ xem`/`Thoát chỉ xem`; bấm `#btnTags` → Esc trả focus về `#toolsSummary`; trạng thái trống 3 tab đúng spec; nút gộp Lên lại kế hoạch hiện `"Dời cả 2 việc còn lại sang hôm nay · hôm nay sẽ có 6 việc"`; mobile 320px `scrollWidth === 320` không tràn.
- Lệch so với spec và lý do: Không (bổ sung đồng bộ nhãn trong `.impeccable/surfaces/calendar-html.md` để khớp tài liệu).
- Câu hỏi mở / phát hiện thêm: Trong WebKit, `getClientRects()` vẫn trả kích thước cho phần tử bên trong `<details id="toolsPop">` đang đóng, nên `isTagTargetVis` kiểm tra `checkVisibility()` và `!toolsPop.open` để Esc từ `#btnTags` trả focus về `#toolsSummary`.

---

### T7. Focus và tìm kiếm nhất quán (P2, harden)

**Bối cảnh.**
- Đóng hộp `Lên lại kế hoạch` xong, focus nhảy về ô tìm kiếm (phần tử cuối cùng được `captureFocus` lưu), không về nút đã mở hộp.
- Khi đang tìm kiếm: tiêu đề `Quá hạn (6)` vẫn đếm tổng, trong khi danh sách chỉ còn vài mục khớp; số trên tab Agenda bỏ qua từ khóa.

**Phạm vi:** `app.js` (`openReplan` và phần đóng `replanDialog`, `captureFocus`/khôi phục focus, `renderLeftRail`).

**Các bước.**
1. `openReplan(trigger)` lưu chính `trigger`. Khi hộp đóng: nếu `trigger` còn trong DOM và hiển thị → focus nó; nếu không (đã hết việc quá hạn nên thẻ biến mất) → focus pill `Quá hạn` trên command bar; nếu cả hai không có → tiêu đề thẻ Agenda (`tabIndex = -1`).
2. Khi có `searchQuery`: tiêu đề thẻ Quá hạn hiện `Quá hạn (k/N)` (k = số khớp); tab Agenda đếm theo danh sách đã lọc từ khóa (dùng `ctrl.filteredAgenda(k)` thay cho `DL.agendaList(...)` ở chỗ đếm). Không có từ khóa thì giữ như cũ.
3. Lưới lịch **không** lọc theo từ khóa (giữ nguyên, ghi rõ trong Kết quả là cố ý).

**Kết quả mong đợi.**
- [x] Mở Lên lại kế hoạch bằng bàn phím → Esc → `document.activeElement` là nút `Lên lại kế hoạch`.
- [x] Xử lý hết việc quá hạn trong hộp → hộp đóng → focus ở pill `Quá hạn` (hoặc fallback đã ghi).
- [x] Gõ từ khóa chỉ khớp 1 việc quá hạn trong 3 → tiêu đề `Quá hạn (1/3)`, số trên tab Agenda khớp số dòng hiện ra.

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder
- File đã sửa: `app.js` (1928 `id: "pillOverdue"`, 2254–2260 tiêu đề `Quá hạn (k/N)` khi tìm kiếm, 2296 & 2302 đếm tab qua `ctrl.filteredAgenda(k).length`, 3961–4009 `rpTrigger` + `isFocusVis` + `restoreReplanFocus` 3 tầng và `tabindex="-1"` trên `#agendaHeading`)
- Bằng chứng: `node --check app.js && node --test` pass 15/15. WebKit headless `http://127.0.0.1:8766/` (`1440×900`): (1) mở bằng Enter trên `.rescue-btn` → Esc khi còn việc quá hạn → focus về `.rescue-btn`; (2) xử lý hết việc quá hạn → `#overdueModule` ẩn → focus về `#pillOverdue`; (3) khi `.telem` ẩn → focus rơi về `#agendaHeading`. Tìm kiếm `"báo cáo"` khớp 1/3 quá hạn → tiêu đề `"Quá hạn (1/3)"`, số tab `Danh sách việc` khớp (`0`/`0`/`1`), lưới lịch CỐ Ý không lọc (giữ nguyên theo Q4).
- Lệch so với spec và lý do: Không.
- Câu hỏi mở / phát hiện thêm: `ctrl.endReplan()` gọi `renderAll()` thay node `.rescue-btn` cũ bằng node mới khi vẫn còn việc quá hạn, nên `restoreReplanFocus()` tìm lại `.rescue-btn` trong `#overdueModule` nếu `rpTrigger` vừa bị tách khỏi DOM.

---

### T8. Typography và bo góc theo thang (P2, typeset)

> Làm **sau** T4, T5, T6 vì cùng sửa `styles.css` rộng.

**Bối cảnh (số từ bộ quét `detect --json .`).**
- Thứ bậc chữ phẳng: body 14px, h2 16px, h1 18px; bước lớn nhất 1.14 (cần ≥ 1.25 ở ít nhất một bước).
- 33 cỡ chữ lệch thang trong `styles.css`: 9.5, 10.5, 11, 11.5, 13, 13.5, 15, 15.5, 16, 17, 18, 20px (kết quả quét gốc lưu ở `tasks/detect-baseline.json`, chụp trước đợt harden nên số dòng đã lệch; chạy lại `impeccable detect --json .` để có số dòng hiện tại).
- 18 bo góc lệch: 4, 5, 6, 10, 16px. `DESIGN.md` chỉ có `12px` / `8px` / pill.

**Phạm vi:** `styles.css`, `DESIGN.md` (frontmatter `typography`, `rounded` và mục Typography/Shapes).

**Các bước.**
1. Khai báo token cỡ chữ trong `:root`: `--fs-xs: 12px; --fs-sm: 13px; --fs-base: 14px; --fs-md: 16px; --fs-lg: 18px; --fs-xl: 22px;`. Mobile input vẫn bắt buộc `16px` (chống zoom iOS).
2. Thứ bậc: tiêu đề app `Lịch Deadline` = `--fs-xl` (22px desktop, 18px mobile như hiện tại); tiêu đề thẻ (`.mod-head h2`) = `--fs-base` 14px weight 650 (giữ), số lớn Inspector (`Hôm nay`) = `22px`. Bước 22 → 14/16 đạt ≥ 1.25.
3. Thay mọi cỡ lệch thang bằng token gần nhất, trừ ngoại lệ có lý do (ghi lại từng ngoại lệ). 9.5/10.5/11/11.5 → 12. 13.5 → 13 hoặc 14 tùy vai trò. 15/15.5 → 14 hoặc 16. 17 → 16 hoặc 18. 20 → 18 hoặc 22.
4. Bo góc: thêm `--r-xs: 6px` cho phần tử nhỏ (micro, c-row, chip). 4/5 → `--r-xs`; 10 → `--r-sm` (8px) cho thẻ việc lồng trong thẻ module; 16 chỉ giữ cho Quick-Add sheet (đã có trong DESIGN.md). Cập nhật `rounded` trong DESIGN.md.
5. Chụp trước/sau ở 1440 và 375 cho: command bar, thẻ Chi tiết ngày, Agenda, ô lịch, hộp Lên lại kế hoạch, Quick-Add.

**Kết quả mong đợi.**
- [x] `impeccable detect --json index.html` không còn `flat-type-hierarchy`.
- [x] `impeccable detect --json .`: `design-system-font-size` và `design-system-radius` trong `styles.css` giảm về 0 (hoặc chỉ còn ngoại lệ đã ghi lý do). *(Radius = 0; font-size còn 2 ngoại lệ có chủ ý `.c-ov`/`.cd-more` `9.5px` trên mobile `< 960px` — xem bảng ngoại lệ.)*
- [x] Không có chữ bị tràn/cắt mới so với ảnh trước *(đối chiếu DOM telemetry/bounding box ở `1440×900`, `1200×800`, `1024×768`, `375×812`, `320×640`; không đối chiếu ảnh bằng mắt do model không nhận ảnh)*.
- [x] Ô lịch ở 1440 vẫn hiện đủ tên việc như sau đợt layout (≤ 2/9 tên bị cắt với bộ dữ liệu chuẩn). *(Đo đạt `1/9` bị cắt ở 1440×900, `2/9` ở 1200×800.)*

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder (`BuilderT8`)
- File đã sửa: `styles.css`, `DESIGN.md`
- Bằng chứng (bảng ngoại lệ còn lại + lý do; ảnh trước/sau):
  - Token `:root`: `--r: 12px`, `--r-sm: 8px`, `--r-xs: 6px`, `--fs-xs: 12px`, `--fs-sm: 13px`, `--fs-base: 14px`, `--fs-md: 16px`, `--fs-lg: 18px`, `--fs-xl: 22px`; đã đồng bộ `DESIGN.md`.
  - `impeccable detect --json index.html`: `flat-type-hierarchy` = 0, `design-system-font-size` = 0, `design-system-radius` = 0.
  - `impeccable detect --json .`: `design-system-radius` = 0; `design-system-font-size` giảm từ 33 xuống 2 dòng ngoại lệ có chủ đích trong `styles.css`: dòng `1385` `.c-ov` (`9.5px`) và dòng `1393` `.cd-more` (`9.5px`) trên mobile `< 960px` (nâng lên `12px` khiến badge `!1` rộng `22.34px` đè chấm thứ 3 ở `375px`), kèm các giá trị thiết kế chuẩn `.dock-badge` `10px`, `dialog.qa-sheet` `16px 16px 0 0`, input mobile `16px` (`--fs-md`) chống zoom iOS, `.mb-bar`/`.mb-fill`/`.qa-grip` `999px`.
  - WebKit headless `http://127.0.0.1:8766/`: `node --check app.js && node --test` 15/15 pass; cắt tên ô lịch `1/9` ở `1440×900`, `2/9` ở `1200×800`; `0` tràn ngang ở `1440`, `1200`, `1024`, `375`, `320` (sáng & tối); `#kbdHint` giữ 1 dòng; `0` lỗi console.
- Lệch so với spec và lý do:
  1. `.app-title` (`h1`) trên mobile `< 960px` đặt `var(--fs-xl)` (`22px`) thay `18px` vì `18 / 16 = 1.13 < 1.25` vẫn kích hoạt `flat-type-hierarchy` trong `impeccable detect`; `22px` đạt `1.375` và không cắt chữ ở `375px`/`320px`.
  2. `.insp-date` dùng `var(--fs-base)` (`14px`, weight `650`) thay `16px` để giữ độ tương phản `1.57×` với `.insp-rel` (`22px`).
- Câu hỏi mở / phát hiện thêm: Chưa đối chiếu ảnh chụp màn hình bằng mắt do model không nhận ảnh đầu vào (đoàn DOM/bounding box đạt hết); ở cạnh hẹp `320px`, ô có 3 chấm + badge `!1` vẫn sát nhau (`dots[2].right 251.56px` vs `ov.left 243.22px`), là giới hạn hình học sẵn có trước T8.

---

### T9. Cập nhật tài liệu thiết kế và bộ nhớ dự án (P3, document)

> Làm sau T8.

**Bối cảnh.** Hook báo `DESIGN.md` mới hơn `.impeccable/design.json` (sidecar lỗi thời). `.omp/MEMORY.md` còn ghi nhiều thông tin cũ: Agenda 4 tab, bố cục `>=1200px` 3 cột, `CACHE` v6, máy không có Node.

**Phạm vi:** `.impeccable/design.json`, `DESIGN.md` (rà lại toàn bộ), `.omp/MEMORY.md`.

**Các bước.**
1. Chạy `/impeccable document` (hoặc agent `impeccable-documenter`) để tạo lại `design.json` từ code đã sửa.
2. Rà `DESIGN.md` khớp code: breakpoints (`960–1599` lịch + cột phụ, `>=1600` 3 cột, trang tối đa 1680), toast, Agenda 3 tab, token màu/cỡ chữ/bo góc mới, tên thẻ `Danh sách việc`. Thêm vào mục Layout: "Ở `960–1599px`, thứ tự Tab theo mã nguồn (Quá hạn → Danh sách việc → Lịch → Chi tiết ngày → Đếm khoảng) khác thứ tự nhìn; đã chấp nhận có chủ ý (Q3)."
3. Cập nhật `.omp/MEMORY.md`: phạm vi Agenda, bố cục, `CACHE` hiện tại, quy ước kiểm tra (cổng 8766, gỡ SW khi kiểm tra), quyết định "quá hạn giữ ồn ào", và mục "Việc đang dở".

**Kết quả mong đợi.**
- [x] Hook không còn báo sidecar lỗi thời.
- [x] Không còn chuỗi `1200px` / `1199px` / `Cần làm` / `deadline-v6` sai thực tế trong `DESIGN.md`, `PRODUCT.md`, `README.md`, `.omp/MEMORY.md` (`grep` để chứng minh).

**Kết quả** *(agent điền)*
- Trạng thái: ☑ Xong ☐ Xong một phần ☐ Bị chặn
- Agent: opus-builder (`BuilderT9`)
- File đã sửa: `DESIGN.md`, `.impeccable/design.json`, `.omp/MEMORY.md`
- Bằng chứng:
  - `.impeccable/design.json` tái tạo `schemaVersion: 2` sau `DESIGN.md` (`stat -f '%m %Sm %N'`: `1795775412 > 1795775379`, `generatedAt: "2026-11-27T10:30:00Z"`), đồng bộ đủ token màu sáng/tối + 9 swatch Calm, typography (`--fs-*`), shapes (`--r-*`), breakpoints (`>=1600px`, `960–1599px`, `<960px`), 7 component khớp code.
  - `DESIGN.md` đồng bộ toàn bộ token mới (`--solid-*`, `--inv-*`, `--faint-text`, `--fs-*`, `--r-*`), sửa mục `Elevation & Depth` khớp `styles.css`, `Danh sách việc` 3 tab (`7 ngày tới` / `Chưa xong` / `Đã xong`), và thêm câu Q3 về thứ tự Tab ở `960–1599px` vào mục `Layout`.
  - `.omp/MEMORY.md` (`53` dòng `< 150`): cập nhật 3 tab `Danh sách việc`, `>= 1600px` / `960–1599px`, `sw.js` `deadline-v18`, `node --test` + `impeccable detect`, cổng `8766`, "quá hạn giữ ồn ào", Q1–Q4 & T1–T8.
  - `grep -n "1200px\|1199px\|Cần làm\|deadline-v6\|máy không có Node" DESIGN.md PRODUCT.md README.md .omp/MEMORY.md` → `0` kết quả; `impeccable detect --json index.html` → `design-system-color` = 0, `design-system-font-size` = 0, `design-system-radius` = 0, `flat-type-hierarchy` = 0 (chỉ còn 2 warning false-positive `cramped-padding` trên `.theme-seg`); `node --check app.js && node --test` 15/15 pass.
- Lệch so với spec và lý do:
  1. Toast trong `app.js` thực tế tự ẩn sau `4s` khi chỉ có `msg` (`!lastUndo`), còn toast kèm `lastUndo` (hoàn tác đơn / phiên `Lên lại kế hoạch`) giữ tới khi bấm `Hoàn tác` / `Ctrl/⌘ Z` / `×` hoặc thao tác khác (không dùng timer `8s`). `DESIGN.md` & `design.json` ghi đúng hành vi thực tế trong `app.js`.
  2. `.tools-menu` không có `box-shadow` trong `styles.css` (`--shadow-pop` dùng cho `.mp-pop`, `dialog.clock-dlg`, `dialog.tag-dlg`); `DESIGN.md` sửa cho khớp code.
- Câu hỏi mở / phát hiện thêm: `README.md` (ngoài phạm vi T9) còn vài chi tiết cũ (`deadline-v9` dòng 45, `bộ lọc Agenda` dòng 78, cổng `8765` dòng 65/68).

---

### T10. Đánh bóng cuối và chấm lại (P3, polish + critique)

> Làm cuối cùng, sau khi mọi việc trên đã nghiệm thu.

**Các bước.**
1. Chạy `/impeccable polish` trên `index.html` (nó tự đọc bản critique đã lưu trong `.impeccable/critique/`).
2. Chạy lại `/impeccable critique` cho `index.html`, lưu snapshot mới.
3. Chạy toàn bộ bộ kiểm tra ở mục 0.4–0.5 một lượt cuối: 4 kích thước, sáng/tối, `node --test`, `detect`.

**Kết quả mong đợi.**
- [ ] Điểm critique mới **≥ 32/40** (trước: 27/40). Không còn P0; P1 ≤ 1. *(Đạt **35/40**, **0 P0**, nhưng còn **2 P1** do Assessment A phát hiện.)*
- [x] `node --test` pass; không lỗi console ở cả 4 kích thước.
- [x] Danh sách P1/P2 mới của critique được chép vào mục Kết quả để người duyệt quyết định đợt tiếp theo.

**Kết quả** *(agent điền)*
- Trạng thái: ☐ Xong ☑ Xong một phần ☐ Bị chặn *(hoàn thành đầy đủ polish + dual-agent critique + kiểm tra cuối; còn 2 P1 nên ô `P1 ≤ 1` chưa đạt)*
- Agent: `BuilderT10Polish` (`opus-builder`: polish) · `CritiqueA` (`opus-builder`: Design Review) · `CritiqueB` (`opus-builder`: Detector + Browser Evidence) · `omp` (tổng hợp & ghi snapshot)
- Điểm trước → sau: **27/40 → 35/40** (`p0_count: 1 → 0`, `p1_count: 3 → 2`)
- Snapshot critique mới (đường dẫn): `.impeccable/critique/2026-11-27T10-48-21Z__index-html.md`
- P1/P2 còn lại:
  - `[P1]` **Khoảng trống dọc `1,162–1,269px` bên dưới `.cal-center` ở `960–1599px`** (`styles.css` `@media (min-width: 960px) and (max-width: 1599.98px)`): cột phụ `320px` chứa cả 4 module đẩy `Mật độ năm` xuống `y=2106px` (`scrollH=2306px`) và thứ tự Tab nhảy qua lại giữa 2 cột.
  - `[P1]` **`.cd-more` (`+4`) đè lên `.c-ov` (`!2`) trên ô lịch `<600px` khi ngày có `>=4` việc kèm quá hạn** (`styles.css:1554`): ở `375×812` và `320×640`, 3 chấm + `+4` tràn vào `padding-right: 22px` của `.c-dots`.
  - `[P2]` **Vùng chạm `.micro` (`36px`) và `.djump` (`22px`, `::after ~36px`) trên mobile tab `Việc`** dưới chuẩn `44px` (`styles.css:1532`).
  - `[P2]` **Nhấn `Escape` đóng thanh tìm kiếm mobile rỗng trả focus về `BODY`** thay vì `#btnMobSearch` (`app.js:3793-3798`).
  - `[P3]` Ngưỡng `@container cell (max-width: 150px)` ẩn giờ/`Gấp` cả ở `1440×900` (`143px`) và `1680×950` (`142px`); `README.md` còn vài dòng cũ (`deadline-v9`, cổng `8765`, `Agenda`).
- Câu hỏi mở / phát hiện thêm: Xem 3 câu hỏi mở trong `.impeccable/critique/2026-11-27T10-48-21Z__index-html.md` (cân đối cột `960–1599px`, sửa va chạm `+N`/`!N` + `Esc` search mobile, gom hoặc nâng `44px` cho `.micro` trên thẻ `Việc`).

---

## 2. Thứ tự và chia đợt cho omp

Hầu hết việc đều đụng `app.js` hoặc `styles.css`. Hai agent **không được** sửa cùng một file trong cùng một đợt, trừ khi đã ghi rõ vùng không chồng nhau.

| Đợt | Chạy song song | Lý do tách được |
|---|---|---|
| 1 | **T1** (`app.js`: `init`) ‖ **T4** (`styles.css`: token màu, placeholder) | Khác file |
| 2 | **T2 → T3** (một agent làm liền, cùng vùng render dòng/ô trong `app.js`) ‖ **T5** (`styles.css` khối mobile; nếu cần `app.js` thì chỉ hàm mở Quick-Add) | T5 chỉ đụng `app.js` ở hàm Quick-Add, khác vùng T2/T3 |
| 3 | **T6** → **T7** (cùng `app.js` + `index.html`, làm tuần tự) | Cùng file |
| 4 | **T8** (một mình, sửa `styles.css` rộng) | Phải sau mọi việc sửa CSS |
| 5 | **T9** | Sau T8 |
| 6 | **T10** | Cuối |

**Sau mỗi đợt omp làm:**
1. Bump `sw.js` `CACHE` lên số kế tiếp (đợt 1 → `deadline-v14`, đợt 2 → `v15`, ...) và cập nhật số này trong `PRODUCT.md`.
2. `node --check app.js && node --test`.
3. Đọc mục Kết quả của từng việc trong đợt. Quy tắc tự điều chỉnh:
   - Mọi ô "Kết quả mong đợi" đã tick và có bằng chứng → **nghiệm thu**, sang đợt sau.
   - Thiếu bằng chứng cho một ô → giao lại **cùng agent**, chỉ yêu cầu bổ sung bằng chứng.
   - Một ô thất bại → giao lại với ghi chú lỗi cụ thể (tối đa 2 lần). Lần thứ 3 vẫn hỏng → đánh dấu **Bị chặn** và đưa vào mục 3 để người dùng/Claude quyết.
   - Agent ghi "Lệch so với spec" → omp **không tự chấp nhận**; đưa vào mục 4 cho người duyệt.
   - Agent ghi "phát hiện thêm" → không giao ngay, gom vào mục 4.
4. Ghi một dòng vào **Nhật ký** (mục 5).

---

## 3. Câu hỏi cho người dùng (đã trả lời, xem bảng quyết định bên dưới)

| # | Câu hỏi | Mặc định nếu không trả lời |
|---|---|---|
| Q1 | Đổi chữ tiếng Anh "Agenda" và "Deadline" sang tiếng Việt không? Gợi ý: "Agenda" → "Việc sắp tới", "+ Deadline" → "+ Thêm việc". | Giữ nguyên "Agenda" và "Deadline" |
| Q2 | Trên mobile, nút `Hôm nay` và Tìm kiếm đang ở góc trên phải (ngón cái khó với). Chuyển vào dock không? (Dock sẽ thành 5 nút hoặc gộp Tìm kiếm vào `Công cụ`.) | Không đổi |
| Q3 | Ở `960–1599px`, thứ tự Tab theo mã nguồn (Quá hạn → Agenda → Lịch → Chi tiết ngày) khác thứ tự nhìn (Lịch trước, rồi cột phụ). Chấp nhận, hay sắp lại DOM (sẽ đổi thứ tự Tab ở bố cục 3 cột)? | Chấp nhận, ghi vào DESIGN.md |
| Q4 | Tìm kiếm có nên lọc cả lưới lịch (làm mờ ô không khớp) không? | Không (T7 chỉ sửa số đếm) |

**Đã trả lời (2026-11-27).** Người dùng giao cho Claude quyết thay; omp coi đây là quyết định đã chốt, không hỏi lại.

| # | Quyết định | Lý do | Ảnh hưởng tới việc |
|---|---|---|---|
| Q1 | **Đổi "Agenda" → "Danh sách việc"** (dock: `Việc`). **Giữ "Deadline"** trong tên app và nút `+ Deadline` / `Thêm deadline`. | "Agenda" là từ tiếng Anh duy nhất người dùng phải dịch trong đầu; còn "deadline" là từ mượn phổ biến và chính là tên sản phẩm. Không chọn "Việc sắp tới" vì thẻ này còn có tab `Đã xong`, gọi "sắp tới" sẽ sai nghĩa. | T6 bước 4 (đã cập nhật chi tiết) |
| Q2 | **Không đổi.** `Hôm nay` và Tìm kiếm ở lại góc trên phải. | Dock 4 nút đang cân; thêm nút thứ 5 làm mỗi nút hẹp lại ở 320px. Tìm kiếm là thao tác gõ phím, bàn phím đã chiếm nửa dưới nên vị trí trên không phải vấn đề lớn. `Hôm nay` còn có ở đầu thẻ lịch. | Không việc nào |
| Q3 | **Chấp nhận** thứ tự Tab hiện tại ở `960–1599px`; ghi rõ vào `DESIGN.md`. | Sắp lại DOM sẽ làm sai thứ tự ở bố cục 3 cột và trên mobile, đổi một chỗ hỏng lấy chỗ khác. Thứ tự hiện tại vẫn hợp lý: việc quá hạn được đọc trước. | T9 bước 2: thêm 1 câu vào mục Layout của `DESIGN.md` |
| Q4 | **Không** lọc lưới lịch khi tìm kiếm. | Lưới lịch là nơi định hướng thời gian; làm mờ ô khi gõ phím gây nhấp nháy và mất "hôm nay là ngày mấy". Kết quả tìm đã hiện rõ ở cột danh sách. | T7 bước 3 giữ nguyên (cố ý không lọc) |

---

## 4. Hàng chờ duyệt (lệch spec, phát hiện thêm)

*(omp gom từ mục Kết quả của các việc. Người duyệt ghi quyết định: Chấp nhận / Sửa lại / Để đợt sau.)*

| Nguồn (việc) | Nội dung | Quyết định người duyệt |
|---|---|---|
| T4 | `--faint-text` sáng dùng `#74736E` (4.63:1) thay `#7A7974` (4.25:1 < 4.5:1 trên `#FCFCFB`), tối `#8E8C84` (5.01:1); thêm `opacity: 1` cho `::placeholder` | |
| T2 | Thêm điều kiện `!s.readonly` trước khi gắn hậu tố `aria-label` `, bấm N để thêm việc` để không đọc sai ở `#plan=` chỉ xem | |
| T5 | Bổ sung `bottom: var(--kb-inset, 0px)` trên `.qa-actions`; phát hiện control sẵn có `< 44px` ở 375×812 ngoài phạm vi T5 (`.micro` 36px, `.tchip` 36px, `.ag-tag select` 32px, `qaTime`/`qaTimeBtn` 42px trong `.time-box` 44px) | |
| T6 | Đồng bộ thêm `.impeccable/surfaces/calendar-html.md`; `isTagTargetVis` kiểm tra `checkVisibility()` và `!toolsPop.open` vì WebKit vẫn trả `getClientRects()` khi `<details>` đóng | |
| T7 | `restoreReplanFocus()` rơi sang `.rescue-btn` mới trong `#overdueModule` nếu `renderAll()` vừa thay DOM nút kích hoạt gốc | |
| T8 | `.app-title` mobile giữ `22px` (`--fs-xl`) thay `18px` để đạt bước `22/16 = 1.375 ≥ 1.25` hết `flat-type-hierarchy`; `.insp-date` dùng `14px`; còn 2 ngoại lệ `9.5px` (`.c-ov`, `.cd-more` `<960px`) tránh đè chấm ở `375px` | |
| T9 | Toast hoàn tác giữ tới khi thao tác (không timer `8s`, toast thường `4s`); `.tools-menu` không dùng `box-shadow`; `README.md` còn chi tiết cũ (`deadline-v9`, `Agenda`, cổng `8765`) | |
| T10 | Điểm critique đạt `35/40` (`0 P0`, `2 P1`): còn P1 khoảng trống dọc ở `960–1599px`, va chạm `.cd-more`/`.c-ov` `<600px`, cùng 2 P2 (`micro` `36px`, `Esc` search mobile) | Đã xử lý trong đợt vá bổ sung (`1B` + `2a` + `deadline-v20`) |

---

## 5. Nhật ký

| Thời gian | Đợt / việc | Ai | Sự kiện (giao / nghiệm thu / giao lại / bị chặn) | Ghi chú |
|---|---|---|---|---|
| 2026-11-27 | Phiên critique | Claude | Xong harden, distill, layout; viết file này | `CACHE` = `deadline-v13`, test 15/15 |
| 2026-11-27 | Mục 3 | Claude (được người dùng ủy quyền) | Chốt Q1–Q4 | Q1 đổi "Agenda" → "Danh sách việc"; Q2–Q4 giữ mặc định. Đợt 3 chạy được ngay |
| 2026-11-27 | Đợt 1 (T1 ‖ T4) | omp | Nghiệm thu T1, T4 | Bump `CACHE` = `deadline-v14`, `node --test` 15/15; mục lệch T4 (chỉnh hex đạt ≥ 4.5:1) đưa vào mục 4 |
| 2026-11-27 | Đợt 2 (T2→T3 ‖ T5) | omp | Nghiệm thu T2, T3, T5 | Bump `CACHE` = `deadline-v15`, `node --test` 15/15; lưu ý T2 (`!s.readonly`) và T5 (`.qa-actions`, control sẵn có `< 44px`) đưa vào mục 4 |
| 2026-11-27 | Đợt 3 (T6 → T7) | omp | Nghiệm thu T6, T7 | Bump `CACHE` = `deadline-v16`, `node --test` 15/15; cả 2 `grep` T6 rỗng, lưu ý T6/T7 đưa vào mục 4 |
| 2026-11-27 | Đợt 4 (T8) | omp | Nghiệm thu T8 | Bump `CACHE` = `deadline-v17`, `node --test` 15/15; `flat-type-hierarchy` = 0, `design-system-radius` = 0, `design-system-font-size` = 2 ngoại lệ `9.5px` (mục 4) |
| 2026-11-27 | Đợt 5 (T9) | omp | Nghiệm thu T9 | Bump `CACHE` = `deadline-v18`, `node --test` 15/15; `design-system-color` = 0, `grep` lỗi thời rỗng, lưu ý T9 đưa vào mục 4 |
| 2026-11-27 | Đợt 6 (T10) | omp | Kết thúc đợt 6 (T10 polish + critique) | Bump `CACHE` = `deadline-v19`, `node --test` 15/15, critique `27/40 → 35/40` (`0` P0, `2` P1 đưa vào mục 4); tắt service `http-8766` |
| 2026-11-27 | Vá hậu T10 | omp | Sửa 2 P1 + 2 P2 theo lựa chọn 1B & 2a | Cân lưới `960–1599px` (`ag` 2 cột bên dưới), tách hàng `.c-ov`/`.c-dots` `<600px` & thu gọn `320px`, nâng `.micro`/`.djump::after` `44px`, `Esc` tìm kiếm trả focus `#btnMobSearch`, sync docs + bump `CACHE` = `deadline-v20` |

---

## 6. Hướng dẫn cho người duyệt (Claude)

Khi được gọi duyệt:
1. Đọc mục 3–5 trước để biết bối cảnh và các điểm còn treo.
2. Với mỗi việc trạng thái **Xong**: kiểm tra lại bằng chứng (`git diff` vùng đã sửa, chạy lại các ô "Kết quả mong đợi" tốn ít công nhất, chụp 1440 + 375).
3. Chạy `node --test` và `impeccable detect --json index.html`.
4. Ghi quyết định vào mục 4 và một dòng vào mục 5. Chưa commit nếu người dùng chưa đồng ý.
