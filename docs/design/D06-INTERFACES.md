# D06 — Giao diện tích hợp và luồng dữ liệu

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

**TC-18.** Phân biệt đại từ không dấu sau câu hỏi vai trò với bàn trong danh mục. Hướng dẫn viên trả lời câu hỏi phòng đang hướng dẫn từ hồ sơ, không di chuyển camera. Tư vấn thay thế chấp nhận tiền tố lịch sự hoặc nhu cầu, vẫn cần đúng thiết bị, phòng và trạng thái. Giữ từ chối thao tác ghi, câu phủ định và yêu cầu khác phòng.

TC-18 kiểm phạm vi phòng trước khi tra cứu đối tượng, kể cả mã ba chữ số đứng riêng và danh sách phòng viết tắt. Số thứ tự thiết bị có chỉ dấu riêng không phải mã phòng. Yêu cầu thay thế có thể kèm phạm vi phòng hiện tại, vẫn cần mã máy cụ thể và dữ kiện hợp lệ.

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
- State mang type, ID chủ thể, value, version, source và timestamp. History phân trang after_version. Admin ghi expected_version, observed_at và provenance. Catalog manual giữ name, kind, group_name, description, location, modeling, archived và version. [Schemas Catalog](../../apps/api/app/modules/catalog/schemas.py) · [Schemas State](../../apps/api/app/modules/state/schemas.py) · [Admin Catalog](../../apps/api/app/modules/admin_catalog.py).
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
| `GET /api/v1/visitor/product/sessions/current` | Cookie ghi còn hạn hoặc cookie intent gốc hợp lệ. | Trả phiên đã commit và khôi phục cookie của phiên đó khi mất ACK. Intent chưa tiêu thụ trả 409 với `X-AIRC-Pending-Attempt` để retry cùng ID/context. Phiên `active` trả `room_visit` hiện hành và `latest_interaction` nếu có. Phiên `ended` có `room_visit: null` và `latest_interaction: null`. Phản hồi vẫn giữ hạn xóa nếu có. |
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
| Admin create object | `POST /api/v1/admin/p507/objects` với CatalogInput phiên bản 0 | 201 Catalog row có id, logical_id và version. Server ghi audit. 409 khi vượt capacity. |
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

## Đọc lại dữ liệu P507 sau khi ghi

**AS-IS.** [Admin Catalog](../../apps/api/app/modules/admin_catalog.py) và [AdminPage](../../apps/web/src/pages/AdminPage.tsx) dùng hai đường truyền bổ sung cho nhau.

| Thao tác | Hợp đồng và định danh |
| --- | --- |
| Ghi danh mục | `CatalogInput.expected_version` bằng 0 khi tạo, bằng `version` đang xem khi sửa. `{identity}` ở đường dẫn sửa là UUID đối tượng. Phản hồi có `id`, `logical_id` có thể null và `version` lấy từ `AdminCatalog.revision`. |
| Ghi quan sát | `StateInput` gồm `target_id`, `state_type`, `value`, `observed_at`, `expected_version`, cùng `source_note` và `provenance` tùy chọn. Dùng `state.id` để đọc lịch sử, không dùng `target_id`. `observed_at` có múi giờ được lưu thành `source_observed_at`. |
| Đồng bộ riêng | `/ws/v1/admin/p507` kiểm tra Origin và phiên. Khi kết nối hoặc khi con trỏ đổi, server gửi `{"type":"admin.invalidate","sequence":42}` (ví dụ). Đọc lại `GET /api/v1/admin/p507` lấy `objects` và `states`. `sequence` không thay thế phiên bản CAS. `catalog.invalidate` là nội dung outbox nội bộ. |
| Đồng bộ khách | [WebSocket công khai](../../apps/api/app/modules/realtime/router.py) dùng `/ws/v1/state?room_id={uuid}&protocol=2`. Nhận đủ `snapshot.start`, `snapshot.chunk`, `snapshot.end` trước khi áp dụng. Xử lý `state.updated` và đồng bộ lại khi nhận `resync.required`. Chỉ dùng dữ liệu synthetic công khai. |

**Đã tích hợp.** [adminP507Sync](../../apps/web/src/features/p507/adminP507Sync.ts) và [ViewerPage](../../apps/web/src/pages/ViewerPage.tsx) dùng cùng snapshot `GET /api/v1/admin/p507` cho bảng thông tin trong Admin, đọc lịch sử phân trang theo yêu cầu qua `GET /api/v1/admin/p507/state/{id}/history`, bỏ phản hồi HTTP đến muộn bằng abort + generation guard, đọc lại sau khi WebSocket kết nối lại và xóa dữ liệu riêng cùng `?obj=` khi hết phiên hoặc đăng xuất. Giữ xác thực, CSRF, kiểm tra đầu vào, CAS và các quy tắc idempotency, replay, recovery hiện hành. Không thêm hay sửa endpoint và event backend.

