# D04 — Software Design Description (SDD)

**Phiên bản 1.3 · 02/12/2026 · IN_REVIEW**

[Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

## AS-IS — Context và ranh giới

Browser React/TypeScript/Vite tải asset R5 có kiểm tra toàn vẹn, tương tác qua Three.js/React Three Fiber/XR, và dùng REST/WS qua proxy cùng origin. FastAPI là Modular Monolith. PostgreSQL là nguồn giao dịch. Blender, GLB và Room Package thuộc pipeline chuẩn bị asset. Thiết kế ưu tiên khả năng truy vết ID, cô lập dữ liệu, chạy test tái lập trên máy demo và bảo toàn transactions. ADR đã chọn stack hiện hành. [ADR-0001](../decisions/0001-technology-options.md) · [Biểu đồ kiến trúc](DIAGRAMS.md).

| Boundary | Trách nhiệm và chiều phụ thuộc |
| --- | --- |
| Bootstrap và shell | `main.tsx` nạp design tokens, mount App. App dùng router client, lazy page, ErrorBoundary, Suspense, ToastProvider. |
| Product pages | Home/Spaces/Viewer/Admin. Viewer và Admin product mở ở loopback trong Vite dev hoặc mode p507-local. Home/Spaces dùng AppShell. Hành vi foundation live và fixture offline vẫn có đường vào riêng. |
| Viewer và adapter | Hook Digital Twin dùng phạm vi phòng từ Room Context. Catalog metadata và mapping nghiêm ngặt của P507 nằm ở adapter riêng. Viewer tải Catalog qua REST, rồi áp state từ public WS vào Replica. Admin dùng private WS để làm mới snapshot Admin. |
| P507 runtime | Runtime quản lý stage, tài nguyên, input, camera, chair interactions, raycast, XR, timing. Dùng package/asset primitives, ở ngoài shell và diagnostics. |
| Diagnostics | Màn hình dev giữ các contract và fixture R5/M4 đã dùng. R4 standalone thuộc pipeline nghiên cứu dispatch-only. Các entry HTML nghiên cứu nằm ngoài input build mặc định. |
| Backend transport | `create_app` tạo DB/Broker/Dispatcher trong lifespan, mount router theo feature gate, chuẩn hóa lỗi HTTP/validation, dừng dispatcher rồi đóng pool. |
| Backend business/data | Catalog và State Router đọc services; manual Admin/CLI gọi logic quan sát, auth và version; realtime chạy replay/snapshot/delta qua một process. SQLAlchemy quản lý transaction, Alembic là chuỗi schema. |
| Visitor | Fixture M4 v1 dành cho DEV và báo cáo synthetic. Visitor sản phẩm v2 tách scope, gate và cookie, giữ các session trong cùng hệ lưu trữ và ghim từng Room Visit vào revision đã xác minh. |
| Questions và Feedback | Intent, bản ghi nội dung và cookie xóa độc lập với Visitor. Câu hỏi xử lý nội bộ qua CAS và audit. Feedback giữ questionnaire version và answer riêng cho mỗi tiêu chí. |
| Báo cáo sản phẩm | PostgreSQL tính phiên phân biệt, lượt ghé, số lần mở thông tin và thống kê lượt gửi. Operator đọc snapshot nhất quán và xuất với quyền riêng. |

[Frontend product](../../apps/web/src/app/App.tsx) · [Runtime](../../apps/web/src/runtime/p507) · [Backend factory](../../apps/api/app/main.py) · [Cấu hình chạy](../deployment/D09-OPERATIONS.md).

## Góc nhìn thiết kế và quyết định

| Stakeholder | Mối quan tâm | Góc nhìn và bằng chứng thiết kế |
| --- | --- | --- |
| Khách tham quan | Tìm phòng, thao tác trong cảnh, biết khi dữ liệu stale | DIA-01/09 và D07. Ràng buộc tách cảnh local và kết nối Catalog giữ con đường dùng list khi WebGL hoặc backend lỗi. |
| Operator | Kiểm quyền, CAS và giải thích lịch sử | DIA-10/20/21, D05/D06. State, history và audit ghi chung giao dịch theo scope private; stream theo cursor xác thực. |
| Bảo trì | Package R5 bất biến, release local, phục hồi | DIA-02/13/16/17 và D09. Package identity, hash, transaction và interface có thể kiểm độc lập. |
| Đầu mối AIRC và chủ đồ án | Nguồn, quyền, giá trị kiểm chứng | D01 và D08. Dữ liệu synthetic có nhãn, Digital Twin real-data, Visitor/Feedback, thiết bị và KPI cần xác nhận riêng. |

Kiến trúc Modular Monolith giữ các giao dịch giữa State, History và Outbox trong một PostgreSQL, đồng thời cho test transport và module độc lập trong cùng ứng dụng. Trade-off là broker in-process và cấu hình local chưa có cơ chế phân phối cho nhiều process. Durable cursor và snapshot đóng khoảng hở khi phát tín hiệu; không dựa WS như nguồn lưu duy nhất. Tách pipeline asset khỏi request runtime giảm phụ thuộc vào Blender khi chạy demo, đổi lại người vận hành cần bundle có provenance và hash được xác minh.

### Module, luồng phụ thuộc và quản lý tài nguyên

| Thành phần sở hữu | Module và hành vi |
| --- | --- |
| Routing | `App.tsx` phân product/diagnostics. Route P507 dùng adapter R5 ghim. Route synthetic khác xác minh Room Context và Room Package active rồi vào Viewer chung, với vòng đời theo slug và revision. Khi rời phòng, các effect hủy request, subscription và dispose scene theo lifecycle của adapter. |
| Asset và render | `load.ts` và `roomAsset.ts` xác minh bundle. `stageShared.tsx` quản vòng đời và cleanup. `P507Stage.tsx` điều phối cảnh, input, context recovery và fallback. |
| Điều hướng | `Navigation.move` nhận vị trí và delta, kiểm collider và biên. `intersectLogical` ánh xạ raycast vào logical ID. `ChairRoom.actions` kiểm thao tác theo chế độ và trạng thái, cập nhật collider cùng pose. |
| XR runtime | `session.ts` quản mode và vòng đời. `Immersive.tsx` tiếp nhận controller, hit-test hoặc tabletop; `Desktop.tsx` giữ input Web3D. |
| API và persistence | `main.create_app` cấu hình routers, DB, broker và dispatcher. `catalog` đọc danh mục, `state.service` ghi current/history và cursor. `realtime.router` phối snapshot/replay, `dispatcher` claim/publish sau commit. |
| Admin và Visitor | `admin_auth` quản phiên, `admin_catalog` cô lập CRUD và mutation. `visitor` và `product_visitor` giữ intent/proof, transaction và idempotency theo scope tương ứng. Frontend giữ pending IDs tới ACK. `visitor_reports` chỉ đọc scope M4 v1. |

Căn cứ thiết kế được bảo toàn từ [kiến trúc lịch sử M0–M1-C](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/12-official-system-architecture.md), [mô hình dữ liệu trước hợp nhất](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/13-data-model.md) và [contracts M1–M4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/14-api-contracts.md). SDD hiện hành dùng source và D05/D06 để xác định contract sau hợp nhất.

## Digital Twin và giao dịch

Room Package khóa identity, revision, asset và Catalog mapping. P507 đối chiếu 150 logical ID/UUID và hai UNPLACED. Viewer chung lấy mapping, spawn và collider từ package. TESTROOM là fixture để kiểm vòng đời và Room Visit. API phân trang bằng cursor, duy trì public và private riêng. Giá trị lịch phòng, thiết bị và trưng bày được validate theo loại. Giá trị đã công bố có nguồn/thời điểm, version và freshness. Người vận hành nhập manual private, với expected version để tránh ghi đè. Quan sát synthetic đủ điều kiện đi qua CLI. Public mutation áp dụng current, history, cursor và outbox trong cùng transaction, dispatcher claim/retry và broker phát trên một process. Cursor thiếu/gap dẫn tới replay hoặc resync. Private Admin dùng cursor riêng. [State service](../../apps/api/app/modules/state/service.py) · [Dispatcher](../../apps/api/app/modules/realtime/dispatcher.py) · [D05](D05-DATABASE.md) · [D06](D06-INTERFACES.md).

Registry xác minh descriptor và bundle. Onboarding lưu projection của revision và logical ID → Catalog UUID trong PostgreSQL. Đăng ký cùng revision và nội dung trả projection hiện có. Activate bỏ trạng thái active ở revision cũ và bật revision được chọn trong cùng transaction. Retire ngừng resolve revision qua Room Context và giữ mapping lịch sử. P507 dùng adapter runtime riêng. Fixture thử nghiệm dùng profile riêng và nằm ngoài build sản phẩm. [D05](D05-DATABASE.md) · [D06](D06-INTERFACES.md).

### Luồng Viewer và Admin

1. `useP507DigitalTwin()` gọi `readRooms()` rồi `readObjects()`. `reconcileP507CatalogRows()` kiểm nguồn synthetic, tập object ID, loại, room và revision. Khi mapping ready, hook gọi `subscribe()` với UUID đã xác thực.
2. `subscribe()` mở protocol 2, chuyển frame cho reducer. Replica áp snapshot sau frame end hợp lệ và áp delta theo sequence/version. Khi stale hoặc lệch chuỗi, kết nối lại để nhận snapshot mới. Nút reload chạy lại Catalog. Spaces đọc lịch phòng qua REST riêng.
3. `AdminPage` dùng invalidation trên private WS, rồi đọc snapshot Admin bằng REST. `AdminStatesTab` quan sát sequence public để tải lại dữ liệu cho tab.

[Viewer hook](../../apps/web/src/features/p507/useP507DigitalTwin.ts) · [Replica](../../apps/web/src/features/realtime/reducer.ts) · [Admin](../../apps/web/src/pages/AdminPage.tsx) · [Tab trạng thái](../../apps/web/src/pages/admin/AdminStatesTab.tsx).

### Hình học nguồn và Visual Alignment

P507 nạp GLB và manifest R5 Compact đã khóa. `load.ts` đối chiếu Room Package với khóa asset, xác minh số byte và SHA-256, kiểm manifest, logical ID và bounds của scene gốc. Sau khi scene vượt kiểm tra, `visualAlignment.ts` áp phép biến đổi lên các mesh liên quan, tạo props mô phỏng và trả về layout runtime. Các collider đi bộ và tương tác của hai cụm nội thất được cập nhật từ cùng phép biến đổi. Viewer dùng layout runtime để kiểm điều hướng và tương tác Web3D/WebXR.

`visualArtwork.ts` sinh chữ AIRC và chất liệu minh họa tổng hợp dùng trong scene. Kho ảnh khảo sát và dữ liệu hiển thị trên màn hình làm việc thực tế nằm ngoài pipeline. Geometry được ghi nhận khi xác minh là geometry nguồn trước Visual Alignment. Bounds, mesh và collider sau biến đổi phục vụ phiên render tại runtime. GLB, manifest, Room Package và checksum R5 tiếp tục là nguồn kiểm chứng và khôi phục.

Đối tượng có logical ID trong manifest và Catalog UUID sau mapping có thể tham gia inspector, trạng thái và luồng truy vết hiện hành. Props trang trí có thể nằm trong cụm hình học của đối tượng nhưng không có identity tương tác riêng. Lớp căn chỉnh hiện phục vụ bố cục mô phỏng. Digital Twin nâng cao sẽ cần phạm vi và contract được duyệt riêng cho identity, nguồn trạng thái và đối tượng có vòng đời.

[Nạp và xác minh R5](../../apps/web/src/runtime/p507/load.ts) · [Visual Alignment](../../apps/web/src/runtime/p507/visualAlignment.ts) · [Minh họa tổng hợp](../../apps/web/src/runtime/p507/visualArtwork.ts)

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

Mở rộng room thật, thu thập từ người dùng thật và công bố cần survey, quyền và policy được phê duyệt. Release public và multi-instance realtime cần quyết định độc lập. [Visitor policy](../closure/VISITOR-POLICY.md) · [Field/KPI](../closure/FIELD-AND-KPI-PROTOCOL.md).
