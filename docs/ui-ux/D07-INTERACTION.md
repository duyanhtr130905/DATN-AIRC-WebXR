# D07 — Thiết kế giao diện và tương tác

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

**UC-22 · Tư vấn nhóm.** Trong AgentPanel, chỉ hướng dẫn viên có gợi ý “Tìm thiết bị làm việc nhóm”. Chọn gợi ý chỉ điền bản nháp, người dùng tự gửi. Nêu rõ phạm vi thiết bị và phần chưa xác nhận về chỗ ngồi. Người dùng vẫn xác nhận trước khi đổi hướng nhìn.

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

### Quy chuẩn hiển thị của ứng dụng

<!-- publication:table Token màu, kích thước và kiểu chữ dùng trên giao diện -->

| Nhóm | Giá trị | Cách dùng |
| --- | --- | --- |
| Nền, chữ và đường viền | Nền tổng thể #F4F5F2, mặt bảng #FFFFFF, chữ chính #121C1A, chữ phụ #43524E, viền #D4DAD4 | Phân biệt nền trang, nội dung và đường phân cách. |
| Hành động chính | #0E5A4F, khi trỏ #0A463D, khi nhấn #07352E, vòng tiêu điểm #A5430F | Dùng cho hành động chính; dùng đường viền tiêu điểm khi điều hướng bàn phím. |
| Phản hồi | Thành công #156E44 trên #E6F4EC, cảnh báo #8A4F07 trên #FDF3E1, lỗi #B42828 trên #FCEBEB, thông tin #1B527A trên #E8F2F8 | Mỗi tín hiệu đi kèm nội dung chữ hoặc trạng thái. |
| Kiểu chữ | Be Vietnam Pro, dự phòng Segoe UI; JetBrains Mono, dự phòng Cascadia Mono và Consolas | Sans-serif cho nội dung; monospace cho định danh và dữ liệu cần căn chữ. |
| Khoảng cách và điều khiển | Lưới 4 px với các bước 4, 8, 12, 16, 20, 24, 32, 40, 48 và 64 px; ô nhập 42 px; nút 36/42/48 px | Dùng token chung trong thành phần tương ứng; thanh điều hướng cao 64 px. |

Xem [định nghĩa token hiện hành](../../apps/web/src/styles/tokens.css). Khi thành phần đang lưu, giao diện thay nhãn và khóa thao tác tương ứng. Thông báo thành công xác nhận thay đổi. Khi lỗi, giao diện giữ ngữ cảnh và hiện lý do hoặc thao tác thử lại theo từng màn hình.

## Trang chủ và danh mục không gian

Trang chủ giới thiệu mục đích dự án và dẫn khách tới nơi chọn phòng. Danh mục trình bày các không gian theo mức khả dụng. P507 có lối mở mô hình. Các vị trí chưa khảo sát nêu lý do đang khóa.

<!-- publication:photo 01-home.png -->

<!-- publication:photo 02-spaces.png -->

| Thành phần | Hành vi |
| --- | --- |
| Không gian | Mở danh mục phòng từ thanh điều hướng. |
| Thẻ P507 | Hiển thị thông tin phòng và nút mở mô hình. |
| Thẻ phòng khóa | Giữ thông tin giới thiệu và lý do khách chưa thể mở. |

**Điều hướng và trạng thái.** Từ thanh đầu trang, **Tổng quan** mở trang chủ, **Không gian** mở danh mục và **Quản trị** đi đến khu vực đăng nhập. Trang chủ có lối mở nhanh P507 khi phòng sẵn sàng. Danh mục cho lọc theo tình trạng và tìm bằng mã phòng hoặc mô tả. Bộ lọc không có kết quả hiển thị danh sách rỗng, người dùng có thể bỏ lọc. Phòng chưa khảo sát vẫn có thẻ và lý do khóa. Sau khi chọn P507, thanh đầu trang cho quay lại **Không gian**.

## Trang tham quan và thông tin đối tượng

Ở màn hình rộng, vùng cảnh nằm giữa danh sách đối tượng và bảng thông tin. Khách có thể chọn từ cả cảnh và danh sách. Khi đổi đối tượng, góc nhìn giữ nguyên. Bảng Thông tin thể hiện tên, trạng thái và nguồn có sẵn. Dữ liệu chưa đối chiếu được ghi rõ.

<!-- publication:photo 03-viewer.png -->

<!-- publication:photo 04-inspector.png -->

| Thành phần | Hành vi |
| --- | --- |
| Danh mục đối tượng | Tìm theo tên hoặc mã, chọn đối tượng và mở thông tin ngay cả khi cảnh gặp lỗi. |
| Thanh điều khiển cảnh | Di chuyển, xoay, đặt lại và mở toàn màn hình. AR/VR hiện theo khả năng của thiết bị. |
| Thông tin | Tách thông tin mô hình, danh mục xác minh và tình trạng được công bố. |

**Trạng thái bố cục và dữ liệu.** Khi đang tải mô hình, cảnh có thông báo tiến trình. Khi WebGL hoặc tệp không dùng được, trang báo lỗi và duy trì khu chọn đối tượng. Khi chưa chọn, bảng nhắc chọn từ cảnh hoặc danh mục. Với đối tượng thiếu dữ liệu đã đối chiếu, bảng vẫn ghi lựa chọn và mức xác minh. Trang khách chỉ đọc thông tin công khai. Tab không có chức năng khả dụng vẫn giữ việc tham quan. Có thể rời trang qua **Không gian** mà không cần thay đổi dữ liệu quản trị.

