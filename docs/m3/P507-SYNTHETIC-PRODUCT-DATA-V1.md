# P507 synthetic product data · Contract v1

**HISTORICAL / AS-OF** · PR #35, giai đoạn hội tụ vai trò Catalog R4/R5. Xem [D02](../requirements/D02-SRS.md), [D08](../testing/D08-TEST-RTM.md) và [D09](../deployment/D09-OPERATIONS.md) cho contract và nghiệm thu hiện hành.

Phạm vi backend synthetic/local. [Quyết định và dependency](../decisions/P507-SYNTHETIC-PRODUCT-DATA-SCOPE.md). Draft PR #34 là base tạm. PR #35 không cần mã UI mới để kiểm thử backend và sẽ nối contract ở nhánh UI riêng.

## Mapping và seed — IMPLEMENTED

- Room Catalog UUID `01b1cf20-3833-5fd1-aa23-c0bbb7052e65`, code `DEMO-P507`. R4 dùng [fixture gốc](../../apps/web/src/app/p507-mapping.json) với 121 placed ID. R5 dùng cùng fixture cộng đúng 29 `additions` từ [fixture R5 v1](../../apps/web/src/app/p507-r5-mapping.json). Hai ghế `P507-CHAIR-C-09` và `P507-CHAIR-C-10` vẫn UNPLACED, không có UUID Catalog trong mapping.
- UUIDv5 dùng namespace URL và tên `airc-webxr/synthetic/room/P507/object/{logical_id}`. Bản ghi gốc giữ UUID, type và evidence_ref R4. R5 có 9 `equipment`, 6 `exhibit`, 14 `furniture`. Với 29 bổ sung chỉ equipment nhận `equipment_status`, exhibit nhận `exhibit_info`, furniture chỉ có Catalog. R4 giữ hành vi lịch sử.
- Seed R5 tường minh sau Alembic head hiện có, trong một giao dịch có advisory lock và room lock. Seed kiểm byte/hash manifest cùng đặt/chưa đặt; lỗi identity/room/source/evidence/type thì rollback. Seed lần hai giữ UUID và các hàng hiện hữu. Từ R4 lên R5 chỉ chèn phần thiếu. Không có migration hoặc startup seed. `source_kind=synthetic` cho toàn bộ fixture.

Từ `D:\Code\DATN\apps\api`, dùng `DATABASE_URL` trỏ về PostgreSQL loopback đã migrate, biến môi trường theo [API runbook](../../apps/api/README.md). Ví dụ seed cho owner local:

```powershell
..\..\.local\api-venv\Scripts\python.exe -m app.modules.p507_cli --confirm-database airc_foundation --authorize-synthetic p507-r5-synthetic-v1 --seed-manifest ..\..\.local\p507-r5\candidate-compact-02\asset-manifest.json
```

## Catalog và state — IMPLEMENTED

| Giao diện | Contract |
| --- | --- |
| `GET /api/v1/rooms/{room_id}/objects?limit=100&cursor=...` | Existing Catalog pages `{data,meta:{schema_version:1,next_cursor}}`. Dùng đủ trang. Đối chiếu UUID, room, `source_kind=synthetic`, `metadata.description` và `type` theo fixture. |
| `GET /api/v1/rooms/{room_id}/states`, `GET /api/v1/objects/{id}/states` | Existing typed public states. Fields `id,room_id,target_kind,target_id,state_type,value,version,source_kind,source_observed_at,committed_at`. |
| `/ws/v1/state?room_id=...&protocol=2` | Existing snapshot/chunks và ordered deltas. Validate targets theo toàn bộ Catalog đã đối chiếu. UI R4 chỉ hiển thị đối tượng mesh R4. |
| `PUT /api/v1/admin/p507/state`, Admin history và WS | Private. Named Admin, loopback, origin và CSRF. Audit private có account, provenance và source note. Private version/sequence tách public. |
| CLI `--observation <json>` | Explicit public synthetic observation, cùng `--authorize-synthetic p507-r5-synthetic-v1` và `--confirm-database airc_test_catalog_<id>`. Dùng DB disposable đã seed, tối đa 8 KiB. |

Operator chọn và ghi một observation synthetic độc lập trước khi chạy CLI. Request JSON gồm `logical_id` (null cho schedule), `state_type`, `expected_version` (0 khi tạo), `observed_at` (ISO 8601 có timezone), `value` theo schema:

- `room_schedule`: `{"status":"free","activity":"Synthetic fixture"}`.
- `equipment_status`: `{"status":"available"}`, enum available/maintenance/offline.
- `exhibit_info`: `{"title":"Synthetic exhibit","text":"Fixture text"}`.

