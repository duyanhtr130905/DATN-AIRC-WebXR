# D08 — Kế hoạch, kịch bản và kết quả kiểm thử

**Phiên bản 1.4 · 03/12/2026 · IN_REVIEW**

## Mục đích và phạm vi

Kế hoạch đánh giá việc khách mở và tham quan phòng, quản trị viên duy trì thông tin, và hệ thống giữ đúng dữ liệu khi kết nối gián đoạn. Phép thử được thiết kế để quan sát hành vi, kiểm tra quyền và đối chiếu các bản ghi có thể phục hồi. Kịch bản chạy với phòng hoặc thiết bị thật có điều kiện riêng.

## Môi trường, dữ liệu và phương pháp

Bài thử đơn vị xác minh logic nhỏ như kiểm dữ liệu đầu vào, định danh và hàng chờ. Bài tích hợp chạy ứng dụng và PostgreSQL trên cơ sở dữ liệu thử riêng. Bài trình duyệt chạy ở môi trường phát triển hoặc bản trình diễn, ghi kích thước màn hình và khả năng WebGL. IWER là công cụ giả lập để kiểm vòng đời phiên AR/VR. Đo trên thiết bị thật cần dùng thiết bị và quy trình được duyệt.

Mỗi lần chạy ghi điều kiện, dữ liệu, bước thực hiện, kết quả mong đợi và kết quả quan sát. Kết luận đạt áp dụng khi đủ bước, kết quả khớp và không còn lỗi chưa giải thích trong phạm vi đó. Trường hợp thiếu quyền, dữ liệu hoặc thiết bị được ghi riêng. Với phép thử ghi sự kiện và báo cáo, người kiểm tạo trước tập đối chiếu độc lập và kiểm định danh, thứ tự, số lượng lẫn bản ghi trùng.

## Kịch bản kiểm thử

Bảng mô tả điều kiện chuẩn bị, thao tác cần thực hiện và dấu hiệu để kết luận. Mỗi mã dẫn đến các mục tương ứng trong ma trận truy vết. Kết quả thực tế được tổng hợp ở chương kế tiếp.

