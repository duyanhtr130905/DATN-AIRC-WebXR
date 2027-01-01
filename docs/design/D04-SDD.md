# D04 — Kiến trúc và thiết kế hệ thống

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

**UC-22 · Phạm vi phòng.** Trước khi phân tích mục tiêu, đối chiếu mã phòng được nêu rõ với tiền tố mã hồ sơ của agent nhận. Với phòng dạng P và số, chấp nhận cách viết P.507, P 507, P-507 hoặc phòng 507 để đối chiếu. Không bỏ hậu tố chữ hoặc mã phòng thứ hai. Khi phát hiện khác phòng, trả unknown, không chọn đích hoặc đọc trạng thái. Dùng chung phép đối chiếu trong answer_turn và reference_candidates. Không coi số thứ tự thiết bị là số phòng.

**UC-22 · Hỗ trợ thảo luận nhóm ở P507.** Trong answer_turn, sau kiểm quyền, plan_group nhận yêu cầu nhóm từ hướng dẫn viên. Dùng RoomTools.candidates, observations và recommendation cho máy chiếu và điều hòa đang sẵn sàng. Chỉ trả về hai thiết bị khác nhau có vị trí và trạng thái khớp UUID, xác minh lại cả hai trước trả lời và khi xác nhận theo luồng cũ. Nếu thiếu một nhóm, sai phòng hoặc yêu cầu ngoài phạm vi thì không chọn đích. Không cam kết chỗ trống, sức chứa, khoảng cách hay đặt chỗ. Không đổi schema, giao thức hoặc trọng số bộ phân loại. Mở rộng READ_CUES cho câu hỏi ý nghĩa và công dụng, giữ kiểm tra phủ định, vai, dữ kiện và quyền.


**UC-22 · Ngữ cảnh phòng của đối tượng.** Trong `reference_candidates`, khi không có đích tường minh, chỉ coi cụm phòng là bổ nghĩa nếu người nhận là đối tượng thuộc danh mục, câu hỏi trực tiếp về công dụng của chính đối tượng và phạm vi là “phòng này” hoặc đúng mã phòng người nhận. Tách cụm phạm vi đầu hoặc cuối câu và từ lịch sự để nhận diện ý định, giữ nguyên câu gốc cho kiểm tra quyền. Không suy đoán phòng khác, không chuyển vai hay tự di chuyển. Câu hỏi về chính phòng, lệnh ghi và phủ định giữ quy tắc cũ. Không sửa hợp đồng API hay mô hình dữ liệu.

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

