# D03 — Phân tích nghiệp vụ và Use Case

**Phiên bản 1.3 · 03/12/2026 · IN_REVIEW**

[Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

**System boundary.** Browser, FastAPI, PostgreSQL và Room Package tạo thành hệ thống kỹ thuật. Khách điều khiển qua browser. Admin xác thực để thực hiện thao tác manual-first. Maintainer kích hoạt revision Room Package trên DB synthetic và vận hành launcher. AIRC và giảng viên cung cấp dữ liệu/quyền/protocol ngoài runtime. [Actors và thuật ngữ](../requirements/D02-SRS.md) · [Use case và hoạt động](../design/DIAGRAMS.md#bảng-biểu-đồ) · [RTM](../testing/D08-TEST-RTM.md).

## Nhóm Use Case và actor

DIA-03–06 trình bày phạm vi và association theo từng vai trò. Bảng sau tra mục tiêu; Điều kiện trước và ngoại lệ được đặc tả riêng.

| ID | Mục tiêu · primary / supporting | Trigger · điều kiện trước | Luồng thành công | Nhánh lỗi/thay thế · hậu điều kiện · chấp nhận |
| --- | --- | --- | --- | --- |
| UC-01 | Mở phòng · khách / Catalog | Chọn Spaces và P507; trang local sẵn sàng | Xem danh sách → chọn P507 → Viewer tải asset và trạng thái riêng | Phòng chưa khảo sát hiển thị khóa. Sau khi vào đúng route, lỗi API không đổi sang phòng giả. FR-01. |
| UC-02 | Điều hướng Web3D · khách / renderer | Canvas có focus và WebGL sẵn sàng | Chọn chế độ xem, kéo để nhìn, dùng WASD, reset theo nhu cầu | Va chạm giới hạn chuyển động. Nếu WebGL lỗi, danh sách còn dùng được. Chọn item giữ camera. FR-02. |
| UC-03 | Xem đối tượng · khách / Catalog | Chọn raycast hoặc item đã bố trí | Giải logical ID, đối chiếu mapping/metadata, mở inspector | Sai hoặc thiếu mapping hiển thị lỗi hợp lệ; chỉ gắn verified sau khi đủ 150 ánh xạ. FR-03. |
| UC-04 | Tương tác ghế · khách / chair controller | Chọn ghế đã bố trí và thao tác hợp lệ | Kéo ra → ngồi → đứng dậy → cất | Không cất khi đang ngồi hoặc quỹ đạo bị cản. Trạng thái sau cùng đồng nhất với collider và mesh. FR-04. |
| UC-05 | Đọc trạng thái public · khách / API | Mở phòng hoặc inspector khi có Catalog hợp lệ | Đọc Replica public, hiển thị trạng thái, tuổi, nguồn và freshness | Thiếu dữ liệu thể hiện unseeded/unavailable hoặc stale phù hợp; private không xuất hiện. FR-05. |
| UC-06 | Vào/thoát XR · khách / browser XR | Capability tương thích, người dùng bấm nút | Mở phiên; AR đặt tabletop qua hit-test khi hỗ trợ; VR dùng controller; kết thúc và phục hồi Web3D | Từ chối hoặc context loss hiển thị trạng thái phù hợp và dọn tài nguyên. Field #4/#5 còn chờ. FR-06. |
| UC-07 | Phục hồi asset · khách / Vite, Room Package | Tải lỗi hoặc hash lệch | Thấy unavailable, thử từ danh sách và bấm retry sau khi asset được khôi phục | Không chọn revision khác. Cảnh chỉ render sau khi kiểm bundle. FR-07. |
| UC-08 | Xác thực · Admin / FastAPI | Mở Admin ở origin loopback được cấu hình | Gửi thông tin đăng nhập, nhận cookie và CSRF, mở operator panel | 401/403 báo phù hợp. Hết phiên hoặc logout khóa phiên cũ, thao tác ghi cần CSRF. FR-08, NFR-02. |
| UC-09 | Duy trì danh mục · Admin / PostgreSQL | Đã đăng nhập và có quyền | Tạo bản ghi manual, chỉnh sửa đúng version, xác nhận archive | 409 giữ dữ liệu người dùng đang sửa. Bản ghi archive ẩn khỏi public, identity không tái sử dụng. FR-09. |
| UC-10 | Ghi quan sát · Admin / CLI, PostgreSQL | Có nguồn, timestamp, expected version | Validate → ghi current/history/outbox phù hợp visibility → commit | Sai version 409 giữ draft. Public synthetic qua CLI, private Admin tách riêng. FR-10. |
| UC-11 | Xem tiến trình lịch sử · Admin hoặc khách / API | Chọn bản ghi thuộc quyền | Tải trang lịch sử theo version, so sánh giá trị và provenance | Khi hidden hoặc ranh giới thay đổi, từ chối hoặc lọc đúng scope. Không leak private. FR-11. |
| UC-12 | Đồng bộ lại · khách hoặc Admin / Dispatcher | Kết nối WS, thay đổi hoặc reconnect | Viewer áp snapshot/delta. Admin làm mới REST khi có invalidation. Hai kênh phục hồi riêng. | Gap/loss hiện stale và giữ giá trị đã kiểm chứng; recovery không reset camera. FR-12. |
| UC-13 | Ghi phiên synthetic · khách fixture / API | Đồng ý từ fixture M4 đã bật | Tạo intent → tạo phiên → xác nhận server event → lưu resume view | Retry cùng intent không sinh phiên thứ hai. Tắt gate thì phiên không tạo. FR-13. |
| UC-14 | Khôi phục phiên · khách fixture / storage, API | Reload khi có định danh phiên và proof | Đọc bản local, xác nhận GET, ghép queue chưa ACK | Proof hết hiệu lực hoặc storage thất bại có nhánh lỗi, dữ liệu chưa ACK được xử lý theo UI hiện hành. FR-14. |
| UC-15 | Đồng bộ offline · khách fixture / API | Có phiên và mất/kết nối lại mạng | Giữ event với ID ổn định, gửi lại batch, loại event ACK, gửi terminal | ACK thất lạc được retry; giữ thứ tự/ID và chỗ terminal sau 128 tác vụ chờ. FR-15. |
| UC-16 | Ghi phiên AIRC · khách | Local synthetic có gate | Opt-in tường minh, lưu lượt ghé và tương tác theo package revision | Proof hết hạn hoặc scope thay đổi thì dừng ghi. Policy dữ liệu thật còn chờ. FR-16. |
| UC-17 | Gửi câu hỏi hoặc đánh giá · khách / Admin | Local synthetic có gate | Chọn ngữ cảnh và consent riêng, gửi qua intent rồi nhận biên nhận | Scope thật chờ chính sách. FR-17. |
| UC-18 | Báo cáo/export · Admin / Visitor API | Có session synthetic, đã đăng nhập | Lọc ngày UTC, xem số liệu/chi tiết, xuất CSV hoặc JSON | Cửa sổ sai bị từ chối. Count và event IDs đối chiếu được với oracle. FR-18. |
| UC-19 | Onboard và nghiệm thu room · maintainer / AIRC, registry | Bundle khóa hash, database disposable, quyền dữ liệu phù hợp | Xác minh package → apply migration → onboard 150 ID → đối chiếu Catalog → lập phép đo | Sai UUID/revision/hash hoặc mapping không hoàn chỉnh thì dừng. R5 local có thật, ≥3 phòng và protocol KPI chờ field. DR-01, NFR-03/04. |
| UC-20 | Dừng hoặc xóa phiên M4 · khách fixture | Phiên đã được xác thực bằng proof | Kết thúc để giữ lịch sử hoặc xác nhận xóa để thu hồi proof | Thiếu ACK hiển thị đang chờ. Sau xóa, proof và queue của phiên mất hiệu lực. FR-19. |
| UC-21 | Công bố quan sát synthetic · maintainer | DB/revision được xác nhận, payload hợp lệ | Chạy CLI guarded và đọc receipt sau commit | CAS sai hoặc provenance sai dừng trước công bố. FR-20. |

## Mô hình nghiệp vụ

DIA-11 mô hình hóa các thực thể nghiệp vụ; keys và ràng buộc vật lý tra D05.

**Domain model.** Room chứa Object có UUID và logical ID đối chiếu manifest. Asset revision là đầu vào định danh/tính toàn vẹn. CurrentState đọc theo kind và chủ thể, StateHistory lưu phiên bản, Outbox nối giao dịch với replica. AdminAccount sở hữu AdminSession. VisitorSession và VisitorEvent chỉ đại diện phiên synthetic hiện có. [D05](../design/D05-DATABASE.md)

**Lifecycle.** XR có capability check, entering, active và phục hồi. Đồng bộ chuyển từ tải sang verified/connected, stale sau mất liên lạc, rồi đọc lại. Visitor có opt-in, active, terminal đang chờ/đã ACK, và recovery nếu proof còn hiệu lực. [D04](../design/D04-SDD.md) · [Biểu đồ trạng thái](../design/DIAGRAMS.md)

## Đặc tả nghiệp vụ

Phạm vi các UC AS-IS là P507 local hoặc fixture M4 khi được nêu. D08 ghi test, môi trường và kết quả theo checkpoint.

### UC-01 · Mở P507

**Actor và điểm bắt đầu.** Khách; mở Spaces trong bản local. **Tiền điều kiện.** Trang Home hoặc Spaces sẵn sàng. **Hậu điều kiện thành công.** P507 mở đúng route; placeholder giữ nguyên trạng thái khóa.

1. Đi từ Home vào Spaces.
2. Chọn P507.
3. Viewer mở route và tải asset, Catalog độc lập.

**Luồng thay thế và ngoại lệ.** 2. Phòng khóa hiển thị lý do; 3. Lỗi asset chuyển UC-07, lỗi API giữ Web3D hợp lệ.

**Truy vết.** FR-01, NFR-01 · TC-01, TC-16. AS-IS, xem mức bằng chứng tại D08.

### UC-02 · Điều hướng Web3D

**Actor và điểm bắt đầu.** Khách; đặt focus vào canvas. **Tiền điều kiện.** WebGL và asset đã sẵn sàng. **Hậu điều kiện thành công.** Góc nhìn thay đổi trong vùng cho phép.

1. Tập trung canvas.
2. Kéo để đổi hướng nhìn hoặc dùng WASD.
3. Chọn đối tượng hoặc reset khi cần.

**Luồng thay thế và ngoại lệ.** 2. Collider chặn bước cắt qua vật; 3. Selection giữ pose. Không có WebGL thì dùng danh sách.

**Truy vết.** FR-02, NFR-05 · TC-02, TC-06, TC-17. AS-IS, xem mức bằng chứng tại D08.

### UC-03 · Chọn và xem vật thể

**Actor và điểm bắt đầu.** Khách; chọn từ list hoặc raycast. **Tiền điều kiện.** Logical ID nằm trong asset bố trí. **Hậu điều kiện thành công.** Inspector dùng identity được mapping hoặc hiển thị trạng thái chưa xác minh.

1. Lấy logical ID từ item hoặc hit.
2. Resolve qua mapping đã reconcile.
3. Hiện mô tả và trạng thái cho đúng đối tượng.

**Luồng thay thế và ngoại lệ.** 2. Catalog thiếu hoặc invalid vẫn giữ vật thể local và báo trạng thái; 3. Dữ liệu public mới được hiện.

**Truy vết.** FR-03 · TC-03. AS-IS, xem mức bằng chứng tại D08.

### UC-04 · Tương tác ghế

**Actor và điểm bắt đầu.** Khách; chọn một ghế. **Tiền điều kiện.** Ghế R5 có ID và controller đang khả dụng. **Hậu điều kiện thành công.** Mesh, occupancy và collider đồng bộ.

1. Yêu cầu kéo ghế và kiểm quỹ đạo.
2. Yêu cầu ngồi trên ghế đã kéo.
3. Đứng dậy và đưa ghế về vị trí cất.

**Luồng thay thế và ngoại lệ.** 1/3. Va chạm chặn thao tác; 3. Xử lý đứng trước khi cho cất. Điều kiện khác nhau theo Web3D, AR và VR.

**Truy vết.** FR-04 · TC-04. Kỹ thuật, bố cục mô phỏng đã được chấp nhận theo PR #41, kiểm chứng thực địa theo D08.

### UC-05 · Đọc trạng thái công khai

**Actor và điểm bắt đầu.** Khách; vào Viewer hoặc inspector. **Tiền điều kiện.** Catalog khớp Room Package. **Hậu điều kiện thành công.** Trạng thái hiện với provenance và thời điểm.

1. Tải Catalog ban đầu qua REST.
2. Kiểm 150 ánh xạ authoritative.
3. Subscribe public WS, áp snapshot/delta.
4. Chiếu state room hoặc object vào inspector.

**Luồng thay thế và ngoại lệ.** 2. Thiếu seed, sai mapping hoặc lỗi API được thể hiện riêng; 3. Gap chuyển UC-12. Private nằm ngoài phạm vi đọc.

**Truy vết.** FR-05 · TC-05. AS-IS, xem mức bằng chứng tại D08.

### UC-06 · Trải nghiệm AR/VR

**Actor và điểm bắt đầu.** Khách; kích hoạt từ nút XR. **Tiền điều kiện.** Browser probe mode hỗ trợ và được cấp quyền. **Hậu điều kiện thành công.** Phiên được đóng và Web3D phục hồi.

1. Probe capability và nhận user activation.
2. Yêu cầu phiên theo mode được chọn.
3. AR đặt tabletop khi có hit-test; VR điều hướng và chọn bằng controller.
4. Thoát phiên, dọn tài nguyên và cho vào lại.

**Luồng thay thế và ngoại lệ.** 2. Permission/unsupported giữ điều hướng web; 3. Thiếu hit-test báo điều kiện khả dụng; 4. Context loss khởi tạo recovery. Thiết bị thật BLOCKED.

**Truy vết.** FR-06, NFR-05 · TC-06, TC-17. Emulator, thiết bị thật BLOCKED.

### UC-07 · Khôi phục khi asset lỗi

**Actor và điểm bắt đầu.** Khách; nhận trạng thái unavailable. **Tiền điều kiện.** Viewer đã vào route P507. **Hậu điều kiện thành công.** Canvas chỉ bật lại sau verify.

1. Thông báo trạng thái asset.
2. Cho phép duyệt danh sách và dùng retry.
3. Xác minh manifest, hash, kích thước và phân tích scene trước mount.

**Luồng thay thế và ngoại lệ.** 3. Asset tiếp tục thiếu hoặc sai thì giữ list. Dọn tác vụ/tài nguyên nếu rời route.

**Truy vết.** FR-07 · TC-07. AS-IS, xem mức bằng chứng tại D08.

### UC-08 · Xác thực và kết thúc phiên Admin

**Actor và điểm bắt đầu.** Operator; mở Admin. **Tiền điều kiện.** Profile local và origin được cấu hình. **Hậu điều kiện thành công.** Session xác thực, logout thu hồi phiên.

1. Gửi credentials tại form.
2. Đọc session/cookie và CSRF cho thao tác ghi.
3. Sử dụng Admin rồi logout.

**Luồng thay thế và ngoại lệ.** 1. Credentials sai hoặc vượt giới hạn trả lỗi; 2. Origin hoặc CSRF sai bị từ chối; 3. Hết hạn yêu cầu đăng nhập lại.

**Truy vết.** FR-08, NFR-02 · TC-08. AS-IS, xem mức bằng chứng tại D08.

### UC-09 · Duy trì danh mục

**Actor và điểm bắt đầu.** Operator; chọn Catalog. **Tiền điều kiện.** Session và quyền ghi hợp lệ. **Hậu điều kiện thành công.** Catalog cập nhật revision, UUID ổn định.

1. Tạo hoặc chọn bản ghi manual.
2. Sửa metadata với revision tương ứng.
3. Xác nhận archive nếu cần ẩn khỏi public.

**Luồng thay thế và ngoại lệ.** 2. Xung đột giữ draft; 3. Archive thay đổi visibility. Audit và dữ liệu private theo quyền.

**Truy vết.** FR-09 · TC-09. AS-IS, xem mức bằng chứng tại D08.

### UC-10 · Ghi quan sát có phiên bản

**Actor và điểm bắt đầu.** Operator; gửi quan sát private. **Tiền điều kiện.** Subject hợp lệ, version, nguồn và thời điểm đã có. **Hậu điều kiện thành công.** Ghi giá trị và lịch sử private nhất quán.

1. Nhập state đúng type.
2. Gửi expected version với yêu cầu xác thực.
3. Kiểm phiên bản và commit giao dịch.
4. Đọc kết quả và lịch sử trong Admin.

**Luồng thay thế và ngoại lệ.** 2. Value sai bị validation từ chối; 3. CAS conflict trả 409. Maintainer có quy trình riêng qua CLI chỉ để công bố synthetic đã cho phép.

**Truy vết.** FR-10, DR-02 · TC-10, TC-12. AS-IS, xem mức bằng chứng tại D08.

### UC-11 · Đọc lịch sử trạng thái

**Actor và điểm bắt đầu.** Operator hoặc khách; chọn phiên bản. **Tiền điều kiện.** Target và quyền đọc đúng kênh. **Hậu điều kiện thành công.** Hiển thị lịch sử cùng source theo thứ tự version.

1. Chọn đối tượng và state type.
2. Đọc history với after_version.
3. Nếu còn trang, dùng cursor phiên bản để tiếp tục.

**Luồng thay thế và ngoại lệ.** 2. Subject bị ẩn hoặc sai scope trả từ chối/không tìm thấy; 3. Kết thúc khi hết trang.

**Truy vết.** FR-11 · TC-10. AS-IS, xem mức bằng chứng tại D08.

### UC-12 · Đồng bộ và phục hồi trạng thái

**Actor và điểm bắt đầu.** Khách hoặc Operator; kết nối hoặc mất stream. **Tiền điều kiện.** Viewer có Catalog hợp lệ, Admin có session. **Hậu điều kiện thành công.** Viewer reconverge theo snapshot; Admin có dữ liệu mới theo quyền.

1. Viewer kết nối public WS và áp snapshot đã đủ chunk.
2. Áp delta mới và hiện heartbeat/freshness.
3. Admin nhận invalidation private và đọc snapshot qua REST.
4. Trong lỗi, hiện stale và kết nối lại.

**Luồng thay thế và ngoại lệ.** 1/2. Duplicate không lặp state, chuỗi lỗi yêu cầu snapshot mới; 3. Hết session khóa dữ liệu Admin; 4. Giữ camera và bối cảnh chọn.

**Truy vết.** FR-12 · TC-11. AS-IS, xem mức bằng chứng tại D08.

### UC-13 · Bắt đầu phiên synthetic

**Actor và điểm bắt đầu.** Khách fixture; chọn opt-in. **Tiền điều kiện.** DEV gate và disposable DB sẵn sàng. **Hậu điều kiện thành công.** Một phiên và một server session_start cho mỗi intent tiêu thụ.

1. Hiển thị scope và nhận đồng ý.
2. Chuẩn bị intent và cookie.
3. Tạo session với cùng attempt.
4. Lưu dữ liệu resume sau khi nhận proof.

**Luồng thay thế và ngoại lệ.** 2/3. Retry cùng intent duy trì identity. Gate tắt hoặc nguồn sai bị từ chối; 4. Lỗi lưu báo trạng thái thay vì tuyên bố phục hồi.

**Truy vết.** FR-13 · TC-12. AS-IS, xem mức bằng chứng tại D08.

### UC-14 · Khôi phục sau reload

**Actor và điểm bắt đầu.** Khách fixture; load lại page hoặc đổi tab. **Tiền điều kiện.** Có metadata local và proof còn hiệu lực. **Hậu điều kiện thành công.** Khôi phục với dữ liệu server và queue chưa ACK.

1. Đọc metadata và queue đã lưu.
2. Đối chiếu phiên qua GET.
3. Đồng bộ tab và gửi lại event chưa ACK.

**Luồng thay thế và ngoại lệ.** 2. Proof hết hạn/thu hồi thì ngừng nhận phiên, hiển thị lỗi hoặc yêu cầu opt-in mới; 3. Storage lỗi hoặc offline giữ trạng thái phù hợp.

**Truy vết.** FR-14 · TC-12. AS-IS, xem mức bằng chứng tại D08.

### UC-15 · Đồng bộ hàng đợi M4

**Actor và điểm bắt đầu.** Khách fixture; tương tác hoặc mạng trở lại. **Tiền điều kiện.** Phiên synthetic hoạt động. **Hậu điều kiện thành công.** Các client ID tồn tại đúng một lần trong oracle.

1. Tạo ID ổn định, xếp hàng event allowlist.
2. Gửi batch trong giới hạn transport.
3. Giữ tới ACK hợp lệ và chỉ bỏ đúng ID đã ACK.
4. Đặt terminal vào slot riêng khi dừng.

**Luồng thay thế và ngoại lệ.** 2. Offline giữ queue; 413 giảm kích thước batch theo client; 3. Mất ACK gửi lại cùng ID; 4. Hàng chờ legacy 128 vẫn có slot kết thúc.

**Truy vết.** FR-15, DR-02 · TC-12, TC-10. AS-IS, xem mức bằng chứng tại D08.

### UC-16 · Lưu phiên khách AIRC

**Actor và điểm bắt đầu.** Khách chọn bắt đầu ghi phiên. **Tiền điều kiện.** Gate local/synthetic bật, Room Package đã active, mapping hợp lệ, browser có Web Locks và storage. **Hậu điều kiện thành công.** Một session có lần ghé đầu và proof HttpOnly.

1. Giải thích mục đích và tùy chọn từ chối.
2. Nhận đồng thuận riêng trước khi gửi intent và mở phiên.
3. Ghi thao tác theo lượt ghé hiện hành. Khi chuyển phòng có thể resolve, flush hàng đợi trước transition.
4. Reload khôi phục bằng proof. Khách có thể kết thúc hoặc xác nhận xóa phiên.

**Luồng thay thế và ngoại lệ.** Từ chối vẫn tham quan. Nếu timeout, retry cùng ID. Proof mất hoặc hết hạn thì dừng ghi và thông báo phạm vi xóa local. Các quyết định về dữ liệu thật và báo cáo sản phẩm cần quyền riêng.

**Truy vết.** FR-16 · TC-13. Local/synthetic, xem giới hạn kiểm chứng ở D08.

### UC-17 · Gửi câu hỏi hoặc phản hồi

**Actor và điểm bắt đầu.** Khách mở panel hỗ trợ. **Tiền điều kiện.** Capability local bật và context phòng hợp lệ. **Hậu điều kiện thành công.** Máy chủ xác nhận đúng lượt gửi sau commit.

1. Chọn câu hỏi hoặc đánh giá, đối chiếu phạm vi đã điền sẵn và đồng thuận riêng.
2. Nhập câu hỏi plain text, hoặc chấm điểm hài lòng và các mục tùy chọn.
3. Gửi qua intent và giữ nguyên ID khi thử lại. Xóa bằng proof giới hạn theo lượt gửi.
4. Operator đọc dữ liệu. Câu hỏi có thể chuyển trạng thái hoặc mở lại với expected revision.

**Luồng thay thế và ngoại lệ.** Khách có thể gửi với tracking tắt. Proof hết hạn thì máy chủ từ chối xóa. Nếu status xung đột, Admin nạp bản mới và hiển thị lỗi.

**Truy vết.** FR-17 · TC-13, môi trường local/synthetic.

### UC-18 · Đọc và xuất báo cáo

**Actor và điểm bắt đầu.** Operator; mở tab báo cáo. **Tiền điều kiện.** Login hợp lệ, local Admin/Visitor cùng bật. **Hậu điều kiện thành công.** Kết quả tái tính được theo oracle synthetic.

1. Nhập ngày UTC bắt đầu và đến trước ngày kết thúc.
2. Xem page và chi tiết.
3. Chọn CSV/JSON và gửi export với CSRF.

**Luồng thay thế và ngoại lệ.** 1. Ngày/limit ngoài giới hạn bị từ chối; 3. Export vượt cap yêu cầu thu hẹp cửa sổ; dữ liệu chỉ có synthetic_local.

**Truy vết.** FR-18 · TC-14. AS-IS, xem mức bằng chứng tại D08.

### UC-19 · Onboard Room Package

**Actor và điểm bắt đầu.** Maintainer; nhận bundle đã khóa. **Tiền điều kiện.** DB disposable và quyền dữ liệu hợp lệ. **Hậu điều kiện thành công.** 150 ID được onboard với revision mục tiêu.

1. Verify descriptor, manifest, hash và registry.
2. Apply migrations qua DB guard.
3. Chạy onboard đúng DB và revision.
4. Đối chiếu mapping và lưu evidence.

**Luồng thay thế và ngoại lệ.** 1/3. Drift bị chặn trước commit; 4. Vòng nghiệm thu phòng thật, inventory và KPI chờ khảo sát/quyền/protocol.

**Truy vết.** DR-01, NFR-03, NFR-04, NFR-06 · TC-15, TC-17. Kỹ thuật một phòng, field/KPI BLOCKED.

### UC-20 · Dừng ghi hoặc xóa phiên M4

**Actor và điểm bắt đầu.** Khách fixture; chọn dừng hoặc xóa. **Tiền điều kiện.** Phiên synthetic đã có proof. **Hậu điều kiện thành công.** Dừng giữ lịch sử; xóa thu hồi quyền phục hồi.

1. Chọn dừng và xếp event kết thúc.
2. Chờ ACK terminal để xác nhận trạng thái.
3. Khi chọn xóa, xác nhận rồi gửi DELETE.
4. Bỏ trạng thái phiên local sau khi xóa thành công.

**Luồng thay thế và ngoại lệ.** 2. Thiếu ACK giữ trạng thái đang chờ; 3. Proof sai bị từ chối. Sau xóa, thử lại proof/intent cũ không khôi phục được phiên đã xóa.

**Truy vết.** FR-19 · TC-12. AS-IS, xem mức bằng chứng tại D08.

### UC-21 · Công bố quan sát synthetic

**Actor và điểm bắt đầu.** Maintainer nhận quan sát synthetic hợp lệ cho buổi demo. **Tiền điều kiện.** Đúng DB loopback, revision Catalog đã được onboard. **Hậu điều kiện thành công.** Receipt tương ứng với giao dịch đã commit và trạng thái public có thể đồng bộ sau đó.

1. Kiểm chuỗi định danh subject, loại và nguồn.
2. Gọi CLI với DB/revision được xác nhận và expected version.
3. Đọc receipt, đối chiếu History và Viewer theo UC-05.

**Ngoại lệ và quyền.** Mismatch, CAS hoặc lỗi ghi khiến transaction dừng hoặc rollback. Retry đúng semantics idempotency giữ kết quả tương ứng. Admin private thuộc UC-10. **Truy vết.** FR-20 · TC-05, TC-10. AS-IS, scope synthetic.