CLI trả commit acknowledgement, mapping revision, state và sequence/message ID khi ghi mới. Replay cùng state type/target/timestamp/version/value của revision hiện tại trả `replayed:true`; timestamp cũ hoặc version lệch là conflict. Publication ghi public CurrentState/History/Outbox/cursor trong cùng transaction. Audit public là durable history với source synthetic, version, source timestamp và DB timestamp; CLI ghi receipt sau commit. CLI không lưu danh tính Admin làm tác giả public. Chưa có endpoint HTTP approve/promote. Một Admin mutation không tự phát public WS. UI chỉ hiển thị payload public typed; ghi chú private và thông tin operator chỉ dùng trong giao diện Admin có quyền. Mọi text hiển thị qua text rendering.

Lỗi hiện hành gồm 401 thiếu proof Admin, 403 origin/CSRF, 404 target unavailable, 409 version conflict, 422 invalid body và 503 DB unavailable. CLI lỗi guard, type, revision hoặc conflict trả exit khác 0. REST/WS đang có schema server thật trong `/openapi.json` và tài liệu contracts. [API contracts](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/14-api-contracts.md)

## Hợp đồng giao UI

Thay validator R4-only của `useP507DigitalTwin.ts` bằng union đã đối chiếu. Catalog R4 hợp lệ với 121 hàng. R5 seeded hợp lệ với đúng 150 hàng, bảo toàn trường provenance của từng hàng R4. Nếu Catalog chỉ có 121 hàng, Viewer R5 vẫn có thể mở 3D và hiển thị 29 ID chưa seed. Không dùng ID chưa được Catalog xác nhận cho subscription. Legacy `P507App` đã tương thích cả hai tập bằng validation dữ liệu, với UI giữ nguyên. Test UI cho Admin lưu riêng và CLI publish riêng, kiểm state private không đến Viewer. Phần Admin route/WS handler giả lập trong PR #35 chưa chứng minh publication thật.

## Visitor P507 và feedback — BLOCKED, đề xuất v2

Giữ nguyên toàn bộ API `/api/v1/visitor` và constraint `demo-room-foundation`. CTA P507 tiếp tục disabled. Sau khi phê duyệt policy, đề xuất prefix `/api/v2/visitor` tường minh và feature gate riêng mặc định off. Room và mapping revision pin trong session. Hàng sự kiện có `id` UUIDv4, `schema_version:2`, `event_type`, `room_id`, `logical_id` và `object_id` UUID, `occurred_at`. Object events yêu cầu cùng cặp logical/UUID hợp lệ theo revision Catalog. Room enter/session end mang hai trường object null. Từ chối room khác, unplaced, unknown, sai revision, extra fields, pose/camera/fingerprint. Cần migration additive riêng cho scope và trường typed, kèm giữ constraint v1 và rollback plan.

Opt-in v2 có attempt ID và policy version. POST session, GET resume, POST events, DELETE theo semantics proof riêng của M4. Proof cookie HttpOnly/SameSite=Strict, scope v2 và origin/loopback; khóa đúng session và ghi atomic batch 1–32 hàng, giới hạn 8 KiB. Stable event ID qua offline/reload, ACK sau commit, retry canonical duplicate, 409 khi payload đổi, bảo toàn một slot terminal theo contract v1. Đề xuất cùng các ràng buộc time window và báo cáo synthetic theo version riêng; chạy oracle P507 mới cùng oracle M4 gốc. Không tạo token hoặc hàng tracking P507 trước phê duyệt.

Feedback v2 đề xuất POST `/api/v2/visitor/sessions/{id}/feedback`, body `{id,kind,text,logical_id?,object_id?}`, kind question/feedback, text UTF‑8 trim 1–500 ký tự, tối đa 4 KiB/body, cap 3 mục/phiên hoạt động. Khóa session khi ghi, resolve cùng mapping, bỏ qua duplicate giống nội dung bằng ACK gốc, 409 nếu cùng ID đổi nội dung hoặc phiên đã kết thúc. Admin GET riêng có auth và phân trang, không có public feedback stream. Text không render HTML. Chưa đưa free text vào CSV; nếu được duyệt phải xử lý ký tự công thức và kiểm cả CR/LF trước xuất. Quyền truy cập, retention/xóa và hành vi invalidate phải được phê duyệt trước schema/implementation.

MT1/MT3 thực địa và KPI latency giữ theo Roadmap và quy trình duyệt.
