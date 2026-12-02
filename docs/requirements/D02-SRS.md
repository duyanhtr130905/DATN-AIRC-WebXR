# D02 — Đặc tả yêu cầu phần mềm

**Phiên bản 1.4 · 03/12/2026 · IN_REVIEW**

## Mục tiêu và phạm vi

Hệ thống cho phép khách tham quan phòng P507 trên trình duyệt và tra cứu thông tin theo từng đối tượng. Quản trị viên duy trì danh mục, ghi nhận tình trạng và xem thống kê trong môi trường trình diễn. Việc theo dõi trải nghiệm và tiếp nhận phản hồi dùng dữ liệu mẫu trong phạm vi hiện hành. Khách, người vận hành, nhóm bảo trì và đơn vị sử dụng có quyền và trách nhiệm khác nhau, được mô tả trong [khảo sát hiện trạng](../analysis/D01-SURVEY.md).

Đề tài sử dụng ba nhóm yêu cầu. FR mô tả chức năng, DR mô tả dữ liệu và NFR mô tả thuộc tính chất lượng. Mã ở cột truy vết dẫn đến nghiệp vụ tương ứng ở D03 và kịch bản kiểm thử tại D08.

## Yêu cầu chức năng

Các yêu cầu mô tả thao tác và phản hồi cần quan sát được. Các chức năng dùng dữ liệu mẫu áp dụng trong phạm vi trình diễn được cấp quyền.

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Vai trò và ưu tiên | Truy vết |
| --- | --- | --- | --- | --- |
| FR-01 | Khách chọn một phòng từ trang Không gian. P507 mở trang tham quan và những phòng chưa khảo sát hiển thị lý do chưa thể mở. | thiết kế giao diện, M6 | Khách · cao | UC-01 · TC-01 |
| FR-02 | Khách di chuyển và đổi hướng nhìn bằng chuột hoặc bàn phím, có thể đặt lại góc nhìn. Việc đổi đối tượng đang xem giữ nguyên góc nhìn. Khi cảnh 3D không mở được, danh sách vẫn sử dụng được. | M5, thiết kế giao diện | Khách · cao | UC-02 · TC-02 |
| FR-03 | Khách mở thông tin từ cảnh hoặc danh sách. Hệ thống xác minh mã mô hình, UUID danh mục, phòng, loại và phiên bản gói trước khi báo thông tin đã đối chiếu. | R5, thiết kế giao diện | Khách · cao | UC-03 · TC-03 |
| FR-04 | Khách có thể kéo, ngồi, đứng dậy và cất 34 ghế có tương tác trong P507. Hệ thống kiểm tra trạng thái ghế, chỗ trống và đường di chuyển trước khi thực hiện. | R5 | Khách · cao | UC-04 · TC-04 |
| FR-05 | Khách xem trạng thái được công bố cùng nguồn, thời điểm và cảnh báo khi thông tin đã cũ. Khu vực tham quan chỉ nhận dữ liệu công khai. | M3, thiết kế giao diện | Khách · cao | UC-05 · TC-05 |
| FR-06 | Thiết bị tương thích có thể mở AR hoặc VR khi khách chủ động chọn và cấp quyền cần thiết. Sau khi thoát hoặc gặp lỗi, khách có thể trở về chế độ Web3D. | M5 | Khách · cao | UC-06 · TC-06 |
| FR-07 | Khi dữ liệu mô hình thiếu hoặc không qua kiểm tra toàn vẹn, hệ thống thông báo lỗi, giữ danh sách đối tượng và cho khách thử lại. | R5, đối chiếu thiết kế | Khách · cao | UC-07 · TC-07 |
| FR-08 | Quản trị viên đăng nhập trên hệ thống cục bộ. Hệ thống kiểm tra phiên, nguồn yêu cầu và mã chống giả mạo khi ghi. Đăng xuất thu hồi phiên. | M3 | Admin · cao | UC-08 · TC-08 |
| FR-09 | Quản trị viên quản lý danh mục theo quy trình nhập thủ công. Mã UUID ổn định khi sửa. Bản ghi đã lưu trữ hoặc bị ẩn không xuất hiện trong danh mục công khai. | M3 | Admin · cao | UC-09 · TC-09 |
| FR-10 | Quản trị viên ghi tình trạng cùng nguồn, thời điểm quan sát và phiên bản đang xem. Khi có xung đột, hệ thống trả 409 và giữ nội dung nháp. Tình trạng hiện tại, lịch sử và thông báo được cập nhật nhất quán. | M3, M1-B | Admin · cao | UC-10 · TC-10 |
| FR-11 | Người có quyền xem đọc lịch sử theo thứ tự phiên bản, theo từng trang, kèm nguồn quan sát. Phạm vi đọc phụ thuộc quyền và trạng thái công bố. | M1-B, M3 | Admin/khách · cao | UC-11 · TC-10 |
| FR-12 | Trang tham quan đồng bộ dữ liệu công khai sau khi danh mục được đối chiếu. Khi luồng bị gián đoạn hoặc thiếu bản cập nhật, trang tải lại trạng thái. Trang quản trị làm mới dữ liệu qua kênh riêng. | M1-B/C, thiết kế giao diện | Khách/Admin · cao | UC-12 · TC-11 |
| FR-13 | Trong môi trường kiểm thử, phiên chỉ bắt đầu sau khi khách đồng ý. Máy chủ ghi một sự kiện bắt đầu cho mỗi lần bắt đầu hợp lệ và cấp bằng chứng quyền truy cập phiên. | M4 scope | Khách demo · cao | UC-13 · TC-12 |
| FR-14 | Trang có thể khôi phục phiên mẫu sau khi tải lại nếu bằng chứng quyền còn hiệu lực. Hệ thống phản hồi rõ khi quyền hết hạn, đã thu hồi hoặc bộ nhớ trình duyệt gặp lỗi. | M4 scope | Khách demo · cao | UC-14 · TC-12 |
| FR-15 | Trong bài thử ngoại tuyến, trình duyệt giữ sự kiện theo ID và chỉ bỏ các mục đã được máy chủ xác nhận. Gửi lại không nhân đôi bản ghi. Thao tác kết thúc vẫn dùng được khi có 128 tương tác chờ. | M4, phạm vi đồng bộ ngoại tuyến | Khách demo · cao | UC-15 · TC-12 |
| FR-16 | Trong bản trình diễn, khách có thể đồng ý ghi một phiên gồm các lượt ghé phòng. Mỗi lượt gắn với phiên bản gói phòng. Khôi phục cần bằng chứng quyền còn hạn và sự kiện thuộc danh sách cho phép. | Phạm vi triển khai local/mẫu, Visitor policy | Khách · cao | UC-16 · TC-13 |
| FR-17 | Khách gửi câu hỏi dưới dạng văn bản thuần hoặc chọn câu trả lời trong bảng đánh giá. Mỗi lượt gửi có đồng thuận và quyền xóa riêng. Quản trị viên xử lý câu hỏi theo phiên bản, có nhật ký. | Phạm vi triển khai local/mẫu, Visitor policy | Khách/Admin · cao | UC-17 · TC-13 |
| FR-18 | Quản trị viên xem báo cáo mẫu theo ngày UTC và phòng. Số tổng hợp phải đối chiếu được với chi tiết. Quyền xuất CSV hoặc JSON được kiểm tra riêng. | M4 và phạm vi sản phẩm local | Admin · cao | UC-18 · TC-14 |
| FR-19 | Khi khách kết thúc phiên kiểm thử, hệ thống giữ lịch sử và đồng bộ sự kiện kết thúc một lần. Khi khách xóa, các bản ghi phụ thuộc bị xóa và bằng chứng quyền cũ mất hiệu lực. | M4 scope, phạm vi đồng bộ ngoại tuyến | Khách kiểm thử · cao | UC-20 · TC-12 |
| FR-20 | Người bảo trì được phép công bố quan sát mẫu bằng dòng lệnh trong phạm vi kiểm soát. Hệ thống kiểm tra cơ sở dữ liệu, phiên bản, nguồn và đối tượng trước khi ghi. Thử lại cùng quan sát không tạo bản ghi trùng. | Quyết định dữ liệu mẫu | Bảo trì · cao | UC-21 · TC-05 / TC-10 |

