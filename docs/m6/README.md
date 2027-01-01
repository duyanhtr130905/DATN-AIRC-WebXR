# Chuẩn bị M6 · Room Package v1

**02/12/2026 · Viewer local dùng chung.** P507 R5 giữ adapter riêng. Phòng synthetic đã kích hoạt có thể mở bằng Room Package chuẩn mà không sao chép Viewer hay nghiệp vụ. TESTROOM chỉ dùng làm fixture kỹ thuật. [D09](../deployment/D09-OPERATIONS.md#thêm-room-package-synthetic).

**PLANNED · 07/12/2026.** Room Package đã tích hợp qua PR #39. Hồ sơ chuẩn bị gồm [phiếu thực địa và KPI](../closure/FIELD-AND-KPI-PROTOCOL.md) và [template mỗi phòng](field-intake.template.json). M6 chờ xác nhận phòng, kiểm kê, quyền và nghiệm thu MT1–MT3.

**AS-OF · 29/11/2026 · IN_REVIEW.** Công việc chuẩn bị trước M6 theo Roadmap 2.0. Mốc base cục bộ và GitHub PR #36 là `d08d3ffb9a278338338a0aa99a00dc625d874797`. Base này chứa đúng HEAD R5 của PR #34 và main `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be`. Nhánh này xếp trên PR #36 để diff chỉ thể hiện công việc M6. [PR #34](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/34), [PR #35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35), [PR #36](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/36)

## Kiến trúc và ranh giới

| Thành phần | Tái sử dụng và giới hạn |
|---|---|
| Catalog và PostgreSQL | Room và Object có UUID, room code unique, Object quan hệ với Room. State kiểm composite FK theo room, History theo state ID, Outbox và cursor theo room. Public read lọc nguồn được công bố. Giữ schema và service hiện có. |
| Realtime | REST snapshot theo room, WebSocket nhận room UUID, protocol 2 snapshot phân trang và tail theo cursor. Thử hai phòng trên TCP thật. |
| P507 R4/R5 loader | Tên bundle, hash, mapping, spawn, navigation, layout ghế và dev allowlist được ghim theo P507. Adapter hiện hành vẫn phục vụ P507. Registry dùng manifest đã khóa và sidecar. |
| Blender | Tái dùng factory cube/material của G1/G2 và provenance procedural. Bộ khối ghép có thể bố trí sàn, ô tường, cánh cửa, rèm, đồ nội thất, khối thiết bị và đèn. Silhouette chi tiết của bàn/ghế/tủ, thiết bị trần và prop điện tử cần chọn source generator hoặc author riêng sau khảo sát. Palette, texture, bố cục ghế, thông số capsule và art direction R5 thuộc pipeline P507 hiện hành. |
| Viewer/WebXR | Helper xác minh bytes độc lập với React, Three và vòng đời WebXR. Viewer dùng manifest để đặt spawn, bounds và collider cho phòng synthetic. Route theo slug tháo scene và subscription cũ. Adapter P507 giữ camera, ghế và WebXR R5. |

[Kiến trúc](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/12-official-system-architecture.md), [Data model](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/13-data-model.md), [API contracts](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/14-api-contracts.md), [ADR-0001](../decisions/0001-technology-options.md)

## IMPLEMENTED · Contract và registry

[Sidecar R5](p507-r5-room-package.json) minh họa contract version 1, ghép với manifest 3D hiện có qua SHA-256 và kích thước. `room.id` và `room.code` là identity bền vững. `revision` là khóa của phiên bản package và `asset_revision` khớp revision của manifest. `catalog` ánh xạ toàn bộ logical ID đặt trong mô hình sang UUID. `UNPLACED` giữ trong inventory của manifest. Các nhóm mesh con có thể đại diện một ID nghiệp vụ. `structural_supports` liên kết support phi nghiệp vụ với node đã xuất. `interactions` khai báo capability và target. `state_types` dùng ba tên đã có trong API. `entry_points` có thể rỗng nếu chỉ dùng default spawn.

Manifest lưu kích thước đo và ảo, đơn vị mét, tọa độ survey hệ Z-up, gốc góc sàn, chuyển sang glTF `(x,z,-y)`, spawn, bounds, inventory, collision và interaction proxies. Registry kiểm code, phiên bản, checksum, GLB tags, bounds, reference, UUID trùng và drift giữa revisions cùng phòng. Nhiều component collision cho một đối tượng tương tác được hỗ trợ. Checker này xác minh hợp đồng và tính nhất quán của bundle. Kết luận đường đi, clearance theo capsule và Khronos glTF validation cần các lượt kiểm hình học tương ứng cho từng phòng.

`provenance` lưu khai báo nguồn, verification và authorization ref. Chỉ nhận descriptor cục bộ từ người vận hành tin cậy sau khi đối chiếu quyền thực tế. Cờ `approved_local` chỉ cấp quyền đưa bundle vào registry cục bộ của đợt chạy. CLI đọc file, kiểm từng bundle, báo kết quả riêng, trả mã lỗi tổng hợp và giữ bundle hợp lệ trong registry của tiến trình. Registry hiện là in-memory. Catalog DB, server và quyền publication do operator quản lý riêng.

## Quy trình đưa phòng thật vào

1. Tạo một bản [phiếu JSON](field-intake.template.json) cho mỗi phòng trong nơi có quyền. Ghi ảnh tham chiếu theo mỗi góc, các mặt tường, ngưỡng cửa, trần và thiết bị cần tương tác. Mỗi opening ghi tường, khoảng cách đến gốc, rộng/cao, cao độ bậu hoặc cung mở. Mỗi item ghi mã, loại, nguồn, tọa độ, kích thước, hướng, nhu cầu mô hình, capability, quyền và tình trạng đối chiếu.
2. Với mỗi nguồn schedule/equipment/exhibit ghi room/object ID, quan sát có múi giờ, vai trò, cadence, bằng chứng, phạm vi dùng và người xác nhận. Dùng quyền riêng cho lưu cục bộ, dựng, demo, luận văn, website và GitHub. Dùng [field protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) để đối chiếu thiết bị thật và nguồn.
3. Chuyển phiếu đã duyệt sang layout input theo [mẫu kỹ thuật synthetic](../../tools/room_packages/test-survey.json). Producer điền `shell`, `inventory.parts`, spawn, walkable rect, proxies, package identity và provenance. Giữ UUID Catalog đã cấp khi cập nhật model hoặc di chuyển vật. Ghi rõ mọi khác biệt kích thước đo và ảo. Với asset chi tiết đã được duyệt, author và export trong Blender theo cùng manifest/tag contract rồi chạy registry.
4. Export vào thư mục mới. Sau khi tự kiểm manifest và model, assembler ghi room-package.json. Chạy registry với các revision cùng sử dụng để phát hiện drift và xung đột identities. Kiểm visual, đi bộ, thao tác, phần cứng và quyền theo scope trước khi trình owner.
5. Với P507 local/synthetic, dùng CLI trong [D09](../deployment/D09-OPERATIONS.md) để đối chiếu Catalog, đăng ký projection và kích hoạt revision tường minh. Room Context chỉ resolve profile sản phẩm đã kích hoạt. Với phòng synthetic mới dùng CLI trong D09. Đưa phòng thật vào cần dữ liệu, quyền và kiểm thử tương ứng.

```powershell
& .local/tools/blender-4.5.9-windows-x64/blender.exe --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/room_packages/assemble.py -- tools/room_packages/test-survey.json .local/m6/test-room
python tools/room_packages/test_registry.py
python tools/room_packages/registry.py --room docs/m6/p507-r5-room-package.json .local/p507-r5/served --room .local/m6/test-room/room-package.json .local/m6/test-room
```

## Hợp đồng Viewer giữa các phòng

1. Đọc Catalog có phân trang theo scope hiện hành. Tra bundle đã được operator duyệt bằng khóa `(room UUID, package revision)`. Đọc manifest đúng fingerprint rồi dùng [helper](../../apps/web/src/runtime/roomAsset.ts) để lấy GLB đã xác minh ngay trước `GLTFLoader.parse`. Chỉ nhận cấu hình URL từ nguồn tin cậy.
2. Mỗi lần đổi phòng có generation mới và AbortController. Đóng subscription cũ, bỏ callback cũ và kết thúc immersive session đang giữ scene cũ theo lifecycle hiện hành. Nếu decode hoặc attach hoàn tất muộn, hủy scene đó. Release từng resource theo owner của renderer, gồm geometry/material/textures do scene sở hữu cùng listener, collider và input state.
3. Commit scene mới khi identity và revision còn đúng. Set spawn/camera từ manifest. Dùng bounds/collider của phòng mới theo phép đổi trục đã khai báo và bật capability theo target hiện diện. Các phòng không khai báo capability ghế vẫn hoạt động với điều hướng và capability đã đăng ký của mình.
4. Subscribe `/ws/v1/state?room_id=<uuid>` cùng protocol hiện hành. Chấp nhận snapshot/delta của generation và room đang active, xóa state cũ khi switch và lấy snapshot mới khi reconnect/gap. Test lỗi riêng mỗi phòng và nhận diện revision với Catalog.

## Evidence và blocker

- PR #35 live head `7050767215518ff6b46d948f605c77aa71f75a51` ở nhánh Antigravity. Bàn giao mapping 29 ID mở rộng qua dependency #36. Hai nhánh cùng bổ sung ghi chú ở đầu ROADMAP/PROJECT_STATUS, cần giữ cả hai ghi chú khi owner tích hợp.
- Fixture cuối có 7.495 byte sau export. Tổng thư mục ignored `.local/m6` tại lúc đo khoảng 138 MB, chủ yếu là một PostgreSQL test cluster đã dừng. Không có binary mới trong diff.
- Helper kiểm cùng origin, kích thước, SHA-256 và hủy request bằng Node unit test.

- **IMPLEMENTED và kiểm local** Blender 4.5.9 xuất fixture synthetic có UUID/mã khác, một mapped object và không có chair capability. Registry xác minh cả fixture lẫn compact R5 gồm 150 placed và 2 unplaced. Bốn bài unit registry với 10 case dữ liệu lỗi cùng kiểm replay revision, drift và xung đột code.
- **IMPLEMENTED và kiểm local** 11 bài PostgreSQL loopback gồm Catalog visibility/pagination, R5 mapping/state regression và TCP WebSocket hai phòng với cross-room target rejection, CAS conflict, hai delta độc lập và reconnect snapshot. JUnit owner-local `.local/m6/postgres.xml`. Một test cluster riêng dưới `.local/m6` chứa các DB fixture và đã dừng.
- **Frozen identities** R4 GLB `8662ff65af012f547b062c8e5121cdf3fc7269319e5ebce9daef9cd32cf11f49`, manifest `5240cb6674fb93b7ad46205d6788fa6bd0ad7a468a2bf1eb29e255ff7e28afd3`. R5 GLB `0fab4225ea5b965798a4c345b5f78f0ca80e6da70be7bcf6f254119c62663c92`, manifest `290af961c496b7d100b607ffcc2c6a5f44729b5fbac6ca67b82c54815700b7fa`.
- **BLOCKED** Xác nhận đủ ba phòng AIRC, khảo sát và đối chiếu ≥20 đối tượng thật, dữ liệu thực cho ba state type và quyền công bố. Galaxy AR, VR HMD và quy trình nghiệm thu vật lý vẫn chờ. [#1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/1), [#2](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/2), [#3](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/3), [#4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/4), [#5](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/5)
- **NOT RUN** Benchmark, physical XR, MT1–MT3 và sản xuất room thực. M6 và MT1-01 tiếp tục chờ bằng chứng và nghiệm thu độc lập.

### Tái lập phép đo P507 trên dữ liệu thử

1. Chạy `node --test tools/field-summary.test.mjs` từ gốc dự án. Với tệp đầu vào riêng, chạy `node tools/field-summary.mjs input.json`. Có thể truyền đường dẫn đầu ra chưa tồn tại làm tham số thứ hai. Tách `kind` thành `synthetic` hoặc `field`. Báo cáo giữ mã băm đầu vào, mẫu lỗi và trạng thái `NOT_EVALUATED`.
2. Với gói R5 đã kiểm tra và bản dựng `p507-local`, chạy `node apps/web/tests/m6-frames.mjs`. Dùng `--native` khi cần kiểm tra trình điều khiển thật. Chọn thư mục riêng qua `M6_FRAME_OUT`. Mẫu một phòng dài 12 giây sau 3 giây làm nóng chỉ phản ánh nhịp callback, chưa đủ xác nhận FPS hiển thị.
3. Đặt `M6_TRACE=1` khi chạy `node apps/web/tests/admin-viewer-real-e2e.mjs` trên cụm thử riêng. Chỉ bật theo dõi thời điểm commit ở cụm tạm. Với từng loại quan sát, đối chiếu lịch sử, thông báo và bản đọc lại ở tab thứ hai. Ghi thời điểm nguồn mô phỏng, nhập liệu, commit, nhận thông báo và quan sát hiển thị tương ứng t0–t4. Chọn thư mục riêng qua `M3_ADMIN_VIEWER_OUT`. Gỡ biến sau khi thử. Không đưa dữ liệu thô vào Git.
4. Chạy `test_product_oracle.py` với PostgreSQL thử nghiệm đã kiểm tra định danh. Nếu cần bằng chứng, đặt `AIRC_PRODUCT_ORACLE_OUT` tới thư mục riêng trống. Chỉ so sánh các ID cùng phạm vi. Không dùng kết quả M4 để kết luận cho Product.

Bước chuẩn bị TC-17 dùng [Field Protocol](../closure/FIELD-AND-KPI-PROTOCOL.md#nghiệm-thu-m6) và điều kiện gốc. Candidate nhiều phòng synthetic chỉ kiểm registry, Room Context, huỷ WS cũ và ràng buộc RoomVisit. Bộ ca agent bắt đầu từ P507, tra cứu source/version và placement qua cùng context. Hai ghế UNPLACED giữ trong inventory lịch sử ngoài `catalog` của sidecar. Tách báo cáo kỹ thuật về frames/traces/oracle khỏi chỉ số agent và nghiệm thu phòng thật. [Synthetic fixture](../design/D05-DATABASE.md#dữ-liệu-phương-án-c-chờ-duyệt) · [D08](../testing/D08-TEST-RTM.md).

### Chuẩn bị hai phòng tiếp theo ngày 31/12/2026

Dùng cùng field-intake.template.json cho từng phòng được AIRC xác nhận. Không tạo phòng thật từ mã dự kiến. Trước khi dựng, kiểm người quan sát, thời điểm có múi giờ, gốc tọa độ, ba kích thước, dung sai, cửa, ảnh có quyền và mã kiểm kê. Tham chiếu riêng lịch, trạng thái và trưng bày. Quyền lưu nội bộ, dựng hình, demo, luận văn, web và GitHub tách biệt. Thiếu quyền giữ PENDING, không xuất bản.

Dùng tools/field-summary.mjs với phiếu survey_input_version 1 để kiểm tra thiếu dữ liệu theo trường trước khi đối chiếu thủ công. Đầu ra chỉ thống kê và tên trường, không xuất tên phòng, ảnh, người quan sát hoặc giá trị nguồn. Không dùng kết quả này để kích hoạt phòng. Sau xác minh thủ công, kiểm registry, ánh xạ UUID và đi từng phòng, chuyển qua lại khi đang có phiên, bảo đảm bỏ kết nối cũ. Tổng kiểm kê phải đối chiếu vật thật duy nhất trên toàn bộ tập phòng.

Chạy từ thư mục gốc với lệnh `node tools/field-summary.mjs docs/m6/field-intake.template.json` để xem các trường còn thiếu. Khi đã được cấp quyền, truyền đường dẫn nội bộ thay cho mẫu. Có thể dùng mảng phiếu phiên bản 1 để so mã và UUID trùng giữa các phòng. Phiếu chứa tham chiếu nguồn dạng chuỗi. Các mục quyền ngoài giá trị APPROVED cần được xem xét, kể cả khi đã duyệt một phạm vi khác. Danh sách không rỗng vẫn cần kiểm tính đúng đắn và quyền sử dụng từng dòng. Không đẩy dữ liệu thực địa lên kho mã.