<!-- publication:detail 04-inspector.png 1081 118 357 507 Bảng Thông tin của đối tượng ở cỡ đọc A4 -->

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

<!-- publication:table Trường, thao tác và giới hạn của biểu mẫu dành cho khách -->

| Màn hình | Trường và ràng buộc | Thao tác và phản hồi |
| --- | --- | --- |
| Phiên | Ô đồng ý kiểu boolean, cần chọn trước khi bắt đầu. | **Bắt đầu ghi phiên** và **Kết thúc phiên** cập nhật trạng thái sau xác nhận của máy chủ. Khi quyền không thể khôi phục, bảng báo lỗi và khách vẫn tham quan được. |
| Câu hỏi | **Về không gian** chọn Toàn AIRC, phòng hoặc đối tượng đang xác định. **Câu hỏi** bắt buộc, văn bản 1–1.000 ký tự sau chuẩn hóa. Cần đồng ý riêng. | **Gửi câu hỏi** ghi nhận lượt gửi; khi chờ có **Kiểm tra lượt gửi**. Điểm nhận đối tượng chỉ xuất hiện khi có lựa chọn phù hợp. |
| Đánh giá | Đích là Toàn AIRC hoặc phòng. **Hài lòng chung** bắt buộc, điểm nguyên 1–5. Các tiêu chí còn lại tùy chọn, tiêu chí XR có **Không áp dụng**. Cần đồng ý riêng. | **Gửi đánh giá** cập nhật xác nhận của lượt gửi. Trình duyệt không hỗ trợ bảo vệ lượt gửi giữa các tab sẽ vô hiệu hóa thao tác gửi. |

Từ trang tham quan mở **Phiên** hoặc **Hỏi & Phản hồi**. Chuyển về **Thông tin** để quay lại hồ sơ đối tượng. Khi chức năng chưa bật, tab không cung cấp thao tác tương ứng. Khi đang chờ xác nhận, biểu mẫu giữ lượt hiện tại và cho tra trạng thái. Khách chỉ thao tác được với quyền do trình duyệt giữ cho lượt đó.

<!-- publication:detail 06-questions.png 1081 117 357 454 Biểu mẫu câu hỏi và ô đồng thuận -->

<!-- publication:detail 07-feedback.png 1081 117 357 735 Các trường điểm trong biểu mẫu đánh giá -->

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

### Trường nhập và điều kiện của khu vực quản trị

Từ điều hướng **Quản trị**, người dùng nhập tên tài khoản và mật khẩu. Trường bắt buộc, giới hạn lần lượt 64 và 256 ký tự. Gửi biểu mẫu mở trang tổng quan khi phiên hợp lệ. Nếu sai hoặc bị giới hạn, giao diện báo lỗi tại biểu mẫu. Hết phiên thì đăng nhập lại. Dùng menu quản trị để chuyển màn hình, **Đăng xuất** để rời phiên.

<!-- publication:table Trường nhập, ràng buộc và phản hồi từ các màn hình quản trị -->

| Màn hình | Trường và giới hạn quan trọng | Thao tác và trạng thái |
| --- | --- | --- |
| Quản lý đối tượng | Tên 1–256, loại và nhóm 1–64 ký tự, đều bắt buộc. Vị trí tối đa 256, mô tả 512, ghi chú nguồn 256. Mức mô hình hóa chọn từ danh sách. Thời điểm quan sát nhập kiểu ngày giờ, tùy theo nguồn được khai. | Tạo hoặc chọn bản ghi để sửa, lưu hoặc yêu cầu lưu trữ. Khi đang lưu, nút gửi tạm khóa. Khi có phiên bản mới, giữ nháp, hiển thị phiên bản và nút **Nạp bản mới**. |
| Trạng thái & Lịch | Lịch chọn một trạng thái và nhập hoạt động tối đa 160 ký tự. Tình trạng thiết bị chọn từ danh sách. Thông tin trưng bày có tiêu đề tối đa 160 và nội dung 800 ký tự. Trường thời điểm dùng ngày giờ, ghi chú nguồn tối đa 256. | Lưu đúng loại đã chọn. Có thông báo xác nhận phiên bản khi thành công. Nếu có bản mới, cảnh báo và giữ nháp để đối chiếu. |
| Lịch sử thay đổi | Chọn chủ thể và loại tình trạng tùy trường hợp. Không có mục khi chưa ghi bản tương ứng. | Đọc phiên bản, nguồn và thời điểm. Thêm trang khi có dữ liệu tiếp theo; lỗi tải không biến thành kết quả rỗng. |
| Câu hỏi & Phản hồi | Lọc theo phòng, thời gian và trạng thái câu hỏi. Câu hỏi có trạng thái mở, đã xem hoặc đã xử lý. Phiên bản hiện hành được gửi cùng thay đổi. | Mở chi tiết, chọn **Đánh dấu đã xem**, **Đánh dấu đã xử lý** hoặc **Mở lại**. Nếu bản đã thay đổi, tải lại trước khi áp dụng. Đánh giá là dữ liệu đọc trong màn hình này. |
| Phân tích sản phẩm | **Từ ngày UTC** và **Trước ngày UTC** bắt buộc, khoảng 1–31 ngày, chọn phòng tùy chọn. Có bộ lọc trạng thái riêng ở **Phiên tham quan**. | **Áp dụng** tải lại kết quả. Chức năng xuất có **Xuất JSON** và **Xuất CSV**. Khi tắt, thiếu quyền hoặc lỗi, giao diện hiển thị thông báo thay vì xác nhận đã xuất. |

