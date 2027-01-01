# D03 — Phân tích nghiệp vụ

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

## Cách đọc các đặc tả

Các nhóm chức năng bắt đầu từ công việc mà khách, quản trị viên hoặc người bảo trì cần hoàn thành. Trong mỗi nghiệp vụ, bảng trình bày hành động của tác nhân và phản hồi quan sát được của hệ thống. Mã ở cuối mục dẫn tới yêu cầu và kịch bản kiểm thử.

## Danh mục nghiệp vụ

Nhóm khách và quản trị mô tả tính năng thấy được trên bản trình diễn. UC-19 và UC-21 dành cho bảo trì. UC-13–UC-15 và UC-20 là các thủ tục kiểm chứng cho phiên mẫu. Khi có ngoại lệ, mục tương ứng nêu tình huống phát sinh và cách hệ thống xử lý.

| Mã | Chức năng | Tác nhân |
| --- | --- | --- |
| UC-01 | Mở P507 | Khách tham quan |
| UC-02 | Điều hướng Web3D | Khách tham quan |
| UC-03 | Xem thông tin đối tượng | Khách tham quan |
| UC-04 | Tương tác ghế | Khách tham quan |
| UC-05 | Đọc trạng thái công khai | Khách tham quan |
| UC-06 | Trải nghiệm AR và VR | Khách tham quan |
| UC-07 | Tiếp tục khi cảnh 3D không mở | Khách tham quan |
| UC-08 | Đăng nhập và đăng xuất quản trị | Quản trị viên |
| UC-09 | Duy trì danh mục | Quản trị viên |
| UC-10 | Ghi tình trạng và nguồn quan sát | Quản trị viên |
| UC-11 | Tra cứu lịch sử trạng thái | Khách hoặc quản trị viên |
| UC-12 | Đồng bộ lại sau gián đoạn | Khách hoặc quản trị viên |
| UC-13 | Bắt đầu phiên trong môi trường kiểm thử | Khách trong bài kiểm thử |
| UC-14 | Khôi phục phiên sau tải lại | Khách trong bài kiểm thử |
| UC-15 | Gửi lại sự kiện đang chờ | Khách trong bài kiểm thử |
| UC-16 | Ghi phiên tham quan AIRC | Khách tham quan bản trình diễn |
| UC-17 | Gửi câu hỏi hoặc đánh giá | Khách và quản trị viên |
| UC-18 | Đọc và xuất báo cáo | Quản trị viên |
| UC-19 | Kích hoạt gói phòng | Người bảo trì |
| UC-20 | Kết thúc hoặc xóa phiên kiểm thử | Khách trong bài kiểm thử |
| UC-21 | Công bố quan sát mẫu | Người bảo trì được phép |
| UC-22 | Hỏi đối tượng thử nghiệm | Khách |
| UC-23 | Quản lý agent thử nghiệm | Admin |

## Tham quan không gian

Khách chọn phòng từ danh mục và nhận thông tin rõ khi một phòng hoặc cảnh chưa sẵn sàng. Sơ đồ tổng quan xác định phạm vi của khách, quản trị viên và người bảo trì.

<!-- publication:diagram DIA-03 -->

### UC-01 · Mở P507

**Mục đích.** Giúp khách bắt đầu tham quan từ danh mục phòng.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** Trang chủ hoặc trang Không gian có thể truy cập.

**Hậu điều kiện.** Trang tham quan mở đúng phòng; các phòng chưa khảo sát vẫn khóa.

<!-- publication:table Thao tác và phản hồi cho UC-01 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách mở Không gian. | Hệ thống liệt kê các phòng và cho biết phòng nào có thể mở. |
| 2 | Khách chọn P507. | Hệ thống mở trang tham quan và tải mô hình, danh mục theo hai tiến trình riêng. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, phòng khóa vẫn hiện lý do. Có thể tiếp tục xem danh sách khi mô hình gặp lỗi theo UC-07.

**Quy tắc nghiệp vụ.** Chỉ mở phòng có định danh và cấu hình phù hợp.

**Truy vết.** FR-01, NFR-01 · TC-01, TC-16.

<!-- publication:photo 02-spaces.png -->

### UC-07 · Tiếp tục khi cảnh 3D không mở

**Mục đích.** Duy trì việc tra cứu khi mô hình không tải được.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** Khách đã mở P507 và mô hình không khả dụng.

**Hậu điều kiện.** Khách đọc được danh sách hoặc khôi phục cảnh sau lần tải hợp lệ.

<!-- publication:table Thao tác và phản hồi cho UC-07 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách xem thông báo. | Trang giải thích cảnh chưa sẵn sàng và giữ danh sách. |
| 2 | Khách chọn thử lại. | Hệ thống tải lại tệp mô hình, kiểm tra toàn vẹn và đối chiếu định danh. |
| 3 | Khách tiếp tục tham quan. | Cảnh chỉ mở sau khi toàn bộ điều kiện kiểm tra đạt. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, nếu lỗi tiếp diễn, danh sách vẫn dùng được. Rời trang sẽ hủy tải và dọn tài nguyên.

**Quy tắc nghiệp vụ.** Không hiển thị cảnh khi mô hình thiếu hoặc sai toàn vẹn.

**Truy vết.** FR-07 · TC-07.

<!-- publication:diagram DIA-07 -->

## Điều hướng và tương tác đối tượng

Khách dùng chế độ web mặc định. Các thao tác trên cảnh được phối hợp với danh sách và chi tiết để khách có thể tiếp tục trong nhiều điều kiện thiết bị.

<!-- publication:diagram DIA-04 -->

### UC-02 · Điều hướng Web3D

**Mục đích.** Cho khách tự điều khiển vị trí và hướng nhìn trong cảnh.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** Mô hình đã tải và trình duyệt có WebGL.

**Hậu điều kiện.** Góc nhìn thay đổi trong vùng di chuyển hợp lệ.

<!-- publication:table Thao tác và phản hồi cho UC-02 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách chọn vùng cảnh để điều khiển. | Trang chuyển thao tác bàn phím hoặc chuột vào cảnh. |
| 2 | Khách dùng phím di chuyển hoặc xoay. | Hệ thống cập nhật góc nhìn và chặn đường đi xuyên vật cản. |
| 3 | Khách chọn Đặt lại. | Góc nhìn trở lại vị trí được cấu hình. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, sau khi chọn vật có ánh xạ đã xác minh và cảnh Web3D đã sẵn sàng, khách có thể bấm **Hướng về đối tượng**. Viewer xoay camera về tâm hình học từ vị trí hiện tại. Riêng thao tác chọn vật giữ nguyên góc nhìn. Nếu WebGL gặp lỗi, khách vẫn có thể dùng danh sách.

