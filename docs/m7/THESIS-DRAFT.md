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

## Chương 4. Thực nghiệm, đánh giá và thảo luận

### 4.1. Phương pháp và môi trường

Ngày 13/12/2026, kiểm tra trên Windows, Node 22.16.0, Vite 7.3.8, Chrome 158.0.8127.109, Python 3.12.14. Dùng các phụ thuộc web có sẵn trên máy. Mốc đối chứng main 44f428a qua 74 test web và verify_repository. Mốc thử sau tích hợp a1707d6 kế thừa 513c8bf, bổ sung hai test hồi quy. Kết quả dưới đây đối chiếu với [13 yêu cầu](../02-requirements-kpi.md) và [protocol](../closure/FIELD-AND-KPI-PROTOCOL.md). PASS của ca kỹ thuật chỉ áp dụng cho đầu vào đã chạy. PARTIAL nghĩa là có bằng chứng một phần, BLOCKED là thiếu điều kiện đo chỉ tiêu. FAIL dành cho phép thử đã chạy và vi phạm kỳ vọng.

Bộ nạp cấu hình mặc định của Vite không đọc được thư mục cha trong môi trường giới hạn. Dùng --configLoader runner cho build và preview. Với XR, máy chủ dev không tối ưu được phụ thuộc, dẫn đến timeout chờ fixture. Đã build riêng tests/xr-lifecycle.html rồi chạy cùng kiểm tra trên preview. Môi trường API có sẵn cần Python 3.13 không truy cập được. Python 3.12 thiếu pytest và FastAPI. Các phép thử DB dưới đây chạy trên CI. Chưa chạy lại kịch bản riêng admin-viewer-real-e2e với camera và hai tab.

### 4.2. Kết quả kỹ thuật

Registry xác nhận gói p507-r5-synthetic-v1 với 150 ánh xạ. Trong ca nhận diện sai, trước sửa, bản ghi có UUID của AC-01 và logical ID của AC-02 vẫn thay nhãn cảnh thành “Conflicting asset”. Sau sửa, phép chiếu giữ invalid_mapping, bỏ hồ sơ và đường chọn ngược. Trong ca reconnect, phản hồi 401 cũ từng gọi xử lý hết phiên một lần sau khi snapshot sequence 17 thành công. Sau sửa số lần là 0. Hai phép thử có đối chứng trước và sau, nhưng chưa kiểm tra thời gian phản hồi trên mạng thực.

Có 80/80 test web đạt. Typecheck và ba build mặc định, Guest, p507-local thành công, có cảnh báo kích thước chunk. Chrome ở khung nhìn cảm ứng 390 × 844 với SwiftShader và API giả lập hiển thị lỗi HASH_MISMATCH, giữ AR bị khóa và cho phép mở bảng thông tin. Chín ca vòng đời XR có kiểm soát đạt, gồm thoát tuyến, kết thúc phiên và vào lại sau mất ngữ cảnh. Đây là kiểm tra hành vi, chưa phải phép đo hiệu năng.

Trên HEAD 49ee8c4 của PR #49, [job API](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026155) dùng Ubuntu 24.04, Python 3.13 và PostgreSQL 18.7. Có 83 test ngoài PostgreSQL đạt, nhóm PostgreSQL chính đạt 107 và bỏ qua 5, nhóm Guest riêng đạt 1. Năm ca bỏ qua ở nhóm chính liên quan Guest R5, nâng cấp R5, pg-dump/restore, vòng đời Visitor sản phẩm và hoán đổi gói phòng. Các test Admin xác nhận phân quyền, rollback khi ghi cạnh tranh, reconnect, phân trang lịch sử và Chrome. [Job web](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026383) xác nhận giữ ID gốc sau mất biên nhận, lỗi lưu cục bộ và tải lại trong fixture.

Trong test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports, bộ sinh độc lập tạo 50 nhóm, mỗi nhóm 20 sự kiện trước gửi. Máy chủ nhận 1.000 sự kiện, nhận diện 1.000 lần gửi trùng và 50 xung đột được chủ động tạo. Cả DB, JSON và CSV đều khớp 1.000/1.000 ID kỳ vọng (100%), không thiếu, thừa, trùng bản ghi hay sai trường đối chiếu. Mỗi phiên còn có một sự kiện bắt đầu do máy chủ ghi, nên báo cáo có 21 sự kiện mỗi phiên. Đếm cả 1.050 hàng làm tử số sẽ cho kết quả sai. Đây là PASS kỹ thuật cho tập synthetic của demo-room-foundation, chưa đại diện toàn bộ workload M6.

