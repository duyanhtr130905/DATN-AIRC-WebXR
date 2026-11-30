# Biểu đồ hệ thống

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật 67411c9 · IN_REVIEW**

Biểu đồ đọc cùng [D03](../analysis/D03-USE-CASES.md), [D04](D04-SDD.md), [D05](D05-DATABASE.md), [D06](D06-INTERFACES.md) và [D07](../ui-ux/D07-INTERACTION.md). Các sơ đồ use case dùng Mermaid để biểu diễn actor và mục đích theo khái niệm UML. Bảng dữ liệu D05 xác định field và constraint đầy đủ. Các node chỉ nêu trách nhiệm chính trong từng góc nhìn.

## Bảng biểu đồ

| ID | Mục đích | Trạng thái | Nguồn |
| --- | --- | --- | --- |
| DIA-01 | Context hệ thống | AS-IS | D01/D04 · phạm vi actor và môi trường local |
| DIA-02 | Container kiểu C4 | AS-IS | D04 · web, API, PostgreSQL, tài nguyên |
| DIA-03 | Use case tổng thể | AS-IS | D03 · UC-01 và UC-08 đến UC-19 |
| DIA-04 | Use case khách tham quan | AS-IS | D03 · UC-01 đến UC-07, UC-13 đến UC-15 |
| DIA-05 | Use case Digital Twin | AS-IS | D03 · UC-05, UC-10 đến UC-12 |
| DIA-06 | Use case Admin | AS-IS | D03 · UC-08 đến UC-11, UC-18 |
| DIA-07 | Hoạt động mở phòng và asset fallback | AS-IS | D03 · UC-01, UC-03, UC-07 |
| DIA-08 | Hoạt động tương tác ghế | AS-IS | D03 · UC-04 |
| DIA-09 | Thành phần frontend | AS-IS | D04 · router, feature và runtime |
| DIA-10 | Thành phần backend | AS-IS | D04 · factory và Modular Monolith |
| DIA-11 | Domain model | AS-IS | D03/D05 · identity, observation và phiên |
| DIA-12 | Class diagram tương tác phòng | AS-IS | D04 · runtime/p507/navigation.ts và chairs.ts |
| DIA-13 | Triển khai local và preview | AS-IS | D04/D09 · địa chỉ loopback |
| DIA-14 | ERD vật lý | AS-IS | D05 · PostgreSQL 18 introspection, head 0007 |
| DIA-15 | Startup và readiness | AS-IS | D04/D06 · factory và status router |
| DIA-16 | Room Package onboarding | AS-IS | D06 · registry và p507_cli |
| DIA-17 | GLB loading và verification | AS-IS | D04 · load.ts và roomAsset.ts |
| DIA-18 | Catalog mapping | AS-IS | D04 · adapter và Digital Twin hook |
| DIA-19 | Chọn và mở inspector | AS-IS | D03 · UC-03 |
| DIA-20 | Admin authentication | AS-IS | D06 · admin_auth |
| DIA-21 | CAS và private history | AS-IS | D05/D06 · State service và Admin |
| DIA-22 | Quan sát public tới Viewer | AS-IS | D04/D06 · CLI, transaction và outbox |
| DIA-23 | Snapshot, delta và reconnect | AS-IS | D06 · protocol 2 |
| DIA-24 | Tạo phiên M4 | AS-IS | D03/D06 · synthetic Visitor |
| DIA-25 | Event queue, ACK và retry | AS-IS | D03/D06 · visitor session client |
| DIA-26 | Reload và recovery | AS-IS | D03 · UC-14 |
| DIA-27 | Báo cáo và export | AS-IS | D06 · visitor_reports |
| DIA-28 | Vòng đời XR | AS-IS | D04 · runtime session |
| DIA-29 | Vòng đời Visitor synthetic | AS-IS | D03 · UC-13 đến UC-15 |
| DIA-30 | Vòng đời đồng bộ | AS-IS | D04 · Digital Twin hook |
| DIA-31 | Pipeline asset | AS-IS | D01/D04 · survey, Blender, registry và Viewer |
| DIA-32 | Sitemap và layout Viewer | AS-IS | D07 · AppShell, Viewer và Admin |
| DIA-33 | Visitor P507 và Feedback | TO-BE/BLOCKED | D02/D03 · FR-16 và FR-17 |

