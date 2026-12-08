# Biểu đồ hệ thống

**Ấn bản 1.8 · 08/12/2026 · IN_REVIEW**

Biểu đồ đọc cùng [D03](../analysis/D03-USE-CASES.md), [D04](D04-SDD.md), [D05](D05-DATABASE.md), [D06](D06-INTERFACES.md) và [D07](../ui-ux/D07-INTERACTION.md). Use Case và Activity dùng PlantUML. Các dạng khác dùng Mermaid theo mục đích trong danh mục. Bảng dữ liệu D05 xác định field và constraint đầy đủ. Các node chỉ nêu trách nhiệm chính trong từng góc nhìn.

## Bảng biểu đồ

| ID | Mục đích | Trạng thái | Nguồn |
| --- | --- | --- | --- |
| DIA-01 | Context hệ thống | AS-IS | D01/D04 · phạm vi actor và môi trường local |
| DIA-02 | Các thành phần triển khai và đường trao đổi | AS-IS | D04 · web, API, PostgreSQL, tài nguyên |
| DIA-03 | Vai trò và chức năng chính | AS-IS | D03 · mục tiêu AS-IS tổng thể |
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
| DIA-14 | Lược đồ quan hệ chính | AS-IS | D05 · PostgreSQL 18, head 0011 |
| DIA-15 | Startup và readiness | AS-IS | D04/D06 · factory và status router |
| DIA-16 | Room Package onboarding | AS-IS | D06 · registry và p507_cli |
| DIA-17 | Vòng đời tải và xác minh GLB | AS-IS | D04 · load.ts và roomAsset.ts |
| DIA-18 | Ánh xạ giữa cảnh và danh mục | AS-IS | D04 · adapter và Digital Twin hook |
| DIA-19 | Chọn đối tượng và hiển thị thông tin | AS-IS | D03 · UC-03 |
| DIA-20 | Admin authentication | AS-IS | D06 · admin_auth |
| DIA-21 | Lưu quan sát theo phiên bản | AS-IS | D05/D06 · State service và Admin |
| DIA-22 | Công bố quan sát và chuyển thông báo | AS-IS | D04/D06 · CLI, transaction và outbox |
| DIA-23 | Snapshot, delta và reconnect | AS-IS | D06 · protocol 2 |
| DIA-24 | Bắt đầu phiên mẫu có đồng thuận | AS-IS | D03/D06 · synthetic Visitor |
| DIA-25 | Gửi lại các sự kiện chưa được xác nhận | AS-IS | D03/D06 · visitor session client |
| DIA-26 | Đọc và khôi phục phiên sau khi tải lại | AS-IS | D03 · UC-14 |
| DIA-27 | Báo cáo và export | AS-IS | D06 · visitor_reports |
| DIA-28 | Vòng đời XR | AS-IS | D04 · runtime session |
| DIA-29 | Vòng đời Visitor synthetic | AS-IS | D03 · UC-13 đến UC-15 |
| DIA-30 | Vòng đời đồng bộ | AS-IS | D04 · Digital Twin hook |
| DIA-31 | Từ khảo sát đến mô hình trình duyệt | AS-IS | D01/D04 · survey, Blender, registry và Viewer |
| DIA-32 | Cấu trúc trang và khu vực tham quan | AS-IS | D07 · AppShell, Viewer và Admin |
| DIA-33 | Đồng thuận khi dùng chức năng dành cho khách | AS-IS local | D02/D03 · FR-16 và FR-17 |
| DIA-34 | Gói phòng và định danh đối tượng | AS-IS local | D05 · FK ghép, lượt ghé và event |
| DIA-35 | Lượt gửi câu hỏi và đánh giá | AS-IS local | D05 · intent, nội dung và câu trả lời |
| DIA-36 | Quản lý danh mục và gói phòng | Hiện hành · Use Case | D03 · UC-09, UC-19 |
| DIA-37 | Ghi phiên tham quan và báo cáo | Hiện hành · Use Case | D03 · UC-16, UC-18 |
| DIA-38 | Gửi và xử lý câu hỏi hoặc đánh giá | Hiện hành · Use Case | D03 · UC-17 |
| DIA-39 | Các nhóm quan sát trong khảo sát P507 | AS-IS | D01 · Phân nhóm theo mô tả trong đặc tả khảo sát P507. Hình dùng để nhận biết khu vực, không thay bản đo hoặc bản vẽ theo tỷ lệ. |
| DIA-40 | Quan hệ của phòng, đối tượng và trạng thái | AS-IS | D05 · Khóa phòng và khóa đích được kiểm riêng. Lịch sử và hàng phát tin giữ liên kết với bản ghi nguồn. |
| DIA-41 | Tài khoản, danh mục riêng và phiên bắt đầu | AS-IS | D05 · Các nhóm bảng phụ trợ được tách khỏi thông tin tham quan. Bảng alembic_version lưu dấu phiên bản lược đồ và đứng riêng trong từ điển. |
| DIA-42 | Phiên, lượt ghé và sự kiện tham quan | AS-IS | D05 · Khóa ghép gắn sự kiện với lượt ghé, phiên, phòng và phiên bản đúng. Khóa lượt ghé trước theo cùng phiên. |
| DIA-43 | Phạm vi phòng và quyền xử lý lượt gửi | AS-IS | D05 · Câu hỏi có thể gắn với đối tượng của một phiên bản gói. Quản trị viên phụ trách được gắn trên bản ghi câu hỏi. |
| DIA-44 | Ranh giới triển khai Guest Preview | AS-IS | D04/D09 · đường truy cập của khách và cấu hình quản trị cục bộ |