**Quy tắc nghiệp vụ.** Giới hạn di chuyển theo vùng va chạm, phù hợp với chế độ hiện hành.

**Truy vết.** FR-02, NFR-05 · TC-02, TC-06, TC-17.

### UC-03 · Xem thông tin đối tượng

**Mục đích.** Cho khách đọc hồ sơ và tình trạng của vật đã chọn.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** Đối tượng có mã trong mô hình hoặc danh sách.

**Hậu điều kiện.** Trang Thông tin hiển thị đúng đối tượng và mức xác minh dữ liệu.

<!-- publication:table Thao tác và phản hồi cho UC-03 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách chọn đối tượng trong cảnh hoặc danh sách. | Trang nhận biết mã của đối tượng được chọn. |
| 2 | Khách mở phần Thông tin. | Trang hiển thị hồ sơ đối tượng đã chọn, thông tin về nguồn và tình trạng nếu dữ liệu công khai có sẵn. |
| 3 | Khách đọc tên, nguồn và tình trạng nếu có. | Bảng tiếp tục hiển thị đúng thông tin của đối tượng và giữ góc nhìn hiện tại. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, nếu danh mục thiếu hoặc không khớp, trang hiển thị thông tin cục bộ có sẵn và báo chưa xác minh. Nếu đối tượng không có thông tin công khai, bảng vẫn giữ lựa chọn và giải thích dữ liệu còn thiếu.

**Quy tắc nghiệp vụ.** Chỉ hiển thị trạng thái đã được phép công bố.

**Truy vết.** FR-03 · TC-03.

<!-- publication:diagram DIA-19 -->

<!-- publication:photo 04-inspector.png -->

### UC-04 · Tương tác ghế

**Mục đích.** Cho khách sử dụng ghế trong phạm vi va chạm cho phép.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** Ghế P507 có tương tác và chế độ hiện hành hỗ trợ điều khiển.

**Hậu điều kiện.** Vị trí ghế, vùng va chạm và trạng thái ngồi đồng bộ.

<!-- publication:table Thao tác và phản hồi cho UC-04 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách yêu cầu kéo ghế. | Trang kiểm tra đường kéo và di chuyển ghế nếu hợp lệ. |
| 2 | Khách yêu cầu ngồi. | Trang kiểm tra ghế đã kéo và vị trí ngồi còn trống. |
| 3 | Khách đứng dậy rồi cất ghế. | Trang đưa ghế về vị trí cất nếu đường đi hợp lệ. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 3, vật cản có thể ngăn kéo hoặc cất. Cách thao tác phụ thuộc Web3D, AR hoặc VR.

**Quy tắc nghiệp vụ.** Ghế cần được bỏ trống trước khi cất; có 34 ghế được thiết kế tương tác.

**Truy vết.** FR-04 · TC-04.

<!-- publication:diagram DIA-08 -->

### UC-06 · Trải nghiệm AR và VR

**Mục đích.** Cho khách mở chế độ nhập vai khi thiết bị tương thích.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** P507 đã tải và dựng được cảnh. Guest Preview dùng HTTPS. Bản chạy tại máy có thể dùng một ngữ cảnh an toàn được trình duyệt công nhận, chẳng hạn localhost. Trình duyệt và thiết bị phải hỗ trợ chế độ đã chọn. AR cần quyền camera và khả năng nhận diện mặt phẳng.

**Hậu điều kiện.** Phiên nhập vai kết thúc và trang Web3D dùng lại được.

<!-- publication:table Thao tác và phản hồi cho UC-06 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách nhấn **Trải nghiệm AR** hoặc **Vào VR**. | Trang yêu cầu trình duyệt mở phiên ngay từ lần nhấn. |
| 2 | Trong AR, khách cấp quyền khi được hỏi, hướng camera về mặt bàn, di chuyển nhẹ và chạm để đặt mô hình. Trong VR, khách điều khiển hướng nhìn. | Cảnh AR được đặt khi có bề mặt phù hợp. Khách có thể xem và chọn đối tượng. |
| 3 | Khách thoát phiên. | Trang giải phóng tài nguyên nhập vai và trở về chế độ web. |

**Luồng thay thế và ngoại lệ.** Khi thiếu hỗ trợ hoặc khách từ chối quyền, trang báo trạng thái và giữ Web3D. Trong AR, khách có thể tiếp tục dò mặt bàn hoặc chọn **Thoát XR**. Nếu trang chuyển nền trước khi trình duyệt cấp phiên, khách quay lại trang và thử lại sau khi yêu cầu cũ kết thúc. Với phiên đã hoạt động, trình duyệt quản lý khả năng hiển thị. Trang đóng phiên khi người dùng rời trang hoặc mất ngữ cảnh WebGL.

**Quy tắc nghiệp vụ.** Tùy chọn được mở theo khả năng thực tế. Kiểm thử giả lập và thiết bị thật được đánh giá riêng.

**Truy vết.** FR-06, NFR-05 · TC-06, TC-17.

## Quản lý danh mục không gian và đối tượng

Danh mục cho biết hệ thống đang quản lý phòng và đối tượng nào. Quản trị viên duy trì hồ sơ, còn người bảo trì kiểm và đưa phiên bản mô hình vào sử dụng.

<!-- publication:diagram DIA-36 -->

### UC-09 · Duy trì danh mục

**Mục đích.** Giữ danh mục đúng định danh trong khi cập nhật hoặc lưu trữ.

**Tác nhân.** Quản trị viên.

**Tiền điều kiện.** Đã đăng nhập và có quyền ghi danh mục.

**Hậu điều kiện.** Bản ghi được cập nhật với định danh ổn định và có lịch sử thao tác.