<!-- publication:detail 08-admin-catalog.png 965 222 455 675 Trường bắt buộc và tùy chọn trong biểu mẫu danh mục -->

<!-- publication:detail 09-admin-state.png 270 249 1151 423 Biểu mẫu lưu lịch phòng, nguồn và thời điểm quan sát -->

<!-- publication:detail 11-admin-analytics.png 271 170 1148 285 Bộ lọc ngày UTC, phòng và các nút xuất báo cáo -->

## Điều khiển và bố cục thích ứng

Trên máy tính, khách dùng chuột hoặc bàn phím sau khi chọn vùng cảnh. Trên màn hình hẹp, danh mục và thông tin chuyển sang các bảng thu gọn để dành chỗ cho cảnh. Khi đóng bảng, tiêu điểm quay về điều khiển trước đó. Hình mobile minh họa bố cục trong trình duyệt giả lập.

Khi AR hoặc VR khả dụng, người dùng bấm nút của chế độ tương ứng. AR cần tìm bề mặt phù hợp để đặt mô hình. VR dùng thiết bị điều khiển của phiên. Khi thoát hoặc thiếu hỗ trợ, khách trở về chế độ web. Nếu WebGL cũng không khả dụng, danh mục vẫn mở được.

Trên điện thoại, nút **Trải nghiệm AR** nằm trên thanh đầu trang P507. Trạng thái ngay bên dưới cho biết trình duyệt đang kiểm tra, mô hình đang nạp, quyền bị từ chối hay phiên đã đóng. Khi vào AR, khách hướng camera về mặt bàn, di chuyển nhẹ để nhận diện và chạm để đặt mô hình. Điều khiển **Thoát XR** đưa khách trở lại Web3D.

Guest Preview chỉ hiện bảng **Thông tin** về phòng và đối tượng. Các thẻ **Phiên** và **Hỏi & Phản hồi** chỉ xuất hiện trong cấu hình có chức năng phù hợp. Hình dưới chụp cấu hình P507 local trong Chromium ở viewport giả lập 390 × 844. Ở lần chụp này ứng dụng hiển thị Web3D và báo WebXR chưa khả dụng.

<!-- publication:photo 12-viewer-mobile.png -->

<!-- publication:photo 13-viewer-fallback.png -->

## Tra cứu và kiểm chứng tại P507

**Thiết kế cập nhật tra cứu.** Ô tìm kiếm trong Shared Viewer chấp nhận tên và tên nhóm (trong danh mục Admin) bằng tiếng Việt có dấu, không dấu và khác kiểu chữ. Chuyển chuỗi nhập, nhãn và tên nhóm về chữ thường, chuẩn hóa Unicode dạng NFD, bỏ dấu kết hợp và đổi `đ` thành `d` khi so khớp. Mã mô hình và UUID vẫn so khớp chuỗi con theo chữ thường. Kết quả dùng nhãn gốc và giữ nguyên điều kiện của bộ lọc, phạm vi phòng và quyền hiện hành. Chọn một kết quả vẫn mở đúng bảng thông tin theo mã của hàng. Khi dữ liệu công khai từ Catalog thiếu nhãn hoặc nhãn chỉ lặp lại logical ID, Viewer dùng mô tả từ gói phòng. Mã gốc vẫn hiện ở dòng định danh và dùng cho lựa chọn. Nhãn Catalog có nội dung được giữ nguyên. Nút **Hướng về đối tượng** xuất hiện khi cảnh Web3D đã sẵn sàng và lựa chọn có ánh xạ xác minh. Nút xoay góc nhìn về tâm hình học theo logical ID từ vị trí đang đứng. Người dùng vẫn di chuyển bằng điều khiển hiện hành và thấy cảnh theo vật cản thực tế của mô hình. Nếu không tìm được hình học, giữ nguyên góc nhìn.

**AS-IS.** Trong Admin, dùng danh mục để tìm đúng đối tượng, kiểm tra nhóm, vị trí mô tả và tình trạng mô hình. Dùng biểu mẫu trạng thái để nhập quan sát và xem lịch sử. Viewer của khách hiển thị thông tin công khai theo lựa chọn trong phòng.

**Đã tích hợp trong Admin.** Tab `Không gian 3D P507` dùng lại [Shared Viewer](../../apps/web/src/pages/ViewerPage.tsx) và [bảng thông tin Admin](../../apps/web/src/components/AdminInspectorPanel.tsx). Trên màn hình hẹp, giữ tên đối tượng và nút quay lại danh sách (`.mobile-inspector-bar`) khi mở chi tiết. Khi đóng bảng trên desktop (`close-inspector-btn` hoặc phím `Escape`) hay quay lại danh sách trên di động, tiêu điểm quay về hàng vừa chọn (`[data-object-key]`).

| Tình huống | Phản hồi cần có |
| --- | --- |
| Đã liên kết | Hiện tên, giá trị, nguồn, mức xác minh (`pending_review` là “Chờ xác minh”, không gán `real_verified`), giờ quan sát và giờ ghi nhận theo quyền. Phân biệt “Chưa có quan sát”, “Chờ xác minh” với “Mất kết nối kênh Admin”. Khi chưa có chu kỳ cập nhật, ghi “Chưa rõ độ mới (chưa có SLA chu kỳ cập nhật)”. |
| Chưa liên kết | Cho đọc và tìm trong danh sách theo UUID. Không bật chức năng định vị trên cảnh chỉ dựa vào nhãn `MODELED`. |
| Lưu trữ | Giải thích rằng bản ghi ngừng nhận quan sát mới. Giữ lịch sử (đọc qua `GET /api/v1/admin/p507/state/{id}/history`) và hình học R5. |
| Xung đột | Giữ nội dung nhập, báo có phiên bản mới và cho đối chiếu trước khi lưu lại. |
| Hết phiên | Đóng thông tin riêng, xóa trạng thái và `?obj=`, báo phiên hết hạn để đăng nhập lại. Không chuyển dữ liệu sang màn hình khách. |

