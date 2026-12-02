# D07 — Thiết kế giao diện và tương tác

**Phiên bản 1.4 · 03/12/2026 · IN_REVIEW**

## Nguyên tắc thiết kế

Khách cần biết mình đang ở đâu, có thể làm gì và hệ thống đang hiển thị dữ liệu ở mức xác minh nào. Giao diện duy trì lối về Không gian và cho khách sử dụng danh sách khi cảnh không khả dụng. Khu vực quản trị tách rõ dữ liệu riêng, trạng thái thay đổi và tác vụ cần xác nhận.

## Sơ đồ điều hướng và bố cục

Trang Tổng quan dẫn tới Không gian. Từ đó khách mở phòng có thể tham quan. Giao diện quản trị có lối vào riêng và yêu cầu đăng nhập trước khi hiển thị các chức năng được cấp quyền. Sơ đồ thể hiện những lối đi chính và nơi người đọc tìm thấy danh sách, mô hình hoặc thông tin chi tiết.

<!-- publication:diagram DIA-32 -->

## Hệ thống thành phần giao diện

Các màn hình dùng chung điều hướng, nút thao tác, thông báo và cách đặt tiêu điểm. Màu trạng thái luôn đi kèm chữ nhận biết để người dùng hiểu khi dữ liệu đang tải, có lỗi hoặc cần làm mới. Bản trình diễn dùng Be Vietnam Pro cho văn bản và JetBrains Mono cho mã, số liệu. Điều khiển và thông báo dùng cùng hệ khoảng cách và cỡ nút trên các màn hình. [Định nghĩa giao diện](../../apps/web/src/styles/tokens.css).

| Thành phần | Vai trò |
| --- | --- |
| Thanh điều hướng | Cho biết khu vực hiện hành và cung cấp đường sang Không gian hoặc Quản trị. |
| Nút thao tác | Nêu hành động cụ thể như Đặt lại, thử tải lại, lưu hoặc xuất. |
| Trạng thái | Phân biệt đang tải, chưa có dữ liệu, dữ liệu cũ, lỗi và chức năng chưa khả dụng. |
| Hộp xác nhận | Cho người dùng xem lại trước thao tác như lưu trữ bản ghi. Khi đóng, tiêu điểm quay về điều khiển mở hộp. |
| Thông báo | Giúp đọc phản hồi của thao tác tại chỗ. Giao diện hỗ trợ thông báo cho trình đọc màn hình và giảm chuyển động khi được yêu cầu. |

## Trang chủ và danh mục không gian

Trang chủ giới thiệu mục đích dự án và dẫn khách tới nơi chọn phòng. Danh mục trình bày các không gian theo mức khả dụng. P507 có lối mở mô hình. Các vị trí chưa khảo sát nêu lý do đang khóa.

<!-- publication:photo 01-home.png -->

<!-- publication:photo 02-spaces.png -->

| Thành phần | Hành vi |
| --- | --- |
| Không gian | Mở danh mục phòng từ thanh điều hướng. |
| Thẻ P507 | Hiển thị thông tin phòng và nút mở mô hình. |
| Thẻ phòng khóa | Giữ thông tin giới thiệu và lý do khách chưa thể mở. |

## Trang tham quan và thông tin đối tượng

Ở màn hình rộng, vùng cảnh nằm giữa danh sách đối tượng và bảng thông tin. Khách có thể chọn từ cả cảnh và danh sách. Khi đổi đối tượng, góc nhìn giữ nguyên. Bảng Thông tin thể hiện tên, trạng thái và nguồn có sẵn. Dữ liệu chưa đối chiếu được ghi rõ.

<!-- publication:photo 03-viewer.png -->

<!-- publication:photo 04-inspector.png -->

| Thành phần | Hành vi |
| --- | --- |
| Danh mục đối tượng | Tìm theo tên hoặc mã, chọn đối tượng và mở thông tin ngay cả khi cảnh gặp lỗi. |
| Thanh điều khiển cảnh | Di chuyển, xoay, đặt lại và mở toàn màn hình. AR/VR hiện theo khả năng của thiết bị. |
| Thông tin | Tách thông tin mô hình, danh mục xác minh và tình trạng được công bố. |