<!-- publication:table Thao tác và phản hồi cho UC-09 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Quản trị viên mở Quản lý đối tượng. | Trang tải danh sách và thông tin bản ghi đang chọn. |
| 2 | Quản trị viên nhập hoặc sửa thuộc tính. | Hệ thống kiểm tra dữ liệu và phiên bản, rồi lưu nếu hợp lệ. |
| 3 | Quản trị viên lưu trữ bản ghi. | Hệ thống giữ UUID và lịch sử, chặn ghi trạng thái mới. Hình học và danh mục synthetic công khai giữ nguyên. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, khi có xung đột phiên bản, bản nháp được giữ để so sánh trước khi lưu lại.

**Quy tắc nghiệp vụ.** Việc sửa hoặc ẩn không thay UUID và không xóa lịch sử hợp lệ.

**Truy vết.** FR-09 · TC-09.

<!-- publication:photo 08-admin-catalog.png -->

### UC-19 · Kích hoạt gói phòng

**Mục đích.** Bảo trì. Cho người bảo trì đưa gói phòng đã kiểm vào hoạt động.

**Tác nhân.** Người bảo trì.

**Tiền điều kiện.** Có gói phòng được phép dùng và cơ sở dữ liệu thử riêng đã xác minh.

**Hậu điều kiện.** Phiên bản hoạt động và 150 mã đối tượng P507 được đối chiếu.

<!-- publication:table Thao tác và phản hồi cho UC-19 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Người bảo trì kiểm tra tệp mô tả và mô hình. | Công cụ đối chiếu mã định danh, số đối tượng và mã băm. |
| 2 | Người bảo trì đăng ký hoặc kích hoạt phiên bản. | Hệ thống ghi ánh xạ danh mục và trạng thái phiên bản trong giao dịch. |
| 3 | Người bảo trì mở phòng. | Trang sử dụng phiên bản hoạt động để đối chiếu đối tượng. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 2, sai đích, tệp thay đổi hoặc ánh xạ không khớp làm dừng trước khi lưu.

**Quy tắc nghiệp vụ.** Hai mã chưa bố trí giữ trong hồ sơ mà không tính vào 150 đối tượng đã bố trí.

**Truy vết.** DR-01, NFR-03, NFR-04, NFR-06 · TC-15, TC-17.

<!-- publication:diagram DIA-16 -->

## Quản lý thông tin và trạng thái

Các luồng dưới đây tách rõ thông tin khách được đọc, dữ liệu quản trị riêng và việc công bố có kiểm soát. Sơ đồ trạng thái và trình tự làm rõ khi nào thông tin có thể xuất hiện.

<!-- publication:diagram DIA-05 -->

### UC-05 · Đọc trạng thái công khai

**Mục đích.** Cho khách biết tình trạng công khai và mức cập nhật.

**Tác nhân.** Khách tham quan.

**Tiền điều kiện.** Danh mục đã được đối chiếu cho phòng hoặc đối tượng.

**Hậu điều kiện.** Khách đọc trạng thái, nguồn và thời điểm quan sát.

<!-- publication:table Thao tác và phản hồi cho UC-05 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách mở phòng hoặc thông tin đối tượng. | Trang tải bản ghi công khai theo đúng chủ thể. |
| 2 | Khách tiếp tục xem khi có thay đổi. | Trang làm mới bản ghi và hiển thị nguồn, thời điểm và độ mới. |
| 3 | Khách thấy cảnh báo dữ liệu cũ. | Trang giữ trạng thái gần nhất trong lúc kết nối lại. |

**Luồng thay thế và ngoại lệ.** Thiếu nguồn, thiếu danh mục và mất kết nối có thông báo tương ứng. Sai thứ tự cập nhật chuyển sang UC-12.

**Quy tắc nghiệp vụ.** Dữ liệu quản trị riêng không đi vào kênh công khai.

**Truy vết.** FR-05 · TC-05.

### UC-10 · Ghi tình trạng và nguồn quan sát

**Mục đích.** Ghi quan sát và nguồn trong phạm vi dữ liệu quản trị.

**Tác nhân.** Quản trị viên.

**Tiền điều kiện.** Chủ thể hợp lệ, loại trạng thái, nguồn, thời điểm và phiên bản hiện tại đã được chọn.

**Hậu điều kiện.** Trạng thái hiện tại và lịch sử riêng được lưu nhất quán.

<!-- publication:table Thao tác và phản hồi cho UC-10 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Quản trị viên chọn chủ thể rồi nhập giá trị, nguồn và thời điểm. | Trang kiểm tra trường cần nhập theo loại trạng thái. |
| 2 | Quản trị viên lưu. | Máy chủ đối chiếu phiên bản đã đọc với phiên bản đang lưu. |
| 3 | Quản trị viên xem bản ghi sau khi lưu. | Trang hiển thị phiên bản mới và lịch sử tương ứng. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 2, dữ liệu không hợp lệ được từ chối. Xung đột 409 giữ bản nháp, tránh ghi đè thông tin vừa thay đổi.

**Quy tắc nghiệp vụ.** Bản ghi quản trị là riêng. Luồng công bố dữ liệu mẫu thuộc UC-21.

**Truy vết.** FR-10, DR-02 · TC-10, TC-12.

<!-- publication:diagram DIA-21 -->

<!-- publication:photo 09-admin-state.png -->

### UC-11 · Tra cứu lịch sử trạng thái

**Mục đích.** Giúp người có quyền xem lại các bản ghi theo phiên bản.

**Tác nhân.** Khách hoặc quản trị viên.

**Tiền điều kiện.** Đối tượng còn trong phạm vi xem và người dùng có đúng quyền.

**Hậu điều kiện.** Lịch sử hiển thị theo thứ tự phiên bản và kèm nguồn.

<!-- publication:table Thao tác và phản hồi cho UC-11 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Người dùng mở phần lịch sử tương ứng. | Hệ thống xác minh quyền trên đối tượng và tải trang đầu. |
| 2 | Người dùng chọn xem tiếp. | Hệ thống đọc các phiên bản sau vị trí đã trả. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 2, đối tượng bị ẩn hoặc ngoài quyền cho kết quả từ chối hoặc không tìm thấy. Khi hết dữ liệu, không có trang tiếp theo.

**Quy tắc nghiệp vụ.** Lịch sử công khai và lịch sử riêng dùng các phạm vi đọc khác nhau.

**Truy vết.** FR-11 · TC-10.

### UC-12 · Đồng bộ lại sau gián đoạn

**Mục đích.** Đưa thông tin về trạng thái mới nhất sau khi kết nối gián đoạn.

**Tác nhân.** Khách hoặc quản trị viên.

