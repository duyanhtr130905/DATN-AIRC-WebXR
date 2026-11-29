# Quyết định phạm vi P507 synthetic product data — 29/11/2026

Chủ dự án giao mở rộng kỹ thuật P507 synthetic/local để hoàn thiện M3/M4 và chuẩn bị M6. Nhánh dữ liệu phụ thuộc Draft PR #34 tại documentation HEAD `dde2d1d`. [PR #35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35) độc lập và giữ phạm vi UI. Frozen R4 và R5 compact là đầu vào đã ghim.

**Triển khai trong phạm vi được giao.** Dùng bảng Catalog/CurrentState/History/Outbox hiện hành. Bổ sung seed có version và giữ UUID R4. Publication synthetic tiếp tục dùng CLI trên PostgreSQL loopback có guard, với payload công bố được chọn tường minh. Giữ Admin private và API/WS public read-only. Không cần Alembic migration hay cơ chế xác thực mới để hoàn thành phần này.

**Chờ phê duyệt riêng.** [ADR-0002](0002-m4-synthetic-visitor-scope.md) và [Visitor Policy](../closure/VISITOR-POLICY.md) giới hạn thu thập P507 và nội dung tự do. Chủ dự án, người có thẩm quyền dữ liệu AIRC và người duyệt protocol cần xác nhận scope P507, opt-in, retention/xóa và quyền đọc trước khi triển khai contract visitor/feedback mới. Việc đưa private Admin observation sang public bằng HTTP cần duyệt contract, actor và audit riêng. Phần thực địa M3, policy khách thật và KPI M6 tiếp tục theo Roadmap hiện hành.

[Contract backend và proposal bị chặn](../m3/P507-SYNTHETIC-PRODUCT-DATA-V1.md)
