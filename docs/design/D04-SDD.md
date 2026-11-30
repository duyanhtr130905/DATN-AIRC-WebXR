# D04 — Software Design Description (SDD)

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật `67411c9` · IN_REVIEW**

## AS-IS — Context và ranh giới

Browser React/TypeScript/Vite tải asset R5 có kiểm tra toàn vẹn, tương tác qua Three.js/React Three Fiber/XR, và dùng REST/WS qua proxy cùng origin. FastAPI là Modular Monolith. PostgreSQL là nguồn giao dịch. Blender, GLB và Room Package thuộc pipeline chuẩn bị asset. Thiết kế ưu tiên khả năng truy vết ID, cô lập dữ liệu, chạy test tái lập trên máy demo và bảo toàn transactions. ADR đã chọn stack hiện hành. [ADR-0001](../decisions/0001-technology-options.md) · [Biểu đồ kiến trúc](DIAGRAMS.md).

| Boundary | Trách nhiệm và chiều phụ thuộc |
| --- | --- |
| Bootstrap và shell | `main.tsx` nạp design tokens, mount App. App dùng router client, lazy page, ErrorBoundary, Suspense, ToastProvider. |
| Product pages | Home/Spaces/Viewer/Admin. Viewer và Admin product mở ở loopback trong Vite dev hoặc mode p507-local. Home/Spaces dùng AppShell. Hành vi foundation live và fixture offline vẫn có đường vào riêng. |
| P507 feature | Catalog metadata/mapping adapter và hook Digital Twin. UI cập nhật snapshot REST được kiểm mapping, stream public báo tín hiệu để đồng bộ lại. Admin dùng snapshot/cursor private. |
| P507 runtime | Runtime quản lý stage, tài nguyên, input, camera, chair interactions, raycast, XR, timing. Dùng package/asset primitives, ở ngoài shell và diagnostics. |
| Diagnostics | Màn hình dev giữ các contract và fixture R5/M4 đã dùng. R4 standalone thuộc pipeline nghiên cứu dispatch-only. Các entry HTML nghiên cứu nằm ngoài input build mặc định. |
| Backend transport | `create_app` tạo DB/Broker/Dispatcher trong lifespan, mount router theo feature gate, chuẩn hóa lỗi HTTP/validation, dừng dispatcher rồi đóng pool. |
| Backend business/data | Catalog và State Router đọc services; manual Admin/CLI gọi logic quan sát, auth và version; realtime chạy replay/snapshot/delta qua một process. SQLAlchemy quản lý transaction, Alembic là chuỗi schema. |
| Visitor | Backend synthetic gate và protected reports. Frontend M4 opt-in qua fixture DEV. Panel P507 và Feedback thể hiện blocker. |

[Frontend product](../../apps/web/src/app/App.tsx) · [Runtime](../../apps/web/src/runtime/p507) · [Backend factory](../../apps/api/app/main.py) · [Cấu hình chạy](../deployment/D09-OPERATIONS.md).

## Digital Twin và giao dịch

Room Package khóa identity, revision, asset và Catalog mapping. Kiểm theo logical ID/UUID của 150 mục, lọc hai UNPLACED theo descriptor/manifest. API phân trang bằng cursor, duy trì public và private riêng. Giá trị lịch phòng, thiết bị và trưng bày được validate theo loại. Giá trị đã công bố có nguồn/thời điểm, version và freshness. Người vận hành nhập manual private, với expected version để tránh ghi đè. Quan sát synthetic đủ điều kiện đi qua CLI. Public mutation áp dụng current, history, cursor và outbox trong cùng transaction, dispatcher claim/retry và broker phát trên một process. Cursor thiếu/gap dẫn tới replay hoặc resync. Private Admin dùng cursor riêng. [State service](../../apps/api/app/modules/state/service.py) · [Dispatcher](../../apps/api/app/modules/realtime/dispatcher.py) · [D05](D05-DATABASE.md) · [D06](D06-INTERFACES.md).

## WebXR và vòng đời asset

Runtime xác minh metadata bundle và SHA-256/byte size trước khi dùng GLB. Loader ràng buộc scene theo asset contract và ánh xạ mesh/part với logical ID. Hook chia sẻ giữ thời hạn tải, abort, dispose tài nguyên và phục hồi khi có context. Stage áp dụng spawn/camera desktop-XR, collider, raycast và tương tác ghế. `Desktop` thực thi chuột/phím, `Immersive` xử lý VR controller và AR tabletop/hit-test; bộ session quản lý capability, request và thoát XR. Chế độ Web3D và danh sách bảo toàn đường sử dụng khi XR hoặc WebGL unavailable. [Asset primitives](../../apps/web/src/runtime/roomAsset.ts) · [Stage](../../apps/web/src/runtime/p507/P507Stage.tsx) · [XR lifecycle](../../apps/web/src/runtime/p507/session.ts).

## Trust boundaries và vận hành

| Rủi ro | Kiểm soát hiện có | Phép xác minh |
| --- | --- | --- |
| Nguồn hoặc host ngoài phạm vi | Preview bind 127.0.0.1, kiểm host và peer, allowlist Proxy target loopback. Admin/Visitor kiểm origin/loopback riêng. | Preview E2E, API auth/guard tests. |
| CSRF, cookie hoặc privilege mismatch | Admin session hash/proof, cookie scoped, xác định origin và CSRF với write/export; kiểm auth trên stream private. | E2E 401/403, API/PG auth suite. |
| Leak private | Public filters ở Catalog/State, cursor riêng, revalidate snapshot theo visibility. | Archive isolation, WS visibility và three-state E2E. |
| Asset sai hoặc metadata giả | Registry và client hash/size/room/revision, render/list fallback với unavailable. | Layout/registry/browser negative paths. |
| Mất hoặc lặp dữ liệu session | Gate synthetic, intent/proof, ACK theo ID, retry/reconcile, terminal capacity. | Oracle, PG và browser offline. |
| Data thật và thiết bị | Owner/AIRC chốt quyền rồi xác nhận protocol và công bố riêng khi được duyệt. | M6 field và hardware, BLOCKED. |

Deployment local dùng Vite hoặc Vite preview, cùng origin /api và /ws, API/Uvicorn loopback, PostgreSQL riêng, R5 served ngoài bundle. [D09](../deployment/D09-OPERATIONS.md).

## TO-BE

Mở rộng room theo package và identity, cần survey và quyền. Visitor/Feedback chờ consent, TTL, retention, proof recovery, xóa, access và export. Release public, multi-instance realtime và thiết kế lưu trữ real-user cần quyết định độc lập. [Contract dự thảo](../closure/VISITOR-POLICY.md) · [Field/KPI](../closure/FIELD-AND-KPI-PROTOCOL.md).