**Tiền điều kiện.** Danh mục đã được xác minh hoặc người quản trị có phiên hợp lệ.

**Hậu điều kiện.** Thông tin hội tụ về trạng thái máy chủ trong đúng phạm vi quyền.

<!-- publication:table Thao tác và phản hồi cho UC-12 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách mở trang tham quan. | Trang nhận trạng thái đầy đủ rồi áp lần lượt các thay đổi công khai. |
| 2 | Kết nối bị ngắt hoặc bỏ sót thay đổi. | Trang đánh dấu dữ liệu cũ và yêu cầu tải lại trạng thái. |
| 3 | Người quản trị tiếp tục dùng khu quản trị. | Trang chỉ nhận thông báo thay đổi và đọc lại chi tiết qua giao diện riêng. |

**Luồng thay thế và ngoại lệ.** Khi đồng bộ ở bước 2, bản tin lặp không làm thay đổi lần nữa. Phiên hết hạn khóa dữ liệu riêng và yêu cầu đăng nhập.

**Quy tắc nghiệp vụ.** Giữ góc nhìn và đối tượng đã chọn trong lúc khôi phục.

**Truy vết.** FR-12 · TC-11.

<!-- publication:diagram DIA-23 -->

### UC-21 · Công bố quan sát mẫu

**Mục đích.** Bảo trì. Cho người bảo trì công bố bản quan sát mẫu đã được xác định nguồn.

**Tác nhân.** Người bảo trì được phép.

**Tiền điều kiện.** Đúng cơ sở dữ liệu cục bộ, phiên bản phòng đã kích hoạt và quan sát hợp lệ.

**Hậu điều kiện.** Quan sát đã ghi xuất hiện ở khu vực công khai cùng nguồn.

<!-- publication:table Thao tác và phản hồi cho UC-21 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Người bảo trì xác định chủ thể, loại, nguồn và phiên bản. | Công cụ kiểm phạm vi dữ liệu và đối chiếu cơ sở dữ liệu đích. |
| 2 | Người bảo trì gửi quan sát. | Máy chủ so sánh phiên bản rồi lưu trạng thái, lịch sử và thông báo cùng giao dịch. |
| 3 | Người bảo trì đối chiếu trang tham quan. | Quan sát được phép công bố xuất hiện theo UC-05. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 2, sai chủ thể, nguồn hoặc phiên bản dừng ghi. Thử lại cùng quan sát có thể trả kết quả đã lưu.

**Quy tắc nghiệp vụ.** Chỉ công bố dữ liệu mẫu đã cho phép; bản ghi riêng ở UC-10 giữ phạm vi riêng.

**Truy vết.** FR-20 · TC-05, TC-10.

<!-- publication:diagram DIA-22 -->

## Quản lý phiên tham quan và thống kê

Khách quyết định có ghi phiên hay không. Quản trị viên có thể đối chiếu lượt ghé và sự kiện trong báo cáo mẫu. Các bài thử riêng kiểm cách hệ thống giữ dữ liệu khi kết nối gián đoạn.

<!-- publication:diagram DIA-37 -->

### UC-16 · Ghi phiên tham quan AIRC

**Mục đích.** Cho khách đồng thuận và theo dõi phiên của mình trong bản trình diễn.

**Tác nhân.** Khách tham quan bản trình diễn.

**Tiền điều kiện.** Chức năng mẫu được bật, phòng hợp lệ và trình duyệt hỗ trợ lưu/đồng bộ phiên.

**Hậu điều kiện.** Sau khi bắt đầu, phiên có lượt ghé đầu và quyền ghi, xóa theo phạm vi. Sau khi kết thúc, phiên và lượt hiện hành đều đóng. Nếu mất quyền ghi, dữ liệu chờ ở máy vẫn cần đối chiếu hoặc xử lý theo quyền xóa còn lại.

<!-- publication:table Thao tác và phản hồi cho UC-16 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách mở tab Phiên và chọn đồng thuận. | Trang giải thích mục đích và cho phép bắt đầu. |
| 2 | Khách chọn Bắt đầu ghi phiên. | Máy chủ ghi phiên, lượt ghé và cấp quyền có thời hạn. |
| 3 | Khách tiếp tục tham quan và mở thông tin đối tượng. | Hệ thống ghi sự kiện hợp lệ vào lượt ghé đang mở sau khi xác nhận quyền ghi. |
| 4 | Khách chọn **Kết thúc phiên**. | Sau khi máy chủ ghi `session_end`, phiên và lượt ghé đang mở có cùng thời điểm kết thúc. Giao diện xác nhận kết thúc sau khi gửi hàng chờ và đọc lại trạng thái `ended` từ máy chủ. |

**Luồng thay thế.** Ở bước 1, khách từ chối vẫn tham quan được. Ở bước 3, khi chuyển tới phòng tương thích, `transition()` đóng lượt hiện tại và mở lượt mới trong cùng phiên, đồng thời ghi `room_exit` rồi `room_enter`. Nếu tải lại trang, `resume()` trả phiên đang mở và lượt ghé hiện hành nếu quyền ghi còn hiệu lực. Với phiên đã đóng còn đọc được, phản hồi có `status: ended` và `room_visit: null`.

**Ngoại lệ.** Khi mất xác nhận ở bước 3 hoặc 4, gửi lại thao tác cùng mã để máy chủ đối chiếu. Nếu quyền ghi hết hiệu lực, giao diện báo dừng ghi. Nếu còn sự kiện kết thúc đang chờ, giao diện chưa xác nhận phiên đã đóng. Máy chủ xử lý `session_end` trong `ingest()`.

**Quy tắc nghiệp vụ.** Mỗi lượt ghé gắn với phiên bản gói phòng và chỉ nhận loại sự kiện được phép.

**Truy vết.** FR-16 · TC-13.

<!-- publication:diagram DIA-29 -->

<!-- publication:photo 05-visitor.png -->

### UC-18 · Đọc và xuất báo cáo

**Mục đích.** Cho quản trị viên xem và xuất số liệu theo bộ lọc và quyền truy cập.

**Tác nhân.** Quản trị viên.

**Tiền điều kiện.** Đã đăng nhập; tính năng báo cáo mẫu được bật.

**Hậu điều kiện.** Danh sách, chi tiết và tệp xuất nhất quán trong phạm vi lọc.

