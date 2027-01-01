# D02 — Đặc tả yêu cầu phần mềm

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

## Mục tiêu và phạm vi

Hệ thống cho phép khách tham quan phòng P507 trên trình duyệt và tra cứu thông tin theo từng đối tượng. Quản trị viên duy trì danh mục, ghi nhận tình trạng và xem thống kê trong môi trường trình diễn. Việc theo dõi trải nghiệm và tiếp nhận phản hồi dùng dữ liệu mẫu trong phạm vi hiện hành. Khách, người vận hành, nhóm bảo trì và đơn vị sử dụng có quyền và trách nhiệm khác nhau, được mô tả trong [khảo sát hiện trạng](../analysis/D01-SURVEY.md).

Đề tài sử dụng ba nhóm yêu cầu. FR mô tả chức năng, DR mô tả dữ liệu và NFR mô tả thuộc tính chất lượng. Mã ở cột truy vết dẫn đến nghiệp vụ tương ứng ở D03 và kịch bản kiểm thử tại D08.

Cấu hình Guest Preview phục vụ P507 với dữ liệu tổng hợp đã được cấp quyền. Khách truy cập bằng HTTPS, chọn **Trải nghiệm AR** khi thiết bị, trình duyệt và cảnh đã sẵn sàng. Nếu thiếu khả năng WebXR, không cấp quyền hoặc thiếu nhận diện bề mặt, khách có thể tiếp tục bằng Web3D và danh sách đối tượng. Cấu hình dành cho khách cung cấp quyền đọc Catalog và trạng thái của P507.

## Yêu cầu chức năng

Bảng dưới mô tả hành vi cần quan sát khi nghiệm thu. Các lựa chọn triển khai gắn với định danh, mã lỗi, kênh truyền hoặc kiểm tra giao dịch được nêu sau bảng để người triển khai tra cứu.

Các yêu cầu mô tả thao tác và phản hồi cần quan sát được. Các chức năng dùng dữ liệu mẫu áp dụng trong phạm vi trình diễn được cấp quyền.

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Vai trò và ưu tiên | Truy vết |
| --- | --- | --- | --- | --- |
| FR-01 | Khách chọn một phòng từ trang Không gian. P507 mở trang tham quan và những phòng chưa khảo sát hiển thị lý do chưa thể mở. | thiết kế giao diện, M6 | Khách · cao | UC-01 · TC-01 |
| FR-02 | Khách di chuyển và đổi hướng nhìn bằng chuột hoặc bàn phím, có thể đặt lại góc nhìn. Việc đổi đối tượng đang xem giữ nguyên góc nhìn. Nút hướng về đối tượng chỉ đổi hướng nhìn theo hình học có ánh xạ xác minh. Khi cảnh 3D không mở được, danh sách vẫn sử dụng được. | M5, thiết kế giao diện | Khách · cao | UC-02 · TC-02 |
| FR-03 | Khách mở thông tin từ cảnh hoặc danh sách. Hệ thống hiển thị thông tin của đúng đối tượng và báo rõ mức xác minh. | R5, thiết kế giao diện | Khách · cao | UC-03 · TC-03 |
| FR-04 | Khách có thể kéo, ngồi, đứng dậy và cất 34 ghế có tương tác trong P507. Hệ thống kiểm tra trạng thái ghế, chỗ trống và đường di chuyển trước khi thực hiện. | R5 | Khách · cao | UC-04 · TC-04 |
| FR-05 | Khách xem trạng thái được công bố cùng nguồn, thời điểm và cảnh báo khi thông tin đã cũ. Khu vực tham quan chỉ nhận dữ liệu công khai. | M3, thiết kế giao diện | Khách · cao | UC-05 · TC-05 |
| FR-06 | Thiết bị tương thích có thể mở AR hoặc VR khi khách chủ động chọn và cấp quyền cần thiết. Sau khi thoát hoặc gặp lỗi, khách có thể trở về chế độ Web3D. | M5 | Khách · cao | UC-06 · TC-06 |
| FR-07 | Khi dữ liệu mô hình thiếu hoặc không qua kiểm tra toàn vẹn, hệ thống thông báo lỗi, giữ danh sách đối tượng và cho khách thử lại. | R5, đối chiếu thiết kế | Khách · cao | UC-07 · TC-07 |
| FR-08 | Quản trị viên đăng nhập trên hệ thống cục bộ. Chỉ người có phiên hợp lệ và quyền phù hợp được ghi. Đăng xuất thu hồi phiên. | M3 | Admin · cao | UC-08 · TC-08 |
| FR-09 | Quản trị viên quản lý danh mục theo quy trình nhập thủ công. Mã UUID ổn định khi sửa. Bản ghi riêng không được công bố. Lưu trữ bản ghi riêng không thay đổi đối tượng synthetic công khai. | M3 | Admin · cao | UC-09 · TC-09 |
| FR-10 | Quản trị viên ghi tình trạng cùng nguồn, thời điểm quan sát và phiên bản đang xem. Khi có xung đột, hệ thống báo có bản mới và giữ nội dung nháp. Tình trạng hiện tại, lịch sử và thông báo được cập nhật nhất quán. | M3, M1-B | Admin · cao | UC-10 · TC-10 |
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
| FR-21 | Chọn và hỏi agent bằng chữ hoặc giọng nói. | Seminar | Khách · thử nghiệm | UC-22 · TC-18 |
| FR-22 | Quản lý tri thức, trạng thái mô phỏng và chỉ số. | Seminar | Admin · thử nghiệm | UC-23 · TC-19 |

