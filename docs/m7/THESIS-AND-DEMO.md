# Chuẩn bị luận văn và demo M7

[Bản thảo bốn chương, kết luận, đối chiếu 13 KPI và phụ lục](THESIS-DRAFT.md) đã có kết quả kỹ thuật ban đầu. Bảng sau dùng để chuẩn bị đánh giá và demo. Cần bổ sung dữ liệu được phép, thẩm định và hướng dẫn trình bày của trường.

| Nội dung dự kiến | Nguồn | Implementation hoặc bằng chứng | Có thể viết | Điều kiện còn thiếu |
| --- | --- | --- | --- | --- |
| Đặt vấn đề, mục tiêu, phạm vi, khảo sát | [D01](../analysis/D01-SURVEY.md), [D02](../requirements/D02-SRS.md) | Viewer P507 và quyết định R5 | Bối cảnh, câu hỏi nghiên cứu, phạm vi prototype | Hai phòng, số đo và kiểm kê |
| Tổng quan và cơ sở lý thuyết | [Nghiên cứu công nghệ](../11-renderer-poc-comparison.md), [ADR](../decisions/0001-technology-options.md) | PoC renderer, WebXR và tài liệu tham chiếu đã dùng | Tiêu chí lựa chọn, khái niệm, phạm vi so sánh | Rà soát tài liệu Digital Twin vật lý ở giai đoạn nghiên cứu sau |
| Yêu cầu và phân tích nghiệp vụ | [D02](../requirements/D02-SRS.md), [D03](../analysis/D03-USE-CASES.md) | Luồng Viewer, quản trị, Visitor và Guest | Tác nhân, quy tắc, KPI | Xác nhận quy trình tại AIRC |
| Kiến trúc, dữ liệu và giao diện | [D04](../design/D04-SDD.md), [D05](../design/D05-DATABASE.md), [D06](../design/D06-INTERFACES.md) | Modular Monolith, model/migration, REST và WebSocket | Giải thích các quyết định và luồng AS-IS | Nguồn vật lý, quyền và thiết kế đồng bộ sau khi chốt nguồn |
| Mô hình 3D, tương tác, WebXR | [R5](../decisions/P507-R5-ACTIVE-BASELINE.md), [D07](../ui-ux/D07-INTERACTION.md) | Room Package, adapter R5, ghế, lifecycle và IWER | Hình học, ánh xạ ID, điều hướng và kết quả hồi quy | Thiết bị thật, đối chiếu không gian |
| Đồng bộ và phân tích trải nghiệm | [M3](../m3/P507-M3-INTEGRATION.md), [M4](../m4/VISITOR-SESSIONS.md) | State/Outbox, Admin manual-first, Visitor, Analytics | Đồng bộ backend–Viewer và phương pháp xác minh các luồng synthetic | Trace nguồn vật lý và chính sách dữ liệu thực |
| Thiết kế thực nghiệm | [D08](../testing/D08-TEST-RTM.md), [phiếu M6](../closure/FIELD-AND-KPI-PROTOCOL.md) | Oracle, runner, 13 KPI gốc | Workload, kế hoạch đo, xử lý sai lệch | Duyệt protocol, người tham gia và thiết bị |
| Kết quả, thảo luận, hạn chế, kết luận và hướng phát triển | [D08](../testing/D08-TEST-RTM.md), [D09](../deployment/D09-OPERATIONS.md) | Evidence software, quy trình tái lập | Viết phạm vi đã kiểm và giới hạn hiện tại | Kết quả thực nghiệm có quyền, đánh giá giảng viên |

## Đóng góp kỹ thuật có thể trình bày

Thiết kế và tích hợp kiến trúc ứng dụng cùng Room Package, Viewer dùng chung và mapping identity ổn định. Xây dựng mô phỏng tương tác P507, adapter WebXR và Guest Preview đọc có giới hạn. Tích hợp Admin manual-first, State/Realtime, lifecycle Visitor, Questions/Feedback và báo cáo Analytics. Xây dựng regression, oracle và quy trình vận hành tái lập. Ghi Three.js, React Three Fiber, WebXR, FastAPI, PostgreSQL và IWER là công nghệ kế thừa. Phạm vi đồng bộ đã có bằng chứng là backend–Viewer trên dữ liệu synthetic.

## Kịch bản trình diễn trên laptop

1. Mở Home → Không gian → P507. Nêu phạm vi một phòng và dữ liệu synthetic.
2. Di chuyển, chọn đối tượng, mở thông tin, thử tương tác ghế và trở lại điểm nhìn mặc định.
3. Mở Admin ở tab riêng. Xem Catalog, cập nhật một trạng thái synthetic bằng State Editor và kiểm Viewer nhận đúng giá trị/đối tượng qua luồng được phép.
4. Đồng ý ghi một phiên synthetic, tương tác, kết thúc và xem bản ghi trong Analytics. Khi cần minh họa gửi câu hỏi hoặc đánh giá, dùng nội dung fixture.
5. Mở Guest Preview loopback độc lập qua [runbook](../m5/GUEST-PREVIEW.md), giới thiệu phạm vi đọc, nút AR và fallback. Dùng kết quả IWER đã ghi để giải thích vòng đời tương tác, rồi nêu thử nghiệm thiết bị còn chờ.
6. Kết thúc bằng điều kiện đồng bộ vật lý gồm nguồn, cadence, quyền, provenance, clock alignment và protocol đo.

## Dự phòng

Mất Internet thì tiếp tục loopback với dependencies và bundle đã chuẩn bị. Backend chưa sẵn sàng thì dùng readiness và log theo [D09](../deployment/D09-OPERATIONS.md), sau đó dùng ảnh/báo cáo synthetic đã được phép nếu chưa khôi phục. Khi GLB lỗi, kiểm asset lock và bản sao owner-local. Khi XR unsupported, thiếu HTTPS được duyệt hoặc thiếu thiết bị, dùng Web3D laptop và báo cáo IWER được ghi nhãn emulation. Ghi ngày, SHA và kết quả rehearsal khi thực hiện.