## DIA-01 · Context hệ thống

AS-IS · D01/D04 · phạm vi actor và môi trường local.

```mermaid
flowchart LR
Guest[Khách] --> Twin[AIRC WebXR local]
Operator[Operator] --> Twin
Maintainer[Maintainer] --> Twin
Twin --> BrowserXR[Browser XR runtime]
AIRC[AIRC / chủ dữ liệu] -. Quyền và nguồn khảo sát .-> Maintainer
```

## DIA-02 · Container kiểu C4

AS-IS · D04 · web, API, PostgreSQL, tài nguyên.

```mermaid
flowchart LR
U[Khách / Admin] --> Browser[React + Three.js browser]
Browser -->|Same-origin REST và WS| Vite[Vite loopback]
Vite -->|API / WS proxy| FastAPI[FastAPI Modular Monolith]
FastAPI -->|SQLAlchemy| PG[(PostgreSQL)]
Vite -->|Allowlist| Files[R5 GLB và manifest]
Blender[Blender pipeline] --> Files
```

## DIA-03 · Use case tổng thể

AS-IS · D03 · UC-01 và UC-08 đến UC-19.

```mermaid
flowchart LR
G[Khách] --> A([Mở P507]) & B([Xem Twin]) & C([Trải nghiệm XR])
O[Operator] --> D([Xác thực]) & E([Duy trì Catalog và trạng thái]) & F([Báo cáo synthetic])
M[Maintainer] --> H([Onboard bundle])
```

## DIA-04 · Use case khách tham quan

AS-IS · D03 · UC-01 đến UC-07, UC-13 đến UC-15.

```mermaid
flowchart LR
G[Khách] --> A([Tìm phòng])
G --> B([Chọn và đọc đối tượng])
G --> C([Điều hướng / ghế / XR])
A --> B
B -. Khi asset lỗi .-> D([Dùng danh sách hoặc retry])
G --> F([Opt-in fixture M4])
F --> H([Khôi phục / đồng bộ])
```

## DIA-05 · Use case Digital Twin

AS-IS · D03 · UC-05, UC-10 đến UC-12.

```mermaid
flowchart LR
V[Viewer] --> A([Đọc Catalog và trạng thái public])
V --> B([Đồng bộ lại])
O[Operator] --> C([Ghi quan sát private])
M[CLI maintainer] --> D([Công bố quan sát synthetic])
C --> E([Xem lịch sử private])
```

## DIA-06 · Use case Admin

AS-IS · D03 · UC-08 đến UC-11, UC-18.

```mermaid
flowchart LR
A[Admin] --> Login([Đăng nhập])
Login --> Cat([Quản lý Catalog])
Login --> Hist([Ghi và xem lịch sử])
Login --> Report([Lọc report synthetic])
Report --> Export([Xuất CSV / JSON])
```

## DIA-07 · Hoạt động mở phòng và asset fallback

AS-IS · D03 · UC-01, UC-03, UC-07.

```mermaid
flowchart TD
A[Home] --> B[Spaces]
B --> C{Phòng đã sẵn sàng?}
C -->|P507| D[Viewer]
C -->|Chưa khảo sát| E[Giữ trạng thái khóa]
D --> F{Xác minh GLB đạt?}
F -->|Có| G[Canvas và danh sách]
F -->|Thiếu hoặc sai| H[Unavailable, danh sách và retry]
H -->|Retry| F
```

## DIA-08 · Hoạt động tương tác ghế

AS-IS · D03 · UC-04.

```mermaid
flowchart LR
A[Stored] -->|Pull, quỹ đạo hợp lệ| B[Pulled out]
B -->|Sit| C[Occupied]
C -->|Stand| B
B -->|Stow, quỹ đạo hợp lệ| A
B -->|Va chạm| B
C -->|Stow bị chặn| C
```

## DIA-09 · Thành phần frontend

AS-IS · D04 · router, feature và runtime.

```mermaid
flowchart LR
App[App và AppShell] --> UI[Pages]
UI --> Feature[Catalog / Digital Twin / Admin]
UI --> Stage[P507 stage]
Feature --> Transport[REST client / WS]
Stage --> Asset[Package và asset lifecycle]
Stage --> Input[Desktop / XR / chair / raycast]
Diag[DEV diagnostics] --> Stage
Diag --> Asset
```