| Mã | Điều kiện và dữ liệu | Bước thực hiện | Kết quả mong đợi |
| --- | --- | --- | --- |
| TC-01 | Chrome desktop và viewport mobile; P507 cùng hai vị trí chưa khảo sát. | Mở trang chủ, chọn Không gian, mở P507 rồi thử chọn các vị trí đang khóa. | P507 mở đúng phòng; các vị trí chưa khảo sát nêu lý do chưa mở được. |
| TC-02 | P507 đã dựng cảnh; có bàn phím và chuột. | Di chuyển, đổi hướng, chọn đối tượng, đặt lại, rồi gây mất ngữ cảnh WebGL trong môi trường kiểm thử. | Đổi đối tượng giữ góc nhìn; đặt lại về vị trí đầu; sau lỗi thấy cảnh phục hồi hoặc danh sách thay thế. |
| TC-03 | Bản thử có cơ sở dữ liệu trống, bộ 121 và bộ 150 đối tượng tương ứng. | Mở phòng ở mỗi trạng thái, thử một trang đọc quá 4 giây và chọn cùng đối tượng từ danh sách rồi từ cảnh. | Trang phân biệt chưa có danh mục, ánh xạ sai và đã xác minh; UUID của cùng đối tượng nhất quán. |
| TC-04 | Bản P507 có 34 ghế tương tác; có trường hợp đường kéo bị cản. | Kéo, ngồi, đứng dậy và cất ghế; lặp khi có vật cản. | Trạng thái và vùng va chạm đồng nhất; thao tác bị chặn khi không an toàn. |
| TC-05 | Có tài khoản quản trị và ba loại trạng thái mẫu. | Lưu một bản riêng, công bố một quan sát hợp lệ qua công cụ bảo trì và đọc trang khách. | Khách chỉ thấy bản được công bố cùng loại trạng thái và nguồn. |
| TC-06 | Có môi trường XR giả lập cho AR/VR và chế độ web. | Chọn từng chế độ, nhập vai, tương tác, thoát rồi gây lỗi để kiểm phục hồi. | Chế độ được mở đúng yêu cầu và trả khách về web. Thiết bị thật cần chạy riêng theo quy trình. |
| TC-07 | Bản sao kiểm thử có tệp thiếu hoặc tệp sai toàn vẹn. | Mở phòng, thử lại khi lỗi còn tồn tại, cung cấp tệp hợp lệ rồi thử lại. | Thông báo rõ, danh sách còn dùng được; cảnh chỉ mở khi đã xác minh tệp. |
| TC-08 | Máy cục bộ, API có xác thực và một tài khoản mẫu hợp lệ. | Đăng nhập, thử ghi từ nguồn sai hoặc thiếu CSRF, đăng xuất và thử dùng phiên cũ. | Yêu cầu hợp lệ thành công; yêu cầu sai quyền nhận 401/403; giao diện yêu cầu đăng nhập lại khi phù hợp. |
| TC-09 | Quản trị viên có quyền và một bản ghi mẫu. | Tạo, sửa rồi lưu trữ bản ghi; đọc lại bằng cả giao diện riêng và công khai. | Phiên bản tăng theo ghi hợp lệ; bản ẩn không xuất hiện công khai và đọc theo ID trả 404. |
| TC-10 | Có quan sát mẫu cho ba loại trạng thái và một phiên bản cũ. | Lưu giá trị mới, gửi lần ghi dựa trên bản cũ, đối chiếu lịch sử và thông báo sau ghi. | Nhận 409 cho bản cũ, nháp còn giữ; lịch sử và thông báo phản ánh đúng bản đã lưu. |
| TC-11 | Trang khách đã đồng bộ, có quyền công bố quan sát mẫu. | Cập nhật trạng thái, dừng rồi mở lại API; thử trường hợp thiếu bản tin trong môi trường kiểm thử. | Trang đánh dấu dữ liệu cũ, nhận trạng thái mới khi nối lại và chỉ nhận nội dung công khai. |
| TC-12 | Phiên mẫu có đồng thuận; bộ tham chiếu ghi trước mã sự kiện. | Bắt đầu rồi tải lại hoặc mở hai tab. Ghi 128 tương tác ngoại tuyến, kết thúc, phục hồi mạng và gửi lại mục mất xác nhận. | Một lần bắt đầu, kết thúc vẫn được ghi; thứ tự và tập mã hợp lệ khớp, không có bản ghi trùng. |
| TC-13 | Bản trình diễn và PostgreSQL thử riêng; có cấu hình bật và tắt chức năng. | Thử mở hoặc từ chối ghi phiên, tải lại rồi kết thúc. Gửi câu hỏi và đánh giá riêng. Quản trị viên đọc và cập nhật câu hỏi. | Giao diện phản ánh đúng cấu hình; từng yêu cầu có xác nhận phù hợp; quản trị viên chỉ xem nội dung theo quyền. |
| TC-14 | Có tập phiên và sự kiện mẫu đã tính trước; có quyền xuất. | Lọc theo UTC và phòng, mở chi tiết, xuất JSON và CSV rồi đối chiếu với tập tham chiếu. | Số liệu, mã và thứ tự sự kiện khớp với tập chuẩn theo phạm vi lọc. |
| TC-15 | Có gói R5 hợp lệ, bản đã sửa tệp và cơ sở dữ liệu kiểm thử có bảo vệ. | Kiểm và kích hoạt gói, thử chạy lại, rồi thử phiên bản, tệp hoặc đích sai; đối chiếu lịch sử. | 150 mã đúng, không mất lịch sử hoặc thông báo; biến thể sai bị từ chối trước khi ghi. |
| TC-16 | Chrome desktop và mobile giả lập; dùng bàn phím và công cụ khả năng tiếp cận. | Duyệt vùng điều khiển, mở và đóng bảng thông tin, thay viewport, đọc kết quả tự động rồi kiểm thủ công các mục chưa kết luận. | Tiêu điểm rõ và quay lại đúng vị trí; báo cáo ghi lỗi tự động và các mục cần đánh giá thủ công. |
| TC-17 | Có phòng, dữ liệu được phép, thiết bị và người tham gia theo quy trình được duyệt. | Thực hiện kịch bản và phép đo MT1–MT3 theo quy trình thực địa đã duyệt; lưu kết quả theo từng chỉ tiêu. | Đánh giá theo ngưỡng gốc. Chưa thực thi nếu thiếu điều kiện thực địa. |

## Kết quả và giới hạn

