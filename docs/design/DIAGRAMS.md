# Biểu đồ hệ thống

**Phiên bản 1.1 · 01/12/2026 · Tích hợp qua PR #39** · [Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

Biểu đồ đọc cùng [D03](../analysis/D03-USE-CASES.md), [D04](D04-SDD.md), [D05](D05-DATABASE.md), [D06](D06-INTERFACES.md) và [D07](../ui-ux/D07-INTERACTION.md). Use Case và Activity dùng PlantUML. Các dạng khác dùng Mermaid theo mục đích trong danh mục. Bảng dữ liệu D05 xác định field và constraint đầy đủ. Các node chỉ nêu trách nhiệm chính trong từng góc nhìn.

## Bảng biểu đồ

| ID | Mục đích | Trạng thái | Nguồn |
| --- | --- | --- | --- |
| DIA-01 | Context hệ thống | AS-IS | D01/D04 · phạm vi actor và môi trường local |
| DIA-02 | Container kiểu C4 | AS-IS | D04 · web, API, PostgreSQL, tài nguyên |
| DIA-03 | Use case tổng thể | AS-IS | D03 · mục tiêu AS-IS tổng thể |
| DIA-04 | Use case khách tham quan | AS-IS | D03 · UC-01–07, UC-13–15, UC-20 |
| DIA-05 | Use case Digital Twin | AS-IS | D03 · UC-05, UC-10–12, UC-21 |
| DIA-06 | Use case Admin | AS-IS | D03 · UC-08 đến UC-11, UC-18 |
| DIA-07 | Hoạt động mở phòng và asset fallback | AS-IS | D03 · UC-01, UC-03, UC-07 |
| DIA-08 | Hoạt động tương tác ghế | AS-IS | D03 · UC-04 |
| DIA-09 | Thành phần frontend | AS-IS | D04 · router, feature và runtime |
| DIA-10 | Thành phần backend | AS-IS | D04 · factory và Modular Monolith |
| DIA-11 | Domain model | AS-IS | D03/D05 · identity, observation và phiên |
| DIA-12 | Class diagram tương tác phòng | AS-IS | D04 · runtime/p507/navigation.ts và chairs.ts |
| DIA-13 | Triển khai local và preview | AS-IS | D04/D09 · địa chỉ loopback |
| DIA-14 | ERD vật lý tổng quan | AS-IS | D05 · PostgreSQL 18, head 0011 |
| DIA-15 | Startup và readiness | AS-IS | D04/D06 · factory và status router |
| DIA-16 | Room Package onboarding | AS-IS | D06 · registry và p507_cli |
| DIA-17 | Vòng đời tải và xác minh GLB | AS-IS | D04 · load.ts và roomAsset.ts |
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
| DIA-33 | Consent và capability Visitor | AS-IS local | D02/D03 · FR-16 và FR-17 |
| DIA-34 | ERD Room Package và Visitor | AS-IS local | D05 · FK ghép, lượt ghé và event |
| DIA-35 | ERD Questions và Feedback | AS-IS local | D05 · intent, nội dung và câu trả lời |

## DIA-01 · Context hệ thống

AS-IS · C4 Context · D01/D04. Actor là vai trò bên ngoài. Node hệ thống ghi mục đích; mũi tên mô tả hướng tương tác. Nguồn khảo sát và runtime XR nằm ngoài hệ thống.

```mermaid
flowchart TD
Guest[Khách] -->|Tham quan và đọc thông tin| Twin[AIRC WebXR local]
Operator[Operator] -->|Vận hành Catalog và báo cáo| Twin
Maintainer[Maintainer] -->|Onboard bundle synthetic| Twin
Twin -->|Kiểm capability và kích hoạt mode| BrowserXR[Browser XR runtime]
AIRC[AIRC / chủ dữ liệu] -. Quyền và nguồn khảo sát .-> Maintainer
```

## DIA-02 · Container kiểu C4

