# D05 — Thiết kế cơ sở dữ liệu

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

## Nhóm thực thể và quan hệ

Cơ sở dữ liệu giúp trả lời ba câu hỏi. Phòng và đối tượng nào được quản lý? Ai được đọc hoặc thay đổi thông tin? Có thể phục hồi lịch sử hoặc kiểm tra báo cáo từ các bản ghi nào? Sơ đồ quan hệ tổng quan cho thấy các liên kết chính, sau đó hai góc nhìn chi tiết giải thích lượt ghé, gói phòng và phản hồi.

| Nhóm | Dữ liệu và quan hệ |
| --- | --- |
| Danh mục và gói phòng | Một phòng có nhiều đối tượng và phiên bản gói. Bảng ánh xạ giữ mã mô hình và UUID danh mục của từng phiên bản, kể cả sau khi phiên bản ngừng hoạt động. |
| Quan sát và phát tin | Mỗi chủ thể có tình trạng theo loại và phạm vi xem. Bảng lịch sử lưu từng phiên bản. Bảng phát tin giữ thay đổi đến khi bộ phát có thể xử lý. |
| Quản trị và nhật ký | Tài khoản có các phiên đăng nhập riêng. Nhật ký ghi thao tác quản trị, thời điểm và đối tượng bị tác động. |
| Phiên và lượt ghé | Một phiên có các lượt ghé, mỗi lượt gắn với một phiên bản phòng. Sự kiện lưu theo thứ tự trong phiên và có thể tham chiếu đối tượng. |
| Câu hỏi và đánh giá | Mỗi lượt gửi có mã được chuẩn bị trước. Câu hỏi có trạng thái xử lý. Một đánh giá gồm các câu trả lời theo từng tiêu chí; đánh giá hợp lệ cần có mục hài lòng chung. |

<!-- publication:diagram DIA-11 -->

## Từ khái niệm đến lược đồ logic

Một đối tượng thuộc một phòng. Khóa ghép kiểm tra UUID đối tượng đi cùng đúng phòng. Đối với tình trạng, loại chủ thể quyết định bản ghi dùng khóa phòng hay khóa đối tượng. Phạm vi công khai và riêng có lịch sử và vị trí đồng bộ riêng. Liên kết giữa lần yêu cầu bắt đầu và phiên có thể để trống trước khi phiên được tạo, hoặc khi phiên đã bị xóa.

Sơ đồ tổng quan chỉ ra hướng phụ thuộc. Góc nhìn gói phòng và lượt ghé giải thích cách giữ ngữ cảnh lịch sử khi phiên bản hoạt động thay đổi. Góc nhìn câu hỏi và đánh giá giải thích vì sao có thể xóa từng lượt gửi và vì sao điểm hài lòng chung là bắt buộc ở lúc hoàn tất giao dịch.

<!-- publication:diagram DIA-14 -->

<!-- publication:diagram DIA-34 -->

<!-- publication:diagram DIA-40 -->

### Quản trị viên và lượt tham quan

Tài khoản quản trị có phiếu phiên và nhật ký riêng. Phiên khách và lượt ghé liên kết với gói đang dùng khi bắt đầu lượt.

<!-- publication:diagram DIA-41 -->

<!-- publication:diagram DIA-42 -->

<!-- publication:diagram DIA-35 -->

<!-- publication:diagram DIA-43 -->

## Giao dịch và phục hồi

- FK ghép buộc object thuộc đúng phòng. Constraint khác phân biệt room-state với object-state. Audience phân tách scope, version history không trùng trên cùng state ID.
- Service khóa mục tiêu/cursor, kiểm CAS, ghi current/history/outbox public cùng giao dịch. Thông báo riêng có cursor riêng. Khi phát lại, hệ thống kiểm lại quyền xem; outbox lease có retry và exhausted. Snapshot phục hồi gap.
- Visitor khóa phiên khi ghi. Unique event ID và ordinal kiểm idempotency/thứ tự. Scope v1 giữ chuỗi fixture. V2 resolve room/revision từ Room Visit và kiểm object cùng package.
- Migration 0008 thêm Room Package. 0009 mở rộng Visitor để giữ cả v1 và v2. 0010 thêm Questions và Feedback. 0011 thêm digest, hạn và ID biên nhận cho quyền xóa Visitor v2. Các migration mới chỉ áp dụng trên database disposable đã xác minh. [D09](../deployment/D09-OPERATIONS.md)

Trigger `history_append_only` chạy trước DELETE hoặc UPDATE trên `state_history` và gọi `reject_history_mutation()`. Lịch sử được thêm cùng ghi state. Database catalog trích được một trigger user-defined; các trigger nội bộ do PostgreSQL triển khai khóa ngoại được loại khỏi kết quả đó.

### Thời gian và phạm vi dữ liệu

Các cột kiểu TIMESTAMP WITH TIME ZONE chứa thời điểm tuyệt đối, PostgreSQL hiển thị theo timezone kết nối. Cột `source_observed_at` biểu diễn lúc quan sát; `committed_at` gắn với ghi dữ liệu; `published_at` theo dấu dispatcher trên outbox. Điều kiện chấp nhận tại browser cần bằng chứng riêng. Các ngày báo cáo diễn giải theo UTC. Khóa proof được lưu dạng digest trong phạm vi fixture, còn metadata công khai giới hạn theo visibility. D09 quy định cách hồi phục DB riêng trước khi phục vụ lại.

