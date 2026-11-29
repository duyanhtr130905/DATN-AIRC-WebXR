# Cập nhật kiến trúc M1-B

**29/11/2026 · P507 active baseline.** React/Vite product routes use the pinned R5 Room Package v1 for DEV loopback. The package joins the R5 asset and Catalog through 150 stable IDs. FastAPI/PostgreSQL provide public synthetic REST/WS state and private Admin under their existing gates. See the [decision](decisions/P507-R5-ACTIVE-BASELINE.md) and [runtime handoff](closure/P507-PRODUCT-HANDOFF.md).

State service và PostgreSQL current/history/cursor/outbox, dispatcher lease/retry và WebSocket read-only đã triển khai trong một Modular Monolith process. Snapshot REPEATABLE READ + durable tail, không broker mới; không nối scene M1-C. [Model](13-data-model.md), [contract](14-api-contracts.md), [acceptance](17-m1-b-state-realtime-acceptance.md) là trạng thái hiện tại. Phần M0-B2 dưới đây giữ lịch sử; source/rights/auth/retention/production/multi-instance chưa chốt.

## Kiến trúc lịch sử foundation

# Kiến trúc hệ thống chính thức — M0-B2

Cập nhật 14/11/2026. Stack và Modular Monolith ACCEPTED theo [ADR-0001](decisions/0001-technology-options.md). Chi tiết module/contract/mô hình dưới đây là thiết kế v1 PROPOSED cho M1, trừ phần foundation thực sự hiện có.

## Cấu trúc và ranh giới

apps/web: app initialization, components/ErrorBoundary, features/catalog/demo adapter, scene renderer, api/client, shared/types, styles, tests. Một màn hình nên chưa cần routing framework. apps/api: application factory, core/config, database/connection, modules/status và tests. experiments giữ nguyên PoC; infra chỉ hạ tầng local. Không có microservices, database business model hoặc module rỗng để giả tính năng.

```mermaid
flowchart LR
  U[Browser / React DOM] --> S[R3F + XR scene]
  U --> C[API client]
  C -->|REST health + ready hiện có| API[FastAPI / Modular Monolith]
  API --> D[SQLAlchemy / psycopg]
  D -->|SELECT 1 hiện có| PG[(PostgreSQL)]
  API -. REST nghiệp vụ dự kiến .-> M[Catalog / State / Experience / Reporting / Auth]
  M -. transaction + outbox dự kiến .-> PG
  M -. WebSocket dự kiến .-> C
  A[GLB assets được duyệt] -. dự kiến .-> S
```

## Ownership và module dự kiến

| Module | Trách nhiệm | M0-B2 |
|---|---|---|
| Catalog | room/object identity, metadata, asset refs, provenance | chỉ demo adapter ở client; API chưa có |
| State | authoritative state/version/history | chưa triển khai |
| Realtime | subscription, snapshot/delta, reconnect, outbox delivery | chỉ contract |
| Experience | session/event idempotency, consent và persistence | chỉ contract |
| Reporting | aggregate/export theo quyền | chỉ contract |
| Auth | access policy server-side | chưa chọn provider, không có public write |
| Status | live process, dependency readiness | triển khai GET /api/health và /api/ready |

Backend sở hữu dữ liệu đã kiểm chứng, quyền ghi và version; frontend chỉ chọn/xem và trình bày. Không dùng synthetic demo như source of truth AIRC. Sự kiện tương tác tương lai phải đi qua validation/quyền/transaction trước persistence. Retention và consent chưa duyệt, không thu thập event nền trong foundation.

## Luồng chạy hiện có

Vite dev/preview proxy /api đến API loopback (API_PROXY_TARGET chỉ Node-side). Browser kiểm tra health và readiness độc lập về ý nghĩa: liveness 200 không chứng minh DB sẵn sàng; readiness trả 503 với database not_configured/unavailable, 200 chỉ sau SELECT 1. Backend sync readiness chạy threadpool của FastAPI, pool tối đa 2 connection; connect/pool/statement timeout 3 giây, đóng transaction/connection sau probe, dispose khi lifespan dừng. Không DDL hoặc seed.

