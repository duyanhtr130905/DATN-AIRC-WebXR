# Trạng thái dự án · 01/12/2026

**Ứng viên P507 R5 Compact · IN_REVIEW.** Draft PR #35 là ứng viên bàn giao kỹ thuật. Bản rà soát độc lập tại review base còn yêu cầu chỉnh hồ sơ. Lượt hoàn thiện đã xác nhận 92/92 PostgreSQL Windows trên review base và bổ sung hồ sơ D01–D09. [Checkpoint, phạm vi bằng chứng và nguồn xuất bản](evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản) · [Draft PR #35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35).

**Hoàn thiện AIRC local/synthetic · IN_PROGRESS.** Nhánh `feat/airc-product-completion` kế thừa exact HEAD `f5528c7` của Draft PR #35. Migration 0008–0010 bổ sung lifecycle Room Package, Visitor v2, Questions và Feedback. Product preview có consent độc lập và màn hình operator để xử lý câu hỏi, xem phiên, phân tích và xuất báo cáo. Oracle local đối chiếu 50 phiên, 100 Room Visit và 1.000 client event ID. Fixture thứ hai kiểm ở API/DB. P507 hiện là adapter duy nhất có trong build Viewer. [D04](design/D04-SDD.md) · [D08](testing/D08-TEST-RTM.md) · [D09](deployment/D09-OPERATIONS.md).

| Milestone | Trạng thái và điều kiện còn lại |
| --- | --- |
| M0 | DONE / MERGED theo nghiệm thu nền tảng. PoC A/B lịch sử phục hồi từ commit nghiên cứu. |
| M1 | DONE / MERGED theo phạm vi synthetic. Catalog/State/Realtime giữ regression. |
| M2 | DONE / MERGED cho functional prototype R4 cũ. R5 là ứng viên phát triển, visual sign-off còn chờ. Issue #22 là hạng mục vault R4 lịch sử. |
| M3 | Technical Admin/manual-first đã merge #25 và closure #32. R5 Catalog 150 trong Draft #35. Field #2/#3 vẫn BLOCKED. |
| M4 | Technical M4 synthetic và correction #32 đã merge. Visitor P507/Feedback thật còn BLOCKED do policy và quyền. |
| M5 | WebXR kỹ thuật có trong main qua #32; R5 và full IWER trên Draft #35. Thiết bị AR #4/HMD #5 chưa nghiệm thu. |
| M6 | Có Room Package readiness trong #37 → #35. Mở rộng ≥3 phòng, nguồn thật, test đại diện và nghiệm thu MT1–MT3 BLOCKED. |
| M7 | Theo Roadmap 2.0. Bộ hồ sơ hỗ trợ viết luận văn đang trong Draft PR để review. |

MT1–MT3 giữ nguyên [ngưỡng và protocol gốc](02-requirements-kpi.md). Kết quả local R5, R4 prototype, synthetic Oracle và IWER giữ phạm vi kỹ thuật riêng. [Field blockers](closure/FIELD-AND-KPI-PROTOCOL.md) · [Visitor policy](closure/VISITOR-POLICY.md) · [Docs chính thức](README.md).

## Hành động tiếp theo

1. Independent review exact HEAD, bản demo loopback, bộ D01–D09 và ZIP evidence. Owner quyết định cách xử lý các Draft PR phụ thuộc sau review.
2. Chốt visual R5 và các issue layout #20/#33, Visitor/Feedback policy, quyền dữ liệu #2/#3 và số phòng #1.
3. Chốt thiết bị #4/#5 và protocol giảng viên trước phép đo chính thức. Dùng [Roadmap](ROADMAP.md) để chọn công việc có quyền tiếp tục.

Các snapshot trước hợp nhất truy xuất từ [PROJECT_STATUS ở baseline](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/PROJECT_STATUS.md).