## Điều kiện mở rộng

Dữ liệu thật và mở rộng phòng phụ thuộc khảo sát/quyền. Việc dùng consent, retention, proof, free text và export cho khách thật chờ quyết định. [Visitor policy](../closure/VISITOR-POLICY.md)

## Đối chiếu dữ liệu P507 với mã nguồn (AS-IS)

| Migration | Model và bảng PostgreSQL | Cách sử dụng |
| --- | --- | --- |
| 0001 | Room → rooms, Object → objects | UUID là khóa liên kết. external_reference chỉ cho logical_id R5 khi nguồn synthetic và UUID suy ra khớp. |
| 0002, 0003 | CurrentState → current_states, StateHistory → state_history, Outbox → outbox, RoomStateCursor → room_state_cursors | Ghi hiện trạng, lịch sử và thông báo trong cùng giao dịch. Tách audience. Luồng Admin lấy sequence riêng từ outbox, không dùng con trỏ công khai. |
| 0003, 0004 | AdminCatalog → admin_catalog, AdminAudit → admin_audit | Lưu thông tin riêng, revision, cờ archived và dấu vết thao tác. Đối chiếu nguồn theo lần ghi. |
| 0008 | [RoomPackageRevision, RoomPackageObject](../../apps/api/app/database/package_models.py) | Giữ phiên bản gói hiện hành độc lập với phiên bản dữ liệu. |

**Phạm vi Shared Viewer.** Dùng UUID và phiên bản hiện có để ghép dữ liệu trong giao diện. Lịch sử trạng thái tra theo ID trạng thái. Audit Catalog ghi dấu vết thao tác, không bảo đảm tái tạo mọi giá trị cũ. Các bảng Visitor, Questions, Feedback và Reports theo migrations đến 0011. Draft #52 thêm [0012 cho agent](#postgresql-thử-nghiệm-agent--hiện-trạng-0012_agents).

## Phụ lục từ điển dữ liệu

Phụ lục dùng tên trường PostgreSQL để hỗ trợ tra cứu và tiếp quản. Dấu — trong cột mặc định nghĩa là PostgreSQL không đặt giá trị mặc định. Phần mô tả sau mỗi bảng ghi khóa, kiểm tra và chỉ mục có liên quan. [Chuỗi thay đổi cơ sở dữ liệu](../../apps/api/alembic/versions).

### alembic_version · Alembic

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `version_num` | `VARCHAR(32)` | Không | — | Alembic revision đã áp dụng. |

- PK `version_num`.

### rooms · Danh mục

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `name` | `VARCHAR(256)` | Không | — | Tên hiển thị/đối chiếu. |
| `source_kind` | `VARCHAR(16)` | Không | `'unknown'::character varying` | Phân loại provenance. |
| `metadata` | `JSONB` | Không | `'{}'::jsonb` | Thuộc tính mở rộng theo CHECK. |
| `evidence_ref` | `TEXT` | Có | — | Tham chiếu bằng chứng nguồn. |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm tạo hàng. |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm cập nhật gần nhất. |
| `code` | `VARCHAR(64)` | Không | — | Mã nghiệp vụ ổn định của phòng. |

- PK `id`.
- UNIQUE `rooms_code_key` (`code`).
- CHECK `ck_rooms_code` gồm `length(TRIM(BOTH FROM code)) > 0`.
- CHECK `ck_rooms_metadata` gồm `jsonb_typeof(metadata) = 'object'::text AND octet_length(metadata::text) <= 8192`.
- CHECK `ck_rooms_name` gồm `length(TRIM(BOTH FROM name)) > 0`.
- CHECK `ck_rooms_source_kind` gồm `source_kind::text = ANY (ARRAY['synthetic'::character varying, 'unknown'::character varying, 'real_verified'::character varying]::text[])`.
- CHECK `ck_rooms_verified_evidence` gồm `source_kind::text <> 'real_verified'::text OR evidence_ref IS NOT NULL AND length(TRIM(BOTH FROM evidence_ref)) > 0`.
- INDEX `ix_rooms_source_id` theo `source_kind, id`.

### objects · Danh mục

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `name` | `VARCHAR(256)` | Không | — | Tên hiển thị/đối chiếu. |
| `source_kind` | `VARCHAR(16)` | Không | `'unknown'::character varying` | Phân loại provenance. |
| `metadata` | `JSONB` | Không | `'{}'::jsonb` | Thuộc tính mở rộng theo CHECK. |
| `evidence_ref` | `TEXT` | Có | — | Tham chiếu bằng chứng nguồn. |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm tạo hàng. |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm cập nhật gần nhất. |
| `room_id` | `UUID` | Không | — | Mã định danh phòng gắn với bản ghi. |
| `type` | `VARCHAR(64)` | Không | — | Phân loại đối tượng public. |
| `transform` | `JSONB` | Có | — | Pose hoặc transform dạng JSON theo schema nguồn. |
| `external_reference` | `VARCHAR(256)` | Có | — | Định danh phía nguồn dùng đối chiếu. |

