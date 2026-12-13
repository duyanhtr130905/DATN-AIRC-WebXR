# P507 — Bản sao số không gian dựa trên dữ liệu quản lý

**Thiết kế M3 · IN_REVIEW · 13/12/2026**

Mục tiêu của hệ thống là mô tả phòng và các tài sản định danh được, trình bày thông tin quản lý theo nguồn qua WebXR, đồng thời giữ lịch sử quan sát và trải nghiệm. P507 là phạm vi triển khai của đợt này. Khả năng đóng gói cho phòng tiếp theo tiếp tục dựa trên Room Package. [ADR-0001](0001-technology-options.md) · [Yêu cầu và KPI](../requirements/D02-SRS.md)

## Cơ sở nghiên cứu

ISO/IEC 30173:2023 hệ thống hóa khái niệm, bối cảnh hệ thống, vòng đời và bên tham gia của bản sao số. Hồ sơ áp dụng các khái niệm đó để chỉ rõ đối tượng tham chiếu, người chịu trách nhiệm, quá trình duy trì danh tính và vòng đời biểu diễn. Đối chiếu phần công bố của tiêu chuẩn, chưa đánh giá sự phù hợp đầy đủ. [ISO/IEC 30173:2023](https://www.iso.org/standard/81442.html)

Digital Twin Consortium yêu cầu nhận diện đối tượng/thực thể có thật cùng tần suất và độ trung thực của đồng bộ. P507 chọn đồng bộ theo lần thay đổi hoặc kiểm tra được ghi nhận. Độ trung thực hình học đánh giá bằng khảo sát/đối chiếu mapping và sai số. Độ trung thực thông tin đánh giá qua nguồn, độ mới, phạm vi và mức xác minh của từng quan sát. [Digital Twin Consortium](https://www.digitaltwinconsortium.org/2020/12/digital-twin-consortium-defines-digital-twin/)

Theo phân loại của Kritzinger và cộng sự, mức tích hợp được phân biệt bởi chiều và mức tự động của luồng dữ liệu. Luồng vật lý ↔ hệ thống của P507 phụ thuộc con người, vì vậy chưa đạt lớp Digital Twin tự động hai chiều trong phân loại sản xuất này. WebSocket chỉ tự động hóa phân phối thay đổi đã ghi trong hệ thống số. Scene tổng hợp hoặc catalog CRUD đứng riêng chỉ cung cấp biểu diễn và thao tác dữ liệu. Hồ sơ dùng thuật ngữ bản sao số dựa trên dữ liệu quản lý cho hệ thống có danh tính, nguồn quan sát, đồng bộ phân quyền, lịch sử và vòng phản hồi được mô tả dưới đây. [Kritzinger và cộng sự, 2018](https://doi.org/10.1016/j.ifacol.2018.08.474)

Vainionpää và cộng sự phân tích mối liên hệ giữa bản sao số, hành động trên đối tượng vật lý và tương tác của con người. P507 giao quyết định nghiệp vụ cho vai trò có thẩm quyền. Ví dụ, phản hồi “thiết bị chưa sử dụng được” dẫn đến kiểm tra, ghi quan sát có nguồn, xử lý theo quy trình của phòng nếu cần, rồi ghi lại sau lần kiểm tra tiếp theo. Trình tự này cần được chứng minh bằng nhật ký nghiệp vụ và quyền nguồn. Synthetic chỉ chứng minh chu trình kỹ thuật. [Vainionpää và cộng sự, 2022](https://doi.org/10.1145/3569219.3569376)

## Danh tính, độ mới và ranh giới thông tin

UUID Catalog là khóa kỹ thuật ổn định. Khi khảo sát, ghi rõ hệ mã, nguồn và người đối chiếu trong bằng chứng được phép. ID R5 là định danh mô hình trong một revision, không tự chứng minh một tài sản thật. Thay biểu diễn hoặc hiệu chỉnh đo đạc giữ UUID. Tài sản được thay thật có UUID riêng. Khi dữ liệu nguồn mâu thuẫn, dùng trạng thái chờ đối chiếu và giữ lịch sử thay đổi.

Chỉ sử dụng room_schedule, equipment_status và exhibit_info. Mục tiêu M3 là hiển thị thời điểm quan sát và ghi nhận, nguồn và mức xác minh theo quyền. Chu kỳ có thể khác nhau theo loại. Khi chưa có SLA được xác nhận, UI hiển thị thời điểm và nhãn chưa rõ độ mới; trạng thái kết nối và thời điểm quan sát có ý nghĩa riêng. Không suy đoán trạng thái vật lý từ mất kết nối, trạng thái hiển thị, hoạt ảnh hoặc tần suất nhập.

| Phạm vi | Nội dung và điều kiện |
| --- | --- |
| Synthetic | Fixture có nhãn và được phép theo profile; dùng kiểm thử và so sánh. |
| Admin private | Quan sát, mã và file được cấp quyền riêng. Owner-entered giữ nhãn chờ xác minh. |
| Public/Guest | Chỉ projection và tài nguyên synthetic đã được cấp trong cấu hình hiện hành. Asset, mã, phê duyệt và trạng thái riêng không đi vào kênh này. |
| Real verified | Chỉ khi có chứng cứ nguồn và người có thẩm quyền xác minh. Quyền dùng trong Admin, luận văn, hội đồng, Guest và GitHub xét độc lập. |

## Quyết định cho M3

Giữ ADR-0001, P507 R5 Compact và 13 KPI gốc. Tập trung vào quan sát có nguồn do người quản trị nhập. Dùng lại dịch vụ Catalog, State và lịch sử. Bổ sung cách xem dữ liệu theo UUID trong Shared Viewer ở phạm vi Admin. Kênh khách tiếp tục chỉ nhận synthetic. [Kiến trúc](../design/D04-SDD.md) · [Hợp đồng](../design/D06-INTERFACES.md)

[Kiểm kê R5](../evidence/P507-R5-OBJECT-AUDIT.md) cho thấy một tài sản có thể liên quan đến nhiều mesh, bóng và collider. Vì vậy, thêm hay lưu trữ bản ghi không tự thay đổi hình học. Blender và Room Package tiếp tục quản lý tài sản và mapping.

**Hoãn triển khai.** Base Room + Dynamic Objects là hướng mở rộng. Hoãn thư viện asset, tải GLB qua Admin, Scene Editor, đổi vị trí, góc xoay và tỷ lệ trên web, Scene Draft, Rebase, Activation, Restore mới, quản lý revision tài sản phức tạp, kiểm định hình học GLB và va chạm động phía server dành cho trình biên tập, chuyển revision cảnh trong phiên và giao thức riêng cho việc đó. Giữ nguyên kiểm tra gói, bảo mật, lịch sử, phiên bản, CAS, idempotency và khả năng phục hồi hiện có.
