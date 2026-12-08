# D04 — Kiến trúc và thiết kế hệ thống

**Phiên bản 1.8 · 08/12/2026 · IN_REVIEW**

## Bối cảnh và ranh giới hệ thống

Khách và quản trị viên truy cập AIRC WebXR từ trình duyệt. Trang tham quan hiển thị cảnh P507 và dữ liệu được công bố. Trang quản trị xác thực người dùng trước khi đọc hoặc ghi dữ liệu riêng. Người bảo trì chuẩn bị gói phòng, kiểm tra tính toàn vẹn và đưa phiên bản được chọn vào hoạt động. Đại diện AIRC chịu trách nhiệm xác nhận dữ liệu và quyền sử dụng ngoài hệ thống.

Sơ đồ bối cảnh cho thấy bốn vai trò và luồng trao đổi với hệ thống. Sơ đồ thành phần tiếp theo chỉ ra nơi giao diện đọc dữ liệu, trình duyệt dựng cảnh, và máy chủ chịu trách nhiệm kiểm quyền. Cảnh và danh mục được tải riêng để danh sách vẫn hữu ích khi phần hiển thị 3D gặp lỗi.

<!-- publication:diagram DIA-01 -->

<!-- publication:diagram DIA-02 -->

## Lý do chọn kiến trúc

| Quyết định | Lý do và hệ quả |
| --- | --- |
| React, TypeScript và Vite cho ứng dụng trình duyệt | Trang thông tin, danh mục và quản trị dùng chung thiết kế. Các điều khiển 3D có vòng đời riêng. Vite hỗ trợ chế độ phát triển và tạo bản trình diễn cục bộ. |
| Three.js, React Three Fiber và WebXR | Một mô hình có thể dùng trong Web3D và các chế độ nhập vai khi trình duyệt hỗ trợ. AR và VR vẫn phụ thuộc thiết bị, quyền và điều kiện môi trường. |
| FastAPI theo kiến trúc nguyên khối mô-đun | Danh mục, xác thực, trạng thái và báo cáo có ranh giới trách nhiệm riêng. Các nghiệp vụ dùng chung giao dịch có thể triển khai trong một ứng dụng. Bộ phát realtime hiện phục vụ một tiến trình. |
| PostgreSQL | Khóa và giao dịch giữ nhất quán định danh, quan sát, lịch sử và các thông báo đang chờ phát. Khi mất kết nối, trạng thái có thể đọc lại từ dữ liệu bền vững. |
| Blender và GLB chuẩn bị trước | Nhóm dựng cảnh có thể làm việc độc lập. Máy chạy sản phẩm chỉ cần tệp đã kiểm tra. Phiên bản mô hình và danh mục gắn với nhau bằng gói phòng. |

### Các phương án đã được xem xét

Thử nghiệm trình dựng đặt cùng một nhu cầu hiển thị cảnh và dữ liệu lên hai hướng đã triển khai thử, React Three Fiber với WebXR và Meta IWSDK. Báo cáo chọn hướng thứ nhất cho giao diện có phần thông tin chạy cùng DOM, khả năng kết hợp với các trang React và cách gắn metadata với phần tử quản lý. IWSDK được giữ làm phương án đối chứng về ECS và điều khiển nhập vai. Kết quả thử nguyên mẫu không dùng để kết luận ưu thế hiệu năng trên thiết bị thật. [Nghiên cứu công nghệ](../07-technology-research.md) · [So sánh PoC trình dựng](../11-renderer-poc-comparison.md).

Giao diện dùng cảnh và bảng thông tin song song. Khách có thể đối chiếu đối tượng từ danh sách khi cảnh gặp sự cố, còn nội dung, tiêu điểm bàn phím và điều hướng của trang vẫn nằm trong trình duyệt. Hướng dẫn theo tuyến là chế độ phụ theo ADR. Bố cục này giảm phụ thuộc của thông tin vào thiết bị nhập vai.

Máy chủ giữ ranh giới mô-đun trong cùng tiến trình để các thay đổi trạng thái, lịch sử và hàng phát tin có một giao dịch chung. REST phù hợp với thao tác yêu cầu–phản hồi có quyền xác định, còn WebSocket gửi thay đổi sau khi lưu. Khi kết nối lại, dữ liệu đọc bền vững là điểm xuất phát trước khi nhận thay đổi mới. Phương án triển khai phân tán cần một quyết định riêng nếu yêu cầu vận hành đòi hỏi quy mô hoặc cô lập dịch vụ lớn hơn.

