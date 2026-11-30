# D06 — Thiết kế API và luồng dữ liệu

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật 67411c9 · IN_REVIEW**

## AS-IS — REST

OpenAPI được tạo từ factory hai lần, với profile default và local demo bật Admin/Visitor. Report chỉ mount khi bật cả hai. Bảng ghi Method, path và schema OpenAPI. Dấu — có thể là response rỗng hoặc OpenAPI không khai báo schema. Bản OpenAPI đầy đủ ở evidence.

| Method / path | Profile | Body và parameters | Responses |
| --- | --- | --- | --- |
| `GET /api/health` | default và local | — | 200 HealthResponse |
| `GET /api/ready` | default và local | — | 200 ReadyResponse, 503 ReadyResponse |
| `POST /api/v1/admin/login` | local có gate | Login | 200 —, 422 HTTPValidationError |
| `POST /api/v1/admin/logout` | local có gate | — | 200 — |
| `GET /api/v1/admin/p507` | local có gate | — | 200 — |
| `POST /api/v1/admin/p507/objects` | local có gate | CatalogInput | 201 —, 422 HTTPValidationError |
| `PUT /api/v1/admin/p507/objects/{identity}` | local có gate | CatalogInput, identity (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `PUT /api/v1/admin/p507/state` | local có gate | StateInput | 200 —, 422 HTTPValidationError |
| `GET /api/v1/admin/p507/state/{identity}/history` | local có gate | —, identity (path, string bắt buộc), after_version (query, integer) | 200 —, 422 HTTPValidationError |
| `GET /api/v1/admin/session` | local có gate | — | 200 — |
| `GET /api/v1/admin/visitor-reports` | local có gate | —, start (query, string bắt buộc), until (query, string bắt buộc), page (query, integer), limit (query, integer) | 200 —, 422 HTTPValidationError |
| `POST /api/v1/admin/visitor-reports/export` | local có gate | —, start (query, string bắt buộc), until (query, string bắt buộc), format (query, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `GET /api/v1/objects/{object_id}` | default và local | —, object_id (path, string bắt buộc) | 200 ObjectDetail, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `GET /api/v1/objects/{object_id}/states` | default và local | —, object_id (path, string bắt buộc), limit (query, integer), cursor (query, string hoặc null) | 200 StatesPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `GET /api/v1/objects/{object_id}/states/{state_type}/history` | default và local | —, object_id (path, string bắt buộc), state_type (path, string bắt buộc), after_version (query, integer), limit (query, integer) | 200 HistoryPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `GET /api/v1/rooms` | default và local | —, limit (query, integer), cursor (query, string hoặc null) | 200 RoomsPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `GET /api/v1/rooms/{room_id}/objects` | default và local | —, room_id (path, string bắt buộc), limit (query, integer), cursor (query, string hoặc null) | 200 ObjectsPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `GET /api/v1/rooms/{room_id}/states` | default và local | —, room_id (path, string bắt buộc), limit (query, integer), cursor (query, string hoặc null) | 200 StatesPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `POST /api/v1/visitor/sessions` | local có gate | — | 201 — |
| `POST /api/v1/visitor/sessions/intent` | local có gate | — | 200 — |
| `GET /api/v1/visitor/sessions/{session_id}` | local có gate | —, session_id (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `DELETE /api/v1/visitor/sessions/{session_id}` | local có gate | —, session_id (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `POST /api/v1/visitor/sessions/{session_id}/events` | local có gate | —, session_id (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `GET /api/v1/visitor/status` | local có gate | — | 200 — |

### Payload, phân trang và kiểm quyền

- Catalog dùng UUID keyset với limit/cursor, trả items và meta.next_cursor. Cursor có version/scope/after, vẫn áp public allowlist. ObjectDetail trả metadata được phép.
- State mang type, ID chủ thể, value, version, source và timestamp. History phân trang after_version. Admin ghi expected_version, observed_at và provenance. Catalog manual giữ name, kind, group, description, location, modeling, archived và revision. [Schemas Catalog](../../apps/api/app/modules/catalog/schemas.py) · [Schemas State](../../apps/api/app/modules/state/schemas.py) · [Admin Catalog](../../apps/api/app/modules/admin_catalog.py).
- Lỗi chính dùng error.code/error.message. 401 cho xác thực, 403 cho guard, 404 cho bản ghi thiếu hoặc hidden, 409 cho conflict, 413 cho batch, 422 cho validation và 503 cho readiness/DB. Admin dùng cookie với CSRF cho mutation/export và yêu cầu đúng origin. [Factory](../../apps/api/app/main.py) · [Auth](../../apps/api/app/modules/admin_auth.py).
- Visitor synthetic dùng start intent, cookie proof, gửi batch và ACK theo client event ID. Report lọc UTC start inclusive/until exclusive trong 31 ngày, giới hạn export 200 sessions/10.000 events, CSV hoặc JSON scope synthetic_local. [Visitor](../../apps/api/app/modules/visitor.py) · [Reports](../../apps/api/app/modules/visitor_reports.py).

## AS-IS — WebSocket và CLI

| Kênh | Contract | Reconnect và kiểm quyền |
| --- | --- | --- |
| /ws/v1/state?room_id=UUID | Public read-only synthetic, protocol 1 mặc định. Snapshot đơn tối đa 32 states, delta/heartbeat/cursor theo phòng. | Origin allowlist, UUID không cấp quyền. Client frames dẫn tới close 1008. Gap/resync tạo snapshot mới. |
| /ws/v1/state?room_id=UUID&protocol=2 | Snapshot start/chunk/end với snapshot ID, watermark, chunk index, 512 state tối đa, 16/chunk, 32 KiB/frame, 2 MiB snapshot. | Áp snapshot khi đủ end. Kiểm lại visibility, replay tối đa 32, timeout/backpressure có cleanup/resync. Viewer dùng tín hiệu WS hướng dẫn refresh REST có kiểm mapping. |
| /ws/v1/admin/p507 | Origin và session Admin. Cursor private phát invalidation và heartbeat. | Hết phiên/đứt mạng cần xác thực hoặc đọc snapshot lại. |

[Public router](../../apps/api/app/modules/realtime/router.py) · [Snapshot framing](../../apps/api/app/modules/realtime/snapshot_protocol.py) · [Private stream](../../apps/api/app/modules/admin_catalog.py).

Room Package Registry/assemble kiểm descriptor và asset. P507 CLI onboard-bundle yêu cầu xác nhận tên DB và revision, verify hash/manifest rồi upsert mapping. Observation nhận JSON synthetic qua guard DB/revision, validation và CAS. Admin bootstrap dùng prompt, Alembic xác nhận đúng DB. Startup FastAPI quản lý pool/dispatcher, readiness trả 503 nếu DB chưa sẵn sàng. [CLI](../../apps/api/app/modules/p507_cli.py) · [Runbook](../deployment/D09-OPERATIONS.md) · [Các sequence diagram](DIAGRAMS.md).

## TO-BE

Visitor P507/Feedback chờ duyệt use case, dữ liệu và retention. Thiết kế API chỉ được mở sau khi chốt consent, proof, free text, quyền truy cập và export. [Contract dự thảo](../closure/VISITOR-POLICY.md)