- PK `id`.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- UNIQUE `uq_object_id_room` (`id, room_id`).
- CHECK `ck_objects_metadata` gồm `jsonb_typeof(metadata) = 'object'::text AND octet_length(metadata::text) <= 8192`.
- CHECK `ck_objects_name` gồm `length(TRIM(BOTH FROM name)) > 0`.
- CHECK `ck_objects_source_kind` gồm `source_kind::text = ANY (ARRAY['synthetic'::character varying, 'unknown'::character varying, 'real_verified'::character varying]::text[])`.
- CHECK `ck_objects_transform` gồm `transform IS NULL OR jsonb_typeof(transform) = 'object'::text AND octet_length(transform::text) <= 8192`.
- CHECK `ck_objects_type` gồm `length(TRIM(BOTH FROM type)) > 0`.
- CHECK `ck_objects_verified_evidence` gồm `source_kind::text <> 'real_verified'::text OR evidence_ref IS NOT NULL AND length(TRIM(BOTH FROM evidence_ref)) > 0`.
- INDEX `ix_objects_room_source_id` theo `room_id, source_kind, id`.

### room_package_revisions · Gói phòng

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `room_id` | `UUID` | Không | — | FK đến Catalog Room. |
| `revision` | `VARCHAR(96)` | Không | — | Revision gói, revision asset và mã trong descriptor. |
| `asset_revision` | `VARCHAR(96)` | Không | — | Revision gói, revision asset và mã trong descriptor. |
| `package_code` | `VARCHAR(96)` | Không | — | Revision gói, revision asset và mã trong descriptor. |
| `profile` | `VARCHAR(16)` | Không | — | Profile resolve và slug. |
| `route_slug` | `VARCHAR(64)` | Không | — | Profile resolve và slug. |
| `manifest_digest` | `VARCHAR(64)` | Không | — | SHA-256 manifest, descriptor và mapping chuẩn hóa. |
| `descriptor_digest` | `VARCHAR(64)` | Không | — | SHA-256 manifest, descriptor và mapping chuẩn hóa. |
| `mapping_digest` | `VARCHAR(64)` | Không | — | SHA-256 manifest, descriptor và mapping chuẩn hóa. |
| `active` | `BOOLEAN` | Không | `false` | Revision được chọn trong profile. |
| `registered_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm đăng ký. |
| `retired_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm dừng dùng revision. |

- PK `(room_id, revision)`. Partial UNIQUE theo `(profile, room_id)` và `(profile, route_slug)` cho hàng active.
- CHECK giới hạn hai profile synthetic, SHA-256 dạng hex thường và cấm active sau retire.

### room_package_objects · Gói phòng

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `room_id` | `UUID` | Không | — | Catalog Room và Object cùng phòng. |
| `object_id` | `UUID` | Không | — | Catalog Room và Object cùng phòng. |
| `revision` | `VARCHAR(96)` | Không | — | Revision gói và ID trong manifest. |
| `logical_id` | `VARCHAR(96)` | Không | — | Revision gói và ID trong manifest. |

- PK `(room_id, revision, object_id)`. UNIQUE `(room_id, revision, logical_id)`.
- FK ghép `(room_id, revision)` đến revision. FK ghép `(object_id, room_id)` đến Catalog Object, có index phục vụ kiểm tra. Các khóa đều không nullable.
- Registry giữ descriptor nguồn. Lifecycle chỉ cập nhật `active` và `retired_at`, giữ mapping cho mọi revision đã đăng ký.

### room_state_cursors · Trạng thái

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `room_id` | `UUID` | Không | — | Mã định danh phòng gắn với bản ghi. |
| `sequence` | `BIGINT` | Không | `'0'::bigint` | Thứ tự theo scope cursor. |

- PK `room_id`.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- CHECK `ck_cursor_sequence` gồm `sequence >= 0`.

### admin_accounts · Xác thực

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `username` | `VARCHAR(64)` | Không | — | Tên nhận dạng operator. |
| `password_hash` | `VARCHAR(256)` | Không | — | Digest mật khẩu theo cơ chế lưu của Admin. |
| `active` | `BOOLEAN` | Không | `true` | Trạng thái cho phép sử dụng account. |

- PK `id`.
- UNIQUE `admin_accounts_username_key` (`username`).