Frontend timeout API 4 giây, xử lý HTTP/contract/network error, cho kiểm tra lại. API không trả raw exception/credentials. WebGL2 không khả dụng/context lost và React render error có fallback DOM, danh sách vẫn truy cập được; lazy scene có loading riêng. Không tự mở camera/session XR, emulator tắt. XR package được tích hợp nhưng AR/VR thật NOT TESTED.

## Assets, nhiều phòng và bảo mật

Asset pipeline PROPOSED: Blender → GLB đã tối ưu → kiểm quyền/kích thước/hash → manifest versioned theo stable room/object ID → renderer adapter. Không đặt ảnh survey/raw personal data trong Git; asset chỉ công bố khi có quyền. Renderer không hardcode room507; room/object IDs và adapter tách khỏi mesh. M1 sẽ tải phòng theo route/selection, lazy asset và budget riêng từng thiết bị.

Trust boundaries: browser là untrusted; không secrets trong VITE_ hoặc quyền ghi từ client. CORS explicit local origins, credentials false; CORS không phải authentication. Foundation chỉ GET status và OpenAPI, không write nghiệp vụ. PostgreSQL local bind 127.0.0.1:55432 với volume tên dự án; không public exposure, không mount ổ đĩa hoặc xóa volumes. CI PG ephemeral riêng; không dùng dữ liệu thật. HTTPS/auth/rate limits/log correlation/retention cần thiết kế trước production; chưa deploy.

## Giao tiếp dự kiến

REST contracts ở [docs/14](14-api-contracts.md); model ở [docs/13](13-data-model.md). DB transaction sẽ ghi state/history/outbox cùng commit; publisher retry sau commit, client nhận ít nhất một lần và dedupe theo version/event ID. Không triển khai WebSocket/outbox ở M0-B2. Độ trễ ≤5 giây cần instrumentation source→commit→publish→receive→render, đồng bộ clock và báo uncertainty, chưa đo KPI.

## Nguồn và phiên bản kiểm tra 14/11/2026

