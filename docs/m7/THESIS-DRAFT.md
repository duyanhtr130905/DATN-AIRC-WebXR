# Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm

Bản thảo nghiên cứu · 13/12/2026 · Phạm vi thực nghiệm kỹ thuật P507 R5 Compact

## Chương 1. Tổng quan

### 1.1. Bài toán và người sử dụng

Một sinh viên chuẩn bị đến AIRC có thể muốn biết một thiết bị ở đâu và dùng để làm gì. Người quản lý lại cần biết ai ghi nhận tình trạng của thiết bị, vào lúc nào và theo nguồn nào. Hai câu hỏi có chung đối tượng nhưng khác quyền truy cập. Nếu chỉ gắn đoạn giới thiệu vào hình học, việc đổi mô hình dễ làm mất liên kết với hồ sơ. Nếu công khai toàn bộ hồ sơ để giải quyết việc tra cứu, người tham quan có thể thấy ghi chú nội bộ.

Đề tài và mục tiêu do giảng viên giao. Nghiên cứu sinh, thực tập sinh và sinh viên quan tâm AIRC là các nhóm dự kiến. Tình huống trên là giả định thiết kế. Chưa có khảo sát xác nhận nhu cầu, tỷ lệ sử dụng hay ý kiến cụ thể của các nhóm này về cách đánh giá. Vì vậy, thử nghiệm dưới đây tập trung vào khả năng truy vết và hành vi phần mềm. Việc một người có tìm thấy thiết bị dễ hơn hay không cần nghiên cứu riêng trên người tham gia.

### 1.2. Mục tiêu và phạm vi

MT1 đặt ra yêu cầu biểu diễn không gian và trạng thái có nguồn. MT2 kiểm tra liệu người tham quan có thể điều hướng và tương tác trên web, AR và VR với hiệu năng phù hợp. MT3 đánh giá khả năng giữ phiên, phục hồi và đối soát dữ liệu sau tương tác. Ba mục tiêu liên quan qua danh tính đối tượng. Chọn sai vật có thể tạo ra bản ghi hợp lệ về cấu trúc nhưng sai về ý nghĩa, khiến báo cáo không còn trả lời được người dùng đã xem gì.

P507 là trường hợp triển khai hiện có. TESTROOM giúp phát hiện phụ thuộc cứng vào một phòng. Khi thiếu hai phòng thực khác, kết quả với fixture chỉ có giá trị thử khả năng mở rộng. Phạm vi dừng ở quan sát do con người nhập, phân phối thông tin, tham quan và ghi nhận trải nghiệm được phép. Hệ thống không điều khiển tài sản vật lý.

### 1.3. Phương pháp và đóng góp dự kiến

Nghiên cứu đi từ yêu cầu đến ca sử dụng, xác định điều bất biến cần giữ, rồi tạo tình huống có thể bác bỏ từng giả định. Chẳng hạn, thay tên vật nhưng giữ UUID phải giữ được liên kết, trong khi một hồ sơ mâu thuẫn về định danh phải mất quyền gắn thông tin lên cảnh. Thử phản hồi HTTP đảo thứ tự giúp tách tính đúng của giao diện khỏi thứ tự gói tin đến. Với lưu vết, bộ sinh độc lập xác lập mẫu số trước khi gửi.

Đóng góp dự kiến gồm cách đóng gói phòng có ánh xạ kiểm tra được, cách trình bày quan sát theo quyền trong cùng bộ hiển thị và quy trình đối soát phiên. Giá trị của các đóng góp phụ thuộc vào kết quả kiểm tra tại AIRC. Hiện chưa có cơ sở tuyên bố tính mới hay hiệu quả so với một hệ thống đang vận hành tại trung tâm.

## Chương 2. Cơ sở lý thuyết và nghiên cứu liên quan

### 2.1. Từ mô hình hình học đến bản sao số

Digital Twin Consortium [1, 2] đặt quan hệ đồng bộ với thực thể hoặc quá trình thực trong định nghĩa bản sao số. Hai thuộc tính cần làm rõ là tần suất và độ trung thực. Một lịch phòng thay đổi theo quyết định của người phụ trách có nhịp cập nhật khác với hiện trạng thiết bị. Một cảnh dựng chi tiết có thể phản ánh hình dạng tốt nhưng vẫn hiển thị thông tin quá hạn. Vì vậy nghiên cứu đánh giá riêng hình học, danh tính, nguồn và thời gian.

So với mô hình tham quan tĩnh, phương án P507 lưu phiên bản để giải thích một thông tin đã thay đổi như thế nào. So với quan sát tự động, nhập tay cho phép ghi bối cảnh khi chưa có API quản lý được xác nhận [5], nhưng phát sinh độ trễ do người quan sát. Nếu trạng thái đổi hai lần giữa hai lần quan sát, lịch sử có thể bỏ qua một lần đổi. Một kết nối WebSocket hoạt động tốt không khôi phục được quan sát chưa từng được ghi.

### 2.2. Định danh và nhất quán

Một tài sản có thể gồm nhiều mesh. Chỉ số mesh chịu ảnh hưởng của quá trình xuất mô hình. Tên hiển thị có thể trùng hoặc thay đổi. Thiết kế dùng UUID của phòng và đối tượng cho dữ liệu nghiệp vụ, logical ID để nối với cảnh theo phiên bản Room Package. Một vật thay thế ở cùng vị trí cần được kiểm kê lại trước khi quy lịch sử cũ cho nó.

PostgreSQL mô tả giao dịch là đơn vị thực thi nguyên tử [3]. Với cập nhật trạng thái, nếu chỉ ghi hiện tại rồi phát thông báo trực tiếp, sự cố giữa hai thao tác có thể khiến nơi đọc giữ dữ liệu cũ. Outbox lưu dấu thay đổi cùng giao dịch để bên phân phối có thể phát hiện sau commit. Việc nhận thông báo vẫn chưa cho biết khung hình nào đã hiển thị giá trị. Đó là lý do phải đo thêm ở trình duyệt.

### 2.3. Web3D, WebXR và trải nghiệm

Web3D cung cấp đường tham quan bằng trình duyệt. React quản lý giao diện, Three.js và React Three Fiber biểu diễn cảnh, còn phiên XR quản lý cách hiển thị nhập vai. Theo giao diện requestSession [4], chế độ yêu cầu là một phần của việc mở phiên. Hỗ trợ được báo trước vẫn có thể dẫn đến từ chối tại thời điểm yêu cầu. Thiết kế vì vậy giữ đường quay về Web3D, chờ người dùng kích hoạt và giải phóng phiên cũ trước khi mở phiên kế tiếp.

Tính liên tục có hai nghĩa khác nhau. Khi cập nhật hồ sơ, góc nhìn và vật đang chọn cần ổn định. Khi tải lại trang, trạng thái có thể phục hồi phụ thuộc bằng chứng phiên và bộ nhớ được phép. Một lần bấm xem thông tin chỉ cho thấy hành động đã ghi, không đủ để suy ra mức độ hiểu nội dung.

Trong quy trình tạo cảnh, phần mềm dựng hình như Blender tổ chức hình học và phép biến đổi trước khi xuất GLB. Theo đặc tả glTF 2.0 [10], nhiều node có thể dùng chung một mesh với các phép biến đổi khác nhau. Vì vậy một mesh có thể xuất hiện ở nhiều vị trí, còn một tài sản có thể do nhiều phần hình học hợp thành. Chỉ đếm mesh sẽ có thể đếm thiếu lẫn đếm thừa. P507 gắn lựa chọn trong cảnh với logical ID rồi tra UUID, để việc thay cách chia hình học không tự tạo một tài sản mới.