## DIA-10 · Thành phần backend

AS-IS · D04 · factory và Modular Monolith.

```mermaid
flowchart LR
F[FastAPI factory] --> R[Catalog / State routers]
F --> A[Admin auth và manual-first]
F --> V[Visitor / Reports nếu bật]
F --> D[Dispatcher / Broker]
R --> S[Catalog và State services]
A --> S
S --> DB[(PostgreSQL)]
V --> DB
D --> DB
```

## DIA-11 · Domain model

AS-IS · D03/D05 · identity, observation và phiên.

```mermaid
flowchart LR
Room[Room] --> Object[Object có UUID]
Package[R5 Room Package] -. Đối chiếu logical ID .-> Object
Room --> State[State theo chủ thể]
Object --> State
State --> H[History]
State -. Cùng transaction khi public .-> O[Outbox]
VS[VisitorSession synthetic] --> VE[VisitorEvent]
```

## DIA-12 · Class diagram tương tác phòng

AS-IS · D04 · runtime/p507/navigation.ts và chairs.ts.

```mermaid
classDiagram
class Navigation {
  +move()
}
class InputState
class ChairRoom
class Desktop
class Immersive
Desktop ..> InputState : keyboard input
Desktop ..> Navigation : điều hướng
Immersive ..> Navigation : điều hướng
Desktop ..> ChairRoom : pick và actions
Immersive ..> ChairRoom : controller actions
```

## DIA-13 · Triển khai local và preview

AS-IS · D04/D09 · địa chỉ loopback.

```mermaid
flowchart LR
C[Chrome trên máy demo] -->|127.0.0.1:4173| W[Vite preview p507-local]
W -->|127.0.0.1:8000 hoặc cổng riêng| A[FastAPI / Uvicorn]
A -->|DB loopback| P[(PostgreSQL disposable)]
W --> B[R5 served owner-local]
C -. Dev và fixture riêng .-> V[Vite dev 5173]
```

## DIA-14 · ERD vật lý

AS-IS · D05 · PostgreSQL 18 introspection, head 0007.

```mermaid
erDiagram
rooms ||--o{ objects : room_id
rooms ||--o| room_state_cursors : room_id
rooms ||--o{ current_states : room_id
rooms |o--o{ current_states : target_room_id
objects |o--o{ current_states : "object_id + room_id"
current_states ||--o{ state_history : state_id
rooms ||--o{ outbox : room_id
objects ||--o| admin_catalog : object_id
admin_accounts ||--o{ admin_sessions : account_id
admin_accounts |o--o{ admin_audit : account_id
visitor_sessions |o--o| visitor_start_attempts : session_id
visitor_sessions ||--o{ visitor_events : session_id
alembic_version {
  varchar version_num PK
}
```

## DIA-15 · Startup và readiness

AS-IS · D04/D06 · factory và status router.

```mermaid
sequenceDiagram
participant U as Uvicorn
participant A as FastAPI
participant P as PostgreSQL
participant C as HTTP client
U->>A: Tạo app và chạy lifespan
A->>P: Khởi tạo engine, dispatcher nếu được bật
C->>A: GET /api/ready
A->>P: Kiểm kết nối DB
alt DB sẵn sàng
P-->>A: OK
A-->>C: 200
else DB lỗi
A-->>C: 503
end
U->>A: Shutdown dispatcher và pool
```

## DIA-16 · Room Package onboarding

AS-IS · D06 · registry và p507_cli.

```mermaid
sequenceDiagram
participant M as Maintainer
participant R as Registry
participant C as P507 CLI
participant D as PostgreSQL
M->>R: Verify descriptor và bundle
R-->>M: Hash/identity hợp lệ
M->>C: Onboard đúng DB và revision
C->>R: Kiểm package và pinned lock
C->>D: Xác nhận DB, transaction seed
alt 150 ID khớp
D-->>C: Commit
C-->>M: Receipt
else Mismatch
D-->>C: Rollback
end
```

## DIA-17 · GLB loading và verification

AS-IS · D04 · load.ts và roomAsset.ts.