## Yêu cầu dữ liệu

Các mã định danh giữ quan hệ giữa phòng, mô hình và hồ sơ đối tượng khi dữ liệu được cập nhật.

| ID | Yêu cầu và tiêu chí chấp nhận | Nguồn | Vai trò và ưu tiên | Truy vết |
| --- | --- | --- | --- | --- |
| DR-01 | Người bảo trì xác minh gói phòng trước khi kích hoạt. P507 giữ 121 mã đã có và thêm 29 mã cho tổng số 150 đối tượng bố trí. Hai mã chưa bố trí nằm ngoài tập; chạy lại không làm mất dữ liệu. | R5, gói phòng | Bảo trì · cao | UC-19 · TC-15 |
| DR-02 | Sau mỗi lần ghi, trạng thái và lịch sử phải nhất quán với dữ liệu được dùng để thông báo và đồng bộ. Mỗi sự kiện giữ nguyên mã khi thử gửi lại. | M1-B, M4 scope | Bảo trì · cao | UC-10 / UC-15 · TC-10 / TC-12 |

## Ràng buộc thực thi cần truy vết

| Mã liên quan | Điều kiện áp dụng cho bản triển khai |
| --- | --- |
| `FR-03` | Đối chiếu mã mô hình, UUID danh mục, phòng, loại và phiên bản gói trước khi báo thông tin đã xác minh. Tra cứu theo tên và theo tên nhóm khi có dữ liệu nhóm phải chấp nhận từ khóa tiếng Việt có hoặc không dấu. |
| `FR-08` | Kiểm phiên, nguồn yêu cầu và mã chống giả mạo khi ghi. |
| `FR-10` | Trả 409 khi phiên bản quan sát đã thay đổi. Giữ bản nháp trên giao diện. |
| `DR-02` | Ghi trạng thái hiện hành, lịch sử, hàng phát tin và vị trí đồng bộ nhất quán trong giao dịch. |

