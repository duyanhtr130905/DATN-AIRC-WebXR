# D08 — Test Plan, Test Cases và Requirements Traceability Matrix

**Phiên bản 1.3 · 03/12/2026 · IN_REVIEW**

[Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

## Chiến lược và điều kiện

Unit kiểm parsing, validation, cursor, assets, chairs và queue. Integration dùng PostgreSQL disposable và FastAPI thật qua TCP, chạy migration trước fixture. Browser tách contract mocks, full R5/IWER, Vite dev + backend thật và bản build preview + backend thật. Dữ liệu test synthetic, unique ID, reset trong môi trường có guard. Chạy registry trước khi dùng bundle được cấp quyền. Máy chạy, toolchain, exact HEAD, build flags, viewport và raw evidence ghi trong [báo cáo kỹ thuật](../evidence/RESTRUCTURE.md).

PASS cần đủ bước và expected result, không có lỗi chưa giải thích. FAIL giữ log và nhận diện lỗi theo requirement, test và environment. SKIP dùng khi một mode test cố ý không chứa fixture tương ứng. BLOCKED dùng khi quyền, thiết bị hoặc dữ liệu chưa đạt. Quyết định nghiệm thu độc lập thuộc chủ dự án/giảng viên. Không áp số liệu synthetic, emulation hoặc desktop software WebGL cho KPI thực địa.

| ID | Điều kiện và cách kiểm | Expected result / oracle |
| --- | --- | --- |
| TC-01 | Chrome desktop/mobile, mở Home/Spaces và chọn P507, thử các placeholder. | Route đúng và các phòng chưa khảo sát khóa. |
| TC-02 | Cảnh R5 có WebGL, dùng WASD, raycast, reset, đổi selection; thử sau context loss. | Camera/pose đúng, không reset khi chọn, phục hồi hoặc list fallback. |
| TC-03 | DB trống, thử seed 121 với một trang Catalog vượt deadline 4 giây, sau đó onboard 150; chọn đối tượng từ list/ray. | Unseeded → invalid mapping → verified. UUID inspector khớp. |
| TC-04 | Browser R5 và unit chair runtime; kéo, ngồi, rời, cất và thử ghế có va chạm. | 34 ghế được đối chiếu, trạng thái/đường đi và collider nhất quán. |
| TC-05 | Admin ghi bản private, CLI ghi public rồi quan sát Viewer. | Public cập nhật state/type/provenance; private không xuất hiện. |
| TC-06 | Probe capability, IWER AR/VR và lifecycle, thao tác thoát, mô phỏng lỗi. | Group session đúng, teardown và fallback. AR/HMD thật chờ #4/#5. |
| TC-07 | Asset thiếu, corrupt bytes, retry, recovery và list. | Unavailable và list còn sử dụng; phục hồi chỉ sau verify. |
| TC-08 | Preview loopback và FastAPI auth thật, login, thiếu CSRF, logout, incorrect host. | 401/403 đúng, request hợp lệ thành công, session hết hạn rõ. |
| TC-09 | Tạo/sửa/archive private Catalog, đọc public theo ID. | Revision đúng, record ẩn trả 404 và private vẫn đối chiếu được. |
| TC-10 | Tạo quan sát ba loại, giữ stale expected_version, đọc history/outbox. | Conflict 409 giữ draft, transactions/history đúng, không leak. |
| TC-11 | Kết nối WS, ghi CLI, dừng API rồi bật lại; PG snapshot/delta với gap. | Stale và resync đúng, cursor/visibility đúng. |
| TC-12 | Opt-in M4, reload/tabs, offline 128+terminal, ACK loss/retry; đối chiếu oracle ID. | Một start mỗi phiên, persist các ID kỳ vọng, đúng thứ tự, không duplicate. |
| TC-13 | Bật/tắt capability, opt-in, reload, kết thúc, gửi câu hỏi và đánh giá độc lập, Admin xử lý và xem kết quả. | Chrome built preview và PostgreSQL disposable. Các phép thử người dùng thật vẫn chờ quyền. |
| TC-14 | Chạy oracle với cả v1 fixture và v2 product, lọc UTC và phòng, đối chiếu PostgreSQL, JSON, CSV. | Counts, identity, revision, event ordinal và feedback khớp tập tham chiếu độc lập. |
| TC-15 | Verify registry, layout và upgrade R5; descriptor, tamper, sai DB/revision, rollback/concurrency. | Đúng 150 IDs và preserve history/outbox, reject package sai hoặc bytes đổi. |
| TC-16 | Product UI Browser, axe, keyboard, responsive và xem node incomplete. | Không có lỗi tự động nghiêm trọng, có bảng kết quả manual theo trạng thái kiểm. |
| TC-17 | Field protocol, phòng thật, thiết bị đặc tả, workload và participant consent. | Kết quả đánh giá theo ngưỡng và protocol gốc. BLOCKED điều kiện field. |

### Thủ tục, thực thi và evidence

Đầu vào kiểm thử gồm commit xác định, dependency lock, asset đã khóa, DB disposable đã migrate và quyền tối thiểu để chạy fixture. Entry gate dừng nếu sai database identity, giải mã manifest không khớp hoặc thiếu evidence gốc. Ưu tiên rủi ro cao cho visibility, khóa dữ liệu, giữ event, CAS và browser fallback. Sau test, giữ log/JUnit, ghi bước tái hiện và phân loại lỗi code, harness hay môi trường. Exit gate yêu cầu kết quả theo oracle cùng phạm vi môi trường, không có lỗi chưa giải thích và các phụ thuộc field được ghi rõ.

| Nhóm | Test có thể chạy hoặc phép thử hiện trường | Điều kiện và evidence |
| --- | --- | --- |
| **TC-01** | `apps/web/tests/product-ui-browser.mjs::SpacesPage (1440x900), R5-only P507 card` | E-ui · route và phòng khóa. |
| **TC-02** | `apps/web/tests/product-ui-browser.mjs::ViewerPage R5-only runtime, camera non-reset` | E-ui · selection, pose và mapping. |
| **TC-03** | `apps/web/tests/product-ui-real-e2e.mjs::Real PG Catalog gates` | E-preview · unseeded, một retry GET sau timeout, reject 121/150, verify 150/150. |
| **TC-04** | `apps/web/tests/product-ui-browser.mjs::ViewerPage R5 29 additions, chair cycle` | E-ui và E-r5 · fixture và asset thật; owner visual mở. |
| **TC-05** | `apps/api/tests/test_p507.py::test_p507_browser_three_types` | E-pg và E-win · ba type, public. |
| **TC-06** | `apps/web/tests/product-ui-browser.mjs::IWER WebXR VR & AR lifecycle` | E-ui và E-r5 · emulator; phần cứng BLOCKED. |
| **TC-07** | `apps/web/tests/product-ui-browser.mjs::ViewerPage asset 404` | E-ui · 404, fallback và context loss. |
| **TC-08** | `apps/api/tests/test_admin.py::test_auth_catalog_state_and_public_isolation` | E-pg và E-win · auth/session/CSRF. |
| **TC-09** | `apps/web/tests/product-ui-real-e2e.mjs::Real PG Admin Catalog CRUD` | E-preview · sửa và archive, giữ visibility. |
| **TC-10** | `apps/api/tests/test_admin.py::test_private_state_concurrency_and_transaction_rollback`, `apps/api/tests/test_p507.py::test_p507_transactions_and_conflicts` | E-win · rollback, CAS và public/private. |
| **TC-11** | `apps/api/tests/test_snapshot_postgres.py::test_tcp_writer_between_chunks_replayed_after_atomic_snapshot`, `apps/web/tests/product-ui-real-e2e.mjs::Real PG Session expiry` | E-win và E-preview · replay/reconnect. Runner chờ worker FastAPI và launcher thoát, xác nhận endpoint ngừng phục vụ rồi kiểm readiness database/schema và Viewer STALE → CONNECTED. |
| **TC-12** | `apps/api/tests/test_visitor_postgres.py::test_receipts_collisions_bounds_reversed_events_and_revocation`, `apps/api/tests/test_visitor_postgres.py::test_chrome_fixture_uses_real_api_and_postgres` | E-win · proof, ACK và queue fixture. |
| **TC-13** | `apps/web/tests/product-ui-real-e2e.mjs::Product Visitor consent, interaction, reload, end and delete`, `apps/web/tests/product-ui-real-e2e.mjs::Independent Questions and Feedback with operator review`, `apps/api/tests/test_product_visitor.py::test_product_visitor_room_round_trip_retry_and_clear`, `apps/api/tests/test_product_recovery.py` | Chrome mất ACK sau commit, reload, hai tab và PostgreSQL với trigger deferred kiểm rollback ở commit. `node apps/web/tests/p507-final-recovery.mjs` chạy với launcher Windows để kiểm F13–F15 trong browser context riêng. A → B → A kiểm qua API và Chrome với `--room-viewer`. Fixture kiểm WebGL, raycast, collider, đóng WS và tháo canvas cũ, cùng một phiên với ba Room Visit và event đúng object UUID theo Admin. |
| **TC-14** | `apps/api/tests/test_visitor_postgres.py::test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports`, `apps/api/tests/test_product_oracle.py::test_product_oracle_reconciles_50_sessions_and_1000_client_events` | Oracle synthetic theo từng scope. V2 đối chiếu 50 session, 100 Room Visit và 1.000 client ID. |
| **TC-15** | `apps/api/tests/test_p507.py::test_p507_operator_upgrades_to_pinned_r5`, `tools/room_packages/test_registry.py`, `apps/api/tests/test_room_packages.py::test_p507_and_fixture_isolation_revision_swap_and_retire` | E-win và E-package cho baseline. Kiểm lifecycle trên PostgreSQL disposable với bundle R5 và fixture M6, gồm profile isolation, conflict và FK chéo phòng. |
| **TC-16** | `apps/web/tests/product-ui-browser.mjs::Multi-viewport checks` | E-ui · viewport, axe và manual contrast có phạm vi. |
| **TC-17** | [Field and KPI protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) | BLOCKED · dữ liệu có quyền, thiết bị, người tham gia và workload. |

Các chuỗi sau `::` nhận diện hàm Python hoặc tiền tố tên kịch bản browser trong file. Một nhóm có thể gồm phép thử tự động và bước kiểm thủ công. JUnit và report ghi phạm vi từng lần chạy. Coverage truy vết được đánh giá ở cấp requirement, executable check và evidence. 13 KPI giữ ở nguồn gốc.

Đối với lượt tinh chỉnh P507, runner Chrome R5 kiểm lại TC-02/04/06/07 với GLB đã khóa. Đối chiếu trực quan dùng bảy cặp render có cùng vị trí camera, điểm nhìn, FOV và viewport. Tỷ lệ giống phòng thực do người nghiệm thu đánh giá từ ảnh đã được cấp quyền.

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
| FR-16 | UC-16 | D06 | [Visitor v2](../../apps/api/app/modules/product_visitor.py) | TC-13 | Local synthetic, quyền dữ liệu thật BLOCKED |
| FR-17 | UC-17 | D07 | [Questions và Feedback](../../apps/api/app/modules/submissions.py) | TC-13 | Local synthetic, quyền dữ liệu thật BLOCKED |
| FR-18 | UC-18 | D06 | [Báo cáo sản phẩm](../../apps/api/app/modules/product_reports.py) | TC-14 | Oracle local/synthetic v1 và v2 |
| DR-01 | UC-19 | D05 | [Onboarding CLI](../../apps/api/app/modules/p507_cli.py) | TC-15 | E-package, E-pg · kỹ thuật |
| NFR-01 | UC-01 | D07 | [Components](../../apps/web/src/components) | TC-16 | E-ui · auto và manual theo report |
| NFR-02 | UC-08 | D04 | [Preview guard](../../apps/web/p507-r5-server.ts) | TC-08 | E-preview, E-api · kỹ thuật |
| NFR-03 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-17 | E-package · field BLOCKED |
| NFR-04 | UC-19 | D01 | [Protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) | TC-17 | Field/KPI BLOCKED |
| FR-19 | UC-20 | D03 | [Stop/delete client](../../apps/web/src/features/visitor/useVisitor.ts), [Visitor API](../../apps/api/app/modules/visitor.py) | TC-12 | E-pg, E-web · fixture |
| DR-02 | UC-10 / UC-15 | D05 | [State](../../apps/api/app/modules/state/service.py), [Visitor](../../apps/api/app/modules/visitor.py) | TC-10 / TC-12 | E-pg · kỹ thuật |
| NFR-05 | UC-02 / UC-06 | D04 | [XR](../../apps/web/src/runtime/p507/session.ts) | TC-06 / TC-17 | E-r5 · emulator, field BLOCKED |
| NFR-06 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-15 | E-package · kỹ thuật |
| FR-20 | UC-21 | D06 | [CLI publication](../../apps/api/app/modules/p507_cli.py) | TC-05 / TC-10 | E-preview, E-pg · synthetic |
| MT1-01 | UC-19 | D01 | Registry, một room P507 | TC-17 | ≥3 phòng BLOCKED |
| MT1-02 | UC-03 | D01 | FR-03/DR-01 technical mapping | TC-03 / TC-17 | E-preview, inventory thật BLOCKED |
| MT1-03 | UC-10 | D05 | FR-10 synthetic states | TC-10 / TC-17 | E-pg, nguồn thật BLOCKED |
| MT1-04 | UC-12 | D06 | FR-12 realtime | TC-11 / TC-17 | E-preview, protocol đo source-to-frame chờ |
| MT2-01 | UC-02 | D04 | FR-02 Web3D | TC-02 / TC-17 | E-r5, field mobile chờ |
| MT2-02 | UC-06 | D04 | FR-06 XR | TC-06 / TC-17 | IWER, thiết bị thật BLOCKED |
| MT2-03 | UC-02 | D04 | FR-02 Web3D | TC-17 | GPU P507 riêng, workload KPI BLOCKED |
| MT2-04 | UC-06 | D04 | FR-06 XR | TC-17 | HMD thật BLOCKED |
| MT2-05 | UC-01 | D07 | NFR-01 UI | TC-17 | Đồng thuận, 15 người và protocol BLOCKED |
| MT3-01 | UC-13 | D05 | FR-13 fixture, FR-16 product synthetic | TC-12 / TC-13 | Kiểm kỹ thuật local, KPI chính thức chờ nghiệm thu |
| MT3-02 | UC-14 | D06 | FR-14/15 fixture | TC-12 | E-pg synthetic, policy BLOCKED |
| MT3-03 | UC-15 | D06 | FR-15 fixture | TC-12 / TC-17 | E-pg oracle synthetic, KPI chưa nghiệm thu |
| MT3-04 | UC-18 | D06 | FR-18 fixture | TC-14 / TC-17 | E-dev/E-pg, KPI chưa nghiệm thu |

### Bao phủ và retire

Bộ [KPI gốc](../02-requirements-kpi.md) định nghĩa ngưỡng và workload. TC-17 theo dõi khoảng trống trường hợp chưa có dữ liệu hoặc quyền. Smoke PoC A/B bị retire cùng prototype. Browser App/Product và R5 giữ mục tiêu có giá trị chuyển tiếp như chọn vật, fallback, viewport và renderer. So sánh A/B, adapter IWSDK và 5 cube giữ để tái lập từ commit lịch sử. [Ma trận retire](../evidence/RESTRUCTURE.md) · [Nghiên cứu so sánh](../11-renderer-poc-comparison.md).


## Báo cáo thực thi theo checkpoint

| Mốc | Bằng chứng GitHub xác minh trực tiếp | Phạm vi |
| --- | --- | --- |
| PR #39 · `fcf8aaf` | [5 kiểm tra thành công](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39/checks) | Ứng viên hợp nhất local/synthetic. |
| PR #40 · `f78c8fb` | [4 kiểm tra thành công](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/40/checks) | Đồng bộ hồ sơ và kiểm baseline. |
| PR #41 · `bfec4f7` | [4 kiểm tra thành công](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41/checks) | Tinh chỉnh trực quan trên R5 Compact. |
| Hậu merge · `9d11cb8` | [M0, Application và M6 thành công](../PROJECT_STATUS.md) | Ba workflow của main theo SHA merge. |

Report Windows lưu cho `bfec4f7` có luồng Chrome product, WebGL và IWER. Kết quả phản ánh mô hình R5 khóa và vòng đời phiên XR giả lập. Xác nhận của chủ dự án dựa trên bảy cặp ảnh so sánh hình thức và bố cục. Kiểm tra trên AR di động, HMD VR, thiết bị đại diện và người dùng thực địa vẫn theo protocol gốc. Bảng G01–G26 bên dưới giữ kết quả theo checkpoint đã review và nguồn đánh giá ghi tại từng hàng.

## Ma trận chốt baseline P507 G01–G26

PASS áp dụng cho phạm vi synthetic đã kiểm. PARTIAL giữ phần thiếu bằng chứng và điều kiện độc lập. Ma trận tại `711627f` và review độc lập được giữ làm snapshot lịch sử. [Trạng thái và các mốc review](../PROJECT_STATUS.md).

| Gate | Kết quả | Bằng chứng và giới hạn |
| --- | --- | --- |
| G01 | PASS | HEAD PR #34–#38 nằm trong ancestry của ứng viên #39. Checkout người dùng và nhánh khác được bảo toàn. |
| G02 | PASS | Registry và khóa baseline đối chiếu R5, 150 placed ID, hai UNPLACED và UUID. R4 là mốc lịch sử. |
| G03 | PASS | Registry và PostgreSQL kiểm revision, register/activate/retire, isolation và mapping. |
| G04 | PASS | Review tại `6740fb2` chấp nhận Viewer chung synthetic. Chrome kiểm hai scene, raycast, collider và đóng WebSocket cũ. |
| G05 | PASS | Review tại `6740fb2` chấp nhận vòng P507 → TESTROOM → P507 với ba Room Visit và object UUID đúng trong Admin. |
| G06 | PASS | Opt-in synthetic, cookie, scope và hạn proof theo Visitor v2. |
| G07 | PASS | Chuyển Room Visit nguyên tử, ghim revision/digest và retry theo operation ID. |
| G08 | PASS | PostgreSQL đối chiếu ID, thứ tự, retry và batch lệch scope. |
| G09 | PASS | Chrome gây mất ACK sau commit ở start/event/submission/delete và đối chiếu kết quả phục hồi. |
| G10 | PARTIAL | Đạt reload, mất metadata, hai tab và F13–F15. Chưa đủ tổ hợp mất Web Locks và lỗi storage. |
| G11 | PARTIAL | Đạt kết thúc khi queue đầy và giới hạn terminal. Còn kịch bản chuyển lượt sát ngưỡng. |
| G12 | PASS | Questions synthetic giữ target và operator cập nhật trạng thái trong Admin. |
| G13 | PASS | Feedback kiểm overall, giá trị N/A và Analytics trong profile synthetic. |
| G14 | PARTIAL | Kiểm proof hết hạn, xóa/replay và recovery theo F13–F15. Tổ hợp gián đoạn toàn luồng còn mở. |
| G15 | PASS | Auth, logout, expiry, quyền, CAS và audit trong profile đã kiểm. |
| G16 | PASS | Analytics đối chiếu oracle, khoảng UTC và scope. |
| G17 | PASS | JSON/CSV đối chiếu dữ liệu và audit, có kiểm quyền xuất. |
| G18 | PARTIAL | Có guard loopback/origin, quota, validation và fault injection COMMIT. Chờ review bảo mật tích lũy và quyền vault. |
| G19 | PASS | Migration 0010 → 0011 giữ nhóm dữ liệu cũ, đối chiếu schema Alembic 0011 trên DB riêng. |
| G20 | PASS | Restore logic và pg_dump/pg_restore 18.7 trên PostgreSQL 18.6 disposable đạt. So schema sau replay, từng hàng, Room Context, Analytics và JSON/CSV. |
| G21 | PASS | Catalog 121/150, cập nhật State qua CLI/WS và cô lập public/private. Chrome kiểm worker cũ thoát, readiness ngừng phục vụ, worker mới ready và Viewer STALE → CONNECTED. |
| G22 | PASS | R5 keyboard/raycast/ghế, fallback và IWER. AR/HMD vật lý còn chờ. |
| G23 | PARTIAL | Chrome launcher 390 × 844 kiểm WebGL, consent, Questions đúng target, trường Feedback và đăng nhập Admin. Có bằng chứng axe trong các panel preview. Thiết bị thật còn chờ. |
| G24 | PASS | Oracle synthetic tại `711627f` đối chiếu 50 phiên, 100 lượt ghé, 1.000 event ID và 200 lifecycle record. |
| G25 | PASS | D01–D09 cùng phiên bản, KPI gốc, ERD theo schema 0011 và RTM. Năm PDF ở checkpoint xuất bản, kèm manifest và ảnh Chrome synthetic. |
| G26 | PARTIAL | Handoff đối chiếu chính xác SHA, regression Windows và CI; review độc lập closure còn mở. |

Các gate thực địa dùng [protocol riêng](../closure/FIELD-AND-KPI-PROTOCOL.md). TESTROOM phục vụ kỹ thuật. Spaces và Admin đa phòng sẽ bổ sung khi có dữ liệu thực đã được cấp quyền.