### admin_sessions · Xác thực

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `digest` | `VARCHAR(64)` | Không | — | Mã băm của mã phiên quản trị. |
| `account_id` | `UUID` | Không | — | Khóa operator liên hệ nếu có. |
| `expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Hạn sử dụng của session hoặc attempt. |

- PK `digest`.
- FK `account_id` → `admin_accounts` (`id`). ON DELETE NO ACTION.

### admin_catalog · Admin Catalog

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `object_id` | `UUID` | Không | — | UUID đối tượng được liên hệ. |
| `name` | `VARCHAR(256)` | Không | — | Tên hiển thị/đối chiếu. |
| `kind` | `VARCHAR(64)` | Không | — | Loại đối tượng. |
| `group_name` | `VARCHAR(64)` | Không | — | Phân nhóm Catalog Admin. |
| `description` | `VARCHAR(512)` | Không | — | Mô tả phục vụ hiển thị. |
| `location` | `VARCHAR(256)` | Không | — | Nhãn vị trí manual-first. |
| `modeling` | `VARCHAR(16)` | Không | — | Phân loại khả năng biểu diễn mô hình. |
| `archived` | `BOOLEAN` | Không | — | Cờ archive điều khiển visibility. |
| `revision` | `BIGINT` | Không | — | Phiên bản để kiểm cập nhật Catalog. |

- PK `object_id`.
- FK `object_id` → `objects` (`id`). ON DELETE NO ACTION.

### state_history · Trạng thái

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `state_id` | `UUID` | Không | — | Khóa trạng thái có lịch sử. |
| `version` | `BIGINT` | Không | — | Phiên bản quan sát dùng CAS và history. |
| `value` | `JSONB` | Không | — | Giá trị quan sát có schema theo type. |
| `source_kind` | `VARCHAR(16)` | Không | — | Phân loại provenance. |
| `source_observed_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời gian nguồn quan sát. |
| `committed_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm ghi quan sát hoặc thông báo. |
| `source_note` | `VARCHAR(256)` | Có | — | Ghi chú ngắn của operator. |

- PK `id`.
- FK `state_id` → `current_states` (`id`). ON DELETE RESTRICT.
- UNIQUE `uq_history_state_version` (`state_id, version`).
- CHECK `ck_history_source` gồm `source_kind::text = ANY (ARRAY['synthetic'::character varying, 'unknown'::character varying, 'real_verified'::character varying]::text[])`.
- CHECK `ck_history_value` gồm `jsonb_typeof(value) = 'object'::text AND octet_length(value::text) <= 4096`.
- CHECK `ck_history_version` gồm `version >= 1`.

### current_states · Trạng thái

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `room_id` | `UUID` | Không | — | Mã định danh phòng gắn với bản ghi. |
| `target_room_id` | `UUID` | Có | — | Identity target khi quan sát về phòng. |
| `object_id` | `UUID` | Có | — | UUID đối tượng được liên hệ. |
| `state_type` | `VARCHAR(32)` | Không | — | Loại quan sát và schema payload. |
| `value` | `JSONB` | Không | — | Giá trị quan sát có schema theo type. |
| `version` | `BIGINT` | Không | — | Phiên bản quan sát dùng CAS và history. |
| `source_kind` | `VARCHAR(16)` | Không | — | Phân loại provenance. |
| `source_observed_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời gian nguồn quan sát. |
| `committed_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm ghi quan sát hoặc thông báo. |
| `audience` | `VARCHAR(8)` | Không | `'public'::character varying` | Kênh public hoặc private của state/outbox. |

- PK `id`.
- FK `object_id, room_id` → `objects` (`id, room_id`). ON DELETE RESTRICT.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- FK `target_room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- UNIQUE `uq_state_object_type` (`object_id, state_type, audience`).
- UNIQUE `uq_state_room_type` (`target_room_id, state_type, audience`).
- CHECK `ck_current_states_audience` gồm `audience::text = ANY (ARRAY['public'::character varying, 'admin'::character varying]::text[])`.
- CHECK `ck_state_source` gồm `source_kind::text = ANY (ARRAY['synthetic'::character varying, 'unknown'::character varying, 'real_verified'::character varying]::text[])`.
- CHECK `ck_state_target` gồm `state_type::text = 'room_schedule'::text AND target_room_id = room_id AND target_room_id IS NOT NULL AND object_id IS NULL OR (state_type::text = ANY (ARRAY['equipment_status'::character varying, 'exhibit_info'::character varying]::text[])) AND target_room_id IS NULL AND object_id IS NOT NULL`.
- CHECK `ck_state_value` gồm `jsonb_typeof(value) = 'object'::text AND octet_length(value::text) <= 4096`.
- CHECK `ck_state_version` gồm `version >= 1`.
- INDEX `ix_state_room_id` theo `room_id, id`.

