# D05 — Thiết kế cơ sở dữ liệu

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật 67411c9 · IN_REVIEW**

## AS-IS — Mô hình và ownership

Room chứa Object có identity ổn định. CurrentState biểu diễn giá trị theo chủ thể, loại và visibility. StateHistory lưu phiên bản. Outbox phát các thay đổi đã commit. AdminAccount/Session/Audit thuộc operator. VisitorSession, VisitorStartAttempt và VisitorEvent phục vụ fixture synthetic local. Room Package, GLB và manifest nằm ngoài schema PostgreSQL. [Models](../../apps/api/app/database) · [Alembic](../../apps/api/alembic/versions) · [ERD](DIAGRAMS.md).

## Data dictionary vật lý

Dữ liệu đọc sau upgrade head trên PostgreSQL 18 disposable. Dấu — trong cột mặc định biểu thị PostgreSQL không đặt server default. Service hoặc ORM có thể cung cấp giá trị. Raw introspection có trong evidence preview.


**Alembic head** `0007_visitor_terminal_capacity`.

### alembic_version · Alembic

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `version_num` | `VARCHAR(32)` | Không | — |

- PK `version_num`.

### rooms · Catalog

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `name` | `VARCHAR(256)` | Không | — |
| `source_kind` | `VARCHAR(16)` | Không | `'unknown'::character varying` |
| `metadata` | `JSONB` | Không | `'{}'::jsonb` |
| `evidence_ref` | `TEXT` | Có | — |
| `created_at` | `TIMESTAMP` | Không | `now()` |
| `updated_at` | `TIMESTAMP` | Không | `now()` |
| `code` | `VARCHAR(64)` | Không | — |

- PK `id`.
- UNIQUE `rooms_code_key` (`code`).
- CHECK `ck_rooms_code` gồm `length(TRIM(BOTH FROM code)) > 0`.
- CHECK `ck_rooms_metadata` gồm `jsonb_typeof(metadata) = 'object'::text AND octet_length(metadata::text) <= 8192`.
- CHECK `ck_rooms_name` gồm `length(TRIM(BOTH FROM name)) > 0`.
- CHECK `ck_rooms_source_kind` gồm `source_kind::text = ANY (ARRAY['synthetic'::character varying, 'unknown'::character varying, 'real_verified'::character varying]::text[])`.
- CHECK `ck_rooms_verified_evidence` gồm `source_kind::text <> 'real_verified'::text OR evidence_ref IS NOT NULL AND length(TRIM(BOTH FROM evidence_ref)) > 0`.
- INDEX `ix_rooms_source_id` theo `source_kind, id`.

### objects · Catalog

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `name` | `VARCHAR(256)` | Không | — |
| `source_kind` | `VARCHAR(16)` | Không | `'unknown'::character varying` |
| `metadata` | `JSONB` | Không | `'{}'::jsonb` |
| `evidence_ref` | `TEXT` | Có | — |
| `created_at` | `TIMESTAMP` | Không | `now()` |
| `updated_at` | `TIMESTAMP` | Không | `now()` |
| `room_id` | `UUID` | Không | — |
| `type` | `VARCHAR(64)` | Không | — |
| `transform` | `JSONB` | Có | — |
| `external_reference` | `VARCHAR(256)` | Có | — |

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

### room_state_cursors · State

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `room_id` | `UUID` | Không | — |
| `sequence` | `BIGINT` | Không | `'0'::bigint` |

- PK `room_id`.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- CHECK `ck_cursor_sequence` gồm `sequence >= 0`.

### admin_accounts · Auth

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `username` | `VARCHAR(64)` | Không | — |
| `password_hash` | `VARCHAR(256)` | Không | — |
| `active` | `BOOLEAN` | Không | `true` |

- PK `id`.
- UNIQUE `admin_accounts_username_key` (`username`).

### admin_sessions · Auth

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `digest` | `VARCHAR(64)` | Không | — |
| `account_id` | `UUID` | Không | — |
| `expires_at` | `TIMESTAMP` | Không | — |

- PK `digest`.
- FK `account_id` → `admin_accounts` (`id`). ON DELETE NO ACTION.

### admin_catalog · Admin Catalog

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `object_id` | `UUID` | Không | — |
| `name` | `VARCHAR(256)` | Không | — |
| `kind` | `VARCHAR(64)` | Không | — |
| `group_name` | `VARCHAR(64)` | Không | — |
| `description` | `VARCHAR(512)` | Không | — |
| `location` | `VARCHAR(256)` | Không | — |
| `modeling` | `VARCHAR(16)` | Không | — |
| `archived` | `BOOLEAN` | Không | — |
| `revision` | `BIGINT` | Không | — |