| Nhóm | Kết quả có bằng chứng | Phạm vi còn thiếu |
| --- | --- | --- |
| Mở phòng, đối tượng và điều khiển | Các lượt thử trình duyệt kiểm chọn phòng, 150 mã đối tượng đã đối chiếu, thao tác ghế, mất WebGL và chức năng dự phòng. | Khả năng sử dụng và tốc độ hiển thị trên thiết bị mục tiêu cần đo theo quy trình. |
| Danh mục, quan sát và phân quyền | Các lượt thử trên cơ sở dữ liệu riêng kiểm ghi đồng thời, quyền xem công khai và riêng, đối chiếu lịch sử và đồng bộ lại khi API khởi động. | Nguồn trạng thái AIRC và quy trình công bố thật chưa được xác nhận. |
| Ghi phiên, phản hồi và báo cáo | Các lượt thử mẫu kiểm tải lại, gửi lại, quyền xóa, câu hỏi, đánh giá và xuất báo cáo. Tập đối chiếu có 50 phiên phân biệt, 100 lượt ghé và 1.000 mã sự kiện. | Còn tổ hợp gián đoạn, lỗi lưu trữ trình duyệt và chuyển lượt sát giới hạn. Chưa thực hiện đánh giá với khách thật. |
| Gỡ lỗi và phục hồi dữ liệu | Đã thử nâng cấu trúc và phục hồi trên PostgreSQL dùng riêng cho kiểm thử. Dữ liệu sau phục hồi được đối chiếu với schema và báo cáo. | Môi trường vận hành chính thức cần kịch bản và điều kiện được duyệt riêng. |

Kết quả thử nghiệm trên máy cục bộ giúp đánh giá chức năng và các đường xử lý lỗi. Các phép kiểm này chưa xác nhận khả năng đạt ngưỡng độ trễ, tốc độ hiển thị hoặc tỷ lệ hoàn thành tác vụ ngoài thực địa. Xem [KPI gốc](../02-requirements-kpi.md) và [quy trình thực địa](../closure/FIELD-AND-KPI-PROTOCOL.md).

## Ma trận truy vết yêu cầu

Ma trận nối yêu cầu với nghiệp vụ, nơi thiết kế được mô tả, thành phần thực thi và kịch bản kiểm. Phiếu kỹ thuật nội bộ giữ bản chạy, phiên bản và kết quả chi tiết cho các mã bằng chứng.

