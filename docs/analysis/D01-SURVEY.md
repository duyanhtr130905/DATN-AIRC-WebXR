# D01 — Khảo sát hiện trạng và nhu cầu sử dụng

**Phiên bản 1.4 · 03/12/2026 · IN_REVIEW**

## Giới thiệu đề tài

AIRC WebXR đưa một không gian của trung tâm lên trình duyệt để khách có thể tìm phòng, quan sát bố cục và tìm hiểu các đối tượng trong phòng trước khi đến trực tiếp. Môi trường mô phỏng P507 là phạm vi triển khai hiện tại. Người vận hành có khu vực riêng để duy trì danh mục, ghi nhận tình trạng và xem báo cáo mẫu.

## Hiện trạng phòng P507

P507 là phòng làm việc của nghiên cứu sinh AIRC và thực tập sinh. Theo chủ dự án, phòng thường làm việc từ 08:30 đến 17:30, thứ Hai đến thứ Sáu. Thiết bị nhìn chung còn tốt và chủ dự án chưa ghi nhận hỏng hóc. Phòng hiện không có sản phẩm nghiên cứu hoặc thiết bị đặc biệt theo mô tả đã cung cấp.

Từ 13 ảnh tham chiếu, có thể nhận ra các khu bàn ghế và máy tính, khu lưu trữ tài liệu, bảng trắng, TV, máy chiếu, cây nước, tủ lạnh, kệ sinh hoạt với bộ ấm chén, kệ giày, cửa sổ, rèm và các cụm trang trí. Ảnh đủ để đối chiếu bố cục và các nhóm đồ vật. Số lượng, kiểu máy, tình trạng của từng thiết bị và quyền công bố vẫn cần xác nhận theo quy trình khảo sát. [Checklist khảo sát](../04-airc-survey-checklist.md).

Số đo sơ bộ của phòng là 6,00 × 8,10 × 3,50 m, theo thông tin chủ dự án cung cấp. Mô hình ảo P507 R5 Compact có kích thước 7,26 × 10,76 × 3,50 m, do bố trí và lối đi trong mô phỏng được điều chỉnh. Chủ dự án đã chấp nhận hình thức mô phỏng sau khi xem bảy cặp ảnh dựng cùng góc nhìn. Mức tương đồng 90–95% là mục tiêu thiết kế theo cảm quan.

## Bài toán và nhóm sử dụng

Khách cần biết phòng nào có thể tham quan, di chuyển trong phòng và tìm thông tin về một đối tượng mà không phải biết khái niệm về mô hình 3D. Người vận hành cần có cách cập nhật thông tin, biết bản ghi có nguồn nào và kiểm soát nội dung khách được xem. Đại diện AIRC xác nhận dữ liệu, quyền sử dụng và người chịu trách nhiệm cập nhật. Chủ đồ án và giảng viên xác nhận phạm vi và cách đánh giá. Nhóm tiếp quản duy trì danh mục, mô hình và hệ thống kỹ thuật.

Bài toán gồm ba phần: biểu diễn không gian gắn với danh mục, cho phép tham quan qua Web3D và WebXR, và lưu vết theo phạm vi đồng thuận. Cần phân biệt hình học dựng từ khảo sát với trạng thái do một nguồn dữ liệu cập nhật. Khách cần thấy hệ thống đang hiển thị thông tin đã xác minh, thông tin cũ hay chỉ mô hình cục bộ.

## Phạm vi và tính khả thi

| Phạm vi | Tình hình và giới hạn |
| --- | --- |
| Tham quan P507 | Khách mở mô hình, tìm đối tượng và dùng các điều khiển phù hợp thiết bị. Các vị trí chưa khảo sát hiển thị ở trạng thái khóa. |
| Danh mục và tình trạng | Bản mô phỏng dùng dữ liệu mẫu cho lịch phòng, tình trạng thiết bị và thông tin trưng bày. Nội dung thực cần nguồn có thẩm quyền và quyền công bố. |
| Lưu phiên, câu hỏi, đánh giá | Các chức năng có thể trình diễn bằng dữ liệu mẫu. Thu thập hoặc phân tích từ khách thật phụ thuộc chính sách và đồng thuận được duyệt. |
| AR và VR | Khả năng mở chế độ phụ thuộc trình duyệt, thiết bị và quyền truy cập. Kiểm thử giả lập phục vụ đánh giá kỹ thuật, thiết bị đại diện cần phép thử riêng. |

Sơ đồ quy trình cho thấy các bước từ thông tin khảo sát đến mô hình hiển thị trong trình duyệt. Việc đối chiếu danh mục với mô hình giúp người dùng mở đúng đối tượng khi chọn trên cảnh hoặc danh sách.

<!-- publication:diagram DIA-31 -->

## Điều kiện đánh giá ngoài thực địa

Để sử dụng dữ liệu AIRC, đơn vị cần xác nhận không gian, kiểm kê đối tượng, nguồn cập nhật, chu kỳ dữ liệu và phạm vi được phép lưu, trình diễn hoặc công bố. Thử nghiệm với người tham gia cần có đồng thuận và kịch bản đo được phê duyệt. Phạm vi nghiệm thu mở rộng vẫn yêu cầu tối thiểu ba phòng thực theo các tiêu chí gốc. [Tiêu chí đánh giá](../02-requirements-kpi.md) · [Quy trình thực địa](../closure/FIELD-AND-KPI-PROTOCOL.md).
