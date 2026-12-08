# Trạng thái dự án · 08/12/2026

## Hiện trạng

- **Baseline.** `main` là baseline phát triển duy nhất. Mốc main đã xác minh gần nhất là merge PR #44 `e6e019e2544ade162e805218b7d3082bafa8e7aa`. [P507 R5 Compact](decisions/P507-R5-ACTIVE-BASELINE.md) là baseline asset hiện hành. Viewer local dùng Room Package và Room Context chung, với adapter R5 cho hình học, ghế và WebXR. TESTROOM là fixture kỹ thuật ngoài phạm vi phòng AIRC và KPI.
- **Kỹ thuật trước dữ liệu thật.** [PR #44](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/44) đã được nghiệm thu kỹ thuật và merge từ HEAD `7a6d755ceae2bce776a474213e88ca1e1c82fba3`. [D08](testing/D08-TEST-RTM.md) ghi C01/C02, G01–G26 và phạm vi synthetic của các kết quả.
- **Milestone.** M0 và M1 hoàn tất. M2 hoàn tất trong phạm vi prototype chức năng. M3–M5 còn điều kiện nghiệm thu. M6–M7 đang chuẩn bị theo [Roadmap 2.0](ROADMAP.md).
- **Còn thiếu.** Khảo sát và quyền nguồn AIRC (#1–#3), policy Visitor/Feedback thật, Galaxy A17 5G và HMD (#4/#5), quyền xuất bản HTTPS cho Guest, quyền trusted-main vault (#22), nghiệm thu MT1–MT3. G18/G23/G26 còn PARTIAL. [Backlog](backlog/README.md) · [Thực địa và KPI](closure/FIELD-AND-KPI-PROTOCOL.md) · [Visitor Policy](closure/VISITOR-POLICY.md) · [Chuẩn bị M7](m7/THESIS-AND-DEMO.md).
- **Nguồn chính.** [Hồ sơ D01–D09](README.md) · [Vận hành D09](deployment/D09-OPERATIONS.md) · [13 KPI gốc](02-requirements-kpi.md) · [Guest Preview](m5/GUEST-PREVIEW.md).

## CI hậu merge PR #44 · CI-01

Hậu merge có 4/5 job thành công. Application Validation, M6 Room Packages và validation tĩnh M0 đều PASS. Browser smoke M0 FAIL trước khi chạy scenario. **Điều tra startup PARTIAL, root cause UNKNOWN.** Bản chẩn đoán lưu thêm Chrome stderr và trạng thái startup để phân biệt các đường lỗi ở CI. [Bằng chứng CI-01](evidence/m0-validation.md#ci-01--chrome-startup-sau-merge-pr-44) · [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47986667403) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47986667424) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47986667635).

## Lịch sử · kết quả theo checkpoint

### AS-OF PR #43 · Mobile WebXR và Guest Preview

PR #43 đã được nghiệm thu kỹ thuật và tích hợp vào main tại `f9a3df9256fe76d62028edf6ac41bc929f5bfb49` với HEAD đã review `cb0604d2c8fd0e29cf1000060641263662f8c90a`. Phạm vi Guest được kiểm trong giao dịch đọc. Bản tích hợp sửa vòng đời cấp quyền WebXR, có fixture CI và dùng Viewer và Room Package P507 R5 hiện hành, với nút **Trải nghiệm AR** trên giao diện di động và profile đọc riêng. Quyền mở HTTPS cho P507 đang `BLOCKED_PUBLICATION_RIGHTS`. Điện thoại thật chờ chủ dự án thực hiện và kính VR đang `HARDWARE_BLOCKED`. [Vận hành và kiểm thiết bị](m5/GUEST-PREVIEW.md) · [Hồ sơ kỹ thuật](m5/GUEST-PREVIEW-ENGINEERING.md).

Ba workflow hậu merge đều thành công. [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47623900720) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47623900781) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47623900698).

### AS-OF PR #39–#42 và các hồ sơ trước

Ấn bản 1.4 đã được chủ dự án đọc và đánh giá tại `f53ddc4`. Ấn bản 1.5 đã tích hợp qua [PR #42](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/42) hoàn thiện các ca kiểm thử, đặc tả API, giao diện, hướng dẫn và phân trang sơ đồ. Baseline kỹ thuật P507 và các điều kiện dữ liệu, thiết bị, KPI tiếp tục áp dụng. [Chỉ mục hồ sơ](README.md) · [Hồ sơ nội bộ](evidence/RESTRUCTURE.md#hiệu-đính-hồ-sơ-15).

| Nhóm | Trạng thái đã đối chiếu |
| --- | --- |
| Checkpoint tích hợp | `main` đã tích hợp P507 synthetic tại [`1f8f67d`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/1f8f67d1309589cda8e0484e4b7b2cae0875645b) qua [PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39), **MERGED**. Đợt tích hợp này sử dụng R5 Compact. |
| Ứng viên đã duyệt | [`fcf8aaf`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/fcf8aaf81d964d6bacd84a99418014f78d4e4177), được nghiệm thu source, CI và evidence ZIP trong phạm vi synthetic. Tree của merge commit trùng tree ứng viên. |
| PR tiền nhiệm | GitHub ghi nhận [#34](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/34) đã merge. Sáu PR tiền nhiệm đã đóng và được đối chiếu bên dưới. |
| Nhánh có commit riêng | `docs/project-roadmap-source-of-truth` giữ đề xuất cũ. Các nhánh `docs/m0-foundation`, `feat/m0-b1-renderer-poc`, `feat/m0-b2-app-foundation`, `feat/m1-a-catalog`, `feat/m1-b-state-realtime` và `feat/m1-c-digital-twin-vertical-slice` giữ commit nguồn riêng của các phần đã tích hợp trong #6–#11. Giữ refs để truy xuất lịch sử và bằng chứng. |

Checkpoint kỹ thuật của PR #41 là [`9d11cb88689d843ebe1e53d7a5c4c4ad663c7576`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/9d11cb88689d843ebe1e53d7a5c4c4ad663c7576). [PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39) tích hợp sản phẩm P507 synthetic. [PR #40](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/40) đồng bộ hồ sơ và kiểm tra baseline. [PR #41](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41) hoàn thiện lớp Visual Alignment. Chủ dự án đã chấp nhận hình thức và bố cục mô phỏng qua bảy cặp ảnh cùng góc nhìn. Digital Twin nâng cao và tương tác đồ vật kiểu game tạm hoãn.

Ba workflow hậu merge #41 đã hoàn tất thành công trên `9d11cb8`. [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46913531128) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46913531246) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46913531254).

### AS-OF PR #39 · checkpoint tích hợp và CI

Merge commit `1f8f67d` có hai parent là main trước tích hợp `bd2d0ba` và ứng viên `fcf8aaf`. Phạm vi từ main cũ đến ứng viên gồm 46 commit và 250 tệp. CI trước merge đạt 5/5 trên SHA ứng viên. CI hậu merge đạt 5/5 trên SHA merge. [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46828159746) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46828159754) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46828159812).

### Đối chiếu PR tiền nhiệm

GitHub xác nhận cả sáu PR đã đóng. Từng HEAD là tổ tiên của `1f8f67d` tại lượt đối chiếu PR #39. Giữ các liên kết để truy xuất lịch sử, thảo luận và bằng chứng.

| PR | HEAD GitHub | Nội dung đã tích hợp và mốc lưu hồ sơ |
| --- | --- | --- |
| [#14](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/14) | `acd21c6` | Frozen R4 G1/G2 qua [#21](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/21). Giữ nhánh nguồn cho provenance và khôi phục R4. |
| [#15](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/15) | `c3c8002` | E0/E1 qua #21. Giữ review và runner lịch sử để tái lập checkpoint R4. |
| [#35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35) | `f5528c7` | UI tích hợp và hồ sơ thiết kế qua #39. Giữ nhánh và worktree UI vì HEAD local `cccbec2` khác HEAD GitHub. |
| [#36](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/36) | `d08d3ff` | Catalog và công bố dữ liệu synthetic qua #39. Giữ checkpoint fixture và contract dữ liệu. |
| [#37](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/37) | `dbe9e64` | Room Package qua #39. Giữ evidence readiness synthetic. Nghiệm thu mở rộng thực địa vẫn thuộc M6. |
| [#38](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/38) | `1119b21` | Hội tụ P507 và lifecycle qua #39. Giữ checkpoint kỹ thuật R5 để đối chiếu. |

Giữ các ref trong lượt chốt này. Chủ dự án quyết định việc dọn nhánh ở lượt riêng sau khi đối chiếu khác biệt local và mốc phục hồi.

### Bằng chứng sản phẩm theo checkpoint

- **P507 · đã chấp nhận hình thức mô phỏng.** Cảnh Viewer dùng R5 Compact đã kiểm checksum, sau đó áp dụng chữ AIRC, ảnh minh họa tổng hợp, thiết bị bàn làm việc, phụ kiện và tỷ lệ tủ kính/kệ giày. Hai vùng va chạm nội thất được căn theo mesh tương ứng. Bảy góc Chrome trước/sau dùng cùng camera để nghiệm thu. Độ giống tổng thể với phòng thật và hiệu năng thiết bị đại diện chờ đánh giá độc lập.
- **Kiểm chứng kỹ thuật tại `711627f`.** PR #39 ghi nhận 74 web unit, 79 API unit, 103 PostgreSQL, 9 Chrome product preview và 9 Chrome R5/IWER đạt trên Windows. Một fixture chỉ dành cho DEV được bỏ qua trong preview và đã chạy trong bộ PostgreSQL. Oracle đối chiếu 50 phiên, 100 lượt ghé, 1.000 client event ID và 200 bản ghi lifecycle. CI M0, Application và M6 thành công trên SHA này. Đây là checkpoint trước khi nghiệm thu kỹ thuật phạm vi tích hợp tại `fcf8aaf`. [Bằng chứng và ma trận PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39).
- **Launcher Windows.** Đã kiểm Home → Spaces → P507 với GLB R5 và lệnh vẽ WebGL2 trong Chrome (SwiftShader), cùng Visitor, Questions, Feedback và Admin Analytics trên PostgreSQL demo. Lệnh chạy lặp giữ nguyên tiến trình. Dừng rồi mở lại giữ câu hỏi, đánh giá và phiên synthetic. Ca thiếu PostgreSQL, thiếu bundle và xung đột cổng đều báo lỗi. Chủ dự án đã trải nghiệm P507 và đánh giá khá ổn. [Cách chạy](deployment/D09-OPERATIONS.md#khởi-chạy-windows-bằng-launcher).
- **Hai kết quả tại `711627f`.** Ma trận tự đánh giá của Codex ghi 17 PASS / 9 PARTIAL. Review độc lập ghi 12 PASS trong phạm vi / 14 PARTIAL. Hai ma trận ghi trạng thái tại SHA đã review. Xem giới hạn nghiệm thu hiện hành bên dưới.
- **Findings tại `711627f`.** Viewer và chuyển giữa hai phòng (G04/G05), mất ACK sau commit và recovery khi có hai tab, mất Web Locks hoặc lỗi storage (G09/G10), chuyển lượt sát giới hạn (G11), revoke/xóa/replay khi browser bị gián đoạn (G14), fault injection và review bảo mật/mã nguồn độc lập (G18), các form mới trên mobile và thiết bị thật (G23), xác nhận tổng thể bằng chứng tích hợp (G26). Các mục trên đến từ ma trận Codex. Giữ thêm các mục PARTIAL của review độc lập trên SHA đã review, kể cả khi CI xanh.
- **Checkpoint P507 recovery.** Chủ dự án duyệt quyền xóa độc lập 24 giờ trong profile synthetic, dùng cùng quota intent và không tạo identity xuyên phiên. GET trạng thái lượt gửi chỉ trả ID/kind/trạng thái theo cookie xóa. Windows đã kiểm luồng launcher bắt đầu → tương tác → reload → kết thúc → xóa và đọc lại dữ liệu Admin. Migration 0010 → 0011 trên cụm demo giữ hash của 11 nhóm dữ liệu cũ. 14 test PostgreSQL tập trung đạt, gồm rollback thực tại COMMIT và retry theo ID. Các ca Chrome tập trung đã kiểm mất ACK ở start/event/submission/delete, khôi phục hai tab, terminal khi queue đầy, ngày Admin đảo ngược và Visitor kết thúc khi chạy XR IWER. Review độc lập tại `3d9d5f8` xác nhận CI 5/5 và chấp nhận hướng quyền xóa 24 giờ, GET trạng thái, migration 0011 và test COMMIT. Lượt F13–F15 sửa tiếp recovery cùng attempt ID, kiểm quyền gửi còn hiệu lực, tách lỗi xóa phiên cũ và cho khách xóa riêng thao tác chưa ghi trên máy. Windows đã tái hiện và kiểm đạt 3/3 ca regression F13–F15 trên Chrome qua launcher; Admin vẫn đọc dữ liệu demo cũ. 15 test PostgreSQL liên quan và 74 web unit đạt. Review độc lập tại `e0c8a61` chấp nhận F13–F15. Khi mất cả thông tin chờ và cookie, hệ thống không thể xác nhận hoặc khôi phục thao tác cũ. [D06](design/D06-INTERFACES.md) · [D08](testing/D08-TEST-RTM.md).
- **Checkpoint Viewer dùng chung.** Catalog chỉ đánh giá mapping khi đã lấy đủ trang. Chrome đã tái hiện trường hợp request vượt deadline 4 giây dẫn đến `offline-only` nên ca kiểm chờ badge 121-ID hết thời gian. Retry một lần cho trang GET bị timeout. Log lần lỗi cũ không đủ để xác nhận cùng nguyên nhân. Chrome Windows và PostgreSQL riêng xác nhận 121/150 bị từ chối, 150/150 được xác minh và một phiên P507 → TESTROOM → P507 có ba Room Visit với object UUID đúng theo Admin. Đã kiểm raycast, collider, tháo canvas và đóng WebSocket cũ. Review độc lập tại `6740fb2` chấp nhận G04/G05 trong phạm vi synthetic, Catalog retry và CI 5/5. [D08](testing/D08-TEST-RTM.md) · [D09](deployment/D09-OPERATIONS.md#thêm-room-package-synthetic).
- **Checkpoint P507 synthetic · MERGED.** Phạm vi tại thời điểm tích hợp gồm Launcher, Viewer, Visitor/Questions/Feedback và Admin synthetic. Tại checkpoint kiểm thử `5c7f6ff`, từng ca Chrome tổng hợp đã đạt, kể cả STALE → CONNECTED. Runner ghi log riêng của hai worker, giữ deadline 30 giây và đối chiếu 404 dự kiến trước kích hoạt. R5/IWER đầu cuối và phục hồi native cũng đã đạt. Launcher Windows đã trả HTTP 200 sau stop/start với fingerprint 12 bảng demo khớp. Chrome 390 × 844 đã kiểm Viewer, consent, Questions/Feedback và màn đăng nhập Admin. Xem kết quả kỹ thuật tại [ma trận G01–G26](testing/D08-TEST-RTM.md#ma-trận-chốt-baseline-p507-g01g26). Spaces và Admin đa phòng chờ dữ liệu phòng thật đã được cấp quyền.
- **Smoke hậu merge tại `1f8f67d` · PASS.** Chrome Windows xác nhận Home → Spaces → P507, tải và di chuyển trong R5, mở thông tin đối tượng, bắt đầu/khôi phục cùng ID/kết thúc phiên, gửi Questions và Feedback, đăng nhập Admin và đọc Analytics. Launcher chạy trên bản trích xuất của main với ba cổng loopback riêng và PostgreSQL synthetic mới. Sau stop/start, readiness đạt và fingerprint của 12 bảng khớp. Demo đang chạy ở cổng mặc định được kiểm HTTP ở chế độ chỉ đọc.

Các mốc và DoD nằm trong [Roadmap](ROADMAP.md). Hồ sơ [D01–D09](README.md) là nguồn chính thức. Bằng chứng #35 và hồ sơ xuất bản trước đó nằm tại [checkpoint `f5528c7`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/f5528c7add67d9360a60d865486b28ddc2adc371/docs/evidence/RESTRUCTURE.md). [Snapshot trạng thái trước hội tụ R5](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/PROJECT_STATUS.md) lưu lại lịch sử trước đó. Xem [thứ tự thực hiện](ROADMAP.md#thứ-tự-thực-hiện) để tiếp tục.
