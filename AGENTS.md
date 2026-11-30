# Quy tắc làm việc — DATN AIRC WebXR

## Phạm vi và nguồn chính

- Root được phép cho lượt tái cấu trúc là `D:\Code\DATN`; remote duy nhất là `https://github.com/duyanhtr130905/DATN-AIRC-WebXR.git`. Giữ thay đổi người dùng, kiểm worktrees/stash và chỉ thao tác trên root cho phép. Worktree UI/Lab và các repository khác nằm ngoài phạm vi.
- [Roadmap 2.0](docs/ROADMAP.md) là kế hoạch đã duyệt, duy nhất tám milestone M0–M7. [PROJECT_STATUS](docs/PROJECT_STATUS.md) ghi tình trạng thực tế. [D01–D09](docs/README.md) là bản đồ yêu cầu/kiến trúc/test/runbook. [KPI gốc](docs/02-requirements-kpi.md) bảo toàn ngưỡng, workload và protocol.
- Baseline P507 duy nhất đang phát triển là [R5 Compact](docs/decisions/P507-R5-ACTIVE-BASELINE.md). Trước công việc liên quan asset hoặc survey đọc [G0](docs/3d-production/P507-G0-PRODUCTION-SPEC.md). R4 và các ứng viên cũ dùng cho nghiên cứu và khôi phục. Bảo toàn frozen files, checksum, ID, provenance và evidence duy nhất.
- Roadmap phê duyệt thứ tự và phạm vi milestone. Mỗi feature, policy/schema mới, quyền dữ liệu, deployment hoặc thay đổi KPI cần phạm vi được owner giao. Khi phát hiện yêu cầu lệch, nêu milestone, nguồn xung đột, tác động và quyết định cần có trước phần phụ thuộc. Tiếp tục hạng mục có ủy quyền độc lập. Chỉ ghi quyết định khi đã được phê duyệt.

## Readiness, implementation và handoff

- **Ready.** Xác định requirement ID/nguồn, scope, acceptance, dependencies, thiết kế/contract, kế hoạch test và quyền. Đối chiếu SRS/ADR/ROADMAP trước khi sửa. Chọn mức đặc tả tương xứng với thay đổi.
- **Implementation.** Giữ stable UUID, chain migrations, synthetic/public-private scope, guards và hợp đồng runtime. Chỉ dùng database disposable với guard xác nhận danh tính. Giữ ảnh thô, credentials, dữ liệu định danh và database thật ngoài Git/evidence. Giữ thay đổi user-local và bí mật vault.
- **Done kỹ thuật.** Đạt tiêu chí, chạy test phù hợp đúng HEAD, giải thích mọi regression hoặc SKIP, sửa nguồn tài liệu có thẩm quyền và RTM, kiểm bằng chứng và giới hạn. Không tự chuyển ACCEPTED. Kết quả synthetic/emulator không thay khảo sát, quyền, phần cứng và KPI thực địa.
- **Review và cập nhật.** Giao exact HEAD, PR/base, CI, raw evidence và blocker. Independent review ghi PASS/PARTIAL/FAIL/BLOCKED. Đồng bộ ROADMAP và PROJECT_STATUS kể cả khi review thất bại; phân biệt main, branch và review HEAD. Chủ dự án quyết định bước tiếp theo hoặc cấp quyền merge riêng. Codex không tự merge, force push, close, retarget, xóa branch hay triển khai.
- **GitHub.** Trước khi ghi kiểm root, remote, branch, working tree, diff/secret và remote HEAD. Push chỉ khi được giao đúng branch và fast-forward. Không cấu hình Git global. Kiểm CI SHA theo run, phân biệt head PR và merge ref.
- **Nợ kỹ thuật và tài liệu.** Một nguồn chính thức mỗi contract. Cập nhật tài liệu đang có khi có checkpoint mới. Khi retire, giữ commit, test coverage có giá trị và provenance. Không lưu output có thể tái tạo hoặc nhiều baseline runtime sản phẩm. [Quy trình](docs/README.md#quy-trình-thay-đổi).

## Kiểm tra nhanh và đọc tiến độ

Chạy `python tools/verify_repository.py`, `git diff --check` và test tương xứng. [Web](apps/web/README.md) · [API](apps/api/README.md) · [D08 Test Plan](docs/testing/D08-TEST-RTM.md) · [D09 vận hành](docs/deployment/D09-OPERATIONS.md).

Khi được yêu cầu kiểm tra tiến độ, đọc README/AGENTS/ROADMAP/PROJECT_STATUS/KPI trên default branch rồi truy vấn GitHub live. Xác minh main, PR mở/merge, HEAD/base/CI và issue; báo nhóm đã merge, đang review, đề xuất và blocker còn mở. Task chỉ đọc giữ nguyên repository. Khi thiếu quyền, ghi rõ phần chưa thể xác minh.