GLB là hiện vật giao với ứng dụng, theo phương án dựng trước bằng Blender. Kiểm tra tệp và định danh diễn ra trước điều chỉnh trực quan trong lúc chạy, nhờ đó một bản gói có thể được tái lập và đối chiếu. Bố cục mô phỏng có điều chỉnh so với kích thước khảo sát sơ bộ. [ADR lựa chọn công nghệ](../decisions/0001-technology-options.md) · [Phương án kiến trúc đã nghiên cứu](../09-architecture-options.md) · [Quyết định khóa mô hình](../decisions/P507-R5-ACTIVE-BASELINE.md).

## Thành phần và trách nhiệm

- **Giao diện trình duyệt.** Trang chủ và Không gian giúp khách chọn phòng. Trang tham quan quản lý góc nhìn, thao tác, dữ liệu công khai và chuyển chế độ XR. Trang quản trị nhận tín hiệu thay đổi theo phiên đã xác thực và đọc lại dữ liệu riêng.
- **Máy chủ ứng dụng.** FastAPI kiểm quyền và điều phối nghiệp vụ qua các mô-đun danh mục, trạng thái, xác thực, phiên khách, phản hồi và báo cáo. API trả thông tin lỗi theo từng trường hợp. Các API chỉ xuất hiện trong cấu hình được phép.
- **Dữ liệu bền vững.** PostgreSQL giữ liên kết phòng, đối tượng, phiên bản, lịch sử và dữ liệu báo cáo. SQLAlchemy quản lý giao dịch. Alembic quản lý thay đổi cấu trúc theo thứ tự.
- **Tài nguyên mô hình.** Gói phòng mô tả tệp, phiên bản, định danh và các ràng buộc để mô hình được liên kết đúng với danh mục. Trình duyệt kiểm tra tính toàn vẹn trước khi hiển thị.

<!-- publication:diagram DIA-09 -->

<!-- publication:diagram DIA-10 -->

## Trao đổi dữ liệu trong lúc tham quan

Khi khách mở P507, giao diện đọc danh mục của phòng và tải từng trang đối tượng. Giao diện kiểm tra tập mã, nguồn, loại và phiên bản để bảo đảm mỗi đối tượng trong cảnh được ghép với hồ sơ đúng. Chỉ sau khi đối chiếu thành công, giao diện đăng ký luồng thông tin công khai theo UUID của phòng.

Máy chủ gửi một bản trạng thái đầy đủ, sau đó gửi từng thay đổi theo thứ tự. Giao diện phát hiện bản tin thiếu hoặc sai thứ tự, đánh dấu trạng thái đã cũ và kết nối lại để đồng bộ. Bộ đệm phía trình duyệt giữ dữ liệu gần nhất trong lúc chờ. Với trang quản trị, kênh riêng gửi tín hiệu thay đổi. Chi tiết được đọc lại qua API có xác thực.

Khi người bảo trì công bố quan sát mẫu, máy chủ lưu trạng thái hiện hành, lịch sử, vị trí đồng bộ và bản ghi chờ phát trong cùng giao dịch. Bộ phát chỉ xử lý thông báo đã được ghi. Các sơ đồ ánh xạ và đồng bộ dưới đây giải thích vì sao cảnh 3D có thể dùng được trong khi tình trạng đối tượng chưa được xác minh. [Thiết kế giao diện lập trình](D06-INTERFACES.md).

<!-- publication:diagram DIA-18 -->

<!-- publication:diagram DIA-30 -->

## Cấu hình truy cập Guest Preview

Khi được cấp quyền công bố, điện thoại có thể kết nối qua cổng HTTPS theo phạm vi phê duyệt. FastAPI phục vụ giao diện đã build và API đọc dưới cùng origin. Guest Preview xác minh Host, Origin và đường dẫn ở biên ứng dụng. WebSocket đọc chỉ nhận room ID của P507 và dùng cùng dữ liệu công khai với REST. Cấu hình dùng tiến trình loopback và cơ sở dữ liệu P507 dùng một lần, tách khỏi launcher Windows và dữ liệu của chủ dự án.

Máy chủ lấy manifest và GLB theo Room Package đã đăng ký. Frontend kiểm hash và dùng adapter P507 để đối chiếu mã đối tượng. Admin, ghi phiên, gửi câu hỏi, đánh giá và báo cáo nằm ngoài phạm vi truy cập khách. Cổng HTTPS chỉ mở sau khi người vận hành xác nhận quyền đối với mô hình và dữ liệu.

