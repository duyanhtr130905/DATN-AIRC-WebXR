# D02 — Software Requirements Specification (SRS)

**Phiên bản 1.3 · 03/12/2026 · IN_REVIEW**

[Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

Phạm vi là bản sao số không gian AIRC với Catalog, Viewer, trạng thái và lưu vết. Bản chạy local hiện phục vụ P507 R5 Compact và fixture M4 synthetic. Tài liệu phân tích yêu cầu từ [KPI gốc](../02-requirements-kpi.md), [Roadmap 2.0](../ROADMAP.md), [ADR](../decisions/0001-technology-options.md) và code sau tái cấu trúc. Approval ghi theo phạm vi quyết định đã có. Các mục suy từ source giữ PROPOSED cho tới khi được xác nhận.

**Thuật ngữ.** Logical ID là định danh đối tượng trong manifest. UUID chuẩn là khóa đối chiếu Catalog. UNPLACED là ID giữ trong hồ sơ mà không xuất hiện trong tập 150 đối tượng đã bố trí. Provenance mô tả nguồn, phân loại và quyền công bố. CAS ghi phiên bản có điều kiện. Outbox lưu thông báo trong cùng giao dịch. ACK xác nhận từng client event ID. Proof là bí mật chứng minh quyền với phiên synthetic.

**Actors.** Khách, vận hành Admin, đầu mối AIRC, chủ dự án/giảng viên và người bảo trì. Client trao đổi với API qua REST public/private và WebSocket. R5 dùng Room Package, GLB, manifest. PostgreSQL quản lý Catalog, State, lịch sử, outbox, Room Visit, phiên M4/v2 và lượt gửi Questions/Feedback. TESTROOM phục vụ kiểm chứng kỹ thuật synthetic. Vận hành loopback theo [D09](../deployment/D09-OPERATIONS.md).

## Phạm vi áp dụng và nguồn yêu cầu

P507 là không gian triển khai hiện hành. Visual Alignment của PR #41 điều chỉnh cách trình bày mô hình R5 Compact tại runtime trong phạm vi đã được chủ dự án chấp nhận về hình thức. Việc vận hành dữ liệu AIRC hoặc mở rộng Digital Twin phụ thuộc các quyết định quyền dữ liệu, danh tính đối tượng, chính sách Visitor và điều kiện đo trong roadmap.

## Các nhóm yêu cầu và tiêu chí chấp nhận

FR mô tả hành vi, DR mô tả dữ liệu và NFR mô tả điều kiện chất lượng hoặc vận hành. ID mới tiếp nối số cuối của từng nhóm. Acceptance trong bảng là điều kiện cần quan sát; D08 ghi môi trường và oracle theo từng phép thử. Bảng yêu cầu ghi hành vi, nguồn, actor, ưu tiên và truy vết. Bảng tình trạng bên dưới ghi phạm vi phê duyệt, thực thi và mức kiểm chứng theo cùng ID. D08 ánh xạ tới 13 KPI gốc và test theo workload tương ứng.

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Actor · ưu tiên | UC · Kiểm thử |
| --- | --- | --- | --- | --- |
| FR-01 | Chọn phòng và mở Viewer. P507 mở được từ Spaces, vị trí room chưa khảo sát hiện khóa. | UI ADR, M6 | Khách · cao | UC-01 · TC-01 |
| FR-02 | Điều hướng Web3D bằng chuột/phím, có reset và danh sách khi canvas không khả dụng; chuyển selection không reset pose. | M5, UI ADR | Khách · cao | UC-02 · TC-02 |
| FR-03 | Chọn đối tượng từ danh sách/ray; inspector chỉ báo xác thực khi logical ID, UUID, phòng, loại và revision khớp. | R5, UI ADR | Khách · cao | UC-03 · TC-03 |
| FR-04 | Kéo, ngồi, rời và cất 34 ghế R5 theo trạng thái, collider và thao tác hợp lệ. | R5 | Khách · cao | UC-04 · TC-04 |
| FR-05 | Hiện thông tin public, provenance, freshness và cảnh báo stale; không đưa nội dung private sang Viewer. | M3, UI ADR | Khách · cao | UC-05 · TC-05 |
| FR-06 | Đề nghị AR/VR khi khả dụng và có user gesture; cho thoát, khôi phục hoặc quay lại Web3D an toàn. | M5 | Khách · cao | UC-06 · TC-06 |
| FR-07 | Khi GLB/manifest thiếu hoặc lỗi hash, báo unavailable, giữ điều hướng danh sách và cho retry. | R5, source | Khách · cao | UC-07 · TC-07 |
| FR-08 | Operator đăng nhập loopback, dùng session cookie, gửi đúng origin/CSRF khi ghi, hết hạn hoặc logout thu hồi session. | M3 | Admin · cao | UC-08 · TC-08 |
| FR-09 | Quản lý Catalog manual-first, giữ UUID; archive bản ghi riêng và lọc bản ghi đã ẩn khỏi public. | M3 | Admin · cao | UC-09 · TC-09 |
| FR-10 | Ghi quan sát có source, observed time và expected version; xung đột 409 giữ draft; cập nhật state/history/outbox nhất quán. | M3, M1-B | Admin · cao | UC-10 · TC-10 |
| FR-11 | Đọc lịch sử theo phiên bản/hàng tiếp theo với visibility thích hợp và thông tin nguồn. | M1-B, M3 | Admin/khách · cao | UC-11 · TC-10 |
| FR-12 | Viewer áp snapshot/delta public sau khi Catalog hợp lệ và nối lại khi lệch chuỗi. Admin làm mới dữ liệu theo invalidation private. | M1-B/C, UI ADR | Khách/Admin · cao | UC-12 · TC-11 |
| FR-13 | Tạo phiên synthetic sau opt-in rõ ràng, mỗi lần bắt đầu logic có một server session_start; proof gắn vào phiên. | M4 scope | Khách demo · cao | UC-13 · TC-12 |
| FR-14 | Khôi phục phiên synthetic khi reload hợp lệ; xử lý proof mất hoặc bị thu hồi và storage lỗi. | M4 scope | Khách demo · cao | UC-14 · TC-12 |
| FR-15 | Lưu offline theo client event ID; chỉ xóa event ACK hợp lệ, retry không trùng, vẫn kết thúc được sau 128 interaction chờ. | M4, PR #32 | Khách demo · cao | UC-15 · TC-12 |
| FR-16 | Với consent riêng, lưu một phiên AIRC gồm các lượt ghé ghim Room Package. Khôi phục bằng proof còn hạn và đối chiếu event theo allowlist. | Phạm vi triển khai local/synthetic, Visitor policy | Khách · cao | UC-16 · TC-13 |
| FR-17 | Gửi câu hỏi plain text và đánh giá theo questionnaire, với consent độc lập và quyền xóa theo lượt gửi. Operator xử lý câu hỏi qua CAS có audit. | Phạm vi triển khai local/synthetic, Visitor policy | Khách/Admin · cao | UC-17 · TC-13 |
| FR-18 | Operator xem báo cáo synthetic theo UTC và phòng, đối chiếu analytics/chi tiết và xuất CSV/JSON với quyền riêng. | M4 và phạm vi sản phẩm local | Admin · cao | UC-18 · TC-14 |
| DR-01 | Xác minh package trước onboarding; 150 UUID bố trí, giữ 121 + 29 UUID, 2 UNPLACED ngoài tập và tái chạy không mất dữ liệu. | R5, M6 tooling | Bảo trì · cao | UC-19 · TC-15 |
| NFR-01 | Dùng keyboard/focus rõ, trạng thái screen-reader, responsive, điều khiển có nhãn; kiểm thủ công các node axe incomplete. | UI ADR, source | Khách/Admin · cao | UC-01 · TC-16 |
| NFR-02 | Chỉ phục vụ local demo từ loopback, xác minh asset bằng hash, cô lập credentials/private data và gate Visitor. | ADR, R5 | Bảo trì · cao | UC-08 · TC-08 |
| NFR-03 | Mở rộng theo Room Package và identity riêng; nghiệm thu ≥3 phòng từ dữ liệu thực đủ quyền. | M6, MT1-01 | AIRC/Bảo trì · cao | UC-19 · TC-17 |
| NFR-04 | Giữ ngưỡng, workload và protocol MT1–MT3 đang có; cần xác nhận protocol thực địa trước kết luận. | KPI | Giảng viên · cao | UC-19 · TC-17 |
| FR-19 | Dừng phiên M4 giữ dữ liệu đã ghi và đồng bộ terminal một lần. Revoke qua xóa làm proof cũ vô hiệu, xóa phiên và bản ghi phụ thuộc; thao tác lại không khôi phục phiên. | M4 scope, PR #32 | Khách fixture · cao | UC-20 · TC-12 |
| DR-02 | Ghi current/history/outbox và cursor có giao dịch; retry giữ định danh event và không nhân bản các bản ghi đã commit. | M1-B, M4 scope | Bảo trì · cao | UC-10 / UC-15 · TC-10 / TC-12 |
| NFR-05 | Kiểm capability Web3D/AR/VR tại runtime, có đường fallback. Đối chiếu thiết bị mục tiêu theo MT2-01/02. | M5, KPI | Khách · cao | UC-02 / UC-06 · TC-06 / TC-17 |
| NFR-06 | Cho kiểm hash, schema descriptor và identity trước onboarding, giữ tài liệu contract cùng nguồn và tái lập test khi nâng phiên bản. | R5 baseline, quy tắc repo | Bảo trì · cao | UC-19 · TC-15 |
| FR-20 | Công bố quan sát synthetic qua CLI có guard, CAS và retry an toàn theo contract. | Quyết định dữ liệu synthetic | Maintainer · cao | UC-21 · TC-05 / TC-10 |

## Tình trạng phê duyệt và kiểm chứng

| ID | Phê duyệt | Thực thi | Kiểm chứng |
| --- | --- | --- | --- |
| `FR-01` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-02` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-03` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-04` | APPROVED | IMPLEMENTED | PARTIAL |
| `FR-05` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-06` | APPROVED | IMPLEMENTED | PARTIAL |
| `FR-07` | PROPOSED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-08` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-09` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-10` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-11` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-12` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-13` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-14` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-15` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-16` | APPROVED LOCAL | IMPLEMENTED LOCAL | PARTIAL |
| `FR-17` | APPROVED LOCAL | IMPLEMENTED LOCAL | PARTIAL |
| `FR-18` | APPROVED LOCAL | IMPLEMENTED | TECHNICALLY VERIFIED LOCAL |
| `DR-01` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `NFR-01` | PROPOSED | PARTIAL | PARTIAL |
| `NFR-02` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `NFR-03` | APPROVED | PARTIAL | BLOCKED |
| `NFR-04` | APPROVED | PARTIAL | BLOCKED |
| `FR-19` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `DR-02` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `NFR-05` | APPROVED | IMPLEMENTED | PARTIAL |
| `NFR-06` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |
| `FR-20` | APPROVED | IMPLEMENTED | TECHNICALLY VERIFIED |

### Phạm vi công bố synthetic

FR-20 theo dấu quyền công bố giới hạn của maintainer. Trước công bố phải xác minh database đích, revision, subject và provenance synthetic. Expected version và đối chiếu cùng quan sát quyết định commit, nhận lại kết quả hiện có hoặc từ chối. Tiêu chí kiểm là Viewer chỉ nhận dữ liệu public hợp lệ sau commit và private Admin vẫn cô lập. [Quyết định dữ liệu](../decisions/P507-SYNTHETIC-PRODUCT-DATA-SCOPE.md).

## Quy tắc nghiệp vụ và chấp nhận

1. Chỉ public snapshot/delta của bản ghi đủ visibility. Private Admin có stream cursor riêng. Mẫu synthetic mang provenance synthetic và gắn scope demo.
2. Asset R5 và Catalog là hai cổng độc lập. Có GLB hợp lệ vẫn có thể thiếu Catalog. Ứng viên giữ cảnh báo unseeded, invalid mapping, stale và unavailable.
3. Thao tác ghi Admin yêu cầu profile cho phép, session hợp lệ, origin và CSRF; cập nhật đồng thời áp dụng expected version. Việc công bố synthetic được giới hạn theo CLI hiện hành.
4. M4 lưu định danh giả danh cho mục đích test. Mở thu thập P507/feedback cần phê duyệt mục đích, consent, proof, retention, deletion, access và export.
5. Tiêu chí usability, hiệu năng và reliability chính thức giữ tại [02 — Requirements và KPI](../02-requirements-kpi.md). Bằng chứng test synthetic là điều kiện kỹ thuật của [D08](../testing/D08-TEST-RTM.md).

## Giao diện bên ngoài, phụ thuộc và quyền dữ liệu

- Khách dùng browser desktop/mobile. WebXR phụ thuộc WebGL, capability, secure context, quyền và user activation. Thiết bị và protocol nghiệm thu tham chiếu MT2.
- Backend cung cấp REST Catalog/State, public WS và các giao diện local có gate. Admin xác thực lại khi session hết hạn; quyền đọc báo cáo dựa trên phiên operator, quyền xuất yêu cầu thêm CSRF. D06 ghi luồng và giới hạn.
- Dữ liệu lưu tại PostgreSQL theo D05. Asset/manifest được xác minh trước tải. Các cổng bảo mật giữ phân loại provenance và visibility ở mọi lớp.
- FR-16 local/synthetic có cờ mặc định tắt và yêu cầu consent riêng. Ghi phiên hoặc phản hồi của khách thực tế cần xác nhận owner/AIRC về mục đích, consent/revoke, role, TTL, retention, xóa, export và điều kiện phục hồi.

## Quản lý thay đổi

Gắn ID yêu cầu, actor, nguồn phê duyệt, tiêu chí và nguyên nhân trước khi đổi contract. Cập nhật D03–D08 khi thay định danh, route, schema hoặc test. Hồ sơ phân tích đưa ra TO-BE cho phần còn mở. [D03](../analysis/D03-USE-CASES.md) · [D08](../testing/D08-TEST-RTM.md) · [Quy trình](../README.md#quy-trình-thay-đổi)