### 2.4. Nghiên cứu liên quan và cách chọn đối chứng

Để phân biệt ba câu hỏi “hồ sơ có theo kịp tài sản?”, “mô hình có còn đúng?” và “người dùng có thực hiện được tác vụ?”, phần này chọn ba công trình có đơn vị đánh giá khác nhau. Một công trình quan sát hoạt động của công trình xây dựng, một công trình so sánh hai phiên bản hình học, một công trình thử giao diện với người dùng. Đây là khảo sát có mục đích, chưa phải tổng quan hệ thống. Trong bảng, “chưa xác định” nghĩa là phần bằng chứng được sử dụng không đủ kết luận về thuộc tính đó.

| Công trình | Thực thể tham chiếu | Dữ liệu | Cơ chế đồng bộ | WebXR | Đánh giá và giới hạn |
|---|---|---|---|---|---|
| Chiang Mai University [7] | Khoa Kỹ thuật, tòa nhà và phòng | Hình học 3D, môi trường, điện năng | Cảm biến ở 12 vị trí, cơ sở dữ liệu và dashboard nhiều cấp | Chưa xác định | Thử với người quản lý cơ sở vật chất. Không đo thời gian nhập tay tại AIRC |
| Kiểm chứng hình học tại trường đại học [8] | Một tòa nhà được dựng lại qua các đợt chụp | Mô hình đo ảnh ở hai thời điểm | Đánh giá bản dựng mới trước khi thay bản cũ | Chưa xác định | Kiểm ba điều kiện chất lượng. Chưa đánh giá lịch sử nghiệp vụ hoặc tương tác trong phòng |
| WebXR trong quy hoạch đô thị [9] | Sáu môi trường AR/VR mô phỏng tình huống quy hoạch | Cảnh và thao tác không gian | Tập trung vào tương tác, chưa xác định chu kỳ cập nhật tài sản | Có | Thử khả dụng với người có nền tảng quy hoạch và GIS. Khác nhóm dự kiến của AIRC |
| P507 trong đề tài | Phòng và từng tài sản cần kiểm kê | Room Package, hồ sơ có nguồn và sự kiện theo phiên | Người nhập theo quan sát, dịch vụ thông báo để đọc lại | Có đường Web3D, AR và VR | Kiểm định danh, lịch sử, phục hồi, sự kiện. Còn thiếu đối chiếu thực địa và tác vụ trên thiết bị đích |

**Đồng bộ theo loại dữ liệu.** Nghiên cứu tại Chiang Mai [7] liên kết hình học với phép đo và cho phép người quản lý thay đổi cấp quan sát từ tòa nhà xuống phòng. Giá trị có thể áp dụng cho AIRC là cách gắn nguồn với đúng đơn vị quản lý. Lịch sử dụng có phạm vi phòng, trong khi tình trạng điều hòa có phạm vi tài sản. Nếu hai nội dung cùng dùng một trường “cập nhật gần nhất” của phòng, thay lịch có thể khiến tình trạng thiết bị cũ trông như vừa được xác minh. P507 vì thế trình bày thời điểm của từng quan sát. Nhịp gửi của cảm biến ở nghiên cứu [7] không thể dùng để ước lượng tốc độ người phụ trách AIRC phát hiện thay đổi.

**Kiểm chứng qua phiên bản.** Trong trường hợp được báo cáo ở [8], hai mô hình nhìn tương tự nhưng phiên bản mới chỉ thỏa một trong ba điều kiện kiểm tra. Độ chính xác vị trí và độ phân giải suy giảm khiến tác giả chưa chọn thay thế mô hình cũ. Bài học cho P507 là phân biệt ba phép thử. Checksum xác nhận đúng tệp phát hành. Ánh xạ UUID kiểm tra vật trong tệp liên kết với hồ sơ nào. Đối chiếu vị trí và kích thước tại phòng mới cho biết mô hình sai lệch bao nhiêu. Nếu chuyển bàn sang vị trí mới mà chưa dựng lại cảnh, hai phép thử đầu vẫn có thể đạt. Không thể áp điểm chất lượng của mô hình đo ảnh trong [8] cho R5 khi chưa có bộ đo tương đương.

**Khả dụng theo tác vụ.** Trong sáu môi trường của [9], người tham gia đánh giá tích cực hơn khi cách tương tác gần với thực hành quen thuộc. Một số thao tác như đo trong AR và đi qua mô hình bán trong suốt nhận đánh giá thấp hơn. Kết quả này gợi ý thử cùng mục tiêu bằng nhiều đường truy cập. Ví dụ, giao nhiệm vụ tìm điều hòa và đọc đúng thông tin cho phép, sau đó ghi người tham gia chọn danh sách hay đi trong cảnh, có cần trợ giúp và có hoàn thành hay không. Đây là đề xuất xây dựng kịch bản theo MT2-05. Đếm số lần mở bảng không thay cho chấm kết quả tác vụ.

### 2.5. Tiêu chí rút ra cho đề tài

Đơn vị đối chiếu phù hợp với MT1 là bộ gồm phòng, vật, loại trạng thái, phiên bản và nguồn. Với MT2, đơn vị là lượt tác vụ trên một cấu hình thiết bị. Với MT3, đơn vị là sự kiện kỳ vọng gắn đúng lượt ghé. Ba mẫu số khác nhau giải thích vì sao một lần chạy trình duyệt có thể xác nhận thao tác mở bảng, nhưng chưa chứng minh người dùng đọc đúng thông tin hoặc thiết bị ngoài thực địa có trạng thái như hiển thị.

## Chương 3. Phân tích, thiết kế và triển khai

### 3.1. Ca sử dụng và kiến trúc

Guest chọn phòng, chờ kiểm tra gói và mở thông tin được phép. Người vận hành đăng nhập để đối chiếu hồ sơ và ghi quan sát. Người có quyền báo cáo xem dữ liệu theo phạm vi. Ví dụ, khi Admin ghi nhận một thiết bị đang bảo trì, tab Admin khác cần đọc được phiên bản mới mà không làm lộ nội dung đó cho Guest. Đây là kịch bản kiểm thử giả định.

```mermaid
flowchart TD
  A["Người quan sát"] --> B["Admin REST"]
  B --> C["PostgreSQL"]
  C --> D["Outbox theo quyền"]
  D --> E["WebSocket Admin"]
  E --> F["Yêu cầu đọc lại"]
  F --> G["Snapshot Admin"]
  C --> G
  G --> H["Shared Viewer Admin"]
  I["Gói phòng R5"] --> H
  I --> J["Viewer Guest"]
  K["Catalog công khai synthetic"] --> J
```

Hình 1. Đường đọc theo quyền. Mũi tên từ gói phòng chỉ quan hệ ánh xạ hình học. Guest không đăng ký kênh Admin.

### 3.2. Sáu thành phần của mô hình P507

