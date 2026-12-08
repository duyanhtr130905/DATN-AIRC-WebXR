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

Room Package R5 là nền cố định, lớp động ghép mô hình độc lập trong cùng Viewer Web3D/AR/VR. Kích hoạt tạo revision bất biến theo kênh, gắn nền, lớp động, projection Catalog và tập UUID được tương tác. Catalog vẫn cấp định danh. [Quyết định kỹ thuật](../decisions/P507-MANAGED-DIGITAL-TWIN.md) · [Khảo sát R5](../evidence/P507-R5-OBJECT-AUDIT.md)

| Phương án | Tác động và phạm vi |
| --- | --- |
| Nền R5 + lớp động | Giữ parity R5 và chỉnh đối tượng độc lập. Dùng manifest ghép, kiểm tổng tài nguyên, va chạm và navigation trước kích hoạt. |
| Tách GLB theo đối tượng nền | Phải xử lý đồng sở hữu mesh, bóng, bề mặt đỡ, ánh xạ và batching. Chỉ xem xét khi có nhu cầu di chuyển vật nền và quyền duyệt dẫn xuất. |
| Sinh lại cả gói | Cần xuất lại Blender và nghiệm thu mapping, hình học, collision, hình ảnh và XR. Dùng cho thay đổi cấu trúc nền được duyệt riêng. |

| Loại biểu diễn | Metadata và trạng thái | Archive | Upload/thay asset, placement, bỏ khỏi cảnh |
| --- | --- | --- | --- |
| Frozen/base | Sửa Catalog và ghi quan sát theo UUID đã có, phạm vi đọc theo projection. | Dừng sử dụng nghiệp vụ ở revision mới. Hình học và collider nền vẫn hiện. | Xem tài nguyên nền. Thay mesh, sửa transform hay bỏ hình học cần dẫn xuất được phê duyệt và kiểm lại. |
| Dynamic | Sửa metadata và quan sát. Binding của revision dùng UUID và asset đã kiểm. | Bỏ placement tương tác ở head mới. History và lượt ghé cũ giữ revision đã ghim. | Tải/chọn GLB, thay asset, di chuyển, xoay, scale; bỏ placement bằng archive hoặc nháp gỡ đặt có quyết định chuyển INFO_ONLY/NOT_MODELED cùng activation. |
| INFO_ONLY / NOT_MODELED | Metadata và trạng thái theo nguồn; hiển thị hồ sơ ở danh sách được cấp quyền. | Ẩn khỏi danh sách hoạt động, giữ lịch sử. | Được chuẩn bị asset trong nháp. Chỉ đưa lên scene qua placement hợp lệ và kích hoạt như dynamic. |

Với vật nền đã archive, Admin ghi rõ **Đã lưu trữ · hình học thuộc nền R5**. Viewer của revision mới loại vật khỏi danh sách chọn và tập UUID ghi sự kiện. Hit proxy vô hiệu cho nghiệp vụ; nếu camera/ray hit phần nền đó, panel chỉ hiển thị hướng dẫn chung về hình học nền, không resolve đối tượng phía sau xuyên qua bề mặt và không hiển thị State/Questions của vật đã lưu trữ. Bộ kiểm hash/mapping frozen vẫn xác nhận đủ ID gốc và giữ collider. Lượt đã ghim revision cũ dùng danh tính/lifecycle theo snapshot, hiển thị nhãn revision cũ, không lấy trạng thái hiện hành của UUID đã archive. Dẫn xuất tương lai cần provenance, mapping, collider, hình ảnh và quyền duyệt riêng.

## Luồng sản phẩm theo profile (TO-BE)

