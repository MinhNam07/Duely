---
target: box checklist
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:/Users/henrynguyen/Duely/src/ui/task-row.ts"
target_fingerprint: "sha256:efa9572f3df017b9c9a087bdd681fc5637d939b72d42fff91d39c38341360038"
target_path: /Users/henrynguyen/Duely/src/ui/task-row.ts
timestamp: 2026-11-28T14-38-20Z
slug: src-ui-task-row-ts
---
Method: dual-agent (A: ChecklistDesignA · B: ChecklistEvidenceB)

## Đánh giá box checklist

**Nên thiết kế lại cách box thể hiện trạng thái, không thay cách nhập.** Box phù hợp với Duely ở chỗ người dùng có thể tách một deadline thành các bước ngay trong form, bằng Enter hoặc dán nhiều dòng. Nhưng khi mở, `− Checklist` vẫn là một nút rời; vòng tròn rỗng trông giống ô đánh dấu dù không bấm được; nút `Xóa` có mặt ngay cả khi dòng đầu còn trống. Box đang trông giống checklist để *thực hiện* hơn là nơi để *soạn* các bước.

| # | Tiêu chí Nielsen | Điểm | Nhận định |
|---|---|---:|---|
| 1 | Phản hồi trạng thái | 3 | Có trạng thái mở/đóng; khi thu gọn không cho biết nháp còn bước nào. |
| 2 | Khớp với cách người dùng hiểu | 3 | “Thêm bước” rõ; vòng tròn rỗng gợi nhầm thao tác đánh dấu. |
| 3 | Quyền kiểm soát | 3 | Thu gọn giữ nháp; Chi tiết ngày có Hoàn tác một mức, Quick‑Add không có. |
| 4 | Nhất quán | 3 | Hai form dùng chung editor; ký hiệu trong nháp và checkbox khi đã lưu dễ bị đọc như cùng một loại điều khiển. |
| 5 | Ngăn lỗi | 3 | Có giới hạn 20 dòng / 120 ký tự; dán vượt giới hạn bị từ chối trước khi ghi vào nháp. |
| 6 | Dễ nhận ra thao tác | 3 | `Thêm bước` và `Xóa` có chữ; chỉ dòng đầu có placeholder. |
| 7 | Hiệu quả thao tác | 3 | Enter chuyển hoặc thêm dòng; dán nhiều dòng không cần nhập từng bước. |
| 8 | Tối giản | 3 | Một khung với vạch phân dòng là đủ; marker và nhãn `Xóa` lặp cạnh tranh với nội dung khi danh sách dài. |
| 9 | Phục hồi lỗi | 2 | Báo đúng giới hạn và giữ nháp, nhưng chưa chỉ ra dòng nào quá dài khi dán. |
| 10 | Trợ giúp tại chỗ | 2 | Placeholder hướng dẫn bắt đầu; chưa gợi ý Enter hoặc dán danh sách. |
| | **Tổng** | **28/40** | **Nền tảng tốt; điểm chỉ để tham khảo.** |

### Ưu tiên trong box

1. **P2 — Phân biệt soạn bước với đánh dấu hoàn thành.** Vòng tròn rỗng 8 px không tương tác. Dùng số thứ tự hoặc bỏ marker để ô nhập là điểm nhìn chính; dành checkbox cho việc đã lưu. `$impeccable shape`.
2. **P2 — Thu gọn mà vẫn biết nháp còn đó.** Khi đóng, nhãn giống hệt trạng thái chưa nhập. Cho tiêu đề và vùng nhập thành một cụm; cân nhắc hiện số bước có nội dung khi thu gọn. `$impeccable clarify`.
3. **P2 — Giảm sức nặng của `Xóa` trên từng dòng.** Nút đang ngang hàng với việc nhập ngay cả trên dòng trống. Giữ thao tác xóa dễ tìm, nhưng để nó đứng sau nội dung về thị giác; không dựa vào hover hay vuốt. `$impeccable quieter`.
4. **P3 — Làm rõ vì sao không thêm được dòng thứ 21.** Hiện `Thêm bước` bị khóa ở giới hạn. Chỉ cần giải thích tại chỗ khi chạm giới hạn, không cần bộ đếm thường trực. `$impeccable clarify`.

Không phát hiện P0/P1 trong phạm vi đã kiểm tra. **Nên giữ:** một dòng khi mở, ô nhập native và dán nhiều dòng mà không ghi đè các bước khác. Tải nhận thức thấp lúc bắt đầu; khi danh sách dài, các nút `Xóa` lặp và phần cuộn là rủi ro thiết kế, chưa phải lỗi đã tái hiện. Người mới dễ nhầm vòng tròn với checkbox; người nhập nhanh hưởng lợi từ Enter và paste nhưng phải tự khám phá; người dùng bàn phím có nhãn trường theo số bước, nhưng chưa kiểm VoiceOver thực tế.

**Để chốt Shape:** Khi thu gọn, nên hiện số bước để nhắc còn nháp hay giữ nhãn không đổi? Hai form nên nhận cùng thiết kế hay chỉ đổi Chi tiết ngày?