| Thành phần | Biểu diễn trong hệ thống | Kiểm tra cần thiết |
|---|---|---|
| Thực thể tham chiếu | Phòng P507 và từng tài sản dự kiến kiểm kê | Biên bản, quyền, mã trên vật |
| Danh tính | UUID phòng, UUID Catalog, logical ID trong gói | Đối chiếu hai chiều và phát hiện mâu thuẫn |
| Biểu diễn số | R5 Compact 7,26 × 10,76 × 3,50 m, 150 ID đã đặt, hai UNPLACED | Kiểm digest và đo sai lệch vị trí thực |
| Quan sát | Lịch phòng, tình trạng thiết bị, thông tin trưng bày | Ghi nguồn, người nhập, thời điểm quan sát, quyền sử dụng |
| Cập nhật | Current, history, audit và outbox | Kiểm phiên bản, giao dịch và khả năng đọc lại |
| Khai thác | Tra cứu trong cảnh và tham quan Web3D, AR, VR theo khả năng thiết bị | Kiểm quyền, chọn đúng vật và phục hồi |

Kích thước nêu trên thuộc mô phỏng [6]. Để bổ sung phòng, cần hồ sơ nguồn và quyền, UUID riêng, gói có phiên bản, ánh xạ Catalog, tài nguyên có checksum và adapter phù hợp. Sau khi kiểm registry, thử mở tuyến mới, chuyển ngược và xác nhận giải phóng tài nguyên. Không suy từ việc registry nhận fixture rằng quy trình quản trị nhiều phòng đã sẵn sàng.

### 3.3. Ghi và phân phối quan sát

Người vận hành nhập theo thay đổi được biết. Thời điểm quan sát có múi giờ riêng và có thể sớm hơn thời điểm hệ thống ghi. Nhãn OWNER_ENTERED / PENDING_VERIFICATION biểu thị tình trạng chờ xác minh. SYNTHETIC_TEST / NOT_AIRC dành cho kiểm thử. Với nguồn không rõ, giao diện phải giữ trạng thái chưa rõ. Hiện chưa có chu kỳ lấy mẫu bảo đảm, SLA hoặc ước lượng sai số so với hiện trường.

Trong FastAPI, lớp nghiệp vụ kiểm tra đích và phiên bản mong đợi. Hai người cùng sửa từ một phiên bản không được âm thầm ghi đè nhau. Khi gặp 409, cần đọc lại bản mới, so sánh nội dung rồi mới quyết định gửi lại. Lịch sử giữ các phiên bản, audit giải thích tác nhân và nguồn. Dịch vụ đọc cursor đã commit và gửi admin.invalidate qua /ws/v1/admin/p507. Client tải lại GET /api/v1/admin/p507. Sequence của thông báo không thay cho phiên bản từng tài sản.

Viewer dùng chung cảnh và chiếu dữ liệu Admin qua adapter. Khi UUID khớp nhưng logical ID mâu thuẫn, tên và liên kết chọn ngược cũng bị loại. Khi socket đóng, ứng dụng kiểm tra phiên. Nếu một lần đọc được xác thực đã thành công sau reconnect, phản hồi kiểm tra cũ không còn đại diện cho phiên đang hiển thị. Bộ đếm trong adminP507Sync phân biệt các lần kiểm tra. Phản hồi 401 hiện hành vẫn xóa dữ liệu riêng. Kiểm thử hai tab cần đối chiếu thêm vị trí camera và lựa chọn qua mỗi lần đồng bộ.

### 3.4. Lưu vết và vận hành

Chọn một vật có thể tạo sự kiện tham quan. Sự kiện mang danh tính phiên, sự kiện, đích và thời gian. Việc chọn không ghi phiên bản trạng thái tài sản. Ngược lại, một lần sửa thông tin thiết bị không được tính vào lượt xem. Hàng đợi giữ các ID chưa được xác nhận để gửi lại khi mạng phục hồi. Khi không biết yêu cầu trước đã được ghi hay chưa, gửi lại cùng ID cho phép đối chiếu trùng lặp. Cần kiểm thêm trường hợp cùng ID nhưng khác nội dung.

Câu hỏi và phản hồi phụ thuộc khả năng được máy chủ cho phép. Báo cáo phải kiểm tra scope, nhãn và quyền trước khi xuất. Với dữ liệu người thật, cần xác nhận đồng thuận, lưu giữ, rút lại và đối tượng được đọc. Theo D09, thử migration, ghi và khôi phục chỉ trên cơ sở dữ liệu dùng một lần đã xác minh danh tính. Tài khoản, chứng thực phiên, ảnh gốc và bản sao dữ liệu riêng nằm ngoài Git.

### 3.5. Từ yêu cầu đến một hành trình có thể kiểm tra

Xét một tình huống xuyên suốt trên dữ liệu mô phỏng. Người phụ trách ghi điều hòa P507-AC-01 đang bảo trì. Một quản trị viên khác đang đứng gần thiết bị trong cảnh muốn xem căn cứ của ghi nhận mới. Cùng lúc, khách tham quan có thể chọn điều hòa từ danh sách công khai. Cả ba thao tác phải trỏ đúng tài sản. Hai người có quyền khác nhau có thể nhận nội dung khác nhau dù chọn cùng hình học.

Các mã FR dưới đây thuộc [D02](../requirements/D02-SRS.md), mã UC thuộc [D03](../analysis/D03-USE-CASES.md). Bảng nêu tiêu chí quan sát được tại mỗi điểm chuyển tiếp. Tên tệp được rút gọn theo thư mục apps/web hoặc apps/api.

| Yêu cầu và ca sử dụng | Quyết định thiết kế, luồng chính | Ngoại lệ cần chặn | Điểm triển khai và phép kiểm |
|---|---|---|---|
| FR-01, FR-07, UC-01/07/19 | Từ slug lấy Room Context, kiểm phiên bản và gói trước khi dựng | Sai digest, thiếu mô hình hoặc đổi phòng giữa lúc tải | registry.ts, viewerAdapter.tsx, roomRegistry.test.ts, roomAsset.test.ts |
| FR-02…06, UC-02…06 | Chọn trong cảnh hoặc danh sách, tra cứu dữ liệu công khai, giữ đường về Web3D | Thiếu ánh xạ, XR bị từ chối, mất ngữ cảnh | ViewerPage.tsx, mappingAdapter.ts, guest-browser.mjs, xr-lifecycle-browser.mjs |
| FR-08…11, UC-08…11 | Đăng nhập, quản lý hồ sơ, ghi quan sát và xem lịch sử theo quyền | Phiên mất hiệu lực, ghi cạnh tranh, tài sản lưu trữ | admin_catalog.py, p507.py, test_admin.py, admin-history-browser.mjs |
| FR-12, UC-12 và cơ chế riêng của Admin theo D06 | Sau gián đoạn, xác nhận lại dữ liệu theo từng kênh | Dùng nhầm snapshot công khai, response đến muộn | adminP507Sync.ts, admin-viewer.test.ts, admin-viewer-real-e2e.mjs |
| FR-13…16, FR-19, UC-13…16/20 | Xác nhận quyền ghi, liên kết lượt ghé, gửi lại ID chưa có biên nhận | Storage bị chặn, mất ACK hoặc hết quyền ghi | useProductVisitor.ts, product_visitor.py, p507-final-recovery.mjs. Kiểm riêng luồng legacy trong test_visitor_postgres.py |
| FR-17/18, UC-17/18 | Kiểm quyền gửi câu hỏi, phản hồi và xuất kết quả theo thời gian, phòng | Trộn scope, dùng số lượt mở thay số phiên duy nhất | ProductSubmissionsPanel.tsx, product_reports.py, test_product_reports.py |

