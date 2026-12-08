# D05 — Thiết kế cơ sở dữ liệu

**Phiên bản 1.8 · 08/12/2026 · IN_REVIEW**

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


## Phần mở rộng lược đồ P507 (TO-BE)

<!-- publication:diagram DIA-48 -->

| Bảng hoặc quan hệ | Dữ liệu bổ sung và ràng buộc |
| --- | --- |
| `admin_catalog` | Thêm lifecycle `DRAFT / ACTIVE / ARCHIVED` và timestamp archive; trường này thuộc Admin private. Dùng UUID hiện có, CAS theo revision. Các cờ archive cũ được chuyển nhất quán. |
| `object_identity_links` | FK ghép (room_id, object_id), loại survey hoặc institutional, namespace và mã chuẩn hóa, evidence_ref, verified_by/at có thể rỗng, linked_at và ended_at. Unique (namespace, kind, normalized_code) khi còn hiệu lực trong phòng; lịch sử liên kết giữ riêng tư. |
| `asset_revisions` | UUID revision, digest SHA-256, kích thước, media type, thống kê, chuẩn profile, quyền/nguồn, author, timestamps, status và storage key suy từ digest. Blob immutable. Staging nằm ngoài registry phục vụ. Ghi READY sau khi đã ghi blob nguyên tử và đối chiếu hash; thu hồi quyền đổi thành REVOKED và chặn cấp phát/đọc mới. Chỉ revision READY được tham chiếu khi lưu hoặc kích hoạt. |
| `scene_drafts` | Một nháp chung theo phòng, base package/revision, revision CAS, updated_by/at; item theo object UUID chứa asset revision, vị trí đã chuẩn hóa, yaw, scale. Mọi update item đi qua khóa nháp và tăng CAS nháp. |
| `room_package_revisions` | Mở rộng descriptor với base revision, schema composition v1, audience, immutable manifest digest và child asset digests. Quan hệ tự tham chiếu composite cùng phòng. Giữ package revision và bảng membership hiện hành. |
| `room_package_objects` | Giữ FK ghép revision/phòng/object. Thành viên động thêm asset revision và TRS bất biến. Thành viên frozen giữ binding cũ. Duy nhất UUID trong mỗi revision. |
| `room_scene_heads` | (room_id, audience) là khóa, trỏ revision cùng phòng/audience. CAS revision kích hoạt riêng khỏi cursor State. Con trỏ private khởi tạo từ nền hợp lệ khi được cấp. |
| `admin_audit`, `outbox` | Audit bổ sung mutation/digest, actor, lý do, revision và thao tác. Outbox dùng cùng transaction và audience; nội dung invalidation private không mang asset URL, mã tài sản hoặc ghi chú. |

Migration ứng viên tiếp nối Alembic head 0011 theo thứ tự thêm trường/quan hệ, backfill, xác minh rồi siết constraint. Backfill nhận trạng thái archive và bản ghi mapped hiện có, giữ các bản ghi chưa có cảnh ở loại biểu diễn hiện hành. Revision frozen giữ checksum, UUID và membership. Không suy ra mã tài sản thật hoặc quyền công bố từ mapping. Nếu cần quay lại phần mềm cũ, tắt gate mới và giữ schema bổ sung trong thời gian rollback. Downgrade phá hủy chỉ thử trên bản disposable sau khi đã xác nhận archive/restore.

Active và archived giữ identity. Xóa nháp khóa cùng object, kiểm mọi FK package, state/history, Visitor/câu hỏi và tham chiếu bố trí trong cùng transaction. Ghi audit tombstone bằng UUID scalar để không tạo phụ thuộc xóa dây chuyền; một nháp từng kích hoạt chỉ archive. Đổi đại diện GLB tạo revision asset hoặc đổi liên kết. Thay tài sản vật lý tạo UUID mới và archive bản ghi cũ sau đối chiếu.

Thứ tự khóa cho ghi cấu trúc là phòng, scene head, draft, đối tượng theo UUID, rồi asset revision theo UUID. Dùng cùng thứ tự cho archive và kích hoạt. Khi ghi observation dùng CAS và scope State hiện hành. Kích hoạt chuyển DRAFT có placement trong nháp sang ACTIVE. Archive đối tượng đang bố trí tạo revision tiếp theo bỏ placement trong cùng transaction với chuyển ARCHIVED; giữ revision đã dùng. Phục hồi chỉ chấp nhận UUID còn ACTIVE và asset còn quyền. Kích hoạt và phục hồi tạo một transaction cho membership, con trỏ, audit và outbox; mọi thao tác dùng lại cùng mutation ID cho cùng payload và trả xung đột nếu payload đổi. Chỉ thu gom blob khi không còn tham chiếu từ revision đã kích hoạt, backup còn giữ hoặc draft đang dùng.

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
| `room_visit_id` | `UUID` | Có | — | Context v2. Chỉ sự kiện đối tượng có `catalog_object_id`. |
| `catalog_room_id` | `UUID` | Có | — | Context v2. Chỉ sự kiện đối tượng có `catalog_object_id`. |
| `catalog_object_id` | `UUID` | Có | — | Context v2. Chỉ sự kiện đối tượng có `catalog_object_id`. |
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