## Điều kiện sử dụng dữ liệu thực địa

Viewer dùng chung đã có Visitor v2, Questions, Feedback và Analytics trong profile local/synthetic. Với dữ liệu thực địa, chủ dự án còn phải duyệt phạm vi thu thập, consent, bằng chứng quyền xóa, văn bản tự do, thời hạn lưu giữ, quyền truy cập và xuất dữ liệu trước khi áp dụng API cho phạm vi này. [Visitor Policy](../closure/VISITOR-POLICY.md)

## API agent cục bộ · hiện trạng Draft #52

Chỉ phục vụ cùng origin loopback, database dùng thử và Room Package active có mapping ready. Tắt cờ trả 404. Dùng JSON, không cache. Origin bắt buộc khi ghi. Admin dùng cookie airc_admin, ghi kèm X-Admin-CSRF. Phạm vi room là slug không phân biệt hoa thường, mặc định P507.

| Phương thức và đường dẫn | Đầu vào | Đầu ra thành công |
|---|---|---|
| GET /api/agents | query room | agents là mảng {id, name, kind, object_id UUID hoặc null, version}, chỉ public đang bật |
| POST /api/agents/ask và POST /api/v1/visitor/product/agents/ask | `Question`: {room (1–96 ký tự, mặc định P507), agent_id (1–128), question (1–500), consent (boolean mặc định false)} | {agent_id, answer, status (ok/unknown/clarify), target_id (mã đích hoặc null), source, version, elapsed_ms, metrics_recorded, provider_status} |
| GET /api/admin/agents | query room | agents gồm cả bản nội bộ và tắt, thêm knowledge, source, visibility, enabled, history [{version, knowledge, source}], metrics {count, errors, avg_ms, p50_ms, p95_ms, retrieval_ms}. Thời gian tính theo ms, null nếu không có mẫu. errors đếm lỗi xử lý, tách khỏi unknown và clarify. |
| PUT /api/admin/agents/{id} | {room, knowledge (tối đa 4000 ký tự), source (1–256), visibility, enabled, version} | {version} sau khi tăng một đơn vị |

Không có quyền Admin trả 401, sai origin hoặc CSRF trả 403, không có đối tượng trong phạm vi trả 404, xung đột phiên bản trả 409, sai schema trả 422 và database không khả dụng trả 503. Không dùng API này cho Guest Preview qua mạng.
Trong demo phòng P507, GET Admin bổ sung simulation {status, version} hoặc null. PUT /api/admin/agents/{id}/simulation chỉ cho Admin có CSRF trên P507-AC-01 và P507-AC-02, JSON {room, status (available, maintenance hoặc offline), version (của trạng thái)}, trả {status, version} hoặc 409 khi cũ. Ghi trạng thái synthetic public bằng change_state, dùng outbox hiện có. Không đọc hoặc chuyển trạng thái riêng UC21 thành dữ liệu công khai.

### Cấu hình lựa chọn đoạn

Hai tuyến POST hỏi dùng cùng schema. Để bật bộ chọn cục bộ phải cùng đặt AGENT_LOCAL_MODEL (tên mô hình đã cài) và AGENT_LOCAL_PORT (1024–65535). Mặc định cả hai để trống. Chỉ POST tới http://127.0.0.1:{port}/v1/chat/completions với model, messages, temperature 0, max_tokens 4. Tắt proxy môi trường, không theo chuyển hướng. Timeout mỗi thao tác I/O 1 giây, phản hồi tối đa 16 KiB. Chỉ đọc choices[0].message.content là một chữ số đánh từ 0 trong phạm vi ứng viên. Khi lỗi, không trả thông tin dịch vụ cho khách. Không dùng cho trạng thái, chỉ đường hoặc câu hỏi bị từ chối.

### Diễn giải chỉ số trong Admin

Trong metrics, thêm successes, unknown, clarify, timeouts, min_ms, max_ms và routing_ms (trung bình). errors bao gồm timeout. Nếu gọi bộ chọn thất bại, API vẫn trả đoạn dự phòng và thêm provider_status bằng error hoặc timeout. Khi không lỗi, provider_status bằng structured hoặc selected. Khi khách đồng ý đo, agent_interactions.status ghi lỗi bộ chọn thay cho ok để không tăng số thành công. Phạm vi là lượt đã xử lý tới bước ghi. Không suy ra tỷ lệ lỗi kết nối từ số liệu này. Chỉ số xử lý không bao gồm giọng nói, truyền HTTP hoặc commit.

