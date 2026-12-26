# Bản đồ tài liệu DATN AIRC WebXR

Hồ sơ D01–D09 phiên bản 1.8 đã được nghiệm thu trong [PR #46](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/46). Phạm vi nghiệm thu là thiết kế ở checkpoint 1.8. Các phần rà soát Draft #52 và đề xuất Phương án C có trạng thái riêng trong [PROJECT_STATUS](PROJECT_STATUS.md). Metadata đầu D01–D09 giữ mốc ấn bản đã nghiệm thu. AS-IS mô tả sản phẩm hiện hành. Đối chiếu phần TO-BE của thiết kế với [kiểm chứng tích hợp](testing/D08-TEST-RTM.md) và [bản thảo M7](m7/THESIS-DRAFT.md) để phân biệt phần đã triển khai và phần chờ nghiệm thu. Xem [phạm vi M3 và phần hoãn](decisions/P507-MANAGED-DIGITAL-TWIN.md), [hiện trạng](PROJECT_STATUS.md), [yêu cầu](requirements/D02-SRS.md) và [vận hành](deployment/D09-OPERATIONS.md).

## Bắt đầu từ đây

1. Đọc [ba mục tiêu và 13 KPI gốc](02-requirements-kpi.md), rồi xem [hiện trạng](PROJECT_STATUS.md) và [Roadmap](ROADMAP.md). MVP hiện có một phòng P507 R5, gồm Viewer trên máy tính, quản trị và lưu vết/tra cứu với dữ liệu thử. Nghiệm thu thực địa, dữ liệu khách thật và thiết bị vật lý còn mở.
2. Đọc bảng D01–D09 theo câu hỏi cần trả lời. D01–D03 xác định phạm vi và ca sử dụng. D04–D07 mô tả thiết kế. D08–D09 ghép phép thử với yêu cầu và cách chạy. Dùng [biểu đồ](design/DIAGRAMS.md) và [bản thảo bốn chương](m7/THESIS-DRAFT.md) để tra từ nghiệp vụ tới kiến trúc và đánh giá.
3. Khi đọc một kết quả, mở [D08](testing/D08-TEST-RTM.md), đối chiếu SHA, phạm vi, nguồn và điều kiện còn thiếu. [Job PostgreSQL của Product](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49123006975/job/151108449912) là bằng chứng CI theo SHA. Ca trình duyệt C4-BR-01 và sáu lượt P507-MOVE-v1 là bằng chứng local tách riêng. Kết quả synthetic chỉ xác nhận phạm vi đã thử.
4. Chuẩn bị đánh giá theo [Field and KPI Protocol](closure/FIELD-AND-KPI-PROTOCOL.md), dùng phiếu MT1-02 và workbook pilot bàn giao riêng. Chạy [kịch bản demo](m7/THESIS-AND-DEMO.md) với [runbook D09](deployment/D09-OPERATIONS.md). Phiếu pilot và kịch bản chưa thay mốc nghiệm thu.
5. GitHub lưu nguồn, thiết kế, quy trình và bằng chứng CI trong phạm vi chia sẻ. Bản Word chính, ứng viên rà soát và PDF tương ứng được bàn giao riêng theo từng lần. Bản thảo trong M7 dùng để dẫn tới mã nguồn và bằng chứng. Workbook, nhật ký thiết bị, receipt và CSV thô lưu local. Cần quyền trước khi sử dụng ảnh phòng, GLB, dữ liệu quản lý, dữ liệu khách thật hoặc minh chứng thực địa. Đối chiếu [Visitor Policy](closure/VISITOR-POLICY.md) và [quyền dữ liệu/thiết bị](closure/SECURE-DEVICE-AND-VAULT.md).

## Nguồn chính thức D01–D09

[PROJECT_STATUS](PROJECT_STATUS.md) là nơi xem trạng thái hiện tại. [D08](testing/D08-TEST-RTM.md) là nơi tra phép thử theo SHA. Các biên bản milestone lưu theo checkpoint để đọc lại kết quả lịch sử.

| ID | Nguồn chính thức | Dùng khi |
| --- | --- | --- |
| D01 | [Khảo sát và hiện trạng](analysis/D01-SURVEY.md) | Xác định dữ liệu, quyền, thiết bị và phạm vi thực địa |
| D02 | [SRS](requirements/D02-SRS.md) | Lập yêu cầu, actor, acceptance và ràng buộc |
| D03 | [Nghiệp vụ và Use Case](analysis/D03-USE-CASES.md) | Sửa luồng khách, Admin, realtime, Visitor |
| D04 | [SDD](design/D04-SDD.md) | Đổi module, runtime, boundaries, architecture |
| D05 | [Database](design/D05-DATABASE.md) | Đối chiếu schema, transaction và migrations |
| D06 | [API và luồng](design/D06-INTERFACES.md) | Kiểm REST/OpenAPI, WebSocket và CLI |
| D07 | [UI/UX](ui-ux/D07-INTERACTION.md) | Đổi route, component, responsive, keyboard và AR/VR |
| D08 | [Test Plan và RTM](testing/D08-TEST-RTM.md) | Truy từ yêu cầu đến implementation/test/evidence |
| D09 | [Chạy, sử dụng, bảo trì](deployment/D09-OPERATIONS.md) | Khởi chạy Vite/FastAPI/PostgreSQL, onboarding và demo |

[Chỉ số MT1–MT3 nguyên bản](02-requirements-kpi.md) · [Roadmap 2.0](ROADMAP.md) · [PROJECT_STATUS](PROJECT_STATUS.md) · [ADR](decisions/) · [Biểu đồ](design/DIAGRAMS.md) · [Report tái cấu trúc](evidence/RESTRUCTURE.md).

- **Nguồn thực thi.** Schema là chuỗi Alembic, đối chiếu database disposable trong D05. REST phát OpenAPI theo feature flags. D06 mô tả WS/CLI. Room Package R5 và asset lock giữ identity/hash. [Migrations](../apps/api/alembic/versions) · [Package](m6/p507-r5-room-package.json) · [Asset lock](../experiments/p507-r5/asset-lock.json).
- **Quyết định đang mở.** Visitor/Feedback có bản synthetic trong #39. Chính sách dữ liệu thật, quyền AIRC, thiết bị và KPI còn chờ nghiệm thu. [Policy draft](closure/VISITOR-POLICY.md) · [Field protocol](closure/FIELD-AND-KPI-PROTOCOL.md) · [Backlog](backlog/README.md).
- **CURRENT.** [R5 Active Baseline](decisions/P507-R5-ACTIVE-BASELINE.md) giữ quyết định asset. [Field and KPI Protocol](closure/FIELD-AND-KPI-PROTOCOL.md) hướng dẫn chuẩn bị thực nghiệm. [Thesis and Demo](m7/THESIS-AND-DEMO.md) chuẩn bị M7. D09 là runbook vận hành chính.
- **DRAFT / BLOCKED.** [Visitor Policy](closure/VISITOR-POLICY.md) ghi đề xuất chính sách dữ liệu thật. [Quyền vault và thiết bị](closure/SECURE-DEVICE-AND-VAULT.md) ghi các điều kiện phê duyệt.
- **HISTORICAL / AS-OF.** [M3 R4](m3/P507-M3-INTEGRATION.md), [M4 fixture](m4/VISITOR-SESSIONS.md), [M5 R4](m5/P507-WEBXR.md), [Product Handoff](closure/P507-PRODUCT-HANDOFF.md), [M0–M5 Gap Matrix](closure/M0-M5-GAP-MATRIX.md) và [Unified Finalization](closure/P507-UNIFIED-FINALIZATION.md) giữ provenance theo checkpoint.
- **COMPATIBILITY.** [R4 preservation](3d-production/P507-R4-PRESERVATION.md) và các [experiment R4](../experiments/p507-webxr/README.md) giữ nguồn tái lập và regression.
- **Lịch sử và khả năng tái lập.** Checkpoint M1-C trước review đã quy về [biên bản M1-C](18-m1-c-vertical-slice-acceptance.md). Acceptance report có ngày và exact HEAD trong thư mục milestone, 3d-production hoặc closure giữ phạm vi tại thời điểm ghi. PoC renderer và R4 dùng cho nghiên cứu, khôi phục và so sánh. [PoC](11-renderer-poc-comparison.md) · [Experiment index](../experiments/README.md) · [R4 preservation](3d-production/P507-R4-PRESERVATION.md).

## Quy trình thay đổi

1. Chốt kết quả người dùng cần, nguồn yêu cầu, phạm vi, ràng buộc, tiêu chí nghiệm thu và bàn giao. Mở phần source và tài liệu liên quan theo bảng D01–D09. Dùng ADR hiện có để đối chiếu quyết định. Khi có thay đổi cần phê duyệt, ghi lý do, ngày và người duyệt.
2. Làm từng phần chạy được từ điểm vào thực của sản phẩm. Kiểm luồng bằng dữ liệu synthetic hoặc dữ liệu đã được phép, lấy phản hồi trực tiếp và giữ checkpoint phục hồi trước phần kế tiếp.
3. Chọn test theo phạm vi, rủi ro và RTM. Đối chiếu kết quả với tiêu chí nghiệm thu, giải thích regression hoặc SKIP và cập nhật tài liệu chịu ảnh hưởng. Khi đổi hồ sơ, chạy `python tools/verify_repository.py --test-system-docs`. Chỉ xuất năm PDF khi có nhu cầu xuất bản.
4. Bàn giao theo [AGENTS](../AGENTS.md), kèm cách kiểm lại và việc còn mở. Review độc lập cho thay đổi quan trọng. Ghi kết quả vào nguồn trạng thái có thẩm quyền và dẫn link trong bàn giao.

## Xuất bản trên Windows

Cần Node.js, npm, Java, Chrome, Python có pypdf 6.21.4 và npm ci tại apps/web theo D09. Dùng một lần các lệnh chuẩn bị công cụ trong repository. PDF sử dụng Chromium print CSS, với bảng có lặp header, SVG vector, Times New Roman, TOC liên kết và bookmark. Gói local và các report ở .local, tách khỏi mã nguồn và dữ liệu runtime.

```powershell
$pubTools = '.local/publication-tools'
npm.cmd install --prefix $pubTools --no-audit --no-fund --save-exact mermaid@12.4.0 marked@15.0.12
curl.exe -fLsS 'https://repo.maven.apache.org/maven2/net/sourceforge/plantuml/plantuml/1.2025.10/plantuml-1.2025.10.jar' -o "$pubTools/plantuml-1.2025.10.jar"
$env:CHROME_BIN = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
# Đặt PUBLICATION_PYTHON nếu Python có pypdf nằm ở một đường dẫn khác.
$env:PUBLICATION_TECHNICAL_HEAD = '<SHA kỹ thuật tương ứng với bằng chứng>'
$env:PUBLICATION_UI_EVIDENCE = '.local/publication-evidence/ui'
node --test tools/publication/metadata.test.mjs
node tools/publication/build.mjs $pubTools .local/publication-v1.8 "$pubTools/plantuml-1.2025.10.jar"
```

Lệnh Node kiểm tra chỉ mục/truy vết, render các sơ đồ canonical, dựng năm PDF, kiểm PDF và tạo publication manifest. Dòng thứ ba của D01–D09 có dạng `**Phiên bản 1.8 · 13/12/2026 · APPROVED**`. Trạng thái hồ sơ dùng `IN_REVIEW` hoặc `APPROVED` và mỗi tài liệu chỉ có một dòng metadata. Thông tin nguồn và ảnh nằm trong manifest. Dấu chèn hình trong nguồn D01–D09 xác định vị trí hình, còn phần sau dấu nội bộ ở D08 giữ truy vết thực thi. Ngày ở metadata là ngày cập nhật nội dung theo giờ Việt Nam. Manifest ghi riêng thời điểm build, SHA nguồn sạch và checkpoint kỹ thuật được truyền qua `PUBLICATION_TECHNICAL_HEAD`. Ảnh giao diện dùng thư mục local qua `PUBLICATION_UI_EVIDENCE`, kèm report và SHA-256 theo từng ảnh.

Dùng commit sạch để bàn giao. Để kiểm trực quan, cài Pillow và dùng Poppler `pdftoppm` theo PATH, sau đó chạy `python tools/publication/render_review.py .local/publication-v1.8/publication-manifest.json`. Xem từng cụm trang và phóng to bảng/hình phức tạp. Báo cáo kỹ thuật và manifest phục vụ tái lập. Gói bàn giao 1.8 gồm năm PDF, manifest, SHA-256, bảng đối chiếu thay đổi và báo cáo kiểm tra trực quan. Dấu chèn ảnh cận cảnh giữ tọa độ cắt trên ảnh gốc đã đối chiếu SHA-256. Để đối chiếu schema/API mới, chạy [export](../tools/export_design_contracts.py) từ môi trường apps/api sau migration với đúng DB disposable đã xác nhận theo D09.
