# D06 — Giao diện tích hợp và luồng dữ liệu

**Phiên bản 1.8 · 08/12/2026 · IN_REVIEW**

## Phạm vi giao diện Guest Preview

<!-- publication:table Các kênh đọc dành cho khách -->

| Kênh | Truy cập được cấp |
| --- | --- |
| Web | GET trang tổng quan, danh sách không gian, trang P507 và tệp frontend đã build. |
| Room Context và bundle | GET Room Context P507, descriptor, manifest và GLB của revision được phép. Dùng cùng cấu trúc phản hồi với profile local. |
| Catalog và State | GET danh sách phòng từ cơ sở dữ liệu P507 riêng, đối tượng và snapshot theo ID P507. |
| WebSocket | `/ws/v1/state` với Origin đã cấu hình, đúng ID P507 và protocol được hỗ trợ. Kênh chỉ đọc. |

Máy chủ từ chối tuyến và phương thức ngoài bảng. Lượt tham quan, phản hồi, báo cáo và tuyến riêng của quản trị viên chỉ khả dụng trong cấu hình có cấp quyền tương ứng. Cấu hình local vẫn áp dụng kiểm tra loopback và Origin của chính nó.

## Giao tiếp theo nhóm chức năng

Người phát triển dùng tài liệu này để xác định bộ phận nào gửi dữ liệu, quyền cần có và cách ứng dụng phản hồi khi yêu cầu không thể hoàn tất. REST dùng cho việc đọc hoặc ghi theo yêu cầu. WebSocket dùng để nhận thông báo thay đổi. Công cụ dòng lệnh dành cho người bảo trì gói phòng và công bố quan sát mẫu.

| Nghiệp vụ | Giao diện sử dụng | Quyền và dữ liệu trao đổi |
| --- | --- | --- |
| Chọn phòng, đọc danh mục và tình trạng | REST công khai, ngữ cảnh phòng, WebSocket trạng thái | Trả định danh, danh mục và tình trạng có quyền công bố. Một phòng chưa được kích hoạt không có ngữ cảnh dùng được. |
| Duy trì hồ sơ và ghi nhận tình trạng | REST quản trị và kênh thông báo riêng | Phiên quản trị hợp lệ. Khi ghi, máy chủ còn kiểm nguồn yêu cầu, CSRF và phiên bản tương ứng. |
| Ghi trải nghiệm và lượt ghé | REST phiên tham quan | Đồng thuận, quyền phiên có hạn, định danh thao tác và ngữ cảnh phòng. Các lần gửi lại giữ cùng mã. |
| Câu hỏi, đánh giá và thống kê | REST lượt gửi, xử lý câu hỏi, báo cáo | Quyền gửi và xóa gắn với từng lượt. Báo cáo và xuất dữ liệu chỉ dùng trong cấu hình và quyền cho phép. |
| Đăng ký, kích hoạt và công bố | Công cụ dòng lệnh | Người bảo trì xác nhận đích và phiên bản, kiểm nguồn trước khi làm thay đổi dữ liệu. |

Yêu cầu ứng dụng được trình bày theo phương thức, đường dẫn, đầu vào và kết quả. Các ví dụ dùng dữ liệu mẫu. Các sơ đồ trình tự đi cùng phần hợp đồng để chỉ ra bước kiểm quyền, xử lý xung đột và thời điểm xác nhận dữ liệu.

## Hợp đồng REST theo cấu hình