<!-- publication:table Thao tác và phản hồi cho UC-18 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Quản trị viên mở Phân tích sản phẩm và chọn khoảng ngày, phòng. | Trang trả số phiên, lượt ghé, tương tác và đánh giá trong bộ lọc. |
| 2 | Quản trị viên chọn xem phiên. | Trang hiển thị lượt ghé và sự kiện được phép xem. |
| 3 | Quản trị viên yêu cầu xuất CSV hoặc JSON. | Máy chủ kiểm quyền xuất, kiểm giới hạn và tạo tệp. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 3, nếu khoảng ngày sai hoặc tệp vượt giới hạn, trang yêu cầu điều chỉnh bộ lọc.

**Quy tắc nghiệp vụ.** Bộ lọc ngày tính theo UTC và dữ liệu báo cáo thuộc phạm vi mô phỏng.

**Truy vết.** FR-18 · TC-14.

<!-- publication:diagram DIA-27 -->

<!-- publication:photo 11-admin-analytics.png -->

### UC-13 · Bắt đầu phiên trong môi trường kiểm thử

**Mục đích.** Kiểm thử. Kiểm nghiệm việc tạo phiên mẫu có đồng thuận.

**Tác nhân.** Khách trong bài kiểm thử.

**Tiền điều kiện.** Chức năng thử nghiệm được bật và cơ sở dữ liệu riêng sẵn sàng.

**Hậu điều kiện.** Mỗi lần bắt đầu hợp lệ có một phiên và một sự kiện bắt đầu.

<!-- publication:table Thao tác và phản hồi cho UC-13 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách đọc nội dung đồng thuận rồi chọn bắt đầu. | Trang chuẩn bị mã cho lần bắt đầu. |
| 2 | Khách chờ phản hồi. | Máy chủ ghi phiên một lần và cấp bằng chứng quyền truy cập. |
| 3 | Khách tiếp tục tương tác. | Trang giữ thông tin cần thiết để có thể tải lại phiên. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, thử lại cùng mã trả cùng phiên. Sai nguồn hoặc chức năng bị tắt sẽ bị từ chối.

**Quy tắc nghiệp vụ.** Phiên kiểm thử dùng dữ liệu mẫu và phải có đồng thuận.

**Truy vết.** FR-13 · TC-12.

<!-- publication:diagram DIA-24 -->

### UC-14 · Khôi phục phiên sau tải lại

**Mục đích.** Kiểm thử. Kiểm nghiệm việc khôi phục phiên mẫu sau tải lại.

**Tác nhân.** Khách trong bài kiểm thử.

**Tiền điều kiện.** Trình duyệt còn thông tin của phiên và quyền truy cập còn hạn.

**Hậu điều kiện.** Khôi phục cùng phiên và giữ tương tác chưa được xác nhận.

<!-- publication:table Thao tác và phản hồi cho UC-14 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách tải lại trang. | Trang đọc thông tin cục bộ và các sự kiện đang chờ. |
| 2 | Khách trở lại phần ghi phiên. | Trang hỏi máy chủ về phiên, ghép dữ liệu đã lưu với sự kiện còn chờ. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, mất quyền hoặc hết hạn thì ngừng nối lại và thông báo. Khi mất mạng, trang giữ phần còn chờ trong phạm vi lưu được.

**Quy tắc nghiệp vụ.** Máy chủ xác định phiên và trạng thái đã ghi.

**Truy vết.** FR-14 · TC-12.

<!-- publication:diagram DIA-26 -->

### UC-15 · Gửi lại sự kiện đang chờ

**Mục đích.** Kiểm thử. Kiểm nghiệm chuyển sự kiện đang chờ khi mạng trở lại.

**Tác nhân.** Khách trong bài kiểm thử.

**Tiền điều kiện.** Phiên mẫu đang ghi và có sự kiện chưa gửi hoặc chưa xác nhận.

**Hậu điều kiện.** Mỗi mã sự kiện hợp lệ được ghi đúng một lần.

<!-- publication:table Thao tác và phản hồi cho UC-15 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách tương tác khi mạng yếu hoặc mất mạng. | Trang tạo mã riêng và giữ sự kiện hợp lệ trong hàng chờ. |
| 2 | Kết nối trở lại. | Trang gửi theo lô và chỉ loại các mã máy chủ đã xác nhận. |
| 3 | Khách kết thúc phiên. | Trang dùng vị trí dự phòng cho sự kiện kết thúc kể cả khi có 128 tương tác chờ. |

**Luồng thay thế và ngoại lệ.** Ở bước 2 hoặc 3, nếu lô lớn quá giới hạn, trang chia nhỏ; khi mất xác nhận, gửi lại cùng mã.

**Quy tắc nghiệp vụ.** Mã sự kiện giữ nguyên trong mọi lần gửi lại.

**Truy vết.** FR-15, DR-02 · TC-12, TC-10.

<!-- publication:diagram DIA-25 -->

### UC-20 · Kết thúc hoặc xóa phiên kiểm thử

**Mục đích.** Kiểm thử. Kiểm nghiệm kết thúc và xóa phiên mẫu có quyền phù hợp.

**Tác nhân.** Khách trong bài kiểm thử.

**Tiền điều kiện.** Phiên mẫu tồn tại và yêu cầu có bằng chứng quyền hợp lệ.

**Hậu điều kiện.** Kết thúc giữ lịch sử; xóa loại bỏ phiên liên quan và thu hồi quyền khôi phục.

<!-- publication:table Thao tác và phản hồi cho UC-20 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách chọn kết thúc. | Trang dừng ghi tương tác mới và gửi sự kiện kết thúc. |
| 2 | Khách chọn xóa riêng khi cần. | Máy chủ xác minh quyền, xóa phiên và bản ghi phụ thuộc. |
| 3 | Khách kiểm tra trạng thái. | Trang chỉ báo hoàn tất sau phản hồi phù hợp. |

**Luồng thay thế và ngoại lệ.** Ở bước 1 hoặc 2, mất xác nhận giữ trạng thái đang chờ. Sai quyền bị từ chối. Không thể khôi phục phiên đã xóa bằng quyền cũ.

**Quy tắc nghiệp vụ.** Kết thúc và xóa có tác dụng khác nhau; sự kiện kết thúc chỉ ghi một lần.

**Truy vết.** FR-19 · TC-12.

## Câu hỏi và phản hồi