Chi tiết có tại [thiết kế hệ thống](../design/D04-SDD.md) và [hợp đồng tích hợp](../design/D06-INTERFACES.md).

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
| NFR-07 | Tách dữ liệu, quyền và sự đồng ý đo agent. | Seminar | Thử nghiệm | UC-22 / UC-23 · TC-20 |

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
| MT1-01 | ≥3 phòng | Dùng danh sách ít nhất 3 phòng thực do AIRC xác nhận. Đối chiếu sơ đồ, ảnh được phép sử dụng và mã phòng với cảnh tương ứng. Tham quan từng phòng trong bản chạy. |
| MT1-02 | ≥20 đối tượng tương tác | Đối chiếu ít nhất 20 mã đối tượng riêng biệt với thực địa. Mở thông tin hoặc tương tác với từng mã. Mỗi thiết bị chỉ được tính một lần dù mô hình có nhiều phần hình học. |
| MT1-03 | ≥3 loại trạng thái | Cập nhật lịch phòng, tình trạng thiết bị và thông tin trưng bày. Theo dõi từng thay đổi từ nguồn đã xác nhận đến giao diện và lưu thông tin về nguồn. |
| MT1-04 | độ trễ hiển thị ≤5 giây | Đo từ thời điểm nguồn ghi thay đổi đến khung hình đầu tiên áp dụng thay đổi. Mọi mẫu hợp lệ trong tải thử đã duyệt phải đạt ≤5 giây. Lưu thời điểm gốc, độ lệch đồng hồ, cấu hình mạng và nhật ký lỗi. |
| MT2-01 | tham quan Web 3D | Trên máy tính và thiết bị di động, mở phòng, chuyển phòng, di chuyển và xem đối tượng. Lưu video, nhật ký tác vụ và mã commit của bản chạy. |
| MT2-02 | hỗ trợ VR và AR trên thiết bị tương thích | Trên thiết bị đã chọn, người dùng chủ động yêu cầu mở phiên WebXR thật, sau đó tương tác, thoát và khôi phục theo kịch bản. Bước phát hiện khả năng thiết bị dùng để sàng lọc trước. |
| MT2-03 | Web 3D ≥30 FPS | Đo thời gian khung hình trên cảnh đại diện cho ít nhất 3 phòng và 20 đối tượng. Ghi độ phân giải dựng hình, CPU/GPU, hệ điều hành, trình duyệt, chất lượng hiển thị, bộ nhớ đệm, mạng và nhiệt độ nếu đo được. |
| MT2-04 | mục tiêu VR ≥72 FPS trên kính được lựa chọn | Đo thời gian khung hình và số khung bị rớt do môi trường WebXR ghi nhận trên kính thật, theo mẫu kính và tần số làm tươi đã duyệt. Kết quả mô phỏng được ghi riêng. |
| MT2-05 | ≥90% tác vụ hoàn thành, ≥15 người | Dùng cùng kịch bản tác vụ cho ít nhất 15 người đồng thuận. Ghi từng lượt thành công, thất bại hoặc bỏ cuộc và giữ tất cả người tham gia trong mẫu. Tỷ lệ bằng số lượt thành công chia tổng lượt đã giao, nhân 100%. |
| MT3-01 | lưu phiên và sự kiện | Đối chiếu mã phiên, mã sự kiện, mã đối tượng, thời điểm, thứ tự và khả năng lưu bền với hành vi quan sát được, nhật ký và cơ sở dữ liệu. |
| MT3-02 | khôi phục sau reload | Tải lại trang giữa phiên và kiểm tra mã phiên, phòng, góc nhìn và trạng thái tương tác có thể khôi phục. Kiểm tra gửi lại không tạo sự kiện trùng, mã phiên hết hạn và trình duyệt chặn bộ nhớ. |
| MT3-03 | ghi nhận ≥99% sự kiện bộ kiểm thử | Lập tập mã sự kiện kỳ vọng độc lập. Chia số mã sự kiện hợp lệ, phân biệt đã lưu cho số mã sự kiện phân biệt kỳ vọng, rồi nhân 100%. Ghi các lần trùng riêng. |
| MT3-04 | xuất báo cáo ≥50 phiên mẫu | Dùng ít nhất 50 mã phiên phân biệt. Tính lại số sự kiện và thống kê từ dữ liệu gốc để đối chiếu CSV/JSON. Gắn nhãn dữ liệu tổng hợp khi dùng. |

Nguồn đầy đủ gồm workload, cách tính độ trễ và FPS, quy tắc lấy mẫu và điều kiện thu bằng chứng. [Yêu cầu và KPI gốc](../02-requirements-kpi.md) · [Kịch bản kiểm thử](../testing/D08-TEST-RTM.md).

## Phạm vi M3 tại P507

**AS-IS.** R5 Compact cung cấp hình học đã cố định. Catalog liên kết đối tượng với UUID. Admin cục bộ quản lý dữ liệu riêng. Khách chỉ xem dữ liệu tổng hợp được phép. Kết quả kiểm tra mapping chưa xác nhận tài sản ngoài thực địa.