Đặc tả OpenAPI được sinh từ ứng dụng với profile default, local demo M4 và local product synthetic. Mỗi nhóm chức năng có cấu hình bật riêng và mặc định tắt. Báo cáo kiểm thử chỉ xuất hiện khi bật đồng thời quản trị và ghi phiên thử. Dấu — có thể là response rỗng hoặc OpenAPI không khai báo schema.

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
| `GET /api/v1/room-contexts/{slug}` | local với `ROOM_PACKAGES_LOCAL_ENABLED=true` | slug (path, chữ thường, số và dấu gạch ngang) | 200 RoomContext, 403/404/422/500/503 ErrorEnvelope |
| `GET /api/v1/rooms/{room_id}/objects` | default và local | —, room_id (path, string bắt buộc), limit (query, integer), cursor (query, string hoặc null) | 200 ObjectsPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `GET /api/v1/rooms/{room_id}/states` | default và local | —, room_id (path, string bắt buộc), limit (query, integer), cursor (query, string hoặc null) | 200 StatesPage, 404 ErrorEnvelope, 422 ErrorEnvelope, 503 ErrorEnvelope, 500 ErrorEnvelope |
| `POST /api/v1/visitor/sessions` | local có gate | — | 201 — |
| `POST /api/v1/visitor/sessions/intent` | local có gate | — | 200 — |
| `GET /api/v1/visitor/sessions/{session_id}` | local có gate | —, session_id (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `DELETE /api/v1/visitor/sessions/{session_id}` | local có gate | —, session_id (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `POST /api/v1/visitor/sessions/{session_id}/events` | local có gate | —, session_id (path, string bắt buộc) | 200 —, 422 HTTPValidationError |
| `GET /api/v1/visitor/status` | local có gate | — | 200 — |

### Cấu trúc dữ liệu, phân trang và quyền truy cập

- Catalog dùng UUID keyset với limit/cursor, trả `data` và `meta` chứa `schema_version: 1` và `next_cursor`. Cursor có version/scope/after, vẫn áp public allowlist. ObjectDetail trả metadata được phép.
- State mang type, ID chủ thể, value, version, source và timestamp. History phân trang after_version. Admin ghi expected_version, observed_at và provenance. Catalog manual giữ name, kind, group, description, location, modeling, archived và revision. [Schemas Catalog](../../apps/api/app/modules/catalog/schemas.py) · [Schemas State](../../apps/api/app/modules/state/schemas.py) · [Admin Catalog](../../apps/api/app/modules/admin_catalog.py).
- Lỗi chính dùng error.code/error.message. 401 cho xác thực, 403 cho guard, 404 cho bản ghi thiếu hoặc hidden, 409 cho conflict, 413 cho batch, 422 cho validation và 503 cho readiness/DB. Admin bảo vệ thao tác ghi/export bằng session cookie, origin và CSRF. [Factory](../../apps/api/app/main.py) · [Auth](../../apps/api/app/modules/admin_auth.py).
- Visitor synthetic dùng start intent, cookie proof, gửi batch và ACK theo client event ID. Report lọc UTC start inclusive/until exclusive trong 31 ngày, giới hạn export 200 sessions/10.000 events, CSV hoặc JSON scope synthetic_local. [Visitor](../../apps/api/app/modules/visitor.py) · [Reports](../../apps/api/app/modules/visitor_reports.py).

Ví dụ trang Catalog rỗng hợp lệ.

```json
{"data":[],"meta":{"schema_version":1,"next_cursor":null}}
```

| Loại quan sát | Chủ thể | Value synthetic hợp lệ | Ràng buộc |
| --- | --- | --- | --- |
| room_schedule | Phòng | `{"activity":"Demo","status":"free"}` | activity 1–160 ký tự. status free, occupied, closed. |
| equipment_status | Vật thể | `{"status":"maintenance"}` | status available, maintenance, offline. |
| exhibit_info | Vật thể | `{"title":"Mẫu","text":"Mô tả synthetic"}` | title 1–160 ký tự, text tối đa 800 ký tự. |

Validator cấm trường thừa trong value và giới hạn payload chuẩn hóa 4.096 byte. Phản hồi chứa UUID trạng thái, phòng và chủ thể, version dương, nguồn synthetic, `source_observed_at` có offset hoặc null và `committed_at` có offset. History dùng `meta.next_after_version`. CAS conflict không tạo phiên bản mới.

### Xác thực, lỗi và phản hồi theo nghiệp vụ

Bảng operation ở trên phản ánh hai OpenAPI sinh từ factory. Các nhóm bên dưới bổ sung hợp đồng do source và test xác định. GET public không yêu cầu session, các list dùng cursor scoped. Readiness kiểm PostgreSQL và có thể trả 503; health xác nhận process. Input validation mặc định trả 422 với `error.code=VALIDATION_ERROR`, kể cả khi OpenAPI khai báo schema mặc định FastAPI. HTTP exceptions dùng `error.code` và `error.message`. Catalog có code chuyên biệt. Handler login trả `error` dạng chuỗi cho busy, throttle hoặc credentials sai.

| Giao diện | Request, điều kiện và tác dụng thực tế |
| --- | --- |
| Admin login/session/logout | Login nhận username/password, sai trả 401, rate limit 429, thành công cấp cookie HttpOnly và CSRF. GET session kiểm phiên còn hạn. Logout thu hồi phiên trong DB, xóa cookie, yêu cầu quyền ghi. |
| Admin snapshot | GET p507 yêu cầu operator, trả `objects` và `states` private. Stream riêng chỉ cấp sequence invalidation để điều phối refresh. |
| Admin tạo/sửa object | POST/PUT nhận name, kind, group_name, description ≤512, location ≤256, modeling MODELED/NOT_MODELED/INFO_ONLY, archived, expected_version và metadata provenance/observed_at/source_note. Metadata sửa đúng revision, archive qua PUT, 409 khi CAS sai. |
| Admin state/history | PUT nhận target_id UUID, state_type, value, observed_at có offset, expected_version không âm, source_note ≤256. Chỉ ghi private, lưu state/history/audit trong transaction. GET history theo identity và after_version, yêu cầu operator. |
| Visitor status/intent/start | Status báo gate fixture. Intent và start nhận consent `synthetic_opt_in_v1`, attempt_id/previous_id UUID v4 khi phù hợp. Intent cấp cookie; start trả 201, proof cookie và session view. Create ghi session_start một lần. Retry theo attempt đã tiêu thụ và proof hợp lệ. |
| Visitor resume/delete | GET tìm session theo path UUID và proof còn hạn. DELETE xóa session, cascades event, vô hiệu proof, xóa cookie và trả `{"cleared":true}`. Proof và intent cũ không tạo lại phiên đã xóa. |
| Visitor ingest | JSON body có 1–32 event, tối đa 8.192 byte. Mỗi event dùng UUID v4, schema_version 1, occurred_at ISO có offset, room cố định và object trong allowlist với event có scope object. 413 với payload quá lớn, ACK theo từng client event ID đã commit. Slot terminal bảo toàn khi đạt 500. |
| Visitor reporting/export | GET có ngày UTC dạng YYYY-MM-DD, page 1–1.000, limit 1–50. Kết quả gồm scope, sessions, events, rows, next_page. POST export dùng query format csv/json, CSRF, có giới hạn 200 sessions và 10.000 events. Khi vượt cap trả 413. |

Synthetic event hợp lệ gồm `room_enter`, `object_select`, `info_open`, `info_close`, `session_end`. Server tự cấp `session_start`. Mẫu tương tác hợp lệ có `room_id: "demo-room-foundation"`, `event_type: "object_select"`, `object_id: "demo-object-cube"`, `schema_version: 1`, cùng UUID v4 mới và thời gian ISO có offset. Client giữ event khi network/ACK mất, gửi lại cùng ID. Nếu batch quá lớn, client chia nhỏ khi có thể. Xung đột giữa cùng ID và payload khác bị từ chối. Dừng gửi terminal và giữ lịch sử; xóa thu hồi proof và quyền phục hồi.

### Phiên tham quan, phản hồi và báo cáo

| Operation | Đầu vào và điều kiện | Kết quả |
| --- | --- | --- |
| `POST /api/v1/visitor/product/sessions/intent` | UUID v4 attempt, scope consent `product_tracking_v1`, slug, package revision, manifest digest và hai proof ngẫu nhiên độc lập cho ghi và xóa. | Intent tạm và cookie HttpOnly, retry cùng proof/nội dung. |
| `POST /api/v1/visitor/product/sessions` | Cùng identity/consent/context với intent và cookie hợp lệ. | 201 session v2, Room Visit đầu, cookie ghi 8 giờ, cookie xóa ghim URL phiên và hạn 24 giờ. Máy chủ chỉ xác nhận sau khi lưu giao dịch. |
| `GET /api/v1/visitor/product/sessions/current` | Cookie ghi còn hạn hoặc cookie intent gốc hợp lệ. | Trả phiên đã commit và khôi phục cookie của phiên đó khi mất ACK. Intent chưa tiêu thụ trả 409 với `X-AIRC-Pending-Attempt` để retry cùng ID/context. Phiên active/ended giữ revision/digest, tương tác gần nhất và hạn xóa nếu có. |
| `POST /api/v1/visitor/product/sessions/{session_id}/room-visits` | Operation UUID, expected Room Visit, slug, revision và manifest digest của Viewer. | Ghi lượt rời và lượt vào trong cùng giao dịch. Retry trả lượt ghé đã commit của operation cùng trạng thái hiện hành. |
| `POST /api/v1/visitor/product/sessions/{session_id}/events` | Tối đa 32 event/8 KiB, mỗi event có UUID, schema 2, type, Room Visit và ISO time. Object có Catalog UUID, XR có mode và lifecycle UUID. | Máy chủ chỉ xác nhận sau khi lưu giao dịch. 500 ordinal thường và một slot terminal. Không áp event từ lượt ghé cũ vào ngữ cảnh mới. |
| `DELETE /api/v1/visitor/product/sessions/{session_id}` | Cookie xóa độc lập của phiên mới. Phiên đã tạo trước 0011 dùng quyền ghi cũ đến hạn. | Xóa session, lượt ghé và event sau commit. Phiên mới trả cùng ID và biên nhận ở các lần retry trong 24 giờ. Intent đã tiêu thụ chống replay. |
| `POST /api/v1/submissions/{kind}/{id}/intent` | `kind` questions/feedback, UUID v4 và hai proof ngẫu nhiên độc lập. | Cookie gửi 15 phút và cookie xóa 24 giờ ghim đường dẫn. Quota 24 intent mới/5 phút, tối đa 60 quyền xóa còn hạn trên database. |
| `POST /api/v1/submissions/{kind}/{id}` | Cookie gửi và consent tương ứng. Question có target AIRC/phòng/đối tượng và message 1–1.000 ký tự. Feedback có target AIRC/phòng, questionnaire `airc-experience-v1` và rating 1–5. | 201 chỉ sau commit, retry nội dung chuẩn hóa trả cùng lượt gửi. Question chấp nhận plain text. Feedback phân biệt bỏ qua và XR không áp dụng. |
| `GET /api/v1/submissions/{kind}/{id}` | Cookie xóa đúng kind/ID và còn hạn. | Body trả ID, kind và `prepared`, `submitted` hoặc `deleted`. `X-AIRC-Submission-Send-Until` chỉ có khi trạng thái là `prepared` và cookie gửi còn hiệu lực. |
| `DELETE /api/v1/submissions/{kind}/{id}` | Proof xóa giới hạn đúng kind/ID. | Xóa nội dung. Retry nhận biên nhận xóa trong hạn proof. |
| `GET /api/v1/admin/submissions/questions` | Operator. Limit/offset, room, khoảng ngày UTC tùy chọn và status. | Danh sách câu hỏi phân trang. |
| `GET /api/v1/admin/submissions/questions/{id}` | Operator và ID câu hỏi. | Chi tiết câu hỏi hoặc 404 khi không tìm thấy. |
| `GET /api/v1/admin/submissions/feedback` | Operator. Limit/offset, room và khoảng ngày UTC tùy chọn. | Danh sách đánh giá phân trang. |
| `GET /api/v1/admin/submissions/feedback/{id}` | Operator và ID đánh giá. | Chi tiết đánh giá hoặc 404 khi không tìm thấy. |
| `PATCH /api/v1/admin/submissions/questions/{id}/status` | Operator, origin/CSRF, status và expected_revision. | Đổi trạng thái và audit. 409 khi xung đột. Resolved ghi đã xử lý nội bộ. |
| `GET /api/v1/admin/product-reports/sessions` | Operator. Start bao gồm và until loại trừ theo UTC, tối đa 31 ngày. Room UUID, status và phân trang. | Danh sách phiên tổng hợp. |
| `GET /api/v1/admin/product-reports/sessions/{session_id}` | Operator, ID phiên, khoảng ngày và room UUID tùy chọn. | Chi tiết lượt ghé và sự kiện trong phạm vi lọc. |
| `GET /api/v1/admin/product-reports/analytics` | Operator, khoảng ngày UTC, room UUID và phân trang. | Chỉ số phiên, sự kiện, câu hỏi và đánh giá. |
| `POST /api/v1/admin/product-reports/export` | Cờ xuất riêng, operator và CSRF. Query format csv/json và detail tùy chọn, giữ filter ngày/phòng. | Mặc định tổng hợp. Chi tiết tối đa 200 phiên/10.000 event, cùng audit. |

Visitor product yêu cầu `X-AIRC-Visitor: 1`. Mặc định một database demo nhận tối đa 120 intent mới trong 5 phút, retry cùng ID vẫn qua kiểm proof. Quyền ghi và quyền xóa dùng cùng lượt cấp intent, không có định danh khách xuyên phiên. Questions/Feedback yêu cầu `X-AIRC-Submission: 1`. Ghi và xóa đều kiểm explicit origin/cookie scope ở backend. Ngữ cảnh phòng xác minh phiên bản gói đang hoạt động và danh mục. Viewer loại dữ liệu của subscription cũ khi đổi phòng. Khi FastAPI ngắt, Viewer báo STALE và dùng snapshot mới khi WebSocket kết nối lại. API readiness của product yêu cầu cả database và schema ở trạng thái ready. `/api/ready` trong product profile trả `schema: migration_mismatch` khi PostgreSQL kết nối được nhưng revision chưa khớp.

Analytics chọn Room Visit theo thời điểm vào do server ghi trong khoảng UTC. Lọc phòng áp vào lượt ghé và các event của lượt đó. Tổng AIRC đếm distinct session. `info_open` đếm lượt và phiên riêng. Duration lấy session đã kết thúc hợp lệ. Feedback trung bình chỉ dùng rating đã chấm. Báo cáo chi tiết loại nội dung câu hỏi và credential, với CSV bảo vệ công thức ở các cột chuỗi.

### Ví dụ yêu cầu và phản hồi

Các khóa dưới đây mô tả shape thành công theo DTO hoặc handler. UUID mẫu đại diện bản ghi fixture đã seed, cursor sử dụng lại giá trị từ response. Header của Admin mutation và export gồm cookie phiên, Origin và `X-Admin-CSRF` lấy lúc đăng nhập. Giá trị bí mật nằm ở client demo. Guard Visitor dùng origin/cookie proof theo operation.

| Operation | Ví dụ request hoặc đầu vào | Phản hồi thành công và tác dụng chính |
| --- | --- | --- |
| Health | `GET /api/health` | 200 với `status=alive`, `service=airc-api`, timestamp UTC. Đọc trạng thái process. |
| Readiness | `GET /api/ready` | 200 `status=ready,database=ready` và timestamp. DB unavailable/not_configured trả 503. |
| Rooms list | `GET /api/v1/rooms?limit=25` | 200 danh sách `data` room, `meta.next_cursor`; trang rỗng đã kiểm tại runtime. |
| Room objects | `GET /api/v1/rooms/{room_id}/objects?limit=25` | 200 `data` object trong room, cùng meta cursor. Room bị ẩn hoặc thiếu trả 404. |
| Room Context | `GET /api/v1/room-contexts/{slug}` | 200 với UUID phòng, Catalog code, package code, slug, package/asset revision, manifest digest, provenance, trạng thái mapping và cờ capability. Cần revision active, DB disposable và guard loopback/origin. 404 nếu không có revision active trong profile sản phẩm. 503 nếu DB không khả dụng hoặc schema chưa có projection. Asset readiness do runtime kiểm qua URL và hash. |
| Room Package bundle | `GET /api/v1/room-contexts/{slug}/bundle/{revision}/{filename}` | Cùng gate loopback/origin, DB disposable và profile `local-synthetic`. Chỉ đọc descriptor, manifest hoặc GLB thuộc revision active và khớp digest đã đăng ký. File khác hoặc digest sai trả 404. Viewer kiểm lại bytes và SHA-256 trước khi parse. |
| Object detail | `GET /api/v1/objects/{object_id}` | 200 `data` là object đơn, meta schema 1 và cursor null. Record thiếu/hidden trả 404. |
| Room states | `GET /api/v1/rooms/{room_id}/states?limit=25` | 200 `data` gồm state visibility public được scope theo room, meta cursor. |
| Object states | `GET /api/v1/objects/{object_id}/states?limit=25` | 200 `data` gồm state public của đúng object, meta cursor. |
| Object state history | `GET /api/v1/objects/{object_id}/states/equipment_status/history?after_version=0` | 200 `data` theo version, `meta.next_after_version`. State không tồn tại hoặc hidden trả 404. |
| Admin login | `POST /api/v1/admin/login`, username operator demo và password nhập tại form | 200 `username,csrf` và cookie HttpOnly. Ghi phiên và audit. 401/429 trả `error` chuỗi. |
| Admin session | `GET /api/v1/admin/session` với cookie phiên | 200 `username,csrf`. 401 khi không có phiên khả dụng. |
| Admin logout | `POST /api/v1/admin/logout` với phiên và CSRF | 200 `{"signed_out":true}`. Xóa phiên, ghi audit và dọn cookie. |
| Admin snapshot | `GET /api/v1/admin/p507` với phiên | 200 `objects,states`; giữ dữ liệu private theo quyền. 409 khi quá 512 object hoặc 1.536 state. |
| Admin create object | `POST /api/v1/admin/p507/objects` với CatalogInput phiên bản 0 | 201 Catalog row có identity/revision, audit. 409 khi vượt capacity. |
| Admin edit/archive | `PUT /api/v1/admin/p507/objects/{identity}`, đặt `archived: true` trong CatalogInput và đúng revision | 200 Catalog row đã sửa. 404 thiếu bản ghi; 409 sai version. |
| Admin state | `PUT /api/v1/admin/p507/state`, target UUID, equipment_status, `{"status":"maintenance"}`, expected version và observed_at | 200 kết quả giao dịch với `state` đã gắn operator/provenance. 404 target sai, 409 archive/CAS, 422 validation. |
| Admin state history | `GET /api/v1/admin/p507/state/{identity}/history?after_version=0` | 200 `data,next_after_version` tối đa 100 hàng mỗi lần. Identity là ID state private. |
| Report | `GET /api/v1/admin/visitor-reports?start=2026-12-01&until=2026-12-02` | 200 với scope, sessions/events counts, rows, next_page; đọc synthetic scope. |
| Export | `POST /api/v1/admin/visitor-reports/export?start=2026-12-01&until=2026-12-02&format=json` | 200 với `scope,session_count,event_count,sessions,events` hoặc CSV; attachment, no-store. 413 khi vượt cap. |
| Visitor status | `GET /api/v1/visitor/status` qua gate | 200 `scope=synthetic_local` và `objects` là allowlist. |
| Visitor intent | `POST /api/v1/visitor/sessions/intent`, consent và attempt UUID v4 mới | 200 `{"prepared":true}` và cookie intent theo trạng thái; một attempt được tiêu thụ tối đa một lần. |
| Visitor start | `POST /api/v1/visitor/sessions`, consent, attempt UUID và intent cookie | 201 `id,scope,room_id,selected_id,info_open,ended,remaining_events`. Proof HttpOnly tối đa 8 giờ. |
| Visitor resume | `GET /api/v1/visitor/sessions/{session_id}` với proof | 200 session view cùng shape start. Proof sai/hết hạn bị từ chối. |
| Visitor clear | `DELETE /api/v1/visitor/sessions/{session_id}` với proof | 200 `{"cleared":true}`. Xóa session/event và cookie. |
| Visitor events | `POST /api/v1/visitor/sessions/{session_id}/events`, body `events` và proof | 200 `receipts,remaining_events`. Receipts gồm id, status, ordinal và received_at. 409 xung đột, 413 quá giới hạn. |

Public Catalog/State dùng `limit` từ 1 đến 100 (mặc định 25), cursor dài tối đa 400 ký tự. Catalog public chỉ trả label/description hợp lệ trong metadata. DTO và OpenAPI định nghĩa kiểu trường, còn 401/403/409/413 theo guard/source tương ứng.

Ví dụ observation CLI cho phòng đã onboard, khi chưa có trạng thái cùng loại và chưa dùng timestamp này.

```json
{"logical_id":null,"state_type":"room_schedule","expected_version":0,"observed_at":"2026-12-01T08:00:00+07:00","value":{"activity":"Demo synthetic","status":"free"}}
```

## Đồng bộ trực tiếp và công cụ bảo trì

| Kênh | Contract | Reconnect và kiểm quyền |
| --- | --- | --- |
| /ws/v1/state?room_id=UUID | Public read-only synthetic, protocol 1 mặc định. Snapshot đơn tối đa 32 states, delta/bản tin duy trì kết nối/cursor theo phòng. | Origin allowlist, UUID không cấp quyền. Client frames dẫn tới close 1008. Gap/resync tạo snapshot mới. |
| /ws/v1/state?room_id=UUID&protocol=2 | Snapshot start/chunk/end với snapshot ID, watermark, chunk index, 512 state tối đa, 16/chunk, 32 KiB/frame, 2 MiB snapshot. | Áp snapshot khi đủ end. Kiểm lại visibility, replay tối đa 32, timeout/backpressure có cleanup/resync. Viewer áp snapshot/delta vào Replica sau khi REST Catalog xác minh mapping. |
| /ws/v1/admin/p507 | Origin và session Admin. Cursor private phát `admin.invalidate` khi thay đổi. | Hết phiên/đứt mạng cần xác thực hoặc đọc snapshot lại. |

[Public router](../../apps/api/app/modules/realtime/router.py) · [Snapshot framing](../../apps/api/app/modules/realtime/snapshot_protocol.py) · [Private stream](../../apps/api/app/modules/admin_catalog.py).

Room Package Registry/assemble kiểm descriptor và asset. P507 CLI onboard-bundle yêu cầu xác nhận tên DB và revision, verify hash/manifest rồi upsert mapping. Observation nhận JSON synthetic qua guard DB/revision, validation và CAS. Admin bootstrap dùng prompt, Alembic xác nhận đúng DB. Startup FastAPI quản lý pool/dispatcher, readiness trả 503 nếu DB chưa sẵn sàng. [CLI](../../apps/api/app/modules/p507_cli.py) · [Runbook](../deployment/D09-OPERATIONS.md) · [Các sequence diagram](DIAGRAMS.md).

### Vòng đời kết nối và cập nhật có điều kiện

Public server gắn `schema_version`, `type`, `message_id`, room và sequence hoặc watermark theo frame. Protocol 2 nhận `snapshot.start`, `snapshot.chunk`, `snapshot.end`, rồi `state.updated` và bản tin duy trì kết nối. Snapshot phải đủ chunk và đúng watermark trước khi thay Replica. Message trùng hoặc không nối tiếp được xử lý theo reducer; gap hoặc backpressure gửi `resync.required` rồi đóng 1013. Origin hoặc client ghi lên stream read-only bị từ chối với 1008. Lỗi đọc dữ liệu có thể phát `STATE_UNAVAILABLE` rồi đóng 1011. Khi reconnect server dựng snapshot mới và chơi lại delta sau watermark. Stream Admin gửi `{"type":"admin.invalidate","sequence":…}` theo cursor đã commit và kiểm phiên khi lặp; client tải lại snapshot qua REST.

CLI `p507_cli` nhận đúng một trong `--onboard-bundle`, `--seed-manifest`, `--observation`. Kiểm driver, host loopback, tên database xác nhận, danh tính server và `--authorize-synthetic`. Onboard kiểm descriptor, manifest, pinned lock và 150 mapping. `--package-action` chọn register (mặc định), activate hoặc retire. Receipt thêm `package_active` và `package_retired`. Observation JSON giới hạn 8.192 byte, validate source/time/target, so expected_version trong giao dịch. Trùng quan sát đúng phiên bản có thể nhận kết quả hiện hành. Conflict hoặc lỗi ghi làm hủy giao dịch. Chỉ in receipt sau commit. Dấu `published_at` là tiến trình outbox.

<!-- publication:diagram DIA-15 -->

## Đặc tả luồng API chính

Ví dụ dùng UUID, thời điểm và bản ghi tổng hợp. Các URL đọc dưới đây không có thân yêu cầu. Trường mã phiên, mã chống giả mạo, mật khẩu và bằng chứng quyền phải lấy hoặc tạo trong môi trường thử theo hợp đồng; các chuỗi minh họa đã được thay thế. Một số phản hồi được rút từng dòng trình bày nhưng giữ cấu trúc của ví dụ. [Định nghĩa DTO danh mục](../../apps/api/app/modules/catalog/schemas.py) · [Kiểu tình trạng](../../apps/api/app/modules/state/schemas.py).

### Đọc phòng và đối tượng

Khách đọc `GET /api/v1/rooms`, `GET /api/v1/rooms/{room_id}/objects` hoặc `GET /api/v1/objects/{object_id}`. Hai mã đường dẫn là UUID. Danh sách nhận `limit` nguyên 1–100, mặc định 25, và `cursor` chuỗi tối đa 400 ký tự. Khi `next_cursor` có giá trị, dùng nguyên chuỗi đó cho trang tiếp. Dữ liệu chỉ gồm trường được phép công bố. Trả 404 khi đối tượng/phòng không hiển thị, 422 khi đầu vào sai và 503 khi PostgreSQL không sẵn sàng.

**Yêu cầu đọc trang đầu.**

```http
GET /api/v1/rooms?limit=1
GET /api/v1/rooms/{room_id}/objects?limit=1
```

**200 khi trả một phòng.**

```json
{
  "data": [
    {
      "id": "00000000-0000-4000-8000-000000000501",
      "code": "P507",
      "name": "Phòng mẫu P507",
      "source_kind": "synthetic",
      "metadata": {
        "label": "P507",
        "description": null
      },
      "created_at": "2026-12-01T08:00:00Z",
      "updated_at": "2026-12-01T08:00:00Z"
    }
  ],
  "meta": {
    "schema_version": 1,
    "next_cursor": null
  }
}
```

**200 khi trả một đối tượng trong danh sách.**

```json
{
  "data": [
    {
      "id": "00000000-0000-4000-8000-000000000502",
      "room_id": "00000000-0000-4000-8000-000000000501",
      "name": "Bàn mẫu",
      "type": "furniture",
      "source_kind": "synthetic",
      "metadata": {
        "label": "Bàn mẫu",
        "description": null
      },
      "created_at": "2026-12-01T08:00:00Z",
      "updated_at": "2026-12-01T08:00:00Z"
    }
  ],
  "meta": {
    "schema_version": 1,
    "next_cursor": null
  }
}
```

### Đăng nhập quản trị

`POST /api/v1/admin/login` dùng từ bản chạy cục bộ. JSON nhận tên 1–64 và mật khẩu 1–256 ký tự. Máy chủ trả 200 với tên tài khoản, mã chống giả mạo và cookie phiên `airc_admin` có HttpOnly. Khi ghi hoặc xuất, trình duyệt gửi cookie, đúng nguồn và header `X-Admin-CSRF` theo phiên. Sai thông tin trả 401, vượt giới hạn hoặc đăng nhập đồng thời trả 429, giao thức hoặc quyền không hợp lệ bị từ chối. Các giá trị bên dưới chỉ minh họa hình dạng dữ liệu.

**Thân POST.**

```json
{
  "username": "demo_operator",
  "password": "<nhập mật khẩu tài khoản thử>"
}
```

**Dạng phản hồi 200.**

```json
{
  "username": "demo_operator",
  "csrf": "<mã do máy chủ cấp>"
}
```

**401 khi thông tin đăng nhập sai.**

```json
{
  "error": "INVALID_CREDENTIALS"
}
```

### Thêm, sửa và lưu trữ đối tượng

Quản trị viên gửi `POST /api/v1/admin/p507/objects` khi tạo mới và `PUT /api/v1/admin/p507/objects/{identity}` khi sửa. `identity` là UUID do máy chủ cấp. Tên dài 1–256, loại và nhóm dài 1–64, mô tả tối đa 512, vị trí tối đa 256 ký tự. `modeling` nhận `MODELED`, `NOT_MODELED` hoặc `INFO_ONLY`; máy chủ kiểm độ phù hợp với dữ liệu mô hình. `archived` là boolean. `expected_version` là số nguyên từ 0 đến 2⁵³−2; gửi 0 khi tạo và phiên bản đã đọc khi sửa. Lưu trữ qua PUT với `archived: true`. Tạo thành công trả 201, sửa trả 200. Trả 404 khi UUID hoặc phòng không phù hợp, 409 khi xung đột hoặc chạm giới hạn và 422 khi trường không hợp lệ. [DTO và xử lý danh mục](../../apps/api/app/modules/admin_catalog.py).

**Thân POST tạo đối tượng.**

```json
{
  "name": "Bàn mẫu",
  "kind": "furniture",
  "group_name": "P507",
  "description": "Mục thử nghiệm",
  "location": "Khu bàn",
  "modeling": "INFO_ONLY",
  "archived": false,
  "expected_version": 0
}
```

**201 khi tạo thành công.**

```json
{
  "name": "Bàn mẫu",
  "kind": "furniture",
  "group_name": "P507",
  "description": "Mục thử nghiệm",
  "location": "Khu bàn",
  "modeling": "INFO_ONLY",
  "archived": false,
  "id": "00000000-0000-4000-8000-000000000502",
  "logical_id": null,
  "version": 1,
  "provenance": "UNKNOWN",
  "operator": "demo_operator",
  "source_observed_at": null,
  "committed_at": "2026-12-01T08:00:00Z",
  "source_note": null
}
```

### Cập nhật tình trạng và đọc lịch sử

`PUT /api/v1/admin/p507/state` cần quyền ghi. `target_id` là UUID phòng đối với `room_schedule`, hoặc UUID đối tượng với `equipment_status` và `exhibit_info`. `observed_at` phải có múi giờ. `value` theo loại và tối đa 4.096 byte sau chuẩn hóa. `source_note` tối đa 256 ký tự, `expected_version` là số nguyên 0–2⁵³−2. Khi có bản mới, nhận 409 và giữ nháp ở giao diện. Mục tiêu vắng mặt trả 404 và giá trị sai trả 422.

`GET /api/v1/admin/p507/state/{identity}/history?after_version=0` dùng UUID của bản ghi trạng thái, khác mã đối tượng. `after_version` là số nguyên từ 0 đến 2⁵³−1. Trả tối đa 100 mục theo phiên bản; `next_after_version: null` báo hết trang. Bản ghi khác phạm vi quyền đọc trả 404; phiên hết hạn trả 401. Khách có thể đọc lịch sử công khai của đối tượng qua `GET /api/v1/objects/{object_id}/states/{state_type}/history` với hợp đồng `data` và `meta` của API công khai.

**Thân PUT ghi lịch mẫu.**

```json
{
  "target_id": "00000000-0000-4000-8000-000000000501",
  "state_type": "room_schedule",
  "value": {
    "activity": "Buổi thử nghiệm",
    "status": "free"
  },
  "observed_at": "2026-12-01T08:00:00Z",
  "expected_version": 0
}
```

**200 sau khi lưu.**

```json
{
  "state": {
    "id": "00000000-0000-4000-8000-000000000503",
    "room_id": "00000000-0000-4000-8000-000000000501",
    "target_kind": "room",
    "target_id": "00000000-0000-4000-8000-000000000501",
    "state_type": "room_schedule",
    "value": {
      "activity": "Buổi thử nghiệm",
      "status": "free"
    },
    "version": 1,
    "source_kind": "unknown",
    "source_observed_at": "2026-12-01T08:00:00Z",
    "committed_at": "2026-12-01T08:00:00Z",
    "provenance": "UNKNOWN",
    "operator": "demo_operator",
    "source_note": ""
  },
  "message_id": "00000000-0000-4000-8000-000000000509",
  "sequence": 1
}
```

**200 cho trang lịch sử chưa có mục sau phiên bản đã đọc.**

```json
{
  "data": [],
  "next_after_version": null
}
```

### Bắt đầu và khôi phục phiên tham quan

Trong cấu hình trình diễn có bật ghi phiên, `POST /api/v1/visitor/product/sessions/intent` chuẩn bị lần bắt đầu. Thân nhận các trường của yêu cầu bắt đầu cùng `proof` và `delete_proof` khác nhau để ghi và xóa. Máy chủ trả 200, `prepared: true` cùng cookie chuẩn bị. `POST /api/v1/visitor/product/sessions` dùng cookie đó, phiên bản đồng thuận `product_tracking_v1`, UUID v4 cho lần bắt đầu, mã phòng, bản gói tối đa 96 ký tự và mã băm gồm 64 ký tự hex thường. Giá trị mã băm minh họa dưới đây phải được thay bằng mã của gói đang mở khi thử qua máy chủ.

`GET /api/v1/visitor/product/sessions/current` không có thân; trình duyệt gửi cookie phiên hoặc cookie chuẩn bị còn hợp lệ để phục hồi sau khi mất xác nhận. POST trả 201; GET trả 200 với cùng cấu trúc khi phiên đã lưu. Có thể nhận 409 nếu ngữ cảnh lệch hoặc lần bắt đầu chưa hoàn tất. Khi GET trả 409 kèm `X-AIRC-Pending-Attempt`, thử lại với đúng bối cảnh và mã cũ. Quyền không hợp lệ hoặc tính năng tắt có thể trả 401/403/404; đầu vào sai trả 422, quá giới hạn trả 429. [Điều kiện và dữ liệu phiên](../../apps/api/app/modules/product_visitor.py).

**Thân POST bắt đầu sau khi chuẩn bị.**

```json
{
  "attempt_id": "00000000-0000-4000-8000-000000000504",
  "consent": "product_tracking_v1",
  "room_slug": "p507",
  "package_revision": "p507-r5-synthetic-v1",
  "manifest_digest": "0000000000000000000000000000000000000000000000000000000000000000"
}
```

**Dạng phản hồi 201 hoặc GET 200.**

```json
{
  "id": "00000000-0000-4000-8000-000000000505",
  "delete_expires_at": "2026-12-02T08:00:00Z",
  "scope": "product_synthetic",
  "status": "active",
  "consent_version": "product_tracking_v1",
  "started_at": "2026-12-01T08:00:00Z",
  "ended_at": null,
  "expires_at": "2026-12-01T16:00:00Z",
  "remaining_events": 498,
  "room_visit": {
    "id": "00000000-0000-4000-8000-000000000506",
    "room_id": "00000000-0000-4000-8000-000000000501",
    "package_revision": "p507-r5-synthetic-v1",
    "manifest_digest": "0000000000000000000000000000000000000000000000000000000000000000",
    "room_slug": "p507",
    "entered_at": "2026-12-01T08:00:00Z"
  },
  "latest_interaction": null
}
```

### Gửi câu hỏi hoặc đánh giá

`POST /api/v1/submissions/{kind}/{id}/intent` chuẩn bị lượt gửi và trả trạng thái chuẩn bị, với hai bằng chứng ngẫu nhiên khác nhau cho gửi và xóa. `kind` là `questions` hoặc `feedback`; `id` là UUID v4. Sau khi đồng ý, gửi `POST /api/v1/submissions/{kind}/{id}` cùng cookie đã cấp. Câu hỏi dài 1–1.000 ký tự văn bản, có thể gắn AIRC, phòng hoặc đối tượng. Đánh giá gắn AIRC hoặc phòng; `overall_satisfaction` bắt buộc, điểm nguyên 1–5. `xr_experience` có thể là `not_applicable`. Với phòng cần mã phòng và phiên bản gói; với đối tượng còn cần UUID. 201 ghi nhận lượt mới, 404 khi chức năng hoặc đích không khả dụng, 409 khi dùng lại mã với nội dung khác, 422 khi trường sai và 429 khi vượt hạn mức. [DTO và xử lý lượt gửi](../../apps/api/app/modules/submissions.py).

**POST questions với đích AIRC.**

```json
{
  "target_type": "airc",
  "consent": "question_synthetic_v1",
  "message": "Phòng mẫu có thể tham quan khi nào?"
}
```

**201 cho câu hỏi.**

```json
{
  "id": "00000000-0000-4000-8000-000000000507",
  "kind": "questions",
  "submitted_at": "2026-12-01T08:00:00Z"
}
```

**POST feedback với đích AIRC.**

```json
{
  "target_type": "airc",
  "consent": "feedback_synthetic_v1",
  "questionnaire_version": "airc-experience-v1",
  "answers": {
    "overall_satisfaction": 4,
    "xr_experience": "not_applicable"
  }
}
```

**201 cho đánh giá.**

```json
{
  "id": "00000000-0000-4000-8000-000000000508",
  "kind": "feedback",
  "submitted_at": "2026-12-01T08:00:00Z"
}
```

### Đọc và xuất báo cáo

Quản trị viên đọc `GET /api/v1/admin/product-reports/analytics`; xem phiên qua `GET /api/v1/admin/product-reports/sessions` và `GET /api/v1/admin/product-reports/sessions/{session_id}`. `start` gồm ngày đầu, `until` loại ngày cuối theo UTC, khoảng 1–31 ngày; `room_id` là UUID tùy chọn. Danh sách phiên nhận `status` (`active`, `completed`, `expired`), `page` nguyên 1–1.000 và `limit` nguyên 1–50. Gọi `POST /api/v1/admin/product-reports/export` với cookie, nguồn đúng và mã chống giả mạo. Tham số truy vấn `format=json|csv` và `detail` boolean. Phản hồi 200 có dạng JSON cùng cấu trúc tổng hợp dưới đây khi `detail=false`, hoặc dạng tệp CSV. Trả 401 khi hết phiên, 403 khi thiếu quyền ghi/xuất hợp lệ, 404 khi chức năng tắt, 413 khi vượt giới hạn xuất chi tiết 200 phiên hoặc 10.000 lượt ghé/sự kiện, 422 khi bộ lọc sai và 503 nếu cơ sở dữ liệu không sẵn sàng. [Hợp đồng báo cáo](../../apps/api/app/modules/product_reports.py).

**Yêu cầu tổng hợp và xuất tệp JSON.**

```http
GET /api/v1/admin/product-reports/analytics?start=2026-12-01&until=2026-12-02
POST /api/v1/admin/product-reports/export?start=2026-12-01&until=2026-12-02&format=json&detail=false
```

**200 minh họa báo cáo rỗng với câu hỏi và đánh giá tắt.**

```json
{
  "schema_version": 1,
  "scope": "product_synthetic",
  "start": "2026-12-01",
  "until": "2026-12-02",
  "room_id": null,
  "visitors": {
    "distinct_sessions": 0,
    "room_visits": 0,
    "completed_sessions": 0,
    "expired_sessions": 0,
    "completed_duration_seconds": {
      "average": null,
      "sample_size": 0
    },
    "object_info_open_events": 0,
    "object_info_open_sessions": 0,
    "objects": [],
    "rooms": []
  },
  "questions": {
    "enabled": false,
    "counts": null,
    "reopened": null,
    "resolution_rate": null
  },
  "feedback": {
    "enabled": false,
    "submission_count": null,
    "criteria": []
  }
}
```

## Hợp đồng quản lý bố trí P507 (TO-BE)

### Quyền và thao tác Admin

Dùng phiên Operator, loopback, Origin, CSRF và giới hạn P507 hiện hành. Operator hợp lệ được ghi Catalog/State, upload, lưu/rebase nháp, archive, kích hoạt và phục hồi trong kênh đã bật của cấu hình triển khai. Kích hoạt, phục hồi và archive yêu cầu xác nhận rõ kênh và lý do. Kênh synthetic yêu cầu DB disposable, quyền tạo fixture, nguồn asset hợp lệ và xác nhận đưa vào projection; private yêu cầu quyền sử dụng nguồn/asset và dữ liệu được xác minh để cấp đọc. API dùng cùng cơ chế cấp phiên, không tạo vai trò mới. GET và lần replay vẫn xác thực phạm vi. Các trường cũ của DTO v1 hiện có được giữ cho client baseline khi gate composition tắt.

Mọi đường ghi TO-BE mang `Idempotency-Key` UUIDv4, ngoài hợp đồng proof/operation_id riêng của Visitor v2. Dùng cùng khóa và request khi retry transport; khi sửa nội dung sau conflict tạo khóa mới. `expected_version`, `expected_head_revision`, `expected_draft_version` bắt buộc theo operation. Server kiểm receipt trước CAS và chỉ phản hồi thành công sau commit. [Giao dịch và replay](D05-DATABASE.md#nhất-quán-replay-và-lịch-sử)

| Operation dưới `/api/v1/admin/p507` | Request và kết quả |
| --- | --- |
| GET /objects | q, kind, lifecycle, modeling, cursor, limit 1–100. Trả 200 `{data:ObjectRow[],meta:{next_cursor}}`. |
| POST /objects | ObjectWrite, expected_version=0, creation_source=unknown hoặc synthetic rõ ràng khi tạo fixture. Trả 201 ObjectRow với UUID và lifecycle DRAFT. |
| PUT /objects/{id} | ObjectWrite theo CAS. Field vắng giữ giá trị cũ; creation_source immutable. Trả 200 ObjectRow. |
| GET /objects/{id}/history | after_revision, limit; trả 200 data/meta với audit theo quyền. |
| DELETE /objects/{id} | If-Match object_version, điều kiện D05. Trả 204. |
| POST /objects/{id}/archive | expected_version, heads [{channel,expected_head_revision}], reason. Trả 200 object và heads mới. |
| GET /assets · POST /assets | Tìm kiếm thư viện có quyền; multipart GLB, source_ref, license_ref, use_scope (SYNTHETIC_LOCAL hoặc OPERATOR_PRIVATE). Trả trang AssetRow hoặc 201 AssetRow READY. |
| GET /assets/{id}/content | Preview riêng cho Operator. Trả GLB đã kiểm, private/no-store. |
| GET /scene?channel=… | Trả 200 SceneEditorSnapshot (head, draft_version, base_revision, items). |
| PUT /scene/draft | channel, expected_draft_version, base_revision và toàn bộ items thay thế; trả 200 snapshot nháp. |
| POST /scene/rebase | channel, expected_draft_version, expected_head_revision, resolutions theo UUID, mỗi lựa chọn HEAD hoặc DRAFT hợp lệ. Trả 200 snapshot hoặc 409 với UUID chưa giải quyết. |
| POST /scene/activate | channel, expected_head_revision, expected_draft_version, reason. Trả 201 ActivationReceipt và reset nháp về head mới trong cùng giao dịch. |
| POST /scene/restore | channel, expected_head_revision, target_revision, reason. Trả 201 ActivationReceipt; nháp cũ chuyển STALE nếu khác base. |

### Dữ liệu giao diện và trạng thái client

- `ObjectWrite` giữ name, kind, group_name, description, location, provenance, observed_at, source_note và expected_version hiện hành; bổ sung display_mode (INFO_ONLY/NOT_MODELED khi chưa đặt) và identity_links (namespace, kind, code, evidence_ref). Cập nhật xác minh tùy chọn mang decision_ref và evidence_ref đã cấp. Server ghi verified_by/at sau khi kiểm quyết định; thu hồi xác minh/quyền đọc có audit và giữ lịch sử revision; client không gán source_kind hoặc real_verified qua PUT. `ObjectRow` thêm UUID, version, lifecycle, modeling suy ra, binding_kind, verification, allowed_actions; server tính theo revision và quyền.
- `AssetRow` có asset_revision_id, digest, bytes, status, validation summary, bounds_mm, use_scope và preview_url có xác thực. `SceneDraftItem` gồm object_id, object_version, intent (PLACE/KEEP_INFO_ONLY/KEEP_NOT_MODELED), placement có mặt khi PLACE. Hai intent còn lại giữ hồ sơ ACTIVE và gỡ đặt khi áp dụng, chỉ cho dynamic/hồ sơ. Frozen archive dùng operation riêng.
- `ScenePlacementV1` có object_id, asset_revision_id, position_mm [x,y,z], yaw_mdeg và scale_permille. Số nguyên an toàn; z=0, 0≤yaw_mdeg<360000, 250≤scale_permille≤4000. UI đổi m/độ/hệ số sang đơn vị wire một lần, từ chối độ chính xác vượt bước 1 mm, 0,001° và 0,001. Kích thước hiển thị suy từ bounds đã kiểm và scale.
- `ActivationReceipt` có channel, applied_revision, manifest_digest, previous_revision, draft_version và sequence. `RoomContextCompositionV1` mở rộng Room Context với schema_version, channel, package_revision, manifest_digest, manifest_url, catalog_url, state_url và các cờ Visitor/submissions; client chưa hỗ trợ composition trả fallback, giữ guard.
- `SceneEditorState` giữ base/head/draft_version, remote snapshot, local edits, selection UUID, pending mutation, issues theo UUID và trạng thái loading/clean/dirty/saving/stale/error. Adapter cung cấp `load`, `preview`, `saveDraft`, `rebase`, `activate`, `archive`, `restore`. Mỗi request gắn channel và generation; bỏ kết quả cũ sau đổi ngữ cảnh. Dirty ngăn thao tác rời hoặc yêu cầu xác nhận. Overlay nháp riêng với Viewer đã kích hoạt.
- Status 401/403/404 dùng UNAUTHENTICATED/FORBIDDEN/NOT_FOUND. 409 dùng VERSION_CONFLICT, STALE_DRAFT, DRAFT_REFERENCED, ASSET_NOT_READY, IDEMPOTENCY_CONFLICT. 413 ASSET_LIMIT, 415 UNSUPPORTED_MEDIA_TYPE, 422 INVALID_GLB/PLACEMENT_INVALID/SCENE_UNSUPPORTED, 503 NOT_READY/ASSET_UNAVAILABLE. Lỗi giữ envelope `{error:{code,message,details?}}`. Conflict trả revision hiện hành và danh sách UUID/field được phép; placement trả UUID và constraint. Tránh trả đường dẫn nội bộ hoặc mã nguồn riêng.

### Manifest, trục và giới hạn tài nguyên

Manifest payload v1 gồm schema_version, room_id UUID, channel, revision, base (package_revision, asset_sha256, manifest_sha256 của nền), catalog_projection_sha256, items (mảng placement, asset_sha256/bytes, bounds_mm và pivot_mm). UUID và SHA chữ thường; mã revision ASCII theo validator hiện hành. Dùng JSON UTF-8 không BOM, không khoảng trắng/newline, khóa ASCII sắp theo byte tăng dần ở mọi object, items sắp theo object_id, số nguyên thập phân chuẩn. Chỉ serialize payload, digest của chính manifest nằm ở Room Context và header/receipt bên ngoài. Hash SHA-256 trên chính response bytes; projection đã lọc encode theo cùng quy tắc, với tên/mô tả chuẩn Unicode NFC, escape dấu nháy và dấu gạch ngược, dùng escape ngắn chuẩn cho BS/TAB/LF/FF/CR và \u00xx chữ thường cho các ký tự điều khiển C0 còn lại; ký tự Unicode khác ghi trực tiếp UTF-8. Không escape dấu gạch chéo. So fixture byte giữa Python/TS. Defense-in-depth kiểm digest trước parse; base loader giữ kiểm R5 nguyên vẹn. Giữ URI động ngoài payload, dựng đường đọc từ scope và digest.

Asset chuẩn hóa qua bounds server tính từ POSITION và node transforms của tất cả mesh được phép, trong hệ GLB/Three +Y lên, không dùng bounds do client kê khai. Server lưu bounds_mm min/max làm tròn ra ngoài. Pivot_mm lấy tâm X/Z của bounds, làm tròn đến mm gần nhất (nửa đơn vị làm tròn ra xa 0), và min Y làm tròn xuống. Runtime dịch pivot_mm về gốc rồi scale đều. Từ survey tay phải (x,y,z) đổi một lần sang Three (x,z,−y). Quay yaw+ quanh +Z survey tương ứng +Y trong Three. Backend quy đổi footprint lồi từ geometry đã chuẩn hóa, dùng cả khoảng cao độ, kiểm toàn clearance theo collider đã hiệu chỉnh của R5, thể tích phòng, quỹ đạo cửa/ghế, spawn và path hiện hành với player proxy hiện hành. Backend là oracle. Dùng kích thước mm, làm tròn bounds ra ngoài; chạm mép hoặc cách dưới 1 mm tính là chồng lấn, trừ mặt sàn đỡ tại z=0. Preview hiển thị thuật toán cùng dữ liệu; XR chỉ đặt root phòng, không ghi placement.

**Giới hạn đề xuất, chưa benchmark.** 8 MiB/asset, 256 node, 50.000 tam giác, 8 ảnh PNG/JPEG nhúng tối đa 1024² mỗi ảnh và 8 MiB RGBA sau giải mã. Tối đa 20 đối tượng động, 24 MiB asset duy nhất và 120.000 tam giác tính theo instance. GLB 2.0 tự chứa, material PBR lõi, mesh tam giác tĩnh, loại extension, skin, animation, camera hoặc sparse accessor. Kiểm độ dài, chỉ số, độ sâu/cycle node, decode, bounds, license và quyền. READY sau khi blob bất biến được ghi nguyên tử và xác minh; đọc kiểm quyền với từng revision dù biết digest.

### Đọc revision và ghi trải nghiệm

| Đọc hoặc ghi | Hợp đồng theo kênh |
| --- | --- |
| Local synthetic mới | Room Context local hiện hành trả head `local_synthetic` khi gate bật và DB disposable. GET dưới `/api/v1/room-contexts/{slug}/revisions/{revision}` phục vụ /manifest, /catalog, /states và /assets/{digest} theo membership của head hoặc theo lượt ghim hợp lệ. Bản legacy giữ contract hiện hành. Scope dựa trên profile cấu hình phía server, không nhận audience từ client. |
| P507 private | Dùng /scene/context và các đường đọc revision dưới /api/v1/admin/p507/scene/revisions/{revision}; xác thực Operator mỗi lần. Asset chỉ từ manifest cùng revision, quyền nguồn kiểm lúc cấp đọc. Cờ Visitor, Questions, Feedback và Reports cho dữ liệu thật luôn tắt. |
| Guest | Chỉ tuyến, DB và projection allowlist hiện hành. Mọi đường đọc composition local/private ngoài scope trả 404 hoặc bị guard từ chối. |
| Visitor v2 | START và transition dùng room_slug, package_revision, manifest_digest của head local_synthetic đã được phép; server resolve và khóa head. Đổi revision cùng phòng dùng POST room-visits hiện hành với expected_room_visit_id và operation_id, tạo lượt kế tiếp dù slug giữ nguyên. Trả current_room_visit authoritative và transition_room_visit theo operation. |
| Questions / Feedback | Giữ consent, proof, phạm vi room/object/AIRC hiện hành. Với target room/object trên revision đang ghim, request bổ sung room_visit_id và manifest_digest; kiểm cùng session proof, revision, target membership, cờ visitor_target và quyền. Khi không có lượt ghi, cho gửi theo head local hiển thị. Request dùng revision cũ đã bị thay trước khi bắt đầu gửi trả 409 và yêu cầu chọn lại. Intent đã commit replay theo kết quả đã ghi. |
| Reports | Dùng product_reports hiện hành và guard synthetic. Giữ room_visit_id, package_revision, UUID và snapshot label trong chi tiết/xuất. Aggregate theo các bản ghi đã commit. |

<!-- publication:diagram DIA-49 -->

Mở lượt sau khi Viewer đã sẵn sàng đúng revision. Kích hoạt head mới phát thông báo cập nhật, lượt opt-in còn hoạt động vẫn ghim. Đang XR chờ thoát, hoàn tất xr_exit và các event cũ. Khi chọn cập nhật, dừng phát event, tải và xác minh ứng viên trước, gửi hết queue cũ đến ACK, rồi gửi transition với CAS theo lượt. Sau ACK mới đổi scene, collider, catalog và ID lượt ở cùng ranh giới cập nhật. Retry transition cùng operation_id nếu mất ACK. Khi không có lượt ghi, đổi ở ranh giới frame sau khi ứng viên hợp lệ và ngoài XR; form đang soạn giữ nội dung, xác nhận lại target nếu revision đổi.

Reload/reconnect lấy session view có proof và revision ghim trước khi gắn lại Viewer/event emitters. Queue giữ cố định session_id, room_visit_id, revision, event_id, occurred_at, payload; API xác thực revision từ lượt, không tin hint của client. ACK trùng chỉ cho cùng payload và cùng lượt, sự kiện mới của lượt đã đóng bị từ chối. Nếu phiên/lượt chủ động đổi ở tab khác hoặc proof hết hạn, giữ trạng thái cách ly queue cũ, chỉ retry nếu proof và operation còn hợp lệ; không remap event sang lượt/phiên mới. Restore không thể đọc do quyền/asset mất thì dừng ghi, hiện fallback và cho kết thúc phiên theo policy. Nhãn revision cũ không phải dấu hiệu mất kết nối.

Admin WS giữ signal riêng và scope theo operator. Local dùng kênh invalidation trong Realtime hiện hành, gắn profile local/disposable và không dùng chung audience/sequence với Guest. Event v1 `{type:"room.invalidate",schema_version:1,room_id,channel,sequence,resource,revision}`, resource catalog/state/scene. Chỉ phát envelope theo scope, client refetch và kiểm version, gap/reconnect lấy lại snapshot+cursor. State dùng CAS hiện hành. Metadata sửa trong Admin tăng object_version; thay đổi chỉ vào Catalog projection đã lọc từ lần kích hoạt mới. Private edit không broadcast sang profile khác. Projection local chỉ nhận fixture state qua đường công bố synthetic được cấp và lọc theo membership revision, giữ các guard hiện hành.

### Giao diện bàn giao Codex–Antigravity

| Chủ sở hữu | File và điểm nối dự kiến |
| --- | --- |
| Codex backend | `apps/api/alembic/versions/`, `apps/api/app/database/package_models.py`, `apps/api/app/modules/admin_catalog.py`, `room_packages.py`, `product_visitor.py`, `submissions.py`, `product_reports.py` cùng thư mục modules; phụ trách DTO, guard và tests. |
| Codex web | `apps/web/src/api/admin.ts`, `apps/web/src/features/rooms/registry.ts`, `apps/web/src/features/visitor/useProductVisitor.ts`, `apps/web/src/runtime/roomAsset.ts`, `apps/web/src/runtime/p507/` và dự kiến `apps/web/src/features/p507/useSceneEditor.ts`. Wiring `AdminPage.tsx`, `ViewerPage.tsx`, set model, contracts và test do Codex giữ. |
| Antigravity Hydrogen | Dự kiến tạo view trình bày `apps/web/src/pages/admin/P507CatalogEditor.tsx`, `P507AssetLibrary.tsx`, `P507PlacementEditor.tsx` và CSS cùng thư mục. Viewer panel dùng presentation component dự kiến `apps/web/src/components/P507RevisionNotice.tsx`. Nhận typed props và gọi callbacks, dùng token/component hiện hành. |
| Interface bàn giao | `SceneEditorState`, `ObjectRow`, `AssetRow`, `SceneDraftItem` và commands ở D06. View nhận snapshot, allowed_actions, issues, selected UUID, scene preview qua slot và callback; callback trả receipt hoặc ErrorEnvelope, view chỉ điều khiển focus/render. Viewer notice nhận channel, pinned_revision, available_revision, xr_active, pending_events, update_state và onRequestUpdate; state/queue không thuộc presentation. |

## Điều kiện sử dụng dữ liệu thực địa

Viewer dùng chung đã có Visitor v2, Questions, Feedback và Analytics trong profile local/synthetic. Với dữ liệu thực địa, chủ dự án còn phải duyệt phạm vi thu thập, consent, bằng chứng quyền xóa, văn bản tự do, thời hạn lưu giữ, quyền truy cập và xuất dữ liệu trước khi áp dụng API cho phạm vi này. [Visitor Policy](../closure/VISITOR-POLICY.md)