Ở mỗi giao dịch đọc, máy chủ kiểm tra đúng phòng, tập đối tượng và phiên bản gói đã đăng ký. Khi dữ liệu thay đổi ngoài phạm vi, yêu cầu đọc dừng an toàn. Kết nối trạng thái cũng kiểm trên từng lần lấy ảnh chụp trạng thái hoặc phát lại thay đổi. Khách có thể kết nối lại khi người vận hành khôi phục bộ dữ liệu đúng.

<!-- publication:diagram DIA-44 -->

## Mô hình, định danh và trải nghiệm WebXR

P507 R5 Compact có 150 đối tượng đã bố trí và hai mã được giữ cho đối tượng chưa bố trí. Mỗi đối tượng có một mã mô hình. Khi đối chiếu với danh mục, UUID cho biết bản ghi tương ứng trong cơ sở dữ liệu. Các vật trang trí không có định danh riêng để mở thông tin hoặc cập nhật trạng thái.

Trình tải `load.ts` kiểm phiên bản gói, số byte, mã băm, định danh và giới hạn hình học của tệp nguồn. Sau đó `visualAlignment.ts` điều chỉnh một số cụm nội thất và vùng va chạm dùng lúc hiển thị. `visualArtwork.ts` sinh chữ và minh họa mô phỏng. Khâu căn chỉnh giữ tệp nguồn để có thể phục hồi và kiểm tra lại.

Bộ điều khiển Web3D quản lý chuột, bàn phím và các giới hạn di chuyển. Khi có khả năng mở AR hoặc VR, khách chủ động yêu cầu phiên. Bộ điều khiển nhập vai phụ trách vị trí đặt mô hình trong AR và thao tác bằng thiết bị điều khiển VR. Khi rời phòng, hệ thống hủy yêu cầu đang chờ, đóng kết nối và giải phóng tài nguyên. Các sơ đồ vòng đời chỉ ra điểm kiểm tra, điều kiện chuyển chế độ và đường phục hồi.

<!-- publication:diagram DIA-17 -->

<!-- publication:diagram DIA-28 -->

## Phiên tham quan, phản hồi và báo cáo

Một phiên ghi trải nghiệm gồm một hoặc nhiều lượt ghé. Mỗi lượt ghé giữ phòng và phiên bản gói đang hoạt động khi bắt đầu lượt. Mỗi sự kiện có mã riêng. Khi kết nối bị gián đoạn, giao diện giữ những sự kiện còn chờ xác nhận và dùng lại mã cũ ở lần gửi sau.

Khách cấp đồng thuận riêng khi gửi câu hỏi hoặc đánh giá. Máy chủ quản lý quyền gửi và quyền xóa của từng lượt. Quản trị viên xử lý câu hỏi theo phiên bản và có nhật ký. Báo cáo dùng dữ liệu mẫu, đếm phiên phân biệt và lọc theo thời gian UTC, phòng và quyền xuất.

## Bảo mật, vận hành và giới hạn

Bản hiện hành phục vụ trên địa chỉ cục bộ. Giao diện, API và luồng dữ liệu cùng nguồn truy cập. Máy chủ kiểm phiên, nguồn yêu cầu và mã chống giả mạo khi thay đổi hoặc xuất dữ liệu riêng. Phạm vi công khai được lọc tại API và luồng phát tin. Dữ liệu dành cho thử nghiệm và phiên trình diễn có phạm vi riêng.

Thiết kế hiện tại dành cho một môi trường trình diễn và một tiến trình phát thông báo. Cần quyết định riêng về quyền dữ liệu, nguồn trạng thái thật, thực địa, mở rộng nhiều phòng và cụm triển khai. [Chính sách dữ liệu khách](../closure/VISITOR-POLICY.md) · [Triển khai](../deployment/D09-OPERATIONS.md).

<!-- publication:diagram DIA-13 -->

## Cấu thành cảnh và quyền chỉnh bố trí (TO-BE)

<!-- publication:diagram DIA-47 -->

Chọn nền Room Package R5 đã kiểm toàn vẹn, cộng lớp đối tượng động độc lập. Mỗi lần kích hoạt tạo revision bất biến gồm định danh nền, bộ asset theo digest, danh sách UUID và phép đặt. Catalog tiếp tục cấp identity. Viewer ghép hai lớp trong cùng runtime. Quyết định và kết quả đọc GLB được trình bày trong [thiết kế P507](../decisions/P507-MANAGED-DIGITAL-TWIN.md) và [bằng chứng khảo sát R5](../evidence/P507-R5-OBJECT-AUDIT.md).