## Phiên tham quan, câu hỏi và đánh giá

Các bảng bên cạnh cảnh giữ khách tại phòng đang xem. Tab Phiên giải thích mục đích, yêu cầu đồng thuận trước khi ghi và hiển thị trạng thái ghi hay đã kết thúc. Tab Hỏi & Phản hồi có lựa chọn câu hỏi và đánh giá. Mỗi lượt gửi có đồng thuận riêng. Khi gửi theo một đối tượng, tên đối tượng hiện trước bước gửi.

<!-- publication:photo 05-visitor.png -->

<!-- publication:photo 06-questions.png -->

<!-- publication:photo 07-feedback.png -->

| Thành phần | Hành vi |
| --- | --- |
| Phiên | Bắt đầu hoặc kết thúc ghi. Sau tải lại, trang báo phiên được khôi phục hoặc nêu lý do chưa xác nhận được. |
| Câu hỏi | Cho nhập văn bản, chọn phạm vi nhận và xác nhận trước khi gửi. |
| Đánh giá | Trình bày các tiêu chí chấm điểm và lựa chọn XR không áp dụng. |
| Phản hồi sau gửi | Hiển thị khi máy chủ xác nhận. Khi chưa xác nhận được, giao diện cho biết thao tác nào còn chờ hoặc quyền nào đã hết. |

## Khu vực quản trị

Sau khi đăng nhập, quản trị viên sử dụng các mục điều hướng bên cạnh nội dung. Danh mục, ghi nhận tình trạng và lịch sử là các màn hình riêng để phân biệt thao tác chỉnh sửa với tra cứu. Phân tích sản phẩm hiển thị phạm vi lọc, số liệu mẫu và lựa chọn xuất khi có quyền.

<!-- publication:photo 08-admin-catalog.png -->

<!-- publication:photo 09-admin-state.png -->

<!-- publication:photo 10-admin-history.png -->

<!-- publication:photo 11-admin-analytics.png -->

| Mục | Công việc |
| --- | --- |
| Quản lý đối tượng | Tìm, thêm, sửa và lưu trữ hồ sơ. Khi xung đột, kiểm bản mới trước khi lưu lại. |
| Trạng thái & Lịch | Chọn chủ thể, nhập tình trạng, nguồn và thời điểm. |
| Lịch sử thay đổi | Đọc thao tác đã ghi để đối chiếu thay đổi. |
| Câu hỏi & Phản hồi | Xem lượt gửi mẫu và cập nhật trạng thái câu hỏi theo quyền. |
| Phân tích sản phẩm | Lọc theo ngày UTC và phòng, xem số liệu và xuất trong phạm vi quyền. |

## Điều khiển và bố cục thích ứng

Trên máy tính, khách dùng chuột hoặc bàn phím sau khi chọn vùng cảnh. Trên màn hình hẹp, danh mục và thông tin chuyển sang các bảng thu gọn để dành chỗ cho cảnh. Khi đóng bảng, tiêu điểm quay về điều khiển trước đó. Hình mobile minh họa bố cục trong trình duyệt giả lập.

Khi AR hoặc VR khả dụng, người dùng bấm nút của chế độ tương ứng. AR cần tìm bề mặt phù hợp để đặt mô hình. VR dùng thiết bị điều khiển của phiên. Khi thoát hoặc thiếu hỗ trợ, khách trở về chế độ web. Nếu WebGL cũng không khả dụng, danh mục vẫn mở được.

<!-- publication:photo 12-viewer-mobile.png -->

<!-- publication:photo 13-viewer-fallback.png -->

## Minh họa mô hình P507

Hai hình dựng cùng góc nhìn minh họa thay đổi ở mảng nhận diện và khu bàn làm việc. Bố cục đã được chủ dự án chấp nhận về mặt trực quan. Kích thước và nhóm đối tượng cần đối chiếu với khảo sát tại D01.

<!-- publication:photo comparison-before.png -->

<!-- publication:photo comparison-after.png -->

[Hướng dẫn thao tác](../deployment/D09-OPERATIONS.md) · [Kiểm thử giao diện](../testing/D08-TEST-RTM.md) · [Khảo sát P507](../analysis/D01-SURVEY.md).