Hai yêu cầu dữ liệu ràng buộc các ca sử dụng trên. DR-01 giữ 121 mã đã có và bổ sung 29 mã của R5. DR-02 yêu cầu đối chiếu trạng thái, lịch sử và dữ liệu thông báo của cùng lần ghi. NFR-01 dẫn đến phép thử bàn phím và tiêu điểm. NFR-02 và NFR-06 đòi hỏi kiểm tra phạm vi vận hành và tính toàn vẹn gói. Khả năng mở rộng theo NFR-03 cần phòng thực. NFR-04 dẫn tới protocol MT1–MT3, còn NFR-05 yêu cầu kiểm tra khả năng thiết bị và cung cấp đường tiếp tục khi không mở được XR.

### 3.6. Trách nhiệm kiến trúc và các điểm kiểm soát

[D04](../design/D04-SDD.md) tách bộ hiển thị khỏi cách đọc dữ liệu. Adapter của phòng biết tài nguyên, danh sách logical ID và cách tương tác với từng loại vật. ViewerPage giữ góc nhìn thông qua runtime, cùng lựa chọn và bố cục. AdminPage cung cấp phép chiếu riêng cho người quản lý. Khi lịch thay đổi, việc dựng lại toàn bộ Canvas sẽ làm mất điểm nhìn của người đang đối chiếu. Thay phần dữ liệu đầu vào cho bảng thông tin cho phép giữ nguyên cảnh. Vì vậy kiểm thử so sánh cả mã vật lẫn tư thế camera.

FastAPI tổ chức các mô-đun Catalog, trạng thái, phiên và báo cáo trong một ứng dụng triển khai chung. Kiến trúc này phù hợp với quy mô trình diễn cục bộ vì nghiệp vụ ghi và lịch sử có thể dùng cùng giao dịch PostgreSQL, tránh phụ thuộc vào nhiều dịch vụ khi chạy lại. Đổi lại, các mô-đun cùng chia sẻ tài nguyên tiến trình. Phép thử hai tab chưa xác định được tải đồng thời tối đa.

Tại ranh giới API, máy chủ xác thực phiên và giới hạn truy vấn theo đối tượng được phép đọc. Việc ẩn nút trên giao diện chỉ giúp người dùng hiểu thao tác khả dụng. Để kiểm cách ly thực sự, phải gọi trực tiếp API Admin từ ngữ cảnh chưa đăng nhập rồi kiểm tra dữ liệu công khai. Khi Product Visitor được bật, cùng một trình duyệt có thể lưu bằng chứng phiên tham quan và đăng nhập Admin. Nhánh quản trị phải ngăn việc ghi nhận hành động vận hành thành hoạt động của khách.

Ở lớp dữ liệu, một yêu cầu chỉnh sửa chuyển qua kiểm quyền, xác thực đích, kiểm phiên bản rồi mới ghi. Nếu thất bại, rollback phải bảo toàn cả trạng thái lẫn dấu thông báo. Dùng WebSocket như tín hiệu đọc lại giúp trình duyệt không phải tái tạo trạng thái bằng cách phát lại toàn bộ thay đổi sau khoảng mất mạng. Chi phí là truy vấn snapshot bổ sung. Khi hai yêu cầu chồng nhau, kết quả cũ bị loại để tránh đưa giao diện về phiên bản trước.

### 3.7. Mô hình dữ liệu và ý nghĩa của khóa

Sơ đồ rút gọn theo D05 chỉ biểu diễn các quan hệ cần cho tình huống trên. Mỗi hàng ánh xạ thuộc một revision và tham chiếu một đối tượng. Một lượt ghé Product lưu ngữ cảnh phòng tại lúc vào. Sự kiện legacy có thể không có lượt ghé.

```mermaid
erDiagram
    ROOMS ||--o{ OBJECTS : "chứa"
    ROOMS ||--o{ ROOM_PACKAGE_REVISIONS : "có phiên bản"
    ROOM_PACKAGE_REVISIONS ||--o{ ROOM_PACKAGE_OBJECTS : "định nghĩa"
    OBJECTS ||--o{ ROOM_PACKAGE_OBJECTS : "được ánh xạ"
    ROOM_PACKAGE_REVISIONS ||--o{ VISITOR_ROOM_VISITS : "được sử dụng"
    VISITOR_SESSIONS ||--o{ VISITOR_ROOM_VISITS : "gồm"
    VISITOR_SESSIONS ||--o{ VISITOR_EVENTS : "ghi"
    VISITOR_ROOM_VISITS o|--o{ VISITOR_EVENTS : "đặt ngữ cảnh"
```

Hình 2. Hai đường dẫn đến một lần chọn vật. Đường qua gói phòng xác định vật được hiển thị. Đường qua phiên xác định lần ghé đã phát sinh hành động.

Với P507-AC-01, cặp room_id và revision chọn đúng bộ ánh xạ trong room_package_objects. Từ logical_id tra được object_id của Catalog. Nếu hai phiên bản mô hình cùng thể hiện một điều hòa đã được xác minh, giữ UUID cho phép nối các lần quan sát. Nếu thiết bị được thay thế, việc dùng lại logical ID trên cảnh không đủ chứng minh đó vẫn là tài sản cũ. Cần quyết định kiểm kê trước khi liên kết.

Dòng nghiệp vụ có một chiều thời gian khác. current_states lưu giá trị đang được công bố cho một đối tượng hoặc phòng theo loại và phạm vi quyền. state_history lưu các lần thay đổi theo phiên bản. admin_audit bổ sung người thao tác và nguồn, còn outbox phục vụ truyền thay đổi. Phiên bản gói mô hình, phiên bản trạng thái và thứ tự sự kiện tham quan là ba đại lượng khác nhau. Ví dụ sửa tình trạng điều hòa từ v1 lên v2 không tạo một gói hình học mới và cũng không chứng minh có thêm một lượt xem.

### 3.8. Quy trình từ mô hình đến đối tượng chọn được

1. **Đối chiếu thực thể.** Ghi mã tham chiếu phòng, vật, vị trí và căn cứ được sử dụng theo [D01](../analysis/D01-SURVEY.md). Với R5 hiện tại, ghi rõ nguồn mô phỏng. Không gán kết quả kiểm kê thật cho các mục chưa xác nhận.
2. **Chuẩn bị gói.** Dùng [descriptor R5](../m6/p507-r5-room-package.json) để xác định phòng, revision, tuyến, manifest và Catalog. Giữ checksum đã chốt. Trong roomAsset.ts, trình duyệt kiểm tra tài nguyên cùng nguồn trước khi gọi GLTFLoader. Bộ nạp P507 tại runtime/p507/load.ts biến đổi tọa độ đỉnh về hệ tọa độ chung, loại giá trị không hữu hạn và đối chiếu biên với manifest. Các mesh cùng đại diện một thiết bị phải dẫn đến cùng logical ID. Hai ghế UNPLACED không tạo thêm vị trí chọn trong cảnh.
3. **Đăng ký và kích hoạt.** Kiểm gói bằng registry rồi đối chiếu kết quả với Room Context. Trên DB thử đã qua guard, phân biệt đăng ký một revision với chọn revision hoạt động. Giữ revision cũ cho lượt ghé đã ghi. Các bước vận hành và khôi phục theo [D09](../deployment/D09-OPERATIONS.md).
4. **Đối soát ở trình duyệt.** Với Public, kiểm phòng, nguồn mô phỏng, tập UUID, kiểu và căn cứ revision. Với Admin, ghép snapshot bằng UUID đã biết. Nếu hồ sơ có tên giống vật nhưng chưa có ánh xạ, cho phép tìm hồ sơ mà không tự lấy vị trí trên cảnh. Nếu logical ID mâu thuẫn với UUID, loại nhãn và đường chọn ngược của hồ sơ đó.
5. **Kiểm vòng đời.** Mở đúng phòng, chọn từ hai đường, chuyển phòng rồi trở lại. Khi giải mã hoàn tất sau lúc rời phòng, giải phóng tài nguyên cũ. Kiểm tải lỗi độc lập với tình trạng kết nối dữ liệu. Một lần lỗi tài nguyên không cho phép suy ra thiết bị vật lý đã hỏng.