### outbox · Phát thông báo

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `message_id` | `UUID` | Không | — | ID thông báo do server cấp. |
| `room_id` | `UUID` | Không | — | Mã định danh phòng gắn với bản ghi. |
| `sequence` | `BIGINT` | Không | — | Thứ tự theo scope cursor. |
| `event_type` | `VARCHAR(32)` | Không | `'state.updated'::character varying` | Loại tương tác theo allowlist. |
| `payload` | `JSONB` | Không | — | Nội dung thông báo có kiểm dạng. |
| `committed_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm ghi quan sát hoặc thông báo. |
| `published_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm dispatcher ghi trạng thái đã đánh thức. |
| `attempts` | `INTEGER` | Không | `0` | Số lần dispatcher thử gửi. |
| `next_attempt_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Lịch xử lý lại sớm nhất. |
| `lease_owner` | `UUID` | Có | — | UUID worker giữ quyền xử lý tạm thời. |
| `lease_until` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm hết lease. |
| `exhausted` | `BOOLEAN` | Không | `false` | Cờ dừng khi vượt giới hạn retry. |
| `audience` | `VARCHAR(8)` | Không | `'public'::character varying` | Kênh public hoặc private của state/outbox. |

- PK `message_id`.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- UNIQUE `uq_outbox_room_sequence` (`room_id, sequence, audience`).
- CHECK `ck_outbox_audience` gồm `audience::text = ANY (ARRAY['public'::character varying, 'admin'::character varying]::text[])`.
- CHECK `ck_outbox_counters` gồm `sequence >= 1 AND attempts >= 0 AND attempts <= 5`.
- CHECK `ck_outbox_payload` gồm `jsonb_typeof(payload) = 'object'::text AND octet_length(payload::text) <= 8192`.
- CHECK `ck_outbox_type` gồm `event_type::text = 'state.updated'::text`.
- INDEX `ix_outbox_pending` theo `exhausted, published_at, next_attempt_at`.

### admin_audit · Nhật ký quản trị

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `account_id` | `UUID` | Có | — | Khóa operator liên hệ nếu có. |
| `target_id` | `UUID` | Có | — | Định danh chủ thể của quan sát/audit. |
| `operation` | `VARCHAR(40)` | Không | — | Loại thao tác quản trị được audit. |
| `outcome` | `VARCHAR(16)` | Không | — | Kết quả thao tác đã ghi trong audit. |
| `previous_revision` | `BIGINT` | Có | — | Revision trước thao tác quản trị. |
| `revision` | `BIGINT` | Có | — | Phiên bản để kiểm cập nhật Catalog. |
| `recorded_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm ghi audit. |
| `provenance` | `VARCHAR(16)` | Có | — | Phân loại nguồn do operator chọn trong phạm vi cho phép. |
| `observed_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm operator khai báo đã quan sát. |
| `source_note` | `VARCHAR(256)` | Có | — | Ghi chú ngắn của operator. |

- PK `id`.
- FK `account_id` → `admin_accounts` (`id`). ON DELETE NO ACTION.

### visitor_sessions · Phiên tham quan

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `token_digest` | `VARCHAR(64)` | Không | — | Digest proof/token, không chứa giá trị cookie. |
| `token_expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Hạn hiệu lực proof đã cấp. |
| `schema_version` | `INTEGER` | Không | — | Phiên bản hình dạng event. |
| `source_kind` | `VARCHAR(16)` | Không | — | Phân loại provenance. |
| `scope` | `VARCHAR(20)` | Không | — | Phân loại môi trường/scope. |
| `consent_marker` | `VARCHAR(24)` | Không | — | Phiên bản đồng thuận theo scope, xác nhận theo đồng hồ server lúc tạo phiên. |
| `started_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm tạo phiên. |
| `last_seen_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm cập nhật phiên gần nhất. |
| `ended_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm server ghi kết thúc. |
| `event_count` | `INTEGER` | Không | — | Số lượng event đã ghi trong phiên. |

- PK `id`.
- UNIQUE `visitor_sessions_token_digest_key` (`token_digest`).
- UNIQUE `(id, schema_version)` làm đích FK ghép của event và lượt ghé.
- CHECK `ck_visitor_sessions_scope` yêu cầu nguồn synthetic và một trong hai bộ `(1, synthetic_local, synthetic_opt_in_v1)` hoặc `(2, product_synthetic, product_tracking_v1)`.
- INDEX `ix_visitor_sessions_started_id` theo `started_at, id`.

### visitor_start_attempts · Phiên tham quan

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `schema_version` | `INTEGER` | Không | `1` | Phiên bản intent. |
| `request_digest` | `VARCHAR(64)` | Có | — | Fingerprint consent, room slug và attempt UUID ở v2. |
| `pending_digest` | `VARCHAR(64)` | Có | — | Digest proof intent chưa tiêu thụ. |
| `expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Hạn sử dụng của session hoặc attempt. |
| `session_id` | `UUID` | Có | — | Khóa phiên liên kết đến intent/sự kiện. |
| `delete_digest` | `VARCHAR(64)` | Có | — | Digest quyền xóa độc lập của Visitor v2; phiên cũ có thể để trống. |
| `delete_expires_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Hạn xóa của phiên v2, tính 24 giờ từ lúc tạo phiên. |
| `cleared_session_id` | `UUID` | Có | — | ID biên nhận xóa, duy nhất trong `uq_visitor_attempt_cleared_session`; không có FK tới phiên đã xóa. |

- PK `id`.
- FK `session_id` → `visitor_sessions` (`id`). ON DELETE SET NULL.
- UNIQUE `visitor_start_attempts_session_id_key` (`session_id`).
- CHECK chỉ v2 có `request_digest`, dạng SHA-256 hex. Sau khi xóa session intent đã tiêu thụ vẫn giữ ID, thiếu proof và session nên retry không thể tạo lại.

### visitor_room_visits · Lượt ghé

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Lượt ghé, phiên sở hữu và phòng. |
| `session_id` | `UUID` | Không | — | Lượt ghé, phiên sở hữu và phòng. |
| `room_id` | `UUID` | Không | — | Lượt ghé, phiên sở hữu và phòng. |
| `schema_version` | `INTEGER` | Không | `2` | Chỉ session v2. |
| `package_revision` | `VARCHAR(96)` | Không | — | Ghim revision và slug đã resolve. |
| `route_slug` | `VARCHAR(64)` | Không | — | Ghim revision và slug đã resolve. |
| `previous_visit_id` | `UUID` | Có | — | Lượt ghé trước trong cùng session. |
| `entered_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Khoảng lượt ghé, `left_at` null khi đang mở. |
| `left_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Khoảng lượt ghé, `left_at` null khi đang mở. |

- PK `id`. UNIQUE `(id, session_id)` và `(id, session_id, room_id, package_revision)` cho quan hệ ghép. Partial UNIQUE `(session_id) WHERE left_at IS NULL`.
- FK ghép `(session_id, schema_version)` đến session và cascade khi xóa. FK ghép `(room_id, package_revision)` giữ mapping lịch sử. FK ghép `(previous_visit_id, session_id)` giữ cùng session.
- CHECK v2, lượt ghé không tự tham chiếu, thời điểm rời không sớm hơn lúc vào.

### visitor_events · Phiên tham quan

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa chính của bản ghi. |
| `session_id` | `UUID` | Không | — | Khóa phiên liên kết đến intent/sự kiện. |
| `ordinal` | `INTEGER` | Không | — | Thứ tự event trong một phiên. |
| `schema_version` | `INTEGER` | Không | — | Phiên bản hình dạng event. |
| `event_type` | `VARCHAR(16)` | Không | — | Loại tương tác theo allowlist. |
| `room_id` | `VARCHAR(32)` | Có | — | Phòng fixture và đối tượng legacy v1. |
| `object_id` | `VARCHAR(32)` | Có | — | Phòng fixture và đối tượng legacy v1. |
| `room_visit_id` | `UUID` | Có | — | Mã lượt ghé bắt buộc cho mọi sự kiện v2. |
| `catalog_room_id` | `UUID` | Có | — | Mã phòng Catalog của lượt ghé, bắt buộc cho mọi sự kiện v2. |
| `catalog_object_id` | `UUID` | Có | — | UUID Catalog bắt buộc với sự kiện đối tượng v2. Sự kiện vòng đời và XR dùng null. |
| `package_revision` | `VARCHAR(96)` | Có | — | Revision v2 được ghim theo lượt ghé. |
| `xr_mode` | `VARCHAR(16)` | Có | — | Mode chỉ dành cho XR lifecycle v2. |
| `xr_lifecycle_id` | `UUID` | Có | — | Nhận diện lần vào/ra XR từ browser, tách các lượt XR sau reload. |
| `occurred_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm client khai báo. |
| `received_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm server tiếp nhận và ghi. |

- PK `id`.
- FK ghép `(session_id, schema_version)` đến session. V2 thêm FK ghép đến Room Visit cùng session/phòng/revision và đến mapping Catalog của revision. Xóa session cascade event và lượt ghé.
- UNIQUE `uq_visitor_events_session_ordinal` (`session_id, ordinal`).
- CHECK `ck_visitor_events_contract` giữ phòng và logical ID fixture ở nhánh v1. V2 yêu cầu context Room Visit đầy đủ, bỏ các cột fixture và kiểm object/mode theo loại event. Cả hai nhánh chỉ dùng ordinal 501 cho `session_end`.
- INDEX `ix_visitor_events_session_occurred_id` theo `session_id, occurred_at, id`.
- Partial UNIQUE `(session_id, xr_lifecycle_id, event_type)` khi có lifecycle id.

### submission_intents · Câu hỏi và Feedback

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | ID lượt gửi, dùng chung với nội dung đã commit. |
| `kind` | `VARCHAR(12)` | Không | — | questions hoặc feedback. |
| `issued_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Cấp intent, hết hạn gửi và hết hạn xóa. |
| `intent_expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Cấp intent, hết hạn gửi và hết hạn xóa. |
| `delete_expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Cấp intent, hết hạn gửi và hết hạn xóa. |
| `intent_digest` | `VARCHAR(64)` | Có | — | Digest proof gửi và nội dung chuẩn hóa. Xóa sau khi tombstone. |
| `payload_digest` | `VARCHAR(64)` | Có | — | Digest proof gửi và nội dung chuẩn hóa. Xóa sau khi tombstone. |
| `delete_digest` | `VARCHAR(64)` | Không | — | Digest proof xóa. Dọn giá trị hết hạn bằng CLI giữ identity. |
| `submitted_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Xác nhận commit hoặc đánh dấu tombstone. |
| `deleted_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Xác nhận commit hoặc đánh dấu tombstone. |