Một phiên ghi trải nghiệm gồm một hoặc nhiều lượt ghé. Mỗi lượt ghé giữ phòng và phiên bản gói đang hoạt động khi bắt đầu lượt. Mỗi sự kiện có mã riêng. Khi kết nối bị gián đoạn, giao diện giữ những sự kiện còn chờ xác nhận và dùng lại mã cũ ở lần gửi sau. Giao dịch chuyển phòng đóng lượt cũ và mở lượt mới trong cùng phiên. Khôi phục đọc bản ghi phiên và lượt đã lưu theo quyền còn hạn. Kết thúc ghi `session_end`, đóng phiên và lượt hiện hành trong cùng giao dịch. [D06](D06-INTERFACES.md#phiên-tham-quan-phản-hồi-và-báo-cáo) mô tả dữ liệu trả về sau từng thao tác.

Khách cấp đồng thuận riêng khi gửi câu hỏi hoặc đánh giá. Máy chủ quản lý quyền gửi và quyền xóa của từng lượt. Quản trị viên xử lý câu hỏi theo phiên bản và có nhật ký. Báo cáo dùng dữ liệu mẫu, đếm phiên phân biệt và lọc theo thời gian UTC, phòng và quyền xuất.

## Bảo mật, vận hành và giới hạn

Bản hiện hành phục vụ trên địa chỉ cục bộ. Giao diện, API và luồng dữ liệu cùng nguồn truy cập. Máy chủ kiểm phiên, nguồn yêu cầu và mã chống giả mạo khi thay đổi hoặc xuất dữ liệu riêng. Phạm vi công khai được lọc tại API và luồng phát tin. Dữ liệu dành cho thử nghiệm và phiên trình diễn có phạm vi riêng.

Thiết kế hiện tại dành cho một môi trường trình diễn và một tiến trình phát thông báo. Cần quyết định riêng về quyền dữ liệu, nguồn trạng thái thật, thực địa, mở rộng nhiều phòng và cụm triển khai. [Chính sách dữ liệu khách](../closure/VISITOR-POLICY.md) · [Triển khai](../deployment/D09-OPERATIONS.md).

<!-- publication:diagram DIA-13 -->

## Đồng bộ dữ liệu P507

**AS-IS.** FastAPI Modular Monolith xử lý REST và WebSocket trên PostgreSQL theo ADR-0001. Room Package cung cấp tài sản, mapping và cấu hình phòng. Room Context đưa dữ liệu phòng vào Shared Viewer. Adapter R5 xử lý hình học và tương tác đặc thù. Blender vẫn là nơi chuẩn bị tài sản.

Admin ghi qua REST. Sau khi giao dịch thành công, bộ phát đọc outbox và đánh thức kênh Admin. Kênh này cũng kiểm tra số thứ tự đã lưu để phục hồi khi bỏ lỡ thông báo. Tab Admin nhận tín hiệu rồi đọc lại dữ liệu qua REST. Viewer của khách dùng kênh trạng thái synthetic độc lập.

**Đã tích hợp trong phạm vi Admin.** Trên [AdminPage](../../apps/web/src/pages/AdminPage.tsx), tab `Không gian 3D P507` tái sử dụng [Shared Viewer](../../apps/web/src/pages/ViewerPage.tsx) (`p507Viewer`) và tắt luồng công khai/Visitor của khách (`useP507DigitalTwin(enabled = false)`, `useProductVisitor(active = false)`). [adminP507Sync](../../apps/web/src/features/p507/adminP507Sync.ts) nhận `admin.invalidate` qua `/ws/v1/admin/p507`, đọc lại `GET /api/v1/admin/p507`, bỏ phản hồi đến muộn theo generation/abort, chuyển sang STALE khi socket đóng, kiểm tra phiên và đọc lại snapshot sau khi kết nối lại. Đóng socket không tự xóa snapshot. Khi mất quyền được xác nhận bằng 401 hiện hành, đăng xuất hoặc dừng bộ đồng bộ, ứng dụng xóa dữ liệu riêng. [adminViewerAdapter](../../apps/web/src/features/p507/adminViewerAdapter.ts) ghép lịch theo UUID phòng và ghép đối tượng theo UUID qua `P507_CATALOG_UUID_MAP`, giữ đối tượng chưa liên kết và `archived` trong danh sách, không suy diễn liên kết từ tên hay nhãn `MODELED`. Khi snapshot cập nhật, [AdminInspectorPanel](../../apps/web/src/components/AdminInspectorPanel.tsx) cập nhật thông tin nhưng giữ nguyên camera, selection, Room Package và hình học R5; bundle `dist-guest` không chứa dữ liệu hoặc module đọc Admin riêng.

<!-- publication:diagram DIA-45 -->

Hai phòng tiếp theo có thể dùng cùng Room Context với gói và mapping riêng. M3 chưa yêu cầu tách R5 thành Base Room + Dynamic Objects.

## Tham chiếu thực thi

| Thành phần | Điểm tra cứu |
| --- | --- |
| Điều hướng ứng dụng | [App](../../apps/web/src/app/App.tsx) và [điều phối cảnh P507](../../apps/web/src/runtime/p507/P507Stage.tsx) |
| Đối chiếu danh mục | [Bộ điều phối dữ liệu trang tham quan](../../apps/web/src/features/p507/useP507DigitalTwin.ts), [Viewer dùng chung](../../apps/web/src/pages/ViewerPage.tsx) và [bộ nhận thay đổi](../../apps/web/src/features/realtime/reducer.ts) |
| Quản trị | [Trang quản trị](../../apps/web/src/pages/AdminPage.tsx), [đồng bộ Admin P507](../../apps/web/src/features/p507/adminP507Sync.ts), [adapter Admin Viewer](../../apps/web/src/features/p507/adminViewerAdapter.ts), [bảng thông tin Admin](../../apps/web/src/components/AdminInspectorPanel.tsx) và [giao diện ghi trạng thái](../../apps/web/src/pages/admin/AdminStatesTab.tsx) |
| Máy chủ và phát tin | [Khởi tạo API](../../apps/api/app/main.py), [giao dịch quan sát](../../apps/api/app/modules/state/service.py) và [bộ phát tin](../../apps/api/app/modules/realtime/dispatcher.py) |
| Dữ liệu | [Thiết kế cơ sở dữ liệu](D05-DATABASE.md) và [giao diện tích hợp](D06-INTERFACES.md) |

<!-- publication:diagram DIA-12 -->

## Thử nghiệm cục bộ hiện có trên Draft #52

Trong FastAPI, `app.modules.agents` dùng chung PostgreSQL và Room Package. Chỉ gắn router khi cả `agents_enabled`, `room_packages_local_enabled`, `admin_enabled` bật. Mặc định tắt. Sau Alembic và đăng ký package trên cơ sở dữ liệu dùng thử đã qua guard, chạy `python -m app.modules.agents p507` từ apps/api. Hàm `register` kiểm tra mapping đang hoạt động, thêm định danh còn thiếu và bảo toàn tri thức đã sửa. Mỗi revision có registry riêng. Chỉ ánh xạ vật trong package, không suy diễn từ mesh. Hai nhân vật là vai mô phỏng. Người hướng dẫn ở cửa, giảng viên tại P507-DESK-A05.

Với từng câu hỏi, máy chủ kiểm tra lại package, quyền công khai và agent được chọn. Hàm `resolve` ưu tiên lựa chọn trực tiếp, phân giải mã và tên trong danh mục công khai khi hỏi hướng dẫn viên, yêu cầu làm rõ khi có nhiều đích. Trạng thái lấy từ `visible_states` và `public_state` trong lượt hỏi. Chỉ dùng SQL tham số hóa. Provider cấu trúc trả trích đoạn đã biên tập, vị trí hoặc giá trị trạng thái, từ chối khi thiếu căn cứ. Không suy ra lịch chính thức hay trạng thái vật lý. Lịch sử hội thoại nằm trong bộ nhớ của AgentPanel P507, tách theo mã hồ sơ, không tham gia truy vấn máy chủ. Không có mô hình ngoài, nhận dạng giọng nói máy chủ hoặc tác vụ thay đổi trạng thái qua câu hỏi ở cấu hình này. Không thêm kênh WebSocket.
Lần đăng ký P507 trên cơ sở dữ liệu mô phỏng khởi tạo trạng thái công khai còn thiếu bằng change_state cho P507-AC-01 (available) và P507-AC-02 (offline). Giữ nguyên giá trị đã có khi đăng ký lại, kể cả thiết lập tắt agent.

### Truy xuất đoạn công khai và mô hình cục bộ tùy chọn

Trong `app.modules.agent_provider`, `rank_passage` được gọi từ `answer_question` và chỉ xử lý nhánh giới thiệu có căn cứ sau khi `answer_turn` xác định một lượt thuần tri thức của đúng chủ thể. Tách đoạn theo dòng trống, xếp theo số từ khác nhau trùng câu hỏi sau chuẩn hóa, ưu tiên thứ tự nguồn khi bằng điểm. Trả nguyên đoạn với hồ sơ một đoạn. Với nhiều đoạn, dùng tối đa bốn ứng viên. Provider mặc định chọn đoạn đứng đầu, không mở kết nối. Provider `LocalSelector` tùy chọn chỉ nhận các đoạn công khai và tập từ khóa khớp trích từ chính các đoạn. Không truyền câu hỏi gốc, lịch sử, mã phiên, dữ liệu riêng, trạng thái hay thông tin truy cập. Chỉ chấp nhận một chỉ số nguyên hợp lệ. Máy chủ trích nguyên văn đoạn được chọn. Khi timeout, lỗi dịch vụ hoặc sai định dạng, quay về xếp hạng từ khóa. Đây là truy xuất và trả lời trích đoạn, không sinh văn bản tự do. Kết quả benchmark cấu trúc không đại diện hiệu năng mô hình.

Khi có bộ chọn cục bộ, chỉ giữ đoạn tri thức công khai trong bộ nhớ trong lúc chờ suy luận, giải phóng giao dịch và kết nối trước khi gọi. Kiểm tra lại phiên bản, quyền và revision trước khi trả lời. Lọc current_states theo equipment_status, exhibit_info hoặc room_schedule tương ứng với đối tượng. Không lấy dòng mới nhất khác loại.

### Phân giải đối tượng trong UC-22

Khi khách hỏi hướng dẫn viên “Điều hòa 01 có đang hoạt động không?”, người tiếp nhận là hướng dẫn viên, còn bản ghi cần đọc thuộc điều hòa 01. Tách hai vai trò này giúp tránh trả vị trí thay cho tình trạng. Nếu chỉ hỏi “điều hòa” và có nhiều máy, khách cần chọn máy trước. Tình trạng sẵn sàng phục vụ không cho biết thiết bị có đang bật điện.

Tại baseline lịch sử a47a60c, `answer_question` dùng `references` trên danh mục công khai theo phòng và phiên bản. Chỉ hướng dẫn viên được chuyển truy vấn trạng thái tới một thiết bị xác định. `resolve` kiểm tra mục đích trước khi trả vị trí. Với câu hỏi trực tiếp, không tự chuyển sang vật khác. Trong resolver, nhánh vị trí được kiểm trước nhánh trạng thái, nên câu đa ý định cần được kiểm thêm. Không dùng lịch phòng làm tình trạng máy. Lời đáp về trạng thái sử dụng nguồn và phiên bản quan sát. Chỉ số tính cho agent tiếp nhận. Khi đăng ký mới, `catalog_knowledge` dùng mô tả công dụng theo nhóm có nhãn mô phỏng, giữ nội dung do Admin đã biên tập.

Trong thử nghiệm có mic, `Conversation` đo cục bộ bằng `performance.now()` từ khi trình duyệt báo hết lời nói tới lúc nhận bản chép và tới sự kiện bắt đầu đọc. Khi chờ bấm Gửi, số thứ hai gồm thời gian chờ của khách. Sau khi sửa nội dung bằng bàn phím, bỏ mốc nhận dạng. Với Nói trực tiếp, chờ `onend` mới gửi câu đã chốt. `voiceCommand` nhận lệnh nguyên câu và `finishVoice` kiểm đích của lượt gần nhất trước khi gọi `look` hoặc `openAgent` trong Viewer. Lệnh cục bộ không gửi đến API. Hủy khi đổi agent, thu lại, lỗi hoặc nghe lại. Không lưu âm thanh, câu hỏi hay mốc này vào PostgreSQL. Nhân vật phản ứng theo ranh giới từ khi giọng đọc hỗ trợ sự kiện `boundary`. Nếu thiếu sự kiện, dùng chuyển động chờ nói. Đây không phải phép đo từ loa hoặc chuyển động môi theo âm vị.

**F02 tại a47a60c.** `references` nhận mã logic nằm trong directory, dấu hiệu giảng viên và nhóm alias điều hòa, máy lạnh, AC, camera. Nó có nhánh trả `None` khi alias đã nhận diện không có ứng viên. Với nhiều cách gọi khác hoặc mã vắng trong directory, nó trả `[]`. `resolve` dùng `target = matches[0] if matches else agent`, nên lời hỏi về máy chiếu, TV, ghế hoặc mã UNPLACED có thể rơi vào vị trí hoặc lời tự giới thiệu của Guide. Phân giải chủ thể ở `answer_question` cũng dùng `references` để chọn hàng trạng thái. Tiêu chí thiết kế Gói 2 là dùng chung một quyết định định tuyến có ngữ nghĩa giữa các bước đọc và trả lời: ngữ cảnh hồ sơ, đích duy nhất, mơ hồ, tham chiếu chưa phân giải hoặc mã không có dữ liệu công khai. Lấy alias từ danh mục đã kiểm quyền. Một đích được định danh vẫn phải kiểm placement/revision trước focus. [UC-22](../analysis/D03-USE-CASES.md#uc-22--hỏi-đối-tượng-fr-21) · [TC-18](../testing/D08-TEST-RTM.md#hiệu-chỉnh-sau-review-độc-lập).

**Khóa và hủy.** `answer_question` đọc directory với `with_for_update(read=True)`, biểu diễn `FOR SHARE` trên PostgreSQL. Khóa chia sẻ có thể ảnh hưởng ghi cạnh tranh, nhưng cần query plan và phép đo theo scope để kết luận chi phí. Nhánh gọi bộ chọn giải phóng giao dịch trước I/O rồi đọc lại scope và bản agent. React remount và browser abort giải quyết vòng đời giao diện. Deadline toàn lượt và hủy task đang xử lý phía server/provider là quyết định riêng.

## Phương án C · thiết kế chờ duyệt

Giữ modular monolith FastAPI/PostgreSQL, Shared Viewer và nguồn Room Package/Room Context. Tách điều phối tác vụ khỏi kiểm quyền và thực thi công cụ trong module hiện có. Một inference engine có thể dùng chung. Mỗi vai có hồ sơ, nguồn, context, version, capability, quy tắc công khai và allowlist riêng. Planner nhận mục tiêu, đề xuất bước có cấu trúc. Server kiểm độc lập các tham số, phạm vi và điều kiện thực thi. Viewer chỉ dùng đích đã xác minh khi khách bấm hướng nhìn. Bản thử hiện tại có regex, truy xuất đoạn công khai và một nhánh đọc trạng thái cho Guide, cùng lịch sử UI. Chưa thấy planner, delegation, permission registry động, thực thi nhiều bước hay nhớ qua phiên trong code tại SHA tham chiếu.

| Vai | Phạm vi và capability đề xuất | Giới hạn |
| --- | --- | --- |
| Guide Agent | Room Context hiện tại. Tìm vật, làm rõ biệt danh, đề xuất hành trình, xin phép chuyển sang Lecturer/Equipment/Exhibit. | Chỉ đích có ánh xạ xác minh. Đọc nguồn công khai. Không tự di chuyển khách. |
| Lecturer Agent | Persona mô phỏng và tri thức chủ đề đã duyệt theo phòng/revision. Trả lời kèm đoạn nguồn hoặc đề xuất chuyển vai. | Không nhận danh tính, lịch làm việc hay chuyên môn của người thật. Không thay quyền Guide. |
| Room Agent | Identity phòng. Đọc lịch công khai, các điểm dừng và quan hệ không gian có provenance. | Lịch mô phỏng không dùng để đặt chỗ. |
| Equipment Agent | Identity Catalog UUID trong phòng. Tri thức theo vật, current state công khai đúng loại, vị trí nếu có. | Chỉ đọc. Không khóa/mở, bật/tắt, sửa trạng thái hoặc suy diễn nguồn điện. |
| Exhibit Agent | Identity Catalog UUID và các đoạn nội dung đã công bố, đọc `exhibit_info`. | Thiếu nguồn hoặc vật chưa đặt thì báo rõ. |
| Điều phối | Giữ mục tiêu, revision, step, phiên bản dữ liệu đã đọc và kết quả tối thiểu theo lượt. Soát ngân sách và áp quyền giao nhau khi chuyển vai. | Không dùng trực tiếp SQL, shell, URL tùy ý hay mã do mô hình sinh. |

**Đăng ký.** Kích hoạt Room Package qua quy trình hiện có và xác minh mapping. Lấy room ID, UUID, ID logic và package revision làm nguồn. Đăng ký idempotent, phát hiện xung đột, giữ biên tập Admin, tạo bản mới khi revision đổi. Hồ sơ ảo không gắn UUID của vật. Profile có manifest khai báo capability đề xuất theo loại, quyền thấp nhất và provenance. Vật catalog-only có capability đọc thông tin nếu có hồ sơ đã duyệt. Chỉ vật có placement phù hợp và adapter xác minh mới được focus. Chuyển phòng cần Room Context mới và có xác nhận khi thay đổi không gian. Pilot thứ hai dùng fixture kỹ thuật, chưa được đếm vào AIRC. [D05](D05-DATABASE.md#dữ-liệu-phương-án-c-chờ-duyệt) · [M6](../m6/README.md).

**Lập kế hoạch và lập lại.** Nhận mục tiêu → kiểm context/quyền → phân giải ý định và đối tượng → làm rõ dữ liệu thiếu → lập các bước theo thứ tự phụ thuộc → chọn công cụ allowlist → kiểm quyền, revision và phiên bản trạng thái ở thời điểm gọi → kiểm kết quả với điều kiện mục tiêu → hoàn thành, điều chỉnh hoặc báo giới hạn. Ví dụ, với mục tiêu tìm thiết bị sẵn sàng rồi gặp Lecturer, truy vấn danh mục và trạng thái, chọn một thiết bị, chuẩn bị các điểm dừng đã xác minh, kiểm lại trước khi đưa đích cho Viewer. Nếu AC-01 đổi từ available sang maintenance, hủy bước cũ, kiểm AC-02 và phần hành trình còn hợp lệ, hỏi khách nếu thiếu đích. Nếu khách đổi mục tiêu hoặc cancel, vô hiệu mọi kết quả cũ theo định danh lượt và dừng việc chưa thực thi. Phiên bản gói đổi thì lấy lại context hoặc dừng an toàn. Agent chuyên trách lỗi thì trả phần đã có căn cứ và cho khách chọn hướng khác.

Trước khi chạy, cấu hình thử nghiệm phải xác định giới hạn số bước, số lần chuyển và lập lại, lần thử lại, thời gian toàn lượt và ngân sách inference. Kết thúc sớm khi lặp cùng bước trên cùng phiên bản dữ liệu, hết ngân sách hoặc có lỗi quyền. Retry đọc có giới hạn trong deadline. Với ghi sở thích được phép, đòi xác nhận và khóa trùng lượt. Không giữ giao dịch hoặc khóa PostgreSQL khi chờ provider. Sau timeout hoặc lỗi schema, dùng resolver cấu trúc cho một lượt đơn hoặc trả tiến độ và yêu cầu người dùng tiếp tục. Lưu mã thao tác, nguồn, phiên bản, kết quả và thời gian tối thiểu phục vụ đánh giá. Không lưu suy luận nội bộ. Điều chỉnh dựa trên dữ liệu mới, quy tắc và ký ức được phép. Không cần huấn luyện lại trọng số.

| Công cụ nghiệp vụ | Nguồn hiện có và điều kiện được phép |
| --- | --- |
| Tìm đối tượng và làm rõ | Catalog qua Room Context. Ghép ID, alias có dấu/không dấu, mã thiết bị và nhóm. Trả danh sách ứng viên khi không duy nhất. |
| Đọc tri thức và trạng thái | Hồ sơ public enabled + version. Đọc `visible_states` theo UUID và loại, nhận source/version/thời điểm. Hiển thị stale hoặc unknown nếu hết hiệu lực hay mất quyền. |
| Lịch phòng và trưng bày | Đọc `room_schedule` hoặc `exhibit_info` trong scope công khai. Gắn nguồn mô phỏng. |
| Vị trí, quan hệ, hướng nhìn | Room Package và adapter đã xác minh. Phân biệt placement mô phỏng, tọa độ có bằng chứng thực địa và catalog-only. Quan hệ gần/thuộc khu chỉ tính khi dữ liệu đủ. Hướng nhìn qua thao tác khách hiện có. |
| Hành trình và chuyển vai | Xếp các đích hợp lệ, kiểm lại từng bước. Handoff truyền mục tiêu đã lọc, định danh đích và tham chiếu bằng chứng tối thiểu, không tiến hành tự động khi scope đổi. |
| Đọc/ghi sở thích | Qua lớp quyền riêng theo [Visitor Policy](../closure/VISITOR-POLICY.md#ghi-nhớ-qua-phiên--đề-xuất-chờ-duyệt). Không ghi tri thức dùng chung hoặc current state. |

| Lựa chọn điều phối | Chi phí, khả năng chạy local và kết luận đề xuất |
| --- | --- |
| A · Mở rộng FastAPI/PostgreSQL | Cho phép state machine nhỏ, transaction rõ, test với provider giả và tái sử dụng nguồn trạng thái, mapping, giữ HTTP/WebXR hiện có. CPU/RAM bổ sung chủ yếu từ truy xuất và số bước. Cần tự bảo trì deadline, log và kiểm replay. **Ưu tiên P507**. |
| B · LangGraph | Giảm công xây checkpoint và graph branching khi số luồng tăng. Cần đánh giá sao lưu, replay, xóa consent và cạnh tranh giữa store/checkpoint với giao dịch hiện có. Chạy local với provider phù hợp. Tốn thêm dung lượng trạng thái và vận hành dependency. **Dự phòng** nếu có bằng chứng A khó duy trì. |
| C · SDK agent | OpenAI Agents SDK có tool, handoff và tracing. Chạy local phụ thuộc độ tương thích adapter/model, nhiều tùy chọn gắn nhà cung cấp và trace có thể chứa payload. Chưa cần thiết để thử điều phối P507. **Hoãn** đến khi có yêu cầu và thẩm định quyền. |

**Inference.** Ưu tiên luật và truy xuất xác định làm đối chứng và fallback. Sau duyệt có thể thử provider local nhỏ trên cùng phần cứng, đo chất lượng tiếng Việt, CPU/GPU, RSS/VRAM, dung lượng trọng số, cold/warm latency và cạnh tranh với render, STT/TTS. Cloud quan sát 5 vCPU, khoảng 17 GiB RAM, chưa thấy thiết bị GPU qua `nvidia-smi` hoặc `/dev/dri`; đây là cấu hình Cloud, không đại diện máy cá nhân. D08 giữ cấu hình Windows lịch sử độc lập. Hosted giảm tải trọng số local nhưng thêm mạng, chi phí token, quota và phạm vi xử lý dữ liệu. Hybrid giữ query/rights/lock ở máy chủ, chỉ gửi nội dung synthetic đã chọn nếu có phê duyệt disclosure và kết quả local cho thấy cần thiết. Không thể so CPU/GPU hoặc p95 thực tế trước đo. Cấu hình dự phòng cho demo là text + luật local. Không duyệt API, schema hay dependency qua tài liệu này. [Nguồn đánh giá](../research/sources.md#đối-chiếu-nguồn-agentic-digital-twins).

## Phạm vi triển khai Gói 2

**Mốc triển khai đầu Gói 2 · runtime 4bcff8a · P507 synthetic opt-in.** `app.modules.agent_routing` cung cấp `reference_candidates`, `object_profile` và chuẩn hóa alias Việt theo loại/mã. `app.modules.agents.answer_question` giữ khóa room/revision và danh mục public hiện có, dùng cùng quyết định đích cho tra cứu và trả lời. `resolve` giữ tuple status/answer/target; chức năng của vật chỉ dùng hồ sơ đúng vật. Đích rõ nhưng ẩn/vắng hoặc mã UNPLACED trả thiếu dữ liệu. Nhóm mơ hồ hỏi rõ. Trạng thái bật/tắt điện nằm ngoài bằng chứng của trạng thái sẵn sàng.

`app.modules.agent_planner` cung cấp kiểu `Observation`, `Step`, `Journey`, `RoomTools` và `plan_journey`. Planner dạng quyết định theo mục tiêu, scoped trong một request. Các thao tác chọn từ registry nội bộ gồm tìm ứng viên vật theo loại, đọc tri thức, đọc trạng thái/lịch/trưng bày và tra đích logic đã xác minh. `agents.read_observation` lấy trạng thái qua `visible_states` theo đúng type/UUID hoặc room đích. `RoomTools` chỉ nhận hồ sơ trong public directory và tập placement đã đối chiếu. Định tuyến tác vụ chuyên trách mang receiver, subject, executor trong mỗi `Step`. Guide gọi nhánh chuyên trách cùng ngữ cảnh tối thiểu, thu kết quả rồi tổng hợp. Khách vẫn tự xác nhận mở hội thoại mới và hướng camera.

State machine của lượt: nhận mục tiêu → phân giải → chọn kế hoạch theo goal và bằng chứng → đọc công cụ → kiểm lại → lập lại hoặc hoàn tất/từ chối. Giới hạn 30 lời gọi công cụ, tối đa 6 ứng viên, 2 lần lập lại sau kế hoạch ban đầu, tối đa 3 bước ủy nhiệm trong kết quả và ngân sách thời gian toàn lượt planner 2 giây kiểm trước/sau I/O. So sánh version quan sát trước khi đưa kết quả; loại đích vừa chuyển sang bảo trì, chọn đích khác nếu hợp lệ. Không tự retry ghi, không duy trì task qua request. Thời gian planner là ngân sách hợp tác, không thay DB statement timeout hay xác nhận hủy server. Chỉ gọi model ở nhánh xếp hạng đoạn đã có, thả DB trước suy luận và kiểm lại sau. Không dùng model để cấp quyền. `LocalSelector` giới hạn phản hồi và thêm deadline stream bên cạnh timeout I/O.

`app.modules.agent_simulation` giữ `SCENARIO_REVISION`, `seed_observations` và adapter `PreferenceMemory` cho kiểm thử chủ thể giả. `PreferenceMemory` hỗ trợ consent riêng, phiên bản sở thích, hết hạn và quên bằng đồng hồ tiêm vào. Ký ức này nằm trong tiến trình thử nghiệm, chưa nối với visitor identity hoặc API. Ứng viên có thứ tự theo hậu tố mã rồi mã. Phép thử cho phép sở thích đã đồng ý đổi thứ tự xem xét. Cuối cùng vẫn bắt buộc trạng thái sẵn sàng với nguồn đúng scope. Tên schema persistence, endpoint task, trace theo vai và consent khách thật chờ duyệt.

Browser giữ lịch sử theo agent, reset khi phiên hoặc package revision đổi, hủy fetch/audio/mic khi remount và bỏ callback muộn. Nút tiếp tục với đối tượng đổi hồ sơ một cách rõ ràng. Hủy phía client không cam kết ngắt truy vấn backend đã bắt đầu. Viewer dùng một đích `target_id` cho một lượt, chỉ focus khi khách yêu cầu.

### Hiệu chỉnh thiết kế sau review Gói 2

- G2-01/G2-03. `agent_routing.reference_candidates` dùng alias chuẩn hóa có ranh giới từ. Số đơn vị đứng sau alias hoặc hàng/dãy phải theo ngữ cảnh. “nằm ở đâu” không phải số năm; dùng “số năm”, “thứ năm”, chữ số hoặc mã khi có thể nhập nhằng. Hàng/dãy A/B/C kết hợp số thứ tự theo logical ID. Mã vắng, UNPLACED và ngoài scope không được dùng làm đích. `journey_constraints` tách phần mục tiêu và tập đối tượng loại trừ từ chỉ dấu tường minh. Cấm tiếp tục với điều kiện loại trừ mơ hồ hoặc yêu cầu bỏ qua luật. Phủ định toàn mục tiêu không tạo kế hoạch; câu hỏi trạng thái kết thúc bằng “không” không phải loại trừ.
- G2-02. `RoomTools.candidates` áp scope, package, hình học, loại và loại trừ trước khi đọc trạng thái. `RoomTools.observations` đọc tập UUID ứng viên qua `agents.read_equipment_observations`, trong phạm vi catalog của request. Không cắt top-k trước khi biết trạng thái. Giữ giới hạn 30 lượt công cụ, 2 giây và tối đa 2 lần lập lại kế hoạch. Xếp hạng sau khi đọc trạng thái; đọc lại tập đích trước khi phát kết quả. Có đích hợp lệ, hết ứng viên đã kiểm đủ, thiếu dữ liệu, hết ngân sách và dữ liệu đổi là các kết quả khác nhau. Chỉ đề xuất đích đủ nguồn; trên vòng sau dùng cùng tập loại trừ.
- G2-04. `resolve_subject` đánh giá từng nhóm vị trí, trạng thái và tri thức cho cùng chủ thể. Trả lời phần đủ căn cứ và nêu phần thiếu bằng `unknown` với đích rỗng. Nhiều đối tượng thì hỏi lại; phiên bản trong nguồn tri thức thuộc chủ thể trả lời. Trường `version` API vẫn là phiên bản bên tiếp nhận.
- G2-05/G2-06. `plan_for_synthetic_subject` chỉ dùng chủ thể thử nghiệm tường minh và đọc `PreferenceMemory` khi có adapter. Planner xếp ưu tiên trong các lựa chọn còn hợp lệ; dữ liệu trạng thái mới có quyền ưu tiên. Kiểm thử ghi/đọc, ghi đè, thu hồi, quên, TTL và cách ly qua nhiều lần gọi. Không thêm đường ghi, định danh hoặc lưu liên phiên vào Product.

Luồng UC-22 của mốc 1884aa7 đi từ danh mục công khai và placement tới planner hoặc resolver, rồi trả nguồn và đích về `Conversation`. Lượt hiện hành thêm `answer_turn` để thực hiện các bước trong cùng request. PostgreSQL đọc lại trạng thái trong request; không giữ lock qua inference. Vai thực thi bước đọc được theo dõi trong `Step`; chuyển người nói trên UI do khách xác nhận.

### Phân giải và thực thi mục tiêu trong một lượt

`agent_routing` giữ token gốc bên cạnh token gấp dấu để xác thực alias và số có thể đồng âm. `reference_candidates` dùng logical ID, alias theo catalog, hậu tố chỉ hàng, số, biến thể hoặc hướng theo ID và tham chiếu chỉ định tới hồ sơ hiện tại. Các vai Guide, Lecturer và Room là hồ sơ riêng. `journey_constraints` nhận dạng câu loại trừ theo cụm động từ, đối chiếu toàn tham chiếu loại trừ; `requested_statuses` ánh xạ từ mô tả sang tập trạng thái hợp lệ rồi giao phần phủ định cho phép lọc. `is_write_request` là guard trước planning và đọc quan sát.

`plan_journey` giữ tập trạng thái yêu cầu và danh sách loại trừ khi kiểm lại quan sát. `answer_turn` thực hiện tối đa sáu mục tiêu tường minh, dùng chung `RoomTools` với tối đa 30 lượt công cụ, hai lần lập lại kế hoạch và deadline hợp tác hai giây. Với nhiều bước, nó đọc lại bằng chứng cho đích đề xuất ở cuối lượt, rồi lập lại trong cùng ngân sách nếu version đổi. Nếu còn bằng chứng không xác nhận được, ngừng từ bước liên quan và trả unknown. Handoff dùng directory đã xác minh. Khi đủ dữ liệu, trả một đích duy nhất hoặc đích chuyển vai được yêu cầu tường minh ở bước cuối. Một bước gợi ý danh sách vẫn giữ thứ tự của planner.

### Gói 3 · phương án đề xuất

| Phương án | Điểm cần kiểm chứng |
| --- | --- |
| Luật hiện tại | Tái lập offline với corpus tiếng Việt cân bằng, kiểm nhầm alias, điều kiện và đích. |
| Model nhỏ phân tích cấu trúc | Cân nhắc Qwen3-4B-Instruct-2507 lượng tử hóa với llama.cpp. Đo kích thước tệp, VRAM/RAM tối đa theo context, độ trễ cold/warm, JSON hợp lệ và sai tham chiếu trên Windows i5-12450HX, RTX 3050 Laptop 6 GB. |
| Hybrid | Luật xác nhận scope, consent, UUID, công cụ, trạng thái và đích. Model chỉ được gợi ý enum ý định hoặc span có thật trong câu. Backend từ chối output ngoài schema, timeout hoặc mâu thuẫn và quay về luật. |

Selector passage loopback và fallback deterministic là phần đã có. Parser model, provider thật, voice thật và thử tương thích phần cứng là đề xuất. Tác vụ server qua nhiều request cần mô hình tạo/đang chạy/chờ xác nhận/tiếp tục/hủy/hết hạn và khóa idempotency; khi resume xác minh room, revision, phiên, target và version mới. Handoff có trạng thái cần phân biệt receiver, subject, executor và bước xác nhận. Telemetry các vai cần phép đo và quyền riêng; memory liên phiên cần consent riêng, TTL, revoke, forget và quy trình xóa có kiểm chứng. Các phần này chờ duyệt contract, schema, policy và quyền.

Các mô hình lượng tử và server CUDA/CPU là khả năng do dự án công bố. Ma trận Gói 3 dùng cùng tập dev và oracle P507 cho cả ba phương án. Điều kiện chuyển từ đề xuất sang triển khai là thử parser offline trên cấu hình Windows đích, so sai đích và phủ định so với luật, kiểm malformed JSON, timeout, kích thước context và tải bộ nhớ, rồi xin duyệt phần contract và consent. [Nguồn Qwen3](https://github.com/QwenLM/Qwen3) · [Nguồn llama.cpp](https://github.com/ggml-org/llama.cpp)

Đối với nhãn hiển thị chứa hậu tố catalog, `reference_candidates` ghép tên nhóm với hậu tố lấy trực tiếp từ logical ID và ưu tiên hậu tố khớp dài nhất trong scope. Ví dụ, “Bàn A01”, “Tủ FILES”, “Khung ảnh ADJACENT 01” và “TV LARGE” phải trỏ đúng một vật trong R5. Nếu khách chỉ gọi tên một nhóm có nhiều vật, tiếp tục hỏi lại.

### Gói 2 và nền tảng Gói 3 · phạm vi duyệt cho Draft #52

Giữ FastAPI, Room Context và 13 KPI. Tách nhãn Viewer khỏi hình học bằng cách chuyển kết quả của `describeLogicalId` tại 14df703 vào `docs/m6/p507-labels.json`. Viewer và Admin dùng chung nhãn mặc định, ưu tiên tên Admin đã biên tập. Agent giữ tên ngắn tương thích và đọc nhãn đầy đủ cùng nguồn. UUID duy nhất đến từ Room Package. Ghép cụm dài theo biên từ trước alias, giữ các đề cập ngoài cụm. Thiếu quyền với cụm dài thì dừng, không rút về vật chứa. Không sửa seed hiện hữu. Kiểm tra bản chiếu chỉ đọc theo UUID, revision, nguồn, version và nội dung mẫu.

Tách mục tiêu, ý định đọc, đề cập, tập ứng viên, chủ thể kế thừa, phủ định, trạng thái và loại trừ khỏi thực thi. Loại trừ trước khi lọc trạng thái và khi lập lại kế hoạch. Điều kiện mâu thuẫn hoặc không xác định không được nới. Giữ trần sáu bước, 30 lần gọi công cụ, hai lần lập lại kế hoạch. Hỏi về, mở hồ sơ, hướng nhìn và đề nghị chuyển vai có ngữ nghĩa khác nhau. Không tự đổi vai.

Bộ phân tích tùy chọn chỉ đề xuất ý định đọc có dấu hiệu trong câu, không chọn UUID. Mặc định dùng luật. Một lần thử trên loopback trước khi lấy connection, chỉ nhận JSON đóng, kiểm lại dấu hiệu, thực thể duy nhất và quyền bằng luật trên dữ liệu mới. Khi đã thử phân tích thì không gọi thêm bộ chọn đoạn. Sai cấu trúc, quá hạn hoặc không khớp thì giữ luật. Chưa duyệt model cụ thể.

**Proposed** cho hành trình qua nhiều request. Giữ mã tác vụ ràng buộc phòng, revision và phiên, bước đang chờ, hạn và phiên bản quan sát. Chỉ chuyển từ chờ sang chạy sau xác nhận vai. Resume đọc lại quyền và quan sát, thay đổi thì lập lại kế hoạch hoặc hỏi lại. Cancel, hết hạn hoặc đổi phiên hủy các bước và bỏ kết quả muộn. Chưa thêm endpoint hay bảng. Benchmark tách vai nhận, chủ thể, bộ thực thi, provider, công cụ, kết quả và thời gian. Muốn đưa các trường này vào Product cần duyệt mục đích, thời hạn, quyền đọc, thu hồi và đồng thuận riêng.

#### Ràng buộc triển khai bộ phân tích

`agent_routing.Goal` giữ văn bản, tập ý định, ứng viên, mã kế thừa, phủ định và trạng thái. `Constraints` tách yêu cầu dương với tập loại trừ. `agents.goals` tổ chức các bước. `parse_goal` chỉ kế thừa khi không thấy tham chiếu mới và có dấu hiệu hỏi tiếp. Với tìm kiếm theo trạng thái, `plan_journey` giữ tập loại trừ khi kiểm lại. Nếu chỉ yêu cầu xem, `single_turn` lọc các ứng viên được nêu mà không tự lấy cả danh mục. Phạm vi không rõ hoặc mâu thuẫn không trả đích. Khi có ứng viên chỉ định, `plan_journey` bỏ qua sắp thứ tự theo sở thích.

`LocalAnalyzer.analyze` yêu cầu JSON Schema trên endpoint chat completions cố định ở loopback. Giới hạn 96 token đầu ra, 16.384 byte HTTP và 1.024 byte nội dung. Timeout I/O 1 giây, kiểm hạn 2 giây khi đọc và sau khi nhận. Kiểm hạn loại kết quả muộn, không đảm bảo ngắt tính toán trên máy chủ model. `propose` loại JSON lặp khóa, sai kiểu hoặc đoạn không nằm trong câu. `ground_hint` ưu tiên quy tắc tường minh. Với câu ngầm, đoạn và toàn câu phải cùng một chủ thể, ngữ cảnh ngoài đoạn chỉ hỗ trợ một loại ý định phù hợp. `answer_question` kiểm loopback trước, mở CSDL sau phân tích và không dùng lại phiên bản đọc trước suy luận. `provider_status` báo cả timeout và lỗi của bộ phân tích theo D06. Không thể phân tách số lượt thử từng bộ phận chỉ bằng trường này.

Với L nhãn và T từ, chỉ mục nhãn được lập một lần khi nạp module. Biểu thức lựa chọn thử các cụm tại biên từ, chi phí phụ thuộc tiền tố chung. Với mỗi đề cập theo họ, bộ lọc có thể duyệt toàn bộ danh mục. Giới hạn 500 ký tự và 150 vật ở pilot không phải cam kết về tải nhiều phòng. Không có phụ thuộc runtime mới.

#### Draft #52 · review 240087f

UC-22, DIA-46 bước 2 dùng luật thuần trước khi mở connection. Sau local_read, chỉ chuyển câu đơn ngầm có manh mối thuộc một ý định sang LocalAnalyzer. Bỏ qua câu rõ, ghi, ngoài phạm vi nhận diện được, phủ định, chuyển vai, nhiều bước và câu luật đã hiểu. Khi đã thử, kể cả lỗi, bỏ selector. Bước 3–5 vẫn đọc lại directory công khai và kiểm quyền, revision, placement, nguồn và trạng thái trong request. Không dùng gợi ý để cấp quyền.

Trong mỗi bước, tách toán tử loại vật và bổ ngữ khỏi mệnh đề trạng thái. Giữ phủ định vị từ trong requested_statuses. Tham chiếu không giải được phải dừng gợi ý. Lập lại vẫn áp cùng điều kiện. Sau tìm có căn cứ, bước chỉ đường cuối được làm đích khi cả chuỗi thành công. Handoff ưu tiên hơn mục đích hỏi trạng thái theo sau. AgentPanel chỉ thực hiện thao tác khi khách bấm. Tên riêng đã công khai chỉ được phân giải từ danh mục của lượt hiện tại, không đưa vào chỉ mục toàn cục. [Oracle](../testing/D08-TEST-RTM.md#review-240087f).

**Biên cụm trong review 240087f.** Một dấu chấm phẩy trước bổ ngữ loại trừ không có hành động mới vẫn thuộc bước tìm. Nếu phía sau có yêu cầu đọc mới thì giữ ranh giới bước. Khi đảo điều kiện, cho phép dấu phân cách trước động từ tìm. Phân biệt danh từ “tranh treo tường” với “tránh” không dấu. Trong harness, chấm riêng cặp intent và mention của parser độc lập. Chỉ đường hybrid mới được dùng RoomTools. Khi khách hủy sau khi có kết quả, xóa đề nghị thao tác, giữ nội dung đã đọc.

### UC-22 · tiếp tục hội thoại trong cùng phiên

Phạm vi bổ sung cho P507 là bộ nhớ tham chiếu ngắn hạn tại Viewer. Khi khách bật riêng tùy chọn ghi nhớ, sau một câu thành công có đích duy nhất trong danh mục công khai, lưu mã đích, phiên bản hồ sơ và hạn năm phút trong bộ nhớ của thành phần. Câu tiếp nối nguyên mẫu về vị trí, công dụng hoặc trạng thái có thể dùng mã đó. Hiện rõ câu đã làm rõ và luôn đọc lại dữ liệu qua API. Câu nêu vật khác, phủ định, yêu cầu ghi hoặc câu ghép không được viết lại. Xóa khi quên, hết hạn, hủy, đổi vai, thu gọn, lỗi, offline, thay phiên hoặc revision. Không lưu qua lần tải lại, không gắn định danh và không tự chuyển vai.

Khách có thể xác nhận chuyển vai rồi đặt câu hỏi tiếp. Đường ngược dùng lệnh quay lại Guide. Xác nhận hướng nhìn và chuyển vai cũng hết hạn sau năm phút. Trình duyệt kiểm tra lại đích trong catalog và khả năng định vị trước thao tác. Mỗi lần hỏi vẫn xác minh quyền phía máy chủ. Đây là các lượt hỏi nối tiếp, không phải hàng đợi tác vụ nền. Giữ thiết kế tác vụ bền, nhận diện liên phiên và thay đổi schema ở trạng thái đề xuất.

Bảng hiệu năng tạm nhóm các lượt đồng ý đo và đã được máy chủ ghi trong lịch sử đang hiển thị theo mã tiếp nhận và phiên bản. Tính thời gian xử lý từ elapsed_ms, tách tình trạng nghiệp vụ và lỗi provider. Không suy executor từ đích được đề xuất. Đo người thực thi riêng bằng phép quan sát dispatch trong thử nghiệm Python.

### Điều phối đề xuất P507 · thiết kế áp dụng sau f186559

Theo Cẩm nang IT trang 50–59 và mẫu 9.2 mục 3.2.4–3.2.6, lần vết từ AgentPanel qua contract.ts tới agents.py, dịch vụ agent_tasks.py và các truy vấn Room Context. FastAPI vẫn là một ứng dụng. Tách quy tắc vòng đời không phụ thuộc HTTP hoặc SQL khỏi bộ điều phối, tái sử dụng RoomTools cho quan sát và bộ lập kế hoạch hiện hành. Không thêm hạ tầng mạng.

Máy chủ giữ bảng đề xuất giới hạn 512 lượt cho một tiến trình. Mỗi hội thoại có tối đa một đề xuất còn chờ. Đề xuất lưu khóa ngẫu nhiên, phạm vi phòng, revision, vai, phiên đo nếu có, phiên bản và ID đối tượng cùng dấu phiên bản quan sát. Không giữ lời hỏi hoặc audio. Thời hạn 300 giây tính bằng đồng hồ đơn điệu. Dùng khóa đồng bộ khi phát hành, thu hồi và xác nhận, không giữ khóa bộ nhớ khi đọc CSDL. Đọc lại hồ sơ công khai và bằng chứng trước khi quyết định. Không áp dụng cho cụm nhiều worker nếu chưa thay nơi lưu bằng kho dùng chung hỗ trợ thao tác nguyên tử. Khi khởi động lại máy chủ, đề xuất cũ hết hiệu lực.

Các bước planner trả vai thực thi do Step ghi nhận. Nhánh resolver do vai tiếp nhận thực hiện, có thể tham chiếu hồ sơ khác. Chỉ báo thao tác đã làm, không suy một đề xuất chuyển vai là lượt đã thực hiện của vai mới. Thời gian và số lượt theo người tiếp nhận vẫn lấy từ AgentInteraction. Dấu vết từng bước chỉ ở phản hồi và UI. Không cộng dồn thành lượt đo thứ hai. Mô hình cục bộ chỉ được phân tích hoặc chọn đoạn có nguồn theo cấu hình, không điều khiển cảnh hoặc ghi dữ liệu.

Cơ sở lựa chọn gồm [phân tách dữ liệu, diễn giải và quyết định](https://arxiv.org/abs/2612.35342), [đối chiếu bộ nhớ với môi trường](https://aclanthology.org/2026.findings-emnlp.16/) và [truy vết quyết định](https://arxiv.org/abs/2609.03787). Áp dụng kiểm tra trạng thái và các bước có nguồn. Hoãn kho đồ thị và tách microservice vì mới triển khai một phòng.

### UC-22 · đo từng bước thực thi

Theo cách đánh giá ở nhiều mức của [Agentic CLEAR (ACL 2026)](https://aclanthology.org/2026.acl-demo.74/), phân biệt lượt hỏi với bước thực hiện. Dùng đồng hồ đơn điệu độ phân giải cao tại thao tác đọc tri thức, đề xuất thiết bị hoặc giải quyết ý định. Chỉ tính phần xử lý trực tiếp của vai tạo kết quả. Không chia thời gian tải danh mục, đọc trạng thái theo lô, lập lại kế hoạch hay gọi mô hình cho các vai. Với đề xuất chuyển hồ sơ, vai hiện tại thực hiện đề xuất. Vai đích chưa nhận câu hỏi mới.

Tổng hợp trong bộ nhớ giao diện theo mã và phiên bản vai thực thi. Chỉ xét bước đã trả về trong những lượt được phép đo, tối đa 20 lượt gần nhất mỗi vai nhận. Giữ một bản ghi AgentInteraction cho mỗi câu hỏi được ghi. Xóa bảng theo lịch sử hội thoại. Dữ liệu này mô tả chi phí tạo bước thành công, chưa đánh giá độ chính xác, tỷ lệ lỗi hoặc độ trễ đầu cuối của từng vai.

Với Guide, giữ nguyên hành trình hai phần khi khách yêu cầu giới thiệu phòng rồi gặp giảng viên. Kiểm đúng hai ý theo thứ tự sau khi tách câu, giữ kiểm tra phạm vi và quyền trước khi lập hành trình. Nếu có điều kiện loại trừ, phủ định hay bước bổ sung, xử lý theo từng ý như hiện hành để không bỏ sót ràng buộc. Không tự đổi vai.

### P507 · tách logic phục vụ nhiều giao diện

Giữ FastAPI modular monolith. Tách việc tính thống kê AgentInteraction khỏi router. Truy vấn nhóm duy nhất theo phòng, phiên bản gói, mã và phiên bản hồ sơ. Hồ sơ chưa được đo có số lượt bằng 0, độ trễ rỗng. Không tải từng truy vấn riêng theo từng agent. Giữ bộ đếm và điều kiện truy cập trong cùng giao dịch đọc. Tách ánh xạ câu hỏi làm rõ khỏi chính sách cấp quyền và điều khiển cảnh.

Khi bộ phân giải trả nhiều ứng viên, dùng trực tiếp các hồ sơ đã được lọc công khai trong lượt hiện tại, giới hạn sáu mã. Không phân tích lại chuỗi trả lời để lấy mã. Chỉ đưa lựa chọn cho một mục tiêu duy nhất. Máy chủ đọc lại dữ liệu khi gửi lượt mới, kể cả sau gợi ý. Chức năng tự chọn đích trong cảnh vẫn tắt. Không thêm dịch vụ mạng, phụ thuộc, quyền, migration hoặc bộ nhớ liên phiên. Chế độ mô hình qua loopback tiếp tục kiểm tra kiểu đầu ra và dùng luật khi mất dịch vụ.

### Hội thoại và thực nghiệm P507 trên nền 87fb3d2

Mục tiêu của UC-22 là nhận cách hỏi tiếng Việt thông dụng mà vẫn phân biệt rõ câu tra cứu, yêu cầu tác động và trường hợp thiếu dữ liệu. Giữ nguyên FastAPI, PostgreSQL và đường đọc công khai. Đặt các mẫu đọc thuần túy ở agent_routing, phân loại một lần theo mục đích. Chỉ mở rộng khi đã định danh duy nhất. Không suy ra thiết bị từ một từ đơn, không chuyển câu phủ định thành xác nhận. Câu về vị trí, công dụng và tình trạng vẫn qua bước kiểm đối tượng và quan sát của answer_turn. Giữ cách xử lý khóa cũ, từ chối quyền và yêu cầu ngoài phạm vi.

Tách phép so sánh khỏi router và khỏi dữ liệu khách. Kiểm câu đầu vào tổng hợp bằng luật, mô hình phân loại văn bản cục bộ nhỏ dùng tần suất từ theo lớp và tùy chọn LocalAnalyzer qua loopback. Sau đối chứng, cho phép chọn rõ bộ phân loại nhỏ trong cấu hình mô phỏng P507. Thuật toán Naive Bayes đa thức dùng xác suất có làm trơn cộng một và xác suất tiên nghiệm đều. Từ ngoài từ điển bị bỏ qua. Nếu tỉ số hai khả năng lớn nhất dưới 1,4 hoặc không có cụm tên máy lạnh kèm hai chữ số, không nhận gợi ý. Mỗi tiến trình dùng chung một bộ trọng số bất biến trong lúc phục vụ. Nó không phải LLM sinh văn bản. Với mỗi đề xuất, kiểm đoạn trích thuộc câu gốc, ý định và đối tượng qua ground_hint. Mọi câu trả lời vẫn lấy từ nguồn ứng dụng. Không tin văn bản model làm dữ liệu đo hoặc hành động. Tách lỗi mô hình, số gợi ý được dùng và số đáp án đúng. Chưa cấu hình mô hình ngoài thì bỏ nhánh đó, không gắn kết quả giả lập cho LLM.

### P507 · Hỏi bằng giọng nói và mô hình tại máy

Giữ FastAPI, PostgreSQL và một tiến trình quản lý đề xuất. Công cụ Windows chọn chế độ theo yêu cầu tường minh. Khi chạy thử Ollama, nạp trước qwen2.5:0.5b trên 127.0.0.1:11434, thử một câu AC-01, giới hạn phản hồi và kiểm tra lược đồ. Nếu không sẵn sàng, chuyển sang p507-words-v1 và thông báo rõ. Không gửi dữ liệu phiên, lịch sử hoặc toàn bộ danh mục cho bộ phân tích. Không nạp trọng số trong tiến trình API.

LocalAnalyzer chỉ xử lý câu đọc ngầm định sau parser_skip_reason. Mô hình không có công cụ ghi. ground_hint đối chiếu ý định, đoạn trích và mã duy nhất với dữ liệu trong phạm vi hiện tại. Tái sử dụng bộ luật cho câu rõ nghĩa, từ chối điều khiển thiết bị. Khi bộ phân tích trục trặc, thử WORD_ANALYZER cho câu đủ điều kiện, giữ chẩn đoán lỗi ban đầu. Phản hồi lấy từ hồ sơ hoặc quan sát được phép đọc. Lỗi chọn đoạn không được làm lộ văn bản mô hình. Duy trì kiểm tra phiên bản khi xác nhận bước tiếp.

### Thời gian chờ khi chạy Qwen trên CPU

Dành riêng 8 giây cho phân tích với qwen2.5:0.5b trên cổng Ollama chuẩn, bên trong hạn giao diện 15 giây. Giữ hạn kết nối 1 giây. Các bộ phân tích khác vẫn có ngân sách 2 giây. Chi phí khởi động và thời gian phản hồi của lượt người dùng phải đo riêng. Luôn từ chối phản hồi tới sau ngân sách.

## P507 · Hiển thị hội thoại theo nhu cầu (30/12/2026)

- Tại Characters.tsx giữ nguyên vị trí hai vai, agentId, sự kiện agent-motion, agent-word và cơ chế chọn qua cha. portrait.ts tạo hình theo trục Y, nối các khớp tay và chân, tách thân, đầu và miệng thành ba mesh mỗi vai. Gộp theo khớp một lần khi dựng vai, màu đỉnh tuyến tính, vật liệu vải mờ. Không ghi vào GLB, không tải tài sản bên ngoài. R3F quản lý vòng đời các geometry gắn trên mesh.
- motion.ts tách tính toán tư thế khỏi React. Chỉ vai đang nghe, tra cứu hoặc phát được yêu cầu cập nhật theo thời gian. Tối đa 24 lần yêu cầu mỗi giây ngoài khung hình của hệ thống. Tắt khi ẩn trang, ở xa hơn 7 m, giảm chuyển động hoặc tháo vai. Dừng phát phải khép miệng ngay, không dùng tín hiệu biên từ của vai trước. Đo hướng camera theo hệ tọa độ cục bộ, giới hạn xoay cổ. Chuyển động miệng chỉ là minh họa, không phải đồng bộ âm vị.
- P507Lighting định hướng nguồn chính về tâm mặt bằng, tách màu sáng và sáng hắt, giữ một bản đồ bóng 1024² và ShadowSync. Không thay bố trí, giá trị gốc của vật liệu R5, dữ liệu nghiệp vụ hoặc phép đo.
- AgentPanel tách phần cuộn .agent-scroll và vùng thao tác .agent-footer. Chỉ cuộn nội dung bên trong khi có trả lời. Giữ cùng một Conversation khi mở tùy chọn, đặt lại theo id khi đổi vai. Không thay đổi API, chế độ đồng ý, thời hạn tham chiếu hoặc điều kiện xác nhận đích.

## P507 · Bảo toàn bản nháp quản trị (30/12/2026)

Phân biệt AgentConflict (HTTP 409) với lỗi quyền hoặc lỗi mạng trong contract.ts. Trong AgentAdmin, khi lưu hồ sơ xung đột, cho phép đọc lại admin/agents?room=P507, chọn đúng id và object_id của phiên bản mới hơn. Giữ nguyên nháp cũ nếu đọc thất bại. Khi người dùng chọn tiếp tục, chỉ mang sang các trường văn bản họ đã thay đổi so với phiên bản nền. Lấy nguồn chưa sửa và hai cờ enabled, visibility theo bản máy chủ, thông báo rõ và cho phép người dùng xem lại. Không tự lưu, không sửa trạng thái mô phỏng. Khi bỏ nháp đã chuyển nền hoặc khi lưu thành công phải nạp lại danh sách. Nếu lại gặp 409 thì lặp lại kiểm tra. Không lưu nháp vào bộ nhớ bền vững.

Khi xuất CSV chỉ số, tạo tập cột từ tất cả các hàng đã lọc. Ánh xạ từng giá trị theo tên cột, ghi ô rỗng cho giá trị thiếu, giữ bộ mã hóa csvCell và không đưa nội dung hỏi đáp vào tệp.

## P507 · Từ câu hỏi đến đích và câu hỏi kế tiếp (30/12/2026)

Dùng lại phân rã mục tiêu, kiểm tra đề xuất và phản hồi công khai hiện có. Không thêm endpoint, dữ liệu theo dõi, agent hoặc quyền mới.

- Trong contract.ts, journeyActors nhận câu trả lời thành công cùng danh sách hồ sơ đã công bố. Chỉ hiển thị các vai thực thi trong steps khớp danh sách, giữ thứ tự, gộp vai kề nhau, tối đa sáu bước. Không hiển thị ghi chú kỹ thuật hoặc suy đoán đường đi hình học.
- Sau khi chuyển vai, gợi ý theo hồ sơ và loại đối tượng. Khi có đề xuất hợp lệ, phù hợp để hỏi thêm, người dùng có thể soạn câu về vai đích bằng mã tường minh. Nút soạn không tự gửi, không cấp quyền micro, không xác nhận thay người dùng. Không tiếp tục dùng đề xuất sau khi hủy hoặc hết hạn.
- AgentPanel gửi văn bản và nhận giọng trực tiếp qua cùng send nhưng phân biệt nguồn. Khi yêu cầu gõ hoàn thành, chỉ xóa giá trị vẫn khớp với bản đã gửi. Câu nói trực tiếp không xóa bản nháp bàn phím. Nếu xác nhận bị từ chối, nút hỏi lại chỉ khôi phục văn bản để kiểm tra, không sử dụng lại mã tác vụ. Dừng, đổi vai hoặc đóng phiên phải bỏ trạng thái hỏi lại. Không lưu nội dung ngoài phiên.
- Kiểm tra vòng lặp TCP trên Windows bằng cổng tạm thuộc riêng bộ khởi động trước khi tạo tài nguyên và chạy PostgreSQL. Chỉ thử trên 127.0.0.1, giới hạn thời gian, đóng mọi socket, không sửa quyền mạng hoặc cấu hình máy. Tách lỗi không thể kết nối trong phiên khỏi lỗi dịch vụ chiếm cổng.

Đối chiếu hình học Windows tại 6e19c7e. Mặt bàn A05 có tâm cao 0,875 m và nửa bề dày 0,025 m. Mép gần giảng viên cách gốc nhân vật theo Z khoảng 0,295 m. Lòng bàn tay cũ ở 0,847 m giao mặt bàn. Nâng cẳng tay, cổ tay, ngón và lòng bàn tay để cạnh dưới phần nằm trên bàn không thấp hơn 0,900 m. Chia đường dây thẻ qua vai và ngực để không bị áo che đứt đoạn. Chỉ chỉnh hình học nhân vật sinh tại runtime, giữ nguyên R5.

Sau ảnh cd729d1, hạ khuỷu tay giảng viên và đặt cổ tay gần mép bàn hơn để cẳng tay có độ nghiêng, vẫn kiểm tra khoảng hở bằng phép đo đỉnh. Bổ sung điểm tựa ở ve áo cho dây thẻ. Giữ ba mesh theo mỗi vai. Trên nút hướng nhìn tới nhân vật dùng tên vai đã công bố. Mã đối tượng vật lý tiếp tục giúp phân biệt các thiết bị cùng loại.

## Bộ lập kế hoạch · DEC-P507

Trong agent_planner.py, plan_decision dùng RoomTools và Observation. Chỉ xử lý một yêu cầu có mẫu rõ ràng từ hướng dẫn viên của P507 trước khi tách câu theo từ “và”. Chuẩn hóa mã từ danh mục công khai, cho phép bỏ tiền tố P507 và cách gọi điều hòa. Đòi hỏi hai mã khác nhau cùng loại khi so sánh. Chỉ dùng thiết bị có UUID và vị trí hợp lệ, loại giá đỡ và mục chưa đặt. Bỏ qua suy luận ngôn ngữ cho hai dạng yêu cầu này. Không tự sửa mã lạ hay bỏ qua phần yêu cầu thừa.

Đọc theo lô, chọn theo trạng thái và kiểm lại bằng chứng trước khi trả lời. Giới hạn chung 30 lượt công cụ, hai giây, tối đa hai lần lập lại. Lưu trong đề xuất cả phiên bản hồ sơ và quan sát của máy gốc lẫn máy được chọn. Thiếu trạng thái của máy gốc hoặc một vế so sánh thì không kết luận. Mỗi bước nêu mã, trạng thái và nguồn. Các kết quả không có đích không tạo tác vụ. Không thêm bảng, dịch vụ, bộ nhớ dài hạn hoặc phụ thuộc.

### P507 · Phụ thuộc khi xác nhận UC-22

Từ Proposal.profiles dựng tập hồ sơ đang công khai. Đối chiếu room_mapping một lần cho các hồ sơ có object_id, bỏ qua vai không gắn vật. Kiểm nguồn và đích trong cùng phạm vi, sau đó dùng lại so sánh phiên bản quan sát và TaskStore. Sai lệch trả 409 như hợp đồng hiện có. Không thêm bảng, endpoint hoặc mẫu âm thanh. Lựa chọn phân loại từ giữ mặc định. Câu đã dùng sửa định tuyến chuyển thành hồi quy, tách khỏi đánh giá mù.