| DIA-45 | Quản lý đối tượng và bố trí | TO-BE | D03 · actor, quyền và nghiệp vụ |
| DIA-46 | Vòng phản hồi có người tham gia | TO-BE | D03 · quan sát, đối chiếu và ghi nhận |
| DIA-47 | Cảnh nền và lớp đối tượng động | TO-BE | D04 · một runtime và phạm vi dữ liệu |
| DIA-48 | Định danh và revision bố trí | TO-BE | D05 · liên kết dữ liệu bổ sung |
| DIA-49 | Kích hoạt và đồng bộ revision | TO-BE | D06 · transaction và refresh |
| DIA-50 | Wireframe khu vực bố trí đối tượng | TO-BE | D07 · bản thiết kế tương tác |

| DIA-51 | Wireframe danh mục và xác minh | TO-BE | D07 · bộ lọc, form và nguồn |
| DIA-52 | Wireframe thư viện, tải lên và preview | TO-BE | D07 · thư viện GLB, nguồn và validation |
| DIA-53 | Wireframe Viewer theo quyền | TO-BE | D07 · Scene và Information Panel |

## DIA-01 · Context hệ thống

Khách dùng trình duyệt để tham quan. Quản trị viên duy trì thông tin, còn người bảo trì đưa gói phòng đã kiểm tra vào sử dụng.

```mermaid
flowchart TD
Guest[Khách] -->|Tham quan và đọc thông tin| Twin[AIRC WebXR local]
Operator[Operator] -->|Vận hành Catalog và báo cáo| Twin
Maintainer[Maintainer] -->|Onboard bundle synthetic| Twin
Twin -->|Kiểm capability và kích hoạt mode| BrowserXR[Browser XR runtime]
AIRC[AIRC / chủ dữ liệu] -. Quyền và nguồn khảo sát .-> Maintainer
```

## DIA-02 · Các thành phần triển khai và đường trao đổi

Khách và quản trị viên dùng cùng ứng dụng web. Cổng cục bộ chuyển tiếp HTTP và WebSocket đến FastAPI và phục vụ tệp mô hình đã kiểm. API truy vấn và ghi dữ liệu trên PostgreSQL.

```mermaid
flowchart LR
U["Khách và<br/>quản trị viên"] --> B["Ứng dụng web<br/>React và Three.js"]
subgraph T["Ứng dụng AIRC trên máy trình diễn"]
direction TB
B --> V["Cổng web<br/>Vite hoặc bản trình diễn"]
V --> A["FastAPI<br/>các mô-đun nghiệp vụ"]
V -->|"Đọc tệp đã khóa"| F[("Mô hình R5<br/>GLB và tệp mô tả")]
A --> P[("PostgreSQL<br/>danh mục, trạng thái và phiên")]
end
```

## DIA-03 · Vai trò và chức năng chính

