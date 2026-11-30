# D03 — Phân tích nghiệp vụ và Use Case

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật `67411c9` · IN_REVIEW**

**System boundary.** Browser, FastAPI, PostgreSQL và Room Package tạo thành hệ thống kỹ thuật. Khách điều khiển qua browser. Admin xác thực để thực hiện thao tác manual-first. Maintainer vận hành CLI và môi trường; AIRC và giảng viên cung cấp dữ liệu/quyền/protocol ngoài runtime. [Actors và thuật ngữ](../requirements/D02-SRS.md) · [Use case và hoạt động](../design/DIAGRAMS.md#bảng-biểu-đồ) · [RTM](../testing/D08-TEST-RTM.md).

| ID | Mục tiêu · primary / supporting | Trigger · điều kiện trước | Luồng thành công | Nhánh lỗi/thay thế · hậu điều kiện · chấp nhận |
| --- | --- | --- | --- | --- |
| UC-01 | Mở phòng · khách / Catalog | Chọn Spaces và P507; trang local sẵn sàng | Xem danh sách → chọn P507 → Viewer tải asset và trạng thái riêng | Phòng chưa khảo sát hiển thị khóa. Sau khi vào đúng route, lỗi API không đổi sang phòng giả. FR-01. |
| UC-02 | Điều hướng Web3D · khách / renderer | Canvas có focus và WebGL sẵn sàng | Chọn chế độ xem, kéo để nhìn, dùng WASD, reset theo nhu cầu | Va chạm giới hạn chuyển động. Nếu WebGL lỗi, danh sách còn dùng được. Chọn item giữ camera. FR-02. |
| UC-03 | Xem đối tượng · khách / Catalog | Chọn raycast hoặc item đã bố trí | Giải logical ID, đối chiếu mapping/metadata, mở inspector | Sai hoặc thiếu mapping hiển thị lỗi hợp lệ; chỉ gắn verified sau khi đủ 150 ánh xạ. FR-03. |
| UC-04 | Tương tác ghế · khách / chair controller | Chọn ghế đã bố trí và thao tác hợp lệ | Kéo ra → ngồi → đứng dậy → cất | Không cất khi đang ngồi hoặc quỹ đạo bị cản. Trạng thái sau cùng đồng nhất với collider và mesh. FR-04. |
| UC-05 | Đọc trạng thái public · khách / API | Mở phòng hoặc inspector khi có Catalog hợp lệ | GET replica, hiện loại trạng thái, tuổi, nguồn và freshness | Thiếu dữ liệu thể hiện unseeded/unavailable hoặc stale phù hợp; private không xuất hiện. FR-05. |
| UC-06 | Vào/thoát XR · khách / browser XR | Capability tương thích, người dùng bấm nút | Mở phiên; AR đặt tabletop qua hit-test khi hỗ trợ; VR dùng controller; kết thúc và phục hồi Web3D | Từ chối hoặc context loss hiển thị trạng thái phù hợp và dọn tài nguyên. Field #4/#5 còn chờ. FR-06. |
| UC-07 | Phục hồi asset · khách / Vite, Room Package | Tải lỗi hoặc hash lệch | Thấy unavailable, thử từ danh sách và bấm retry sau khi asset được khôi phục | Không chọn revision khác. Cảnh chỉ render sau khi kiểm bundle. FR-07. |
| UC-08 | Xác thực · Admin / FastAPI | Mở Admin ở origin loopback được cấu hình | Gửi thông tin đăng nhập, nhận cookie và CSRF, mở operator panel | 401/403 báo phù hợp. Hết phiên hoặc logout khóa phiên cũ, thao tác ghi cần CSRF. FR-08, NFR-02. |
| UC-09 | Duy trì danh mục · Admin / PostgreSQL | Đã đăng nhập và có quyền | Tạo bản ghi manual, chỉnh sửa đúng version, xác nhận archive | 409 giữ dữ liệu người dùng đang sửa. Bản ghi archive ẩn khỏi public, identity không tái sử dụng. FR-09. |
| UC-10 | Ghi quan sát · Admin / CLI, PostgreSQL | Có nguồn, timestamp, expected version | Validate → ghi current/history/outbox phù hợp visibility → commit | Sai version 409 giữ draft. Public synthetic qua CLI, private Admin tách riêng. FR-10. |
| UC-11 | Xem tiến trình lịch sử · Admin hoặc khách / API | Chọn bản ghi thuộc quyền | Tải trang lịch sử theo version, so sánh giá trị và provenance | Khi hidden hoặc ranh giới thay đổi, từ chối hoặc lọc đúng scope. Không leak private. FR-11. |
| UC-12 | Đồng bộ lại · khách hoặc Admin / Dispatcher | Kết nối WS, thay đổi hoặc reconnect | Áp dụng snapshot/cursor → xử lý delta → refresh/resync khi cần | Gap/loss hiện stale và giữ giá trị đã kiểm chứng; recovery không reset camera. FR-12. |
| UC-13 | Ghi phiên synthetic · khách fixture / API | Đồng ý từ fixture M4 đã bật | Tạo intent → tạo phiên → xác nhận server event → lưu resume view | Retry cùng intent không sinh phiên thứ hai. Tắt gate thì phiên không tạo. FR-13. |
| UC-14 | Khôi phục phiên · khách fixture / storage, API | Reload khi có định danh phiên và proof | Đọc bản local, xác nhận GET, ghép queue chưa ACK | Proof hết hiệu lực hoặc storage thất bại có nhánh lỗi, dữ liệu chưa ACK được xử lý theo UI hiện hành. FR-14. |
| UC-15 | Đồng bộ offline · khách fixture / API | Có phiên và mất/kết nối lại mạng | Giữ event với ID ổn định, gửi lại batch, loại event ACK, gửi terminal | ACK thất lạc được retry; giữ thứ tự/ID và chỗ terminal sau 128 tác vụ chờ. FR-15. |
| UC-16 | Ghi phiên P507 · khách / Admin | TO-BE, cần policy đã duyệt | Dự kiến cho opt-in rõ ràng rồi ghi các event được duyệt | Khi chưa có policy, nút tạo phiên khóa. Cần chốt revoke, TTL, retention và proof recovery. FR-16. |
| UC-17 | Gửi câu hỏi/feedback · khách / Admin | TO-BE, cần quyền và contract | Dự kiến nhập, kiểm giới hạn, gửi và cho quyền review/xóa | Nút gửi khóa khi thiếu backend. Chưa quyết định dữ liệu free text và export. FR-17. |
| UC-18 | Báo cáo/export · Admin / Visitor API | Có session synthetic, đã đăng nhập | Lọc ngày UTC, xem số liệu/chi tiết, xuất CSV hoặc JSON | Cửa sổ sai bị từ chối. Count và event IDs đối chiếu được với oracle. FR-18. |
| UC-19 | Onboard và nghiệm thu room · maintainer / AIRC, registry | Bundle khóa hash, database disposable, quyền dữ liệu phù hợp | Xác minh package → apply migration → onboard 150 ID → đối chiếu Catalog → lập phép đo | Sai UUID/revision/hash hoặc mapping không hoàn chỉnh thì dừng. R5 local có thật, ≥3 phòng và protocol KPI chờ field. DR-01, NFR-03/04. |

**Domain model.** Room chứa Object có UUID và logical ID đối chiếu manifest. Asset revision là đầu vào định danh/tính toàn vẹn. CurrentState đọc theo kind và chủ thể, StateHistory lưu phiên bản, Outbox nối giao dịch với replica. AdminAccount sở hữu AdminSession. VisitorSession và VisitorEvent chỉ đại diện phiên synthetic hiện có. [D05](../design/D05-DATABASE.md)

**Lifecycle.** XR có capability check, entering, active và phục hồi. Đồng bộ chuyển từ tải sang verified/connected, stale sau mất liên lạc, rồi đọc lại. Visitor có opt-in, active, terminal đang chờ/đã ACK, và recovery nếu proof còn hiệu lực. [D04](../design/D04-SDD.md) · [Biểu đồ trạng thái](../design/DIAGRAMS.md)