### 4.3. Đối chiếu KPI

| KPI | Kỳ vọng và workload | Thực tế, bằng chứng và điều kiện hoàn tất | Đánh giá |
|---|---|---|---|
| MT1-01 | ≥3 phòng thật | roomRegistry.test.ts kiểm phân biệt tuyến. Chưa có ba phiếu phòng có quyền và hành trình qua đủ phòng | BLOCKED |
| MT1-02 | ≥20 đối tượng thực duy nhất có tương tác | Registry 150 ánh xạ mô phỏng. Cần kiểm kê, đối chiếu và mở từng vật theo UUID | BLOCKED |
| MT1-03 | ≥3 loại có nguồn | Adapter kiểm lịch, thiết bị và trưng bày bằng fixture. Cần ba quan sát có quyền qua Admin đến UI | PARTIAL |
| MT1-04 | Mỗi mẫu hợp lệ ≤5 giây | Chưa có t0–t4 cùng offset, ID và phiên bản từ nguồn thật | BLOCKED |
| MT2-01 | Đi, chuyển phòng, xem vật trên desktop và mobile | Guest mobile thử đường lỗi và điều hướng bảng. Thiếu hành trình thành công trên hai thiết bị | PARTIAL |
| MT2-02 | AR và VR thật trên thiết bị tương thích | 9/9 ca XR có kiểm soát. Cần mở bằng thao tác thật, tương tác, thoát và phục hồi trên điện thoại và kính | PARTIAL |
| MT2-03 | Web3D ≥30 FPS, ≥3 phòng và ≥20 vật | Chưa có workload thực và frame time trên thiết bị đại diện | BLOCKED |
| MT2-04 | VR ≥72 FPS | Thiếu HMD, Hz được chọn và dữ liệu compositor, dropped và reprojected frames | BLOCKED |
| MT2-05 | ≥90% tác vụ, ≥15 người đồng thuận | Chưa tuyển người hoặc duyệt kịch bản. Tính cả thất bại và bỏ cuộc trong tổng lượt giao | BLOCKED |
| MT3-01 | Lưu đúng scope, ID, thời điểm và thứ tự | Oracle CI khớp scope và nội dung DB. Cần xác nhận sau restart theo protocol | PARTIAL |
| MT3-02 | Reload giữ phiên, phòng, view và tương tác, retry không trùng | G10 giữ ID qua reload, chặn ghi khi storage lỗi. Còn đối chiếu view, offline và proof trên sản phẩm | PARTIAL |
| MT3-03 | ≥99% ID hợp lệ, bộ đề xuất 1.000 | CI khớp 1.000/1.000 synthetic. Cần workload M6 gồm offline, timeout và hạn flush đã duyệt | PARTIAL |
| MT3-04 | Xuất ≥50 phiên, khớp dữ liệu gốc | CI có 50 session ID riêng, DB và CSV/JSON khớp. Chưa chạy mẫu M6 đã duyệt | PARTIAL |

### 4.4. Diễn giải và thiết kế phép đo tiếp theo

MT1-04 có nguy cơ bị đánh giá quá cao nếu bắt đầu bấm giờ sau khi người vận hành đã nhập xong. Theo protocol, ghi t0 khi nguồn ghi nhận thay đổi, t1 khi bắt đầu nhập, t2 khi commit, t3 khi nhận tín hiệu WebSocket tương ứng và t4 khi frame áp dụng đúng giá trị. Ghép cursor với audit và snapshot để kiểm ID/version. Hiệu chỉnh offset trước và sau, lưu sai số, mạng, mẫu lỗi, phân vị và cực đại. Tách thời gian chờ người nhập, nhập đến commit và commit đến frame. Nếu riêng thời gian chờ nhập đã vượt 5 giây, tăng tốc kết xuất không thể cứu mẫu đó. Không có t0 thì không kết luận đạt.

