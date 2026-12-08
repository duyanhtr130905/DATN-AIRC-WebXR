# D07 — Thiết kế giao diện và tương tác

**Phiên bản 1.8 · 08/12/2026 · IN_REVIEW**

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

## Quy trình quản lý bố trí (TO-BE)

Các hình trong mục này là wireframe thiết kế. Dùng AppShell, thanh điều hướng, typography, token màu, nút, form và bảng hiện hành. Một cột chính cho công việc, một panel cho thông tin cần đối chiếu. Các thao tác ghi nằm cuối form hoặc thanh lệnh của editor. Bảng và form dùng nhãn chữ; trạng thái xuất hiện khi ảnh hưởng quyết định của người vận hành.

### Danh mục và xác minh

<!-- publication:diagram DIA-51 -->

| Vùng | Tác vụ và phản hồi |
| --- | --- |
| Danh sách | Tìm theo tên hoặc mã. Lọc nhóm, vòng đời và biểu diễn. Đổi bộ lọc giữ tiêu điểm và sửa trạng thái truy vấn; khi không có mục, hiện cách bỏ lọc. Đang đọc thì hiện trạng thái tải. Lỗi giữ bộ lọc và có Thử lại. |
| Hồ sơ | Hiện UUID ổn định, nhóm, tên, loại biểu diễn và thông tin nguồn. Chọn mã khảo sát/tài sản, tham chiếu bằng chứng, thời điểm quan sát và mức xác minh. Tạo mặc định nháp private/unknown; chỉ hiện tùy chọn fixture synthetic trong cấu hình được cấp. |
| Giới hạn | Quyền thao tác lấy từ allowed_actions. Tab chỉ đọc vẫn xem lịch sử. Frozen archive dùng nhãn hình học còn thuộc nền R5. Giữ bản nhập khi lỗi và đưa focus đến lỗi đầu tiên. |

### Thư viện GLB và xác minh file

<!-- publication:diagram DIA-52 -->

Tìm trong thư viện theo tên và phạm vi được cấp. Upload có trường file GLB, tham chiếu nguồn, giấy phép và mục đích sử dụng. Hiện tiến độ riêng cho truyền file và kiểm tra server. Chọn file mới thay thế lựa chọn đang chờ; response của file cũ không đổi preview hiện hành. Khi lỗi giữ thông tin nguồn và nêu file vượt giới hạn, hỏng hoặc không đủ quyền. Thư viện trống có thao tác tải lên khi được cấp quyền. Preview chỉ cho asset READY, cho xem kích thước, pivot, mức chia sẻ và thống kê; thao tác chọn chỉ liên kết nháp. Hủy upload ngừng chờ ở client, server hoàn tất dọn staging theo contract.

### Editor, lưu và kích hoạt

<!-- publication:diagram DIA-50 -->

| Trạng thái | Hiển thị và thao tác |
| --- | --- |
| Nháp mới hoặc có thay đổi | Ghi đơn vị vị trí, yaw, tỷ lệ, cấu hình kênh và revision nền. Cho nhập số và chỉnh từng bước bằng bàn phím. Lưu nháp giữ scene đang dùng. Nếu rời trang, hiện Giữ lại / Bỏ thay đổi / Tiếp tục chỉnh. |
| Đang xác minh hoặc lỗi | Tạm khóa thao tác ghi trùng; preview và các trường không xung đột tiếp tục đọc được. Gắn lỗi placement vào UUID, báo bằng chữ và chuyển focus đến trường hoặc mục liên quan. |
| Nháp cũ/xung đột | Hiện head đang dùng, base cũ và khác biệt theo đối tượng. Cho giữ thay đổi hoặc dùng bản mới theo các lựa chọn server còn chấp nhận. Rebase rồi xác nhận lại. |
| Kích hoạt, phục hồi hoặc archive | Cho xem trước tác động và đối tượng bị ảnh hưởng, kênh, lý do và revision kỳ vọng. Hiện receipt khi commit. Archive vật nền giải thích phần hình học vẫn hiện nhưng hết tương tác nghiệp vụ ở revision mới. |

### Viewer theo quyền đọc

<!-- publication:diagram DIA-53 -->

Scene + Information Panel tiếp tục là bố cục chính. Local synthetic hiện tên nguồn và các thao tác Visitor được cấp. Private có nhãn phạm vi riêng và trạng thái xác minh, chỉ đọc trong Viewer. Guest dùng quyền đọc đã cấp riêng. Trạng thái tải, lỗi asset, thiếu quyền, không có dữ liệu và cảnh cũ có thông điệp riêng; thiếu quyền không hiện nội dung không được cấp. Thông báo revision mới mô tả khi nào có thể cập nhật: ổn định cảnh đang ghim, thoát XR, chờ đồng bộ event hoặc xác nhận đổi lượt. Panel giữ focus khi số liệu được làm mới. Không thay nội dung một câu hỏi đang soạn mà thiếu xác nhận lại đối tượng.

### Responsive và bàn phím

Màn rộng đặt bảng, form và cảnh theo tác vụ. Màn hẹp đưa filter vào vùng thu gọn, form và preview vào hai bước có nút quay lại; nút lưu/xác nhận nằm trong thứ tự focus. Dùng được ở 320 CSS px, không cần kéo để hoàn thành thao tác. Hộp thoại giữ focus trong phạm vi, Esc hủy trước commit và trả focus về nút mở. Progress và lỗi dùng live region. So sánh nháp và head có khóa/nhãn chữ thay cho phân biệt bằng màu. Lịch sử, lỗi server và quyền hiển thị được với trình đọc màn hình. [Interface bàn giao](../design/D06-INTERFACES.md#giao-diện-bàn-giao-codexantigravity)

## Minh họa mô hình P507

Hai hình dựng cùng góc nhìn minh họa thay đổi ở mảng nhận diện và khu bàn làm việc. Bố cục đã được chủ dự án chấp nhận về mặt trực quan. Kích thước và nhóm đối tượng cần đối chiếu với khảo sát tại D01.

<!-- publication:photo comparison-before.png -->

<!-- publication:photo comparison-after.png -->

[Hướng dẫn thao tác](../deployment/D09-OPERATIONS.md) · [Kiểm thử giao diện](../testing/D08-TEST-RTM.md) · [Khảo sát P507](../analysis/D01-SURVEY.md).
