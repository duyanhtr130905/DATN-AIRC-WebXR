# Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm

Bản thảo nghiên cứu · Phạm vi thực nghiệm kỹ thuật P507 R5 Compact

## MỞ ĐẦU

Việc tham quan phòng nghiên cứu trên trình duyệt đặt ra hai câu hỏi. Người ở ngoài phòng cần biết một vật nằm ở đâu và được phép đọc thông tin gì. Người phụ trách cần lần được thông tin đó về đúng tài sản, nguồn quan sát và lần cập nhật. Khi hai thiết bị cùng kiểu dáng hoặc cảnh 3D được xuất lại, một liên kết theo tên hiển thị có thể đưa khách đến nhầm hồ sơ dù mô hình vẫn tải thành công.

Khóa luận dùng P507 để xây dựng và kiểm tra liên kết giữa mô hình 3D, hồ sơ có phiên bản và sự kiện tương tác. Chương 1 xác định phạm vi. Chương 2 đối chiếu cách mô hình hóa, đồng bộ và đánh giá khả năng sử dụng. Chương 3 mô tả kiến trúc và các bất biến phải giữ. Chương 4 phân tích kết quả kỹ thuật và điều kiện thực nghiệm còn thiếu.

## Chương 1. Tổng quan về đề tài

### 1.1. Lý do lựa chọn đề tài