```mermaid
sequenceDiagram
participant V as Viewer
participant L as R5 Loader
participant S as Asset middleware
participant G as GLTFLoader
V->>L: Load cùng AbortSignal
L->>S: GET manifest và GLB
L->>L: Hash, size, manifest và identity
alt Dữ liệu hợp lệ
L->>G: Parse embedded GLB
G-->>L: Scene
L->>L: Kiểm ID và bounds của scene
L-->>V: Cảnh đã xác minh
else Thiếu hoặc sai
L-->>V: Unavailable và list
end
```

## DIA-18 · Catalog mapping

AS-IS · D04 · adapter và Digital Twin hook.

```mermaid
sequenceDiagram
participant V as Viewer
participant H as Twin hook
participant C as Catalog REST
V->>H: Mở P507
H->>C: Rooms và paginated objects
C-->>H: DTO public
H->>H: Đối chiếu 150 logical ID / UUID / type / revision
alt Mapping đủ và đúng
H-->>V: Verified
else Trống hoặc mismatch
H-->>V: Unseeded hoặc invalid mapping
end
```

## DIA-19 · Chọn và mở inspector

AS-IS · D03 · UC-03.

```mermaid
sequenceDiagram
participant U as Khách
participant S as Stage và raycast
participant V as Viewer
participant M as Catalog adapter
U->>S: Chọn mesh
S-->>V: Logical ID
U->>V: Hoặc chọn từ danh sách
V->>M: Resolve ID đối chiếu
M-->>V: Metadata và trạng thái mapping
V-->>U: Inspector với pose hiện tại
```

## DIA-20 · Admin authentication

AS-IS · D06 · admin_auth.

```mermaid
sequenceDiagram
participant O as Operator
participant A as Admin API
participant D as PostgreSQL
O->>A: Login từ origin loopback
A->>D: Xác minh account và tạo session
A-->>O: Cookie và CSRF
O->>A: Write với cookie, origin, CSRF
alt Guard hợp lệ
A->>D: Thao tác private
else Guard hoặc session lỗi
A-->>O: 403 hoặc 401
end
```

## DIA-21 · CAS và private history

AS-IS · D05/D06 · State service và Admin.

```mermaid
sequenceDiagram
participant O as Admin
participant S as State service
participant D as PostgreSQL
O->>S: Quan sát và expected version
S->>D: Lock và đọc current
alt Phiên bản khớp
S->>D: Ghi current, history, private invalidation
D-->>O: Commit và revision mới
else Version cũ
S-->>O: 409, client giữ draft
end
```

## DIA-22 · Quan sát public tới Viewer

AS-IS · D04/D06 · CLI, transaction và outbox.

```mermaid
sequenceDiagram
participant C as CLI synthetic
participant D as PostgreSQL
participant X as Dispatcher
participant W as Public WS
participant A as Public REST
participant V as Viewer
C->>D: Commit current, history, cursor và outbox
X->>D: Claim và mark published
X->>W: Wake subscriber
W->>D: Read published delta và recheck visibility
W-->>V: Delta / invalidation
V->>A: REST refresh
A->>D: Đọc public state
V->>V: Hiển thị state đã xác minh
```

## DIA-23 · Snapshot, delta và reconnect

AS-IS · D06 · protocol 2.

```mermaid
sequenceDiagram
participant V as Client
participant W as WS
participant D as PostgreSQL
V->>W: Connect có origin và protocol=2
W->>D: Snapshot consistent read
W-->>V: Start / chunks / end
W->>D: Replay durable cursor
W-->>V: Delta hoặc resync required
opt Gap hoặc disconnect
V->>W: Reconnect để lấy snapshot mới
end
```

## DIA-24 · Tạo phiên M4

AS-IS · D03/D06 · synthetic Visitor.

```mermaid
sequenceDiagram
participant V as Browser fixture
participant A as Visitor API
participant D as PostgreSQL
V->>A: Opt-in và start intent
A-->>V: Attempt proof
V->>A: Create / retry cùng intent
A->>D: Atomically tạo session và session_start
A-->>V: Session view và proof cookie
```

## DIA-25 · Event queue, ACK và retry

AS-IS · D03/D06 · visitor session client.

```mermaid
sequenceDiagram
participant B as Browser
participant Q as Queue local
participant A as Visitor API
B->>Q: Lưu event ID trước khi gửi
B->>A: Batch khi online
alt ACK hợp lệ
A-->>B: ACK IDs
B->>Q: Bỏ chỉ các ID được ACK
else Offline hoặc timeout
B->>Q: Giữ ID và terminal
B->>A: Retry với cùng IDs
end
```