Khách có thể đặt câu hỏi hoặc gửi đánh giá cho phạm vi phù hợp. Sơ đồ điều kiện làm rõ quan hệ giữa quyền gửi, đồng thuận riêng và chức năng ghi phiên.

<!-- publication:diagram DIA-38 -->

### UC-17 · Gửi câu hỏi hoặc đánh giá

**Mục đích.** Tiếp nhận câu hỏi hoặc đánh giá, đồng thời cho quản trị viên xử lý câu hỏi.

**Tác nhân.** Khách và quản trị viên.

**Tiền điều kiện.** Phòng và chức năng mẫu đang khả dụng.

**Hậu điều kiện.** Máy chủ xác nhận lượt gửi sau khi lưu, quản trị viên có thể xử lý câu hỏi.

<!-- publication:table Thao tác và phản hồi cho UC-17 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Khách mở Hỏi & Phản hồi rồi chọn câu hỏi hoặc đánh giá. | Trang hiển thị biểu mẫu, đối tượng nhận và yêu cầu đồng thuận tương ứng. |
| 2 | Khách nhập nội dung hoặc điểm rồi gửi. | Máy chủ kiểm tra điều kiện và ghi theo mã lượt gửi. |
| 3 | Quản trị viên mở Câu hỏi & Phản hồi. | Hệ thống hiển thị lượt gửi và cho cập nhật trạng thái câu hỏi theo quyền. |

**Luồng thay thế và ngoại lệ.** Ở bước 2, ghi phiên có thể tắt khi gửi. Quyền xóa hết hạn hoặc xung đột trạng thái sẽ có phản hồi riêng.

**Quy tắc nghiệp vụ.** Quyền gửi, quyền xóa và đồng thuận riêng cho từng lượt; sửa trạng thái có lịch sử.

**Truy vết.** FR-17 · TC-13.

<!-- publication:diagram DIA-33 -->

<!-- publication:photo 06-questions.png -->

## Từ quan sát đến tra cứu tại P507

**AS-IS · UC-08 đến UC-12.** Người quản trị đăng nhập cục bộ, chọn phòng hoặc tìm đối tượng theo danh mục. Khi bổ sung tài sản, kiểm tra mã trước khi tạo để tránh trùng. Nếu chưa có liên kết R5, tiếp tục quản lý bằng danh sách. Khi lưu trữ, xác nhận UUID, giữ lịch sử và dừng ghi trạng thái mới cho đối tượng đó.

1. Đối chiếu lịch, thiết bị hoặc hiện vật với nguồn được phép. Nhập giá trị, thời điểm có múi giờ và thông tin nguồn rồi lưu.
2. Nếu người khác vừa sửa, giữ nội dung đang nhập, tải phiên bản mới và đối chiếu trước khi ghi lại. Kiểm tra kết quả trong lịch sử và tab Admin thứ hai.
3. Khi nguồn mâu thuẫn, liên hệ đầu mối quản lý. Sau khi kiểm tra tại phòng, ghi quan sát mới để giữ dấu vết lần trước.

**TO-BE · UC-05 trong phạm vi quản trị.** Người quản trị xem lại phòng hoặc chọn đối tượng đã liên kết trên Shared Viewer trong Admin. Đối chiếu thông tin với lần ghi ở bước 2. Nếu sai liên kết, dừng hiển thị dữ liệu đối tượng và kiểm tra Room Package.

**Khách tham quan.** Mở phòng, chọn đối tượng, đọc thông tin công khai rồi tiếp tục lượt hiện tại. Câu hỏi, đánh giá và báo cáo tuân theo hợp đồng hiện hành. Phản hồi của khách cần được kiểm chứng trước khi dùng làm nguồn.

## Quản trị hệ thống

Quản trị viên xác thực trước khi thực hiện các tác vụ cần quyền. Quyền tiếp tục có hiệu lực theo phiên và được thu hồi khi đăng xuất.

<!-- publication:diagram DIA-06 -->

### UC-08 · Đăng nhập và đăng xuất quản trị

**Mục đích.** Cấp và thu hồi quyền truy cập khu vực quản trị.

**Tác nhân.** Quản trị viên.

**Tiền điều kiện.** Bản cục bộ cho phép quản trị và có tài khoản hợp lệ.

**Hậu điều kiện.** Phiên được cấp khi đăng nhập và thu hồi sau đăng xuất.

<!-- publication:table Thao tác và phản hồi cho UC-08 -->

| Bước | Tác nhân thực hiện | Hệ thống phản hồi |
| --- | --- | --- |
| 1 | Quản trị viên nhập tên và mật khẩu. | Hệ thống xác minh thông tin rồi mở khu vực quản trị khi hợp lệ. |
| 2 | Quản trị viên thực hiện thao tác ghi. | Máy chủ xác minh phiên, nguồn yêu cầu và mã chống giả mạo. |
| 3 | Quản trị viên chọn Đăng xuất. | Máy chủ thu hồi phiên và trang trở lại màn đăng nhập. |

**Luồng thay thế và ngoại lệ.** Ở bước 1, sai thông tin hoặc vượt giới hạn được báo rõ. Phiên hết hạn yêu cầu đăng nhập lại.

**Quy tắc nghiệp vụ.** Chỉ phiên hợp lệ mới được đọc dữ liệu riêng hoặc thay đổi bản ghi.

**Truy vết.** FR-08, NFR-02 · TC-08.

[Đặc tả yêu cầu](../requirements/D02-SRS.md) · [Kiểm thử và ma trận truy vết](../testing/D08-TEST-RTM.md) · [Thiết kế giao diện](../ui-ux/D07-INTERACTION.md).

<!-- publication:diagram DIA-20 -->

## Nghiệp vụ bổ sung trong thử nghiệm P507

### UC-22 · Hỏi đối tượng (FR-21)

**Tác nhân và điều kiện.** FR-21 và NFR-07. Khách trong Shared Viewer P507, bản local bật hai cờ theo D04, package active có mapping ready và hồ sơ public đang bật. Khách có thể hỏi bằng chữ khi chưa bắt đầu Product Visitor. Guest Preview không có chức năng này.