**TO-BE bắt buộc.** Với FR-05 và FR-08–12, người quản trị phải lần theo được từng quan sát từ nguồn đến bảng thông tin P507 trong ngữ cảnh Admin được bảo vệ. Lịch phòng dùng `room_schedule`, tình trạng thiết bị dùng `equipment_status`, thông tin trưng bày dùng `exhibit_info`. Đối chiếu UUID, giá trị, thời điểm quan sát, nguồn, mức xác minh và phiên bản với lịch sử. Chỉ dùng dữ liệu thật khi được phép. Kiểm tra riêng đường khách bằng bộ dữ liệu tổng hợp theo [D08](../testing/D08-TEST-RTM.md).

Thêm hoặc lưu trữ bản ghi chỉ thay đổi danh mục riêng. Đối tượng chưa có tài sản và mapping phù hợp chỉ có thông tin quản lý. Việc sửa hình học cần chuẩn bị trong Blender và kiểm tra lại Room Package.

**Mở rộng sau M3.** Giữ khả năng dùng Room Package cho hai phòng tiếp theo. Base Room + Dynamic Objects là phương án nghiên cứu. Các chức năng biên tập cảnh được [hoãn triển khai](../decisions/P507-MANAGED-DIGITAL-TWIN.md).

## Quản lý thay đổi