## Minh họa mô hình P507

Hai hình dựng cùng góc nhìn minh họa thay đổi ở mảng nhận diện và khu bàn làm việc. Bố cục đã được chủ dự án chấp nhận về mặt trực quan. Kích thước và nhóm đối tượng cần đối chiếu với khảo sát tại D01.

<!-- publication:photo comparison-before.png -->

<!-- publication:photo comparison-after.png -->

[Hướng dẫn thao tác](../deployment/D09-OPERATIONS.md) · [Kiểm thử giao diện](../testing/D08-TEST-RTM.md) · [Khảo sát P507](../analysis/D01-SURVEY.md).

## Thử nghiệm hội thoại P507 sau seminar · đề xuất, chờ nghiệm thu

Chỉ bật trên loopback với `VITE_AIRC_AGENTS=1`, ngoài guest-preview. Khi tắt, giữ nguyên luồng chọn và hướng camera R5. Trong ViewerPage, AgentPanel mở từ nút Hỏi hoặc chọn nhân vật. Chọn vật trong cảnh hay danh sách dùng logical ID. AgentPanel giữ tối đa 20 lượt văn bản cho mỗi mã trong bộ nhớ UI, xóa khi nút Kết thúc panel được bấm hoặc khi panel unmount/tải lại. Lịch sử không tạo context máy chủ hay gắn với identity của Product Visitor. Hướng camera chỉ đổi khi khách yêu cầu. Characters dùng hình học Three.js riêng tải trễ, không sửa GLB. P507-GUIDE đứng gần cửa ở tọa độ mô phỏng (1,05 m, 9,85 m). P507-LECTURER ngồi ghế P507-CHAIR-A-09 kéo ra tại bàn P507-DESK-A05, ghế dành riêng khi bật demo. Hồ sơ mô phỏng. Thử trên Web 3D trước, chưa nghiệm thu tương tác nhập liệu trong kính.

Luồng sửa trước khi gửi đi từ sẵn sàng → lắng nghe → nhận dạng → sửa văn bản → tra cứu → hiện phụ đề và nguồn → phát nếu có giọng cục bộ vi-VN. Cho phép nhập ngay, dừng hoặc hủy thu, nghe lại, chỉnh âm lượng, dừng phát. Chỉ dùng micro khi người dùng đồng ý rõ với khả năng trình duyệt gửi âm thanh tới nhà cung cấp nhận dạng và bấm thu. Không thu dữ liệu nội bộ. Không lưu âm thanh. Ghi chỉ số tự nguyện khi có phiên Product đang hoạt động. Chuyển agent, đóng hoặc rời panel hủy nhận dạng, truy vấn và phát cũ. Mất mạng, ẩn trang và pagehide cũng kích hoạt hủy. `ViewerPage` dùng key của AgentPanel từ ID và trạng thái phiên Product. Khi key đổi, React remount, cleanup của Conversation gọi `cancel()`, và state hội thoại/đồng ý đo được tạo lại. Cần hồi quy phản hồi muộn trong luồng đổi hoặc kết thúc phiên Product. Browser abort chưa xác nhận tác vụ backend đã dừng. Mất mạng, thiếu giọng hoặc bị từ chối quyền phải báo bằng chữ, vẫn cho nhập. Câu mơ hồ cần làm rõ, thiếu dữ liệu phải nói rõ.

AdminPage → AgentAdmin cho phép lọc P507 theo loại và tên, tới Viewer, thử hỏi công khai, sửa nội dung, nguồn, quyền hiển thị và bật hội thoại theo phiên bản, xem lịch sử, so sánh chỉ số và xuất CSV/JSON. Không diễn giải mẫu mô phỏng thành nghiệm thu. Kiểm tra bàn phím, màn hình hẹp, phản hồi đến muộn sau đổi AC-01 sang AC-02, cập nhật khi đang hỏi và tắt cờ.

Trong chi tiết agent, hiển thị tỷ lệ trả lời, số lần thiếu dữ liệu, hỏi rõ, timeout, khoảng thời gian xử lý và thời gian định tuyến. Ẩn tỷ lệ nếu chưa có mẫu. Tách kết quả bộ câu hỏi v1 cố định khỏi đo trong phiên. Chỉ hiển thị điểm lấy từ lần chạy đã ghi ở D08 kèm phiên bản và phạm vi, không coi là điểm của tri thức đang sửa.

Khi thu gọn hoặc ẩn trang, dừng micro và tiếng phát. Khi Admin không tải lại được, bỏ dữ liệu cũ và vô hiệu xuất, lỗi 401 đưa về đăng nhập. Chỉ số theo phiên bản hiện tại. Khi không thể ghi chỉ số dù khách đã chọn đo, vẫn cho đọc câu trả lời và báo chưa ghi.

Khi đổi đối tượng, kiểm tra lại đồng ý ghi chỉ số. Trong phiên, hiện kết quả ghi cho từng câu đã yêu cầu đo. Khi chưa xác định được thiết bị, gợi ý hỏi bằng mã cụ thể. Thời gian trên thẻ câu trả lời chỉ đo xử lý máy chủ.

