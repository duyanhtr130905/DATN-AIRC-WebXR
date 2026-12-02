# D01 — Khảo sát và phân tích hiện trạng

**Phiên bản 1.3 · 02/12/2026 · IN_REVIEW**

[Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

## Bài toán và mục tiêu

Đề tài tạo bản sao số không gian AIRC để khách khám phá phòng, tìm đối tượng, đọc trạng thái được phép công bố và lưu vết tương tác theo chính sách được duyệt. Hệ thống phục vụ ba nhóm mục tiêu về không gian và dữ liệu (MT1), trải nghiệm Web3D/XR (MT2), và phiên/sự kiện/báo cáo (MT3). [Charter](../01-project-charter.md) · [KPI gốc](../02-requirements-kpi.md).

| Bên liên quan | Nhu cầu và trách nhiệm đã xác định |
| --- | --- |
| Khách tham quan | Tìm phòng và đối tượng, xem thông tin, điều hướng, chọn trải nghiệm tương thích. Kịch bản người dùng thực cần đồng thuận. |
| Người vận hành | Duy trì danh mục và quan sát thủ công, xem lịch sử và báo cáo mô phỏng. Tài khoản trên môi trường demo có phạm vi riêng. |
| Đầu mối AIRC | Xác nhận danh sách phòng, kích thước, hiện trạng thiết bị, nguồn/cadence và quyền lưu, trình diễn hoặc công bố. Quy trình nội bộ chưa có biên bản khảo sát xác nhận. |
| Chủ đồ án, giảng viên | Chốt phạm vi, protocol nghiệm thu, tiêu chí dữ liệu và thiết bị. |
| Nhóm phát triển | Duy trì asset/ID, API, giao diện, môi trường kiểm thử và bằng chứng tái lập. |

## Phương pháp khảo sát và kiểm tra trực quan

Chủ dự án cung cấp mô tả công năng, giờ hoạt động và 13 ảnh tham chiếu để nhận diện vùng chức năng và nhóm đồ vật. P507 là phòng làm việc của nghiên cứu sinh AIRC và thực tập sinh. Giờ làm việc thông thường là 08:30–17:30, thứ Hai đến thứ Sáu. Theo chủ dự án, thiết bị nhìn chung ở tình trạng tốt, chưa phát hiện hỏng hóc, và phòng không có sản phẩm nghiên cứu hoặc thiết bị đặc biệt.

Qua ảnh có thể nhận diện bàn, ghế, màn hình, máy tính, tủ tài liệu, TV, máy chiếu, cây nước, tủ lạnh, kệ sinh hoạt, bộ ấm chén, bảng trắng, kệ giày, cửa sổ, rèm và các cụm trang trí. Phạm vi quan sát dừng ở nhóm đối tượng. Kiểm kê số lượng, model thiết bị và tình trạng từng món cần khảo sát có biên bản. Ảnh được dùng để đối chiếu bố cục và không dùng để nhận diện cá nhân.

Chủ dự án đánh giá bản mô phỏng sau tinh chỉnh qua bảy cặp ảnh trước và sau ở cùng góc nhìn và chấp nhận hình thức, bố cục của P507 R5 Compact cùng Visual Alignment. Mức giống 90–95% là định hướng cảm quan khi dựng cảnh. Khảo sát chưa có phép đo định lượng độ tương đồng hoặc sai số hình học đã được AIRC xác nhận.

## AS-IS — Dữ liệu và tính khả thi

| Nguồn | Căn cứ | Dùng trong hệ thống |
| --- | --- | --- |
| Khảo sát P507 do người dùng cung cấp | 6,00 × 8,10 × 3,50 m, USER_REPORTED/PROVISIONAL. G0 có hướng dựng và danh mục mở. Chưa có xác nhận độc lập hay quyền công bố ảnh gốc. | Căn cứ hình học và câu hỏi kiểm chứng. |
| Dữ liệu do AIRC xác minh và cấp quyền | Đang chờ biên bản kiểm kê, kích thước, provenance và phạm vi quyền sử dụng. | Chỉ dùng cho công bố hoặc nghiệm thu khi đã có đủ xác nhận. |
| Mô hình R5 Compact | 7,26 × 10,76 × 3,50 m virtual. 150 logical ID đã bố trí, gồm 121 UUID trước đây và 29 UUID bổ sung, 34 ghế có tương tác. Hai logical ID UNPLACED được giữ trong manifest. | GLB/manifest khóa hash, bản demo R5, bộ test kỹ thuật. |
| Catalog và quan sát synthetic | Revision `p507-r5-synthetic-v1`, nguồn CLI và protected Admin, ba loại lịch phòng/tình trạng thiết bị/thông tin trưng bày. | Chứng minh luồng ánh xạ, provenance, history, cập nhật realtime và cô lập visibility trên DB riêng. |
| Evidence Visitor | Fixture M4 và hai context phòng synthetic trong oracle sản phẩm. | Đối chiếu queue, ACK, retry, reload và export. Fixture chỉ có giá trị kỹ thuật và nằm ngoài số phòng thực. |
| Chrome và IWER | Browser local có WebGL, fixture XR có thể kiểm vòng đời. | Phép đo kỹ thuật. Nghiệm thu AR di động, HMD VR, hiệu năng đại diện và người dùng cần thiết bị/protocol tương ứng. |

[Checklist khảo sát](../04-airc-survey-checklist.md) · [G0](../3d-production/P507-G0-PRODUCTION-SPEC.md) · [Nguồn dữ liệu](../05-data-source-strategy.md) · [Khả thi thiết bị](../06-device-feasibility.md) · [Quyết định R5](../decisions/P507-R5-ACTIVE-BASELINE.md).

## Phạm vi và tính khả thi

Khảo sát hiện tại kết hợp mô tả của chủ dự án, quan sát qua ảnh và đối chiếu mô hình. Kích thước thực địa 6,00 × 8,10 × 3,50 m do người dùng cung cấp. Kích thước 7,26 × 10,76 × 3,50 m thuộc phương án ảo R5 Compact có điều chỉnh bố trí và lối đi. Đánh giá sai số cần mốc đo và inventory có xác nhận AIRC.

| Chiều khả thi | Căn cứ hiện có | Ràng buộc, giả định và việc cần xác nhận |
| --- | --- | --- |
| Kỹ thuật | R5 và Viewer local đã kiểm mapping, tương tác, Catalog, realtime và vòng đời XR qua emulator. | WebGL cho canvas. AR/VR tùy capability, quyền, thao tác người dùng và thiết bị. |
| Vận hành | Operator có luồng manual-first và báo cáo fixture. | AIRC cần chỉ định đầu mối, nguồn, chu kỳ cập nhật và trách nhiệm xử lý stale. |
| Dữ liệu, quyền | Tài liệu người dùng cung cấp và synthetic fixtures. | Thiếu inventory thực địa, quyền, ảnh được công bố và chính sách dữ liệu khách. |
| Đo lường | Có oracle kỹ thuật và protocol hiện trường. | Thiếu dữ liệu thiết bị mục tiêu, workload đủ phòng và người tham gia có đồng thuận. |

Rủi ro trọng yếu gồm ánh xạ sai, hiển thị dữ liệu stale hoặc ngoài quyền, mất sự kiện khi offline, khác biệt thiết bị và sử dụng sai số liệu synthetic. Kiểm soát tương ứng gồm hash/UUID, tách visibility, giữ queue đến ACK và định trước điều kiện đo.

## TO-BE — Phạm vi và xác nhận thực địa

M6 cần danh sách ít nhất ba không gian thật, quyền sử dụng và metadata hiện trường. Hai vị trí trong danh mục giao diện hiện là placeholder khóa. Bản demo P507 có thể thử phiên, câu hỏi và đánh giá bằng dữ liệu synthetic sau khi bật cờ tương ứng. Dữ liệu từ khách thật vẫn chờ chính sách và quyền của AIRC.

- #1 · Xác nhận không gian phù hợp và người phụ trách từng nơi.
- #2 · Ghi phép đo, thời điểm, người xác nhận, tình trạng từng vật, sai số và đối chiếu dấu mốc ảnh với GLB.
- #3 · Ghi riêng quyền lưu nội bộ, trình diễn, đưa vào luận văn và công bố. Chốt nguồn cho từng loại trạng thái, cadence, ngưỡng stale và người sửa.
- #4/#5 · Chốt thiết bị, trình duyệt, kiểm capability rồi thực hiện vòng vào/tương tác/thoát/recover trên thiết bị thật.
- #20/#33 · Đối chiếu phạm vi xác nhận trực quan của chủ dự án tại PR #41 và lưu riêng các phép kiểm lối đi, tương tác và thiết bị theo điều kiện tương ứng.
- Xác nhận protocol MT1–MT3 với giảng viên trước khi thu dữ liệu người dùng hoặc đo nghiệm thu.

[Backlog thực địa](../backlog/README.md) · [Rủi ro](../03-risk-register.md) · [Trạng thái](../PROJECT_STATUS.md)

## Kết luận khảo sát

Có đủ đầu vào để đánh giá ứng viên P507 R5 Compact local và kiểm khả thi kỹ thuật theo chức năng. Mở rộng phòng, công bố dữ liệu và xác nhận MT1–MT3 phụ thuộc dữ liệu và các phiếu xác nhận hiện trường. D02 chuyển các kết quả này thành yêu cầu và tiêu chí kiểm thử.