### 3.9. Hai tình huống cạnh tranh ở bảng thông tin

```mermaid
sequenceDiagram
    participant A as Admin ghi
    participant S as API và PostgreSQL
    participant V as Viewer Admin
    A->>S: PUT trạng thái kèm phiên bản dự kiến
    alt Phiên bản đã đổi
        S-->>A: 409, yêu cầu đối chiếu lại
    else Ghi thành công
        S-->>A: Phiên bản đã ghi
        S-->>V: admin.invalidate trên kênh riêng
        V->>S: GET snapshot
        S-->>V: Trạng thái mới theo UUID
        V->>S: GET lịch sử từ đầu nếu bảng đang mở
    end
```

Hình 3. Đồng bộ theo [D06](../design/D06-INTERFACES.md). Phản hồi PUT và thông báo WebSocket đi qua hai đường độc lập. Sơ đồ minh họa quan hệ với commit, không ràng buộc thứ tự đến giữa hai đường.

Giả sử người xem đang đọc 100 phiên bản đầu của thiết bị A rồi yêu cầu trang sau. Nếu họ chuyển sang B trước khi trang đó về, kiểm tra riêng số trang không thể phân biệt hai kết quả. Trường hợp khó hơn là vẫn xem A nhưng vừa có bản ghi v102. Trang cuối của lần đọc v101 có thể trả con trỏ rỗng và vô tình che đường tới v102. Vì vậy AdminStateHistoryBlock tạo một vòng đời yêu cầu cho cặp mã trạng thái và phiên bản hiện tại khi bảng mở. Khi đóng, đổi bản ghi hoặc tháo thành phần, tín hiệu hủy làm mất hiệu lực cả trang đầu và trang tiếp. Kiểm tra lại tín hiệu ở đường thành công, lỗi và kết thúc ngăn phản hồi cũ làm tắt chỉ báo tải mới.

Ở cấp kết nối, đóng socket chuyển trạng thái sang STALE và kích hoạt kiểm tra phiên cùng kết nối lại. Nếu người dùng vẫn được phép, lần đọc mới cập nhật bảng. Khi mất quyền được xác nhận, dữ liệu riêng bị xóa. Một lỗi đường truyền đơn lẻ không đủ kết luận tài khoản hết quyền.

### 3.10. Diễn giải các sự kiện trải nghiệm

Theo [D07](../ui-ux/D07-INTERACTION.md), người xem có thể mở thông tin từ danh sách hoặc cảnh. Điều cần đo là chuyển đổi quan sát được của bảng. Gọi A là điều hòa, B là màn hình lớn. Bảng sau mô tả phiên Product hợp lệ với tab Thông tin đang chọn.

| Trước thao tác | Thao tác | Kết quả | Sự kiện theo thứ tự |
|---|---|---|---|
| Chưa chọn vật | Chọn A | Thấy A | object_select A, info_open A |
| Đang thấy A | Ẩn bảng | A vẫn được chọn | info_close A |
| Bảng ẩn | Chọn B | Thấy B | object_select B, info_open B |
| Đang thấy B | Ẩn rồi chọn lại B | Thấy lại B | info_close B, info_open B |
| Đang thấy B | Chọn B một lần nữa | Không đổi | Không phát thêm |
| Admin xem cùng cảnh | Chọn hoặc ẩn bảng | Chỉ thay đổi giao diện Admin | Không ghi Product Visitor |

Nếu chuyển trực tiếp từ A đang hiển thị sang B thì phải đóng thông tin A trước khi chọn B. Nhầm giữa hành động chọn vật và mở bảng làm sai số đếm ngay từ đầu. Hàng đợi và cơ chế chống trùng chỉ xử lý sự kiện đã sinh. Chúng không thể phục hồi một info_open chưa từng được tạo. Do đó phép thử phải xây dựng trước chuỗi mong đợi từ các thao tác, rồi so với sự kiện nhận ở API và các hàng đã lưu theo ordinal.

Báo cáo Product lọc lượt ghé theo phòng và khoảng thời gian UTC. Ba lần mở trong một phiên vẫn chỉ là một phiên có mở thông tin. Dữ liệu thử legacy dùng scope synthetic_local và đường báo cáo riêng. Khi đánh giá cần nêu rõ phiên bản lược đồ và phạm vi của tập dữ liệu trước khi so sánh số tổng hợp. Kết quả khảo sát hoặc phản hồi chỉ có ý nghĩa khi có quy trình thu thập được phê duyệt.

## Chương 4. Thực nghiệm, đánh giá và thảo luận

### 4.1. Phương pháp và môi trường

Ngày 13/12/2026, kiểm tra trên Windows, Node 22.16.0, Vite 7.3.8, Chrome 158.0.8127.109, Python 3.12.14. Dùng các phụ thuộc web có sẵn trên máy. Mốc đối chứng main 44f428a qua 74 test web và verify_repository. Mốc thử sau tích hợp a1707d6 kế thừa 513c8bf, bổ sung hai test hồi quy. Kết quả dưới đây đối chiếu với [13 yêu cầu](../02-requirements-kpi.md) và [protocol](../closure/FIELD-AND-KPI-PROTOCOL.md). PASS của ca kỹ thuật chỉ áp dụng cho đầu vào đã chạy. PARTIAL nghĩa là có bằng chứng một phần, BLOCKED là thiếu điều kiện đo chỉ tiêu. FAIL dành cho phép thử đã chạy và vi phạm kỳ vọng.

Bộ nạp cấu hình mặc định của Vite không đọc được thư mục cha trong môi trường giới hạn. Dùng --configLoader runner cho build và preview. Với XR, máy chủ dev không tối ưu được phụ thuộc, dẫn đến timeout chờ fixture. Đã build riêng tests/xr-lifecycle.html rồi chạy cùng kiểm tra trên preview. Đó là giới hạn ở đợt đầu. Đợt kiểm lại mã 05cf80d dùng Windows, Node 22.16.0, Chrome 158.0.8127.109 với SwiftShader, FastAPI 0.162.7 và PostgreSQL 18.6 tạm. Do môi trường Python 3.13 cục bộ không truy cập được, nhóm thử nghiệm dùng runtime riêng Python 3.11.11, Pydantic 2.13.4 và psycopg 3.3.9 ở chế độ Python. Kết quả từ môi trường này được ghi riêng với CI dùng Python 3.13. Kiểm tra kho mã dùng Python 3.12.14.

### 4.2. Kết quả kỹ thuật

Registry xác nhận gói p507-r5-synthetic-v1 với 150 ánh xạ. Trong ca nhận diện sai, trước sửa, bản ghi có UUID của AC-01 và logical ID của AC-02 vẫn thay nhãn cảnh thành “Conflicting asset”. Sau sửa, phép chiếu giữ invalid_mapping, bỏ hồ sơ và đường chọn ngược. Trong ca reconnect, phản hồi 401 cũ từng gọi xử lý hết phiên một lần sau khi snapshot sequence 17 thành công. Sau sửa số lần là 0. Hai phép thử có đối chứng trước và sau, nhưng chưa kiểm tra thời gian phản hồi trên mạng thực.