Sơ đồ nhóm chức năng sản phẩm theo khách hoặc quản trị viên. Người kiểm thử và người bảo trì có nhiệm vụ riêng. Các sơ đồ nhóm bên dưới ghi mã từng nghiệp vụ.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 18
actor "Khách" as Guest
actor "Quản trị viên" as Admin
actor "Người kiểm thử" as Tester
actor "Người bảo trì" as Maintainer
rectangle "AIRC WebXR" {
  usecase "Tham quan và\ntra cứu đối tượng" as View
  usecase "Ghi phiên, hỏi\nvà đánh giá" as Visit
  usecase "Quản lý danh mục\nvà tình trạng" as Edit
  usecase "Xử lý câu hỏi\nvà xem báo cáo" as Report
  usecase "Kiểm chứng phiên mẫu" as Test
  usecase "Kích hoạt gói phòng\nvà công bố dữ liệu mẫu" as Maintain
}
Guest -- View
Guest -- Visit
Admin -- Edit
Admin -- Report
Tester -- Test
Maintainer -- Maintain
@enduml
```

## DIA-04 · Use case khách tham quan

Khách mở phòng, thao tác trong cảnh và chủ động chọn chức năng ghi phiên hoặc phản hồi khi được bật.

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

Khách chỉ đọc thông tin công khai. Quyền ghi riêng và công bố quan sát mẫu thuộc các vai trò khác nhau.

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

Quản trị viên phải có phiên đăng nhập để thao tác với danh mục, tình trạng, lịch sử và báo cáo.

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

Luồng bắt đầu từ danh mục phòng. Nếu tệp mô hình không hợp lệ, hệ thống giữ danh sách và cho thử lại.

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

Trước khi di chuyển ghế, hệ thống kiểm trạng thái ghế và vùng trống. Thao tác ngồi, đứng dậy và cất có điều kiện riêng.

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

Giao diện và bộ dựng cảnh có vòng đời riêng. Các bộ phận lấy ngữ cảnh phòng và dữ liệu theo định danh đã đối chiếu.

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

Các mô-đun dùng chung máy chủ và cơ sở dữ liệu. Bộ phát thông báo phụ trách đưa bản ghi đã lưu tới các kết nối phù hợp.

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

Phòng, đối tượng và quan sát gắn với danh mục. Phiên và sự kiện ghi nhận hành vi theo phạm vi riêng.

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

Bộ điều hướng, trạng thái đầu vào và mô hình ghế chịu trách nhiệm cho các quyết định di chuyển và tương tác.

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

Trên máy trình diễn, trình duyệt và dịch vụ kết nối qua địa chỉ cục bộ. Tệp mô hình được phục vụ theo cấu hình đã kiểm tra.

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

## DIA-14 · Lược đồ quan hệ chính

Mỗi đường tóm tắt một nhóm liên kết. Các hình chi tiết sau đó và từ điển dữ liệu ghi tên trường, khóa ghép và bội số.

```mermaid
flowchart LR
R["Phòng"]
O["Đối tượng"]
S["Trạng thái và lịch sử"]
P["Phiên bản gói và ánh xạ"]
V["Phiên, lượt ghé và sự kiện"]
Q["Lượt gửi, câu hỏi và đánh giá"]
A["Tài khoản và nhật ký quản trị"]
R -->|"Chứa"| O
R -->|"Có phiên bản"| P
R -->|"Có trạng thái"| S
O -->|"Có thể được quan sát"| S
P -->|"Cố định phiên bản khi ghé"| V
P -->|"Xác định nơi gửi"| Q
A -->|"Có thể xử lý câu hỏi"| Q
```

## DIA-15 · Startup và readiness

Khi khởi động, máy chủ khởi tạo kết nối và trả trạng thái sẵn sàng để người vận hành biết khi nào có thể mở giao diện.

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

Gói phòng chỉ được ghi nhận sau khi tệp và định danh được đối chiếu. Kích hoạt chọn phiên bản sử dụng khi mở phòng.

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

Trình duyệt kiểm tra kích thước, mã băm, định danh và hình học. Cảnh P507 được căn chỉnh sau kiểm tra và mới chuyển sang sẵn sàng.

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

## DIA-18 · Ánh xạ giữa cảnh và danh mục

Trang tham quan tìm bản ghi danh mục theo các trang và kiểm tập định danh trước khi báo đối chiếu thành công.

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

## DIA-19 · Chọn đối tượng và hiển thị thông tin

Cả lựa chọn từ cảnh lẫn danh sách đều dẫn đến một mã đối tượng. Bảng thông tin dùng mã đó và giữ nguyên góc nhìn.

```mermaid
sequenceDiagram
participant U as Khách
participant S as Vùng cảnh 3D
participant V as Trang tham quan
participant M as Đối chiếu danh mục
U->>S: Chọn vật trong cảnh
S-->>V: Mã trong mô hình
U->>V: Hoặc chọn từ danh sách
V->>M: Tìm mã trong danh mục
M-->>V: Hồ sơ và mức xác minh
V-->>U: Hiện thông tin, giữ góc nhìn
```

## DIA-20 · Admin authentication

Đăng nhập cấp phiên. Các thao tác ghi sau đó cần đúng phiên, nguồn yêu cầu và mã chống giả mạo.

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

## DIA-21 · Lưu quan sát theo phiên bản

Khi ghi quan sát, máy chủ so sánh phiên bản, ghi trạng thái và lịch sử cùng lúc hoặc trả xung đột.

```mermaid
sequenceDiagram
participant O as Quản trị viên
participant S as Máy chủ
participant D as PostgreSQL
O->>S: Quan sát và phiên bản đang xem
S->>D: Khóa và đọc bản hiện hành
alt Phiên bản khớp
S->>D: Lưu trạng thái, lịch sử và tin riêng
D-->>O: Xác nhận đã lưu và phiên bản mới
else Phiên bản cũ
S-->>O: Báo xung đột, giữ bản nháp
end
```

## DIA-22 · Công bố quan sát và chuyển thông báo

Quan sát công khai chỉ tới khách sau khi hoàn tất giao dịch và bộ phát kiểm lại phạm vi xem.

```mermaid
sequenceDiagram
participant C as Công cụ bảo trì
participant D as PostgreSQL
participant X as Bộ phát tin
participant W as Kênh công khai
participant V as Trang tham quan
C->>D: Lưu quan sát, lịch sử và tin chờ
D-->>C: Xác nhận đã lưu
X->>D: Nhận tin đã lưu
X-)W: Báo có tin mới
X->>D: Ghi tình trạng phát tin
W->>D: Đọc tin đã lưu và kiểm phạm vi
W-)V: Gửi thông báo thay đổi
V->>V: Cập nhật đúng đối tượng đã xác minh
```

## DIA-23 · Snapshot, delta và reconnect

Giao diện nhận trạng thái đầy đủ trước các cập nhật kế tiếp. Khi thiếu bản tin, giao diện giữ bản gần nhất và đồng bộ lại.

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

## DIA-24 · Bắt đầu phiên mẫu có đồng thuận

Khách đồng ý trước khi trang chuẩn bị lần bắt đầu. Máy chủ tạo phiên và sự kiện bắt đầu trong cùng giao dịch.

```mermaid
sequenceDiagram
participant V as Trình duyệt thử
participant A as Máy chủ phiên
participant D as PostgreSQL
V->>A: Đồng ý và yêu cầu chuẩn bị
A-->>V: Cấp bằng chứng cho lần bắt đầu
V->>A: Gửi hoặc thử lại cùng mã
A->>D: Lưu phiên và sự kiện cùng giao dịch
A-->>V: Trả thông tin phiên và cookie
```

## DIA-25 · Gửi lại các sự kiện chưa được xác nhận

Trang giữ sự kiện đã tạo cho đến khi máy chủ xác nhận đúng mã. Gửi lại cùng mã tránh tạo bản ghi trùng.

```mermaid
sequenceDiagram
participant B as Trình duyệt
participant Q as Hàng chờ cục bộ
participant A as Máy chủ phiên
B->>Q: Giữ mã sự kiện trước khi gửi
B->>A: Gửi theo lô khi có mạng
alt Xác nhận hợp lệ
A-->>B: Trả mã đã lưu
B->>Q: Bỏ các mã đã xác nhận
else Mất mạng hoặc quá thời gian
B->>Q: Giữ mã và sự kiện kết thúc
B->>A: Gửi lại cùng mã
end
```

## DIA-26 · Đọc và khôi phục phiên sau khi tải lại

Khi tải lại, trang đối chiếu quyền và trạng thái máy chủ rồi giữ lại các sự kiện chưa được xác nhận.

```mermaid
sequenceDiagram
participant B as Trình duyệt
participant L as Bộ nhớ cục bộ
participant A as Máy chủ phiên
B->>L: Đọc thông tin phiên và hàng chờ
B->>A: Yêu cầu đọc phiên kèm quyền
alt Bằng chứng còn hiệu lực
A-->>B: Trả trạng thái đã lưu
B->>L: Ghép các mã còn chờ
else Không đủ quyền
A-->>B: 4xx
B->>B: Báo lỗi hoặc mời mở phiên mới
end
```

## DIA-27 · Báo cáo và export

Báo cáo có bộ lọc thời gian. Yêu cầu xuất kiểm quyền và giới hạn dữ liệu trước khi trả tệp.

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

Trình duyệt chỉ mở chế độ nhập vai sau thao tác của người dùng. Khi phiên kết thúc hoặc gặp lỗi, trang phục hồi chế độ web.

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

Sơ đồ trạng thái cho thấy cách phiên bắt đầu, khôi phục, kết thúc hoặc bị xóa khi người dùng có quyền.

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

Trang tham quan phân biệt chưa có danh mục, đã kết nối và dữ liệu cũ. Thử lại danh mục và nối lại luồng dữ liệu có mục đích khác nhau.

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

## DIA-31 · Từ khảo sát đến mô hình trình duyệt

Thông tin khảo sát được chuyển thành mô hình, kiểm định danh và ánh xạ với danh mục trước khi dùng trong trình duyệt.

```mermaid
flowchart TD
A["Khảo sát P507 với số đo sơ bộ"] --> B["Blender · bố trí R5"]
B --> C["Xuất GLB và tệp mô tả"]
C --> D["Kiểm hình học, kích thước tệp và mã băm"]
D --> E["Đăng ký gói phòng và bản sửa đổi"]
E --> F["Đối chiếu 150 ánh xạ danh mục"]
F --> G["Kiểm tra gói trước khi mở mô hình"]
```

## DIA-32 · Cấu trúc trang và khu vực tham quan

Khách đi từ trang chủ tới danh mục và trang tham quan. Quản trị viên có lối vào riêng yêu cầu xác thực.

```mermaid
flowchart TD
A[AppShell] --> Home[Home] & Spaces[Spaces] & Admin[Admin]
Spaces --> V[Viewer dùng chung]
V --> Status[Toolbar và trạng thái]
V --> Canvas[Viewport hoặc fallback]
V --> Inspector[Danh sách, inspector hoặc drawer]
Admin --> Login[Login hoặc tabs có quyền]
```

## DIA-33 · Đồng thuận khi dùng chức năng dành cho khách

Khách có thể tham quan tự do. Đồng thuận được hỏi riêng khi ghi phiên, gửi câu hỏi hoặc đánh giá.

```mermaid
flowchart TD
A[Viewer có thể tham quan tự do] --> B{Máy chủ cục bộ có bật chức năng dành cho khách?}
B -->|Tắt hoặc thiếu mapping| C[Giữ luồng chỉ tham quan]
B -->|Bật| D{Khách chọn đồng thuận riêng}
D -->|Ghi phiên| E[Intent và Room Visit]
D -->|Câu hỏi| F[Intent và câu hỏi]
D -->|Đánh giá| G[Xác nhận đồng thuận và mở biểu mẫu đánh giá]
```

## DIA-34 · Gói phòng và định danh đối tượng

Ràng buộc kép bảo đảm một mã mô hình trong phiên bản gói trỏ đến đối tượng của cùng phòng.

```mermaid
erDiagram
direction LR
rooms ||--o{ objects : room_id
rooms ||--o{ room_package_revisions : room_id
room_package_revisions ||--o{ room_package_objects : "room_id + revision"
objects ||--o{ room_package_objects : "object_id + room_id"
```

## DIA-35 · Lượt gửi câu hỏi và đánh giá

Một lượt gửi dùng khóa ghép định danh và loại. Khóa hoãn kiểm tra bảo đảm mục hài lòng chung đã có câu trả lời khi giao dịch hoàn tất.

```mermaid
erDiagram
direction LR
submission_intents ||--o| visitor_questions : "id + kind"
submission_intents ||--o| feedback_submissions : "id + kind"
feedback_submissions ||--|{ feedback_answers : feedback_id
feedback_answers ||--o| feedback_submissions : "id + overall_criterion (deferred)"
```

## DIA-36 · Quản lý danh mục và gói phòng

Quản trị viên sửa hồ sơ. Người bảo trì kiểm tra và kích hoạt gói để phòng hiển thị đúng danh mục.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
actor "Quản trị viên" as A0
actor "Người bảo trì" as A1
rectangle "AIRC WebXR" {
  usecase "UC-09 · Duy trì danh mục" as U0
  usecase "UC-19 · Kích hoạt gói phòng" as U1
}
A0 -- U0
A1 -- U1
@enduml
```

## DIA-37 · Ghi phiên tham quan và báo cáo

Khách chủ động bật ghi phiên trong bản trình diễn. Quản trị viên chỉ xem hoặc xuất theo quyền. Các chức năng thử riêng được đặc tả trong nhóm này.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
actor "Khách" as A0
actor "Quản trị viên" as A1
rectangle "AIRC WebXR" {
  usecase "UC-16 · Ghi phiên tham quan" as U0
  usecase "UC-18 · Đọc và xuất báo cáo" as U1
}
A0 -- U0
A1 -- U1
@enduml
```

## DIA-38 · Gửi và xử lý câu hỏi hoặc đánh giá

Khách gửi nội dung sau khi đồng ý. Quản trị viên tiếp nhận câu hỏi và cập nhật tình trạng xử lý theo quyền.

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
actor "Khách" as A0
actor "Quản trị viên" as A1
rectangle "AIRC WebXR" {
  usecase "UC-17 · Gửi câu hỏi hoặc đánh giá" as U0
}
A0 -- U0
A1 -- U0
@enduml
```

## Xuất cho luận văn

Chạy công cụ render theo hướng dẫn trong [bản đồ tài liệu](../README.md). Chọn SVG để giữ text và đường nét khi phóng to. Có thể in từng SVG từ trình duyệt thành PDF theo khổ trang cần dùng. Khi trích biểu đồ TO-BE, giữ nguyên trạng thái trong chú thích.

## DIA-39 · Các nhóm quan sát trong khảo sát P507

Phân nhóm theo mô tả trong đặc tả khảo sát P507. Hình dùng để nhận biết khu vực, không thay bản đo hoặc bản vẽ theo tỷ lệ.

```mermaid
flowchart LR
P["Phòng P507"]
P --> W["Khu làm việc<br/>Các cụm bàn, ghế, máy tính"]
P --> E["Khu nhận diện và lối vào<br/>Tường logo, TV và cây nước"]
P --> H["Khu sinh hoạt và phụ trợ<br/>Tủ lạnh, bảng trắng và kệ giày"]
P --> S["Bao che và trần<br/>Cửa sổ, rèm, đèn và máy chiếu"]
```

## DIA-40 · Quan hệ của phòng, đối tượng và trạng thái

Khóa phòng và khóa đích được kiểm riêng. Lịch sử và hàng phát tin giữ liên kết với bản ghi nguồn.

```mermaid
erDiagram
direction LR
rooms ||--o{ objects : room_id
rooms ||--o| room_state_cursors : room_id
rooms ||--o{ current_states : room_id
rooms |o--o{ current_states : target_room_id
objects |o--o{ current_states : "object_id + room_id"
current_states ||--o{ state_history : state_id
rooms ||--o{ outbox : room_id
```

## DIA-41 · Tài khoản, danh mục riêng và phiên bắt đầu

Các nhóm bảng phụ trợ được tách khỏi thông tin tham quan. Bảng alembic_version lưu dấu phiên bản lược đồ và đứng riêng trong từ điển.

```mermaid
erDiagram
direction LR
objects ||--o| admin_catalog : object_id
admin_accounts ||--o{ admin_sessions : account_id
admin_accounts |o--o{ admin_audit : account_id
visitor_sessions |o--o| visitor_start_attempts : session_id
```

## DIA-42 · Phiên, lượt ghé và sự kiện tham quan

Khóa ghép gắn sự kiện với lượt ghé, phiên, phòng và phiên bản đúng. Khóa lượt ghé trước theo cùng phiên.

```mermaid
erDiagram
direction LR
room_package_revisions ||--o{ visitor_room_visits : "room_id + package_revision"
visitor_sessions ||--o{ visitor_room_visits : "session_id + schema_version"
visitor_sessions ||--o{ visitor_events : "session_id + schema_version"
visitor_room_visits |o--o{ visitor_room_visits : "previous_visit_id + session_id"
visitor_room_visits |o--o{ visitor_events : "room_visit_id + session_id + catalog_room_id + package_revision"
room_package_objects |o--o{ visitor_events : "catalog_room_id + package_revision + catalog_object_id"
```

## DIA-43 · Phạm vi phòng và quyền xử lý lượt gửi

Câu hỏi có thể gắn với đối tượng của một phiên bản gói. Quản trị viên phụ trách được gắn trên bản ghi câu hỏi.

```mermaid
erDiagram
direction LR
room_package_revisions |o--o{ visitor_questions : "room_id + package_revision"
room_package_objects |o--o{ visitor_questions : "room_id + package_revision + object_id"
room_package_revisions |o--o{ feedback_submissions : "room_id + package_revision"
admin_accounts |o--o{ visitor_questions : operator_id
```


## DIA-44 · Ranh giới triển khai Guest Preview

Điện thoại chỉ thấy giao diện và dịch vụ đọc cùng origin HTTPS. Tiến trình Guest kiểm phạm vi trong giao dịch đọc trước khi trả dữ liệu. Cùng mã dịch vụ có thể chạy trong cấu hình quản trị cục bộ với quyền và cơ sở dữ liệu riêng.

```mermaid
flowchart TB
  phone["Điện thoại khách"] --> edge["Cổng HTTPS đã cấp quyền"]
  admin["Trình duyệt quản trị"] --> local["FastAPI local · quyền Admin"]
  subgraph guest["Guest Preview · loopback"]
    web["Frontend đã build"]
    api["API đọc cùng origin"]
    core["Mã dùng chung<br/>Catalog · State · Room Package"]
    api --> core
  end
  edge --> web
  edge --> api
  core --> model["Room Package P507"]
  core --> db[("PostgreSQL Guest riêng")]
  local --> localdb[("PostgreSQL local riêng")]
```

## DIA-45 · Quản lý đối tượng và bố trí

PlantUML mô tả các tác vụ trong Admin hiện hành theo thiết kế P507.
```plantuml
@startuml
left to right direction
actor "Người vận hành" as Admin
actor "Người được cấp quyền kích hoạt" as Activator
Activator --|> Admin
rectangle "Admin P507 · TO-BE" {
  usecase "Duy trì hồ sơ đối tượng" as A
  usecase "Kiểm và xem trước GLB" as B
  usecase "Lưu bố trí nháp" as C
  usecase "Kích hoạt và phục hồi" as D
  usecase "Tra lịch sử theo UUID" as E
}
Admin --> A
Admin --> B
Admin --> C
Admin --> E
Activator --> D
@enduml
```

## DIA-46 · Vòng phản hồi có người tham gia

Người vận hành xác minh thông tin và theo dõi kết quả sau hành động ngoài ứng dụng.
```plantuml
@startuml
start
:Nhận hồ sơ, quan sát hoặc phản hồi;
:Đối chiếu tài sản, nguồn và quyền;
if (Đủ căn cứ sử dụng?) then (Có)
  :Ghi quan sát và thời điểm;
  :Đọc trạng thái qua Admin hoặc Viewer có quyền;
  if (Cần can thiệp tại phòng?) then (Có)
    :Người có thẩm quyền xử lý;
    :Quan sát lại và ghi kết quả;
  endif
else (Chưa)
  :Ghi nhu cầu đối chiếu;
endif
stop
@enduml
```

## DIA-47 · Cảnh nền và lớp đối tượng động

Cảnh nền R5 và composition dùng chung runtime. Chỉ local synthetic cho phép Visitor và Reports trong đợt này.

```mermaid
flowchart LR
  A["Admin P507"] --> B["Catalog / Asset / Scene"]
  B --> L["Room Context local synthetic"]
  B --> P["Room Context private"]
  L --> V["Viewer Web3D / AR / VR"]
  P --> V
  R["Nền R5 đã kiểm"] --> V
  V -->|"Chỉ local synthetic"| Q["Visitor / Questions / Feedback"]
  Q --> T["Reports synthetic"]
```

## DIA-48 · Định danh và revision bố trí

MEMBER là thành viên Room Package. Thành viên giữ UUID Catalog của OBJECT và liên kết với một revision asset đã kiểm.
```mermaid
erDiagram
  ROOM ||--o{ OBJECT : contains
  OBJECT ||--o{ ID_LINK : identifies
  ROOM ||--o{ REVISION : records
  REVISION ||--o{ MEMBER : contains
  OBJECT ||--o{ MEMBER : resolves
  ASSET o|--o{ MEMBER : represents
  REVISION ||--o{ SCENE_HEAD : head
  REVISION ||--o{ ROOM_VISIT : pins
```

## DIA-49 · Kích hoạt và đồng bộ revision

Bản cập nhật giữ lượt cũ đến khi scene kế tiếp được xác minh và hàng đợi cũ đã có ACK.

```mermaid
sequenceDiagram
  participant O as Operator
  participant A as FastAPI
  participant V as Viewer local synthetic
  O->>A: Kích hoạt nháp với CAS
  A->>A: Ghi head, membership, audit và outbox
  A-->>V: Thông báo có revision mới
  V->>V: Giữ lượt cũ, thoát XR, xác minh cảnh mới
  V->>A: Gửi queue cho lượt cũ
  A-->>V: ACK theo event ID
  V->>A: Transition cùng phòng với CAS lượt
  A-->>V: Lượt hiện tại và revision đã ghim
  V->>V: Áp dụng cảnh, collider và lượt mới
```

## DIA-50 · Wireframe khu vực bố trí đối tượng

Bản thiết kế màn rộng. Màn hẹp dùng lần lượt danh sách, thuộc tính và xem trước.

```plantuml
@startuml
salt
{
  {+
    "Admin P507 / Bố trí đối tượng · THIẾT KẾ"
  }
  {#
    {^"Danh sách"
      "Tìm theo tên hoặc mã"
      [Lọc theo loại]
      [Lọc theo vòng đời]
      [Chọn một đối tượng]
    } |
    {^"Cảnh xem trước"
      "Bố trí nháp riêng"
      .
      "Vùng hiển thị 3D"
      .
      [Đặt lại góc nhìn]
    } |
    {^"Thuộc tính"
      [Chọn asset]
      X | "0.00 m"
      Y | "0.00 m"
      Góc | "0°"
      Tỷ lệ | "1.00"
    }
  }
  {+
    [Hủy] | [Lưu nháp] | [Xem thay đổi] | [Xác nhận kích hoạt]
  }
  {+
    "Khi bản nháp cũ" | [Đối chiếu bản mới] | [Giải quyết xung đột]
  }
  {+
    "Lưu trữ" | "Xem đối tượng bị ảnh hưởng" | [Xác nhận]
  }
}
@enduml
```

## DIA-51 · Wireframe danh mục và xác minh

Thiết kế đề xuất theo thành phần giao diện hiện hành.

```plantuml
@startuml
salt
{
  {+ "Admin P507 / Đối tượng" | [Thêm nháp] }
  {#
    {^"Danh sách"
      "Tìm theo tên hoặc mã"
      [Nhóm] | [Vòng đời] | [Biểu diễn]
      "Tên  /  Loại  /  Vòng đời"
      "Chọn một đối tượng"
    } |
    {^"Hồ sơ"
      "Tên và nhóm"
      "Mã khảo sát hoặc tài sản"
      "Nguồn và thời điểm quan sát"
      [Đối chiếu bằng chứng]
      [Hủy] | [Lưu]
    }
  }
}
@enduml
```

## DIA-52 · Wireframe thư viện, tải lên và preview

Thiết kế đề xuất theo thành phần giao diện hiện hành.

```plantuml
@startuml
salt
{
  {+ "Mô hình của đối tượng" | [Thư viện] | [Tải GLB] }
  {#
    {^"Chọn mô hình"
      [Chọn tệp GLB]
      "Tham chiếu nguồn"
      "Giấy phép và phạm vi"
      [Tải và kiểm tra]
      "Kết quả kiểm tra"
    } |
    {^"Preview"
      "Vùng xem mô hình"
      "Kích thước và điểm đặt"
      "Thống kê tài nguyên"
      "Nguồn và quyền sử dụng"
      [Dùng trong nháp]
    }
  }
}
@enduml
```

## DIA-53 · Wireframe Viewer theo quyền

Thiết kế đề xuất theo thành phần giao diện hiện hành.

```plantuml
@startuml
salt
{
  {+ "P507 / Tham quan" | "Revision đang xem" }
  {#
    {^"Scene Web3D hoặc XR"
      .
      "Vùng hiển thị P507"
      .
      [Danh sách] | [Điều hướng]
    } |
    {^"Thông tin"
      "Tên và trạng thái đối tượng"
      "Nguồn và thời điểm quan sát"
      "Phạm vi đọc"
      [Cập nhật khi đủ điều kiện]
      [Phiên] | [Hỏi và phản hồi]
    }
  }
  {+ "Tab ghi trải nghiệm chỉ hiện khi scope cho phép" }
}
@enduml
```