Một sinh viên chưa đến AIRC có thể muốn biết vị trí khu bàn làm việc, nơi đặt máy chiếu và thiết bị nào nằm cạnh bảng trắng. Trong hồ sơ khảo sát P507, 13 ảnh tham chiếu trong [hồ sơ khảo sát P507](../analysis/D01-SURVEY.md#hiện-trạng-phòng-p507) cho thấy các cụm bàn ghế, máy tính, thiết bị trình chiếu và khu sinh hoạt. Mỗi ảnh chỉ ghi một hướng nhìn tại một thời điểm. Người xem phải tự nối các góc nhìn để tìm mối liên hệ giữa những vật có hình dáng giống nhau. Các ảnh đủ để dựng thử bố cục, còn việc xác nhận từng mã tài sản, kích thước và quyền sử dụng cần khảo sát tại chỗ.

Với người quản lý, vấn đề phát sinh khi thông tin về cùng một thiết bị thay đổi. AIRC hiện cập nhật bằng quan sát và nhập tay, chưa có hệ thống cảm biến hoặc API quản lý thiết bị được xác nhận. Nếu chỉ đặt mô tả dưới ảnh hoặc đính chuỗi văn bản vào tên mesh, mỗi lần đổi bố cục hoặc xuất lại mô hình đều có nguy cơ làm lệch liên kết. Người đọc cũng khó xác định thông tin vừa được quan sát lại hay chỉ được nhập lại từ một ghi chú cũ. Lịch sử dụng phòng chính thức chưa có nên giao diện phải thể hiện tình trạng thiếu dữ liệu.

Môi trường Web3D cho phép khách đổi góc nhìn và chọn trực tiếp vật trong cảnh. Danh mục dựa trên định danh ổn định cho phép cùng một vật được tra từ danh sách hoặc từ mô hình. Qua đó, đề tài xử lý hai vấn đề trọng tâm. Thứ nhất là giữ liên kết giữa vật trong cảnh và thông tin có nguồn, kể cả khi đổi phiên bản gói phòng. Thứ hai là đối chiếu việc khách thực sự mở thông tin với sự kiện đã ghi sau gián đoạn. Bản ghi này có thể cho biết khách đã mở thông tin nào, ở lượt ghé nào. Việc diễn giải sở thích hay hiệu quả sử dụng cần một thực nghiệm khác. Một người có thể mở lại bảng vì nội dung khó hiểu hoặc vì muốn kiểm tra vị trí. Vì thế số lần mở, số phiên có ít nhất một lần mở và tỷ lệ hoàn thành tác vụ được xem là các số đo khác nhau.

### 1.2. Mục đích của đề tài

Mục đích chung là xây dựng bản sao số phục vụ tham quan tương tác và lưu vết có thể kiểm tra. P507 là trường hợp triển khai đầu tiên để đánh giá toàn bộ quá trình từ đăng ký mô hình đến đọc thông tin và đối soát sự kiện. Kiến trúc cần bổ sung phòng qua gói riêng, giữ độc lập dữ liệu và hạn chế sửa lại bộ hiển thị dùng chung.

| Mục tiêu | Câu hỏi đánh giá | Căn cứ |
| --- | --- | --- |
| MT1 | Sau khi thay gói phòng, thông tin có còn gắn đúng vật, đúng nguồn và đến đúng người có quyền trong hạn? | Kiểm kê, định danh, phiên bản và chuỗi thời gian theo MT1-01 đến MT1-04. |
| MT2 | Khách có thể tìm, điều hướng và tương tác trong phạm vi thiết bị đích? | Tác vụ, khung hình và phiên XR trên thiết bị đã chọn theo MT2-01 đến MT2-05. |
| MT3 | Sau gián đoạn, phiên và bản xuất có phản ánh đúng những hành động đã phát sinh? | Đối soát ID phiên, lượt ghé và từng sự kiện với cơ sở dữ liệu và bản xuất theo MT3-01 đến MT3-04. |

### 1.3. Đối tượng nghiên cứu

Đối tượng nghiên cứu là mối quan hệ giữa thực thể tham chiếu, hình học 3D, bản ghi quan sát theo thời gian và sự kiện tương tác. Chẳng hạn, logical ID của điều hòa phục vụ chọn vật trong cảnh, còn UUID danh mục giúp gắn dữ liệu với một tài sản qua nhiều phiên bản mô hình. Giá trị đang hiển thị, giờ người phụ trách quan sát và thời điểm dịch vụ lưu dữ liệu trả lời ba câu hỏi khác nhau.

Người dùng dự kiến gồm sinh viên, nghiên cứu sinh và thực tập sinh quan tâm đến AIRC. Nhân viên quản lý và bảo trì là nhóm sử dụng giao diện nhập quan sát, duyệt nội dung và tra báo cáo theo quyền. Vai trò này dùng để phân tích tình huống và thiết kế thử nghiệm. Mức độ khó khăn, tần suất tham quan và mức hài lòng của các nhóm cần được đo với người tham gia.

### 1.4. Phạm vi nghiên cứu

**Không gian.** Đề tài triển khai P507 trước. Số đo sơ bộ do chủ dự án cung cấp là 6,00 × 8,10 × 3,50 m. Cảnh R5 Compact có kích thước ảo 7,26 × 10,76 × 3,50 m vì bố cục và lối đi trong mô phỏng đã điều chỉnh. Diện tích theo số đo sơ bộ là 48,60 m² và diện tích hình chữ nhật R5 là 78,1176 m², chênh 60,74% so với mốc sơ bộ. Cần đo lại tường, cửa, điểm mốc và khoảng trống, ghi sai số dụng cụ rồi đối chiếu trong cùng hệ tọa độ. Đánh giá qua ảnh trước đây phản ánh hình thức mô phỏng. Có 150 định danh đã đặt trong cảnh và hai mục lịch sử chưa đặt. Số này dùng để kiểm tra gói mô hình. Điều kiện nghiệm thu vẫn cần ít nhất ba phòng thực và ít nhất 20 đối tượng tương tác được xác minh theo hồ sơ kiểm kê.

**Dữ liệu.** Phạm vi gồm lịch phòng, tình trạng thiết bị và thông tin trưng bày. Dữ liệu tổng hợp phục vụ trình diễn kỹ thuật được ghi theo phạm vi riêng. Nguồn thật cần người phụ trách, thời điểm quan sát, quyền sử dụng và căn cứ xác minh. Hệ thống hỗ trợ công bố và đọc quan sát, không điều khiển tài sản vật lý. Người tham quan có thể đọc và di chuyển khi từ chối lưu vết. Câu hỏi và đánh giá có đồng thuận riêng.

**Thiết bị.** Phần mềm gồm Web3D trên desktop và điện thoại, cùng đường vào AR và VR khi môi trường WebXR hỗ trợ. Đường kiểm thử phần mềm trước thực nghiệm có thể dùng môi trường có kiểm soát để tạo các tình huống mất kết nối hoặc kết thúc phiên. Việc cấp phiên XR, tương tác, khôi phục và đo nhịp khung hình trên Galaxy A17 5G hoặc thiết bị tương thích đã xác nhận và trên kính đã chọn cần thực hiện riêng.

**Agent và voice.** Nhánh thử nghiệm P507 có hội thoại theo luật trên dữ liệu synthetic opt-in và tiếng Việt qua khả năng trình duyệt. Định tuyến có căn cứ, lập kế hoạch, thích nghi theo trạng thái và ghi nhớ tự nguyện là phạm vi nghiên cứu bổ trợ. RQ1–RQ3 đánh giá ba nhóm này. Voice và trải nghiệm người dùng được kiểm riêng theo quyền và thiết bị. Việc kích hoạt AI trong sản phẩm vẫn phụ thuộc ổn định AR/VR và lưu phiên theo Roadmap.

Một phép kiểm gần với công việc của khách là đọc tên một vật trong cảnh rồi hỏi người hướng dẫn về chính vật đó. Nếu câu “Giá treo màn hình TV lớn ở đâu?” làm camera hướng tới TV, liên kết hình học có thể vẫn đúng cho TV nhưng khách đã nhận sai vật. Bài toán này nối yêu cầu định danh của MT1 với thao tác tham quan của MT2. Với MT3, cần phân biệt lượt hỏi với lượt chọn vật thực sự xảy ra.

### 1.5. Ý nghĩa khoa học và thực tiễn

Về phương pháp, đề tài xây dựng tiêu chí đánh giá riêng cho hình học, định danh, độ trễ cập nhật và tính đầy đủ của sự kiện. Khi một ca thử thất bại, cách phân tách này cho phép chỉ ra dữ liệu sai từ lúc ánh xạ, lúc đọc lại, hay lúc lưu hành động. Ví dụ, một phản hồi cũ đến sau lần chuyển đối tượng có thể vẫn trả đúng hàng trong cơ sở dữ liệu nhưng sai khi xuất hiện dưới đối tượng mới trên màn hình.

Về thực tiễn, cùng một cảnh có thể phục vụ tham quan và đối chiếu thông tin theo quyền. Nhân viên có thể dùng lịch sử để truy lại nguồn của giá trị đang thấy. Số lượt mở thông tin theo thiết bị hỗ trợ lựa chọn nội dung cần xem lại. Mức hữu dụng thực tế của các chức năng phụ thuộc vào quyền tiếp cận, chất lượng dữ liệu và kết quả thử tác vụ với người tham gia.

## Chương 2. Cơ sở lý thuyết và nghiên cứu liên quan

### 2.1. Từ mô hình hình học đến bản sao số

Digital Twin Consortium [1, 2] đặt quan hệ đồng bộ với thực thể hoặc quá trình thực trong định nghĩa bản sao số. Hai thuộc tính cần làm rõ là tần suất và độ trung thực. Một lịch phòng thay đổi theo quyết định của người phụ trách có nhịp cập nhật khác với hiện trạng thiết bị. Một cảnh dựng chi tiết có thể phản ánh hình dạng tốt nhưng vẫn hiển thị thông tin quá hạn. Vì vậy nghiên cứu đánh giá riêng hình học, danh tính, nguồn và thời gian.

Kritzinger và cộng sự [11] phân loại theo mức tự động của trao đổi dữ liệu. Digital Model có thể được cập nhật thủ công. Digital Shadow có luồng tự động từ thực thể vật lý sang biểu diễn số. Digital Twin theo cách phân loại này có trao đổi tự động hai chiều. P507 có đồng bộ tự động từ bản ghi đã lưu tới Viewer, còn bước từ phòng thực đến bản ghi do người phụ trách thực hiện. Vì vậy cần đánh giá P507 như một mô hình có quản lý quan sát thủ công khi áp dụng phân loại đó. Zhang và cộng sự [12] phân tách công đoạn thu nhận, tích hợp, phân tích và trực quan hóa. Cách phân tách phù hợp với phép đo của P507 vì độ trễ do người quan sát và độ trễ sau khi lưu có nguyên nhân và số đo khác nhau.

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
| Chiang Mai University [7] | Khoa Kỹ thuật, tòa nhà và phòng | Hình học 3D, môi trường, điện năng | Dữ liệu cảm biến ngoài trời, trong tòa nhà và điện năng trên dashboard nhiều cấp | Chưa xác định | Thử với người quản lý cơ sở vật chất. Không đo thời gian nhập tay tại AIRC |
| Kiểm chứng hình học tại trường đại học [8] | Một tòa nhà được dựng lại qua các đợt chụp | Mô hình đo ảnh ở hai thời điểm | Đánh giá bản dựng mới trước khi thay bản cũ | Chưa xác định | Kiểm ba điều kiện chất lượng. Chưa đánh giá lịch sử nghiệp vụ hoặc tương tác trong phòng |
| WebXR trong quy hoạch đô thị [9] | Sáu môi trường AR/VR mô phỏng tình huống quy hoạch | Cảnh và thao tác không gian | Tập trung vào tương tác, chưa xác định chu kỳ cập nhật tài sản | Có | 15 người có nền tảng quy hoạch hoặc GIS, sáu tình huống AR/VR. Mẫu khác nhóm dự kiến của AIRC |
| P507 trong đề tài | Phòng và từng tài sản cần kiểm kê | Room Package, hồ sơ có nguồn và sự kiện theo phiên | Người nhập theo quan sát, dịch vụ thông báo để đọc lại | Có đường Web3D, AR và VR | Kiểm định danh, lịch sử, phục hồi, sự kiện. Còn thiếu đối chiếu thực địa và tác vụ trên thiết bị đích |

**Đồng bộ theo loại dữ liệu.** Nghiên cứu tại Chiang Mai [7] liên kết hình học với phép đo và cho phép người quản lý thay đổi cấp quan sát từ tòa nhà xuống phòng. Giá trị có thể áp dụng cho AIRC là cách gắn nguồn với đúng đơn vị quản lý. Lịch sử dụng có phạm vi phòng, trong khi tình trạng điều hòa có phạm vi tài sản. Nếu hai nội dung cùng dùng một trường “cập nhật gần nhất” của phòng, thay lịch có thể khiến tình trạng thiết bị cũ trông như vừa được xác minh. P507 vì thế trình bày thời điểm của từng quan sát. Nhịp gửi của cảm biến ở nghiên cứu [7] không thể dùng để ước lượng tốc độ người phụ trách AIRC phát hiện thay đổi.

**Kiểm chứng qua phiên bản.** Trong trường hợp được báo cáo ở [8], hai mô hình nhìn tương tự nhưng phiên bản mới chỉ thỏa một trong ba điều kiện kiểm tra. Độ chính xác vị trí và độ phân giải suy giảm khiến tác giả chưa chọn thay thế mô hình cũ. Bài học cho P507 là phân biệt ba phép thử. Checksum xác nhận đúng tệp phát hành. Ánh xạ UUID kiểm tra vật trong tệp liên kết với hồ sơ nào. Đối chiếu vị trí và kích thước tại phòng mới cho biết mô hình sai lệch bao nhiêu. Nếu chuyển bàn sang vị trí mới mà chưa dựng lại cảnh, hai phép thử đầu vẫn có thể đạt. Không thể áp điểm chất lượng của mô hình đo ảnh trong [8] cho R5 khi chưa có bộ đo tương đương.

**Khả dụng theo tác vụ.** Trong sáu môi trường của [9], người tham gia đánh giá tích cực hơn khi cách tương tác gần với thực hành quen thuộc. Một số thao tác như đo trong AR và đi qua mô hình bán trong suốt nhận đánh giá thấp hơn. Kết quả này gợi ý thử cùng mục tiêu bằng nhiều đường truy cập. Ví dụ, giao nhiệm vụ tìm điều hòa và đọc đúng thông tin cho phép, sau đó ghi người tham gia chọn danh sách hay đi trong cảnh, có cần trợ giúp và có hoàn thành hay không. Đây là đề xuất xây dựng kịch bản theo MT2-05. Đếm số lần mở bảng không thay cho chấm kết quả tác vụ.

#### Các dự án triển khai tham khảo

Bảng dưới đây đối chiếu chức năng đã đọc được trong mã hoặc tệp cấu hình. Tài liệu và mã công khai cho thấy cấu trúc của từng phương án. Chưa thực hiện một phép đo so sánh hiệu năng hay mức độ sử dụng trên cùng thiết bị.

| Dự án và nguồn kiểm tra | Cách biểu diễn hoặc cập nhật | Quyết định đối với AIRC |
| --- | --- | --- |
| [Azure Open Digital Twins Building](https://github.com/Azure/opendigitaltwins-building/blob/master/Ontology/Space/Building/Building.json) | DTDL mô tả kiểu Building, thành phần địa chỉ và quan hệ bộ phận của tòa nhà. Đây là ontology cho mô hình dữ liệu. | Học cách đặt quan hệ phòng và tài sản rõ ràng. Gói phòng hiện tại đáp ứng phạm vi ánh xạ, chưa cần đưa ontology đầy đủ vào hợp đồng. |
| [CIC Digital Twin Campus](https://github.com/ArchiColab/CIC2026_DigitalTwinCampus) | `services/collector.py` lấy dữ liệu cảm biến định kỳ và có thể chạy độc lập với Blender. | Tách thu nhận quan sát khỏi kết xuất. Nhịp cập nhật tại AIRC phụ thuộc quy trình nhập tay. |
| [CIC Digital Twin Smart Lab](https://github.com/pydeoxy/cic_dt_smartlab) | `mqtt_client.py` dùng topic làm danh tính nguồn tin và chuyển giá trị sang hàm lưu. Mã riêng xử lý actuator. | Áp dụng nguyên tắc giữ định danh và nguồn. Phạm vi AIRC chưa có đường MQTT hoặc điều khiển thiết bị. |
| [DTwin](https://github.com/zencodelab/DTwin) | `apps/ingest/src/fanout.ts` tổ chức đăng ký theo topic và gộp telemetry, có thể bỏ khung telemetry khi chậm. | Với quan sát có lịch sử, cần lưu từng bản hợp lệ trong giao dịch. Viewer nhận thông báo để đọc lại phiên bản hiện hành. |
| [UTAS Smart Building](https://github.com/DavinJ-0316/digitalTwin) | Bản phân phối `dist/index.html` nạp chương trình cảnh Three.js. Mã phân phối đã đóng gói giới hạn khả năng đối chiếu mô-đun. | Dùng cảnh trình duyệt làm một đường tra cứu. Giữ đặc tả ánh xạ độc lập để kiểm chứng danh tính. |
| [Interactive 3D Virtual Museum](https://github.com/nandana-das/virtual_museum_project) | `GuidedTour.js` tách lộ trình khỏi phần hiển thị, `analytics.js` lưu thống kê trên trình duyệt. | Lộ trình có thể bổ sung khi xác minh điểm dừng. Bản ghi theo phiên của AIRC cần đối soát được qua lần tải lại và bản xuất. |
| [VR Dinosaur Museum](https://github.com/code4fukui/vr-dinosaur-museum) | `index.html` dùng A-Frame, tài nguyên GLB và điều khiển dịch chuyển trong cảnh. | Đường vào cảnh cần ngắn và có hướng dẫn. Thử nghiệm AIRC cần xác nhận XR và thiết bị theo các kịch bản riêng. |

Trong các ví dụ đã khảo sát, ontology giải quyết ngữ nghĩa không gian, hệ thống cảm biến giải quyết thu nhận và dự án tham quan tập trung vào cách khám phá cảnh. Phần đề tài cần làm rõ là kết nối định danh của vật trong gói phòng với quan sát nhập tay và các tương tác đã được đồng thuận. So sánh này giới hạn ở các phiên bản mã và bài báo được kiểm tra.

Trong bảo tàng ảo, người xem có thể hỏi một hướng dẫn viên hoặc trao đổi trực tiếp với vật trưng bày. Lopez Garcia và cộng sự [13] so sánh nhân vật hướng dẫn với cách cho vật trưng bày tham gia hội thoại. Khi áp dụng vào P507, điểm khác biệt nằm ở cách xác định chủ thể. Người hướng dẫn cần biết khách muốn tìm ai, trong khi mã vật đã chọn đủ để xác định chủ thể của câu hỏi “Còn bạn thì sao?”. Việc trả lời đúng vì thế phụ thuộc cả vào dữ liệu và thao tác ngay trước câu hỏi.

### 2.5. Điều phối tác tử dựa trên bản sao số

Trong phạm vi đề tài, một thiết kế agentic cần phân giải mục tiêu, sử dụng công cụ có quyền, kiểm phiên bản dữ liệu và đổi bước khi trạng thái thay đổi. Danh tính Room Package, đối tượng và current state là căn cứ cho các bước này. Vai nhận câu hỏi có thể đọc dữ liệu của một đối tượng khác trong scope, còn handoff là bàn giao mục tiêu có giới hạn cho vai thực thi khác. SceneQueryPlanner [14] gợi ý đưa truy vấn không gian vào vòng lập kế hoạch. Với P507, dữ liệu có cấu trúc trong PostgreSQL và gói phòng đủ cho phép thử đầu tiên. LongMemEval [15] gợi ý kiểm truy xuất, cập nhật, từ chối và sai lệch thời gian của ký ức. Khoảng trống của thử nghiệm P507 là giữ đúng chủ thể, phiên bản nguồn và quyền khi thông tin hoặc mục tiêu thay đổi, sau đó đo riêng lợi ích của ký ức tự nguyện khi khách quay lại. Thử nghiệm này cần oracle theo thời điểm và ca quyền bị thu hồi. Cập nhật ký ức và lập kế hoạch lại có thể đổi hành vi mà không huấn luyện lại trọng số. [Đánh giá tài liệu và công cụ](../research/sources.md#đối-chiếu-nguồn-agentic-digital-twins).

Trong cách phân tích kết hợp, luật nhận dạng tên, số thứ tự và điều kiện có thể kiểm tra trực tiếp. Bộ phân tích ngôn ngữ tùy chọn gợi ý một ý định và đoạn văn bản chỉ đối tượng. [JSON Schema và kiểm kiểu nghiêm ngặt](../research/sources.md#bổ-sung-cho-thiết-kế-bộ-phân-tích-cục-bộ--draft-52) giúp loại khóa lạ và giá trị ngoài miền. Một gợi ý đúng kiểu vẫn có thể chỉ sai vật. Bước đối chiếu với danh mục và quan sát hiện hành mới xác định phần có thể trả lời.

#### 2.5.1. Tách hiểu câu hỏi khỏi quyền truy cập

Phân loại năng lực của Burr và cộng sự [16] gợi ý phải nêu rõ tác tử được phép quyết định điều gì. Trong nghiên cứu của Pan và cộng sự [17], các thành phần xử lý chia nhỏ câu hỏi và đối chiếu câu trả lời với dữ liệu đồ thị. P507 chỉ có một phòng với quan hệ đã xác định giữa mã vật, hồ sơ và phiên bản. Vì vậy, hệ thống giữ các quan hệ này trong PostgreSQL và chỉ cho bộ phân tích đề xuất cách hiểu. Khi không có bản ghi đủ quyền, đề xuất ngôn ngữ không thể tạo ra một trạng thái mới.

Nghiên cứu về hướng dẫn viên hội thoại trong bảo tàng [18] ghi nhận khó khăn khi đặt câu hỏi và sự bất tiện khi phải nói ở nơi công cộng. P507 cung cấp câu gợi ý có thể sửa và đường nhập chữ. Bối cảnh thực nghiệm của công trình đó khác phòng P507. Muốn biết lựa chọn này giúp người sử dụng đến mức nào, cần so sánh kết quả làm nhiệm vụ của những người tham gia thực tế.

#### 2.5.2. Từ câu trả lời tới một đề xuất có thể kiểm tra

Theo ba trục của Burr và cộng sự [16], P507 đặt bộ điều phối ở máy chủ, dùng hồ sơ tách theo đối tượng và đọc lại trạng thái khi cần. Tương tác với vật thể thật còn phụ thuộc vào người quan sát. Hồ sơ thay đổi theo phiên bản do người quản lý cập nhật. Bởi vậy 153 hồ sơ mô phỏng chỉ cho biết độ phủ của danh mục, chưa chứng minh có 153 mô hình tự học độc lập.

Pan và cộng sự [17] tách truy vấn, thực thi trên đồ thị và tổng hợp câu trả lời. Với bài toán tìm thiết bị cùng loại trong một phòng, các khóa phòng, phiên bản gói và định danh thiết bị đã đủ để giới hạn tập ứng viên. PostgreSQL cho phép dùng lại ràng buộc và quyền đọc hiện có. Chi phí của lựa chọn này là chưa có đồ thị đường đi giữa các phòng. Chức năng hướng nhìn chỉ xoay camera. Không suy ra một tuyến đi an toàn từ tọa độ đích.

Pang và cộng sự [19] nghiên cứu khả năng dựng lại quyết định từ đường đi và bằng chứng. Roy [21] xét sự cố theo quan hệ phụ thuộc. Guiffo Kaigom [22] tách diễn giải ngữ cảnh, xây dựng quyết định và quyền thực hiện. Áp dụng vào P507, khi máy 02 ngoại tuyến và máy 01 còn dùng được, kết luận phụ thuộc vào cả hai máy. Nếu mã 02 chuyển sang một vật khác sau khi trả lời, kiểm tra riêng máy 01 sẽ bỏ sót thay đổi. Thiết kế yêu cầu đối chiếu các ánh xạ tham gia cùng hồ sơ và phiên bản quan sát khi khách xác nhận. Một thay đổi ngoài tập phụ thuộc không nên làm mất đề xuất. Vé ngắn hạn trong tiến trình chỉ phục vụ xác nhận, chưa đủ để phát lại toàn bộ quyết định sau khi máy chủ khởi động lại.

Eclipse Ditto [23] phân biệt trạng thái lưu ở máy chủ với thông điệp trực tiếp tới thiết bị. Vì P507 nhập thủ công, thao tác cập nhật gần nhất cho biết thời điểm có bản ghi. Không thể dùng thời điểm này để khẳng định thiết bị đang chạy. Tra cứu có thể dẫn tới xem hoặc hỏi tiếp, không cấp quyền điều khiển thiết bị.

#### 2.5.3. Đúng vai, đúng dữ kiện và đúng hành động

Kim và cộng sự [20] quan sát đối thoại trong VR với 42 người và phát hiện những phát biểu thiếu căn cứ dù nhân vật vẫn giữ đúng vai. Với P507, việc giảng viên nói đúng phong cách không đủ xác minh thông tin cá nhân. Hồ sơ giảng viên là mô phỏng. Khi chấm, cần kiểm tra riêng người nhận câu hỏi, nguồn của từng câu trả lời và đối tượng cuối cùng được chọn. Từ cách τ²-bench [24] tách kết quả môi trường và nội dung trao đổi, một ca P507 có thể chấp nhận nhiều diễn đạt nếu cùng chỉ đúng vật và không thực hiện hành động ngoài yêu cầu. Thử nghiệm được thiết kế cho giao diện chỉ đọc, chưa sử dụng bộ dữ liệu hay thang điểm của τ²-bench.

### 2.6. Tiêu chí rút ra cho đề tài

Đơn vị đối chiếu phù hợp với MT1 là bộ gồm phòng, vật, loại trạng thái, phiên bản và nguồn. Với MT2, đơn vị là lượt tác vụ trên một cấu hình thiết bị. Với MT3, đơn vị là sự kiện kỳ vọng gắn đúng lượt ghé. Ba mẫu số khác nhau giải thích vì sao một lần chạy trình duyệt có thể xác nhận thao tác mở bảng, nhưng chưa chứng minh người dùng đọc đúng thông tin hoặc thiết bị ngoài thực địa có trạng thái như hiển thị.

## Chương 3. Phân tích, thiết kế và triển khai

### 3.1. Yêu cầu hệ thống

Yêu cầu chức năng bao gồm chọn phòng và kiểm tra gói, điều hướng, tra cứu đối tượng, đọc thông tin công khai, cập nhật quan sát theo quyền, lưu phiên theo đồng thuận và xuất báo cáo. Yêu cầu dữ liệu quy định mỗi sự kiện đối tượng phải gắn với vật thuộc đúng revision của lượt ghé. Yêu cầu phi chức năng gồm khả năng mở rộng bằng Room Package, bảo vệ hồ sơ riêng, xử lý mất kết nối và các phép đo MT1–MT3. [D02](../requirements/D02-SRS.md) liên kết yêu cầu với đặc tả sử dụng, còn phương pháp và ngưỡng đo được giữ tại [hồ sơ KPI](../02-requirements-kpi.md).

#### 3.1.1. Yêu cầu chức năng theo hành trình

| Tác nhân và mục đích | Điều kiện thành công | Ngoại lệ cần quan sát |
|---|---|---|
| Khách tìm vật, hỏi và xác nhận hướng nhìn | Mã trên thẻ khớp đích, có căn cứ khi so sánh, khách quyết định bước tiếp | Thiếu vị trí, mơ hồ hoặc đổi nguồn thì không xoay tới đích cũ |
| Quản trị viên cập nhật quan sát | Đọc lại đúng phiên bản và đúng phòng theo quyền | Xung đột buộc đọc lại, không ghi đè im lặng |
| Khách đồng thuận và người quản lý đối soát | Phiên Product và bản xuất khớp từng mã sự kiện | Không ghi ngoài phạm vi đồng thuận, tải lại không nhân đôi |

#### 3.1.2. Yêu cầu phi chức năng và phép đo

Đo MT1-04 từ nguồn tới khung hình, giữ mọi mẫu hợp lệ trong giới hạn 5 giây. Đo MT2-03 trên tải đại diện từ ba phòng và hai mươi vật với ngưỡng 30 FPS. MT2-04 cần kính đã chọn ở mục tiêu 72 FPS. MT2-05 yêu cầu ít nhất 15 người đồng thuận và 90% lượt giao thành công. MT3-03 đối chiếu ít nhất 99% sự kiện theo tập ID độc lập, MT3-04 đối soát ít nhất 50 phiên mẫu. Phụ lục C chỉ dùng thử hành trình. Chương 4 tách riêng các phép đo xử lý câu hỏi khỏi các chỉ tiêu trên.

### 3.2. Phân tích và thiết kế

#### 3.2.1. Tác nhân và vòng đời lượt ghé

Khách tham quan mở cảnh và đọc thông tin công khai. Quản trị viên có quyền đối chiếu dữ liệu, ghi quan sát hoặc đọc báo cáo theo nhiệm vụ. Người bảo trì đăng ký gói phòng và kiểm tra môi trường trước khi đưa bản dựng vào sử dụng. Khi khách đồng ý lưu vết, hệ thống tạo một lượt ghé đầu. Chuyển phòng đóng lượt cũ và mở lượt mới trong cùng phiên. Tải lại đọc ngữ cảnh còn quyền. Khi ghi sự kiện kết thúc, thời điểm đóng phiên và lượt hiện hành trùng nhau. [D03](../analysis/D03-USE-CASES.md) mô tả riêng ba nhánh để kiểm thử vòng đời.

Biểu đồ [khách tham quan](../design/DIAGRAMS.md#dia-04--use-case-khách-tham-quan) và [quản trị](../design/DIAGRAMS.md#dia-06--use-case-admin) giữ ranh giới tác nhân. Ca trọng tâm là xem đúng vật (UC-03), ghi quan sát theo phiên bản (UC-10), ghi phiên Product (UC-16) và xuất báo cáo (UC-18). Ví dụ, UC-16 bắt đầu khi khách đang ở phòng hợp lệ và đồng ý ghi. Hệ thống kiểm quyền, tạo phiên/lượt ghé và trả trạng thái cho panel. Khách có thể tiếp tục tham quan nếu từ chối. Khi mất mạng, chỉ các thao tác có mã còn trong hàng chờ mới có thể được gửi lại. Khi phiên kết thúc, máy chủ đóng lượt ghé hiện hành và trả xác nhận. Điều kiện trước/sau và ngoại lệ của từng ca nằm ở [D03](../analysis/D03-USE-CASES.md), kết quả kiểm ở [D08](../testing/D08-TEST-RTM.md).

#### 3.2.2. Mô hình dữ liệu và ý nghĩa của khóa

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

Hình 1. Hai đường dẫn đến một lần chọn vật. Đường qua gói phòng xác định vật được hiển thị. Đường qua phiên xác định lần ghé đã phát sinh hành động.

Với P507-AC-01, cặp room_id và revision chọn đúng bộ ánh xạ trong room_package_objects. Từ `logical_id` tra được `room_package_objects.object_id`, UUID của đối tượng trong Catalog. Đầu vào Product dùng `object_id` và lưu UUID vào `visitor_events.catalog_object_id`. Cột `visitor_events.object_id` dạng chuỗi dành cho luồng legacy. Nếu hai phiên bản mô hình cùng thể hiện một điều hòa đã được xác minh, giữ UUID cho phép nối các lần quan sát. Nếu thiết bị được thay thế, việc dùng lại logical ID trên cảnh không đủ chứng minh đó vẫn là tài sản cũ. Cần quyết định kiểm kê trước khi liên kết.

Dòng nghiệp vụ có một chiều thời gian khác. current_states lưu giá trị đang được công bố cho một đối tượng hoặc phòng theo loại và phạm vi quyền. state_history lưu các lần thay đổi theo phiên bản. admin_audit bổ sung người thao tác và nguồn, còn outbox phục vụ truyền thay đổi. Phiên bản gói mô hình, phiên bản trạng thái và thứ tự sự kiện tham quan là ba đại lượng khác nhau. Ví dụ sửa tình trạng điều hòa từ v1 lên v2 không tạo một gói hình học mới và cũng không chứng minh có thêm một lượt xem.

#### 3.2.3. Ca sử dụng tổng quát và luồng hỏi theo đối tượng

[Danh sách ca sử dụng](../analysis/D03-USE-CASES.md) chia công việc giữa khách, quản trị viên và người bảo trì. Khách mở phòng và chọn vật (UC-01/03/06), có thể hỏi theo đối tượng (UC-22) và quản lý phiên tự nguyện (UC-16). Quản trị viên kiểm tra quan sát, lịch sử (UC-08/10/11), hồ sơ (UC-23) và báo cáo (UC-18). Các vai ảo là thành phần nội bộ. Khách là người quyết định chuyển hội thoại.

#### 3.2.4. Đặc tả UC-22

**Mục đích và điều kiện đầu.** Khách cần tìm một điều hòa đang sẵn sàng trong P507 nhưng muốn bỏ qua AC-01. Phòng đã tải đúng phiên bản, thử nghiệm hội thoại đã bật, bảng hỏi có Guide công khai. Trong ca đối chứng, cả hai máy đều sẵn sàng. Khách có thể nhập chữ dù chưa đồng ý dùng micro hay ghi chỉ số.

| Bước theo DIA-46 | Thao tác và xử lý | Dấu hiệu kiểm tra |
| --- | --- | --- |
| 1 | Khách chọn Guide, nhập “Tìm điều hòa đang sẵn sàng, tránh điều hòa 01” và gửi. | Bảng hỏi hiện “Đang tra cứu”. |
| 2 | Máy chủ kiểm quyền truy cập cục bộ. Câu này có điều kiện loại trừ nên đi theo luật. | Dù bật phân tích, không gọi model cho câu này. |
| 3 | Máy chủ đọc lại phòng, phiên bản gói và danh mục công khai. | Guide phải còn hiện diện và vật phải thuộc đúng phòng. |
| 4 | Bộ định tuyến tách điều kiện sẵn sàng và loại AC-01 khỏi tập ứng viên. | AC-01 không được trở thành đích khi lập lại kế hoạch. |
| 5 | Bộ lập kế hoạch đọc trạng thái AC-02 và xác nhận lại trước khi đề xuất. | Quan sát và phiên bản còn khớp. |
| 6 | API trả nội dung có nguồn và mã đích. | Khách đọc được AC-02 và căn cứ của đề xuất. |
| 7 | Khách chọn nhìn tới vật, hỏi tiếp hoặc dừng. | Camera và vai chỉ thay đổi khi khách chọn thao tác tương ứng. |

**Điều kiện sau.** Lượt hỏi giữ nguyên trạng thái, lịch sử và hàng đợi thông báo. Khi có phiên hợp lệ và đồng thuận đo riêng, hệ thống có thể ghi chỉ số của vai nhận. Nếu bước 5 phát hiện AC-02 chuyển sang bảo trì, khách nhận thông báo không còn máy phù hợp và không có nút dẫn tới AC-01. Xem [đối chứng hai kết nối](../testing/D08-TEST-RTM.md#review-240087f).

##### Đối chiếu UC-16 và UC-18 khi người vận hành không tìm thấy phiên

| Thời điểm | Điều kiện và hành động | Dấu hiệu phân biệt lỗi |
|---|---|---|
| Khách mở phòng | Khách có thể tham quan khi chưa tham gia lưu vết. | Mở URL thành công không chứng minh đã tạo phiên. |
| Khách bắt đầu lưu vết | Hệ thống cần phiên Product hợp lệ và ngữ cảnh phòng khớp. | Đối chiếu mã lượt ghé và mã phiên. Không dùng chỉ số hội thoại để suy ra đồng thuận lưu phiên. |
| Người quản lý xem danh sách | Chọn Phiên và Báo cáo, ngày theo UTC, đúng phòng và trạng thái. | Loại trừ ngày cuối khoảng, lọc sai phòng và dữ liệu M4 trước khi kết luận mất phiên. |
| Xuất bản đối soát | Chọn phạm vi thời gian, phòng và mức chi tiết. | Trạng thái chỉ áp dụng cho danh sách. Từ chối thao tác xuất khi bộ lọc trên màn hình chưa tương thích. |

### 3.2.5. Lớp và dữ liệu liên quan

Ở bước 3, `RoomPackageObject` nối mã logic với UUID theo phòng và revision. `Agent` cung cấp tri thức, phiên bản và quyền. Ở bước 5, `CurrentState` cung cấp quan sát, `Observation` giữ giá trị và phiên bản trong lượt đọc. `Turn` tổng hợp phản hồi trong bộ nhớ. Chỉ số được phép ghi vào `AgentInteraction` theo vai nhận và điều kiện đồng thuận riêng. [D05](../design/D05-DATABASE.md) mô tả quan hệ lưu bền.

#### 3.2.6. Trình tự và ngoại lệ

Các số trên ứng với [DIA-46](../design/DIAGRAMS.md#dia-46--lượt-hỏi-p507). Lỗi bước 2 chuyển về luật. Thiếu vai ở bước 3 kết thúc với 404. Tại bước 4, yêu cầu ghi bị từ chối và tên nhóm chưa đủ rõ dẫn đến hỏi lại. Nếu quan sát đổi ở bước 5, hệ thống giữ điều kiện cũ để chọn lại. Hết ngân sách thì không đề xuất đích. Khách có thể dừng sau bước 6.

### 3.3. Kiến trúc và triển khai

#### 3.3.1. Kiến trúc tổng thể và phân quyền

Trong pilot UC-22, khách gửi chữ tới API của phòng. Guide tiếp nhận câu hỏi và có thể đọc trạng thái thiết bị công khai. Thiết bị là chủ thể của quan sát, còn máy chủ thực hiện tra cứu. Đề nghị chuyển vai chỉ có hiệu lực cho lượt tiếp theo khi khách chấp thuận. Quyền đọc, quyền cập nhật của Admin và đồng thuận ghi chỉ số được kiểm tra riêng theo [D06](../design/D06-INTERFACES.md).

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

Hình 2. Đường đọc theo quyền. Mũi tên từ gói phòng chỉ quan hệ ánh xạ hình học. Guest không đăng ký kênh Admin.

#### 3.3.2. Tổ chức mã nguồn và dữ liệu P507

Có thể lần theo cùng một vật từ khi người vận hành ghi quan sát đến lúc khách mở thông tin. Bảng dưới chỉ ra nơi kiểm tra nếu hai màn hình cho kết quả khác nhau. Đường dẫn web tính từ `apps/web/src`, đường dẫn API từ `apps/api/app/modules`. Mốc mã nguồn là [e093009](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/tree/e0930093eb7c8e0b2b89c3da2322df1f5519dd18/apps).

| Điểm kiểm tra | Tệp và hàm | Dữ liệu đi qua |
| --- | --- | --- |
| Ghi quan sát | `state/service.py` · `change_state` | So `expected_version` với bản hiện hành. Giao dịch bao gồm `CurrentState`, `StateHistory` và `Outbox`. |
| Nhận đúng vật | `features/p507/catalogMetadata.ts` · `describeLogicalId`, `features/p507/adminViewerAdapter.ts` · `buildAdminViewerProjection` | Mã logic nối với UUID. Tên do Admin đặt có thể khác nhãn mặc định. Đổi tên trong danh mục không tự tạo bí danh công khai. |
| Gửi và nhận | `pages/ViewerPage.tsx`, `features/agents/AgentPanel.tsx` · `send`, `features/agents/contract.ts` · `ask` | Vai nhận và câu hỏi đi cùng lựa chọn đo. Khi phiên hoặc phiên bản gói đổi, `agentConversationKey` thay đổi và bảng hỏi cũ bị tháo khỏi giao diện. |
| Chọn đích | `agents.py` · `answer_question`, `agent_routing.py` · `journey_constraints`, `agent_planner.py` · `plan_journey` | Lọc hồ sơ công khai, giải điều kiện và kiểm lại quan sát. Gợi ý từ `agent_provider.py` không được chỉ định UUID. |
| Theo dõi lượt ghé nếu được phép | `features/visitor/useProductVisitor.ts`, `product_visitor.py` · `ingest`, `product_reports.py` · `export_report` | Phiên, lượt ghé và sự kiện có mã riêng. Một lượt hỏi không tự chứng minh khách đã mở thông tin của vật. |

Sáu thành phần dưới đây phân biệt dữ liệu mô hình với dữ liệu phát sinh khi sử dụng.

| Thành phần | Biểu diễn trong hệ thống | Kiểm tra cần thiết |
|---|---|---|
| Thực thể tham chiếu | Phòng P507 và từng tài sản dự kiến kiểm kê | Biên bản, quyền, mã trên vật |
| Danh tính | UUID phòng, UUID Catalog, logical ID trong gói | Đối chiếu hai chiều và phát hiện mâu thuẫn |
| Biểu diễn số | R5 Compact 7,26 × 10,76 × 3,50 m, 150 ID đã đặt, hai UNPLACED | Kiểm digest và đo sai lệch vị trí thực |
| Quan sát | Lịch phòng, tình trạng thiết bị, thông tin trưng bày | Ghi nguồn, người nhập, thời điểm quan sát, quyền sử dụng |
| Cập nhật | Current, history, audit và outbox | Kiểm phiên bản, giao dịch và khả năng đọc lại |
| Khai thác | Tra cứu trong cảnh và tham quan Web3D, AR, VR theo khả năng thiết bị | Kiểm quyền, chọn đúng vật và phục hồi |

Kích thước nêu trên thuộc mô phỏng [6]. Để bổ sung phòng, cần hồ sơ nguồn và quyền, UUID riêng, gói có phiên bản, ánh xạ Catalog, tài nguyên có checksum và adapter phù hợp. Sau khi kiểm registry, thử mở tuyến mới, chuyển ngược và xác nhận giải phóng tài nguyên. Không suy từ việc registry nhận fixture rằng quy trình quản trị nhiều phòng đã sẵn sàng.

#### 3.3.3. Luồng xử lý từ quan sát đến câu trả lời

Theo [DIA-46](../design/DIAGRAMS.md#dia-46--lượt-hỏi-p507), khi nhận chữ ở bước 1, `answer_question` kiểm truy cập local và dùng `parser_skip_reason` ở bước 2 trước khi mở kết nối. Từ bước 3, `scope` và `public` giới hạn phòng, revision và hồ sơ. Ở bước 4–5, `journey_constraints` loại AC-01 trước khi `plan_journey` đọc trạng thái. Nếu Admin vừa chuyển AC-02 sang bảo trì, lần đọc lại thấy version mới. Khi không còn ứng viên, bước 6 trả lý do và để trống `target_id`. Vì vậy ở bước 7 khách không thấy đề nghị hướng tới máy đã loại. [TC-18](../testing/D08-TEST-RTM.md#review-240087f) kiểm trường hợp này bằng hai kết nối.

Người vận hành nhập theo thay đổi được biết. Thời điểm quan sát có múi giờ riêng và có thể sớm hơn thời điểm hệ thống ghi. Nhãn OWNER_ENTERED / PENDING_VERIFICATION biểu thị tình trạng chờ xác minh. SYNTHETIC_TEST / NOT_AIRC dành cho kiểm thử. Với nguồn không rõ, giao diện phải giữ trạng thái chưa rõ. Hiện chưa có chu kỳ lấy mẫu bảo đảm, SLA hoặc ước lượng sai số so với hiện trường.

Trong FastAPI, lớp nghiệp vụ kiểm tra đích và phiên bản mong đợi. Hai người cùng sửa từ một phiên bản không được âm thầm ghi đè nhau. Khi gặp 409, cần đọc lại bản mới, so sánh nội dung rồi mới quyết định gửi lại. Lịch sử giữ các phiên bản, audit giải thích tác nhân và nguồn. Dịch vụ đọc cursor đã commit và gửi admin.invalidate qua /ws/v1/admin/p507. Client tải lại GET /api/v1/admin/p507. Sequence của thông báo không thay cho phiên bản từng tài sản.

Viewer dùng chung cảnh và chiếu dữ liệu Admin qua adapter. Khi UUID khớp nhưng logical ID mâu thuẫn, tên và liên kết chọn ngược cũng bị loại. Khi socket đóng, ứng dụng kiểm tra phiên. Nếu một lần đọc được xác thực đã thành công sau reconnect, phản hồi kiểm tra cũ không còn đại diện cho phiên đang hiển thị. Bộ đếm trong adminP507Sync phân biệt các lần kiểm tra. Phản hồi 401 hiện hành vẫn xóa dữ liệu riêng. Kiểm thử hai tab cần đối chiếu thêm vị trí camera và lựa chọn qua mỗi lần đồng bộ.

#### 3.3.4. Lưu vết và vận hành

Chọn một vật có thể tạo sự kiện tham quan. Sự kiện mang danh tính phiên, sự kiện, đích và thời gian. Việc chọn không ghi phiên bản trạng thái tài sản. Ngược lại, một lần sửa thông tin thiết bị không được tính vào lượt xem. Hàng đợi giữ các ID chưa được xác nhận để gửi lại khi mạng phục hồi. Khi không biết yêu cầu trước đã được ghi hay chưa, gửi lại cùng ID cho phép đối chiếu trùng lặp. Cần kiểm thêm trường hợp cùng ID nhưng khác nội dung.

Câu hỏi và phản hồi phụ thuộc khả năng được máy chủ cho phép. Báo cáo phải kiểm tra scope, nhãn và quyền trước khi xuất. Với dữ liệu người thật, cần xác nhận đồng thuận, lưu giữ, rút lại và đối tượng được đọc. Theo D09, thử migration, ghi và khôi phục chỉ trên cơ sở dữ liệu dùng một lần đã xác minh danh tính. Tài khoản, chứng thực phiên, ảnh gốc và bản sao dữ liệu riêng nằm ngoài Git.

#### 3.3.5. Từ yêu cầu đến một hành trình có thể kiểm tra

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
| FR-21/22, NFR-07 · UC-22/23 | Scope công khai, vai tiếp nhận và vật được hỏi, nguồn/version và quyền đo. DIA-19 diễn tả chọn vật, DIA-46 diễn tả lượt hỏi, DIA-40 nối hồ sơ với lịch sử. | Mơ hồ, đích không công khai hoặc UNPLACED, phản hồi qua phiên và provider fallback | `ViewerPage.tsx` → `AgentPanel.tsx` → `agents.py` → `agent_models.py`. TC-18–20 ở D08, fixture v1 và ca F02 đã tái hiện. |

Hai yêu cầu dữ liệu ràng buộc các ca sử dụng trên. DR-01 giữ 121 mã đã có và bổ sung 29 mã của R5. DR-02 yêu cầu đối chiếu trạng thái, lịch sử và dữ liệu thông báo của cùng lần ghi. NFR-01 dẫn đến phép thử bàn phím và tiêu điểm. NFR-02 và NFR-06 đòi hỏi kiểm tra phạm vi vận hành và tính toàn vẹn gói. Khả năng mở rộng theo NFR-03 cần phòng thực. NFR-04 dẫn tới protocol MT1–MT3, còn NFR-05 yêu cầu kiểm tra khả năng thiết bị và cung cấp đường tiếp tục khi không mở được XR.

#### 3.3.6. Trách nhiệm kiến trúc và các điểm kiểm soát

[D04](../design/D04-SDD.md) tách bộ hiển thị khỏi cách đọc dữ liệu. Adapter của phòng biết tài nguyên, danh sách logical ID và cách tương tác với từng loại vật. ViewerPage giữ góc nhìn thông qua runtime, cùng lựa chọn và bố cục. AdminPage cung cấp phép chiếu riêng cho người quản lý. Khi lịch thay đổi, việc dựng lại toàn bộ Canvas sẽ làm mất điểm nhìn của người đang đối chiếu. Thay phần dữ liệu đầu vào cho bảng thông tin cho phép giữ nguyên cảnh. Vì vậy kiểm thử so sánh cả mã vật lẫn tư thế camera.

FastAPI tổ chức các mô-đun Catalog, trạng thái, phiên và báo cáo trong một ứng dụng triển khai chung. Kiến trúc này phù hợp với quy mô trình diễn cục bộ vì nghiệp vụ ghi và lịch sử có thể dùng cùng giao dịch PostgreSQL, tránh phụ thuộc vào nhiều dịch vụ khi chạy lại. Đổi lại, các mô-đun cùng chia sẻ tài nguyên tiến trình. Phép thử hai tab chưa xác định được tải đồng thời tối đa.

Tại ranh giới API, máy chủ xác thực phiên và giới hạn truy vấn theo đối tượng được phép đọc. Việc ẩn nút trên giao diện chỉ giúp người dùng hiểu thao tác khả dụng. Để kiểm cách ly thực sự, phải gọi trực tiếp API Admin từ ngữ cảnh chưa đăng nhập rồi kiểm tra dữ liệu công khai. Khi Product Visitor được bật, cùng một trình duyệt có thể lưu bằng chứng phiên tham quan và đăng nhập Admin. Nhánh quản trị phải ngăn việc ghi nhận hành động vận hành thành hoạt động của khách.

Ở lớp dữ liệu, một yêu cầu chỉnh sửa chuyển qua kiểm quyền, xác thực đích, kiểm phiên bản rồi mới ghi. Nếu thất bại, rollback phải bảo toàn cả trạng thái lẫn dấu thông báo. Dùng WebSocket như tín hiệu đọc lại giúp trình duyệt không phải tái tạo trạng thái bằng cách phát lại toàn bộ thay đổi sau khoảng mất mạng. Chi phí là truy vấn snapshot bổ sung. Khi hai yêu cầu chồng nhau, kết quả cũ bị loại để tránh đưa giao diện về phiên bản trước.

#### 3.3.7. Quy trình từ mô hình đến đối tượng chọn được

1. **Đối chiếu thực thể.** Ghi mã tham chiếu phòng, vật, vị trí và căn cứ được sử dụng theo [D01](../analysis/D01-SURVEY.md). Với R5 hiện tại, ghi rõ nguồn mô phỏng. Không gán kết quả kiểm kê thật cho các mục chưa xác nhận.
2. **Chuẩn bị gói.** Dùng [descriptor R5](../m6/p507-r5-room-package.json) để xác định phòng, revision, tuyến, manifest và Catalog. Giữ checksum đã chốt. Trong roomAsset.ts, trình duyệt kiểm tra tài nguyên cùng nguồn trước khi gọi GLTFLoader. Bộ nạp P507 tại runtime/p507/load.ts biến đổi tọa độ đỉnh về hệ tọa độ chung, loại giá trị không hữu hạn và đối chiếu biên với manifest. Các mesh cùng đại diện một thiết bị phải dẫn đến cùng logical ID. Hai ghế UNPLACED không tạo thêm vị trí chọn trong cảnh.
3. **Đăng ký và kích hoạt.** Kiểm gói bằng registry rồi đối chiếu kết quả với Room Context. Trên DB thử đã qua guard, phân biệt đăng ký một revision với chọn revision hoạt động. Giữ revision cũ cho lượt ghé đã ghi. Các bước vận hành và khôi phục theo [D09](../deployment/D09-OPERATIONS.md).
4. **Đối soát ở trình duyệt.** Với Public, kiểm phòng, nguồn mô phỏng, tập UUID, kiểu và căn cứ revision. Với Admin, ghép snapshot bằng UUID đã biết. Nếu hồ sơ có tên giống vật nhưng chưa có ánh xạ, cho phép tìm hồ sơ mà không tự lấy vị trí trên cảnh. Nếu logical ID mâu thuẫn với UUID, loại nhãn và đường chọn ngược của hồ sơ đó.
5. **Kiểm vòng đời.** Mở đúng phòng, chọn từ hai đường, chuyển phòng rồi trở lại. Khi giải mã hoàn tất sau lúc rời phòng, giải phóng tài nguyên cũ. Kiểm tải lỗi độc lập với tình trạng kết nối dữ liệu. Một lần lỗi tài nguyên không cho phép suy ra thiết bị vật lý đã hỏng.

#### 3.3.8. Hai tình huống cạnh tranh ở bảng thông tin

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

#### 3.3.9. Diễn giải các sự kiện trải nghiệm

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

#### 3.3.10. Hội thoại theo đối tượng trong P507

Trong bản thử nghiệm, 150 mã của gói R5 được liên kết với 150 định danh đối tượng. Phòng, hướng dẫn viên và giảng viên ảo có ba hồ sơ bổ sung. Một hồ sơ gắn với phòng, phiên bản gói và mã agent. Hai mã ghế UNPLACED thuộc inventory lịch sử và nằm ngoài 150 ánh xạ của Sidecar R5. Tổng 153 hồ sơ gồm 150 hồ sơ vật, một phòng và hai nhân vật. Phép đếm này xác nhận định danh trong fixture, chưa xác nhận số thiết bị thật hay tác tử tự chủ.

Khi khách chọn vật, trình duyệt giữ lịch sử riêng theo mã và hủy yêu cầu cũ lúc chuyển vật. Khách có thể nhập chữ, sửa bản chép trước khi gửi hoặc chọn Nói trực tiếp. Với cách thứ ba, khách đồng ý cho trình duyệt nhận dạng tiếng Việt và bấm mic mỗi lượt. Khi kết thúc thu, hệ thống chỉ gửi câu đã nhận dạng xong. Việc đồng ý dùng mic độc lập với việc ghi chỉ số. Máy chủ lọc hồ sơ đang bật và được công khai. Với câu hỏi về tình trạng, hệ thống đọc quan sát công khai của đúng vật. Với câu hỏi về hồ sơ, hệ thống truy xuất nội dung đã biên tập. Nếu nhiều máy cùng khớp tên, khách cần chỉ rõ mã.

Khi khách hỏi hướng dẫn viên “Điều hòa 01 có đang hoạt động không?”, người tiếp nhận là hướng dẫn viên, còn bản ghi cần đọc thuộc điều hòa 01. Tách hai vai trò này giúp tránh trả vị trí thay cho tình trạng. Nếu chỉ hỏi “điều hòa” và có nhiều máy, khách cần chọn máy trước. Mã không có trong danh mục công khai không được thay bằng mã gần nhất. Tình trạng sẵn sàng phục vụ không cho biết thiết bị có đang bật điện.

Trong luồng này, trình duyệt gửi mã tác tử và câu hỏi qua hàm `ask`. Máy chủ giới hạn danh mục ở các hồ sơ công khai của phiên bản phòng đang mở. Ở baseline `a47a60c`, hàm `references` nhận diện đối tượng trước khi `resolve` phân biệt vị trí và trạng thái. Pilot Gói 2 thay quyết định đích bằng `reference_candidates`. Ví dụ, khi người quản trị thay đổi trạng thái của máy thứ nhất, câu trả lời về máy thứ hai phải giữ nguyên. Có thể kiểm tra điều kiện này bằng cách đối chiếu tên thiết bị và phiên bản quan sát trước và sau khi cập nhật.

Điểm vào UC-22 là `AgentPanel` trong `ViewerPage.tsx`. Trong thành phần `Conversation`, hàm `record()` nhận kết quả từ trình duyệt. `voiceTranscript` tách văn bản tạm và văn bản cuối. Khi kết thúc nhận dạng, `finishVoice` xử lý lệnh tại Viewer hoặc chuyển câu hỏi trực tiếp sang `send()`. Với nhập chữ và sửa bản chép, khách bấm Gửi. Hàm `send()` gọi `ask` trong `contract.ts` và hiển thị phản hồi nếu lượt chưa bị hủy. `agents.answer_question` đọc `Agent` công khai theo phòng và revision, đối chiếu `RoomPackageObject` để xác định đích trong cảnh. `answer_turn` kiểm tra yêu cầu ghi và chia các bước có chỉ dấu tường minh. `reference_candidates` xét alias, logical ID và hồ sơ hiện hành. Với tìm kiếm theo tình trạng, `plan_journey` lọc loại trừ rồi đọc trạng thái bằng `RoomTools.observations`. Với câu đọc trực tiếp, `single_turn` đọc `CurrentState` qua `read_observation` cho chủ thể duy nhất có quyền và chuyển bằng chứng vào `resolve_subject`. Nếu thiếu một phần, kết quả nêu phần thiếu và để trống đích. Chuyển vai dùng cùng đích logic, được xác nhận qua nút hỏi tiếp hoặc câu lệnh “Hỏi tiếp đối tượng này”. Khi có giọng Việt cục bộ, `speak()` phát lời đáp. `agent-motion` báo pha nghe, tra cứu và phát cho nhân vật. Phụ đề và nguồn vẫn hiện khi không có giọng đọc. `version` nhận diện vai tiếp nhận, `source` ghi nguồn đã dùng. Khi có đích, khách chủ động hướng camera. Chỉ lượt có đồng thuận đo và phiên Product hợp lệ mới ghi `agent_interactions`. [DIA-46](../design/DIAGRAMS.md#dia-46--lượt-hỏi-p507) · [Oracle UC-22](../testing/D08-TEST-RTM.md#oracle-phát-triển-uc-22--hoàn-thiện-gói-2).

Trong ví dụ chạy tay, hai điều hòa cùng sẵn sàng và khách nói “Tìm điều hòa sẵn sàng, đừng chọn điều hòa 01”. Bộ định tuyến chuyển AC-01 vào tập loại trừ, giữ ứng viên AC-02 và đọc tình trạng cùng version. Nếu AC-02 thay đổi giữa hai lần đọc, planner dùng cùng điều kiện trên lượt lập lại. Khi AC-02 đang bảo trì, kết quả là không còn thiết bị phù hợp. Hồ sơ, lịch và tình trạng lấy từ dữ liệu synthetic cập nhật bằng Admin. Tình trạng này không đo nguồn điện hay trạng thái IoT.

| Mục tiêu liên quan | Yêu cầu và ca sử dụng | Thiết kế, dữ liệu và mã | Giao diện và kiểm chứng |
| --- | --- | --- | --- |
| MT1 | FR-21, UC-22 | DIA-34 và DIA-46. `RoomPackageObject` + `Agent`, `room_mapping`, `effective_profile`, `reference_candidates`. | Tên, mã và nguồn trong Agent Panel. V3-CAT, V3-REF. Độ khớp vật lý chờ kiểm R5 trên máy có tài sản. |
| MT2 | FR-21/NFR-07, UC-22 | DIA-46. `answer_turn`, `plan_journey`, `CurrentState`, `target_id`. | Hỏi tiếp và hướng nhìn được khách xác nhận. V3-CTX, V3-STEP, V3-HAND, V3-UI. |
| MT3 | FR-22/NFR-07, UC-23 | `AgentInteraction` theo receiver/version và đồng thuận Product. `management` tổng hợp phép đo agent. | Admin xem số lượt, lỗi và timeout. Ca quyền đo, kết thúc phiên và đọc lại trong `test_agents.py`. Các KPI chính thức theo mục 4.3. |

**Từ nhãn đến đích.** Đầu vào của `reference_candidates` là câu hỏi, danh mục đã lọc và vai hiện tại nếu có. Hàm xử lý mã logic rồi đối chiếu chuỗi từ đã chuẩn hóa với nhãn, ưu tiên cụm dài tại cùng vị trí. Đoạn rút gọn sau giữ nguyên điều kiện dừng của hàm.

```python
for match in FULL_NAME.finditer(q):
    key = LABEL_IDS[match.group()]
    if key not in directory or key in UNPLACED:
        return None
    hits[key] = directory[key]
```

Với “Giỏ đựng trên kệ tiện ích”, khóa là `P507-SHELF-BASKET-01`. Các từ trong cụm đã khớp được thay bằng dấu giữ chỗ trước khi xét bí danh, nên “kệ tiện ích” không tạo thêm ứng viên. Nếu khách nêu riêng vật thứ hai, phần còn lại vẫn được xét. Khi giỏ bị ẩn, hàm trả `None`. Danh sách rỗng có nghĩa khác, câu không có đề cập được nhận diện. Hệ thống kiểm placement trước khi đề xuất hướng nhìn.

**Phân tích tùy chọn.** Trong `answer_question`, chỉ khi đã bật và cấu hình loopback, câu đọc đơn còn cần gợi ý mới được chuyển cho `propose` một lần trước khi mở kết nối CSDL. `Hint` nhận hai trường `intent` và `mention`. `ground_hint` giữ các ý định đã rõ và chỉ dùng gợi ý ngầm khi cùng một chủ thể và ngữ cảnh hỗ trợ. Ví dụ với “AC 02 giờ ra sao?”, gợi ý trạng thái chỉ giúp xác định thao tác đọc. Giá trị “ngoại tuyến” phải đến từ quan sát. Cả hai đường dùng cùng `answer_turn`, không cấp quyền ghi hoặc tự dịch chuyển camera.

Sau khi khách bật tùy chọn ghi nhớ, Guide có thể hiểu “Nó ở đâu?” dựa trên đích vừa xác định. Hàm `followUp` chỉ thay các câu nguyên mẫu bằng câu có mã đối tượng cụ thể. Hệ thống gửi lại câu đã làm rõ để máy chủ kiểm quyền và đọc trạng thái hiện tại. Sau năm phút, khi khách bấm Quên hoặc đổi vai, mã tham chiếu hết hiệu lực. Lịch sử hiển thị tách biệt với ngữ cảnh dùng để hỏi tiếp.

Hàm `roleSummary` nhóm các lượt đã đồng ý đo và được ghi thành công theo vai tiếp nhận và phiên bản. Một lượt có thể trả lời đúng bằng luật khi bộ phân tích quá hạn. Vì thế bảng tách số lượt có câu trả lời khỏi số lượt phải dùng phương án dự phòng. Thống kê này không xác định được tác tử thực thi từng bước bên trong.

#### 3.3.11. Ranh giới giữa điều phối trong phiên và ghi nhớ qua phiên

Guide điều phối hành trình, Lecturer giải thích chủ đề, Room tra lịch, Equipment đọc trạng thái và Exhibit trả nội dung có quyền. Mỗi vai có scope và nguồn riêng, có thể dùng chung engine. Trong thiết kế, Planner sắp xếp mục tiêu thành các bước truy vấn, kiểm quyền và version trước khi thực thi, xử lý khi khách đổi ý hoặc khi AC-01 đổi trạng thái. Nhánh thử đã có điều phối xác định trong một lượt và bộ chọn đoạn cục bộ tùy chọn. Chuyển vai qua giao diện do khách xác nhận, còn dữ liệu thực thi theo vai chỉ có trong phép kiểm nội bộ. Ký ức liên phiên hiện được kiểm với adapter tạm và chủ thể giả; lưu qua các tiến trình cần đồng ý riêng và quyền xóa. Các hợp đồng, điều kiện ghép phiên và dependency chờ duyệt. [D04](../design/D04-SDD.md#phương-án-c--thiết-kế-chờ-duyệt) · [D05](../design/D05-DATABASE.md#dữ-liệu-phương-án-c-chờ-duyệt) · [Policy](../closure/VISITOR-POLICY.md#ghi-nhớ-qua-phiên--đề-xuất-chờ-duyệt).

#### 3.3.12. Nhận biết mục đích của câu hỏi ngắn

Khi khách hỏi “AC 01 giờ ổn chứ?”, tên vật xuất hiện trong câu nhưng người hỏi không dùng cụm từ “trạng thái”. Bộ phân tích xác định phần tên đã xuất hiện nguyên văn, sau đó đề xuất một trong ba ý định gồm vị trí, trạng thái hoặc tri thức. Vật đã chọn được phân giải lại theo hồ sơ công khai. Trường hợp này cần đọc trạng thái hiện hành của AC-01. Mô hình ngôn ngữ không cung cấp giá trị sẵn sàng hoặc bảo trì.

Đối chứng cục bộ dùng Naive Bayes đa thức. Với mỗi lớp c, gọi n(w,c) là số lần từ w xuất hiện trong phần ví dụ học của lớp, N(c) là tổng số từ của lớp và V là tập từ đã thấy. Do dùng xác suất tiên nghiệm đều, khi so sánh có thể bỏ hằng số chung. Điểm của lớp là tổng theo các lần xuất hiện của từ trong câu sau khi bỏ từ ngoài từ điển.

S(c) = Σ log[(n(w,c) + 1) / (N(c) + |V|)].

Cộng một ở tử số cho phép so sánh ngay cả khi từ đã xuất hiện ở lớp khác nhưng chưa có ở lớp đang xét. Nếu hai điểm cao nhất cách nhau dưới log(1,4), hệ thống không dùng gợi ý. Đây là lựa chọn thử nghiệm trên tập nhỏ. Ngưỡng chưa được hiệu chỉnh bằng câu hỏi thực địa. Việc xác định đoạn tên mới hỗ trợ AC hoặc máy lạnh đi kèm hai chữ số. Đường tra cứu theo luật vẫn dùng được cho các loại vật khác.

Khi chạy cấu hình p507-words-v1, máy chủ xử lý câu trong cùng tiến trình. Đường thử một mô hình sinh qua loopback dùng cùng bước kiểm gợi ý và chỉ nhận cấu trúc đã định nghĩa. Không đưa nội dung phát sinh tự do vào bản ghi trạng thái, không cấp quyền ghi cho mô hình. Khi dùng bàn phím, trình duyệt chỉ gửi câu hỏi sau khi người dùng nhấn Gửi.

## Chương 4. Thực nghiệm, đánh giá và thảo luận

### 4.1. Phương pháp và môi trường

Ngày 13/12/2026, kiểm tra trên Windows, Node 22.16.0, Vite 7.3.8, Chrome 158.0.8127.109, Python 3.12.14. Dùng các phụ thuộc web có sẵn trên máy. Mốc đối chứng main 44f428a qua 74 test web và verify_repository. Mốc thử sau tích hợp a1707d6 kế thừa 513c8bf, bổ sung hai test hồi quy. Kết quả dưới đây đối chiếu với [13 yêu cầu](../02-requirements-kpi.md) và [protocol](../closure/FIELD-AND-KPI-PROTOCOL.md). PASS của ca kỹ thuật chỉ áp dụng cho đầu vào đã chạy. PARTIAL nghĩa là có bằng chứng một phần, BLOCKED là thiếu điều kiện đo chỉ tiêu. FAIL dành cho phép thử đã chạy và vi phạm kỳ vọng.

Bộ nạp cấu hình mặc định của Vite không đọc được thư mục cha trong môi trường giới hạn. Dùng --configLoader runner cho build và preview. Với XR, máy chủ dev không tối ưu được phụ thuộc, dẫn đến timeout chờ fixture. Đã build riêng tests/xr-lifecycle.html rồi chạy cùng kiểm tra trên preview. Đó là giới hạn ở đợt đầu. Đợt kiểm lại mã 05cf80d dùng Windows, Node 22.16.0, Chrome 158.0.8127.109 với SwiftShader, FastAPI 0.162.7 và PostgreSQL 18.6 tạm. Do môi trường Python 3.13 cục bộ không truy cập được, nhóm thử nghiệm dùng runtime riêng Python 3.11.11, Pydantic 2.13.4 và psycopg 3.3.9 ở chế độ Python. Kết quả từ môi trường này được ghi riêng với CI dùng Python 3.13. Kiểm tra kho mã dùng Python 3.12.14.

#### 4.1.1. Giao diện theo hành trình sử dụng

Trong AgentPanel, khách chọn Guide và yêu cầu nối sang đại diện máy lạnh số 02. Tên ở bộ chọn vẫn là Guide khi xuất hiện “Hỏi tiếp · Điều hòa 02”. Bấm “Dừng / Hủy” bỏ đề nghị. Nếu gửi lại và chấp nhận, bộ chọn chuyển sang AC-02, bộ đếm hướng nhìn trong fixture vẫn bằng 0. Đổi revision hoặc hết phiên trong lúc tra cứu hủy lượt cũ. Đây là quan sát trên trình duyệt với API mô phỏng. Kiểm API và PostgreSQL dùng bộ thử riêng.

| Điểm trong hành trình | Tác vụ và phản hồi | Lý do thiết kế và phạm vi minh chứng |
| --- | --- | --- |
| Viewer P507 · UC-01/03/06 | Mở phòng, chọn vật từ cảnh hoặc danh sách và đọc bảng thông tin. Nếu ánh xạ hoặc tài nguyên lỗi, Viewer báo trạng thái. Khi XR thiếu quyền hoặc không được hỗ trợ, tiếp tục Web3D. | Một bảng dùng chung cho hai cách chọn để khách có thể tìm vật theo tên hoặc theo hình. D08 ghi ca chọn vật, fixture lỗi tài nguyên và vòng đời XR giả lập. |
| Quan sát trong Shared Viewer Admin · UC-08/10/11 | Người vận hành đăng nhập, chọn vật, sửa quan sát và đối chiếu lịch sử. Khi phiên bản xung đột, đọc lại bản hiện hành trước khi quyết định ghi. | Giữ camera và lựa chọn khi cập nhật dữ liệu để quản trị viên so sánh đúng cùng vật. Xem phép kiểm hai tab ở 4.2.1. |
| Phiên tham quan và báo cáo · UC-16/17/18 | Khách đồng ý ghi, chọn vật, tải lại hoặc kết thúc. Câu hỏi dùng đồng thuận riêng. Admin tra phiên và xuất theo phạm vi Product trên trang báo cáo. | Tách quyền ghi với quyền xem cảnh và tách Product khỏi M4. C4-BR-01 có hành trình qua trình duyệt, phần 4.2.2 đối chiếu dữ liệu và bản xuất. |
| Hội thoại local · UC-22 | Khách chọn hồ sơ, bấm mic để hỏi trực tiếp hoặc nhập chữ, đọc phụ đề và nguồn. Lệnh “Nhìn tới đó” chỉ xoay camera khi đích hợp lệ. Thiếu quyền mic vẫn dùng chữ. Khi đích mơ hồ cần chọn lại. | Giữ điều hướng do khách xác nhận. TC-18 và TC-20 kiểm API và bảng hỏi riêng. Đã mô phỏng sự kiện giọng nói trên Chrome. Còn thiếu kiểm chứng mic, loa và hành trình Product R5 bật agent. |
| Quản lý tri thức · UC-23 | Quản trị viên mở tab Agent, tìm theo tên/mã, sửa tri thức và kiểm nguồn, quyền hiển thị cùng version. Khi gặp xung đột, tải lại bản hiện hành trước khi ghi. | Giữ lịch sử version để so sánh cùng hồ sơ. Chỉ số đếm lượt thử, tách báo cáo Product/M4. |

Ảnh kiểm tra giao diện với phản hồi mô phỏng được trình bày ở mục 4.1.2. Thử nghiệm tích hợp với dữ liệu thật vẫn cần bằng chứng riêng.

Trong ca liên tục cần chụp bổ sung, khách mở P507, chọn điều hòa trong Viewer và so mã ở bảng thông tin với câu trả lời Guide. Tiếp đó khách nhìn tới giảng viên, nhấn Hỏi tiếp và kiểm tra câu trả lời về WebXR. Quay về Guide rồi chuyển tới thiết bị giúp kiểm tra ranh giới tri thức. Quản trị viên cập nhật trạng thái mô phỏng, khách hỏi lại để đối chiếu nguồn và phiên bản. Cuối cùng người vận hành đối chiếu phiên đủ đồng thuận với bản xuất. Ảnh trước và sau thay đổi cần cùng mã vật. Chỉ số lượt hỏi và sự kiện chọn vật có mẫu số riêng.


#### 4.1.2. Quan sát giao diện P507 trong phép thử có kiểm soát

Thí nghiệm ngày 29/12/2026 dùng Chrome ở 1280 × 800 px, tệp GLB và manifest R5 Compact đã đối chiếu SHA-256. Các phản hồi HTTP trong hành trình này được mô phỏng. Câu trả lời trong ca làm rõ lấy từ hàm xử lý hội thoại với bộ dữ liệu thử. Kiểm tra Chrome với FastAPI và PostgreSQL tạm dùng cùng mã vật trong một phép thử khác. Sáu hình sau ghi lại thứ tự thao tác. Không dùng ảnh này để suy ra tốc độ cập nhật thiết bị thật.

Hình 4. Tìm điều hòa trước khi vào phòng.

Khách nhập “dieu hoa” tại trang chủ. Kết quả giữ cả tên và mã AC-01, AC-02. Khách mở đúng thẻ theo mã thay vì phải phân biệt hai hình dạng giống nhau trong không gian 3D. Đây là bước chọn vật của UC-02 và UC-03.

Hình 5. Cảnh P507 và trạng thái đồng bộ.

Sau khi vào phòng, khách có thể di chuyển, chọn một vật trong danh sách hoặc hỏi hướng dẫn viên. Dải cảnh báo phía trên cho biết dữ liệu hiện có có thể đã cũ. Cảnh vẫn xem được khi mất kết nối, nên nhìn thấy hình học không đủ để khẳng định trạng thái thiết bị còn mới.

Hình 6. Thẻ thiết bị liên kết với hồ sơ hội thoại.

Tại AC-02, khách nhấn “Hỏi về” trên thẻ thông tin. Bộ chọn trong bảng hỏi hiển thị cùng mã với thẻ. Nút soạn trạng thái và vị trí giúp bắt đầu bằng chữ mà chưa phải bật micro. Liên kết này chỉ xuất hiện sau khi đối chiếu ánh xạ.

Hình 7. Hướng dẫn viên yêu cầu chọn một trong hai máy.

Câu “Điều hòa nằm ở đâu?” thiếu chi tiết. Thay vì chọn máy đầu tiên, hệ thống trả về hai ứng viên. Khi khách chọn AC-02, câu hỏi mới được điền vào ô soạn để khách kiểm tra. Tại đây hệ thống chưa thực hiện hành động trong cảnh.

Hình 8. Đổi hướng nhìn sau khi khách xác nhận.

Sau khi nhận đúng mã, khách nhấn nút nhìn tới AC-02. Bảng thu gọn, tâm cảnh hiện thiết bị trên trần và quyền trò chuyện vẫn thuộc hướng dẫn viên. Khách có thể chuyển vai bằng thao tác riêng. Cách tách này tránh nhầm thao tác xem với yêu cầu chuyển hội thoại.

Hình 9. So sánh độ trễ theo hồ sơ quản trị.

Sau khi lọc hồ sơ, người vận hành mở bảng hiệu năng. Mỗi hàng ghi tên, mã, số lượt và P95. Nhấn một hàng sẽ đưa tiêu điểm tới trình sửa. Các số trên hình là dữ liệu giả lập để kiểm bố cục và thứ tự. Số đo thực nghiệm nằm trong mục 4.2.9.

Trên màn hình hẹp, mục Tổng quan có một tên cấu hình dài làm khung rộng 461 px ở cửa sổ 390 px. Lỗi chỉ xuất hiện khi tải trạng thái dịch vụ cũ. Sau khi cho phép ngắt dòng trong ô, kiểm lại ở 360, 390, 768, 920 và 1280 px cho thấy chiều rộng nội dung bằng chiều rộng cửa sổ. Kiểm tra này không đo khả năng hoàn thành tác vụ của người dùng.

### 4.2. Kết quả kỹ thuật

Trong bản trình diễn P507, khách có hai đường đến cùng một bảng thông tin. Khi đã thấy vật trong cảnh, khách chọn trực tiếp. Khi biết tên hoặc mã, khách lọc danh sách rồi chọn hàng. Giao diện giữ nguyên góc nhìn trong cả hai trường hợp. Từ khóa tên tiếng Việt được so khớp không phân biệt dấu. Khi danh mục tổng hợp chỉ trả lại mã làm nhãn, Viewer dùng mô tả của gói phòng và giữ mã ở dòng định danh. Người dùng có thể bấm **Hướng về đối tượng** sau khi ánh xạ đã xác minh. Trong phép thử cục bộ với điều hòa P507-AC-01, chọn từ danh sách giữ nguyên tư thế. Bấm nút đổi hướng quay từ khoảng −1,57 rad sang −2,79 rad, đồng thời giữ tọa độ đứng và độ cao mắt. Phép thử này kiểm cơ chế xoay tại chỗ, còn khả năng tìm thiết bị qua vật cản cần đánh giá bằng tác vụ tham quan. Bản ghi quan sát chỉ xuất hiện theo quyền và mức xác minh.

Registry xác nhận gói p507-r5-synthetic-v1 với 150 ánh xạ. Trong ca nhận diện sai, trước sửa, bản ghi có UUID của AC-01 và logical ID của AC-02 vẫn thay nhãn cảnh thành “Conflicting asset”. Sau sửa, phép chiếu giữ invalid_mapping, bỏ hồ sơ và đường chọn ngược. Trong ca reconnect, phản hồi 401 cũ từng gọi xử lý hết phiên một lần sau khi snapshot sequence 17 thành công. Sau sửa số lần là 0. Hai phép thử có đối chứng trước và sau, nhưng chưa kiểm tra thời gian phản hồi trên mạng thực.

Ở đợt kiểm thử hồi quy trước khi bổ sung tìm kiếm không dấu, cả 80 ca web đã qua. Kiểm kiểu và ba bản dựng mặc định, Guest và P507 cục bộ thành công, có cảnh báo về kích thước gói JavaScript. Chrome ở khung nhìn cảm ứng 390 × 844 với SwiftShader và API giả lập hiển thị lỗi HASH_MISMATCH, giữ AR bị khóa và cho phép mở bảng thông tin. Chín ca vòng đời XR có kiểm soát đạt, gồm thoát tuyến, kết thúc phiên và vào lại sau mất ngữ cảnh. Đây là kiểm tra hành vi, chưa phải phép đo hiệu năng.

Ở mốc lịch sử 49ee8c4 của PR #49, [job API](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026155) dùng Ubuntu 24.04, Python 3.13 và PostgreSQL 18.7. Có 83 test ngoài PostgreSQL đạt, nhóm PostgreSQL chính đạt 107 và bỏ qua 5, nhóm Guest riêng đạt 1. Năm ca bỏ qua ở nhóm chính liên quan Guest R5, nâng cấp R5, pg-dump/restore, vòng đời Visitor sản phẩm và hoán đổi gói phòng. Các test Admin xác nhận phân quyền, rollback khi ghi cạnh tranh, reconnect, phân trang lịch sử và Chrome. [Job web](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026383) xác nhận giữ ID gốc sau mất biên nhận, lỗi lưu cục bộ và tải lại trong fixture.

Trong luồng legacy, test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports dùng bộ sinh độc lập tạo 50 nhóm, mỗi nhóm 20 sự kiện trước gửi. Máy chủ nhận 1.000 sự kiện, nhận diện 1.000 lần gửi trùng và 50 xung đột được chủ động tạo. Cả DB, JSON và CSV đều khớp 1.000/1.000 ID kỳ vọng (100%), không thiếu, thừa, trùng bản ghi hay sai trường đối chiếu. Mỗi phiên còn có một sự kiện bắt đầu do máy chủ ghi, nên báo cáo có 21 sự kiện mỗi phiên. Đếm cả 1.050 hàng làm tử số sẽ cho kết quả sai. Đây là PASS kỹ thuật cho tập synthetic của demo-room-foundation, chưa đại diện toàn bộ workload M6.

Trong lần kiểm tra bản dựng P507 cục bộ ngày 21/12/2026, Chrome làm việc với FastAPI và một cụm PostgreSQL thử nghiệm riêng. Mười một ca đạt, gồm ba loại dữ liệu trạng thái, xung đột khi ghi, tải lại phiên, câu hỏi, phản hồi và xuất CSV/JSON theo quyền. Hành trình P507 → TESTROOM → P507 giữ cùng một phiên với ba lượt ghé. Trình duyệt xác nhận cảnh và kết nối của phòng cũ được tháo khi đổi phòng. TESTROOM là gói tổng hợp để kiểm khả năng thay đổi ngữ cảnh.

#### 4.2.1. Xử lý cạnh tranh, khôi phục và phân quyền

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

#### 4.2.2. Phân biệt dữ liệu legacy và Product

| Luồng | Endpoint và scope | Bằng chứng | Diễn giải |
|---|---|---|---|
| Legacy, schema 1 | /api/v1/admin/visitor-reports, synthetic_local, demo-room-foundation | [CI 8109bc6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49102588714/job/151043884814), test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports | 50 phiên và 1.000 ID, chỉ kiểm luồng demo cũ |
| Product, schema 2 | /api/v1/visitor/product/sessions/{id}/events, product_synthetic | E2E 05cf80d trên P507, một phiên có 8 tương tác được đối chiếu | Xác minh ngữ nghĩa chọn, mở, đóng và cách ly. Chưa đo tỷ lệ tin cậy theo workload M6 |
| Báo cáo Product | /api/v1/admin/product-reports/analytics và /export, product_synthetic | test_product_report_oracle_scope_audit_and_typed_export trong [CI 49ee8c4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026155) | Fixture riêng với ba lượt ghé ở hai phòng, ba lần mở thông tin thuộc hai phiên. Có kiểm lọc scope, audit và xuất. Mốc kiểm thử fixture nhỏ, trước oracle khối lượng lớn. |
| Oracle Product, schema 2 | /api/v1/admin/product-reports/analytics và /export, product_synthetic | [CI a01ac8c](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49123006975/job/151108449912), test_product_oracle_reconciles_50_sessions_and_1000_client_events | Hai phòng mô phỏng, 50 phiên, 100 lượt ghé, 1.000 client ID (950 info_open, 50 session_end) đối soát đúng PostgreSQL, JSON và CSV. 200 dòng lifecycle đứng ngoài mẫu số. |

Oracle Product đã đi qua đường ghi và báo cáo Product với dữ liệu API synthetic. Năm mươi phiên tổng hợp và 1.000 ID ở đây không đại diện 50 người hoặc 1.000 thao tác trình duyệt. Phép thử trình duyệt một phòng ở dưới bổ sung đối chứng độc lập. Tải đại diện với nhiều vật và nhiều phòng vẫn cần thực hiện theo quy trình nghiệm thu. Mỗi luồng giữ mẫu số riêng.

**Kiểm chứng local ngày 15/12/2026.** C4-BR-01 (P507-THESIS-C4-20261215-01) bổ sung một ca 7/7 bước trong cùng một lượt trên P507. Sau khi click camera và tải lại với URL sạch, phiên, RoomVisit, revision và vật được giữ nguyên, không phát lại object_select hoặc info_open. Người dùng gửi câu hỏi thử gắn vật. Admin tra câu hỏi và chi tiết phiên qua hai màn riêng, đối chiếu dữ liệu theo vật, phòng và revision. Câu hỏi không có khóa phiên hay lượt ghé vì consent gửi tách riêng theo [Visitor Policy](../closure/VISITOR-POLICY.md). [Kết quả local D08](../testing/D08-TEST-RTM.md#kiểm-chứng-local-p507-ngày-15122026).

**Thăm dò khi di chuyển.** P507-MOVE-v1 dùng RTX 3050 với ba lượt cold và ba lượt warm, mỗi lượt 120 giây. Nhịp gọi lại `requestAnimationFrame` đạt 123,87–126,03 lần/giây. Khoảng dài nhất giữa hai lần gọi là 1.090,90 ms. Phép đo này chưa xác định số khung thực sự hiển thị hoặc nguyên nhân khoảng gián đoạn. Phép thử một phòng này bổ sung cho phép đo ba góc tĩnh, chưa đại diện tải MT2-03 và chưa đo AR/VR vật lý.

**Oracle trình duyệt tại e6b267f9b0b14186c0651cd9141d2bf127b458ee.** 30 phiên tự động Chrome desktop trên P507 R5 đều chọn cùng camera từ danh sách. Mạng bình thường, reload URL bỏ obj và ngắt/nối lại trong context lần lượt khớp 360/360. Tổng 1.080/1.080 giữa PostgreSQL, Product JSON và CSV. Có 80 sự kiện phát sinh trong cửa sổ ngắt mạng thuộc mẫu 1.080. Ba lần gửi lặp cùng ID (2 reload, 1 ngắt mạng) tạo 0 dòng trùng. Không có sự kiện thiếu, sai hoặc đến muộn theo hạn thử 12 giây. 60 dòng vòng đời do server sinh nằm ngoài mẫu số. [Phương pháp, mã lượt và checksum](../testing/D08-TEST-RTM.md#oracle-trình-duyệt-p507--15122026). Đây là phép thử riêng với C4-BR-01 trên canvas và bộ API 50 phiên tại a01ac8c.

**Khôi phục sau khi khởi động lại.** Một lần thử ngày 17/12/2026 dùng dữ liệu tổng hợp và cùng cơ sở dữ liệu qua hai tiến trình API. Sau khi khởi động lại, cùng cookie phục hồi đúng phiên và lượt ghé. Ba sự kiện `object_select`, `info_open` và `session_end` được ghi đúng thứ tự, mỗi mã một lần. Môi trường thử riêng đã được dọn sau khi kiểm tra. Kết quả thuộc bản thử có mã nguồn `557f417` và phạm vi P507.

**Độ trễ hiển thị sau thao tác lưu.** Ba lượt thử Admin với tình trạng thiết bị, thông tin trưng bày và lịch phòng lần lượt mất 2.124,46 ms, 2.235,15 ms và 2.142,26 ms từ lúc bấm lưu ở tab thứ nhất đến khi giá trị tương ứng xuất hiện ở tab thứ hai. Bộ thử chưa đo độ lệch đồng hồ và thời điểm nguồn ghi nhận thay đổi. Các số liệu mô tả đường cập nhật giao diện trong môi trường tổng hợp, còn MT1-04 cần đo từ nguồn theo quy trình ở mục 4.4.

#### 4.2.3. Đối chiếu câu trả lời theo đối tượng

Trên máy Intel Core i5-12450HX, em dùng 25 cặp mã và câu hỏi cho mỗi vai gồm hướng dẫn viên, giảng viên và hai điều hòa. Năm nhóm bao gồm thông tin cơ bản, nội dung chuyên biệt, vị trí, yêu cầu ngoài phạm vi và tên gây nhầm lẫn. Mỗi nhóm có năm câu. Các vai dùng lại một số lời hỏi để kiểm tra ảnh hưởng của mã đã chọn.

Trong [luồng DIA-19](../design/DIAGRAMS.md#dia-19--chọn-đối-tượng-và-hiển-thị-thông-tin), câu hỏi về giảng viên có thể trả về một đích nhìn trong phòng. Vị trí làm việc và lĩnh vực nghiên cứu thuộc kịch bản mô phỏng. Khi khách đồng ý lưu chỉ số trong phiên, hệ thống ghi mã agent, phiên bản, kết quả và thời gian xử lý. Bản ghi đo không chứa âm thanh hay lời hỏi.

Với cùng dữ liệu mô phỏng phiên bản 1, bộ xử lý dùng kho chung đạt 50/100, hồ sơ riêng đạt 70/100 và hồ sơ được cấp trạng thái fixture và bật nhánh trả đích vị trí đạt 100/100 trong một lượt đối chiếu. Hai mươi câu về vị trí và mười câu về tình trạng điều hòa giải thích chênh lệch giữa hai cấu hình sau. Các câu hỏi được thiết kế theo quy tắc hiện có và được chấm bằng mã đích, trạng thái trả lời và cụm từ mong đợi. Kết quả chỉ phản ánh độ bao phủ của bộ quy tắc trên tập này. Đối chứng kho chung còn thay mã và vai trả lời. Hai mươi câu vị trí bị tắt nhánh trả đích ở A/B, nên chênh điểm không cô lập riêng hiệu quả của truy xuất dữ liệu không gian.

Khi gọi API qua máy chủ cục bộ, mỗi câu trong năm tình huống được gửi mười lần. Trung vị thời gian xử lý phía máy chủ lần lượt là 12,89 ms khi giới thiệu phòng, 11,64 ms khi tìm giảng viên, 10,74 ms khi hỏi lĩnh vực nghiên cứu, 13,57 ms với điều hòa 01 và 13,08 ms với điều hòa 02. Hai máy có trạng thái mô phỏng lần lượt là sẵn sàng và ngoại tuyến. Phép đo không bao gồm đường truyền, nhận dạng giọng nói, phát âm thanh hoặc suy luận mô hình ngôn ngữ.

Trong phép kiểm tra báo cáo độc lập, một phiên Product có một lượt ghé và ba sự kiện. Mã phiên khớp giữa trình duyệt, màn hình quản trị và hai bản xuất JSON, CSV. Cùng thời điểm, báo cáo M4 có số phiên bằng không vì sử dụng tập dữ liệu khác. Do đó, nhãn phạm vi và việc đối chiếu mã phiên cần đi cùng số tổng hợp.

Lượt 10 lặp mỗi câu và lượt 25 cặp mỗi mã tại `9d01f79` có cách gộp khác nhau. Lượt 10 lặp/câu báo P50 10,74–13,57 ms. Riêng câu giới thiệu phòng có P95 59,78 ms và Max 97,08 ms. Lượt theo vai báo P50 20,84–25,15 ms và P95 25,44–35,49 ms trong hàm xử lý, chưa có Max trong biên bản. Xem môi trường, giá trị từng vai và hạn chế về SHA/dữ liệu thô ở D08. Ca Product 10/10 ở biên bản cùng SHA thực hiện khi agent tắt. Chưa dùng số liệu để kết luận về thay đổi hiệu năng hoặc mức ổn định khi bật agent.

Trong review runtime `a47a60c`, sáu truy vấn vị trí về vật có thể trả đích Guide; câu chức năng máy chiếu có thể trả tự giới thiệu Guide. Đã tái hiện trực tiếp trên danh mục tổng hợp 150 mã và ba hồ sơ phi vật thể. Kết quả cho thấy điểm fixture v1 chưa bao phủ việc nhận diện đối tượng đã nêu bằng ngôn ngữ tự nhiên. Bộ hồi quy F02 của Gói 2 đạt 7/7 trên registry mẫu. Đánh giá câu hỏi độc lập và E2E R5 còn mở. [Ca tái lập và giới hạn](../testing/D08-TEST-RTM.md#hiệu-chỉnh-sau-review-độc-lập).

Ở runtime `a47a60ce216319e45cfb32ca2cafc122654e06ba`, các ca tập trung Cloud trên PostgreSQL disposable đạt 15 ca, bỏ qua một ca thiếu R5 đã kiểm. Bộ kiểm bao gồm fixture resolver/provider, guard của agent và oracle Product. 85 ca web unit đạt. Đây là bằng chứng kỹ thuật đối chiếu thiết kế và dữ liệu tổng hợp. Chưa chạy lại hành trình R5 bật agent toàn tuyến, model có trọng số hoặc đo tiếng nói vật lý. Khi Guide trả trạng thái của vật, chỉ số gán cho Guide. Mã vật được tra trong cùng request, chưa có chỉ số cho vai thực thi riêng. [D08](../testing/D08-TEST-RTM.md#phạm-vi-đã-đối-chiếu-trên-runtime-a47a60c).

#### 4.2.4. Phương pháp thử tiếp theo cho tác tử

RQ1 đo vai trò của tri thức theo đối tượng, trạng thái và vị trí trên cùng 12 câu. RQ2 dùng 10 tình huống và cùng oracle để so resolver, planner cố định và planner có kiểm tra lại. RQ3 dùng 9 tình huống để so planner có hoặc không đọc `PreferenceMemory` mà vẫn giữ mục tiêu và điều kiện truy cập. Dev v2 chấm theo trạng thái, đích và nội dung cần/cấm, sau đó lặp riêng mỗi tình huống năm lần để đo thời gian. Các cấu hình đầy đủ lần lượt đạt 12/12, 10/10 và 9/9 trên tập phát triển. Benchmark 50/70/100 và smoke lịch sử được giữ riêng theo mốc mã, trong đó 20 lượt lặp của RQ2/RQ3 là phép đo trên cùng một tình huống. Bộ phát triển chưa phải holdout. Quy mô 120–160 ca cho vòng đánh giá độc lập là dự kiến, chưa có chứng minh về công suất thống kê. Voice đầu cuối, người dùng và thiết bị thực theo protocol riêng. [Cấu hình, kết quả và giới hạn D08](../testing/D08-TEST-RTM.md#bằng-chứng-hiệu-chỉnh-gói-2).

Dev v3 mở rộng RQ1 lên 19 ca, RQ2 lên 20 và RQ3 lên 12. RQ1 đạt lần lượt 7/19, 9/19, 13/19, 14/19 và 19/19 ở shared, profiles, state, placement và combined. RQ2 đạt 2/20, 17/20 và 20/20. RQ3 đạt 10/12 khi tắt và 12/12 khi dùng adapter. Mỗi cấu hình có năm lượt timing cho mỗi tình huống ở mức hàm Python với fixture. Các ca trạng thái đổi của RQ2 dùng thay đổi version có chủ đích; RQ3 đo chọn đích dựa trên một số sở thích synthetic và quyền truy cập. Corpus do người triển khai viết, từ vựng và đối tượng thuộc một phòng, trạng thái mô phỏng và thao tác trong Cloud có độ trung thực giới hạn. Kết quả bổ sung phân tích về cách tạo được câu trả lời có nguồn. Chất lượng tổng quát, độ trễ HTTP/voice và tương tác trong phòng thật cần các phép kiểm riêng. [Bảng điểm, timing và ca sai](../testing/D08-TEST-RTM.md#benchmark-phát-triển-v3).

#### 4.2.5. Sai khác giữa tên nhìn thấy và tên dùng để kiểm thử

Trong đối chứng lịch sử tại `14df703`, khi chỉ kiểm tên do chính máy chủ tạo ra, ứng dụng có thể vượt qua phép thử dù khách đọc nguyên nhãn trên giao diện vẫn gặp lỗi. Với ba cách hỏi trên 150 nhãn, mỗi cách chỉ đúng 71 đích, 68 lần hỏi lại, 7 lần thiếu dữ liệu và 4 lần chỉ nhầm vật. Hai nguồn tên độc lập khiến phần nhận dạng có thể bỏ qua số thứ tự hoặc chọn danh từ nằm trong tên phụ kiện. Sau khi dùng chung nguồn nhãn và đối chiếu theo UUID, cả ba mẫu đạt 150/150 trên dữ liệu thử. Đây là cùng 150 vật được kiểm ba lần.

[Đối chứng ở D08](../testing/D08-TEST-RTM.md#tc-18--kết-quả-nhãn-viewer-và-phân-tích-tùy-chọn) cho thấy phối hợp hồ sơ, trạng thái và vị trí đạt 19/19 ở RQ1. Kiểm lại trạng thái nâng số ca hoàn thành từ 17 lên 20 trong RQ2. Bộ nhớ có đồng thuận giúp chọn đúng thêm hai đích trong 12 ca RQ3. Các tập này nhỏ và được dùng trong phát triển. Với 52 ca bổ sung, cả hai cấu hình đạt 52/52 nhưng 49 phản hồi giả buộc quay về luật. Kết quả chỉ kiểm chứng khả năng dự phòng. Cần đánh giá model thật trên câu hỏi giữ riêng và đo thời gian từ lúc khách kết thúc lời nói đến khi nhận phụ đề và âm thanh. Cần kiểm thêm tên do quản trị viên biên tập để đánh giá ảnh hưởng tới tra cứu mà vẫn bảo vệ nội dung nội bộ.

#### 4.2.6. Tác dụng của điều kiện loại trừ và gợi ý

Ở [review 240087f](../testing/D08-TEST-RTM.md#review-240087f), năm cách nói bị hiểu thành chỉ định đúng vật khách muốn tránh. Tách bổ ngữ trước khi tra trạng thái nâng số đích đúng từ 2 lên 7 trên cùng bảy câu. Sáu mẫu diễn đạt cho 150 vật đạt 900 lượt đúng ở cả hai mốc. Phép kiểm này phát hiện hồi quy nhãn, không đo độ đa dạng của lời nói ngoài thực địa.

Trên sáu câu phát triển, luật hoàn thành một câu. Gợi ý có kiểm tra giúp thêm câu “AC 02 giờ ra sao?”. Với “AC 02 phía nào?”, gợi ý trạng thái không khớp ý định vị trí nên hệ thống dừng. Hai kết quả 52/52 cũ chỉ cho thấy khả năng giữ hành vi khi gợi ý lỗi. Chưa có số đo model thật.

**Thử câu hỏi ngoài tập phát triển.** Ở mức hàm, trong 32 ca có thể chạy độc lập, hệ thống trả đúng trạng thái nghiệp vụ ở 20 ca và thỏa điều kiện về đích ở 19 ca. Cả 32 phản hồi đều có văn bản và nguồn. Chỉ 17 ca đồng thời thỏa ba điều kiện. Một nguồn khác rỗng chưa chứng minh câu trả lời đúng nghĩa. Chưa thể suy rộng kết quả cho 48 ca cần các lớp kiểm tra khác. Kết quả cho thấy cần đánh giá cả đối tượng được chọn và nội dung trả lời trước khi khẳng định khả năng hỗ trợ khách tham quan.

#### 4.2.7. Kiểm tra ngược từ màn hình đến mục tiêu

Để kiểm tra một kết luận, bắt đầu từ dấu hiệu người dùng nhìn thấy, tìm bản ghi giải thích dấu hiệu ấy, rồi đối chiếu với [ca sử dụng](../analysis/D03-USE-CASES.md), [sơ đồ](../design/DIAGRAMS.md) và [phép kiểm](../testing/D08-TEST-RTM.md). Bảng này bổ sung chiều đọc ngược cho ma trận ở §4.3.

| Dấu hiệu ở §4.1.1 | Căn cứ và trường hợp phải loại | Truy về yêu cầu và giới hạn kết luận |
| --- | --- | --- |
| Admin thấy quan sát mới và lịch sử đúng vật | `change_state` từ chối phiên bản cũ. Đối chiếu UUID, nguồn và phiên bản ở DIA-18/21/45. | TC-10 → UC-10/11 → FR-10/11 → MT1. Chưa đo thời gian từ khi vật thật thay đổi. |
| Khách chọn vật, đọc thông tin và chủ động đổi hướng nhìn | DIA-19 mô tả chọn vật. DIA-46 xử lý đề nghị từ Guide. Nếu thiếu đích hợp lệ, không suy ra vị trí từ tên gần giống. | TC-02/03/18 → UC-02/03/22 → FR-02/03/21 → MT2. Kiểm bảng hỏi và vòng đời XR riêng, chưa đo khả năng hoàn thành tác vụ trên thiết bị thật. |
| Khách tải lại sau khi mất biên nhận, Admin đối chiếu bản xuất | Với Product, `ingest` so mã và nội dung sự kiện đã lưu. Cùng mã nhưng khác nội dung dẫn đến HTTP 409. Đối chiếu DIA-29/42 và DIA-27 với `test_product_reports.py`. | TC-13/14 → UC-16/18 → FR-16/18 → MT3. Phép thử hai tab M4 không thay thế đối chứng báo cáo Product. |
| Admin thấy phiên bản tri thức thay đổi | `agents.update` lưu bản cũ vào `AgentHistory`. Phiên bản không khớp dẫn đến HTTP 409. `management` trả thống kê theo hồ sơ nhận. Xem DIA-40 và `test_agents_local` trong `test_agents.py`. | TC-19/20 → UC-23 → FR-22/NFR-07. Đây là kiểm tra bổ trợ. Số lượt hỏi không được cộng vào số phiên của MT3. |

#### 4.2.8. Từ thẻ điều hòa đến quyết định chuyển vai

Trên điện thoại, khách có thể cuộn xuống thẻ điều hòa để đọc thông tin rồi nhấn “Hỏi về”. Trong lần thử đầu, bảng hỏi mở phía trên phần màn hình đang xem. Khách vẫn thấy thẻ thiết bị nên khó nhận biết thao tác vừa thực hiện. Sau điều chỉnh, tiêu điểm trở lại bảng hội thoại, mã AC-01 xuất hiện ở ô chọn và khách tự quyết định nội dung gửi. Khi chưa xác minh được ánh xạ Catalog, thẻ không cung cấp thao tác này. Đây là kiểm tra giao diện cho MT2. Cần quan sát người dùng thực để biết điều chỉnh có giúp hoàn thành nhiệm vụ hay không.

Với câu “Điều hòa nằm ở đâu?”, hướng dẫn viên chưa biết khách muốn tìm chiếc nào. Hệ thống hiển thị mã để khách chọn và sửa câu hỏi. Ở một lượt khác, khách tìm máy sẵn sàng sử dụng. Hệ thống đề nghị AC-01. Nếu quản trị viên chuyển máy sang bảo trì trước lúc khách xác nhận, máy chủ từ chối đề nghị cũ và khách vẫn trò chuyện với hướng dẫn viên. Hỏi lại cho kết quả bảo trì. Tình huống này kiểm mối liên hệ giữa phiên bản trạng thái và quyết định của giao diện trong MT1.

Về MT3, cùng một câu có thể cần nhiều vai xử lý. Trong phép thử, một câu được đồng ý đo tạo đúng một lượt ở vai tiếp nhận. Đổi hướng nhìn và những câu hỏi sau khi bỏ đồng ý không làm tăng số lượt này. Bảng quản trị cho lọc hồ sơ có lỗi và xem P95 trên các mẫu đã ghi. Cần đọc kèm số mẫu và phiên bản, vì một hồ sơ chưa có lượt đo không thể được xếp là trả lời nhanh nhất. [D08](../testing/D08-TEST-RTM.md#đối-chứng-p507-ngày-29-12-2026) tách kiểm thử cơ sở dữ liệu khỏi kiểm thử mô hình 3D và nêu rõ giới hạn của từng phép thử.

#### 4.2.9. Phân tích lỗi trên hai tập câu tiếng Việt

Mỗi tập có 24 câu về hai máy lạnh, gồm 18 câu hỏi vị trí, tri thức hoặc tình trạng và sáu trường hợp kiểm phân biệt hay từ chối. Tập phát triển dùng khi chỉnh luật. Tập diễn đạt lại được cố định sau khi viết luật và từ điển. Hai tập do cùng người triển khai biên soạn. Chúng có thể chia sẻ từ vựng và cấu trúc câu. Vì vậy đây là phép thử chuyển cách diễn đạt trong phạm vi hẹp.

Bộ chấm kiểm đồng thời trạng thái phản hồi, mã đích nếu cần và đoạn nội dung bắt buộc. Câu cần làm rõ không được cấp đích. Mỗi cấu hình làm nóng một vòng rồi đo ba vòng, mỗi vòng có 24 lượt. Cột đúng chỉ chấm một lần trên từng câu. Hai cột thời gian dùng 72 lần gọi trong bộ nhớ, không gồm mạng, PostgreSQL, dựng hình hay nhận dạng tiếng nói.

| Bộ câu | Cách xử lý | Đúng | Sai | P50 (ms) | P95 (ms) |
| --- | --- | --- | --- | --- | --- |
| Phát triển | Luật | 18/24 | 6 | 0,744 | 0,969 |
| Phát triển | Luật và phân loại | 24/24 | 0 | 0,926 | 1,501 |
| Diễn đạt lại | Luật | 18/24 | 6 | 0,412 | 0,792 |
| Diễn đạt lại | Luật và phân loại | 22/24 | 2 | 0,695 | 1,665 |

Nguồn số liệu là phép chạy trên Windows với bộ kiểm thử test_agent_comparison.py tại 5cc93f3. Ở tập diễn đạt lại, bốn gợi ý được áp dụng và số câu đúng tăng bốn. Trong lần đo này, P95 tăng 0,873 ms. Không thể quy toàn bộ chênh lệch cho mô hình do chưa kiểm soát các tiến trình nền và thứ tự chạy.

Hai câu chưa đạt là “Chỉ mình tới máy lạnh 02” và “AC 02 có nhiệm vụ gì?”. Câu thứ nhất dùng cách chỉ đường khác mẫu. Câu thứ hai diễn đạt công dụng bằng từ “nhiệm vụ”. Cả hai đều cho thấy hạn chế của vốn từ và điều kiện nhận dạng. Lần đánh giá kế tiếp cần giữ nguyên hai lỗi, thu câu mới từ người ngoài nhóm phát triển và bổ sung đối tượng khác trước khi kết luận về khả năng khái quát.

#### 4.2.10. Kiểm tra hành trình hỏi bằng tiếng nói

Với câu “AC 01 giờ ổn chứ?”, một người tham quan cần nhận được trạng thái đúng máy tại thời điểm hỏi. Phép kiểm chia thành ba phần. Trước hết, so bản chép với lời nói và xác nhận mã máy. Tiếp theo, kiểm tra cách máy chủ xác định ý định, chủ thể và nguồn dữ liệu trong PostgreSQL. Cuối cùng, so câu trả lời trên màn hình với nội dung được chuyển cho giọng đọc. Việc đọc đúng chủ thể quan trọng vì hai máy lạnh trong cùng phòng có thể mang trạng thái khác nhau.

Khi bộ phân tích không có phản hồi hợp lệ, cần kiểm tra khả năng trả lời dự phòng và ghi nhận riêng lỗi phân tích. Một lượt trả lời đúng bằng luật chưa chứng minh mô hình ngôn ngữ đã xử lý thành công. Tín hiệu nhận dạng và phát âm mô phỏng giúp tái lập luồng phần mềm. Muốn kết luận về trải nghiệm người dùng cần ghi nhận lỗi nhận dạng, thời gian phản hồi và kết quả tác vụ với micro, loa và người tham gia thực tế.

Trong [phép thử tích hợp tại phiên bản 5a90656](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52523327702/job/162498036950), trình duyệt nhận bản chép mô phỏng “A C không một giờ ổn chứ?” rồi chuẩn hóa mã thành AC 01. Ollama 0.40.16 chạy mô hình Qwen2.5 0.5B với trọng số thực. Máy chủ kiểm tra ý định và chủ thể trước khi đọc trạng thái mô phỏng trong PostgreSQL. Phép thử xác nhận đường phân tích có sử dụng mô hình, câu trả lời chứa trạng thái “sẵn sàng” và văn bản chuyển tới giọng đọc trùng với câu trả lời. Lượt hỏi chưa đồng ý ghi chỉ số không tạo bản ghi đánh giá.

Đây là một ca kiểm tra kết nối các thành phần. Câu hỏi có ví dụ gần giống trong chỉ dẫn cho mô hình và được dùng khi kiểm tra khởi động. Vì vậy, không đưa kết quả này vào bảng so sánh hai bộ 24 câu, không suy ra độ chính xác của mô hình hoặc thời gian đáp lời thực tế. Bộ kiểm tra trình duyệt sử dụng danh mục mô phỏng. Kiểm tra riêng với tệp 3D ở độ rộng 390 và 1440 điểm ảnh dùng phản hồi máy chủ giả lập.

#### 4.2.11. Đối chứng với mô hình ngôn ngữ cục bộ

[Thử nghiệm trên phiên bản 1c623b4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52532527786/job/162529498422) sử dụng lại từng câu, đáp án và tiêu chí của mục 4.2.9. Bộ phân tích chỉ chạy khi câu đủ điều kiện và bộ luật chưa xác định được ý định. Vì vậy, điểm trong bảng phản ánh cả đường xử lý. Độ trễ P95 được tính trên 72 lượt mỗi cấu hình và mỗi tập, sau một vòng làm nóng. Danh mục nằm trong bộ nhớ. Lượt có gọi Qwen bao gồm thời gian trao đổi với Ollama trên cùng máy.

| Cách xử lý | Đúng trên tập phát triển | Đúng trên tập diễn đạt lại | P95 tập diễn đạt lại (ms) |
| --- | --- | --- | --- |
| Luật | 18/24 | 18/24 | 0,921 |
| Luật và phân loại từ | 24/24 | 22/24 | 1,211 |
| Luật và Qwen2.5 0.5B | 22/24 | 21/24 | 432,284 |

Trong vòng chấm tập diễn đạt lại, chỉ 4 trong 24 câu cần gọi Qwen. Cả bốn phản hồi đều hợp lệ theo lược đồ, nhưng chỉ ba gợi ý được dùng sau khi đối chiếu chủ thể và ý định. Ba câu chưa đạt mang số 2, 10 và 11. Mức P95 tăng vì các lượt gọi mô hình chậm hơn nhóm xử lý bằng luật. Trung vị của cả tập chỉ là 0,635 ms, do phần lớn câu không gọi mô hình.

Với hai thiết bị và vốn từ đã khảo sát, bộ phân loại từ cho kết quả tốt hơn với chi phí thời gian thấp hơn. Bản chạy nhanh dùng phương án này. Chế độ Qwen được giữ để thử nghiệm trên cách diễn đạt mới. Hai bộ câu do cùng nhóm xây dựng, chưa có đối chứng với người hỏi độc lập. Số liệu không bao gồm nhận dạng tiếng nói, truy vấn PostgreSQL, hiển thị hay phát âm, nên không dùng để kết luận KPI độ trễ của sản phẩm.

#### 4.2.12. Quan sát hành trình hỏi đáp trong phòng P507

Kịch bản bắt đầu bằng yêu cầu giới thiệu phòng và gặp giảng viên. Hướng dẫn viên nhận câu hỏi, hồ sơ phòng cung cấp phần giới thiệu và giảng viên trả lời về chủ đề nghiên cứu. Ở cả hai kích thước 390 × 844 và 1440 × 900, sau khi người dùng chọn nhìn tới giảng viên, camera đổi hướng nhưng người tiếp nhận câu hỏi vẫn là hướng dẫn viên. Vai chỉ đổi khi người dùng xác nhận hỏi tiếp. Cách tách hai thao tác giúp khách có thể quan sát trước khi chuyển cuộc hội thoại.

Khi thiết bị chuyển sang bảo trì giữa lúc đề xuất và lúc xác nhận, máy chủ từ chối tác vụ cũ. Giao diện giữ nguyên vai và cho phép soạn lại câu hỏi để kiểm tra trạng thái mới. Đây là [kiểm thử tích hợp trên cd729d1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52690196450/job/163064872446) với Chrome, FastAPI, PostgreSQL 18.7 và Qwen2.5 0.5B. Câu nói và tín hiệu phát âm được giả lập. Môi trường này dùng danh mục thử của P507, không nạp tệp hình học riêng.

Quan sát trên mô hình R5 cho thấy tay giảng viên ban đầu giao với mặt bàn. Đối chiếu cao độ cho thấy tâm bàn tay ở 0,847 m trong khi mặt bàn A05 cao 0,900 m. Sau khi chỉnh tư thế, các đỉnh được kiểm tra của hai tay đều ở trên hoặc ngang mặt bàn. Phép thử dùng dữ liệu phản hồi dựng sẵn, tách biệt với phép thử cơ sở dữ liệu.

Trên 6c7fe70, Chrome 159.0.8154.113 headless, ANGLE Direct3D 11 với NVIDIA GeForce RTX 3050 6 GB Laptop, bộ đệm 1440 × 900, cảnh R5 và dữ liệu thử. Xoay tại vị trí vào phòng bằng 133 lần nhấn phím, đảo hướng sau mỗi 24 lần. Đo 7.458 khoảng khung hình trong 120.001,3 ms, tương đương 62,15 khung hình/giây. Trung vị 14,3 ms, P95 27,7 ms và cực đại 210,3 ms. Bộ đo báo complete, không ghi nhận lỗi trang. Đây là nhịp vòng vẽ tại một vị trí trong một phòng, chưa chứng minh hiệu năng với tải ba phòng hoặc thiết bị XR.

Kết quả trung bình không phản ánh hết các khoảng gián đoạn. Khoảng dài nhất gấp gần 15 lần trung vị. Chưa có dấu vết đủ chi tiết để quy nguyên nhân cho mô hình hay trình duyệt. Cần đo lặp lại trên tuyến di chuyển chuẩn. Gói nhận dạng tiếng Việt chưa được cài trong trình duyệt thử và phiên Windows chặn kết nối TCP nội bộ. Do đó, chưa thể kết luận về độ trễ từ câu nói thực đến lúc nghe câu trả lời. Chi tiết từng ca nằm trong [D08](../testing/D08-TEST-RTM.md).

#### 4.2.13. Thiết kế phép thử lựa chọn thiết bị

Tình huống đặt ra là khách muốn biết trong hai máy điều hòa, máy nào được ghi nhận sẵn sàng tại thời điểm hỏi. Câu trả lời cần giải thích được bằng trạng thái của từng máy. Nếu cả hai cùng sẵn sàng thì dữ liệu hiện có chưa đủ để ưu tiên một máy theo chất lượng. Nếu chỉ một máy sẵn sàng, hệ thống có thể đề xuất máy đó và để khách quyết định có xem vị trí hay không.

Để kiểm tra một đề xuất đã cũ, người thử thay đổi tình trạng của máy còn lại trong khoảng từ lúc nhận câu trả lời đến lúc xác nhận. Nếu đề xuất vẫn được thực hiện thì việc kiểm tra riêng máy được chọn chưa bảo đảm tính đúng đắn của phép so sánh. Các ca DEC-P507 trong D08 tách trường hợp này khỏi kiểm thử nhận dạng lời nói. Dữ liệu mô phỏng không thể hiện hoạt động thực tế của thiết bị tại AIRC.

Khi kiểm tra giao diện, phép thử không tràn ngang vẫn đạt dù vùng đọc ở 320 × 720 chỉ hiện câu hỏi. Sau khi tách chiều cao bảng hỏi đáp khỏi chiều cao khung cảnh 3D, vùng đọc trên cùng kích thước đạt 445 px. Cả hai dòng trạng thái và lý do đề xuất đều hiển thị trước khi cuộn. Với kích thước 390 × 844, vùng đọc đạt 467 px. Phép đo sử dụng Chrome trên Windows, mô hình R5 và phản hồi thử. Các số đo này phản ánh bố cục, chưa cho biết người tham gia có hoàn thành nhiệm vụ hay không.

#### 4.2.14. Chi phí trả lời theo vai trong bộ nhớ

Ngày 31/12/2026, phép thử test_receiver_profiles trên Windows, Python 3.11.11, bản 8bc943c, dùng cùng một danh mục mô phỏng P507. Hướng dẫn viên so sánh hai máy lạnh và chuyển sang giảng viên. Giảng viên trả lời về WebXR và chuyển lại hướng dẫn viên. Hai máy lạnh trả lời về vị trí và trạng thái của chính mình. Mỗi câu được chạy một lần làm nóng, sau đó 30 lần. Cả tám tình huống đều khớp trạng thái lượt, đích và đoạn trả lời dự kiến.

| Vai nhận câu hỏi | Mẫu sau làm nóng | Trung vị (ms) | P95 (ms) |
|---|---:|---:|---:|
| Hướng dẫn viên | 60 | 0,2227 | 0,4025 |
| Giảng viên | 60 | 0,2573 | 0,3811 |
| Điều hòa 01 | 60 | 0,2402 | 0,4299 |
| Điều hòa 02 | 60 | 0,2188 | 0,3377 |

Khoảng đo bắt đầu ngay trước khi gọi answer_turn và kết thúc khi nhận giá trị trả về. P95 là giá trị thứ 57 trong 60 mẫu đã sắp tăng dần. Các phép đo không bao gồm truy vấn PostgreSQL, đường truyền, suy luận Qwen, nhận dạng hay phát tiếng. Mỗi vai chỉ có hai câu khác nhau. Việc lặp lại phản ánh biến thiên thời gian xử lý trên máy thử và không làm tăng số câu độc lập. Chưa thể xếp hạng chất lượng giữa các vai từ bảng này.

Để đánh giá độc lập, người chấm cần giữ kín tập câu hỏi đến khi khóa phiên bản, ghi trước mã đối tượng, trạng thái, nguồn và hành động hợp lệ. Chấm riêng câu trả lời đúng, từ chối đúng, yêu cầu làm rõ và chọn sai đích. Với MT2-05, báo cả số lượt được giao, số thành công khai báo và số thành công có mã nghiên cứu, đồng thuận, thời lượng cùng tham chiếu bằng chứng. Giữ các lượt thiếu hồ sơ trong mẫu số.

#### 4.2.15. Từ lỗi diễn đạt đến ca hồi quy

Trên bản 7a3b17f, phân loại từ và cấu hình có Qwen đều sai hai câu trong tập chuyển giao. “Chỉ mình tới máy lạnh 02” cần đích AC-02. “AC 02 có nhiệm vụ gì?” cần nội dung về chức năng, không cần đích nhìn. Khi sửa hai mẫu ý định, thử thêm dạng không dấu “chi em den AC 01” phát hiện từ “den” có thể bị hiểu là vật chiếu sáng. Bộ phân giải chỉ bỏ qua nghĩa này khi có cấu trúc chỉ đường kèm mã hoặc tên điều hòa phù hợp.

Trên Windows với Python 3.11.11 và danh mục mô phỏng tại 3904347, cùng 24 câu cho 20 câu đúng theo luật và 24 câu đúng khi kết hợp phân loại từ. Hai ví dụ sai đã tham gia sửa thuật toán nên kết quả mới chỉ đo khả năng tránh tái phát lỗi. Không suy ra độ chính xác trên cách diễn đạt chưa gặp. Những bảng trước giữ nguyên số liệu của từng mốc.

#### 4.2.16. Đánh giá có đối chứng cần thực hiện

Đề xuất khóa 180 câu trước thử độc lập, gồm hướng dẫn 25, công dụng 25, trạng thái 25, nhân vật 20, nhiều lượt 20, thay thế 20, mơ hồ hoặc ngoài phạm vi 25 và giọng nói 20. Người chấm độc lập giữ đáp án, loại câu trùng bộ phát triển, lưu mã kịch bản, phiên bản nguồn, vai nhận, đích cho phép và kết quả mong đợi. Đổi trạng thái của máy gốc giữa đề xuất và xác nhận để kiểm tra phản ứng khi mất căn cứ. Chấm riêng đúng vai, đúng dữ kiện, đúng đích, yêu cầu làm rõ, từ chối hợp lệ và độ trễ. Câu sai do nhận dạng cần thử lại bằng chữ để tách lỗi âm thanh khỏi lỗi lập kế hoạch.

So sánh luật, phân loại từ và cấu hình Qwen trên cùng ảnh chụp dữ liệu và thứ tự câu được cân bằng. Để đo lợi ích cho người dùng, so sánh tìm kiếm thủ công với trợ lý, hoán đổi thứ tự giữa người tham gia và dùng cặp nhiệm vụ tương đương. Báo số thành công, mẫu số, thời gian và số lần cần trợ giúp cho từng điều kiện. Đây là thiết kế bổ sung, chưa phải kết quả và không thay đổi protocol MT2-05.

### 4.3. Đối chiếu KPI

Đọc ngược từ [TC-18–20](../testing/D08-TEST-RTM.md#review-240087f) qua UC-22/23 và FR-21/22 cho thấy giới hạn của kết luận. Với MT1, đối chiếu UUID và version kiểm được quan hệ trong một phòng synthetic, còn thiếu kiểm kê thực địa. Với MT2, thao tác xác nhận được kiểm ở browser fixture, còn thiếu trải nghiệm trên thiết bị thật. Với MT3, M4 kiểm được phiên và đối chiếu báo cáo riêng, mới kiểm vai thực thi trên phiên Product thử nghiệm, chưa có mẫu người tham gia. Ba kết luận này bổ sung cho ma trận dưới đây, không thay đổi ngưỡng hoặc protocol.

| KPI và yêu cầu gốc | Ca kiểm tra và bằng chứng | Điều kiện còn thiếu |
| --- | --- | --- |
| MT1-01 · ≥3 phòng thật | TC-02, TC-17. D08 G21 và smoke main e6b267f, 1 phòng P507. | Chưa đủ điều kiện. Hai phòng, quyền và các lượt đi đủ phạm vi. |
| MT1-02 · ≥20 định danh thật có tương tác | TC-03, TC-17. C4-INV-01, 20 ứng viên PENDING, Room Package p507-r5-synthetic-v1 tại e6b267f. | Chưa đủ điều kiện. Định danh từng vật và quyền kiểm tại phòng. |
| MT1-03 · ≥3 loại có nguồn | TC-05, TC-09. D08 test_p507_browser_three_types và Admin Shared Viewer mốc 05cf80d, fixture synthetic. | Có kết quả kỹ thuật một phần. Ba nguồn quan sát thực được duyệt. |
| MT1-04 · Mỗi mẫu hợp lệ ≤5 s | TC-17. D08 G21 và ba lượt đo từ thao tác lưu đến hiển thị, phạm vi tổng hợp. | Chưa đủ điều kiện. Biến đổi thật, t0–t4, độ lệch đồng hồ và workload được duyệt. |
| MT2-01 · Tham quan desktop và mobile | TC-02, TC-17. Smoke R5/Admin e6b267f; Guest mobile fixture D08 G22/G23. | Có kết quả kỹ thuật một phần. Đủ hành trình desktop/mobile và phạm vi phòng được duyệt. |
| MT2-02 · AR và VR vật lý | TC-06, TC-17. D08 G22 IWER và 9/9 ca vòng đời có kiểm soát. | Có kết quả kỹ thuật một phần. Galaxy A17 5G và kính tương thích, quyền cấp phiên. |
| MT2-03 · ≥30 FPS, tải ≥3 phòng, ≥20 ID | TC-17. C4-GPU-01 P507-MOVE-v1/run-02, a01ac8c, 6 × 120 s rAF. | Chưa đủ điều kiện. Thiết bị và tải đại diện. |
| MT2-04 · VR ≥72 FPS | TC-17. D08 G22 chỉ có IWER. | Chưa đủ điều kiện. HMD, Hz đã chọn, timing và khung hình bỏ hoặc tái tạo. |
| MT2-05 · ≥90% trên ≥15 người đồng thuận | TC-17. Phiếu pilot T1/T2/T3, kiểm công thức bằng dữ liệu giả. | Chưa đủ điều kiện. Phê duyệt quy trình và thử với người tham gia. |
| MT3-01 · Đúng phiên, sự kiện, scope và thứ tự | TC-12, TC-13. MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 e6b267f; C4-BR-01 và thử khởi động lại ngày 17/12 riêng. | Có kết quả kỹ thuật một phần. Quy trình và chính sách dữ liệu thực được duyệt. |
| MT3-02 · Reload/retry giữ ngữ cảnh, không trùng | TC-12, TC-13. MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 e6b267f, reload và offline; G10 kiểm recovery fixture. | Có kết quả kỹ thuật một phần. Đủ điều kiện view, proof, storage và reconnect theo protocol. |
| MT3-03 · ≥99% ID hợp lệ | TC-12, TC-17. MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 e6b267f, 1.080/1.080 tại P507. | Có kết quả kỹ thuật một phần. Nhiều vật/phòng, timeout và out-of-order, hạn flush được duyệt. |
| MT3-04 · Xuất ≥50 phiên, khớp dữ liệu gốc | TC-14, TC-17. C4-API-01 a01ac8c, job 151108449912, 50/100/1.000; trình duyệt e6b267f là 30 phiên riêng. | Có kết quả kỹ thuật một phần. Nghiệm thu theo protocol và quyền đối với mẫu thật. |

Chuỗi truy vết dưới đây nối mục tiêu ở 1.2 với phần phân tích, triển khai và kết quả. Mỗi kết quả giữ điều kiện của phép kiểm đã chạy.

| Mục tiêu | Yêu cầu và thiết kế | Điểm triển khai và giao diện | Phép kiểm và nhận định |
| --- | --- | --- | --- |
| MT1 · Định danh và đồng bộ quan sát | FR-03/05/10/11/12, DR-01/02 · UC-03/05/10/11/12/19 · DIA-18/21/45, Catalog/Room Package và current/history/outbox trong D05 | `mappingAdapter.ts`, `adminP507Sync.ts` và Admin Shared Viewer, xem 3.3.3 và 4.1.1 | TC-03/05/10/11/15/17. Đã kiểm ánh xạ, từ chối xung đột và cập nhật mô phỏng. Còn nguồn, kiểm kê, phòng thật và chuỗi t0–t4. |
| MT2 · Tham quan và tương tác | FR-01/02/03/04/06/07, NFR-01/05 · UC-01–04/06/07 · DIA-17/19/28, Room Package và adapter | `ViewerPage.tsx` và runtime P507. Xem Viewer và fallback ở 4.1.1 | TC-01–04/06/07/16/17. Có Web3D, pilot callback một phòng và lifecycle XR kiểm soát. Còn tải, thiết bị và tác vụ có người tham gia. |
| MT3 · Lưu vết và báo cáo | FR-16/18 · UC-16/18 · DIA-27/29/42, session, lượt ghé và event trong D05 | `useProductVisitor.ts`, `product_visitor.py`, `product_reports.py`. Xem panel Phiên và Admin ở 4.1.1 | TC-13/14/17. Có oracle API và trình duyệt ở hai phạm vi riêng. Còn protocol với tải và dữ liệu được phép. |

UC-17 (Câu hỏi và Phản hồi) và UC-22/23 (agent thử nghiệm) có đường kiểm riêng. Chỉ số gửi nội dung, hỏi đáp và voice dùng để đánh giá các chức năng tương ứng, còn kết luận MT1–MT3 dùng ma trận KPI ở trên. [RTM đầy đủ](../testing/D08-TEST-RTM.md#ma-trận-truy-vết-yêu-cầu)

### 4.4. Diễn giải và thiết kế phép đo tiếp theo

MT1-04 có nguy cơ bị đánh giá quá cao nếu bắt đầu bấm giờ sau khi người vận hành đã nhập xong. Theo protocol, ghi t0 khi nguồn ghi nhận thay đổi, t1 khi bắt đầu nhập, t2 khi commit, t3 khi nhận tín hiệu WebSocket tương ứng và t4 khi frame áp dụng đúng giá trị. Ghép cursor với audit và snapshot để kiểm ID/version. Hiệu chỉnh offset trước và sau, lưu sai số, mạng, mẫu lỗi, phân vị và cực đại. Tách thời gian chờ người nhập, nhập đến commit và commit đến frame. Nếu riêng thời gian chờ nhập đã vượt 5 giây, tăng tốc kết xuất không thể cứu mẫu đó. Không có t0 thì không kết luận đạt.

Với MT2, ghi CPU/GPU, hệ điều hành, trình duyệt, độ phân giải kết xuất, chất lượng, cache, mạng và điều kiện nhiệt. Giữ đề xuất warm-up 30 giây, ba lượt 120 giây trên tuyến cố định theo điều kiện cold/warm, chờ duyệt cửa sổ kết luận. Lưu frame time gốc và khung chậm bên cạnh trung vị. Với thử tác vụ, tách mã nghiên cứu khỏi đồng thuận, ấn định điểm bắt đầu, điều kiện thành công, giới hạn trợ giúp và thời gian trước khi thử. Báo riêng từng tác vụ và nhóm thiết bị.

Với MT3, cố định danh sách kỳ vọng trước khi gửi. Thử online, offline, timeout, retry, reload và đảo thứ tự theo protocol. Sau hạn flush đã duyệt, đếm mỗi ID đúng scope và nội dung một lần. Ghi riêng ID thiếu, ngoài tập, trùng và sai trường. Với 1.000 ID, cần ít nhất 990 khớp. So sánh theo từng phiên trước khi cộng tổng vì hai phiên lệch ngược chiều có thể cho tổng đúng. Fixture demo không chứng minh hành vi của 50 người dùng hay của một cohort sản phẩm khác.

## Kết luận

Kết quả kỹ thuật cho thấy có thể kiểm tra độc lập ánh xạ và xử lý phản hồi đến muộn mà không cần quan sát vật thật. Kiểm tra hai tab đã nối được quan sát synthetic tới đúng vật mà vẫn giữ góc nhìn. Lỗi ghép trang lịch sử cho thấy tính đúng ở DB chưa đủ bảo đảm tính đúng trên màn hình. Lỗi thiếu info_open cho thấy phải quan sát cả thao tác trước khi gửi dữ liệu. Ngoài ca chức năng, oracle trình duyệt kiểm đúng 1.080 sự kiện của 30 phiên tổng hợp một phòng, một đối tượng. Tải đại diện vẫn cần đo theo quy trình riêng. Phạm vi kết luận dừng ở mô phỏng và kiểm thử phần mềm. Muốn đánh giá bản sao số ở AIRC cần xác nhận thực thể, nguồn, quyền và nhịp quan sát trước khi diễn giải độ trễ hoặc độ trung thực. Chưa có căn cứ nghiệm thu trọn vẹn MT1–MT3.

- **MT1.** P507 đã có đường ánh xạ từ gói phòng tới hồ sơ và trạng thái có phiên bản. Phép kiểm hai tab cho thấy quan sát mô phỏng có thể tới đúng vật. Bước tiếp theo là đối chiếu tại phòng, xác nhận nguồn và quyền, rồi đo từ t0 tới t4.
- **MT2.** Đã kiểm hành trình Web3D và vòng đời XR trong môi trường kiểm soát. Pilot một phòng và số đo callback chưa trả lời yêu cầu về tải đại diện. Cần đo trên cấu hình đích và theo tác vụ đã duyệt.
- **MT3.** Đã đối chiếu phiên, sự kiện và bản xuất trong phạm vi synthetic. Phép kiểm PostgreSQL và trình duyệt xác nhận hai workload riêng. Các điều kiện còn thiếu của từng KPI nằm ở mục 4.3 và 4.4.

Phần hội thoại bổ trợ triển khai pilot theo luật và hồ sơ công khai. Fixture UC-22 kiểm chứng ánh xạ 150 mã và phản hồi theo trạng thái, điều kiện loại trừ, ngữ cảnh và chuyển vai. Kết quả bổ trợ các mục tiêu đề tài trong phạm vi dữ liệu synthetic. Đã thử planner theo luật với quan sát thay đổi ở môi trường synthetic. Trong 24 câu diễn đạt lại, cấu hình kết hợp đạt 22 câu và còn hai lỗi. Ký ức xuyên phiên chỉ có bộ mô phỏng trong phép kiểm. Chưa có bằng chứng để kết luận chất lượng của LLM, giọng nói trên thiết bị vật lý hoặc trải nghiệm của người tham gia độc lập.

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

11. W. Kritzinger, M. Karner, G. Traar, J. Henjes và W. Sihn (2018). [Digital Twin in manufacturing: A categorical literature review and classification](https://doi.org/10.1016/j.ifacol.2018.08.474). IFAC-PapersOnLine, 51(11), 1016–1022.
12. X. Zhang và cộng sự (2025). [A review of building digital twins: Framework and enabling technologies](https://doi.org/10.1016/j.jobe.2025.113117). Journal of Building Engineering, 111, 113117.

13. Lopez Garcia, I., Schott, E., Gohsen, M., Bernhard, V., Stein, B. và Froehlich, B. (2024). [Speaking with Objects: Conversational Agents’ Embodiment in Virtual Museums](https://ieeexplore.ieee.org/abstract/document/10765460). IEEE ISMAR. DOI 10.1109/ISMAR62088.2024.00042.

14. Choi, J.-W., Oh, S. và Kim, U.-H. (2026). Memory–Environment Dual-Grounding for Embodied Agents: Active Information Seeking Beyond Passive Observation. [Findings of EMNLP 2026](https://aclanthology.org/2026.findings-emnlp.16/), tr. 317–338. DOI 10.18653/2026.findings-emnlp.16. [SceneQueryPlanner](https://github.com/Choi-JaeWoo/SceneQueryPlanner).

15. Wu, D., Wang, H., Yu, W., Zhang, Y., Chang, K.-W. và Yu, D. (2024). LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory. ICLR 2025. arXiv:2410.10813. [LongMemEval](https://github.com/xiaowu0162/LongMemEval).

16. Burr, C., Enzer, M., Shepherd, J. và Wagg, D. Agentic Digital Twins: A Taxonomy of Capabilities for Understanding Possible Futures. Bản tiền ấn phẩm, 2026. [arXiv:2601.18799](https://arxiv.org/abs/2601.18799).

17. Y. Pan, M. Wang, L. Lu, R. Lamsal, E. Pärn, S. Zlatanova và I. Brilakis (2026). [LLM-enabled multi-agent framework for natural language interaction with graph-based digital twins](https://doi.org/10.1016/j.autcon.2026.106791). Automation in Construction, 106791.

18. [Chatty art labels: Evaluation of a conversational museum guide](https://www.sciencedirect.com/science/article/pii/S2212054826000925). Digital Applications in Archaeology and Cultural Heritage, 2026. Truy cập 29/12/2026.

19. J. Pang, Z. Xie, H. Han, Y. He, J. Wang và G. Liu (2026). [DNative-Twin: Decision Graphs and Digital Twins for Reconstructable Agentic Decisions](https://arxiv.org/abs/2609.03787). Tiền ấn phẩm, 03/09.
20. Y. Kim, J. Kim, G. Ryu và T. Woo (2026). [Design and Field Validation of a VR-Based RAG Historical NPC: Knowledge Grounding and Persona Grounding Can Fail Independently](https://doi.org/10.3390/app162110707). Applied Sciences 16(21), 10707.
21. J. Roy (2026). [SCOPE-DT: Dependency-Aware Authority Containment and Recovery for Agentic Digital Twins](https://arxiv.org/abs/2611.38064). Tiền ấn phẩm, 26/11.
22. E. Guiffo Kaigom (2026). [From AI/machine learning to governed action: a datadriven microservice-based architecture for cognitive agentic digital twins](https://arxiv.org/abs/2612.35342). Tiền ấn phẩm, 21/12.
23. Eclipse Ditto. [Twin và live trong giao thức Ditto](https://github.com/eclipse-ditto/ditto-website/blob/master/intro-overview.html.md) và [phân biệt kênh](https://github.com/eclipse-ditto/ditto-website/blob/master/protocol-twinlive.html.md). Tài liệu triển khai, truy cập 31/12/2026.
24. Sierra Research. [τ²-bench, Evaluation](https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md). Tài liệu mã nguồn mở, truy cập 31/12/2026.

## Phụ lục A. Tái lập

Phép thử tích hợp ngày 21/12 chạy trên mã ứng dụng `806044d0bf13633e6dd79bb330b4d40961eab2f3`. Một ca fixture legacy được bỏ qua ở chế độ bản dựng P507. Dấu vết SHA-256 của bản ghi thử là `325aac986a90d5c3317658b01a5388d06b34187bb89aaa1bc49bdedb3676cab7`.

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

Đối chiếu agent từ `apps/api` bằng `python -m pytest -q tests/test_agent_benchmark.py tests/test_agent_provider.py`. Tái lập giới hạn định tuyến bằng `initial("P507")`, 150 khóa trong sidecar R5 và `resolve(guide, question, directory, None)` với nhóm câu TC-18. Đây là phép kiểm resolver. Kiểm ảnh hưởng Product qua hai chế độ E2E theo D08. Lưu tập câu, cấu hình, thời điểm, SHA và scope cùng kết quả.

## Phụ lục B. Hồ sơ cần thu

Dùng [phiếu thực địa hiện hành](../closure/FIELD-AND-KPI-PROTOCOL.md) cho từng phòng và tài sản. Gắn mã phiếu với phiên bản gói, nguồn, quyền và phép đo tương ứng. Dùng [kịch bản M7](THESIS-AND-DEMO.md) để diễn tập. Hình thức trình bày chờ hướng dẫn HUS.

### Đối chiếu ba tài liệu mẫu

Các tài liệu sau hướng dẫn cách tổ chức lập luận. Mã nguồn, đặc tả và [kết quả thử của AIRC](../testing/D08-TEST-RTM.md#review-240087f) là căn cứ cho hành vi và số liệu. Không sử dụng ảnh của đề tài mẫu hoặc coi mẫu là quy định của HUS.

| Tệp đã đọc | Vị trí đối chiếu | Cách áp dụng |
| --- | --- | --- |
| `Cam-nang-khoa-luan-IT-tinhting.pdf` | Tr. 37–45, §3.2.1–3.2.6, đặc biệt tr. 40–41. Tr. 50–56, §3.3.1–3.3.3. Tr. 63–67, §4.1, §4.2 và kết luận. | Kiểm điều kiện trước và sau ở §3.2.4, nối từng bước với DIA-46, lần theo tệp ở §3.3.2 và đối chiếu kết luận với ba mục tiêu ở §1.2. |
| `Khoa-luan-9.2-bao-cao-tinhting.pdf` | Tr. in 41, 50, 69–70 và 79–80 tương ứng trang PDF 46, 55, 74–75 và 84–85. Đối chiếu UC-07, biểu đồ 3.12 và 3.14, hình 4.2. Thảo luận và kết luận ở tr. in 91–95, PDF 96–100. | Theo dõi một chức năng từ điều kiện đầu đến thao tác tiếp theo trên màn hình. Áp dụng cho hành trình chọn máy, hỏi và hủy ở §4.1.1. Giữ Chương 4 của AIRC vì tiêu đề ở trang PDF 84 của mẫu lệch với số mục 4.1. |
| `Folder-khoa-luan-mau-tinhting.zip` | Từ gốc `khoa-luan-folder-mau/`, xem `02-bao-cao/chuong-1.md`, `02-bao-cao/chuong-3.md`, `02-bao-cao/chuong-4.md`, `02-bao-cao/ket-luan.md` và `.agents/skills/kl-do-khop/SKILL.md`, mục 1–5. | Đọc ngược từ kết quả tới yêu cầu ở §4.2.7. Các tệp chương là khung đề mục. Không lấy số liệu thực nghiệm từ đó. |

### Tái lập pilot Gói 2

Phạm vi P507 synthetic opt-in. `plan_journey` áp tập loại trừ trước khi đọc trạng thái, đọc ứng viên bằng `RoomTools.observations` rồi chọn từ trạng thái sẵn sàng có nguồn. Ví dụ, nếu cả AC-01 và AC-02 sẵn sàng nhưng khách loại AC-01, tập hợp lệ chỉ còn AC-02. Nếu lần xác nhận cho thấy AC-02 vừa đổi sang bảo trì, hệ thống lập lại trên cùng tập hợp lệ và kết thúc với thông báo không còn đích. Các điều kiện dừng gồm xác nhận thành công, không còn ứng viên có căn cứ, hai lần replan, tối đa 30 lượt công cụ và deadline 2 giây. Đây là giới hạn kiểm trong tool tại các điểm đọc; câu SQL đang chạy không bị hủy bởi đồng hồ Python. `plan_for_synthetic_subject` đọc sở thích từ adapter tạm trong nghiên cứu, ngoài đường Product. Chi tiết fixture PostgreSQL commit thay đổi từ session thứ hai trong cùng request và lệnh chạy ở D08.

Ví dụ ở fixture seed 507: Guide thấy AC-01 available tại version 1, đọc lại nhận maintenance tại version 2, bỏ bước cũ và lập lại với AC-02 nếu phiên bản hiện hành ghi available. Nếu không có ứng viên có căn cứ, kết thúc ở trạng thái thiếu dữ liệu. Mỗi lượt bị chặn bởi 30 lời gọi công cụ, tối đa 2 lần lập lại và ngân sách hợp tác 2 giây. Đây là điều phối theo luật có giới hạn. Nhiệm vụ qua nhiều request và ghi nhớ bền vững cần quyết định API, consent và schema riêng. [D04](../design/D04-SDD.md#phạm-vi-triển-khai-gói-2) · [D08](../testing/D08-TEST-RTM.md#bằng-chứng-gói-2-trên-cloud)

## Phụ lục C. Phiếu thử hành trình và câu hỏi sau thử

Phiếu bổ trợ cho quy trình thực địa đã xác định. Dùng mã phiên ngẫu nhiên, ghi loại thiết bị, phiên bản gói và thời gian bắt đầu, kết thúc. Trước phép thử, giải thích mục đích và quyền dừng. Chỉ ghi sự kiện hoặc chỉ số hội thoại khi người dùng đã đồng ý với đúng phạm vi. Không nhập họ tên, email, âm thanh hay nội dung riêng tư vào phiếu. Không ép người dùng đồng ý để được tham quan.

| Mã | Việc giao cho người tham gia | Dấu hiệu quan sát cần ghi | Kết quả và thời gian |
| --- | --- | --- | --- |
| N1 | Tìm điều hòa số 02 và mở thẻ | Đúng mã AC-02 trên thẻ và trong cảnh | |
| N2 | Hỏi hướng dẫn viên vị trí điều hòa, chọn máy số 02 rồi nhìn tới vật | Phân biệt được hai mã và chủ động xác nhận hướng nhìn | |
| N3 | Xem thông tin phòng, tìm giảng viên rồi quay lại hướng dẫn viên | Đổi đúng vai, trở về được và không cần hỗ trợ | |

Ghi từng bước thành công, phải trợ giúp, bỏ cuộc hay lỗi kỹ thuật. Tách sự cố môi trường khỏi lỗi chọn vật. Không đưa phiếu trống vào mẫu số. Phiếu này chưa phải kết quả khảo sát và không thay thế quy trình của MT2-05.

1. Bạn dựa vào chi tiết nào để phân biệt hai điều hòa?
2. Khi nào bạn biết hệ thống đang dùng thông tin cũ?
3. Sau khi nhấn nút nhìn tới vật, bạn nghĩ ai đang trả lời?
4. Lúc nào bạn thích dùng chữ hơn dùng giọng nói?
5. Thao tác nào cần thay đổi để bạn có thể tự làm lại hành trình?
