# P507 R5 · Lượt hoàn thiện ứng viên thống nhất

**HISTORICAL / AS-OF** · Draft PR #35 tại `cccbec2`. Kết luận và thao tác dưới đây thuộc lượt hội tụ. Xem [D08](../testing/D08-TEST-RTM.md), [D09](../deployment/D09-OPERATIONS.md) và [Project Status](../PROJECT_STATUS.md).

Draft PR #35 hội tụ UI sản phẩm và PR #38. Main tại lúc đối chiếu là `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be`. SHA tích hợp `cccbec26131684c707e1741273b2c1686b8f53c4` chứa main và SHA PR #38 `1119b211af8b4e035f18a0a665ee32043475ba7d`. Khoảng cách tính từ PR #38 là ahead 4, behind 0. Đánh giá độc lập trước lượt sửa là **PARTIAL / CORRECTION REQUIRED**. [Draft PR #35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35).

## U1 · Trật tự đồng bộ M4

Giao diện active của tab thứ hai có thể dựng từ localStorage trước khi GET của tab hoàn tất. Tắt mạng chỉ chặn request mới, trong khi phản hồi đã lấy được có thể vẫn cập nhật `view.remaining_events` sau khi test chèn fixture cùng session ID. GET đọc lại storage dưới khóa và áp dụng lại hàng đợi lên view máy chủ. Batch POST chỉ loại ID có ACK hợp lệ. Chênh lệch metadata `remaining_events: 498` ở assert lưu fixture phù hợp với thứ tự này.

Fixture giữ phản hồi GET của tab thứ hai, chuyển offline rồi cho phép phản hồi hoàn tất. Fixture thay storage sau khi lấy cùng khóa network, vì vậy GET hợp lệ cũ không còn phủ metadata của trạng thái test vừa cài. Worker đã xếp hàng kiểm lại online sau khi lấy khóa. Assert deep equality, 128 thao tác và terminal riêng, ACK mất rồi duplicate, proof và oracle vẫn nằm trong đường kiểm thử. [Workflow tại baseline](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46256998426).

## Ma trận kiểm

| Mục | Đường kiểm chứng | Gate |
| --- | --- | --- |
| U1 | `visitor-browser.mjs` và kiểm DB/CSV/JSON trong `test_visitor_postgres.py` | Exact HEAD PostgreSQL Windows và CI |
| U2 | Asset hook dùng bởi Viewer, XR fixture và Admin scene. Diagnostic Catalog dùng adapter 150 ID và public replica của sản phẩm | Typecheck, test 150 ID và full browser |
| U3 | `r5-browser.mjs`, gồm product route với hash/retry và capability mock, IWER, manual-frame fixture và real-time renderer | Full suite. Thiết bị vật lý chờ #4/#5 |
| U4 | Public State WebSocket báo thay đổi cho GET hiện hành. Kiểm tamper, rollback và state/history/outbox trong `test_p507.py`. Cleanup xác minh ownership, đường dẫn thực và server đã dừng | PostgreSQL và product E2E |
| U5 | Oracle 1.050 hàng, raw axe theo severity và product real E2E | Kiểm ID, ordinal, dữ liệu, riêng tư, CAS/history và recovery |
| U6 | [Contract Visitor và Feedback](VISITOR-POLICY.md) | Chờ quyết định chủ dự án, quyền dữ liệu và protocol |
| U7 | [Build và preview loopback](../deployment/D09-OPERATIONS.md). App validation chạy exact HEAD theo sự kiện PR. Workflow registry giữ việc lắp ráp và kiểm package | Đo bundle/GPU thực và kiểm GitHub CI |
| U8 | HEAD, JUnit, raw browser logs, OpenAPI, asset hashes và inventory trong bộ bàn giao | Kiểm SHA cùng báo cáo và nghiệm thu độc lập |