AS-IS · C4 Container · D04. Hình chữ nhật là phần mềm, hình trụ là data store, khung là AIRC WebXR, mũi tên chỉ chiều dùng giao diện. Vite phục vụ SPA/asset và proxy API trong topology local.

```mermaid
flowchart TD
U["Khách / Operator"]
subgraph T["AIRC WebXR local"]
  B["Web SPA · React/Three.js<br/>Viewer và Admin"]
  V["Vite DEV hoặc preview<br/>Static và reverse proxy"]
  A["API · FastAPI<br/>Modular Monolith"]
  P[("PostgreSQL<br/>Catalog, state, hai nhóm phiên")]
  B -->|HTTP và WebSocket cùng origin| V
  V -->|Proxy HTTP và WS loopback| A
  A -->|SQL qua SQLAlchemy| P
end
U -->|Dùng trình duyệt| B
V -->|Đọc GLB và manifest đã khóa| F[("R5 filesystem owner-local")]
```

## DIA-03 · Use case tổng thể

AS-IS · UML Use Case · D03. Vai trò ngoài khung truy cập các mục tiêu trong phạm vi local. Các đường liền biểu diễn association. Hình tổng thể chọn các mục tiêu đại diện, chi tiết ở DIA-04–06.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
title Use Case tổng thể
actor "Khách" as A5
actor "Người thử fixture" as A6
actor "Operator" as A7
actor "Maintainer" as A8
rectangle "AIRC WebXR local" {
  usecase "UC-01 · Mở P507" as U01
  usecase "UC-05 · Đọc trạng thái public" as U05
  usecase "UC-06 · Trải nghiệm AR/VR" as U06
  usecase "UC-16 · Lưu phiên khách AIRC" as U16
  usecase "UC-17 · Câu hỏi và đánh giá" as U17
  usecase "UC-13 · Bắt đầu phiên synthetic" as U13
  usecase "UC-20 · Dừng hoặc xóa phiên" as U20
  usecase "UC-08 · Xác thực phiên" as U08
  usecase "UC-09 · Quản lý Catalog" as U09
  usecase "UC-10 · Ghi quan sát private" as U10
  usecase "UC-18 · Báo cáo và export" as U18
  usecase "UC-19 · Onboard Room Package" as U19
}
A5 -- U01
A5 -- U05
A5 -- U06
A5 -- U16
A5 -- U17
A6 -- U13
A6 -- U20
A7 -- U08
A7 -- U09
A7 -- U10
A7 -- U18
A8 -- U19
@enduml
```

## DIA-04 · Use case khách tham quan

AS-IS · UML Use Case · D03. Người thử fixture có cổng DEV riêng. Association thể hiện quyền tương tác theo vai trò.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
title Tham quan và fixture M4
actor "Khách" as A5
actor "Người thử fixture" as A6
rectangle "AIRC WebXR local" {
  usecase "UC-01 · Mở P507" as U01
  usecase "UC-02 · Điều hướng" as U02
  usecase "UC-03 · Xem vật thể" as U03
  usecase "UC-04 · Tương tác ghế" as U04
  usecase "UC-05 · Đọc trạng thái public" as U05
  usecase "UC-06 · Trải nghiệm AR/VR" as U06
  usecase "UC-16 · Lưu phiên khách AIRC" as U16
  usecase "UC-17 · Câu hỏi và đánh giá" as U17
  usecase "UC-07 · Phục hồi asset" as U07
  usecase "UC-13 · Bắt đầu phiên synthetic" as U13
  usecase "UC-14 · Khôi phục phiên" as U14
  usecase "UC-15 · Đồng bộ hàng đợi" as U15
  usecase "UC-20 · Dừng hoặc xóa phiên" as U20
}
A5 -- U01
A5 -- U02
A5 -- U03
A5 -- U04
A5 -- U05
A5 -- U06
A5 -- U16
A5 -- U17
A5 -- U07
A6 -- U13
A6 -- U14
A6 -- U15
A6 -- U20
@enduml
```