Khi đề xuất thay đổi, ghi mã yêu cầu, lý do, vai trò chịu tác động và điều kiện chấp nhận. Sau khi được duyệt, cập nhật đặc tả, chức năng liên quan, phép thử và ma trận truy vết cùng lúc. Việc mở thu thập dữ liệu thực hoặc mở rộng sang phòng khác cần xác nhận riêng về nguồn và quyền sử dụng. [Quy trình](../README.md#quy-trình-thay-đổi).

## Phần mở rộng thử nghiệm sau seminar

FR-21 cho phép khách chọn agent theo phòng và vật, hỏi bằng văn bản hoặc tiếng Việt, dừng và đổi đối tượng. FR-22 cho phép Admin sửa tri thức và kiểm tra hiệu năng từng mã. NFR-07 yêu cầu từ chối khi thiếu nguồn, không gửi dữ liệu riêng, không lưu tiếng thô, không gộp M4 với Product. Các yêu cầu này thuộc nhánh thử nghiệm P507, tắt mặc định cho đến khi luồng AR/VR và lưu phiên ổn định. Giữ nguyên 13 KPI và phạm vi ba phòng.

FR-21 · UC-22. Khách có thể hỏi hướng dẫn viên về trạng thái của thiết bị theo mã hoặc số thứ tự. Kết quả nghiệp vụ phải gắn đúng đối tượng và nguồn công khai. Phân biệt câu hỏi mặc định về hồ sơ đang chọn với câu đã nêu đối tượng mà hệ thống chưa xác định được. Nếu có nhiều ứng viên công khai, yêu cầu làm rõ. Nếu mã không tồn tại hoặc không công khai, từ chối và giữ kín dữ liệu ngoài quyền. Chỉ cung cấp hướng nhìn cho đích có placement xác minh, không cung cấp cho UNPLACED. Không suy diễn nguồn điện từ tình trạng sử dụng. F02 là sai lệch đã tái hiện trong pilot. TC-18 ghi ca chấp nhận trước khi thay runtime. [Đối chiếu D08](../testing/D08-TEST-RTM.md#hiệu-chỉnh-sau-review-độc-lập).

**Phương án C · đề xuất chờ duyệt trong phạm vi FR-21/FR-22/NFR-07.** Khách có thể nêu mục tiêu nhiều bước, xem đề xuất hành trình có căn cứ, xác nhận hướng nhìn, đổi mục tiêu hoặc hủy. Cần kiểm tra định danh, quyền và trạng thái mới trước mỗi hành động. Khi trạng thái đổi, dùng lại phần hành trình còn hợp lệ hoặc yêu cầu khách chọn. Người vận hành đối chiếu nguồn, phiên bản, vai tiếp nhận, đối tượng và vai thực thi. Thử nhớ sở thích qua phiên chỉ trên chủ thể synthetic tự nguyện, với quyền riêng và khả năng rút lại. Mọi luồng hiện hành vẫn cần hồi quy khi tắt agent. Chưa bổ sung FR/KPI chính thức. [UC-22/23](../analysis/D03-USE-CASES.md#nghiệp-vụ-bổ-sung-trong-thử-nghiệm-p507) · [Thiết kế chờ duyệt](../design/D04-SDD.md#phương-án-c--thiết-kế-chờ-duyệt) · [Đo kiểm](../testing/D08-TEST-RTM.md#thiết-kế-thực-nghiệm-agent-chờ-duyệt).

### Gói 2 · đặc tả được giao cho P507 synthetic

FR-21 chấp nhận hỏi tiếng Việt theo alias, mã logic hoặc hồ sơ hiện tại. Tham chiếu rõ nhưng không tồn tại, ẩn, không xác định hoặc mơ hồ phải không trả `ok` cho sai vật. Phép thử xác nhận cả status, đối tượng, nguồn và đích. Guide có thể đọc một nhóm thiết bị theo trạng thái, giải thích chức năng và đề xuất hành trình. Hướng nhìn và mở hội thoại với vai khác cần thao tác khách. FR-22 giữ phiên bản, source và visibility trong Admin; phân biệt lỗi và timeout bằng trường hiện có. NFR-07 áp dụng vòng đời hủy, cách ly room/revision, quyền ghi chỉ số và không lưu transcript/audio. Schema bền vững, contract task/resume/handoff và consent liên phiên thật chờ duyệt. [D04](../design/D04-SDD.md#phạm-vi-triển-khai-gói-2) · [D08](../testing/D08-TEST-RTM.md#kiểm-thử-gói-2).

### Tiêu chí hồi quy UC-22 sau review Gói 2

G2-01–04 mở rộng tiêu chí của UC-22: giữ yêu cầu loại trừ khi chọn và lập lại kế hoạch; đánh giá trạng thái trước khi xếp hạng; phân biệt chưa đủ căn cứ và đã kiểm đủ; phân giải tiếng Việt có dấu, không dấu, mã và hàng/dãy; không trả thành công trọn câu nếu thiếu căn cứ cho một trong các ý. Không suy ra bật/tắt điện từ trạng thái sẵn sàng. Các tiêu chí dev tại [D08](../testing/D08-TEST-RTM.md#hồi-quy-g2-01g2-06) bổ trợ nghiên cứu, không thay MT1–MT3 hay KPI nghiệm thu.

### UC-22 · hoàn thiện Gói 2 trên P507

FR-21 yêu cầu nhận diện cả 150 ID trong sidecar R5 và 31 nhóm catalog. Alias và số thứ tự phải có căn cứ trong ID. Từ có dấu chỉ quan hệ không gian hoặc giới từ không được biến thành tên vật hay số. Tham chiếu như “điều hòa này” ưu tiên hồ sơ đang chọn khi cùng nhóm. Mã rõ ràng, điều kiện hàng hoặc số thứ tự tiếp tục có hiệu lực.

Visitor chỉ đọc. Yêu cầu đổi trạng thái, lịch, hồ sơ, dữ liệu hoặc quyền trả unknown kèm hướng dẫn liên hệ Admin. Tìm theo trạng thái phủ định phải dựa trên một trạng thái nghiệp vụ quan sát được. Điều kiện loại trừ phải tồn tại qua mỗi lần lập lại kế hoạch. Yêu cầu nhiều bước phải báo phần thiếu hoặc mơ hồ. Handoff chỉ được đề xuất với hồ sơ công khai, bật, cùng room/revision; người dùng chọn chuyển vai và hướng nhìn riêng.

### FR-21 và NFR-07 · phạm vi nền tảng Gói 3

Trong demo synthetic, khách có thể dùng đúng tên hiển thị của vật để hỏi Guide bằng chữ hoặc bản chép đã sửa. Cả yêu cầu xem và hỏi vị trí phải trỏ tới cùng mã và UUID trong phiên bản phòng. Tên nhóm cần hỏi lại nếu chưa đủ thông tin. Vật bị loại trừ không được quay lại khi lập lại kế hoạch. Hướng nhìn và chuyển vai cần thao tác của khách. Phân tích cục bộ là tùy chọn, chỉ gợi ý cách đọc câu. Khi tắt hoặc lỗi, mọi quyền và khả năng tra cứu bằng luật vẫn áp dụng. [TC-18](../testing/D08-TEST-RTM.md#tc-18--oracle-bổ-sung-cho-fr-21--uc-22--dia-46) kiểm các điều kiện này. Chưa duyệt bộ nhớ bền, model cụ thể, phiên tác vụ mới hay thay đổi phép đo Product.

### FR-21 và FR-22 · P507 có xác nhận

Trong demo opt-in, khách hỏi bằng mic hoặc chữ, xem căn cứ, chọn nhìn hoặc chuyển vai, hủy tác vụ và tiếp tục với hồ sơ đã xác nhận. Đích hết hạn hoặc mất quyền không được thao tác. Khách có thể chủ động lưu ưu tiên nhập liệu trên thiết bị trong 24 giờ và xóa ngay. Không lưu câu hỏi, âm thanh hoặc định danh liên phiên. Quản trị viên cần tìm và lọc hồ sơ, nhận biết dữ liệu chưa lưu, cập nhật đúng phiên bản và so sánh số liệu theo vai. Giữ MT1–MT3, 13 KPI và quyền chỉ đọc của khách.

### FR-21, FR-22 · P507 trong hành trình tham quan

Khách có thể hỏi từ đối tượng được chọn trong phòng, nhập chữ không cần mic, chọn một gợi ý phù hợp với loại hồ sơ, thu gọn và kết thúc. Khi câu trả lời cần làm rõ, khách chọn đích trong các hồ sơ công khai do máy chủ đã phân giải. Chọn đích để soạn câu hỏi không tự di chuyển hoặc thay vai. Khi thu hồi hồ sơ, khách không được tiếp tục dùng đích đã mất quyền. Người quản trị cần tìm nhanh lượt lỗi và so sánh độ trễ giữa các vai nhận. Không lưu nội dung thoại, không tăng số lần ghi trong Product.

## FR-21 và FR-22 · Lựa chọn thiết bị trong P507

Khi khách nói “so sánh hai máy lạnh”, hướng dẫn viên chỉ suy ra cặp khi danh mục có đúng hai máy lạnh công khai, có vị trí và định danh vật lý khác nhau. Nếu mơ hồ, yêu cầu nêu mã. Chấp nhận “máy nào thay thế AC 02” và cách đọc “điều hòa số 2” khi mã tương ứng tồn tại. Không suy diễn câu phủ định hay yêu cầu điều khiển. Bản ghi sai kiểu, không có phiên bản dương hoặc thiếu thời điểm ghi nhận không đủ căn cứ đề xuất.

Khách hỏi hướng dẫn viên để so sánh tình trạng hai thiết bị có mã cụ thể cùng loại, hoặc tìm một thiết bị khác cùng loại khi thiết bị ban đầu chưa sẵn sàng. Hệ thống nêu từng mã, trạng thái và nguồn. Không xếp hạng chất lượng, đặt chỗ hay điều khiển thiết bị. Chỉ gợi ý hướng nhìn hoặc chuyển vai khi đủ căn cứ. Tôn trọng bản nháp và quyền micro kể cả khi trình duyệt báo lỗi gói tiếng Việt.

### P507 · Bổ sung UC-22/23 ngày 31/12/2026

Khách có thể hỏi đường bằng cách nói “chỉ mình tới” và hỏi nhiệm vụ của thiết bị. Bảo toàn quyền từ chối, vai nhận và điều kiện định danh. Khi xác nhận, mọi vật có ánh xạ trong tập hồ sơ của đề xuất phải còn khớp cùng gói, kể cả máy gốc. Đích không hợp lệ thì hủy vé và đề nghị hỏi lại. Không điều khiển phần cứng. Cho phép soạn chữ mà không bị micro thay thế bản nháp. Không lưu bản nháp liên phiên.
