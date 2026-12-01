# Bản đồ tài liệu DATN AIRC WebXR

Đọc [trạng thái hiện hành](PROJECT_STATUS.md), [D02 SRS](requirements/D02-SRS.md) và [D09](deployment/D09-OPERATIONS.md) để nắm phạm vi, yêu cầu và cách chạy. Agent làm thay đổi hệ thống cần đọc [AGENTS](../AGENTS.md), [Roadmap 2.0](ROADMAP.md), ADR liên quan, phần thiết kế và test theo bảng bên dưới.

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
- **Quyết định đang mở.** Visitor/Feedback là TO-BE, dữ liệu/AIRC/hardware/KPI còn các điều kiện riêng. [Policy draft](closure/VISITOR-POLICY.md) · [Field protocol](closure/FIELD-AND-KPI-PROTOCOL.md) · [Backlog](backlog/README.md).
- **Lịch sử và khả năng tái lập.** Acceptance report có ngày và exact HEAD trong thư mục milestone, 3d-production hoặc closure giữ phạm vi tại thời điểm ghi. PoC renderer và R4 dùng cho nghiên cứu, khôi phục và so sánh. [PoC](11-renderer-poc-comparison.md) · [Experiment index](../experiments/README.md) · [R4 preservation](3d-production/P507-R4-PRESERVATION.md).

## Quy trình thay đổi

1. Nêu requirement ID hoặc nguồn, phạm vi, acceptance, dependency, thiết kế/interface, test strategy và quyền cần có. Đây là Definition of Ready. Sửa lỗi nhỏ và maintenance dùng mức tài liệu tương xứng.
2. Phân tích nghiệp vụ và thiết kế trong D03–D07 bị ảnh hưởng. Xin owner phê duyệt đổi phạm vi, dữ liệu, contract hoặc quyết định kiến trúc. Giữ ADR có ngày, rationale và người phê duyệt.
3. Implement, kiểm các lối vào thực và dựa vào RTM để chọn test, kể cả regression của behavior liền kề. Cập nhật nguồn chính thay vì tạo checkpoint mới. Khi retire file, ghi source commit, coverage và cách phục hồi.
4. Definition of Done kỹ thuật yêu cầu acceptance criteria, checks đúng HEAD, tài liệu và RTM hiện hành, không có regression chưa giải thích, evidence truy xuất được, giới hạn công bố rõ. Ghi PR ở trạng thái IN_REVIEW.
5. Independent review trên exact HEAD. Owner quyết định nghiệm thu và merge. Sau mỗi kết luận, đồng bộ Roadmap và PROJECT_STATUS với evidence và blocker. Chỉ định baseline tiếp theo nếu có quyết định.

Chạy `python tools/verify_repository.py --test-system-docs` để kiểm link, truy vết và các fixture sai. Kiểm SVG Mermaid và PlantUML bằng bộ công cụ xuất bản và làm theo [hướng dẫn render](design/DIAGRAMS.md#xuất-cho-luận-văn).


## Xuất bản trên Windows

Cần Node.js, npm, Java, Chrome, Python có pypdf 6.21.4 và npm ci tại apps/web theo D09. Dùng một lần các lệnh chuẩn bị công cụ project-local. PDF sử dụng Chromium print CSS, với bảng có lặp header, SVG vector, Times New Roman, TOC liên kết và bookmark. Gói local và các report ở .local, tách khỏi mã nguồn và dữ liệu runtime.

```powershell
$pubTools = '.local/publication-tools'
npm.cmd install --prefix $pubTools --no-audit --no-fund --save-exact mermaid@12.4.0 marked@15.0.12
curl.exe -fLsS 'https://repo.maven.apache.org/maven2/net/sourceforge/plantuml/plantuml/1.2025.10/plantuml-1.2025.10.jar' -o "$pubTools/plantuml-1.2025.10.jar"
$env:CHROME_BIN = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
# Đặt PUBLICATION_PYTHON nếu Python có pypdf nằm ở một đường dẫn khác.
node tools/publication/build.mjs $pubTools .local/publication "$pubTools/plantuml-1.2025.10.jar"
```

Lệnh Node kiểm tra chỉ mục/truy vết, render các sơ đồ canonical, dựng năm PDF, kiểm PDF và tạo publication manifest. Bìa lấy phiên bản, ngày cập nhật và trạng thái từ heading metadata của D01–D09. Nếu cần ghi checkpoint kỹ thuật trong PDF, đặt `PUBLICATION_TECHNICAL_HEAD` bằng SHA đầy đủ đã kiểm chứng thuộc lịch sử của source HEAD.

Dùng commit sạch để bàn giao. Để kiểm trực quan, cài Pillow và dùng Poppler `pdftoppm` theo PATH, sau đó chạy `python tools/publication/render_review.py .local/publication/publication-manifest.json`. Xem từng cụm trang và phóng to bảng/hình phức tạp. Report kỹ thuật và source commit nằm cùng PDF. Để đối chiếu schema/API mới, chạy [export](../tools/export_design_contracts.py) từ môi trường apps/api sau migration với đúng DB disposable đã xác nhận theo D09.