| Profile và audience | Đường dữ liệu và quyền |
| --- | --- |
| Local P507 · synthetic được phép | Admin tạo fixture synthetic có khai báo, xác thực nguồn/asset rồi kích hoạt riêng cho kênh `local_synthetic`. Room Context, Catalog projection và scene của kênh này dùng chung revision. Khách local dùng Viewer hiện hành để chọn UUID bằng Web3D/AR/VR. Visitor opt-in ghi lượt, sự kiện và câu hỏi theo revision; Feedback và Reports dùng phạm vi synthetic. |
| P507 · dữ liệu thật riêng | Operator nhập/đối chiếu nguồn, kiểm quyền và bằng chứng xác minh rồi kích hoạt kênh `operator_private`. Viewer hiện hành mở ngữ cảnh cần phiên Admin, chỉ cấp dữ liệu theo quyền riêng. Owner-entered giữ nhãn chờ xác minh. Visitor/Questions/Feedback/Reports cho khách thật phụ thuộc policy riêng và mặc định tắt trong thiết kế này. |
| Guest Preview hiện hành | Chỉ đọc danh mục, trạng thái và tài nguyên đã được cấp theo cấu hình Guest. Giữ nguyên allowlist và DB riêng. Việc kích hoạt local hoặc private không đổi dữ liệu Guest. |

Đích local dùng provenance synthetic tường minh lúc tạo fixture và kiểm cả asset, phép đặt, metadata được chiếu và trạng thái cho phép. Đích private có thể lưu đối tượng `unknown` để đối chiếu và chỉ đưa metadata/trạng thái thật đã xác minh vào projection đọc riêng khi có quyền. Runtime dùng một adapter theo Room Context. Không mở một luồng ghi sự kiện thứ hai. [D06](D06-INTERFACES.md) quy định giao diện, ghim revision và tương tác khi gián đoạn.

Ở mốc hiện hành, `open_visit` gọi `active_context` chỉ nhận room synthetic theo local guard; Admin tạo object `unknown`, và `MODELED` dựa trên `logical_id` synthetic. Ingest xác thực UUID qua membership của Room Visit. Thiết kế bổ sung resolver cho local synthetic composition và projection private riêng, giữ guard disposable, Origin, session proof, consent và allowlist Guest. [Visitor](../../apps/api/app/modules/product_visitor.py) · [Room Packages](../../apps/api/app/modules/room_packages.py) · [Admin Catalog](../../apps/api/app/modules/admin_catalog.py)

Viewer nạp ứng viên ngoài scene hiện tại, xác minh manifest, asset, binding và collision trước khi đổi tại ranh giới frame. Cảnh, bộ chọn, collider và panel cùng revision. Trong XR giữ revision đến khi thoát. AR đặt cả gốc phòng; VR dùng cùng collider. Tải lỗi giữ bản đã kiểm nếu còn quyền, nếu không mở fallback và tạm dừng thao tác liên quan cảnh. Hủy kết quả tải quá hạn và thu hồi tài nguyên theo loader hiện hành.

## Tham chiếu thực thi

| Thành phần | Điểm tra cứu |
| --- | --- |
| Điều hướng ứng dụng | [App](../../apps/web/src/app/App.tsx) và [điều phối cảnh P507](../../apps/web/src/runtime/p507/P507Stage.tsx) |
| Đối chiếu danh mục | [Bộ điều phối dữ liệu trang tham quan](../../apps/web/src/features/p507/useP507DigitalTwin.ts) và [bộ nhận thay đổi](../../apps/web/src/features/realtime/reducer.ts) |
| Quản trị | [Trang quản trị](../../apps/web/src/pages/AdminPage.tsx) và [giao diện ghi trạng thái](../../apps/web/src/pages/admin/AdminStatesTab.tsx) |
| Máy chủ và phát tin | [Khởi tạo API](../../apps/api/app/main.py), [giao dịch quan sát](../../apps/api/app/modules/state/service.py) và [bộ phát tin](../../apps/api/app/modules/realtime/dispatcher.py) |
| Dữ liệu | [Thiết kế cơ sở dữ liệu](D05-DATABASE.md) và [giao diện tích hợp](D06-INTERFACES.md) |

<!-- publication:diagram DIA-12 -->