Với MT2, ghi CPU/GPU, hệ điều hành, trình duyệt, độ phân giải kết xuất, chất lượng, cache, mạng và điều kiện nhiệt. Giữ đề xuất warm-up 30 giây, ba lượt 120 giây trên tuyến cố định theo điều kiện cold/warm, chờ duyệt cửa sổ kết luận. Lưu frame time gốc và khung chậm bên cạnh trung vị. Với thử tác vụ, tách mã nghiên cứu khỏi đồng thuận, ấn định điểm bắt đầu, điều kiện thành công, giới hạn trợ giúp và thời gian trước khi thử. Báo riêng từng tác vụ và nhóm thiết bị.

Với MT3, cố định danh sách kỳ vọng trước khi gửi. Thử online, offline, timeout, retry, reload và đảo thứ tự theo protocol. Sau hạn flush đã duyệt, đếm mỗi ID đúng scope và nội dung một lần. Ghi riêng ID thiếu, ngoài tập, trùng và sai trường. Với 1.000 ID, cần ít nhất 990 khớp. So sánh theo từng phiên trước khi cộng tổng vì hai phiên lệch ngược chiều có thể cho tổng đúng. Fixture demo không chứng minh hành vi của 50 người dùng hay của một cohort sản phẩm khác.

## Kết luận

Kết quả cho thấy có thể kiểm tra độc lập ánh xạ và xử lý phản hồi đến muộn mà không cần quan sát vật thật. Hai lỗi tái hiện chứng minh rằng chỉ kiểm tra mã phản hồi và số đối tượng sẽ bỏ sót sai lệch ở giao diện. Phạm vi kết luận dừng ở mô phỏng và kiểm thử phần mềm. Muốn đánh giá bản sao số ở AIRC cần xác nhận thực thể, nguồn, quyền và nhịp quan sát trước khi diễn giải độ trễ hoặc độ trung thực. Chưa có căn cứ nghiệm thu trọn vẹn MT1–MT3.

## Tài liệu tham khảo

1. Digital Twin Consortium. [The Definition of a Digital Twin](https://www.digitaltwinconsortium.org/initiatives/the-definition-of-a-digital-twin/).
2. Digital Twin Consortium (2020). [Digital Twin Consortium Defines Digital Twin](https://www.digitaltwinconsortium.org/2020/12/digital-twin-consortium-defines-digital-twin/).
3. PostgreSQL Global Development Group. [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html).
4. MDN Web Docs. [XRSystem.requestSession()](https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession).
5. Hồ sơ dự án. [Ma trận nguồn P507](../m3/P507-DATA-SOURCE-MATRIX.md) và [quyết định thiết kế](../decisions/P507-MANAGED-DIGITAL-TWIN.md).
6. Hồ sơ dự án. [Baseline R5](../decisions/P507-R5-ACTIVE-BASELINE.md), [D05](../design/D05-DATABASE.md), [D06](../design/D06-INTERFACES.md) và [D08](../testing/D08-TEST-RTM.md).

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

Khi môi trường API sẵn sàng, xác minh guard theo D09, chạy pytest cho test_admin.py, test_p507.py, test_visitor_postgres.py, test_product_visitor.py và test_product_reports.py trong apps/api/tests từ môi trường apps/api. Chạy node apps/web/tests/admin-viewer-real-e2e.mjs từ gốc với API_PYTHON, PG_BIN_DIR và CHROME_BIN phù hợp. Giữ scope synthetic, ghi SHA, log đã biên tập và video hai tab. Dừng thao tác DB nếu guard không xác nhận.

## Phụ lục B. Hồ sơ cần thu

Dùng [phiếu thực địa hiện hành](../closure/FIELD-AND-KPI-PROTOCOL.md) cho từng phòng và tài sản. Gắn mã phiếu với phiên bản gói, nguồn, quyền và phép đo tương ứng. Dùng [kịch bản M7](THESIS-AND-DEMO.md) để diễn tập. Hình thức trình bày chờ hướng dẫn HUS. Cẩm nang IT, báo cáo mẫu 9.2, thư mục mẫu Tinhting và đề cương AIRC được dùng để tham khảo bố cục và cách gắn kết quả với bằng chứng.
