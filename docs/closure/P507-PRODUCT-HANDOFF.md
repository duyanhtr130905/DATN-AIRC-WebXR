# P507 local/synthetic | Handoff cho Antigravity

Ứng viên IN_REVIEW trên `feat/p507-single-room-product-completion`, base PR #37 `dbe9e643aaecc087d13a3c0830731dfefa67d43f`. Main tham chiếu `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be` đã chứa PR #32. PR #35 là nhánh UI riêng. Review kỹ thuật của ứng viên và quyền dữ liệu thực vẫn chờ.

## Chạy local trên Windows

Dùng [runbook Windows](WINDOWS-DEMO.md) để chuẩn bị Node, Python, PostgreSQL, migrate, Admin bootstrap nếu cần, khởi động hai dịch vụ loopback, kiểm `/api/ready` và dừng an toàn. Tạo cluster riêng trên cổng trống và database mới `airc_test_catalog_<32 hex>`. Dùng quyền truy cập asset hiện có. Giữ nguyên bundle R4 trong `.local/p507-e0-e1/served` và compact R5 trong `.local/p507-r5/served`.

Từ `D:CodeDATN` xác minh R4 theo runbook và chạy registry R5 trước demo.

```powershell
$py = (Resolve-Path .local/api-venv/Scripts/python.exe).Path
& $py tools/room_packages/registry.py --room docs/m6/p507-r5-room-package.json .local/p507-r5/served
if ($LASTEXITCODE) { throw 'R5 package verification failed' }
$r5Bundle = (Resolve-Path .local/p507-r5/served).Path
Set-Location apps/api
& $py -m app.modules.p507_cli --confirm-database $demoDb --authorize-synthetic p507-r5-synthetic-v1 --onboard-bundle $r5Bundle
if ($LASTEXITCODE) { throw 'R5 Catalog onboarding failed' }
```

Chạy lệnh onboarding sau Alembic theo runbook. Receipt ghi package revision, asset revision, SHA manifest/GLB và 150 ánh xạ. Seed có thể chạy lại. Nếu hash, package hoặc mapping sai, kiểm vị trí bundle và database trước khi thử lại. Dùng `--observation` theo [contract synthetic](../m3/P507-SYNTHETIC-PRODUCT-DATA-V1.md) và xem REST/WS tại `/?mode=p507`. Dùng ID thuộc R4 cho thao tác chọn vật ở màn Digital Twin hiện hành. Dùng `/?mode=p507-visit&revision=r5` để chạy R5 Web3D/XR trong DEV. Màn M4 synthetic và report dùng demo foundation theo [runbook M4](../m4/VISITOR-SESSIONS.md).

## Contract hiện hành

| Tầng | Điểm nối |
| --- | --- |
| Identity | Room UUID `01b1cf20-3833-5fd1-aa23-c0bbb7052e65`, Catalog code `DEMO-P507`, asset/package code `P507`. UUID là khóa nối. R4 có 121 placed. R5 giữ tập đó và thêm 29 UUID. Hai ghế lịch sử UNPLACED chỉ ở manifest. |
| Package | [Sidecar R5](../m6/p507-r5-room-package.json) do operator chọn qua CLI tường minh. Registry v1 kiểm GLB, manifest, navigation, collision và capability. R4 dùng verifier frozen chuyên biệt. Revision là cấu hình versioned, chưa lưu trong DB. |
| Catalog | GET `/api/v1/rooms`, `/api/v1/rooms/{room_id}/objects`. Duyệt `meta.next_cursor` qua `limit=100&cursor=...`. So room UUID, object UUID, source và evidence. Khi DB có 150 hàng, lọc theo tập placed của asset đang nạp. |
| Asset/runtime | `roomAsset.ts` kiểm URL same-origin, bỏ credentials, từ chối redirect, giới hạn stream theo kích thước pin và kiểm SHA-256. `parseVerifiedRoom` dispose scene bỏ do abort hoặc validation. Caller sở hữu scene trả về và phải dispose khi unmount/đổi room. Adapter R4/R5 còn giữ validation hình học riêng. Chair adapter R5 chỉ dùng trên target được khai báo. |
| State | GET `/api/v1/rooms/{room_id}/states` và `/api/v1/objects/{id}/states`. `/ws/v1/state?room_id=...&protocol=2` cấp snapshot phân trang và delta theo sequence. Xóa subscription cũ khi đổi room. Lấy snapshot lại khi gap/reconnect, giữ chỉ báo stale khi mất đồng bộ. Source timestamp khác DB commit và thời điểm React cập nhật. |
| Admin | `ADMIN_ENABLED` cùng origin loopback, auth và CSRF. Private state/version/history qua Admin REST/WS, public synthetic qua CLI có xác nhận database disposable. Lỗi thường gặp 401 proof, 403 origin/CSRF, 404 target, 409 CAS, 422 body, 503 DB. Replay publication hiện đối chiếu với phiên bản public hiện tại. |
| Visitor/report | `VISITOR_SYNTHETIC_ENABLED` mở visitor v1 cho demo foundation theo gate server. Proof, recovery, offline queue và slot terminal riêng tại trần 500 theo M4. Export CSV/JSON và báo cáo qua Admin đã xác thực. Visitor/feedback P507 v2 chờ policy, schema, retention, quyền export và consent. |
| API | GET `/openapi.json` trên server ứng viên với cờ đã chọn. WS được mô tả riêng trong [API contracts](../14-api-contracts.md). |