**Luồng chính.** Từ nút Hỏi, lựa chọn vật hoặc nhân vật, khách chọn hồ sơ, nhập rồi gửi. Khách cũng có thể đồng ý dùng mic rồi chọn sửa bản chép hoặc Nói trực tiếp để gửi khi kết thúc lời nói. Lệnh xác nhận đích bằng giọng nói được xử lý ngay trong Viewer theo D07. Máy chủ chọn nguồn theo phòng/revision và định danh, trả lời kèm nguồn, phiên bản, đích hướng nhìn nếu có. Khách quyết định bấm hướng nhìn. Sau lượt hỏi, lịch sử hiển thị trong bộ nhớ của panel, chỉ số được ghi khi đồng ý và phiên/lượt ghé Product còn hợp lệ theo D06.

**Luồng thay thế và ngoại lệ.** Không đồng ý mic hoặc đo vẫn hỏi bằng chữ. Thiếu giọng cục bộ dùng phụ đề. Danh mục rỗng hoặc hồ sơ bị tắt không cho hỏi hồ sơ đó. Mơ hồ thì yêu cầu chỉ rõ, ngoài tri thức thì từ chối, 404/409/503 hiển thị lỗi chung và có thể thử lại. Khi thu gọn, đổi agent, rời panel, ẩn trang hoặc offline, trình duyệt hủy công việc đang chờ và bỏ kết quả muộn. Tải lại mất lịch sử panel. Khi ID hoặc trạng thái phiên Product đổi, key của AgentPanel đổi, React remount panel và cleanup hủy yêu cầu, micro và giọng phát đang chờ ở trình duyệt. Server kiểm scope và điều kiện ghi khi xử lý lượt. Khách vẫn có thể mở phiên hỏi độc lập. Đã kiểm bỏ phản hồi muộn khi đổi phiên và revision trong [fixture AgentPanel](../testing/D08-TEST-RTM.md#review-240087f). Hủy tại trình duyệt không bảo đảm dừng xử lý phía máy chủ.

Khi khách hỏi hướng dẫn viên “Điều hòa 01 có đang hoạt động không?”, người tiếp nhận là hướng dẫn viên, còn bản ghi cần đọc thuộc điều hòa 01. Tách hai vai trò này giúp tránh trả vị trí thay cho tình trạng. Nếu chỉ hỏi “điều hòa” và có nhiều máy, khách cần chọn máy trước. **Ngoại lệ đích hỏi · tiêu chí chấp nhận.** Nếu lời hỏi thực sự nhắm vào người đang hội thoại, dùng hồ sơ đã chọn. Nếu lời hỏi nêu nhóm có nhiều đối tượng công khai, yêu cầu chọn một mã mà không hướng camera. Nếu không nhận diện được đối tượng đã nhắc, yêu cầu mô tả hoặc chọn mã. Nếu mã rõ ràng nhưng không tồn tại, bị ẩn hoặc nằm ngoài scope, trả thiếu dữ liệu công khai và không để lộ hồ sơ nội bộ. Vật UNPLACED không có hành động focus. Với một đích công khai xác minh được, chỉ trả thành công khi nội dung, nguồn và đích thuộc đúng vật. Baseline F02 có thể tự chuyển sang Guide khi `references` trả danh sách rỗng. [Đối chiếu D08](../testing/D08-TEST-RTM.md#hiệu-chỉnh-sau-review-độc-lập).

**Diễn giải trạng thái.** Tình trạng sẵn sàng phục vụ không cho biết thiết bị có đang bật điện.

### UC-23 · Quản lý tri thức và đối chiếu lượt hỏi (FR-22)

FR-22 và NFR-07. Admin có phiên và quyền operator, mở tab Agent rồi lọc hồ sơ. Khi lưu, gửi CSRF và version đang xem. Giao dịch giữ bản cũ trong lịch sử và tăng version. Xung đột trả 409, cần đọc bản mới trước khi sửa tiếp. 401 yêu cầu đăng nhập lại, 503 loại dữ liệu cũ khỏi giao diện Admin. Kiểm lại bằng UC-22 và đối chiếu chỉ số phiên bản hiện tại. Chưa có mẫu thì tỷ lệ chưa xác định. Khi Admin chuyển mô phỏng AC-01 sang bảo trì, kiểm AC-02 vẫn giữ nguyên và quan sát có version riêng. Tri thức nội bộ, hồ sơ tắt và thống kê ngoài phiên bản hiện tại bị loại khỏi các đường tương ứng. [Contract D06](../design/D06-INTERFACES.md#api-agent-cục-bộ--hiện-trạng-draft-52).

**Ranh giới với đề xuất.** Pilot đã xử lý nhiều bước trong một yêu cầu, đề nghị chuyển vai và kiểm lại trạng thái. Tiếp tục tác vụ qua nhiều yêu cầu, xác nhận liên phiên và truy cập ký ức bền vững còn chờ duyệt. Invalidating revision hoặc một mục tiêu mới phải chặn kết quả đang chờ trước tác động UI. Dùng UC-23 cho kiểm tra phân quyền registry và đối chiếu vai thực thi. [Điều kiện và kịch bản D08](../testing/D08-TEST-RTM.md#thiết-kế-thực-nghiệm-agent-chờ-duyệt).

## Mở rộng UC-22 và UC-23 trong profile Gói 2

Với UC-22, khách chọn Guide và gửi mục tiêu khi room/revision đã xác minh. Hệ thống phân biệt câu hỏi ngắn, mục tiêu hành trình và tham chiếu không có căn cứ. Guide hỏi rõ nếu cần. Máy chủ chọn đích theo dữ liệu công khai, thực hiện thao tác đọc và tổng hợp nguồn. Khách chọn hướng nhìn hoặc mở hội thoại với đích được đề xuất. Khi trạng thái thay đổi trong lúc tính hành trình, chọn lại theo quan sát mới và số lần lập lại còn lại. Khi khách đổi mục tiêu, hủy lượt đang chờ ở trình duyệt và gửi lượt mới. Nếu mất kết nối, hết hạn, đích bị thu hồi hoặc không có placement, chỉ cung cấp phần có căn cứ và không đưa đích focus sai. Với UC-23, Admin dùng bản ghi và version hiện hành để kiểm nguồn, cập nhật thủ công và đối chiếu chỉ số của hồ sơ tiếp nhận. Chi tiết vai thực thi thuộc bằng chứng thử nghiệm nội bộ.

### Luồng thay thế UC-22 sau review Gói 2

Với câu hỏi đủ quyền, Guide giải quyết các ý định trên một chủ thể, hoặc tìm ứng viên theo mục tiêu có điều kiện. Nhóm nhiều chủ thể mơ hồ → yêu cầu chọn; mã ngoài danh mục, không công khai hay UNPLACED → không focus. Khách có thể loại trừ đối tượng khi tìm thiết bị; yêu cầu loại trừ không rõ, hết ngân sách, thiếu trạng thái hay trạng thái đổi liên tục → kết thúc có lý do và không focus. Với câu nhiều ý thiếu một phần, nêu phần có căn cứ và phần thiếu, không báo thành công cả lượt. Câu hỏi “có đang bảo trì không?” vẫn là truy vấn trạng thái.

### Luồng UC-22 · điều kiện, hỏi tiếp và chuyển vai

Tiền điều kiện là pilot bật và Room Context ready. Khách chọn vai rồi gửi câu. API phân giải tham chiếu từ catalog công khai của revision đó; chủ thể đang chọn dùng cho đại từ và cụm chỉ định phù hợp. Trong tìm kiếm, bộ lập kế hoạch lọc yêu cầu loại trừ, đọc tình trạng, chọn đích và xác nhận lại trước khi trả lời. Nếu câu gồm các bước đọc tường minh, mỗi bước được giải quyết trong cùng request; chỉ trả đích thao tác khi đủ căn cứ và đích duy nhất. Khi thiếu dữ liệu, kết quả nêu phần làm được và phần còn thiếu. Nếu có yêu cầu ghi, từ chối toàn lượt trước tra cứu. Khi tìm thấy đích handoff hợp lệ, khách có thể chọn hỏi tiếp. Camera chỉ đổi khi khách bấm hướng nhìn và Viewer xác minh đích.

#### UC-22 · đối chiếu DIA-46

Điều kiện trước là demo local đã bật và khách mở bảng hỏi. (1) Khách chọn vai rồi gửi chữ, bản chép đã sửa hoặc câu nói đã chốt ở chế độ trực tiếp. (2) Khi bật phân tích, chỉ thử lấy gợi ý một lần cho câu đọc đơn còn thiếu ý định rõ. Lỗi hoặc quá hạn chuyển về luật. (3) Đọc phòng và danh sách công khai hiện hành. Không có vai thì kết thúc với 404. (4) Xác định các mục tiêu, từ chối ghi hoặc hỏi lại khi mơ hồ. (5) Tra hồ sơ, trạng thái và vị trí khi cần, kiểm lại đề xuất có điều kiện. Nếu không còn ứng viên thì dừng đề xuất. (6) Trả nội dung có nguồn hoặc lý do thiếu căn cứ. (7) Khách có thể chọn hướng nhìn, xác nhận chuyển vai hoặc giữ vai. Sau lượt hỏi, dữ liệu nghiệp vụ giữ nguyên. Chỉ ghi phép đo khi đủ điều kiện hiện hành.

### Vòng đời quyết định P507 · UC-22 và UC-23

FR-21, FR-22 và NFR-07 áp dụng cho lượt hỏi, xác nhận đích và quản trị.

Khách mở hội thoại, chọn vai, hỏi và xem kết quả kèm nguồn. Khi có đích, khách xác nhận bằng tiếng Việt hoặc nút. Máy chủ đối chiếu lại phòng, revision, vai, quyền, phiên bản và quan sát liên quan. Nếu dữ liệu đã đổi, Viewer yêu cầu hỏi lại, không thực hiện tác động cũ. Xác nhận nhìn vẫn cho phép hỏi tiếp. Xác nhận chuyển vai kết thúc đề xuất và mở hồ sơ mới. Hủy, hết hạn hoặc thay lượt làm mất hiệu lực đề xuất. Tùy chọn cách nhập chỉ áp dụng trên thiết bị được đồng ý.

Quản trị viên lọc theo tên, loại, khả năng hội thoại hoặc tình trạng mô phỏng, chọn hồ sơ, xem chỉ số, chỉnh nội dung, kiểm tra nguồn, lưu hoặc bỏ thay đổi. Khi xung đột phiên bản, giữ bản nháp và thông báo. Khi mất quyền thì đóng màn hình quản trị. Bảng chỉ số và tệp xuất phản ánh bộ lọc hiện tại.

#### Từ vật trong cảnh tới câu trả lời trong UC-22

1. Khách chọn một vật đã đối chiếu trong P507 và mở hỏi đáp từ thẻ thông tin. Viewer dùng hồ sơ công khai trùng mã, vẫn giữ hướng nhìn. Nếu thiếu hồ sơ thì báo rõ và cho trở lại hướng dẫn viên.
2. Khách tự nhập, dùng gợi ý hoặc cho phép micro. Khi có nhiều vật phù hợp, Guide đưa danh sách tên kèm mã để phân biệt. Khách chọn một mã, kiểm tra câu đã soạn rồi gửi. Chỉ yêu cầu gửi mới truy vấn trạng thái.
3. Hệ thống minh họa nguồn và các bước của kết quả. Khách xác nhận riêng việc nhìn hoặc chuyển vai. Khi không thể xác nhận, hủy yêu cầu cũ và mời hỏi lại. Thao tác kết thúc xóa lịch sử cục bộ.
4. Người vận hành kiểm tra hồ sơ, số lượt lỗi và P95 trong mục Agent. Họ có thể xếp lại danh sách và xuất CSV/JSON theo thứ tự đang thấy. Phiên Product và M4 vẫn tách biệt.

## Luồng chọn thiết bị theo trạng thái · P507

1. Khách gõ hoặc đọc “So sánh AC-01 và AC-02” cho hướng dẫn viên. Khách cũng có thể yêu cầu “Tìm thiết bị thay thế AC-02”.
2. Hướng dẫn viên đối chiếu các trạng thái công khai. Khi so sánh, nếu cả hai cùng sẵn sàng hoặc không máy nào sẵn sàng thì trả kết quả mà không chọn đích. Khi tìm máy thay thế, giữ nguyên nếu máy ban đầu sẵn sàng. Nếu cần thay, lấy máy sẵn sàng cùng loại đầu tiên theo thứ tự mã của danh mục. Nêu rõ giới hạn khi thiếu dữ liệu.
3. Khách xem nguồn và tự xác nhận. Đổi phiên bản của một trong hai thiết bị sẽ làm đề xuất cũ mất hiệu lực. Khách có thể soạn lại yêu cầu để tra cứu mới.