- PK `id`, UNIQUE `(id, kind)`. CHECK state bảo đảm tombstone không mang payload digest hoặc proof gửi. Index theo `issued_at` và `delete_expires_at` phục vụ quota.

### visitor_questions · Câu hỏi

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | ID lượt gửi. |
| `kind` | `VARCHAR(12)` | Không | — | Loại, phạm vi, phiên bản consent và kiểu target. |
| `scope` | `VARCHAR(16)` | Không | — | Loại, phạm vi, phiên bản consent và kiểu target. |
| `consent` | `VARCHAR(24)` | Không | — | Loại, phạm vi, phiên bản consent và kiểu target. |
| `target_type` | `VARCHAR(8)` | Không | — | Loại, phạm vi, phiên bản consent và kiểu target. |
| `room_id` | `UUID` | Có | — | Context Catalog và operator đã cập nhật trạng thái. |
| `object_id` | `UUID` | Có | — | Context Catalog và operator đã cập nhật trạng thái. |
| `operator_id` | `UUID` | Có | — | Context Catalog và operator đã cập nhật trạng thái. |
| `package_revision` | `VARCHAR(96)` | Có | — | Revision của target room hoặc object. |
| `message` | `TEXT` | Không | — | Câu hỏi plain text tối đa 1.000 ký tự sau trim. |
| `status` | `VARCHAR(8)` | Không | — | open/reviewed/resolved và phiên bản CAS. |
| `revision` | `BIGINT` | Không | — | open/reviewed/resolved và phiên bản CAS. |
| `submitted_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Mốc server của lượt gửi và workflow. |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Mốc server của lượt gửi và workflow. |
| `resolved_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Mốc server của lượt gửi và workflow. |