Có 80/80 test web đạt. Typecheck và ba build mặc định, Guest, p507-local thành công, có cảnh báo kích thước chunk. Chrome ở khung nhìn cảm ứng 390 × 844 với SwiftShader và API giả lập hiển thị lỗi HASH_MISMATCH, giữ AR bị khóa và cho phép mở bảng thông tin. Chín ca vòng đời XR có kiểm soát đạt, gồm thoát tuyến, kết thúc phiên và vào lại sau mất ngữ cảnh. Đây là kiểm tra hành vi, chưa phải phép đo hiệu năng.

Ở mốc lịch sử 49ee8c4 của PR #49, [job API](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026155) dùng Ubuntu 24.04, Python 3.13 và PostgreSQL 18.7. Có 83 test ngoài PostgreSQL đạt, nhóm PostgreSQL chính đạt 107 và bỏ qua 5, nhóm Guest riêng đạt 1. Năm ca bỏ qua ở nhóm chính liên quan Guest R5, nâng cấp R5, pg-dump/restore, vòng đời Visitor sản phẩm và hoán đổi gói phòng. Các test Admin xác nhận phân quyền, rollback khi ghi cạnh tranh, reconnect, phân trang lịch sử và Chrome. [Job web](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026383) xác nhận giữ ID gốc sau mất biên nhận, lỗi lưu cục bộ và tải lại trong fixture.

Trong luồng legacy, test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports dùng bộ sinh độc lập tạo 50 nhóm, mỗi nhóm 20 sự kiện trước gửi. Máy chủ nhận 1.000 sự kiện, nhận diện 1.000 lần gửi trùng và 50 xung đột được chủ động tạo. Cả DB, JSON và CSV đều khớp 1.000/1.000 ID kỳ vọng (100%), không thiếu, thừa, trùng bản ghi hay sai trường đối chiếu. Mỗi phiên còn có một sự kiện bắt đầu do máy chủ ghi, nên báo cáo có 21 sự kiện mỗi phiên. Đếm cả 1.050 hàng làm tử số sẽ cho kết quả sai. Đây là PASS kỹ thuật cho tập synthetic của demo-room-foundation, chưa đại diện toàn bộ workload M6.

### 4.2.1. Kiểm lại sau phản biện trên 05cf80d

**Đối chứng trước sửa.** Trên mã ứng dụng 8109bc6, khi yêu cầu trang tiếp A hoàn tất sau trang đầu B, trình duyệt hiển thị 101 dòng dưới B dù chỉ có 100 dòng của B. Ở luồng Public với phiên hợp lệ, chuỗi chọn A, ẩn, chọn B, ẩn, chọn lại B rồi ẩn chỉ gửi sáu sự kiện thay vì tám. Hai lần đóng cuối không có lần mở B tương ứng. Như vậy chỉ dựa vào tỷ lệ chấp nhận các sự kiện đã gửi sẽ bỏ sót lỗi phát sinh tại giao diện.

**Phương pháp kiểm tra.** Dùng hai mức thử bổ sung cho nhau. Ở mức thành phần, trình duyệt gắn AdminInspectorPanel thật và chủ động hoàn tất các Promise theo thứ tự bất lợi, kể cả sau khi hủy. Ở mức tích hợp, dùng Chrome, R5, FastAPI và một cụm PostgreSQL tạm trên loopback. Kịch bản giữ snapshot cũ sau khi nhận dữ liệu từ máy chủ, đợi ghi ở tab khác và hiển thị nội dung mới rồi giải phóng yêu cầu. Chỉ đối chiếu lựa chọn và tư thế camera sau khi đã biết kết cục của request cũ.

| Phép thử | Kỳ vọng | Kết quả |
|---|---|---|
| Lịch sử qua hai đối tượng hoặc hai phiên bản | Không nối nhầm, còn đường đến v102, không trùng phiên bản | 5/5 ca thành phần đạt, gồm lỗi cũ tới khi đang tải, lỗi mới và tháo thành phần |
| Lịch sử qua REST | Trang 1 có 100 bản, trang 2 chỉ còn v101 | 101 phiên bản đúng thứ tự, hết con trỏ trên đối tượng đã lưu trữ |
| Snapshot và reconnect | Không lùi dữ liệu hoặc mất ngữ cảnh | Chrome báo net::ERR_ABORTED cho request cũ. Sau kết nối lại vẫn chọn P507-AC-01, tư thế camera không đổi |
| Tracking Product | 2 lần chọn, 3 lần mở, 3 lần đóng, không có ghi từ Admin | PostgreSQL lưu đúng 8 sự kiện tương tác theo ordinal. Không có yêu cầu ghi Product Visitor từ Admin trong luồng theo dõi |
| Đăng xuất và cách ly | Dữ liệu riêng biến mất, khách không đọc được API quản trị | Viewer mất quyền sau thu hồi phiên, yêu cầu chưa đăng nhập trả 401, trạng thái riêng không hiện ở Public |
| Khả năng tiếp cận | Kiểm bàn phím, trả tiêu điểm và không có lỗi serious/critical theo cấu hình axe | Một lượt quét Admin desktop 1440 × 900 trả 0 vi phạm trong các tag wcag2a, wcag2aa, wcag21aa. Ở 390 × 844 chỉ kiểm giao diện, tràn ngang, thao tác và tiêu điểm |

Kịch bản tích hợp đạt 8/8 ca trên dữ liệu synthetic. Snapshot cũ đã bị hủy ở lớp mạng, nên bằng chứng cho tình huống phản hồi vẫn được giao sau hủy đến từ phép thử điều khiển Promise và test đồng bộ. Không dùng ảnh hoặc kết quả axe trên một trạng thái màn hình để kết luận toàn bộ sản phẩm đáp ứng WCAG.

### 4.2.2. Phân biệt dữ liệu legacy và Product

| Luồng | Endpoint và scope | Bằng chứng | Diễn giải |
|---|---|---|---|
| Legacy, schema 1 | /api/v1/admin/visitor-reports, synthetic_local, demo-room-foundation | [CI 8109bc6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49102588714/job/151043884814), test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports | 50 phiên và 1.000 ID, chỉ kiểm luồng demo cũ |
| Product, schema 2 | /api/v1/visitor/product/sessions/{id}/events, product_synthetic | E2E 05cf80d trên P507, một phiên có 8 tương tác được đối chiếu | Xác minh ngữ nghĩa chọn, mở, đóng và cách ly. Chưa đo tỷ lệ tin cậy theo workload M6 |
| Báo cáo Product | /api/v1/admin/product-reports/analytics và /export, product_synthetic | test_product_report_oracle_scope_audit_and_typed_export trong [CI 49ee8c4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026155) | Fixture riêng với ba lượt ghé ở hai phòng, ba lần mở thông tin thuộc hai phiên. Có kiểm lọc scope, audit và xuất. Mốc kiểm thử fixture nhỏ, trước oracle khối lượng lớn. |
| Oracle Product, schema 2 | /api/v1/admin/product-reports/analytics và /export, product_synthetic | [CI a01ac8c](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49123006975/job/151108449912), test_product_oracle_reconciles_50_sessions_and_1000_client_events | Hai phòng mô phỏng, 50 phiên, 100 lượt ghé, 1.000 client ID (950 info_open, 50 session_end) đối soát đúng PostgreSQL, JSON và CSV. 200 dòng lifecycle đứng ngoài mẫu số. |