### Hiệu chỉnh sau rà soát độc lập bfdbedd

POST /api/agents/ask luôn trả lời không ghi đo. Khi chủ động bật đo, client dùng POST /api/v1/visitor/product/agents/ask với cùng schema để trình duyệt gửi đúng cookie Product. Chỉ ghi nếu consent=true, Product đang bật, cookie hợp lệ, phiên chưa kết thúc và lượt ghé đúng phòng, đúng revision còn mở. Cả hai đường trả metrics_recorded kiểu boolean. Không nới đường dẫn cookie hoặc lưu định danh phiên vào chỉ số. Admin chỉ tổng hợp đúng version đang hiển thị. Không dùng trạng thái trưng bày để trả lời tình trạng thiết bị.

UC-22. Với truy vấn qua hướng dẫn viên, `agent_id` và `version` nhận diện hồ sơ đang hội thoại. `target_id` là đích logic có thể đề xuất. Khi trả tình trạng máy khác qua hướng dẫn viên, `source` mang loại, phiên bản và thời điểm của quan sát, `answer` nêu tên máy, `target_id` là null. `answer_question` khi đó đọc trực tiếp trạng thái của subject trong cùng một lượt Guide. Câu đọc trạng thái thuần túy giữ cùng vai tiếp nhận. Khi khách yêu cầu chuyển vai hợp lệ, UI có nút hỏi tiếp và kiểm focus riêng. [Handler](../../apps/api/app/modules/agents.py) · [Kiểu frontend](../../apps/web/src/features/agents/contract.ts).

**F05 · hai lớp kết quả.** `status` mô tả kết quả nghiệp vụ (`ok`, `unknown`, `clarify`). `provider_status` mô tả đường tạo kết quả (`structured`, `selected`, `timeout`, `error`). Fallback trích đoạn có thể vẫn là `status=ok` khi provider timeout hoặc lỗi; bản ghi đo hiện ưu tiên lỗi provider nếu có. Kiểu `Answer` phía web hiện thiếu `provider_status`. Đề xuất hiển thị trạng thái dự phòng chung và ghi riêng kết quả nghiệp vụ, timeout và error cho đánh giá, với quyền và consent như hiện hành. Chỉ dùng nhãn đã định nghĩa, không trả stack trace hoặc nội dung mô hình. D04 mô tả đề xuất công cụ và kiểm quyền. Việc chọn schema output có kiểu, công bố version tương thích, deadline toàn lượt, idempotency/cancel và contract cho vai thực thi chờ chốt sau review. Không có endpoint hay WebSocket tác vụ mới được duyệt.

### Đọc dữ liệu Guest Preview sau cổng xác thực

Trong bản dựng `guest-preview`, `readCredentials` nhận giá trị `same-origin` để trình duyệt chuyển cookie cùng nguồn khi đọc danh mục, trạng thái, manifest và GLB. Các bản dựng khác giữ `omit` ở bốn lượt đọc này. Không đọc giá trị cookie từ JavaScript trong ứng dụng. Máy chủ vẫn kiểm tra quyền riêng cho từng tuyến. Không mở thêm tuyến quản trị.

### Tương thích API Gói 2

Giữ nguyên các phương thức, payload, status code và cửa kiểm hiện có. Hai route hỏi dùng `Question`. `agent_id` và `version` vẫn là hồ sơ tiếp nhận, `target_id` là một đích hướng nhìn hợp lệ hoặc null. `answer` có thể gồm nhiều dòng hành trình có căn cứ. `source` nêu provenance khả dụng, kèm version quan sát khi dùng trạng thái. Frontend khai báo `provider_status` theo giá trị đã có. Không thêm mã lỗi hoặc route task/memory. Contract trả step có kiểu, resume, confirm handoff và đọc trace theo từng executor vẫn PENDING.

OpenAPI route, phương thức và payload giữ tương thích tại pilot. Ô `provider_status` ở giao diện dùng giá trị sẵn có. Pipeline mới dùng nội dung `answer` để trình bày các bước và vẫn chỉ có một `target_id`. Đo hành trình bên trong `Step` thuộc fixture, chưa xuất theo vai qua API/Admin. Phần schema/migration giữ nguyên 0012.


Sau hiệu chỉnh G2-01–04, `status=unknown` có thể đi kèm nội dung từng phần và lý do thiếu căn cứ, với `target_id=null`. Một câu ghép đủ dữ liệu trả vị trí và trạng thái cùng đích. `source` có thể ghép provenance quan sát với phiên bản hồ sơ của subject. `version` vẫn là phiên bản receiver. Nội dung từng dòng dùng cho hiển thị; client chỉ dựa vào trường có kiểu của hợp đồng để quyết định thao tác.