Giữ React19.3.1, R3F9.8.2, XR6.6.32, Three0.185.0, Vite7.3.8, TS5.9.3; lockfile riêng apps/web. R3F9 tương ứng React19 theo [official introduction](https://r3f.docs.pmnd.rs/getting-started/introduction); [XR introduction](https://pmndrs.github.io/xr/docs/getting-started/introduction); [Vite guide](https://vite.dev/guide/) yêu cầu Node20.19+/22.12+, dự án chọn Node22 >=22.12 <23. Không nâng lên Vite8/R3F10 alpha.

Metadata [PyPI FastAPI](https://pypi.org/pypi/fastapi/json): 0.162.7, 13/11/2026, Python>=3.11, MIT; [uvicorn](https://pypi.org/pypi/uvicorn/json)0.54.0, 25/09/2026, >=3.10, BSD3; [SQLAlchemy](https://pypi.org/pypi/sqlalchemy/json)2.1.8, 04/11/2026, >=3.11, MIT; [psycopg](https://pypi.org/pypi/psycopg/json)3.3.9,12/11/2026, >=3.10, LGPL3; [pydantic-settings](https://pypi.org/pypi/pydantic-settings/json)2.16.3,13/11/2026, >=3.11, MIT. Python3.13 được chọn và kiểm bằng lock/tests. psycopg[binary] mang libpq/binary library licenses riêng; dùng local/CI, rà lại distribution/security trước production.

pytest9.2.0 (27/10/2026,MIT), httpx0.28.1 (06/12/2024,BSD3), ruff0.17.5 (12/11/2026,MIT) khóa cùng dependencies trong requirements.lock có hash; pip-tools7.6.2 (07/10/2026,BSD3) chỉ hỗ trợ tạo lock trong venv. Lock được giải trên Windows/Python3.13 và kiểm cài lại trên Linux CI; platform packages phải review nếu thêm platform mới. Không dependency global.

[FastAPI lifespan](https://fastapi.tiangolo.com/advanced/events/), [CORS](https://fastapi.tiangolo.com/tutorial/cors/), [SQLAlchemy engine](https://docs.sqlalchemy.org/en/21/core/engines.html), [psycopg binary installation](https://www.psycopg.org/psycopg3/docs/basic/install.html) là cơ sở API triển khai. [PostgreSQL docs](https://www.postgresql.org/docs/) xác minh stable18.7,12/11/2026, PostgreSQL License; không chọn19 RC. [Alembic tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html)/[PyPI metadata](https://pypi.org/pypi/alembic/json)1.20.1,22/10/2026,Python>=3.10,MIT: tương thích SQLAlchemy nhưng chưa cài hoặc tạo revision vì schema chưa duyệt. Mọi nguồn trong mục này truy cập14/11/2026; kết quả CI ở acceptance là bằng chứng compatibility thực tế, metadata không thay test.

Official Actions kiểm lại 14/11/2026 bằng GitHub tag API: [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-node v7.1.0](https://github.com/actions/setup-node/releases/tag/v7.1.0), [setup-python v7.1.0](https://github.com/actions/setup-python/releases/tag/v7.1.0), [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2). SHA trong workflow trùng tag; permissions contents:read, không secrets/deploy/write. Đây là baseline kế thừa workflow M0-B1, không thêm action bên thứ ba.


## M1-C — Kiến trúc vertical slice hiện hành (15/11/2026)

Các phần phía trên ghi quyết định/baseline M0-B2 ở thời điểm lịch sử. M1-A/B đã hiện thực Catalog và state/history/outbox; M1-C nối frontend, không đổi stack hoặc database revisions0001/0002. Không session/event tracking của khách.

```mermaid
flowchart LR
  CLI[Guarded synthetic CLI] --> S[State service transaction]
  S --> DB[(PostgreSQL18 current/history/cursor/outbox)]
  DB --> REST[Catalog and state read REST]
  DB --> W[Single-process dispatcher and WS v2]
  REST --> C[Typed Catalog client and UUID adapter]
  W --> R[Atomic snapshot and sequence reducer]
  C --> V[React Three Fiber primitives]
  R --> V
  R --> P[Information Panel and stale indicators]
```

C1 một repeatable-read view, watermark và bounded start/chunk/end, DB đóng trước network. C2 scope theo room UUID, API abort khi unmount/đổiroom, pagination bounded512rows/32pages; scene max100objects. Layout sorting UUID deterministic theo cùng inventory, không phải transform khảo sát và không bảo đảm giữ vị trí nếu inventory thay đổi. Meshkey=CatalogUUID, domainstates tách reducer khỏi React/Three.

WS server-authoritative, schema_version2 opt-in; stagedsnapshot không render partial. Delta strictlysequence+1/stateversion+1; old bỏ, gap resync. WS chỉ nhận subscription vàkhôngmutation. Retry tốiđa12attempts, exponentialbackoff+jitter, watchdog10s, cleanup/generation ngăn stale callbacks. Catalog chưa hotreload trongsubscription: inventory đổi cầnmanualreload. Source/parent được serverfilter/revalidate; browserkhôngquyếtđịnhquyền. Offlinefixture riêng explicit, khônggọi live.

C3 diagnostics chỉbuildflag VITE_TEST_DIAGNOSTICS=1 cho testsynthetic, ring512entries, khôngpersistence/visitorcollection/serverupload. Three.onAfterRender kiểm material sau draw submission kết hợpảnhCanvas, khônghardware scanout. Python perf_counter vàbrowser performance.now không coi cùngorigin: Nodeorchestration dùng browserrequest/replybounds vàPythonspawn/commitackinterval, rawuncertainty báo trongartifact. CLIflag--diagnostics không thay transaction/provenance/guard.

Errorboundaries/lazy scene/fallbackDOM giữ; statusloading/no-room/no-object/unavailable/connecting/synchronizing/connected/stale/reconnecting/resync tách riêng. Không pollCatalog/reconnectvôhạn. Unknown state hiển thị chưa có authoritative, không tự suy đoán available. No autoXR/camera. Multiinstance/auth/assetrights/retention/hosting vàVRphysical vẫn chưa xác minh/PROPOSED.

Nguồn kiểm tra15/11/2026: [Vite WS proxy](https://vite.dev/config/server-options#server-proxy), [R3F hooks](https://r3f.docs.pmnd.rs/api/hooks), [MDN WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket). Giữ toàn bộ dependency versions/hashlocks baseline đãCI, không thêm package.
