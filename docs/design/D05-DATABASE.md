# D05 — Thiết kế cơ sở dữ liệu

**Phiên bản 1.1 · 01/12/2026 · IN_REVIEW** · [Baseline và phạm vi bằng chứng](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

## AS-IS — Mô hình và ownership

Room chứa Object có identity ổn định. CurrentState biểu diễn giá trị theo chủ thể, loại và visibility. StateHistory lưu phiên bản. Outbox phát các thay đổi đã commit. AdminAccount/Session/Audit thuộc operator. VisitorSession, VisitorStartAttempt và VisitorEvent phục vụ fixture synthetic local. Room Package lưu projection của identity, revision và mapping. Descriptor, GLB và manifest vẫn nằm trên filesystem. [Models](../../apps/api/app/database) · [Alembic](../../apps/api/alembic/versions) · [ERD](DIAGRAMS.md).

## Từ khái niệm đến lược đồ logic

Room và Object là catalog identity. Đối tượng có một room; một room có thể chưa có đối tượng. Quan sát gồm chủ thể, loại, visibility, phiên bản, giá trị và provenance. State history theo khóa state và phiên bản. Outbox giữ sự kiện phát sinh cùng giao dịch public; bộ đếm cursor gắn với phòng. Operator account và session tách khỏi phiên khách synthetic. Session khách sở hữu event, còn intent là yêu cầu idempotency có thể chưa gắn phiên.

DIA-14 biểu diễn các FK và bảng quản lý migration. Với `visitor_start_attempts.session_id`, nullable cho phép intent chưa gắn phiên, UNIQUE giới hạn mỗi phiên tối đa một attempt đang liên kết. FK dùng SET NULL khi xóa phiên; lịch sử tiêu thụ intent theo contract D06. FK ghép `(object_id, room_id)` bảo đảm đối tượng thuộc phòng; hai target trong `current_states` có thể null theo loại, với CHECK ràng buộc chọn đúng nhánh. Quan hệ PK/FK của cursor và admin_catalog là tối đa một theo khóa duy nhất.

## Data dictionary vật lý

Dữ liệu đọc sau upgrade head trên PostgreSQL 18 disposable. Dấu — trong cột mặc định biểu thị PostgreSQL không đặt server default. Service hoặc ORM có thể cung cấp giá trị. Đợt hoàn thiện đọc trực tiếp PostgreSQL 18 qua `format_type`, `pg_get_expr`, `pg_get_constraintdef`, `pg_get_indexdef` và `pg_get_triggerdef`. Evidence có bản metadata đầy đủ và chỉ chứa định nghĩa.


**Alembic head** `0008_room_package_revisions`.

### alembic_version · Alembic

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `version_num` | `VARCHAR(32)` | Không | — | Alembic revision đã áp dụng. |

- PK `version_num`.

### rooms · Catalog

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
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

### objects · Catalog

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
| `name` | `VARCHAR(256)` | Không | — | Tên hiển thị/đối chiếu. |
| `source_kind` | `VARCHAR(16)` | Không | `'unknown'::character varying` | Phân loại provenance. |
| `metadata` | `JSONB` | Không | `'{}'::jsonb` | Thuộc tính mở rộng theo CHECK. |
| `evidence_ref` | `TEXT` | Có | — | Tham chiếu bằng chứng nguồn. |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm tạo hàng. |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm cập nhật gần nhất. |
| `room_id` | `UUID` | Không | — | Identity phòng hoặc scope phòng. |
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

### room_package_revisions · Room Package

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `room_id` | `UUID` | Không | — | FK đến Catalog Room. |
| `revision`, `asset_revision`, `package_code` | `VARCHAR(96)` | Không | — | Revision gói, revision asset và mã trong descriptor. |
| `profile`, `route_slug` | `VARCHAR(16)`, `VARCHAR(64)` | Không | — | Profile resolve và slug. |
| `manifest_digest`, `descriptor_digest`, `mapping_digest` | `VARCHAR(64)` | Không | — | SHA-256 manifest, descriptor và mapping chuẩn hóa. |
| `active` | `BOOLEAN` | Không | `false` | Revision được chọn trong profile. |
| `registered_at` | `TIMESTAMP WITH TIME ZONE` | Không | `now()` | Thời điểm đăng ký. |
| `retired_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm dừng dùng revision. |

- PK `(room_id, revision)`. Partial UNIQUE theo `(profile, room_id)` và `(profile, route_slug)` cho hàng active.
- CHECK giới hạn hai profile synthetic, SHA-256 dạng hex thường và cấm active sau retire.

### room_package_objects · Room Package

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `room_id`, `object_id` | `UUID` | Không | — | Catalog Room và Object cùng phòng. |
| `revision`, `logical_id` | `VARCHAR(96)` | Không | — | Revision gói và ID trong manifest. |

- PK `(room_id, revision, object_id)`. UNIQUE `(room_id, revision, logical_id)`.
- FK ghép `(room_id, revision)` đến revision. FK ghép `(object_id, room_id)` đến Catalog Object, có index phục vụ kiểm tra. Các khóa đều không nullable.
- Registry giữ descriptor nguồn. Lifecycle chỉ cập nhật `active` và `retired_at`, giữ mapping cho mọi revision đã đăng ký.

### room_state_cursors · State

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `room_id` | `UUID` | Không | — | Identity phòng hoặc scope phòng. |
| `sequence` | `BIGINT` | Không | `'0'::bigint` | Thứ tự theo scope cursor. |

- PK `room_id`.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- CHECK `ck_cursor_sequence` gồm `sequence >= 0`.

### admin_accounts · Auth

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
| `username` | `VARCHAR(64)` | Không | — | Tên nhận dạng operator. |
| `password_hash` | `VARCHAR(256)` | Không | — | Digest mật khẩu theo cơ chế lưu của Admin. |
| `active` | `BOOLEAN` | Không | `true` | Trạng thái cho phép sử dụng account. |

- PK `id`.
- UNIQUE `admin_accounts_username_key` (`username`).

### admin_sessions · Auth

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `digest` | `VARCHAR(64)` | Không | — | Digest token session Admin. |
| `account_id` | `UUID` | Không | — | Khóa operator liên hệ nếu có. |
| `expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Hạn sử dụng của session hoặc attempt. |

- PK `digest`.
- FK `account_id` → `admin_accounts` (`id`). ON DELETE NO ACTION.

### admin_catalog · Admin Catalog

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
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

### state_history · State

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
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

### current_states · State

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
| `room_id` | `UUID` | Không | — | Identity phòng hoặc scope phòng. |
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

### outbox · Realtime

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `message_id` | `UUID` | Không | — | ID thông báo do server cấp. |
| `room_id` | `UUID` | Không | — | Identity phòng hoặc scope phòng. |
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

### admin_audit · Admin Audit

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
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

### visitor_sessions · Visitor

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
| `token_digest` | `VARCHAR(64)` | Không | — | Digest proof/token, không chứa giá trị cookie. |
| `token_expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Hạn hiệu lực proof đã cấp. |
| `schema_version` | `INTEGER` | Không | — | Phiên bản hình dạng event. |
| `source_kind` | `VARCHAR(16)` | Không | — | Phân loại provenance. |
| `scope` | `VARCHAR(20)` | Không | — | Phân loại môi trường/scope. |
| `consent_marker` | `VARCHAR(24)` | Không | — | Giá trị đồng thuận của fixture đã dùng. |
| `started_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm tạo phiên. |
| `last_seen_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm cập nhật phiên gần nhất. |
| `ended_at` | `TIMESTAMP WITH TIME ZONE` | Có | — | Thời điểm server ghi kết thúc. |
| `event_count` | `INTEGER` | Không | — | Số lượng event đã ghi trong phiên. |

- PK `id`.
- UNIQUE `visitor_sessions_token_digest_key` (`token_digest`).
- CHECK `ck_visitor_sessions_scope` gồm `schema_version = 1 AND source_kind::text = 'synthetic'::text AND scope::text = 'synthetic_local'::text AND consent_marker::text = 'synthetic_opt_in_v1'::text`.
- INDEX `ix_visitor_sessions_started_id` theo `started_at, id`.

### visitor_start_attempts · Visitor

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
| `pending_digest` | `VARCHAR(64)` | Có | — | Digest proof intent chưa tiêu thụ. |
| `expires_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Hạn sử dụng của session hoặc attempt. |
| `session_id` | `UUID` | Có | — | Khóa phiên liên kết đến intent/sự kiện. |

- PK `id`.
- FK `session_id` → `visitor_sessions` (`id`). ON DELETE SET NULL.
- UNIQUE `visitor_start_attempts_session_id_key` (`session_id`).

### visitor_events · Visitor

| Cột | Kiểu | Nullable | Mặc định | Ý nghĩa |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | Không | — | Khóa định danh hàng. |
| `session_id` | `UUID` | Không | — | Khóa phiên liên kết đến intent/sự kiện. |
| `ordinal` | `INTEGER` | Không | — | Thứ tự event trong một phiên. |
| `schema_version` | `INTEGER` | Không | — | Phiên bản hình dạng event. |
| `event_type` | `VARCHAR(16)` | Không | — | Loại tương tác theo allowlist. |
| `room_id` | `VARCHAR(32)` | Không | — | Identity phòng hoặc scope phòng. |
| `object_id` | `VARCHAR(32)` | Có | — | UUID đối tượng được liên hệ. |
| `occurred_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm client khai báo. |
| `received_at` | `TIMESTAMP WITH TIME ZONE` | Không | — | Thời điểm server tiếp nhận và ghi. |

- PK `id`.
- FK `session_id` → `visitor_sessions` (`id`). ON DELETE CASCADE.
- UNIQUE `uq_visitor_events_session_ordinal` (`session_id, ordinal`).
- CHECK `ck_visitor_events_contract` gồm `schema_version = 1 AND room_id::text = 'demo-room-foundation'::text AND (ordinal >= 1 AND ordinal <= 500 OR ordinal = 501 AND event_type::text = 'session_end'::text) AND ((event_type::text = ANY (ARRAY['session_start'::character varying, 'room_enter'::character varying, 'session_end'::character varying]::text[])) AND object_id IS NULL OR (event_type::text = ANY (ARRAY['object_select'::character varying, 'info_open'::character varying, 'info_close'::character varying]::text[])) AND object_id IS NOT NULL AND (object_id::text = ANY (ARRAY['demo-object-cube'::character varying, 'demo-object-column'::character varying]::text[])))`.
- INDEX `ix_visitor_events_session_occurred_id` theo `session_id, occurred_at, id`.

## Transactions, lịch sử và phục hồi

- FK ghép buộc object thuộc đúng phòng. Constraint khác phân biệt room-state với object-state. Audience phân tách scope, version history không trùng trên cùng state ID.
- Service khóa mục tiêu/cursor, kiểm CAS, ghi current/history/outbox public cùng giao dịch. Private invalidation có cursor riêng. Replay kiểm lại visibility; outbox lease có retry và exhausted. Snapshot phục hồi gap.
- Visitor khóa phiên khi ghi. Unique event ID và ordinal kiểm idempotency/thứ tự, start attempt giữ một phiên khi retry. Room/object của visitor event là chuỗi fixture không có FK đến Catalog. Admin audit target cũng không có FK mục tiêu.
- Migration tuyến tính gồm 0001 Catalog, 0002 State/Realtime, 0003 Admin manual, 0004 Admin provenance, 0005 Visitor, 0006 start attempts, 0007 terminal capacity và 0008 Room Package. 0008 chỉ áp dụng trên database disposable đã xác minh. [D09](../deployment/D09-OPERATIONS.md)

Trigger `history_append_only` chạy trước DELETE hoặc UPDATE trên `state_history` và gọi `reject_history_mutation()`. Lịch sử được thêm cùng ghi state. Database catalog trích được một trigger user-defined; các trigger nội bộ do PostgreSQL triển khai khóa ngoại được loại khỏi kết quả đó.

### Thời gian và phạm vi dữ liệu

Các cột kiểu TIMESTAMP WITH TIME ZONE chứa thời điểm tuyệt đối, PostgreSQL hiển thị theo timezone kết nối. Cột `source_observed_at` biểu diễn lúc quan sát; `committed_at` gắn với ghi dữ liệu; `published_at` theo dấu dispatcher trên outbox. Điều kiện chấp nhận tại browser cần bằng chứng riêng. Các ngày báo cáo diễn giải theo UTC. Khóa proof được lưu dạng digest trong phạm vi fixture, còn metadata công khai giới hạn theo visibility. D09 quy định cách hồi phục DB riêng trước khi phục vụ lại.

## TO-BE

Dữ liệu thật và mở rộng phòng phụ thuộc khảo sát/quyền. Visitor P507/Feedback chờ consent, retention, deletion, proof, free text và quyền export. Quyết định mới về schema cần migration và ERD cập nhật. [Visitor policy](../closure/VISITOR-POLICY.md)
