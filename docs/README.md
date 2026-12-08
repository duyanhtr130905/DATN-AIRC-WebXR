# Bản đồ tài liệu DATN AIRC WebXR

Hồ sơ canonical D01–D09 phiên bản 1.8 đang thẩm định thiết kế quản lý bản sao số P507. Các mục TO-BE mô tả thiết kế cần duyệt; các mục hiện trạng dùng baseline đã tích hợp. Phiên bản 1.7 và 1.6 vẫn truy được theo lịch sử Git. [Quyết định thiết kế](decisions/P507-MANAGED-DIGITAL-TWIN.md) Đọc [trạng thái hiện hành](PROJECT_STATUS.md), [D02 SRS](requirements/D02-SRS.md) và [D09](deployment/D09-OPERATIONS.md) để nắm phạm vi, yêu cầu và cách chạy. Người tiếp quản cần đọc [AGENTS](../AGENTS.md), [Roadmap 2.0](ROADMAP.md), ADR liên quan, phần thiết kế và test theo bảng bên dưới.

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
- **Lịch sử và khả năng tái lập.** Acceptance report có ngày và exact HEAD trong thư mục milestone, 3d-production hoặc closure giữ phạm vi tại thời điểm ghi. PoC renderer và R4 dùng cho nghiên cứu, khôi phục và so sánh. [PoC](11-renderer-poc-comparison.md) · [Experiment index](../experiments/README.md) · [R4 preservation](3d-production/P507-R4-PRESERVATION.md).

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

Lệnh Node kiểm tra chỉ mục/truy vết, render các sơ đồ canonical, dựng năm PDF, kiểm PDF và tạo publication manifest. Dòng thứ ba của D01–D09 có dạng `**Phiên bản 1.8 · 08/12/2026 · IN_REVIEW**`. Trạng thái hồ sơ dùng `IN_REVIEW` hoặc `APPROVED` và mỗi tài liệu chỉ có một dòng metadata. Thông tin nguồn và ảnh nằm trong manifest. Dấu chèn hình trong nguồn D01–D09 xác định vị trí hình, còn phần sau dấu nội bộ ở D08 giữ truy vết thực thi. Ngày ở metadata là ngày cập nhật nội dung theo giờ Việt Nam. Manifest ghi riêng thời điểm build, SHA nguồn sạch và checkpoint kỹ thuật được truyền qua `PUBLICATION_TECHNICAL_HEAD`. Ảnh giao diện dùng thư mục local qua `PUBLICATION_UI_EVIDENCE`, kèm report và SHA-256 theo từng ảnh.

Dùng commit sạch để bàn giao. Để kiểm trực quan, cài Pillow và dùng Poppler `pdftoppm` theo PATH, sau đó chạy `python tools/publication/render_review.py .local/publication-v1.8/publication-manifest.json`. Xem từng cụm trang và phóng to bảng/hình phức tạp. Báo cáo kỹ thuật và manifest phục vụ tái lập. Gói bàn giao 1.8 gồm năm PDF, manifest, SHA-256, bảng đối chiếu thay đổi và báo cáo kiểm tra trực quan. Dấu chèn ảnh cận cảnh giữ tọa độ cắt trên ảnh gốc đã đối chiếu SHA-256. Để đối chiếu schema/API mới, chạy [export](../tools/export_design_contracts.py) từ môi trường apps/api sau migration với đúng DB disposable đã xác nhận theo D09.