## Yêu cầu dữ liệu

Các mã định danh giữ quan hệ giữa phòng, mô hình và hồ sơ đối tượng khi dữ liệu được cập nhật.

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Vai trò và ưu tiên | Truy vết |
| --- | --- | --- | --- | --- |
| DR-01 | Người bảo trì xác minh gói phòng trước khi kích hoạt. P507 giữ 121 mã đã có và thêm 29 mã cho tổng số 150 đối tượng bố trí. Hai mã chưa bố trí nằm ngoài tập; chạy lại không làm mất dữ liệu. | R5, gói phòng | Bảo trì · cao | UC-19 · TC-15 |
| DR-02 | Hệ thống lưu trạng thái hiện hành, lịch sử, hàng phát tin và vị trí đồng bộ nhất quán trong giao dịch. Mỗi sự kiện giữ nguyên mã khi thử gửi lại. | M1-B, M4 scope | Bảo trì · cao | UC-10 / UC-15 · TC-10 / TC-12 |

## Yêu cầu phi chức năng

Các yêu cầu chất lượng quy định điều kiện sử dụng, bảo vệ dữ liệu và kiểm chứng khi mở rộng.

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Vai trò và ưu tiên | Truy vết |
| --- | --- | --- | --- | --- |
| NFR-01 | Người sử dụng có thể tiếp cận điều khiển bằng bàn phím, thấy rõ vị trí tiêu điểm, nhận thông báo phù hợp với trình đọc màn hình và sử dụng bố cục thích ứng. Những phần công cụ tự động chưa kết luận cần kiểm thủ công. | thiết kế giao diện, đối chiếu thiết kế | Khách/Admin · cao | UC-01 · TC-16 |
| NFR-02 | Bản trình diễn phục vụ trên máy cục bộ. Hệ thống xác minh tính toàn vẹn tệp, bảo vệ thông tin đăng nhập và dữ liệu riêng, và chỉ mở ghi phiên khi cấu hình cho phép. | ADR, R5 | Bảo trì · cao | UC-08 · TC-08 |
| NFR-03 | Mỗi phòng có gói và định danh riêng để mở rộng. Nghiệm thu yêu cầu ít nhất ba phòng thực và dữ liệu được phép sử dụng. | M6, MT1-01 | AIRC/Bảo trì · cao | UC-19 · TC-17 |
| NFR-04 | Đánh giá theo các ngưỡng, khối lượng tác vụ và phương pháp của MT1–MT3. Phương pháp thực địa cần được xác nhận trước khi kết luận. | KPI | Giảng viên · cao | UC-19 · TC-17 |
| NFR-05 | Trang kiểm tra khả năng Web3D, AR và VR khi mở, có đường tiếp tục phù hợp. Điều kiện trên thiết bị mục tiêu được kiểm theo MT2-01 và MT2-02. | M5, KPI | Khách · cao | UC-02 / UC-06 · TC-06 / TC-17 |
| NFR-06 | Trước khi kích hoạt, người bảo trì có thể xác minh mã băm, lược đồ tệp mô tả và định danh gói. Hợp đồng dữ liệu và kiểm thử phải có thể tái lập khi nâng phiên bản. | R5 baseline, quy tắc repo | Bảo trì · cao | UC-19 · TC-15 |