`target_id` trong UC-22 đại diện đích hiện hành có thể đề xuất, bao gồm hồ sơ chuyển vai. Client kiểm tra trong catalog và gọi `canLook` riêng trước khi hiển thị hướng nhìn. Request nhiều bước thiếu căn cứ trả đích rỗng. Khi đủ căn cứ và có nhiều đích, API chỉ trả đích chuyển vai nếu bước cuối yêu cầu chuyển tường minh hoặc chỉ đường sau tìm kiếm có kiểm lại trạng thái. Các trường hợp nhiều đích còn lại hiển thị nội dung từng bước. Lệnh ghi Visitor và xung đột ràng buộc trả unknown. API task/resume/cancel, handoff nhiều đích và telemetry các vai thuộc đề xuất Gói 3, chờ duyệt.

### Biên phân tích nội bộ · UC-22

Đầu vào là chữ đã xác nhận, tối đa 500 ký tự. Đề xuất JSON chỉ có intent và mention trích từ câu. Cấm field khác, kể cả đích, trạng thái, URL, công cụ và câu trả lời. Máy chủ kiểm lại ý định, directory công khai theo revision và placement. Giữ nguyên API hỏi, target_id chỉ là gợi ý. Không ghi transcript. Telemetry tách receiver, subject, executor và thời gian provider chỉ trong thử nghiệm synthetic. Ghi bền theo vai là proposed, cần đồng thuận riêng, không suy ra từ M4, micro hay Memory.

### UC-22 · diễn giải kết quả phân tích cục bộ

Giữ bốn giá trị provider_status. Khi LocalAnalyzer được gọi và hết hạn, trả timeout. Phản hồi sai cấu trúc hoặc lỗi I/O trả error. Cả hai tiếp tục dùng luật, không trả nội dung do model sinh ra. Gợi ý có cấu trúc hợp lệ hoặc bỏ qua phân tích đi theo đường structured, còn selected dành cho lựa chọn đoạn thành công. Không ghi đè dấu lỗi phân tích khi dùng đoạn dự phòng. Giữ status nghiệp vụ riêng và chỉ đo khi phiên có quyền.

### Hợp đồng tiếp tục đề xuất UC-22 · P507

Hai tuyến ask nhận thêm header tùy chọn X-AIRC-Conversation là UUID trình duyệt tạo cho một hội thoại. Phản hồi có steps gồm receiver, subject, executor, action, source và có thể có task_id khi đã xác định đích. Không gửi khóa tác vụ qua URL. Danh mục trả thêm provider_mode là rules, selector hoặc hybrid theo cấu hình, không khẳng định model đã chạy.

POST /api/agents/task và POST /api/v1/visitor/product/agents/task dùng cùng header và thân JSON gồm room, task_id, action thuộc look, handoff, cancel. Sử dụng cùng họ tuyến với lượt ask. Bản đo phải còn đúng phiên và lượt ghé. Thành công trả action và target_id, hủy trả đích rỗng. Hủy lặp không gây tác động. Thiếu khóa hội thoại trả 422. Đề xuất thiếu, đã dùng, sai phạm vi, hết hạn hoặc thay bằng chứng trả 409. Giữ kiểm tra local, disposable, public, 404/503 hiện hành. Chỉ thao tác UI sau khi đối chiếu đích phản hồi. Không ghi thêm AgentInteraction cho thao tác xác nhận.

#### Số đo bước và phạm vi phiên

Khi metrics_recorded bằng true, mỗi phần tử steps bổ sung executor_version (số nguyên dương) và execution_ms (mili giây hữu hạn, không âm). Bỏ hai trường khi thiếu đồng ý hoặc không còn lượt ghé hợp lệ. Client cũ có thể bỏ qua cả hai. Một bước resolve hoặc handoff đo lời gọi resolve_subject. Bước knowledge, visit hoặc equipment_status đo xử lý trong RoomTools. Không thay đổi lược đồ lưu trữ hay CSV quản trị.

Chỉ phát hành task_id trên tuyến Product khi đã xác minh phiên đo và lượt ghé. Nếu không đủ điều kiện thì vẫn trả lời ở phạm vi công khai, metrics_recorded bằng false và task_id rỗng. Không chuyển đề xuất đó sang tuyến thường. Xác nhận trên phiên đã kết thúc trả 409. Tuyến thường vẫn cho phép hỏi và xác nhận khi không tham gia đo.

