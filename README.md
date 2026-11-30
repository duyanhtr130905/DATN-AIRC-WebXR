# DATN AIRC WebXR

**30/11/2026 · P507 kỹ thuật.** Draft PR #35 là ứng viên hội tụ của UI sản phẩm và baseline R5 Compact. Đánh giá độc lập trước lượt sửa là **PARTIAL / CORRECTION REQUIRED**. [Demo Windows](docs/closure/WINDOWS-DEMO.md) · [Draft PR #35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35) · [Trạng thái](docs/PROJECT_STATUS.md).

Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm.

Bản demo hiện hành mở Viewer tại `/visit/p507` và Admin tại `/admin` trên loopback. Các đường dẫn chẩn đoán và hồ sơ nghiên cứu nằm trong [runbook](docs/closure/WINDOWS-DEMO.md). [Ma trận U1–U8](docs/closure/P507-UNIFIED-FINALIZATION.md) ghi phạm vi kiểm của ứng viên hội tụ.

## Hồ sơ tiến độ trước lượt hợp nhất

**HỒ SƠ LỊCH SỬ 22/11/2026:** [Hồ sơ bàn giao trạng thái mới nhất](docs/closure/CURRENT-HANDOFF-2026-11-22.md) · [Issue #33 — yêu cầu mới bố trí P507 và tương tác ghế, CHƯA giao Codex](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/33) · [Issue #20 — lối đi/collider đã yêu cầu xem lại](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/20). [PR #32](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/32) vẫn **Draft/chưa merge** tại SHA `f96df72d`; sửa M4 được [review code/CI PASS](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/32#pullrequestreview-5987391250), còn chờ ZIP Windows R4/IWER exact-head để nghiệm thu/merge. Cần chốt 7 câu hỏi bố trí trước khi viết prompt Codex chính thức. Các tường thuật milestone bên dưới là snapshot AS-OF cũ, không thay thế hồ sơ bàn giao hoặc GitHub live.

**Nguồn tiếp tục qua các phiên:** [ROADMAP 2.0 — kế hoạch chính thức APPROVED 18/11/2026](docs/ROADMAP.md) và [PROJECT_STATUS — trạng thái hiện hành](docs/PROJECT_STATUS.md). Roadmap chỉ được quản lý tại ROADMAP; README không duy trì một kế hoạch riêng.

M0/M1/M2 **DONE theo phạm vi**; M2 là prototype P507 provisional một phòng, [PR #24](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/24) đã MERGED và 7 DoD chức năng được nghiệm thu. **M3 technical Admin/manual-first synthetic đã được độc lập nghiệm thu và [MERGE PR #25](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25)** (head `a7acadc9`, merge `ba5139d3`): protected login, Catalog, State/History/Outbox/WS, 121 placed IDs, three types và PostgreSQL/Chrome E2E; [technical review](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25#pullrequestreview-5971384295). **M3 vẫn IN_PROGRESS/BLOCKED #2/#3** cho inventory và dữ liệu AIRC thực, nguồn/cadence, quyền demo/luận văn/công bố. Admin hiện loopback DEV-only, không phải production. [M3 acceptance](docs/m3/P507-M3-INTEGRATION.md) và [source matrix](docs/m3/P507-DATA-SOURCE-MATRIX.md). [#20](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/20) hình học hoãn, G2 visual pending; [#22](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/22) App-token vault CI OPEN (privileged jobs SKIPPED). MT1–MT3 chưa nghiệm thu; ≥3 phòng thuộc M6. M4–M7 PLANNED, không tự bắt đầu code.

Trước task mới, đọc [AGENTS](AGENTS.md), ROADMAP, PROJECT_STATUS, [requirements/KPI](docs/02-requirements-kpi.md) và [ADR liên quan](docs/decisions/0001-technology-options.md). AGENTS là quy tắc thực thi và chống lệch roadmap; PROJECT_STATUS là snapshot/nghiệm thu. Không suy ra quyền tự triển khai feature từ kế hoạch APPROVED hoặc PR đã merge. Giữ KPI gốc; không chia P507 thành ba phòng.

## Đặc tả 3D P507 — G0 (16/11/2026)

Chủ dự án đã chốt **hướng Hybrid Photorealistic Digital Twin** và quy chuẩn G0 để tránh sửa đi sửa lại: [P507 Art Direction & Production Specification v1.0](docs/3d-production/P507-G0-PRODUCTION-SPEC.md). Đây là chuẩn kỹ thuật cho blockout G1, hero lookdev G2 và đánh giá trên Three.js. **Đặc tả không chứng minh đã dựng GLB hoặc P507 đạt KPI; dữ liệu khảo sát/ảnh AIRC còn provisional và quyền chưa xác minh.**

Đã nhận khảo sát P507 từ người dùng ngày 16/11/2026 (ảnh, sơ đồ sàn/trần và danh mục có thể bổ sung); chưa có AIRC sign-off. G0 là task chuẩn hóa thiết kế lịch sử, **không phải quyền tự triển khai M2/M3**; Roadmap 2.0 M0–M7 sau đó đã được owner phê duyệt độc lập. [PR #13](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/13) đã merge đặc tả G0; trạng thái mới nhất cần kiểm GitHub live/PROJECT_STATUS.

## Kiểm tra tiến độ trong chat mới

Có thể chỉ yêu cầu: `Kiểm tra tiến độ mới nhất của dự án tại repo duyanhtr130905/DATN-AIRC-WebXR`.

AI cần đọc tài liệu trên default branch và truy vấn GitHub live theo [AGENTS](AGENTS.md), báo main HEAD, PR OPEN/MERGED mới nhất, milestone, CI đúng SHA, blockers, lệch tài liệu và task tiếp theo đã được duyệt nếu có. PROJECT_STATUS là snapshot theo ngày, kể cả sau merge; không lấy cache hoặc kế hoạch làm tiến độ mới nhất. Chỉ đọc/báo cáo không cần duyệt task triển khai. Thiếu quyền private repo/connector thì báo giới hạn và yêu cầu cấp quyền, không nhận đã kiểm tra.

## Chạy và tìm tài liệu

| Nội dung | Nguồn |
| --- | --- |
| Web frontend | [apps/web](apps/web/README.md) |
| API, migration/seed có guard, CLI synthetic | [apps/api](apps/api/README.md) |
| PostgreSQL local | [infra](infra/README.md); lưu ý câu migration chưa có revision là lịch sử foundation, đối chiếu API runbook/model trước thao tác DB |
| Charter và KPI gốc | [Charter](docs/01-project-charter.md), [requirements/KPI](docs/02-requirements-kpi.md) |
| Kiến trúc và quyết định | [Kiến trúc](docs/12-official-system-architecture.md), [ADR-0001](docs/decisions/0001-technology-options.md) |
| Model và contracts | [Data model](docs/13-data-model.md), [API contracts](docs/14-api-contracts.md) |
| Survey, nguồn và quyền dữ liệu | [Checklist](docs/04-airc-survey-checklist.md), [nguồn dữ liệu](docs/05-data-source-strategy.md), [blocker issues](docs/backlog/README.md) |
| Kết quả M1-C | [Acceptance](docs/18-m1-c-vertical-slice-acceptance.md), [checkpoint lịch sử](docs/18-m1-c-progress.md), [evidence](docs/evidence/m1-c-validation.json) |
| Nghiên cứu và PoC lịch sử | [Sources](docs/research/sources.md), [technology](docs/07-technology-research.md), [UX](docs/08-ui-ux-research.md), [PoC A/B](experiments/README.md) |
| Công cụ M0-A | [WebXR capability checker](tools/webxr-capability-check/README.md) |

Acceptance, research và checkpoint cũ được giữ nguyên; các phát biểu “đang review/chưa triển khai” trong snapshot mô tả thời điểm bàn giao đó. Đối chiếu trạng thái mới trong PROJECT_STATUS và phần lịch sử/merge của ROADMAP; nếu còn mâu thuẫn thì báo chủ dự án.

Default live không âm thầm fallback dữ liệu hardcode; DEMO offline chỉ khi chọn riêng. Dữ liệu synthetic, viewport emulation, software WebGL và IWER không chứng minh dữ liệu thật P507, AR/VR vật lý hoặc KPI. Chưa có visitor session/event persistence, public write hoặc deployment sản phẩm. Hướng dẫn chạy chi tiết nằm trong runbook tương ứng.

## Demo P507 trên Windows

R5 Compact là baseline phát triển hiện hành. [Runbook Windows](docs/closure/WINDOWS-DEMO.md) có lệnh xác minh asset, dựng PostgreSQL riêng, onboarding 150 ID và mở Digital Twin hoặc Web3D/XR. [Quyết định của chủ dự án](docs/decisions/P507-R5-ACTIVE-BASELINE.md)

### Hồ sơ nghiên cứu R4

M2 functional prototype được nghiệm thu qua PR #24 trong phạm vi pinned R4. [Runbook thí nghiệm E0/E1](experiments/p507-webxr/README.md) · [Hồ sơ bảo toàn R4](docs/3d-production/P507-R4-PRESERVATION.md)