| Yêu cầu | Nghiệp vụ | Thiết kế | Thành phần | Kiểm thử | Bằng chứng và giới hạn |
| --- | --- | --- | --- | --- | --- |
| FR-01 | UC-01 | D07 | [Product routing](../../apps/web/src/app/App.tsx) | TC-01 | E-preview, E-ui · kỹ thuật |
| FR-02 | UC-02 | D04 | [Desktop](../../apps/web/src/runtime/p507/Desktop.tsx) | TC-02 | E-r5, E-preview · kỹ thuật |
| FR-03 | UC-03 | D04 | [Adapter](../../apps/web/src/features/p507/mappingAdapter.ts) | TC-03 | E-preview, E-web · kỹ thuật |
| FR-04 | UC-04 | D04 | [Chair runtime](../../apps/web/src/runtime/p507/chairs.ts) | TC-04 | E-r5, E-web · kỹ thuật |
| FR-05 | UC-05 | D04 | [Digital Twin hook](../../apps/web/src/features/p507/useP507DigitalTwin.ts) | TC-05 | E-preview, E-pg · kỹ thuật |
| FR-06 | UC-06 | D04 | [XR session](../../apps/web/src/runtime/p507/session.ts) | TC-06 | E-r5 · emulation, chờ thiết bị |
| FR-07 | UC-07 | D04 | [R5 loader](../../apps/web/src/runtime/p507/load.ts) | TC-07 | E-r5 · kỹ thuật |
| FR-08 | UC-08 | D06 | [Admin auth](../../apps/api/app/modules/admin_auth.py) | TC-08 | E-preview, E-api · kỹ thuật local |
| FR-09 | UC-09 | D06 | [Catalog manual](../../apps/api/app/modules/admin_catalog.py) | TC-09 | E-preview, E-pg · kỹ thuật |
| FR-10 | UC-10 | D05 | [State service](../../apps/api/app/modules/state/service.py) | TC-10 | E-preview, E-pg · kỹ thuật |
| FR-11 | UC-11 | D05 | [State reads](../../apps/api/app/modules/state/read.py) | TC-10 | E-preview, E-pg · kỹ thuật |
| FR-12 | UC-12 | D06 | [Realtime](../../apps/api/app/modules/realtime) | TC-11 | E-preview, E-pg · kỹ thuật |
| FR-13 | UC-13 | D06 | [Visitor synthetic](../../apps/api/app/modules/visitor.py) | TC-12 | E-dev, E-pg · bài thử mẫu |
| FR-14 | UC-14 | D04 | [Visitor hook](../../apps/web/src/features/visitor/useVisitor.ts) | TC-12 | E-pg · bài thử mẫu |
| FR-15 | UC-15 | D06 | [Visitor client](../../apps/web/src/features/visitor/session.ts) | TC-12 | E-pg, E-web · bài thử mẫu |
| FR-16 | UC-16 | D06 | [Visitor v2](../../apps/api/app/modules/product_visitor.py) | TC-13 | Trình diễn dữ liệu mẫu, chờ quyền dữ liệu thực |
| FR-17 | UC-17 | D07 | [Questions và Feedback](../../apps/api/app/modules/submissions.py) | TC-13 | Trình diễn dữ liệu mẫu, chờ quyền dữ liệu thực |
| FR-18 | UC-18 | D06 | [Báo cáo sản phẩm](../../apps/api/app/modules/product_reports.py) | TC-14 | Oracle local/synthetic v1 và v2 |
| DR-01 | UC-19 | D05 | [Onboarding CLI](../../apps/api/app/modules/p507_cli.py) | TC-15 | E-package, E-pg · kỹ thuật |
| NFR-01 | UC-01 | D07 | [Components](../../apps/web/src/components) | TC-16 | E-ui · auto và manual theo report |
| NFR-02 | UC-08 | D04 | [Preview guard](../../apps/web/p507-r5-server.ts) | TC-08 | E-preview, E-api · kỹ thuật |
| NFR-03 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-17 | E-package · chờ hiện trường |
| NFR-04 | UC-19 | D01 | [Protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) | TC-17 | Field/KPI chờ điều kiện |
| FR-19 | UC-20 | D03 | [Stop/delete client](../../apps/web/src/features/visitor/useVisitor.ts), [Visitor API](../../apps/api/app/modules/visitor.py) | TC-12 | E-pg, E-web · bài thử mẫu |
| DR-02 | UC-10 / UC-15 | D05 | [State](../../apps/api/app/modules/state/service.py), [Visitor](../../apps/api/app/modules/visitor.py) | TC-10 / TC-12 | E-pg · kỹ thuật |
| NFR-05 | UC-02 / UC-06 | D04 | [XR](../../apps/web/src/runtime/p507/session.ts) | TC-06 / TC-17 | E-r5 · emulator, chờ hiện trường |
| NFR-06 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-15 | E-package · kỹ thuật |
| FR-20 | UC-21 | D06 | [CLI publication](../../apps/api/app/modules/p507_cli.py) | TC-05 / TC-10 | E-preview, E-pg · synthetic |
| MT1-01 | UC-19 | D01 | Registry, một room P507 | TC-17 | chờ đủ ≥3 phòng thực |
| MT1-02 | UC-03 | D01 | FR-03/DR-01 ánh xạ kỹ thuật | TC-03 / TC-17 | E-preview, chờ kiểm kê thực |
| MT1-03 | UC-10 | D05 | FR-10 trạng thái mẫu | TC-10 / TC-17 | E-pg, chờ nguồn thực |
| MT1-04 | UC-12 | D06 | FR-12 realtime | TC-11 / TC-17 | E-preview, quy trình đo source-to-frame chờ |
| MT2-01 | UC-02 | D04 | FR-02 Web3D | TC-02 / TC-17 | E-r5, field mobile chờ |
| MT2-02 | UC-06 | D04 | FR-06 XR | TC-06 / TC-17 | IWER, thiết bị thật BLOCKED |
| MT2-03 | UC-02 | D04 | FR-02 Web3D | TC-17 | GPU P507 riêng, workload KPI chờ điều kiện |
| MT2-04 | UC-06 | D04 | FR-06 XR | TC-17 | chờ kính VR thật |
| MT2-05 | UC-01 | D07 | NFR-01 UI | TC-17 | Đồng thuận, 15 người và quy trình BLOCKED |
| MT3-01 | UC-13 | D05 | FR-13 bài thử mẫu, FR-16 product synthetic | TC-12 / TC-13 | Kiểm kỹ thuật local, KPI chính thức chờ nghiệm thu |
| MT3-02 | UC-14 | D06 | FR-14/15 bài thử mẫu | TC-12 | E-pg synthetic, policy BLOCKED |
| MT3-03 | UC-15 | D06 | FR-15 bài thử mẫu | TC-12 / TC-17 | E-pg oracle synthetic, KPI chưa nghiệm thu |
| MT3-04 | UC-18 | D06 | FR-18 bài thử mẫu | TC-14 / TC-17 | E-dev/E-pg, KPI chưa nghiệm thu |

<!-- publication:internal -->

## Phụ lục nội bộ về thực thi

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