#### Làm rõ đích P507

Hai tuyến ask giữ nguyên yêu cầu cũ. Trường bổ sung choices là mảng mã hồ sơ công khai, từ 0 tới 6 phần tử. Chỉ có nhiều lựa chọn khi status bằng clarify và xác định được nhóm đích cùng phạm vi. Phản hồi mơ hồ không cấp task_id. Danh sách trống hoặc thiếu trường vẫn cho nhập thủ công. Client lấy giao giữa các mã và danh sách đang hiển thị, không gửi tự động, không dùng lựa chọn thay thẻ xác nhận.

Các trường hiệu năng Admin giữ nguyên. Khi xếp giảm dần theo P95, đặt hồ sơ chưa có số đo ở cuối. Số lỗi đã gồm số lượt hết hạn. CSV và JSON theo thứ tự hiện tại, không chứa câu hỏi.

### P507 · dữ liệu dùng lại ở UI và phép đo

Tìm tới vật bằng đường dẫn /visit/p507?obj= với logical ID thuộc P507_PLACED_IDS, hiển thị describeLogicalId. Chưa có Catalog thì chỉ định vị trong gói, không suy diễn trạng thái. Admin dùng lại danh sách sau lọc. Tổng lượt là tổng metrics.count, lỗi lấy metrics.errors đã bao gồm timeout. Xếp hạng độ trễ theo metrics.p95_ms từng hồ sơ còn hiệu lực, kèm cỡ mẫu. Giá trị rỗng không tham gia xếp hạng. Không cộng hoặc lấy trung bình các phân vị. Chọn một dòng giữ nguyên bộ lọc, tôn trọng khóa sửa. Không thêm API, schema hoặc nơi lưu dữ liệu.

Phép thử ngữ nghĩa xuất tổng hợp theo chế độ, số câu đúng đồng thời, P50, P95 và số gợi ý được áp dụng. Không xuất nội dung model, lịch sử khách hay khóa truy cập. LocalAnalyzer chỉ chạy khi bật rõ AIRC_RUN_APPROVED_ANALYZER với cấu hình thử hợp lệ.

Với P507, provider_mode nhận thêm words khi AGENT_SEMANTIC_ENABLED bật, AGENT_LOCAL_MODEL bằng p507-words-v1 và không đặt AGENT_LOCAL_PORT. Tên này dành cho bộ phân loại tích hợp. Cấu hình xung đột trở về rules và không gọi mạng. Ngoài chế độ này giữ nguyên selector, hybrid và rules. Chế độ chỉ mô tả cấu hình. Câu có ý định rõ, phủ định, thay đổi, nhiều mục tiêu hay ngoài phạm vi không được chuyển cho bộ gợi ý. Mô hình chưa chắc chắn trả về đường xử lý theo luật.

### P507 · Dấu hiệu đường xử lý lượt hỏi

GET /api/agents vẫn trả provider_mode cho cấu hình. Hai đường POST agents/ask bổ sung trường analysis_path, không thay đổi provider_status. Giá trị rules khi không dùng gợi ý, words cho gợi ý từ vựng, llm khi gợi ý của LocalAnalyzer đã được đối chiếu và thay đổi cách hiểu câu hỏi, fallback khi dùng phân loại dự phòng sau lỗi hoặc quá hạn. Không gán llm chỉ dựa trên cấu hình. Không lưu câu hoặc chẩn đoán mới vào CSDL.

Ollama cục bộ dùng POST /api/generate với prompt rỗng để nạp trước, stream=false và keep_alive=15m. Suy luận đi qua /v1/chat/completions, nhiệt độ 0, giới hạn 96 token cho gợi ý JSON. Không chấp nhận chuyển hướng hoặc proxy môi trường. Mô hình cố định của bản demo là qwen2.5:0.5b, không dùng model cloud. Nhận dạng giọng nói và phát âm thuộc trình duyệt, máy chủ chỉ nhận chữ.

## DEC-P507 · Hai tuyến hỏi hiện có

Giữ nguyên kiểu phản hồi. Với câu quyết định hợp lệ, analysis_path là rules, steps dùng equipment_status theo thứ tự máy được hỏi rồi máy đối chiếu. target_id và task_id rỗng khi không có lựa chọn duy nhất phù hợp hoặc cần hỏi lại. unknown dùng cho mã sai, yêu cầu ghép không hỗ trợ hay thiếu căn cứ. Bằng chứng nội bộ của cả hai máy được kiểm lại khi xác nhận, sai khác trả 409. Chỉ trả execution_ms và executor_version khi được phép ghi chỉ số như trước.