## DIA-26 · Reload và recovery

AS-IS · D03 · UC-14.

```mermaid
sequenceDiagram
participant B as Browser
participant L as localStorage
participant A as Visitor API
B->>L: Đọc session view và queue
B->>A: GET session với proof
alt Proof hợp lệ
A-->>B: View authoritative
B->>L: Merge với pending IDs
else Proof lỗi
A-->>B: 4xx
B->>B: Hiển thị nhánh lỗi hoặc lượt mới
end
```

## DIA-27 · Báo cáo và export

AS-IS · D06 · visitor_reports.

```mermaid
sequenceDiagram
participant O as Admin
participant A as Reports API
participant D as PostgreSQL
O->>A: GET start/until UTC + page
A->>D: Query synthetic summaries
A-->>O: Counts và chi tiết
O->>A: POST export với CSRF
A->>D: Đọc trong giới hạn
A-->>O: CSV hoặc JSON synthetic_local
```

## DIA-28 · Vòng đời XR

AS-IS · D04 · runtime session.

```mermaid
stateDiagram-v2
[*] --> Web
Web --> Checking: Browser capability
Checking --> Web: Unsupported
Checking --> Entering: User gesture
Entering --> Active: Session granted
Entering --> Web: Request denied
Active --> Recovering: Session end hoặc context loss
Recovering --> Web: Resource cleanup
```

## DIA-29 · Vòng đời Visitor synthetic

AS-IS · D03 · UC-13 đến UC-15.

```mermaid
stateDiagram-v2
[*] --> Idle
Idle --> Starting: Opt-in
Starting --> Active: Intent và proof hợp lệ
Active --> Restoring: Reload
Restoring --> Active: Reconcile
Restoring --> Idle: Proof không hợp lệ
Active --> TerminalPending: Kết thúc offline / online
TerminalPending --> Ended: Terminal ACK
Ended --> Starting: Opt-in mới
```

## DIA-30 · Vòng đời đồng bộ

AS-IS · D04 · Digital Twin hook.

```mermaid
stateDiagram-v2
[*] --> Loading
Loading --> Unseeded: Catalog trống
Loading --> InvalidMapping: Mismatch
Loading --> Connected: Verified và WS up
Loading --> Unavailable: REST lỗi
Connected --> Stale: Mất WS
Stale --> Loading: Retry / reconnect
Unseeded --> Loading: Retry
InvalidMapping --> Loading: Retry
Unavailable --> Loading: Retry
```

## DIA-31 · Pipeline asset

AS-IS · D01/D04 · survey, Blender, registry và Viewer.

```mermaid
flowchart LR
S[Survey provisional và quyền] --> B[Blender R5 Compact]
B --> G[Frozen GLB và manifest]
G --> R[Hash lock và Room Package]
R --> O[Onboard Catalog synthetic]
R --> V[Viewer verify trước parse]
O --> V
```

## DIA-32 · Sitemap và layout Viewer

AS-IS · D07 · AppShell, Viewer và Admin.

```mermaid
flowchart TD
A[AppShell] --> Home[Home] & Spaces[Spaces] & Admin[Admin]
Spaces --> V[P507 Viewer]
V --> Status[Toolbar và trạng thái]
V --> Canvas[Viewport hoặc fallback]
V --> Inspector[Danh sách, inspector hoặc drawer]
Admin --> Login[Login hoặc tabs có quyền]
```

## DIA-33 · Visitor P507 và Feedback

TO-BE/BLOCKED · D02/D03 · FR-16 và FR-17.

```mermaid
flowchart TD
A[Owner và AIRC chốt policy] --> B{Đã duyệt consent và quyền?}
B -->|Chờ| C[Giữ session và feedback bị khóa]
B -->|Đã duyệt| D[Thiết kế contract và phép thử riêng]
D --> E[Kiểm proof, retention, deletion và export]
```

## Xuất cho luận văn

Chạy công cụ render theo hướng dẫn trong [bản đồ tài liệu](../README.md). Chọn SVG để giữ text và đường nét khi phóng to. Có thể in từng SVG từ trình duyệt thành PDF theo khổ trang cần dùng. Khi trích biểu đồ TO-BE, giữ nguyên trạng thái trong chú thích.
