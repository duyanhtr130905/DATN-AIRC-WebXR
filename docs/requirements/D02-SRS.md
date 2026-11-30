# D02 — Software Requirements Specification (SRS)

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật `67411c9` · IN_REVIEW**

Phạm vi là bản sao số không gian AIRC với Catalog, Viewer, trạng thái và lưu vết. Bản chạy local hiện phục vụ P507 R5 Compact và fixture M4 synthetic. Tài liệu phân tích yêu cầu từ [KPI gốc](../02-requirements-kpi.md), [Roadmap 2.0](../ROADMAP.md), [ADR](../decisions/0001-technology-options.md) và code sau tái cấu trúc. Dòng ghi “suy từ source” cần xác nhận nếu được dùng như yêu cầu nghiệp vụ chính thức.

**Thuật ngữ.** Logical ID là định danh đối tượng trong manifest. UUID chuẩn là khóa đối chiếu Catalog. UNPLACED là ID giữ trong hồ sơ mà không xuất hiện trong tập 150 đối tượng đã bố trí. Provenance mô tả nguồn, phân loại và quyền công bố. CAS ghi phiên bản có điều kiện. Outbox lưu thông báo trong cùng giao dịch. ACK xác nhận từng client event ID. Proof là bí mật chứng minh quyền với phiên synthetic.

**Actors.** Khách, vận hành Admin, đầu mối AIRC, chủ dự án/giảng viên và người bảo trì. Client trao đổi với API qua REST public/private và WebSocket. R5 dùng Room Package, GLB, manifest. PostgreSQL quản lý Catalog, quan sát, lịch sử, outbox và phiên M4. Vận hành loopback theo [D09](../deployment/D09-OPERATIONS.md).

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Actor · ưu tiên | AS-IS / TO-BE | UC · Kiểm thử |
| --- | --- | --- | --- | --- | --- |
| FR-01 | Chọn phòng và mở Viewer. P507 mở được từ Spaces, vị trí room chưa khảo sát hiện khóa. | UI ADR, M6 | Khách · cao | IMPLEMENTED một phòng | UC-01 · TC-01 |
| FR-02 | Điều hướng Web3D bằng chuột/phím, có reset và danh sách khi canvas không khả dụng; chuyển selection không reset pose. | M5, UI ADR | Khách · cao | IMPLEMENTED | UC-02 · TC-02 |
| FR-03 | Chọn đối tượng từ danh sách/ray; inspector chỉ báo xác thực khi logical ID, UUID, phòng, loại và revision khớp. | R5, UI ADR | Khách · cao | IMPLEMENTED | UC-03 · TC-03 |
| FR-04 | Kéo, ngồi, rời và cất 34 ghế R5 theo trạng thái, collider và thao tác hợp lệ. | R5 | Khách · cao | IMPLEMENTED, visual owner pending | UC-04 · TC-04 |
| FR-05 | Hiện thông tin public, provenance, freshness và cảnh báo stale; không đưa nội dung private sang Viewer. | M3, UI ADR | Khách · cao | IMPLEMENTED synthetic | UC-05 · TC-05 |
| FR-06 | Đề nghị AR/VR khi khả dụng và có user gesture; cho thoát, khôi phục hoặc quay lại Web3D an toàn. | M5 | Khách · cao | IMPLEMENTED kỹ thuật, XR field BLOCKED | UC-06 · TC-06 |
| FR-07 | Khi GLB/manifest thiếu hoặc lỗi hash, báo unavailable, giữ điều hướng danh sách và cho retry. | R5, source | Khách · cao | IMPLEMENTED | UC-07 · TC-07 |
| FR-08 | Operator đăng nhập loopback, dùng session cookie, yêu cầu đúng origin/CSRF với thao tác ghi, hết hạn hoặc logout thu hồi session. | M3 | Admin · cao | IMPLEMENTED local | UC-08 · TC-08 |
| FR-09 | Quản lý Catalog manual-first, giữ UUID; archive bản ghi riêng và lọc bản ghi đã ẩn khỏi public. | M3 | Admin · cao | IMPLEMENTED | UC-09 · TC-09 |
| FR-10 | Ghi quan sát có source, observed time và expected version; xung đột 409 giữ draft; cập nhật state/history/outbox nhất quán. | M3, M1-B | Admin · cao | IMPLEMENTED synthetic | UC-10 · TC-10 |
| FR-11 | Đọc lịch sử theo phiên bản/hàng tiếp theo với visibility thích hợp và thông tin nguồn. | M1-B, M3 | Admin/khách · cao | IMPLEMENTED | UC-11 · TC-10 |
| FR-12 | Nhận snapshot/delta sau kết nối; phát hiện lệch chuỗi, retry/reconcile và bù từ REST khi cần. | M1-B/C, UI ADR | Khách/Admin · cao | IMPLEMENTED | UC-12 · TC-11 |
| FR-13 | Tạo phiên synthetic sau opt-in rõ ràng, mỗi lần bắt đầu logic có một server session_start; proof gắn vào phiên. | M4 scope | Khách demo · cao | IMPLEMENTED fixture | UC-13 · TC-12 |
| FR-14 | Khôi phục phiên synthetic khi reload hợp lệ; xử lý proof mất hoặc bị thu hồi và storage lỗi. | M4 scope | Khách demo · cao | IMPLEMENTED fixture | UC-14 · TC-12 |
| FR-15 | Lưu offline theo client event ID; chỉ xóa event ACK hợp lệ, retry không trùng, vẫn kết thúc được sau 128 interaction chờ. | M4, PR #32 | Khách demo · cao | IMPLEMENTED fixture | UC-15 · TC-12 |
| FR-16 | Lưu phiên sản phẩm P507 cần consent, event allowlist, proof recovery, TTL và quyền dữ liệu được chốt. | Visitor policy dự thảo | Khách · cao | TO-BE/BLOCKED | UC-16 · TC-13 |
| FR-17 | Câu hỏi/feedback cần quy định free text, đọc/ghi/xóa, chống lạm dụng và export. | Visitor policy dự thảo | Khách/Admin · chờ duyệt | TO-BE/BLOCKED | UC-17 · TC-13 |
| FR-18 | Operator xem báo cáo synthetic theo cửa sổ UTC, đối chiếu chi tiết và export CSV/JSON với count có thể tính lại. | M4 scope | Admin · cao | IMPLEMENTED fixture | UC-18 · TC-14 |
| DR-01 | Xác minh package trước onboarding; 150 UUID bố trí, giữ 121 + 29 UUID, 2 UNPLACED ngoài tập và tái chạy không mất dữ liệu. | R5, M6 tooling | Bảo trì · cao | IMPLEMENTED | UC-19 · TC-15 |
| NFR-01 | Dùng keyboard/focus rõ, trạng thái screen-reader, responsive, điều khiển có nhãn; kiểm thủ công các node axe incomplete. | UI ADR, source | Khách/Admin · cao | IMPLEMENTED từng phần | UC-01 · TC-16 |
| NFR-02 | Chỉ phục vụ local demo từ loopback, xác minh asset bằng hash, cô lập credentials/private data và gate Visitor. | ADR, R5 | Bảo trì · cao | IMPLEMENTED local | UC-08 · TC-08 |
| NFR-03 | Mở rộng theo Room Package và identity riêng; nghiệm thu ≥3 phòng từ dữ liệu thực đủ quyền. | M6, MT1-01 | AIRC/Bảo trì · cao | TEST_ONLY registry, field BLOCKED | UC-19 · TC-17 |
| NFR-04 | Giữ ngưỡng, workload và protocol MT1–MT3 đang có; cần xác nhận protocol thực địa trước kết luận. | KPI | Giảng viên · cao | BLOCKED field/KPI | UC-19 · TC-17 |