Bên dưới lượt hỏi hiển thị thời gian HTTP, thời gian từ cuối lời đến bản chép nếu trình duyệt hỗ trợ và thời gian tới sự kiện bắt đầu đọc (gồm cả chờ gửi). Không có mốc thì bỏ trống. Không tính lần nghe lại. Admin phân biệt số hồ sơ có nội dung với số hồ sơ có lượt đo và hiển thị riêng kết quả cần làm rõ hoặc thiếu dữ liệu.

### Voice Phương án C · đề xuất chờ duyệt

Giữ chữ và phụ đề làm dự phòng, dùng giọng tổng hợp tiếng Việt có `localService` làm trình diễn opt-in. Web Speech recognition `vi-VN` phụ thuộc hỗ trợ của trình duyệt, có thể gửi âm thanh tới dịch vụ nhận dạng của nền tảng. Xin quyền riêng ngay trước thu, cho phép sửa bản chép hoặc nhập chữ. Điều kiện local-only cần kiểm capability/on-device và gói ngôn ngữ thực tế, không suy từ cờ Web Speech. Có thể thử STT local (PhoWhisper hoặc Whisper đa ngôn ngữ) và TTS local với voice preset có quyền, sau xác nhận model, tài nguyên và chất lượng tiếng Việt. Hosted STT/TTS chỉ xem xét với đồng ý disclosure và chính sách provider riêng. Không mặc định chuyển sang dịch vụ từ xa khi local lỗi. [Đánh giá nguồn và chi phí](../research/sources.md#đối-chiếu-nguồn-agentic-digital-twins).

Mỗi lượt mang danh tính xử lý tạm và agent hiện hành. Các trạng thái sẵn sàng → nghe → bản chép/chỉnh → xử lý → phụ đề → phát có nút dừng và đường thoát rõ. Khi bấm ngắt để nói, dừng phát cũ trước khi thu lượt mới. Khi đổi agent, mục tiêu, phòng, phiên, consent hoặc mất mạng, hủy nhận dạng, request và phát đang chờ, bỏ callback muộn. Tách quyền dùng mic khỏi quyền lưu metrics và memory. Chỉ lưu dữ liệu chạy thử đã duyệt, không mặc định lưu audio hoặc transcript. Handoff hiện tên agent mới và chờ xác nhận khi đổi scope. `agent-motion` và `agent-word` minh họa nghe/nói theo sự kiện browser, fallback chuyển động nói đơn giản khi thiếu word boundary. Đo tín hiệu bắt đầu phát của trình duyệt và đo âm thanh thực bằng hai đường riêng.

### Gói 2 · giao diện trong Viewer và Admin hiện có

Giữ điều khiển bàn phím và thao tác chạm, hiển thị nhiều dòng cho hành trình và nguồn trong vùng phản hồi. Guide gợi ý hành trình theo thiết bị sẵn sàng, Lecturer và điều hòa. Khách nhấn nút hướng nhìn hoặc mở hội thoại về đích xác minh, có thể tiếp tục hỏi Guide bằng cách giữ hồ sơ hiện hành. Dừng / Hủy xóa lượt pending, không đưa phản hồi muộn vào lịch sử. `ViewerPage` reset panel theo ID/status phiên và revision để bỏ vùng nhớ cũ. Timeout/lỗi provider hiện nhãn dự phòng chung. Admin giữ thao tác sửa version, xem lịch sử và mô phỏng, bổ sung số timeout và max trong bảng hiện có. Voice dùng engine trình duyệt đã có và phụ đề dự phòng.

Hiển thị tên vai tiếp nhận cạnh hộp hỏi. Lượt cũ được giữ trong lịch sử theo vai; khi gửi request mới, đổi vai hoặc mất kết nối, nút đích của lượt cũ bị ẩn. Khi kết nối trở lại, tải lại catalog công khai. Khi kết thúc, hủy công cụ giọng nói và request, xóa cuộc hội thoại và trở về hướng dẫn viên. Với mỗi phản hồi mới, kiểm tra catalog cho chuyển vai và placement Viewer cho hướng nhìn.

### UC-22 · hiển thị phản hồi theo bước

Ở Admin Viewer, giữ tên đã nhập. Nếu tên mặc định bằng mã logic, dùng cùng nhãn với Viewer. Bảng hỏi tách dòng theo mục tiêu và dùng dấu đầu dòng cho nhiều đề xuất trong một bước. Phiên bản vai tiếp nhận hiển thị riêng với nguồn của câu trả lời. Nút Nhìn tới phụ thuộc khả năng định vị. Nút Hỏi tiếp yêu cầu khách xác nhận, kể cả khi người hướng dẫn vừa giới thiệu đích. Giữ phụ đề, sửa bản chép, dừng đọc và nhập chữ khi thiếu nhận dạng.

### UC-22 · Nói trực tiếp trong Viewer

Khách chọn Nói trực tiếp hoặc mở Hỏi để sửa trước khi gửi. Cả hai cách đều cần đồng ý riêng với dịch vụ nhận dạng của trình duyệt và bấm micro mỗi lượt. Mở bảng không thu tiếng. Bấm nói khi đang nghe câu trả lời sẽ ngắt tiếng cũ. SpeechRecognition nhận vi-VN, chỉ hiện tạm phần đang nhận dạng. Khi kết thúc bình thường, chỉ gửi một lần nếu toàn bộ kết quả đã chốt, dài 1–500 ký tự và người dùng vẫn đang ở đúng vai, đúng phiên. Dừng thu cho phép xử lý kết quả cuối. Dừng / Hủy, thu quá 20 giây, đổi chế độ, rút quyền hoặc rời trang bỏ lượt. Không tự mở lại mic khi đọc xong.

Trong chế độ trực tiếp, “nhìn tới đó” và “hỏi tiếp đối tượng này” là xác nhận bằng lời cho đích công khai của câu trả lời gần nhất, kiểm lại khả năng định vị khi xoay. “Quay về hướng dẫn viên”, “nghe lại” và “hủy” cũng xử lý ở Viewer. Chỉ nhận lệnh nguyên câu. Thiếu đích thì báo rõ và đứng yên. Câu hỏi khác đi qua ask như nhập chữ. Cấm chuyển tới quản trị và giữ loại trừ bằng tiếng Việt khi tìm ứng viên.

Thiết kế theo lượt có chủ ý, tham khảo [Web Speech](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API), [isFinal](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognitionResult/isFinal) và [ngắt lượt của LiveKit](https://docs.livekit.io/agents/logic/turns/). Chưa cần máy chủ âm thanh, mở mic liên tục hoặc thêm SDK. Ứng dụng chỉ gửi câu chữ vào API. Trình duyệt có thể xử lý âm thanh từ xa.

### UC-22 · hỏi nối tiếp và kiểm soát ngữ cảnh

Tùy chọn nhớ đích trong năm phút mặc định tắt, độc lập với mic và ghi đo. Bật trước khi hỏi. Khi Guide đã đề xuất một máy, có thể hỏi “Nó ở đâu?”, “Nó dùng để làm gì?” hoặc “Nó có đang hoạt động không?”. Bảng hiển thị mã tham chiếu và có nút Quên. Hết hạn hoặc hủy thì không dùng đích cũ để xoay hay chuyển vai. Phản hồi chậm hoặc lỗi phân tích cần báo dùng luật dự phòng. Bảng hiệu năng trong hội thoại chỉ gồm các lượt đã ghi trong lịch sử hiện tại, không thay thế báo cáo Admin.

### P507 · tổ chức lại Viewer và quản trị

Bố cục ưu tiên tên vai, câu trả lời, thao tác đích và ô gửi. Tách nút nói, quyền nhận dạng, phụ đề, phương án gõ, nguồn và các bước kiểm chứng. Dùng cùng màu chủ đạo, nhãn focus rõ, khoảng chạm, cuộn nội bộ và bố cục hẹp cho trang chủ, danh sách phòng, Viewer và Admin. Giữ đường thoát khi không hỗ trợ mic. Tùy chọn dùng lại chế độ nhập trong 24 giờ tách khỏi đồng ý mic, đo và nhớ đích. Chỉ lưu chế độ cùng hạn trong localStorage khi người dùng chọn. Kiểm hạn lúc đọc và xóa khi thu hồi.

Admin có tìm kiếm không dấu, bộ lọc, chỉ báo số hồ sơ, vùng danh sách, trình soạn, nguồn, trạng thái và lịch sử. Theo dõi thay đổi chưa lưu, hạn chế gửi trùng, báo lỗi tải và lưu, vô hiệu xuất khi rỗng, giữ bảng so sánh đầy đủ trong vùng mở rộng. Kiểm thao tác bằng bàn phím và màn hình hẹp theo Cẩm nang trang 63–65 và mẫu trang 84.

Khi xác nhận Nhìn tới thành công, bảng chuyển thành thanh gọn ở mép trên cảnh để không che tâm thiết bị. Giữ nút mở lại, hỏi tiếp với vai đích và nút nói nếu đã cho phép nói trực tiếp. Lệnh không bật mic tự động. Trở lại hội thoại khi bắt đầu thu, hủy, mất đích hoặc khi người dùng mở lại. Với chiều cao hẹp, ưu tiên vùng cuộn để thao tác mic và không che nút di chuyển.

#### Đọc số đo trong Viewer

Tách bảng thu gọn “Hiệu năng theo vai thực thi” khỏi số liệu của vai tiếp nhận. Hiển thị số bước, trung bình và lớn nhất theo phiên bản, dùng µs cho khoảng dưới một ms. Ẩn bảng khi không có mẫu hợp lệ hoặc đang thu gọn. Khi phiên đo không còn hợp lệ, giải thích cách hỏi lại mà không ghi chỉ số. Bỏ chọn ghi chỉ số phải hủy đề xuất đang chờ.

### P507 · bố cục theo tác vụ

Trang chủ dẫn tới P507 và bốn khu vực, ghi rõ dữ liệu mô phỏng. Danh sách phòng hỗ trợ tìm tiếng Việt không dấu và xóa lọc khi rỗng. Trên Viewer, chọn vật mở hành động hỏi tại thẻ thông tin khi cho phép Agent. Ưu tiên phần trả lời, gợi ý theo loại, ô soạn và thao tác xác nhận. Đặt bộ lọc hồ sơ vào vùng mở rộng khi chưa dùng. Đóng hoặc thu gọn không tự bật mic. Thu hẹp màn hình phải giữ đường mở lại và không che nút di chuyển khi nhìn vào thiết bị.

Quản trị trên màn hình hẹp dùng danh sách chọn có nhãn thay cho dãy tab bị khuất. Trên màn hình rộng giữ điều hướng từng mục. Phân biệt đồng bộ, mất kết nối và chưa có dữ liệu. Mục Agent cho lọc có lỗi, ưu tiên hồ sơ nhiều lượt hoặc P95 cao, xem và xuất cùng tập. Khóa chuyển trang khi chỉnh hồ sơ, báo thay đổi chưa lưu. Giữ chỉ báo bàn phím và nhãn có thể đọc bằng trình đọc màn hình.

Khi khách nhấn “Hỏi về” từ thẻ thông tin hoặc chọn một vai trong cảnh, đưa tiêu điểm tới vùng Hỏi đáp P507. Nếu vùng này nằm ngoài màn hình, đưa nó về giữa khung nhìn để tiêu đề cố định không che bảng. Không tự mở bàn phím hoặc gửi câu hỏi. Khi chỉ chọn vật thông thường, giữ nguyên vị trí cuộn.

### Từ trang chủ tới báo cáo

Khách có thể tìm tên tiếng Việt có dấu hoặc không dấu và mã ngay trên trang chủ, xem tối đa năm kết quả, mở đúng thẻ hoặc xóa tìm kiếm. Giữ liên kết tham quan và sơ đồ khu vực. Phân biệt chế độ mô phỏng với dữ liệu quản trị. Dùng cùng hệ màu, đường viền, tiêu đề, khoảng cách và trạng thái tiêu điểm cho trang phòng, Viewer, đăng nhập, báo cáo và bảng điều khiển. Giữ điều khiển di chuyển trong vùng nhìn. Tại bảng hỏi, thêm các nút soạn nhanh cho vai hiện tại, giữ đường nhập chữ khi không có mic. Khách quyết định gửi. Không tự lưu lịch sử hoặc chuyển máy quay.

Trang tổng quan có lối tắt tới công việc theo quyền và cờ tính năng. Quản trị viên xem lượt đo, số lỗi và danh sách tối đa năm hồ sơ P95 cao nhất trong bộ lọc. Hiện cỡ mẫu và giải thích khi chưa có số liệu. Dùng nhãn, số và thanh so sánh để người dùng không phải phân biệt chỉ bằng màu. Khóa thao tác đổi hồ sơ khi còn bản nháp. Trên thiết bị hẹp chuyển bố cục về một cột, bảng dài cuộn trong vùng riêng.

Ở trang tổng quan quản trị, cho phép ngắt dòng bên trong tên cấu hình dài nếu thẻ quá hẹp. Luôn giữ đủ nội dung. Phần thông tin phiên phải đọc được ngay cả trong tình huống dịch vụ cũ không khả dụng.

### P507 · Kiểm tra giọng nói trước lượt hỏi

Hiện chế độ cấu hình ở đầu bảng và đường xử lý ở từng kết quả. Có nút “Thử giọng đọc” khi có giọng Việt cục bộ. Cho chọn xử lý tiếng nói chỉ trên máy nếu trình duyệt hỗ trợ processLocally. Lựa chọn này không tự rơi về nhận dạng từ xa khi thiếu gói vi-VN. Đổi chế độ phải hủy lần thu và xin lại đồng ý. Phân biệt thiếu quyền, thiếu ngôn ngữ, không nghe rõ và lỗi kết nối. Không tự mở micro, tự tải gói hoặc lưu âm thanh. Giữ nhập chữ và phụ đề, mặc định sửa bản chép trước khi gửi. Có thể chọn “Nói trực tiếp” để một lượt bấm dẫn tới hỏi và phát câu trả lời. Không ghi nhận chỉ số khi chưa đồng ý.

Khi chuyển lời nói thành văn bản, chuẩn hóa “a c không một”, “AC số hai” và “máy lạnh không hai” theo cùng mã AC 01 hoặc AC 02. Không đổi số 12, 001, tên ghép hoặc phủ định. Dùng câu đọc “A C không một giờ ổn chứ?” để kiểm cả bước chuẩn hóa. Mã chưa rõ cần được kiểm tra trước khi gửi.

### Chuẩn bị tiếng Việt ngoại tuyến

Chọn “Chỉ nhận dạng trên máy này” để kiểm tra gói vi-VN nếu trình duyệt hỗ trợ. Với trạng thái cần tải, hiển thị “Cài tiếng Việt” và cho biết thao tác cần mạng. Chỉ gọi SpeechRecognition.install sau khi người dùng bấm nút. Trong lúc kiểm tra hoặc tải, không bật thu cục bộ. Cài xong phải kiểm tra lại. Cho phép thử lại khi bị chặn hoặc gói đang tải. Nếu không có giao diện quản lý gói thì giữ cơ chế kiểm khi bật thu. Chuyển chế độ luôn hủy lượt thu và xóa đồng ý. Kết quả kiểm tra muộn không được kích hoạt micro.

## Hỏi đáp P507 trên màn hình hẹp (30/12/2026)

Thanh trên giữ Thu gọn và Kết thúc. Vùng giữa chứa chọn vai, câu trả lời, bằng chứng, gợi ý, quyền riêng tư và thống kê. Đặt trạng thái nghe, thao tác dừng và ô nhập bên dưới vùng cuộn để người dùng có thể ngắt tiếng khi đọc nguồn. Giữ một đường nhập văn bản khi không có nhận dạng. Không cấp quyền micro từ lựa chọn chế độ. Khi thu nhỏ về đích chỉ hiện thanh quay lại và thao tác liên quan.

Sau khi gửi, cho thấy đầu câu trả lời mà không giật camera hay cuộn cả trang. Tab tới điều khiển cuối không bị ô nhập đè lên. Nếu chiều cao quá thấp để duy trì ba vùng thì cuộn cả bảng, không ghim chồng. Người dùng chọn giảm chuyển động vẫn đọc và hỏi được, nhân vật không lắc đầu hoặc mấp máy.

## Quản trị P507 · Xung đột khi lưu (30/12/2026)

Thông báo ngay ở cụm lưu nếu hồ sơ có thay đổi trên máy chủ. Cho phép so sánh mà không phải bỏ nháp. Hiển thị phiên bản, nội dung, nguồn và quyền hiện tại. Trước khi chọn giữ văn bản đã sửa, giải thích quyền sẽ theo máy chủ và cần xem lại rồi bấm lưu riêng. Bỏ thay đổi là một lựa chọn riêng. Nếu không có phiên bản mới phù hợp, giữ nháp, báo lỗi và cho phép thử lại. Hiển thị số liệu theo bộ lọc khi xuất.

## Tham quan theo mục tiêu · 30/12/2026

Cho biết các vai đã tham gia trả lời bằng tên công khai theo thứ tự, tách khỏi mô tả nguồn chi tiết. Gợi ý câu kế theo loại đích, phân biệt thao tác soạn với gửi. Sau khi chọn Nhìn tới, bảng thu gọn để xem cảnh, Mở lại cho phép kiểm tra vai đang hỏi. Chỉ Hỏi tiếp mới chuyển vai theo đề xuất. Nếu đích thay đổi thì báo không thể xác nhận, cho chọn soạn lại câu hỏi. Giữ văn bản mới gõ khi kết quả của lượt trước về. Không ghi âm tự động.

Khi trả lời hành trình gặp giảng viên, dùng nhãn “Nhìn tới Giảng viên” thay cho mã vai. Chỉ hiện nút này khi Viewer có thể hướng nhìn tới đích. Nút “Hỏi về nghiên cứu” điền câu hỏi vào ô nhập để khách duyệt, không tự gửi. Nếu khách đã nhập câu khác, không cho gợi ý ghi đè lên nội dung đang gõ.

## So sánh và phục hồi hội thoại · DEC-P507

Chỉ gợi ý so sánh và thay thế khi có cặp thiết bị cùng loại được công bố. Dùng **So sánh** để soạn, kiểm tra rồi gửi. Gợi ý nhanh, câu mẫu, lựa chọn làm rõ không ghi đè bản nháp hoặc chen vào khi thu. Khách xem trạng thái từng máy và có thể mở nguồn chi tiết. Khi gói tiếng Việt đang tải, trình duyệt tự kiểm tra lại có giới hạn và cho kiểm tra bằng tay. Khi gói không còn dùng được, bỏ chọn quyền thu trong ứng dụng, kiểm tra lại gói, giữ chế độ trên máy và cho phép nhập chữ. Không tự thu, cài đặt hay chuyển sang dịch vụ ngoài.

### Đọc kết quả trên điện thoại

Ở màn hình dọc hẹp tối đa 620 px, cao trên 540 px, khi bảng hội thoại mở trong Viewer thì bố trí bảng theo chiều cao khả dụng của màn hình. Cố định thanh tiêu đề và ô nhập quanh vùng đọc có thể cuộn, chừa khoảng an toàn ở đáy. Khi thu gọn, kết thúc hoặc chọn Nhìn tới, trả lại vùng tương tác với mô hình. Không thay kích thước canvas. Nội dung so sánh phải đọc được cả hai dòng trạng thái và lý do ngay sau khi nhận trả lời ở 320 × 720 và 390 × 844, kể cả khi có cảnh báo phía trên cảnh.

### P507 · Điều hướng và khả năng tiếp cận ngày 31/12/2026

- Trang chủ cho tìm theo tên và mã, hiện thêm kết quả theo yêu cầu. Không tự chọn khi trùng. Danh sách phòng và Viewer cho xóa truy vấn, hiển thị số khớp, giữ bộ lọc khi xóa chữ. Tách trạng thái dữ liệu khỏi vị trí và thao tác xem.
- Hội thoại có chỉ dẫn ngắn theo vai, nhãn kết quả và căn cứ. Bảo vệ bản nháp khi bật micro. Khi hết hạn, có đường hỏi lại và không còn nút thực hiện cũ. Nhân vật chuyển về tư thế nghỉ nhẹ nhàng, tôn trọng giảm chuyển động và trang ẩn.
- Quản trị cho kiểm tra mật khẩu có chủ đích, trả về che khi gửi. Mỗi mục giải thích công việc đang thực hiện. Phân biệt phiên Product cần đồng thuận với M4. Bảng hiệu năng tách lỗi và độ trễ khỏi chất lượng nội dung. Thống nhất trạng thái bàn phím, ngắt dòng nhãn dài và vùng chạm trên màn hình nhỏ. Giữ nguyên điều kiện Guest, khóa sửa và quyền xem.

#### UC-18 · Xem phiên và xuất báo cáo

Bảng điều khiển ưu tiên lối vào Phiên & Báo cáo cho khách Product. Giữ số liệu M4 riêng và ghi rõ nguồn thử. Trên bảng Product, ngày bắt đầu được tính, ngày cuối không được tính. Chọn nhanh hôm nay hoặc bảy ngày tính theo UTC, đặt lại trang và chi tiết. Thay đổi chưa áp dụng cần chỉ báo và cách khôi phục. Khi lọc trạng thái, không cho xuất tập rộng hơn danh sách đã lọc vì hợp đồng xuất chỉ nhận phòng và thời gian. Muốn xuất, người vận hành chủ động bỏ lọc trạng thái. Giữ nguyên thông báo thiếu quyền hoặc dịch vụ tắt.