| Phương án | Hệ quả đối với P507 | Áp dụng |
| --- | --- | --- |
| Nền R5 và lớp động | Giữ hình học và các hiệu chỉnh R5; thêm asset riêng, có thể phục hồi bằng con trỏ revision. Cần manifest ghép, kiểm collision và giới hạn tài nguyên cộng dồn. | Đề xuất cho đối tượng mới hoặc INFO_ONLY không có biểu diễn baked. |
| Tách GLB theo đối tượng | Có thể chỉnh từng phần sau khi xử lý đồng sở hữu mesh, bóng, bề mặt đỡ, mapping và batching. Nhiều request/asset có thể tăng chi phí tải và duy trì. | Cân nhắc khi cần di chuyển đối tượng đã baked và đã chứng minh parity. |
| Sinh lại toàn gói | Xuất lại Blender để xử lý bố trí phụ thuộc và hình học ghép. Đòi hỏi tái kiểm bộ export, mapping, hình ảnh, navigation và XR. | Dùng cho thay đổi nền có phê duyệt riêng. |

Ở đợt này, đối tượng frozen được sửa thông tin và trạng thái. Archive danh mục riêng đóng nghiệp vụ; hình học nền, khả năng đi lại và khả năng chọn theo mapping frozen tiếp tục hoạt động với thông tin phù hợp audience. Di chuyển, thay mesh hoặc loại khỏi nền cần dẫn xuất được thẩm định riêng. Ghế R5 vẫn dùng runtime ghế hiện hành.

Dùng hệ survey tay phải tính bằng mét (X, Y mặt sàn, Z hướng lên), TRS lưu theo pivot điểm chạm sàn đã chuẩn hóa, yaw quanh +Z, scale đều dương trong khoảng 0,25–4. Runtime quy đổi một lần sang Three (x, z, −y); chiều cao thông tin lấy từ bounds đã kiểm sau scale. Bản đầu hỗ trợ đặt sàn. Backend tính footprint lồi bao hình học theo scale/yaw, kiểm thể tích phòng, chồng với proxy vật cản, vùng quét cửa/ghế, spawn và các tuyến sẵn có. Dùng cùng dữ liệu collider đã hiệu chỉnh cho validator và Viewer; giữ kích thước tác nhân và các tuyến kiểm R5. Di chuyển đầu vào và kiểm đường đi dùng hình học xác định từ cùng revision và epsilon được ghi trong bộ test, kể cả tiếp xúc biên. Không đưa archive trong Visitor thành thay đổi kết quả thống kê.

Viewer xây ứng viên ngoài scene đang hiển thị, kiểm toàn bộ asset và binding, rồi đổi scene, collider, selection index tại cùng ranh giới frame. Mỗi mesh thuộc một UUID qua binding server lập; tài nguyên dùng chung được giải phóng theo quyền sở hữu, asset riêng được hủy khi tải bị thay thế. Nếu tải ứng viên thất bại, dùng scene đã kiểm có nhãn cũ cho lượt đang mở, còn lần mở mới dùng fallback của Viewer khi không có cảnh hợp lệ. Phiên XR giữ revision đến khi thoát hoặc tải lại có xác nhận; lượt mới gắn revision mới. Trong AR, placement XR điều khiển gốc của cả phòng, không chuyển thành sửa tọa độ đối tượng. VR dùng cùng proxy va chạm theo room scale.

## Tham chiếu thực thi

| Thành phần | Điểm tra cứu |
| --- | --- |
| Điều hướng ứng dụng | [App](../../apps/web/src/app/App.tsx) và [điều phối cảnh P507](../../apps/web/src/runtime/p507/P507Stage.tsx) |
| Đối chiếu danh mục | [Bộ điều phối dữ liệu trang tham quan](../../apps/web/src/features/p507/useP507DigitalTwin.ts) và [bộ nhận thay đổi](../../apps/web/src/features/realtime/reducer.ts) |
| Quản trị | [Trang quản trị](../../apps/web/src/pages/AdminPage.tsx) và [giao diện ghi trạng thái](../../apps/web/src/pages/admin/AdminStatesTab.tsx) |
| Máy chủ và phát tin | [Khởi tạo API](../../apps/api/app/main.py), [giao dịch quan sát](../../apps/api/app/modules/state/service.py) và [bộ phát tin](../../apps/api/app/modules/realtime/dispatcher.py) |
| Dữ liệu | [Thiết kế cơ sở dữ liệu](D05-DATABASE.md) và [giao diện tích hợp](D06-INTERFACES.md) |

<!-- publication:diagram DIA-12 -->
