# Backlog và lịch sử M0

> Đồng bộ 18/11/2026: GitHub live xác nhận #1–#5 vẫn OPEN. #1 `DEFERRED_FOR_M2; REQUIRED_FOR_M6`, không chặn prototype chức năng E0/E1 P507; ≥3 phòng không đổi tại M6. #2 survey/inventory thuộc M3/M6; #3 nguồn/quyền thuộc M3 và demo/nghiệm thu M6; #4/#5 thiết bị/protocol thuộc M5 và KPI M6. [ROADMAP](../ROADMAP.md) quản lý DoD; [PROJECT_STATUS](../PROJECT_STATUS.md) ghi snapshot. Các đoạn dưới là AS-OF lịch sử M0, không phủ nhận nguồn USER_REPORTED/provisional hiện có; chưa đóng hoặc đổi GitHub Milestone metadata của issue.

Ngày 14/11/2026. Năm issues đã tạo và đọc lại qua GitHub CLI; tất cả đều OPEN, chưa có bằng chứng hoàn thành và không được đóng chỉ vì có tài liệu M0.

| Blocker | Nội dung và tiêu chí |
| --- | --- |
| [Phòng AIRC — #1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/1) | [01](01-airc-rooms.md) |
| [Survey và inventory — #2](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/2) | [02](02-airc-survey.md) |
| [Nguồn và quyền dữ liệu — #3](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/3) | [03](03-data-rights.md) |
| [Galaxy AR — #4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/4) | [04](04-galaxy-ar.md) |
| [Nghiệm thu VR — #5](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/5) | [05](05-vr-acceptance.md) |

Không gán người chưa xác nhận, không tự liên hệ AIRC/giảng viên. Chủ dự án bổ sung bằng chứng có quyền chia sẻ và phân công khi review.

Cập nhật review fixes 14/11/2026: theo trao đổi người dùng thuật lại, hiện chỉ có phòng 507 và chưa có phần mềm quản lý thiết bị; inventory chờ chọn phòng. Chưa phải survey/scope/source-rights chính thức. Issues #1–#3 vẫn BLOCKED và OPEN; không thay KPI ≥3 phòng. Xem risk register/project status để biết provenance và giới hạn.


## Đối chiếu 07/12/2026

GitHub ghi nhận 11 issue mở. Đề xuất dưới đây phục vụ người nghiệm thu. [Roadmap](../ROADMAP.md) · [Trạng thái](../PROJECT_STATUS.md).

| Issue | Yêu cầu gốc | Đã thực hiện và nguồn | Còn thiếu | Đề xuất |
| --- | --- | --- | --- | --- |
| [#1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/1) | Xác nhận ít nhất ba phòng | P507 prototype và [Room Package](../m6/README.md) | Xác nhận hai phòng còn lại và quyền | OPEN · OWNER_INPUT_REQUIRED |
| [#2](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/2) | Sơ đồ, số đo, ảnh, kiểm kê | R5 và 20 ứng viên có [phiếu](../closure/FIELD-AND-KPI-PROTOCOL.md) | Kiểm kê thực, vật nhỏ và quyền | OPEN · OWNER_INPUT_REQUIRED |
| [#3](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/3) | Nguồn và quyền dữ liệu | Admin manual-first và [ma trận nguồn](../m3/P507-DATA-SOURCE-MATRIX.md) | Ba nguồn quan sát, cadence, provenance, trace và quyền | OPEN · RIGHTS_BLOCKED |
| [#4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/4) | Thử AR trên Galaxy A17 5G | [Runbook Guest](../m5/GUEST-PREVIEW.md) và regression phần mềm | Chạy Galaxy thật sau khi chủ dự án mở lại | OPEN · DEFERRED_BY_OWNER |
| [#5](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/5) | Phương án nghiệm thu VR | [Runbook thiết bị](../closure/SECURE-DEVICE-AND-VAULT.md) và IWER | Kính, runtime, protocol giảng viên | OPEN · HARDWARE_BLOCKED |
| [#20](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/20) | Bố trí, lối đi và ghế | R5 và Visual Alignment đã được chủ dự án chấp nhận. [PR #41](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41) | Đo clearance, vị trí và kích thước thực | OPEN · nghiệm thu hình thức đã có, thực địa chờ |
| [#22](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/22) | Restore asset ghim sau hết hạn artifact | [Archive owner-local và guard trusted-main](../closure/SECURE-DEVICE-AND-VAULT.md#vault-issue-22) | Phê duyệt bảo mật để chứng minh trusted-main restore | OPEN · SECURITY_APPROVAL_REQUIRED |
| [#27](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/27) | Visitor và báo cáo | [Lifecycle, recovery và Analytics synthetic](../m4/VISITOR-SESSIONS.md) | Chính sách, quyền export và nghiệm thu dữ liệu thật | OPEN · POLICY_BLOCKED |
| [#29](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/29) | AR/VR P507 | [Mobile WebXR và Guest đã tích hợp](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/43) | AR/VR vật lý, KPI thiết bị và quyền công bố | OPEN · HARDWARE_BLOCKED / RIGHTS_BLOCKED |
| [#30](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/30) | Chốt tồn đọng M0–M5 | [Ma trận G01–G26](../testing/D08-TEST-RTM.md#ma-trận-chốt-baseline-p507-g01g26) | Nghiệm thu độc lập và các điều kiện theo từng hàng | OPEN · PARTIAL |
| [#33](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/33) | Xác nhận bố trí và tương tác ghế | R5 có ghế tương tác và chỉnh bố cục được duyệt về hình thức. [Baseline](../decisions/P507-R5-ACTIVE-BASELINE.md) | Đối chiếu từng đề xuất còn mở với phép đo, quyết định chủ dự án và phạm vi vật lý | OPEN · OWNER_INPUT_REQUIRED |