Shared code cần review khi ghép UI: `apps/web/src/app/roomAsset.ts`, `apps/web/src/app/P507App.tsx` (ownership của scene legacy), `p507-e1/load.ts`, `p507-r5/load.ts`, `p507-m5/runtime.ts`. UI cần kiểm đủ hai trang Catalog, mapping theo revision, thành công/thất bại của decode, abort khi đổi cảnh, cleanup renderer/XR/WS, kiểm private mutation so với public CLI, snapshot recovery và stale state, và giữ CTA P507 tracking tắt.

## D1–D10

| Mục | Gap baseline | Ứng viên và phần còn lại |
| --- | --- | --- |
| D1 | Registry, Catalog và loader có luồng riêng | Nối sidecar R5 vào seed được xác minh và tái sử dụng loader. UI hợp nhất theo PR #35 chờ integration. |
| D2 | Seed chỉ pin manifest | CLI pin cả GLB, manifest, mapping và quyền synthetic. R4 tiếp tục dùng contract frozen riêng. |
| D3 | Public synthetic, private Admin và replica đã có | Giữ transaction/CAS/history/outbox. Evidence nguồn tới React hiện dùng bài M3 R4. R5 source-to-display đủ ba loại chưa có. |
| D4 | Hai loader lặp fetch/hash, validation sau decode có thể giữ resource | Dùng chung streaming verifier và cleanup. Room switch qua hai package, adapter capability tổng quát và resource-count stress chưa có. |
| D5 | M4 v1 đã merge, P507 chưa có policy tracking | Giữ M4 v1 và oracle. V2/feedback chỉ là đề xuất trong contract synthetic, chờ quyết định owner. |
| D6 | M5 loopback/IWER và capture timing đã có | Regression local xem evidence theo exact HEAD. Benchmark A/B cùng điều kiện và thiết bị thực là gate riêng. |
| D7 | Runbook Windows thiên về R4 | Thêm lệnh R5 package verify/onboard và demo vào runbook hiện có. |
| D8 | Contract phân tán qua M3/M4/M5/M6 | Handoff này liên kết contract và hướng dẫn xuất OpenAPI đúng cờ. |
| D9 | Full app workflow chỉ chạy khi base là main | Cho phép app jobs chạy với cặp branch ứng viên và base #37, giữ quyền đọc hiện hành. |
| D10 | Ghi chú PR #32 từ thời còn review | Cập nhật snapshot ROADMAP/STATUS, giữ lịch sử và phạm vi milestone. |

Owner cần quyết định visual R5, quyền khảo sát và sử dụng dữ liệu, policy/schema Visitor v2, cadence nguồn thật và thiết bị/protocol KPI. M0/M1/M2 đã DONE theo phạm vi đã duyệt. M3/M4/M5 giữ technical acceptance trước đó và blocker thực tế. M6 PLANNED/BLOCKED, M7 PLANNED.
