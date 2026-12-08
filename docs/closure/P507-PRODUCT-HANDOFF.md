# P507 local/synthetic | Handoff cho Antigravity

**HISTORICAL / AS-OF** · Ứng viên kế tiếp PR #37, base `dbe9e64`. Route DEV và hợp đồng bên dưới ghi nhận ứng viên tại thời điểm bàn giao. Xem [D09](../deployment/D09-OPERATIONS.md) và [Project Status](../PROJECT_STATUS.md) cho trạng thái hiện hành.

Ứng viên IN_REVIEW trên `feat/p507-single-room-product-completion`, base PR #37 `dbe9e643aaecc087d13a3c0830731dfefa67d43f`. Main tham chiếu `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be` đã chứa PR #32. PR #35 là nhánh UI riêng. Review kỹ thuật của ứng viên và quyền dữ liệu thực vẫn chờ.

## Chạy local trên Windows

Dùng [runbook Windows](../deployment/D09-OPERATIONS.md) cho bước kiểm bundle, onboarding 150 ID và demo. Digital Twin `/?mode=p507` và Web3D/XR `/?mode=p507-visit` cùng dùng R5 Compact. Tham số query `revision` không còn chọn asset. Asset thiếu/sai dẫn đến trạng thái unavailable.

## Contract tại checkpoint

| Tầng | Điểm nối |
| --- | --- |
| Identity | Room UUID `01b1cf20-3833-5fd1-aa23-c0bbb7052e65`, Catalog code `DEMO-P507`, asset/package code `P507`. UUID là khóa nối. R4 có 121 placed. R5 giữ tập đó và thêm 29 UUID. Hai ghế lịch sử UNPLACED chỉ ở manifest. |
| Package | [Sidecar R5](../m6/p507-r5-room-package.json) do operator chọn qua CLI tường minh. Registry v1 kiểm GLB, manifest, navigation, collision và capability. R4 dùng verifier frozen chuyên biệt. Revision là cấu hình versioned, chưa lưu trong DB. |
| Catalog | GET `/api/v1/rooms`, `/api/v1/rooms/{room_id}/objects`. Duyệt `meta.next_cursor` qua `limit=100&cursor=...`. So room UUID, object UUID, source và evidence. Digital Twin yêu cầu đủ 150 ánh xạ của sidecar; DB demo 121 cần onboarding R5. |
| Asset/runtime | `roomAsset.ts` kiểm URL same-origin, bỏ credentials, từ chối redirect, giới hạn stream theo kích thước pin và kiểm SHA-256. `parseVerifiedRoom` dispose scene bỏ do abort hoặc validation. Caller sở hữu scene trả về và phải dispose khi unmount/đổi room. `loadR5` đối chiếu manifest/GLB và tập placed với sidecar. `loadFrozenP507` còn phục vụ các trang thí nghiệm lịch sử. Chair adapter R5 chỉ dùng trên target được khai báo. |
| State | GET `/api/v1/rooms/{room_id}/states` và `/api/v1/objects/{id}/states`. `/ws/v1/state?room_id=...&protocol=2` cấp snapshot phân trang và delta theo sequence. Xóa subscription cũ khi đổi room. Lấy snapshot lại khi gap/reconnect, giữ chỉ báo stale khi mất đồng bộ. Source timestamp khác DB commit và thời điểm React cập nhật. |
| Admin | `ADMIN_ENABLED` cùng origin loopback, auth và CSRF. Private state/version/history qua Admin REST/WS, public synthetic qua CLI có xác nhận database disposable. Lỗi thường gặp 401 proof, 403 origin/CSRF, 404 target, 409 CAS, 422 body, 503 DB. Replay publication hiện đối chiếu với phiên bản public hiện tại. |
| Visitor/report | `VISITOR_SYNTHETIC_ENABLED` mở visitor v1 cho demo foundation theo gate server. Proof, recovery, offline queue và slot terminal riêng tại trần 500 theo M4. Export CSV/JSON và báo cáo qua Admin đã xác thực. Visitor/feedback P507 v2 chờ policy, schema, retention, quyền export và consent. |
| API | GET `/openapi.json` trên server ứng viên với cờ đã chọn. WS được mô tả riêng trong [API contracts](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/14-api-contracts.md). |

Shared code cần review khi ghép UI: `apps/web/src/app/roomAsset.ts`, `apps/web/src/app/P507App.tsx` (`P507Scene` dùng R5), `p507-e1/load.ts`, `p507-r5/load.ts`, `p507-m5/runtime.ts`. UI cần kiểm đủ hai trang Catalog, mapping đủ 150 UUID, thành công/thất bại của decode, abort khi đổi cảnh, cleanup renderer/XR/WS, kiểm private mutation so với public CLI, snapshot recovery và stale state, và giữ CTA P507 tracking tắt.

## Hội tụ với PR #35

PR #35 đưa vào router, AppShell, ViewerPage, P507Stage, hook Digital Twin và Admin UI trên nhánh riêng. Base chung với PR #38 là `ae126f2ca04d0d461c864c6454380fb9e4e1e589`. Thay nhánh dùng `loadFrozenP507`, `Navigation` và `reference.records` trong `P507Stage.tsx` bằng `loadR5`, `ChairRoom` và tập ID từ package. Dùng `p507-m5/runtime.ts` cho picking và cleanup chung. Bỏ nút đổi revision trong ViewerPage. Dùng `p507Package` từ `apps/web/src/app/p507Package.ts` để nối package, room UUID và Catalog. `loadR5(signal)` trả scene đã kiểm, manifest, hash và tập ID. Caller giữ quyền sở hữu scene cho đến khi dispose. Đọc [runbook](../deployment/D09-OPERATIONS.md) để khởi động cùng origin rồi lấy `/openapi.json` từ server local đang chạy.

Kiểm ghép UI với route cũ có query `revision`, raycast trên asset thật, đăng xuất Admin, lỗi mapping/asset, mất kết nối, gap recovery và SSR/build nếu các nhánh triển khai yêu cầu. Hai nhánh cùng chỉnh ROADMAP/PROJECT_STATUS nên có thể cần ghép ghi chú. Chính sách Visitor/Feedback tiếp tục chờ quyết định, giữ tracking P507 tắt.

## D1–D10 tại checkpoint 541fe0e (lịch sử)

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
