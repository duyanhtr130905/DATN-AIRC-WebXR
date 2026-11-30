# D08 — Test Plan, Test Cases và Requirements Traceability Matrix

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật 67411c9 · IN_REVIEW**

## Chiến lược và điều kiện

Unit kiểm parsing, validation, cursor, assets, chairs và queue. Integration dùng PostgreSQL disposable và FastAPI thật qua TCP, chạy migration trước fixture. Browser tách contract mocks, full R5/IWER, Vite dev + backend thật và bản build preview + backend thật. Dữ liệu test synthetic, unique ID, reset trong môi trường có guard. Chạy registry trước khi dùng bundle được cấp quyền. Máy chạy, toolchain, exact HEAD, build flags, viewport và raw evidence ghi trong [báo cáo kỹ thuật](../evidence/RESTRUCTURE.md).

PASS cần đủ bước và expected result, không có lỗi chưa giải thích. FAIL giữ log và nhận diện lỗi theo requirement, test và environment. SKIP dùng khi một mode test cố ý không chứa fixture tương ứng. BLOCKED dùng khi quyền, thiết bị hoặc dữ liệu chưa đạt. Quyết định nghiệm thu độc lập thuộc chủ dự án/giảng viên. Không áp số liệu synthetic, emulation hoặc desktop software WebGL cho KPI thực địa.

| ID | Điều kiện và cách kiểm | Expected result / oracle |
| --- | --- | --- |
| TC-01 | Chrome desktop/mobile, mở Home/Spaces và chọn P507, thử các placeholder. | Route đúng và các phòng chưa khảo sát khóa. |
| TC-02 | Cảnh R5 có WebGL, dùng WASD, raycast, reset, đổi selection; thử sau context loss. | Camera/pose đúng, không reset khi chọn, phục hồi hoặc list fallback. |
| TC-03 | DB trống, thử seed 121, sau đó onboard 150; chọn đối tượng từ list/ray. | Unseeded → invalid mapping → verified. UUID inspector khớp. |
| TC-04 | Browser R5 và unit chair runtime; kéo, ngồi, rời, cất và thử ghế có va chạm. | 34 ghế được đối chiếu, trạng thái/đường đi và collider nhất quán. |
| TC-05 | Admin ghi bản private, CLI ghi public rồi quan sát Viewer. | Public cập nhật state/type/provenance; private không xuất hiện. |
| TC-06 | Probe capability, IWER AR/VR và lifecycle, thao tác thoát, mô phỏng lỗi. | Group session đúng, teardown và fallback. AR/HMD thật chờ #4/#5. |
| TC-07 | Asset thiếu, corrupt bytes, retry, recovery và list. | Unavailable và list còn sử dụng; phục hồi chỉ sau verify. |
| TC-08 | Preview loopback và FastAPI auth thật, login, thiếu CSRF, logout, incorrect host. | 401/403 đúng, request hợp lệ thành công, session hết hạn rõ. |
| TC-09 | Tạo/sửa/archive private Catalog, đọc public theo ID. | Revision đúng, record ẩn trả 404 và private vẫn đối chiếu được. |
| TC-10 | Tạo quan sát ba loại, giữ stale expected_version, đọc history/outbox. | Conflict 409 giữ draft, transactions/history đúng, không leak. |
| TC-11 | Kết nối WS, ghi CLI, dừng API rồi bật lại; PG snapshot/delta với gap. | Stale và resync đúng, cursor/visibility đúng. |
| TC-12 | Opt-in M4, reload/tabs, offline 128+terminal, ACK loss/retry; đối chiếu oracle ID. | Một start mỗi phiên, persist các ID kỳ vọng, đúng thứ tự, không duplicate. |
| TC-13 | Mở panel P507 session/QA trong demo; kịch bản sản phẩm thật sau policy. | UI khóa hiện tại. Tích hợp consent/feedback sản phẩm BLOCKED. |
| TC-14 | Lọc theo UTC và export CSV/JSON sau phiên synthetic từ dev fixture. | Counts và events khớp tập tham chiếu, scope synthetic, đủ auth. |
| TC-15 | Verify registry, layout và upgrade R5; descriptor, tamper, sai DB/revision, rollback/concurrency. | Đúng 150 IDs và preserve history/outbox, reject package sai hoặc bytes đổi. |
| TC-16 | Product UI Browser, axe, keyboard, responsive và xem node incomplete. | Không có lỗi tự động nghiêm trọng, có bảng kết quả manual theo trạng thái kiểm. |
| TC-17 | Field protocol, phòng thật, thiết bị đặc tả, workload và participant consent. | Kết quả đánh giá theo ngưỡng và protocol gốc. BLOCKED điều kiện field. |