## DIA-05 · Use case Digital Twin

AS-IS · UML Use Case · D03. Khách đọc dữ liệu công khai. Operator đọc lịch sử và ghi private. Maintainer thực hiện công bố synthetic đã được giới hạn qua CLI. Đường liền là association.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
title Digital Twin
actor "Khách" as A5
actor "Operator" as A6
actor "Maintainer" as A7
rectangle "AIRC WebXR local" {
  usecase "UC-05 · Đọc trạng thái public" as U05
  usecase "UC-11 · Đọc lịch sử" as U11
  usecase "UC-12 · Phục hồi đồng bộ" as U12
  usecase "UC-10 · Ghi quan sát private" as U10
  usecase "UC-21 · Công bố quan sát synthetic qua CLI" as U21
}
A5 -- U05
A5 -- U11
A5 -- U12
A6 -- U10
A6 -- U11
A6 -- U12
A7 -- U21
@enduml
```

## DIA-06 · Use case Admin

AS-IS · UML Use Case · D03. Phiên hợp lệ là điều kiện trước của các nghiệp vụ bảo vệ. Association nối Operator với từng mục tiêu.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
title Vận hành Admin
actor "Operator" as A5
rectangle "AIRC WebXR local" {
  usecase "UC-08 · Xác thực phiên" as U08
  usecase "UC-09 · Quản lý Catalog" as U09
  usecase "UC-10 · Ghi quan sát private" as U10
  usecase "UC-11 · Đọc lịch sử" as U11
  usecase "UC-12 · Phục hồi đồng bộ" as U12
  usecase "UC-18 · Báo cáo và export" as U18
}
A5 -- U08
A5 -- U09
A5 -- U10
A5 -- U11
A5 -- U12
A5 -- U18
@enduml
```

## DIA-07 · Hoạt động mở phòng và asset fallback

AS-IS · UML Activity · UC-01, UC-07. Swimlane phân trách nhiệm. Nhãn trên nhánh ghi điều kiện kiểm trước khi tiếp tục.

```plantuml
@startuml
skinparam defaultFontName Arial
title Mở P507 và phục hồi asset
|Khách|
start
:Mở Spaces;
:Chọn phòng;
|Web|
if (P507 sẵn sàng?) then (P507)
  :Mở Viewer;
  repeat
    :Kiểm manifest và GLB;
    if (Bundle hợp lệ?) then (có)
      :Hiện canvas và danh sách;
      stop
    else (thiếu hoặc sai)
      :Hiện thông báo và danh sách;
    endif
    |Khách|
  repeat while (Chọn thử lại?) is (có) not (rời hoặc dùng danh sách)
else (chưa khảo sát)
  :Hiện lý do khóa phòng;
endif
stop
@enduml
```

## DIA-08 · Hoạt động tương tác ghế

AS-IS · UML Activity · UC-04. Quyết định kiểm trạng thái và collider. Khi bị chặn, runtime giữ pose và occupancy trước thao tác.

```plantuml
@startuml
skinparam defaultFontName Arial
title Chu trình tương tác ghế
|Khách|
start
:Chọn ghế và yêu cầu kéo;
|Runtime|
if (Ghế cất và quỹ đạo trống?) then (có)
  :Kéo và cập nhật collider;
  |Khách|
  :Yêu cầu ngồi;
  |Runtime|
  if (Chế độ và vị trí cho phép?) then (có)
    :Đặt trạng thái occupied;
    |Khách|
    :Yêu cầu đứng;
    |Runtime|
    :Về trạng thái đã kéo;
    |Khách|
    :Yêu cầu cất;
    |Runtime|
    if (Quỹ đạo cất trống?) then (có)
      :Cất và cập nhật collider;
    else (bị cản)
      :Giữ vị trí đã kéo;
    endif
  else (không)
    :Giữ vị trí đã kéo;
  endif
else (không)
  :Giữ trạng thái và báo lý do;
endif
stop
@enduml
```