- PK `object_id`.
- FK `object_id` → `objects` (`id`). ON DELETE NO ACTION.

### state_history · State

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `state_id` | `UUID` | Không | — |
| `version` | `BIGINT` | Không | — |
| `value` | `JSONB` | Không | — |
| `source_kind` | `VARCHAR(16)` | Không | — |
| `source_observed_at` | `TIMESTAMP` | Có | — |
| `committed_at` | `TIMESTAMP` | Không | — |
| `source_note` | `VARCHAR(256)` | Có | — |

- PK `id`.
- FK `state_id` → `current_states` (`id`). ON DELETE RESTRICT.
- UNIQUE `uq_history_state_version` (`state_id, version`).
- CHECK `ck_history_source` gồm `source_kind::text = ANY (ARRAY['synthetic'::character varying, 'unknown'::character varying, 'real_verified'::character varying]::text[])`.
- CHECK `ck_history_value` gồm `jsonb_typeof(value) = 'object'::text AND octet_length(value::text) <= 4096`.
- CHECK `ck_history_version` gồm `version >= 1`.

### current_states · State

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `room_id` | `UUID` | Không | — |
| `target_room_id` | `UUID` | Có | — |
| `object_id` | `UUID` | Có | — |
| `state_type` | `VARCHAR(32)` | Không | — |
| `value` | `JSONB` | Không | — |
| `version` | `BIGINT` | Không | — |
| `source_kind` | `VARCHAR(16)` | Không | — |
| `source_observed_at` | `TIMESTAMP` | Có | — |
| `committed_at` | `TIMESTAMP` | Không | — |
| `audience` | `VARCHAR(8)` | Không | `'public'::character varying` |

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

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `message_id` | `UUID` | Không | — |
| `room_id` | `UUID` | Không | — |
| `sequence` | `BIGINT` | Không | — |
| `event_type` | `VARCHAR(32)` | Không | `'state.updated'::character varying` |
| `payload` | `JSONB` | Không | — |
| `committed_at` | `TIMESTAMP` | Không | — |
| `published_at` | `TIMESTAMP` | Có | — |
| `attempts` | `INTEGER` | Không | `0` |
| `next_attempt_at` | `TIMESTAMP` | Không | `now()` |
| `lease_owner` | `UUID` | Có | — |
| `lease_until` | `TIMESTAMP` | Có | — |
| `exhausted` | `BOOLEAN` | Không | `false` |
| `audience` | `VARCHAR(8)` | Không | `'public'::character varying` |

- PK `message_id`.
- FK `room_id` → `rooms` (`id`). ON DELETE RESTRICT.
- UNIQUE `uq_outbox_room_sequence` (`room_id, sequence, audience`).
- CHECK `ck_outbox_audience` gồm `audience::text = ANY (ARRAY['public'::character varying, 'admin'::character varying]::text[])`.
- CHECK `ck_outbox_counters` gồm `sequence >= 1 AND attempts >= 0 AND attempts <= 5`.
- CHECK `ck_outbox_payload` gồm `jsonb_typeof(payload) = 'object'::text AND octet_length(payload::text) <= 8192`.
- CHECK `ck_outbox_type` gồm `event_type::text = 'state.updated'::text`.
- INDEX `ix_outbox_pending` theo `exhausted, published_at, next_attempt_at`.

### admin_audit · Admin Audit

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `account_id` | `UUID` | Có | — |
| `target_id` | `UUID` | Có | — |
| `operation` | `VARCHAR(40)` | Không | — |
| `outcome` | `VARCHAR(16)` | Không | — |
| `previous_revision` | `BIGINT` | Có | — |
| `revision` | `BIGINT` | Có | — |
| `recorded_at` | `TIMESTAMP` | Không | `now()` |
| `provenance` | `VARCHAR(16)` | Có | — |
| `observed_at` | `TIMESTAMP` | Có | — |
| `source_note` | `VARCHAR(256)` | Có | — |

- PK `id`.
- FK `account_id` → `admin_accounts` (`id`). ON DELETE NO ACTION.