## RTM — truy vết thuận và ngược

Mỗi requirement có một dòng. Dùng cột UC, thiết kế, implementation hoặc Test ID để kiểm chiều ngược. `E` sau đây trỏ đến log, JSON hoặc JUnit trong [bằng chứng](../evidence/RESTRUCTURE.md). “Kỹ thuật” ghi phạm vi test, không biểu thị accepted. File code và test thuộc technical HEAD nêu trên.

| Requirement | UC | Thiết kế | Implementation | Test | Evidence và trạng thái |
| --- | --- | --- | --- | --- | --- |
| FR-01 | UC-01 | D07 | [Product routing](../../apps/web/src/app/App.tsx) | TC-01 | E-preview, E-ui · kỹ thuật |
| FR-02 | UC-02 | D04 | [Desktop](../../apps/web/src/runtime/p507/Desktop.tsx) | TC-02 | E-r5, E-preview · kỹ thuật |
| FR-03 | UC-03 | D04 | [Adapter](../../apps/web/src/features/p507/mappingAdapter.ts) | TC-03 | E-preview, E-web · kỹ thuật |
| FR-04 | UC-04 | D04 | [Chair runtime](../../apps/web/src/runtime/p507/chairs.ts) | TC-04 | E-r5, E-web · kỹ thuật |
| FR-05 | UC-05 | D04 | [Digital Twin hook](../../apps/web/src/features/p507/useP507DigitalTwin.ts) | TC-05 | E-preview, E-pg · kỹ thuật |
| FR-06 | UC-06 | D04 | [XR session](../../apps/web/src/runtime/p507/session.ts) | TC-06 | E-r5 · emulation, thiết bị BLOCKED |
| FR-07 | UC-07 | D04 | [R5 loader](../../apps/web/src/runtime/p507/load.ts) | TC-07 | E-r5 · kỹ thuật |
| FR-08 | UC-08 | D06 | [Admin auth](../../apps/api/app/modules/admin_auth.py) | TC-08 | E-preview, E-api · kỹ thuật local |
| FR-09 | UC-09 | D06 | [Catalog manual](../../apps/api/app/modules/admin_catalog.py) | TC-09 | E-preview, E-pg · kỹ thuật |
| FR-10 | UC-10 | D05 | [State service](../../apps/api/app/modules/state/service.py) | TC-10 | E-preview, E-pg · kỹ thuật |
| FR-11 | UC-11 | D05 | [State reads](../../apps/api/app/modules/state/read.py) | TC-10 | E-preview, E-pg · kỹ thuật |
| FR-12 | UC-12 | D06 | [Realtime](../../apps/api/app/modules/realtime) | TC-11 | E-preview, E-pg · kỹ thuật |
| FR-13 | UC-13 | D06 | [Visitor synthetic](../../apps/api/app/modules/visitor.py) | TC-12 | E-dev, E-pg · fixture |
| FR-14 | UC-14 | D04 | [Visitor hook](../../apps/web/src/features/visitor/useVisitor.ts) | TC-12 | E-pg · fixture |
| FR-15 | UC-15 | D06 | [Visitor client](../../apps/web/src/features/visitor/session.ts) | TC-12 | E-pg, E-web · fixture |
| FR-16 | UC-16 | D06 | [Viewer gate](../../apps/web/src/pages/ViewerPage.tsx) | TC-13 | E-preview · gate, implementation P507 BLOCKED |
| FR-17 | UC-17 | D07 | [Feedback panel](../../apps/web/src/components/VisitorFeedbackPanel.tsx) | TC-13 | E-preview · gate, implementation BLOCKED |
| FR-18 | UC-18 | D06 | [Reports](../../apps/api/app/modules/visitor_reports.py) | TC-14 | E-dev, E-pg · fixture |
| DR-01 | UC-19 | D05 | [Onboarding CLI](../../apps/api/app/modules/p507_cli.py) | TC-15 | E-package, E-pg · kỹ thuật |
| NFR-01 | UC-01 | D07 | [Components](../../apps/web/src/components) | TC-16 | E-ui · auto và manual theo report |
| NFR-02 | UC-08 | D04 | [Preview guard](../../apps/web/p507-r5-server.ts) | TC-08 | E-preview, E-api · kỹ thuật |
| NFR-03 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-17 | E-package · field BLOCKED |
| NFR-04 | UC-19 | D01 | [Protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) | TC-17 | Field/KPI BLOCKED |
| MT1-01 | UC-19 | D01 | Registry, một room P507 | TC-17 | ≥3 phòng BLOCKED |
| MT1-02 | UC-03 | D01 | FR-03/DR-01 technical mapping | TC-03 / TC-17 | E-preview, inventory thật BLOCKED |
| MT1-03 | UC-10 | D05 | FR-10 synthetic states | TC-10 / TC-17 | E-pg, nguồn thật BLOCKED |
| MT1-04 | UC-12 | D06 | FR-12 realtime | TC-11 / TC-17 | E-preview, protocol đo source-to-frame chờ |
| MT2-01 | UC-02 | D04 | FR-02 Web3D | TC-02 / TC-17 | E-r5, field mobile chờ |
| MT2-02 | UC-06 | D04 | FR-06 XR | TC-06 / TC-17 | IWER, thiết bị thật BLOCKED |
| MT2-03 | UC-02 | D04 | FR-02 Web3D | TC-17 | GPU P507 riêng, workload KPI BLOCKED |
| MT2-04 | UC-06 | D04 | FR-06 XR | TC-17 | HMD thật BLOCKED |
| MT2-05 | UC-01 | D07 | NFR-01 UI | TC-17 | Đồng thuận, 15 người và protocol BLOCKED |
| MT3-01 | UC-13 | D05 | FR-13 fixture, FR-16 gate | TC-12 / TC-13 | E-pg synthetic, P507 BLOCKED |
| MT3-02 | UC-14 | D06 | FR-14/15 fixture | TC-12 | E-pg synthetic, policy BLOCKED |
| MT3-03 | UC-15 | D06 | FR-15 fixture | TC-12 / TC-17 | E-pg oracle synthetic, KPI chưa nghiệm thu |
| MT3-04 | UC-18 | D06 | FR-18 fixture | TC-14 / TC-17 | E-dev/E-pg, KPI chưa nghiệm thu |

### Bao phủ và retire

Bộ [KPI gốc](../02-requirements-kpi.md) định nghĩa ngưỡng và workload. TC-17 theo dõi khoảng trống trường hợp chưa có dữ liệu hoặc quyền. Smoke PoC A/B bị retire cùng prototype. Browser App/Product và R5 giữ mục tiêu có giá trị chuyển tiếp như chọn vật, fallback, viewport và renderer. So sánh A/B, adapter IWSDK và 5 cube giữ để tái lập từ commit lịch sử. [Ma trận retire](../evidence/RESTRUCTURE.md) · [Nghiên cứu so sánh](../11-renderer-poc-comparison.md).