- PK `id`, FK `(id, kind)` đến intent, `(room_id, package_revision)` đến Room gói phòng với MATCH FULL, `(room_id, package_revision, object_id)` đến mapping. CHECK chọn target AIRC/phòng/đối tượng. FK operator đến AdminAccount. Index theo thời điểm gửi và ID.

### feedback_submissions · Đánh giá

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | ID lượt gửi. |
| `kind` | `VARCHAR(12)` | Không | — | Thông tin phân loại hoặc đồng thuận của lượt đánh giá. |
| `scope` | `VARCHAR(16)` | Không | — | Thông tin phân loại hoặc đồng thuận của lượt đánh giá. |
| `consent` | `VARCHAR(24)` | Không | — | Thông tin phân loại hoặc đồng thuận của lượt đánh giá. |
| `target_type` | `VARCHAR(8)` | Không | — | Thông tin phân loại hoặc đồng thuận của lượt đánh giá. |
| `room_id` | `UUID` | Có | — | Mã phòng hoặc phiên bản gói khi đánh giá theo phòng. |
| `package_revision` | `VARCHAR(96)` | Có | — | Mã phòng hoặc phiên bản gói khi đánh giá theo phòng. |
| `questionnaire_version` | `VARCHAR(24)` | Không | — | Phiên bản questionnaire và khóa answer bắt buộc. |
| `overall_criterion` | `VARCHAR(24)` | Không | `'overall_satisfaction'::character varying` | Phiên bản questionnaire và khóa answer bắt buộc. |
| `submitted_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Mốc nhận lượt gửi. |

### feedback_answers · Đánh giá

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `feedback_id` | `UUID` | Không | — | PK ghép, một câu trả lời cho mỗi tiêu chí. |
| `criterion` | `VARCHAR(24)` | Không | — | PK ghép, một câu trả lời cho mỗi tiêu chí. |
| `rating` | `SMALLINT` | Có | — | 1–5. Null chỉ có nghĩa là không áp dụng cho XR. Bỏ qua tạo 0 hàng. |

- FK `(id, kind)` đến intent, FK Room gói phòng MATCH FULL và FK deferred `(id, overall_criterion)` buộc có answer tổng thể lúc commit. Answer cascade khi xóa Feedback. Không liên kết với Visitor Session.

## PostgreSQL thử nghiệm agent · hiện trạng 0012_agents

Sau `0011_visitor_delete_proof`, Alembic bổ sung ba bảng trong `app.database.agent_models`. Mặc định các cột bắt buộc, trừ object_id. Phạm vi dữ liệu mô phỏng local-synthetic, tách khỏi VisitorSession, M4 và feedback.

- `agents` (Agent) có PK ghép (room_id UUID, revision varchar(96), id varchar(128)), FK (room_id, revision) tới room_package_revisions và FK (object_id UUID nullable, room_id) tới objects(id, room_id). name text, kind varchar(24) gồm guide, human, room, equipment, furniture, exhibit. knowledge text, source text, visibility varchar(8) public hoặc internal, enabled boolean và version integer. Mã xử lý dùng `kind` để chọn nhánh định tuyến và loại trạng thái. Schema chưa có registry quyền công cụ hoặc CHECK cho kind/visibility/version. Agent phòng và nhân vật không có object_id. Quan hệ thuộc phòng và liên kết vật dùng FK, trạng thái dùng nguồn hiện hành.
- `agent_history` (AgentHistory) dùng (room_id, revision, agent_id varchar(128)) làm FK tới PK agents, thêm version integer thành PK. Lưu knowledge text, source text, enabled boolean, visibility varchar(8) và created_at timestamptz của phiên bản bị thay thế. Khóa hàng khi sửa và kiểm version.
- `agent_interactions` (AgentInteraction) dùng cùng FK tới agents, PK id UUID, version integer, status varchar(16), elapsed_ms, retrieval_ms và routing_ms kiểu double precision, created_at timestamptz. Chỉ lưu đo xử lý khi đồng ý, không có câu hỏi, âm thanh, định danh khách hoặc mã phiên. Không tính phản hồi thiếu căn cứ hoặc yêu cầu làm rõ là câu trả lời thành công. Chỉ số thời gian xử lý có thể bao gồm thời gian chờ bộ chọn tùy chọn. Chưa có cột thời gian inference riêng, độ trễ client hoặc lỗi trước bước ghi. FK nối tới hồ sơ theo scope, không ràng buộc cột version với một hàng history. Migration 0012 chỉ tiến về trước, guard kiểm DB local disposable trước khi ghi. [ORM](../../apps/api/app/database/agent_models.py) · [Alembic](../../apps/api/alembic/versions/0012_agents.py).

## Dữ liệu Phương án C chờ duyệt

Lớp cấu hình đề xuất giữ scope phòng, revision, mã hồ sơ, UUID tùy chọn, version và nguồn. Bản quyền công cụ và phiên bản policy cần được xác định tại thời điểm lập kế hoạch và kiểm lại khi thực thi. Kế hoạch trong bộ nhớ mang ID xử lý tạm, tham chiếu tới phiên bản mục tiêu, quyền, evidence và trạng thái. Chỉ cân nhắc persistence khi ca khôi phục buộc phải có. Bản ghi đánh giá có thể dùng ID lượt thử độc lập, vai tiếp nhận, vật được hỏi, vai thực thi từng bước, loại kết quả, phiên bản nguồn và thời gian. Product Visitor, M4, lịch sử tri thức chính thức, current state và sở thích của khách có mục đích và vòng đời riêng. [Kiểm soát ký ức](../closure/VISITOR-POLICY.md#ghi-nhớ-qua-phiên--đề-xuất-chờ-duyệt). Tên bảng, field, index, FK, TTL và retention chỉ chốt sau duyệt. Kiểm truy vấn theo phòng/revision, cập nhật version, rollback, xóa và truy cập đồng thời trên DB disposable.

**Thiết kế dữ liệu tổng hợp.** Dùng sidecar `p507-r5-synthetic-v1` đã kiểm 150 logical ID/UUID. Giữ hai ghế UNPLACED trong provenance của nguồn, ngoài registry runtime. Mã phiên bản kịch bản, seed và lịch logic do fixture ghi cùng SHA kỹ thuật, digest sidecar, asset revision, origin, quy tắc tạo, quyền, và oracle expected. Tách benchmark fixture v1 hiện có khỏi candidate mới; không sửa asset, ID hoặc diễn giải geometry. Một lần tái tạo phải dùng cùng tập đầu vào, thứ tự cố định theo logical ID và timestamp tương đối do runner điều khiển. Khởi tạo fixture trên DB thử riêng đã xác minh. Reset bằng tạo lại trạng thái thử từ snapshot/seed trong DB disposable mới, đối chiếu hash chuẩn hóa và outcome trước từng cấu hình, không reset data Product hoặc staging. Với lần chạy có Admin chỉnh hồ sơ, giữ snapshot tri thức gốc và version cho phép tái lập.

- Mỗi vật lấy loại từ Catalog, thêm alias và mô tả chức năng tổng quát kiểm duyệt. Thông số giả định có đơn vị, nguồn generator và nhãn synthetic trên trường hoặc nguồn. Nếu không có nguồn hoặc loại thì để trống. Tránh thương hiệu, serial, tọa độ và thông số mang hàm ý kiểm kê thật.
- Guide và Lecturer là hai persona hư cấu, có nhiệm vụ, giới hạn tri thức, vị trí đặt mô phỏng và câu hỏi mẫu đã duyệt. Có thể thêm vai quản lý, bảo trì và nghiên cứu viên khi có kịch bản. Phân quyền thử theo hồ sơ và capability, không kế thừa quyền Admin qua handoff.
- Khởi tạo AC-01 available, AC-02 offline theo fixture hiện có. Kịch bản chọn bản ghi chuyển sang maintenance hoặc đặt AC-02 available tại bước xác định. Lịch phòng free/occupied/closed với khung giờ tương đối, trưng bày có title/text và version. Gọi service trạng thái hiện có qua luồng Admin synthetic đã được phép, giữ đầy đủ history/outbox. Lập oracle phiên bản và thời điểm đổi trước khi chạy. Chỉ có công cụ đọc, kể cả khi thiết bị đang chuyển.
- Vị trí focus dựa trên R5 và adapter. Quan hệ không gian giả định có provenance hoặc suy ra từ placement đã xác minh. Vật catalog-only, anchor ảo thiếu tọa độ và mapping chưa ready trả fallback chữ. Chỉ dùng tình trạng, lịch và hồ sơ của phiên bản kịch bản đang chạy.

### Gói 2 · seed synthetic và dữ liệu tạm

Dùng nguyên 0012 và ba bảng agent hiện có. `register` dùng `object_profile` để tạo hồ sơ thiếu từ RoomPackageObject, không ghi đè biên tập, UUID hoặc version đã lưu. `seed_observations` dùng `change_state` với expected_version 0 cho trạng thái còn thiếu trong P507 R5 synthetic, không ghi đè khi đăng ký lại. Giữ sẵn AC-01 available và AC-02 offline, bổ sung ví dụ thiết bị học tập, lịch và hiện vật theo ID có mặt. Snapshot thử dùng một thứ tự logic cố định và khởi tạo lại trên DB disposable riêng. Không cung cấp lệnh xóa/reset database qua API. Adapter sở thích trong bộ nhớ thử độc lập Product Visitor và gia hạn/xóa theo vòng đời đã định. Schema lưu bền và chỉ số theo executor vẫn PENDING.

Danh mục R5 chuẩn có 150 UUID đặt trong package, 31 nhóm và thêm ba hồ sơ Guide/Lecturer/Room. Với 22 bản ghi thuộc 13 nhóm trước đây dùng fallback, hồ sơ hiển thị mặc định được làm giàu khi đọc nếu room/revision, mapping, source, version 1, name, kind và knowledge khớp dấu vết seed cũ. Alias không phụ thuộc thời điểm seed. Dữ liệu mới dùng mặc định mới. CSDL đã seed giữ nguyên bản ghi, source, version, history, visibility và trạng thái; nguồn phản hồi mặc định được gắn nhãn phiên bản catalog để truy vết. Khi Admin đã biên tập thì dùng hồ sơ lưu trong CSDL. Không thêm migration.