### visitor_sessions · Visitor

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `token_digest` | `VARCHAR(64)` | Không | — |
| `token_expires_at` | `TIMESTAMP` | Không | — |
| `schema_version` | `INTEGER` | Không | — |
| `source_kind` | `VARCHAR(16)` | Không | — |
| `scope` | `VARCHAR(20)` | Không | — |
| `consent_marker` | `VARCHAR(24)` | Không | — |
| `started_at` | `TIMESTAMP` | Không | — |
| `last_seen_at` | `TIMESTAMP` | Không | — |
| `ended_at` | `TIMESTAMP` | Có | — |
| `event_count` | `INTEGER` | Không | — |

- PK `id`.
- UNIQUE `visitor_sessions_token_digest_key` (`token_digest`).
- CHECK `ck_visitor_sessions_scope` gồm `schema_version = 1 AND source_kind::text = 'synthetic'::text AND scope::text = 'synthetic_local'::text AND consent_marker::text = 'synthetic_opt_in_v1'::text`.
- INDEX `ix_visitor_sessions_started_id` theo `started_at, id`.

### visitor_start_attempts · Visitor

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `pending_digest` | `VARCHAR(64)` | Có | — |
| `expires_at` | `TIMESTAMP` | Không | — |
| `session_id` | `UUID` | Có | — |

- PK `id`.
- FK `session_id` → `visitor_sessions` (`id`). ON DELETE SET NULL.
- UNIQUE `visitor_start_attempts_session_id_key` (`session_id`).

### visitor_events · Visitor

| Cột | Kiểu | Nullable | Mặc định |
| --- | --- | --- | --- |
| `id` | `UUID` | Không | — |
| `session_id` | `UUID` | Không | — |
| `ordinal` | `INTEGER` | Không | — |
| `schema_version` | `INTEGER` | Không | — |
| `event_type` | `VARCHAR(16)` | Không | — |
| `room_id` | `VARCHAR(32)` | Không | — |
| `object_id` | `VARCHAR(32)` | Có | — |
| `occurred_at` | `TIMESTAMP` | Không | — |
| `received_at` | `TIMESTAMP` | Không | — |

- PK `id`.
- FK `session_id` → `visitor_sessions` (`id`). ON DELETE CASCADE.
- UNIQUE `uq_visitor_events_session_ordinal` (`session_id, ordinal`).
- CHECK `ck_visitor_events_contract` gồm `schema_version = 1 AND room_id::text = 'demo-room-foundation'::text AND (ordinal >= 1 AND ordinal <= 500 OR ordinal = 501 AND event_type::text = 'session_end'::text) AND ((event_type::text = ANY (ARRAY['session_start'::character varying, 'room_enter'::character varying, 'session_end'::character varying]::text[])) AND object_id IS NULL OR (event_type::text = ANY (ARRAY['object_select'::character varying, 'info_open'::character varying, 'info_close'::character varying]::text[])) AND object_id IS NOT NULL AND (object_id::text = ANY (ARRAY['demo-object-cube'::character varying, 'demo-object-column'::character varying]::text[])))`.
- INDEX `ix_visitor_events_session_occurred_id` theo `session_id, occurred_at, id`.

## Transactions, lịch sử và phục hồi

- FK ghép buộc object thuộc đúng phòng. Constraint khác phân biệt room-state với object-state. Audience phân tách scope, version history không trùng trên cùng state ID.
- Service khóa mục tiêu/cursor, kiểm CAS, ghi current/history/outbox public cùng giao dịch. Private invalidation có cursor riêng. Replay kiểm lại visibility; outbox lease có retry và exhausted. Snapshot phục hồi gap.
- Visitor khóa phiên khi ghi. Unique event ID và ordinal kiểm idempotency/thứ tự, start attempt giữ một phiên khi retry. Room/object của visitor event là chuỗi fixture không có FK đến Catalog. Admin audit target cũng không có FK mục tiêu.
- Migration tuyến tính gồm 0001 Catalog, 0002 State/Realtime, 0003 Admin manual, 0004 Admin provenance, 0005 Visitor, 0006 start attempts, 0007 terminal capacity. Với database cần bảo toàn, chụp bản sao đúng quyền, thử restore riêng, xác minh Alembic revision và constraints trước dùng. [D09](../deployment/D09-OPERATIONS.md)

## TO-BE

Dữ liệu thật và mở rộng phòng phụ thuộc khảo sát/quyền. Visitor P507/Feedback chờ consent, retention, deletion, proof, free text và quyền export. Quyết định mới về schema cần migration và ERD cập nhật. [Visitor policy](../closure/VISITOR-POLICY.md)