## Quy tắc nghiệp vụ và chấp nhận

1. Chỉ public snapshot/delta của bản ghi đủ visibility. Private Admin có stream cursor riêng. Mẫu synthetic mang provenance synthetic và gắn scope demo.
2. Asset R5 và Catalog là hai cổng độc lập. Có GLB hợp lệ vẫn có thể thiếu Catalog. Ứng viên giữ cảnh báo unseeded, invalid mapping, stale và unavailable.
3. Thao tác ghi Admin yêu cầu profile cho phép, session hợp lệ, origin và CSRF; cập nhật đồng thời áp dụng expected version. Việc công bố synthetic được giới hạn theo CLI hiện hành.
4. M4 lưu định danh giả danh cho mục đích test. Mở thu thập P507/feedback cần phê duyệt mục đích, consent, proof, retention, deletion, access và export.
5. Tiêu chí usability, hiệu năng và reliability chính thức giữ tại [02 — Requirements và KPI](../02-requirements-kpi.md). Bằng chứng test synthetic là điều kiện kỹ thuật của [D08](../testing/D08-TEST-RTM.md).

## Quản lý thay đổi

Gắn ID yêu cầu, actor, nguồn phê duyệt, tiêu chí và nguyên nhân trước khi đổi contract. Cập nhật D03–D08 khi thay định danh, route, schema hoặc test. Hồ sơ phân tích đưa ra TO-BE cho phần còn mở. [D03](../analysis/D03-USE-CASES.md) · [D08](../testing/D08-TEST-RTM.md) · [Quy trình](../README.md#quy-trình-thay-đổi)