## DIA-09 · Thành phần frontend

AS-IS · D04 · router, feature và runtime.

```mermaid
flowchart LR
App[App và AppShell] --> UI[Pages]
UI --> Feature[Catalog / Digital Twin / Admin]
UI --> Stage[Viewer dùng chung]
Stage --> Context[Room Context và Room Package]
Stage --> P507[Adapter P507 R5]
P507 --> Special[Ghế và WebXR]
Feature --> Transport[REST client / WS]
Stage --> Asset[Package và asset lifecycle]
Stage --> Input[Điều hướng desktop / raycast]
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

AS-IS · UML Class Diagram · D04. Ba class và kiểu Collider có thật. 1 đến nhiều là cấu trúc đối tượng runtime. Các entry React gọi class qua hàm và hook.

```mermaid
classDiagram
class Navigation {
  +move(a, delta)
}
class InputState {
  +keys
}
class ChairRoom {
  +entries
  +actions(id, mode)
  +tick(dt)
}
class Collider {
  <<type>>
  +id
  +polygon
}
Navigation "1" --> "0..*" Collider : kiểm quỹ đạo
```

## DIA-13 · Triển khai local và preview

AS-IS · D04/D09. Phạm vi là máy demo Windows. Các mũi tên qua loopback dùng cổng thực tế được cấu hình. R5 served đặt trong thư mục owner-local có kiểm bundle.

```mermaid
flowchart TD
C[Chrome trên máy demo] -->|127.0.0.1:4173| W[Vite preview p507-local]
W -->|127.0.0.1:8000 hoặc cổng riêng| A[FastAPI / Uvicorn]
A -->|DB loopback| P[(PostgreSQL disposable)]
W --> B[R5 served owner-local]
C -. DEV và fixture riêng .-> V[Vite DEV 5173]
V -->|Cùng API loopback| A
V -->|Bundle trong profile DEV| B
```

## DIA-14 · ERD vật lý

AS-IS · ERD vật lý tổng quan · D05 và PostgreSQL 18, Alembic head 0011. Vòng tròn biểu thị tùy chọn, vạch đơn biểu thị một, chân quạ biểu thị nhiều. DIA-34 và DIA-35 phóng chi tiết các quan hệ mới.

```mermaid
erDiagram
direction LR
rooms ||--o{ objects : room_id
rooms ||--o{ room_package_revisions : room_id
room_package_revisions ||--o{ room_package_objects : "room_id + revision"
objects ||--o{ room_package_objects : "object_id + room_id"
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
visitor_sessions ||--o{ visitor_events : "session_id + schema_version"
visitor_sessions ||--o{ visitor_room_visits : "session_id + schema_version"
room_package_revisions ||--o{ visitor_room_visits : "room_id + package_revision"
visitor_room_visits |o--o{ visitor_events : "room_visit + session + room + revision"
submission_intents ||--o| visitor_questions : identity
submission_intents ||--o| feedback_submissions : identity
feedback_submissions ||--|{ feedback_answers : answers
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

AS-IS · D06 · registry, CLI synthetic và adapter P507 R5.

```mermaid
sequenceDiagram
participant M as Maintainer
participant R as Registry
participant C as CLI Room Package
participant D as PostgreSQL
M->>R: Verify descriptor và bundle
R-->>M: Hash/identity hợp lệ
M->>C: Onboard đúng DB và revision
C->>D: Xác nhận DB, mở transaction và seed Catalog
C->>R: Kiểm descriptor, bundle và lock riêng của P507
alt Mapping Catalog khớp package
C->>D: Register projection và đổi lifecycle nếu operator yêu cầu
D-->>C: Commit
C-->>M: Receipt
else Mismatch
D-->>C: Rollback
end
```

## DIA-17 · Vòng đời tải và xác minh GLB

AS-IS · State machine · D04, UC-07. P507 áp Visual Alignment sau khi kiểm tra geometry gốc. Viewer dùng mesh, layout và collider đã căn chỉnh khi chuyển sang Ready. Giữ DIA-17 khi chuyển từ sequence sang vòng đời asset. Hủy tác vụ và teardown chuyển về kết thúc vòng đời.

```mermaid
stateDiagram-v2
[*] --> Loading: Mở Viewer
Loading --> Verifying: Đã nhận GLB và manifest
Loading --> Unavailable: Mạng lỗi hoặc timeout
Verifying --> Parsing: Hash, size và contract đúng
Verifying --> Unavailable: Sai hash hoặc manifest
Parsing --> Aligned: Identity và bounds hợp lệ
Aligned --> Ready: Mesh và layout runtime sẵn sàng
Parsing --> Unavailable: Parse hoặc scene lỗi
Unavailable --> Loading: Retry
Ready --> Unavailable: Context mất
Unavailable --> Loading: Context phục hồi
Ready --> [*]: Rời route và dispose
Loading --> [*]: Rời route và abort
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
participant V as Viewer và Replica
C->>D: Ghi current, history, cursor và outbox
D-->>C: Commit
X->>D: Claim outbox đã commit
X-)W: Đánh thức subscriber
X->>D: Ghi trạng thái dispatch
W->>D: Durable replay và kiểm visibility
W-)V: state.updated
V->>V: Áp delta vào Replica đã kiểm mapping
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
W-)V: Start / chunks / end
W->>D: Replay durable cursor
W-)V: Delta hoặc resync required
opt Gap hoặc disconnect
Note over V: STALE và giữ snapshot trước
V->>W: Reconnect theo room UUID
W-)V: Snapshot mới và trạng thái CONNECTED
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
Active --> Idle: DELETE thành công, proof thu hồi
TerminalPending --> Idle: DELETE thành công
Ended --> Idle: DELETE thành công
```

## DIA-30 · Vòng đời đồng bộ

AS-IS · D04 · Digital Twin hook.

```mermaid
stateDiagram-v2
[*] --> Loading
Loading --> Unseeded: Catalog trống
Loading --> InvalidMapping: Mismatch
Loading --> Connecting: Catalog verified
Loading --> Unavailable: REST lỗi
Connected --> Stale: Mất WS
Stale --> Connecting: Auto retry qua WS
Connecting --> Synchronizing: Socket mở, nhận snapshot
Synchronizing --> Connected: Snapshot hoàn tất
Synchronizing --> Stale: Timeout hoặc frame lỗi
Stale --> Loading: Reload Catalog thủ công
Unseeded --> Loading: Retry
InvalidMapping --> Loading: Retry
Unavailable --> Loading: Retry
```

## DIA-31 · Pipeline asset

AS-IS · Pipeline R5 · D01/D04. Các bước dùng đầu vào hiện có cho P507, từ dữ liệu do người dùng cung cấp đến mapping và Viewer. Phòng mới cần survey, quyền, kiểm asset riêng và tích hợp được duyệt.

```mermaid
flowchart TD
A["Khảo sát P507 · provisional"] --> B["Blender · bố trí R5"]
B --> C["Export GLB và manifest"]
C --> D["Kiểm hình học, byte size và SHA-256"]
D --> E["Room Package · descriptor và revision"]
E --> F["Catalog · đối chiếu 150 mapping"]
F --> G["Viewer · verify trước khi tải"]
```

## DIA-32 · Sitemap và layout Viewer

AS-IS · D07 · AppShell, Viewer và Admin.

```mermaid
flowchart TD
A[AppShell] --> Home[Home] & Spaces[Spaces] & Admin[Admin]
Spaces --> V[Viewer dùng chung]
V --> Status[Toolbar và trạng thái]
V --> Canvas[Viewport hoặc fallback]
V --> Inspector[Danh sách, inspector hoặc drawer]
Admin --> Login[Login hoặc tabs có quyền]
```

## DIA-33 · Consent và capability Visitor

AS-IS · local/synthetic · D02/D03. Quyền thu thập thật xử lý qua Visitor Policy.

```mermaid
flowchart TD
A[Viewer có thể tham quan tự do] --> B{Backend bật capability local?}
B -->|Tắt hoặc thiếu mapping| C[Giữ luồng chỉ tham quan]
B -->|Bật| D{Khách chọn đồng thuận riêng}
D -->|Ghi phiên| E[Intent và Room Visit]
D -->|Câu hỏi| F[Intent và câu hỏi]
D -->|Đánh giá| G[Intent và bảng điểm]
```

## DIA-34 · ERD Room Package và Visitor

AS-IS · D05 · Partial unique giới hạn một revision active mỗi phòng/profile và một lượt ghé active mỗi phiên. Quan hệ Room Visit đến revision giữ Context lịch sử.

```mermaid
erDiagram
direction TB
rooms ||--o{ room_package_revisions : room_id
room_package_revisions ||--o{ room_package_objects : "room_id + revision"
objects ||--o{ room_package_objects : "object_id + room_id"
room_package_revisions ||--o{ visitor_room_visits : "room_id + package_revision"
visitor_sessions ||--o{ visitor_room_visits : "session_id + schema_version"
visitor_sessions ||--o{ visitor_events : "session_id + schema_version"
visitor_room_visits |o--o{ visitor_room_visits : "previous_visit_id + session_id"
visitor_room_visits |o--o{ visitor_events : "room_visit_id + session_id + catalog_room_id + package_revision"
room_package_objects |o--o{ visitor_events : "catalog_room_id + package_revision + catalog_object_id"
room_package_revisions {
  uuid room_id PK,FK
  varchar revision PK
  varchar profile
  boolean active
}
room_package_objects {
  uuid room_id PK,FK
  varchar revision PK,FK
  uuid object_id PK,FK
  varchar logical_id
}
visitor_room_visits {
  uuid id PK
  uuid session_id FK
  uuid previous_visit_id FK
  uuid room_id FK
  varchar package_revision FK
  timestamp left_at
}
visitor_events {
  uuid id PK
  uuid session_id FK
  uuid room_visit_id FK
  int ordinal
  int schema_version FK
}
```

## DIA-35 · ERD Questions và Feedback

AS-IS · D05 · Intent dùng kind để phân biệt entity. Một Feedback hợp lệ có đúng một answer hài lòng chung, được PostgreSQL kiểm lúc commit.

```mermaid
erDiagram
direction TB
submission_intents ||--o| visitor_questions : "id + kind"
submission_intents ||--o| feedback_submissions : "id + kind"
room_package_revisions |o--o{ visitor_questions : "room_id + package_revision"
room_package_objects |o--o{ visitor_questions : "room_id + package_revision + object_id"
room_package_revisions |o--o{ feedback_submissions : "room_id + package_revision"
admin_accounts |o--o{ visitor_questions : operator_id
feedback_submissions ||--|{ feedback_answers : feedback_id
feedback_answers ||--o| feedback_submissions : "id + overall_criterion (deferred)"
submission_intents {
  uuid id PK
  varchar kind
  timestamp deleted_at
}
visitor_questions {
  uuid id PK,FK
  uuid room_id FK
  uuid object_id FK
  varchar status
  bigint revision
}
feedback_submissions {
  uuid id PK,FK
  uuid room_id FK
  varchar questionnaire_version
  varchar overall_criterion FK
}
feedback_answers {
  uuid feedback_id PK,FK
  varchar criterion PK
  smallint rating
}
```

## Xuất cho luận văn

Chạy công cụ render theo hướng dẫn trong [bản đồ tài liệu](../README.md). Chọn SVG để giữ text và đường nét khi phóng to. Có thể in từng SVG từ trình duyệt thành PDF theo khổ trang cần dùng. Khi trích biểu đồ TO-BE, giữ nguyên trạng thái trong chú thích.