## Tình trạng phê duyệt và kiểm chứng

Tình trạng phê duyệt cho biết phạm vi được phép thực hiện. Kết quả kiểm chứng kỹ thuật được đọc cùng môi trường và dữ liệu ghi ở D08.

| ID | Phê duyệt | Thực thi | Kiểm chứng |
| --- | --- | --- | --- |
| `FR-01` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-02` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-03` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-04` | Đã duyệt | Đã triển khai | Một phần |
| `FR-05` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-06` | Đã duyệt | Đã triển khai | Một phần |
| `FR-07` | Đề xuất | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-08` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-09` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-10` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-11` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-12` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-13` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-14` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-15` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-16` | Đã duyệt trong bản trình diễn | Có trong bản trình diễn | Một phần |
| `FR-17` | Đã duyệt trong bản trình diễn | Có trong bản trình diễn | Một phần |
| `FR-18` | Đã duyệt trong bản trình diễn | Đã triển khai | Đã kiểm trong bản trình diễn |
| `DR-01` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `NFR-01` | Đề xuất | Một phần | Một phần |
| `NFR-02` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `NFR-03` | Đã duyệt | Một phần | Thiếu điều kiện |
| `NFR-04` | Đã duyệt | Một phần | Thiếu điều kiện |
| `FR-19` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `DR-02` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `NFR-05` | Đã duyệt | Đã triển khai | Một phần |
| `NFR-06` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |
| `FR-20` | Đã duyệt | Đã triển khai | Đã kiểm kỹ thuật |

## Tiêu chí đánh giá

Bảng dưới đây giữ nguyên ngưỡng và phép đối chiếu của đề bài. Các phép đo hiện trường dùng quy trình gốc sau khi được xác nhận. Số liệu từ bản trình diễn dùng để đánh giá kỹ thuật trong phạm vi mô tả.

| Mã | Chỉ tiêu | Cách kiểm và bằng chứng |
| --- | --- | --- |
| MT1-01 | ≥3 phòng | danh sách ≥3 phòng thực được AIRC xác nhận; sơ đồ, ảnh có quyền, mapping room ID ↔ scene; đi đủ từng phòng trong build |
| MT1-02 | ≥20 đối tượng tương tác | ≥20 object ID duy nhất có đối chiếu thực địa; kiểm thử mở thông tin/tương tác từng ID, không đếm nhiều mesh của một thiết bị thành nhiều đối tượng |
| MT1-03 | ≥3 loại trạng thái | lịch phòng, tình trạng thiết bị, thông tin trưng bày; test cập nhật từng loại từ nguồn đã xác nhận đến UI, kèm provenance |
| MT1-04 | độ trễ hiển thị ≤5 giây | trace từ thời điểm thay đổi được ghi tại nguồn đến frame UI áp dụng; mọi mẫu đo hợp lệ ≤5s trong workload đã duyệt; lưu raw timestamp, clock offset, cấu hình mạng, log lỗi |
| MT2-01 | tham quan Web 3D | mở/chuyển phòng/điều hướng/xem object bằng desktop và mobile; ghi video, task log, build SHA |
| MT2-02 | hỗ trợ VR và AR trên thiết bị tương thích | requestSession thật với user gesture, tương tác/thoát/khôi phục theo test script trên thiết bị đã chọn; capability chỉ là preflight |
| MT2-03 | Web 3D ≥30 FPS | đo frame time ở scene đại diện ≥3 phòng/≥20 object, ghi render resolution, CPU/GPU, OS/browser, chất lượng, cache, mạng, nhiệt độ nếu đo được |
| MT2-04 | mục tiêu VR ≥72 FPS trên kính được lựa chọn | chọn kính/refresh rate được duyệt; đo frame timing XR runtime và dropped frames trên kính thật; emulator không thay thế |
| MT2-05 | ≥90% tác vụ hoàn thành, ≥15 người | ít nhất 15 người đồng thuận; script tác vụ cố định, đánh dấu thành công/thất bại/bỏ cuộc; tỷ lệ = số lượt tác vụ thành công / tổng lượt tác vụ được giao ×100%; không bỏ người thất bại khỏi mẫu |
| MT3-01 | lưu phiên và sự kiện | kiểm tra session ID, event ID, object ID, thời điểm, thứ tự và persistence; đối chiếu hành vi với log/DB |
| MT3-02 | khôi phục sau reload | reload giữa phiên, xác minh cùng phiên, phòng/view và trạng thái tương tác có thể phục hồi; retry không trùng event; kiểm tra token hết hạn/storage bị chặn |
| MT3-03 | ghi nhận ≥99% sự kiện bộ kiểm thử | tập event ID kỳ vọng độc lập; tỷ lệ = unique event ID hợp lệ đã lưu / unique event ID phát sinh kỳ vọng ×100%; log duplicate riêng, không dùng tổng hàng để thổi tỷ lệ |
| MT3-04 | xuất báo cáo ≥50 phiên mẫu | ≥50 session ID phân biệt, tái tính số sự kiện và thống kê từ raw đối chiếu CSV/JSON; nếu synthetic phải gắn nhãn, không gọi là 50 người thật |

Nguồn đầy đủ gồm workload, cách tính độ trễ và FPS, quy tắc lấy mẫu và điều kiện thu bằng chứng. [Yêu cầu và KPI gốc](../02-requirements-kpi.md) · [Kịch bản kiểm thử](../testing/D08-TEST-RTM.md).

## Quản lý thay đổi

Khi đề xuất thay đổi, ghi mã yêu cầu, lý do, vai trò chịu tác động và điều kiện chấp nhận. Sau khi được duyệt, cập nhật đặc tả, chức năng liên quan, phép thử và ma trận truy vết cùng lúc. Việc mở thu thập dữ liệu thực hoặc mở rộng sang phòng khác cần xác nhận riêng về nguồn và quyền sử dụng. [Quy trình](../README.md#quy-trình-thay-đổi).