Oracle Product đã đi qua đường ghi và báo cáo Product với dữ liệu API synthetic. Năm mươi phiên tổng hợp và 1.000 ID ở đây không đại diện 50 người hoặc 1.000 thao tác trình duyệt. Việc còn thiếu là workload trình duyệt theo protocol, khai báo ID kỳ vọng độc lập và đối soát sau hạn flush. Mỗi luồng giữ mẫu số riêng.

**Kiểm chứng local ngày 15/12/2026.** C4-BR-01 (P507-THESIS-C4-20261215-01) bổ sung một ca 7/7 bước trong cùng một lượt trên P507. Sau khi click camera và tải lại với URL sạch, phiên, RoomVisit, revision và vật được giữ nguyên, không phát lại object_select hoặc info_open. Người dùng gửi câu hỏi thử gắn vật. Admin tra câu hỏi và chi tiết phiên qua hai màn riêng, đối chiếu dữ liệu theo vật, phòng và revision. Câu hỏi không có khóa phiên hay lượt ghé vì consent gửi tách riêng theo [Visitor Policy](../closure/VISITOR-POLICY.md). [Kết quả local D08](../testing/D08-TEST-RTM.md#kiểm-chứng-local-p507-ngày-15122026).

**Thăm dò khi di chuyển.** P507-MOVE-v1 dùng RTX 3050 với ba lượt cold và ba lượt warm, mỗi lượt 120 giây. Nhịp rAF 123,87–126,03 FPS, khoảng dài nhất 1.090,90 ms. Phép thử một phòng này bổ sung cho phép đo ba góc tĩnh, chưa đại diện tải MT2-03 và chưa đo AR/VR vật lý.

**Oracle trình duyệt tại e6b267f9b0b14186c0651cd9141d2bf127b458ee.** 30 phiên tự động Chrome desktop trên P507 R5 đều chọn cùng camera từ danh sách. Mạng bình thường, reload URL bỏ obj và ngắt/nối lại trong context lần lượt khớp 360/360. Tổng 1.080/1.080 giữa PostgreSQL, Product JSON và CSV. Có 80 sự kiện phát sinh trong cửa sổ ngắt mạng thuộc mẫu 1.080. Ba lần gửi lặp cùng ID (2 reload, 1 ngắt mạng) tạo 0 dòng trùng. Không có sự kiện thiếu, sai hoặc đến muộn theo hạn thử 12 giây. 60 dòng vòng đời do server sinh nằm ngoài mẫu số. [Phương pháp, mã lượt và checksum](../testing/D08-TEST-RTM.md#oracle-trình-duyệt-p507--15122026). Đây là phép thử riêng với C4-BR-01 trên canvas và bộ API 50 phiên tại a01ac8c.

### 4.3. Đối chiếu KPI

| KPI | Yêu cầu gốc | Thành phần | Ca | Mã nguồn và bằng chứng | Trạng thái | Phụ thuộc |
| --- | --- | --- | --- | --- | --- | --- |
| MT1-01 | ≥3 phòng thật | Room Registry / Viewer | TC-02, TC-17 | D08 G21 và smoke main e6b267f, 1 phòng P507 | BLOCKED | Hai phòng, quyền và các lượt đi đủ phạm vi |
| MT1-02 | ≥20 định danh thật có tương tác | R5 Catalog / UUID | TC-03, TC-17 | C4-INV-01, 20 ứng viên PENDING, Room Package p507-r5-synthetic-v1 tại e6b267f | BLOCKED | Định danh từng vật và quyền kiểm tại phòng |
| MT1-03 | ≥3 loại có nguồn | State / Admin / Realtime | TC-05, TC-09 | D08 test_p507_browser_three_types và Admin Shared Viewer mốc 05cf80d, fixture synthetic | PARTIAL | Ba nguồn quan sát thực được duyệt |
| MT1-04 | Mỗi mẫu hợp lệ ≤5 s | Nguồn State / Outbox / Viewer | TC-17 | D08 G21, đồng bộ UI thử trên dữ liệu synthetic | BLOCKED | Biến đổi thật, t0–t4, độ lệch đồng hồ và workload được duyệt |
| MT2-01 | Tham quan desktop và mobile | Viewer / Room Registry | TC-02, TC-17 | Smoke R5/Admin e6b267f; Guest mobile fixture D08 G22/G23 | PARTIAL | Đủ hành trình desktop/mobile và phạm vi phòng được duyệt |
| MT2-02 | AR và VR vật lý | Viewer / WebXR | TC-06, TC-17 | D08 G22 IWER và 9/9 ca vòng đời có kiểm soát | PARTIAL | Galaxy A17 5G và kính tương thích, quyền cấp phiên |
| MT2-03 | ≥30 FPS, tải ≥3 phòng, ≥20 ID | R5 Web3D | TC-17 | C4-GPU-01 P507-MOVE-v1/run-02, a01ac8c, 6 × 120 s rAF | BLOCKED | Thiết bị và tải đại diện |
| MT2-04 | VR ≥72 FPS | XR runtime / compositor | TC-17 | D08 G22 chỉ có IWER | BLOCKED | HMD, Hz đã chọn, timing và khung hình bỏ hoặc tái tạo |
| MT2-05 | ≥90% trên ≥15 người đồng thuận | Tác vụ P507 / phiếu điều phối | TC-17 | Phiếu pilot T1/T2/T3, kiểm công thức bằng dữ liệu giả | BLOCKED | Phê duyệt quy trình và thử với người tham gia |
| MT3-01 | Đúng phiên, sự kiện, scope và thứ tự | Visitor v2 / PostgreSQL | TC-12, TC-13 | MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 e6b267f; C4-BR-01 riêng | PARTIAL | Điều kiện restart, thời gian và policy thật |
| MT3-02 | Reload/retry giữ ngữ cảnh, không trùng | Viewer / useProductVisitor | TC-12, TC-13 | MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 e6b267f, reload và offline; G10 kiểm recovery fixture | PARTIAL | Đủ điều kiện view, proof, storage và reconnect theo protocol |
| MT3-03 | ≥99% ID hợp lệ | UI, Visitor, PG và Product export | TC-12, TC-17 | MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 e6b267f, 1.080/1.080 tại P507 | PARTIAL | Nhiều vật/phòng, timeout và out-of-order, hạn flush được duyệt |
| MT3-04 | Xuất ≥50 phiên, khớp dữ liệu gốc | Analytics và Product export | TC-14, TC-17 | C4-API-01 a01ac8c, job 151108449912, 50/100/1.000; trình duyệt e6b267f là 30 phiên riêng | PARTIAL | Nghiệm thu theo protocol và quyền đối với mẫu thật |

### 4.4. Diễn giải và thiết kế phép đo tiếp theo

MT1-04 có nguy cơ bị đánh giá quá cao nếu bắt đầu bấm giờ sau khi người vận hành đã nhập xong. Theo protocol, ghi t0 khi nguồn ghi nhận thay đổi, t1 khi bắt đầu nhập, t2 khi commit, t3 khi nhận tín hiệu WebSocket tương ứng và t4 khi frame áp dụng đúng giá trị. Ghép cursor với audit và snapshot để kiểm ID/version. Hiệu chỉnh offset trước và sau, lưu sai số, mạng, mẫu lỗi, phân vị và cực đại. Tách thời gian chờ người nhập, nhập đến commit và commit đến frame. Nếu riêng thời gian chờ nhập đã vượt 5 giây, tăng tốc kết xuất không thể cứu mẫu đó. Không có t0 thì không kết luận đạt.

Với MT2, ghi CPU/GPU, hệ điều hành, trình duyệt, độ phân giải kết xuất, chất lượng, cache, mạng và điều kiện nhiệt. Giữ đề xuất warm-up 30 giây, ba lượt 120 giây trên tuyến cố định theo điều kiện cold/warm, chờ duyệt cửa sổ kết luận. Lưu frame time gốc và khung chậm bên cạnh trung vị. Với thử tác vụ, tách mã nghiên cứu khỏi đồng thuận, ấn định điểm bắt đầu, điều kiện thành công, giới hạn trợ giúp và thời gian trước khi thử. Báo riêng từng tác vụ và nhóm thiết bị.

Với MT3, cố định danh sách kỳ vọng trước khi gửi. Thử online, offline, timeout, retry, reload và đảo thứ tự theo protocol. Sau hạn flush đã duyệt, đếm mỗi ID đúng scope và nội dung một lần. Ghi riêng ID thiếu, ngoài tập, trùng và sai trường. Với 1.000 ID, cần ít nhất 990 khớp. So sánh theo từng phiên trước khi cộng tổng vì hai phiên lệch ngược chiều có thể cho tổng đúng. Fixture demo không chứng minh hành vi của 50 người dùng hay của một cohort sản phẩm khác.

## Kết luận

Kết quả cho thấy có thể kiểm tra độc lập ánh xạ và xử lý phản hồi đến muộn mà không cần quan sát vật thật. Kiểm tra hai tab đã nối được quan sát synthetic tới đúng vật mà vẫn giữ góc nhìn. Lỗi ghép trang lịch sử cho thấy tính đúng ở DB chưa đủ bảo đảm tính đúng trên màn hình. Lỗi thiếu info_open cho thấy phải quan sát cả thao tác trước khi gửi dữ liệu. Ngoài ca chức năng, oracle trình duyệt kiểm đúng 1.080 sự kiện của 30 phiên tổng hợp một phòng, một đối tượng. Tải đại diện vẫn cần đo theo quy trình riêng. Phạm vi kết luận dừng ở mô phỏng và kiểm thử phần mềm. Muốn đánh giá bản sao số ở AIRC cần xác nhận thực thể, nguồn, quyền và nhịp quan sát trước khi diễn giải độ trễ hoặc độ trung thực. Chưa có căn cứ nghiệm thu trọn vẹn MT1–MT3.

## Tài liệu tham khảo

1. Digital Twin Consortium. [The Definition of a Digital Twin](https://www.digitaltwinconsortium.org/initiatives/the-definition-of-a-digital-twin/).
2. Digital Twin Consortium (2020). [Digital Twin Consortium Defines Digital Twin](https://www.digitaltwinconsortium.org/2020/12/digital-twin-consortium-defines-digital-twin/).
3. PostgreSQL Global Development Group. [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html).
4. MDN Web Docs. [XRSystem.requestSession()](https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession).
5. Hồ sơ dự án. [Ma trận nguồn P507](../m3/P507-DATA-SOURCE-MATRIX.md) và [quyết định thiết kế](../decisions/P507-MANAGED-DIGITAL-TWIN.md).
6. Hồ sơ dự án. [Baseline R5](../decisions/P507-R5-ACTIVE-BASELINE.md), [D05](../design/D05-DATABASE.md), [D06](../design/D06-INTERFACES.md) và [D08](../testing/D08-TEST-RTM.md).
7. [A Dynamic Digital Twin Framework for Sustainable Facility Management in a Smart Campus: A Case Study of Chiang Mai University](https://www.mdpi.com/2227-7080/13/10/439). Technologies, 13(10), 439, 2025.
8. [Framework for the Verification of Geometric Digital Twins: Application in a University Environment](https://www.mdpi.com/2075-5309/15/21/3854). Buildings, 15(21), 3854, 2025.
9. [Usability of WebXR Visualizations in Urban Planning](https://www.mdpi.com/2220-9964/10/11/721). ISPRS International Journal of Geo-Information, 10(11), 721, 2021.
10. Khronos Group. [glTF 2.0 Specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), phần Meshes.

## Phụ lục A. Tái lập

Từ checkout sạch ghi git rev-parse HEAD, git status, phiên bản và hash input. Theo [D09](../deployment/D09-OPERATIONS.md) chuẩn bị dependencies và bundle R5 đã cấp quyền. Lệnh web chạy trong apps/web với trình nạp chuẩn trên máy không bị giới hạn. Khi cần, thêm --configLoader runner trực tiếp vào lệnh Vite. Ghi report.json trong .local/guest-browser-asset-free và .local/xr-lifecycle ngoài Git.

```sh
python tools/verify_repository.py
git diff --check
python tools/room_packages/registry.py --room docs/m6/p507-r5-room-package.json .local/p507-r5/served
cd apps/web
npm test
npm run build
npm run build:guest
npm run build:p507-local
cd ../..
node apps/web/tests/admin-history-browser.mjs
node apps/web/tests/p507-final-recovery.mjs --asset-free
node apps/web/tests/guest-browser.mjs --asset-free
node apps/web/tests/xr-lifecycle-browser.mjs
```

Để tái tạo đầu vào độc lập, chạy trong apps/api/tests với Python. Mốc UTC cố định phục vụ sinh dữ liệu, không phải giờ quan sát thực.

```python
from datetime import UTC, datetime
from visitor_oracle import expected_visits

visits = list(expected_visits(datetime(2026, 12, 13, tzinfo=UTC)))
ids = {event["id"] for _, events in visits for event in events}
assert (len(visits), len(ids)) == (50, 1000)
```

Để chạy lại, xác minh guard theo D09, chạy pytest cho test_admin.py, test_p507.py, test_visitor_postgres.py, test_product_visitor.py và test_product_reports.py trong apps/api/tests từ môi trường apps/api. Chạy node apps/web/tests/admin-viewer-real-e2e.mjs từ gốc với API_PYTHON, PG_BIN_DIR và CHROME_BIN phù hợp. Trên Windows khi pg_ctl không tạo được restricted token, đặt PG_DIRECT_START=1 cho tiến trình thử để khởi động postgres.exe trên loopback, kiểm PID và trạng thái ready, vẫn dừng bằng pg_ctl. Lưu report.json, log và ảnh tại M3_ADMIN_VIEWER_OUT ngoài Git. Giữ scope synthetic. Dừng thao tác DB nếu guard không xác nhận.

## Phụ lục B. Hồ sơ cần thu

Dùng [phiếu thực địa hiện hành](../closure/FIELD-AND-KPI-PROTOCOL.md) cho từng phòng và tài sản. Gắn mã phiếu với phiên bản gói, nguồn, quyền và phép đo tương ứng. Dùng [kịch bản M7](THESIS-AND-DEMO.md) để diễn tập. Hình thức trình bày chờ hướng dẫn HUS. Cẩm nang IT, báo cáo mẫu 9.2, thư mục mẫu Tinhting và đề cương AIRC được dùng để tham khảo bố cục và cách gắn kết quả với bằng chứng.
