# Tái cấu trúc repository và hồ sơ hệ thống

**Checkpoint lịch sử · 30/11/2026 · Draft PR #35** · [Baseline hiện hành](../PROJECT_STATUS.md)
Baseline `11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec`, technical HEAD `67411c9c87f5c107e6310c41b80b9653041d85f8`. Main `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be`, base PR #35 `dde2d1dc6f0db9c69a732d960ee94749e88860f1` lúc fetch. GitHub xác nhận quyền push, PR vẫn Draft. Baseline chứa HEAD của main và #34/#36/#37/#38. Lượt này không thay scope, KPI hay chain migrations. [Draft PR](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35) · [Docs](../README.md).


## Hiệu đính hồ sơ 1.5

Nguồn đối chiếu là [ấn bản 1.4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/tree/f53ddc484375f7ca11ece212dbff716a73d9b890/docs), được giữ để tái lập. Ấn bản 1.5 bổ sung thủ tục và bảng kết quả theo ca, tài liệu API/giao diện dùng khi tiếp quản và các góc nhìn quan hệ dữ liệu. Ảnh cận cảnh được cắt từ ảnh ứng dụng đã xác minh. Kết luận thực địa vẫn theo [quy trình KPI](../closure/FIELD-AND-KPI-PROTOCOL.md).

## Biên tập hồ sơ 1.4

Bản 1.4 tổ chức hồ sơ theo công việc của người đọc. D03 trình bày hành động và phản hồi hệ thống theo nhóm nghiệp vụ. D04 trình bày quyết định kiến trúc và các tình huống vận hành. D08 tách kế hoạch, kịch bản, kết quả và phần phụ lục nội bộ. D09 đưa hướng dẫn từng bước lên trước phụ lục kỹ thuật. Phương pháp tham khảo gồm mẫu đặc tả do chủ dự án cung cấp, arc42, Diátaxis, Google, Microsoft và NASA Software Engineering Handbook.

Nguồn hồ sơ 1.3 ở [mốc trước biên tập](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/tree/19dbca5bba3cfc82f2ca771c7a3b67f048ef2fbd/docs). Phiếu thực thi chi tiết và ma trận các mốc kiểm nằm trong phần nội bộ của [D08](../testing/D08-TEST-RTM.md). Publication manifest ghi nguồn, phiên bản kỹ thuật và định danh từng ảnh. Năm PDF phục vụ đọc hồ sơ nghiệp vụ.

## Chỉ mục hồ sơ 1.3

| Mốc | Bằng chứng chính | Phạm vi sử dụng |
| --- | --- | --- |
| PR #39 · `1f8f67d` | [Tích hợp và hồ sơ kiểm tra](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39) | Baseline tích hợp local/synthetic. |
| PR #40 · `e6132a6` | [Đối chiếu baseline](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/40) | Đồng bộ chỉ mục và trạng thái. |
| PR #41 · `9d11cb8` | [Thay đổi trực quan](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41), [CI hậu merge](../PROJECT_STATUS.md) | Baseline kỹ thuật của hồ sơ 1.3. Chủ dự án đã chấp nhận visual P507 theo bảy cặp ảnh dựng từ ứng dụng. |
| Hồ sơ 1.3 | Manifest, báo cáo kỹ thuật PDF và hồ sơ kiểm tra trực quan trong gói bàn giao local | SHA tài liệu, SHA kỹ thuật, ngày xuất và provenance được ghi riêng. |

Ảnh khảo sát gốc và màn hình làm việc thực tế được lưu trong phạm vi đã cấp quyền. D08 mô tả loại bằng chứng, môi trường và giới hạn sử dụng.

## Checkpoint và nguồn xuất bản

| Vai trò | Checkpoint hoặc chỉ mục | Phạm vi |
| --- | --- | --- |
| Main khi fetch | `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be` | Lịch sử đã merge đến #32. |
| Base của Draft PR #35 | `dde2d1dc6f0db9c69a732d960ee94749e88860f1` | Nhánh R5 ban đầu của PR. |
| Trước tái cấu trúc | `11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec` | Snapshot để audit nội dung đã retire. |
| Runtime correction | `67411c9c87f5c107e6310c41b80b9653041d85f8` | R5 lock path được chỉnh. |
| Broad regression và tài liệu lần đầu | `a3a6e0ae9bcb38494bb4281fc9278b75109a8e37` | Full R5 12/12, Product UI Browser 9/9, Windows PostgreSQL lịch sử 89/92. |
| Review base của lượt hoàn thiện | `429dd8798ed73f6d704fe910382dae16af67c13c` | Sửa test reconnect. CI 5/5. Full Windows mới 92/92 một lượt; schema và REST mới trích tại cùng checkpoint. |
| Documentation checkpoint và nguồn PDF 1.1 | `source_commit` trong publication manifest | Git HEAD và trạng thái nguồn tại lúc build. SHA và fingerprint từng PDF lưu trong manifest. |
| Hồ sơ chốt baseline P507 1.2 | PR #39 và `publication-manifest.json` của lần xuất cuối | Manifest tách SHA tài liệu với checkpoint kiểm thử và dấu vân tay ảnh P507/TESTROOM/Admin. Phạm vi synthetic xem [G01–G26](../testing/D08-TEST-RTM.md#ma-trận-chốt-baseline-p507-g01g26). |
| Final review HEAD, CI và evidence bổ sung | Draft PR #35 và gói evidence gửi reviewer | Chỉ mục Git và link CI theo exact source. |

Tại thời điểm bàn giao lịch sử, PR #35 ở trạng thái Draft để nghiệm thu độc lập. Bản rà soát trước của ChatGPT kết luận **PARTIAL — DOCUMENTATION CORRECTION REQUIRED** tại review base. Gói cũ `DATN-RESTRUCTURE-429dd87-evidence.zip` có SHA-256 `cb18f6b77a60faa97878702f4cac30b67e19b26c4e0ead171638befb65c669cb`. Windows 89/92 ở broad checkpoint và ba lượt riêng PASS tại review base là evidence lịch sử độc lập với lần full 92/92 mới.

[Draft PR #35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35) · [Nguồn phương pháp](../research/sources.md#phương-pháp-hoàn-thiện-d01d09--01122026).


## Kiểm kê và quyết định

| Path / nhóm | Phân loại · trách nhiệm và lý do | Dependency / cách xử lý | Ảnh hưởng kiểm chứng |
| --- | --- | --- | --- |
| apps/web/src/app, pages, components, styles | KEEP_ACTIVE · AppShell, route, Antigravity, focus/tokens | Bootstrap, lazy imports, app tests. Giữ contracts, accessibility và responsive. | Typecheck, unit, App/Product Browser, preview/dev real E2E |
| apps/web/src/runtime | RESTRUCTURE · package, GLB primitives, R5 scene và input | Vite/TS, product pages, API fixtures và E0 scripts. Static import lock để typecheck/build bắt path sai. | R5 checksum, browser IWER, context recovery, collisions |
| apps/web/src/features và api | KEEP_ACTIVE · Catalog, realtime, Visitor fixture và clients | REST/WS consumers và transport schemas. Shared hook, adapter và asset lifecycle đã dùng chung. | Unit, real DB browser và E2E |
| apps/web/src/diagnostics | RESTRUCTURE / HISTORICAL · P507 dev views, E0/R4 standalone | App lazy DEV, HTML nghiên cứu opt-in, m5/E0 smoke; giữ entry tương thích khi coverage tương đương chưa được chứng minh. | Không đi vào build mặc định. Giữ regression cho lối vào cần thiết. |
| apps/api/app | KEEP_ACTIVE · factory, core settings, Catalog, auth/admin, state/WS, synthetic Visitor và reports, CLI | Module constructor, import discovery, settings, SQLAlchemy, pytest, subprocess; giữ các module vì có route/CLI/test callers và semantic transaction riêng. | Ruff, compile, pytest non-PG và PG, real E2E |
| apps/api/alembic, tests | KEEP_ACTIVE / TEST_ONLY · 7 migration, schema/lifecycle/race suites | Migration chain, unique test DB, actual PostgreSQL and browser fixtures. | Migration upgrade, introspection, oracle, no migration diff |
| experiments/p507-r5 | KEEP_ACTIVE · generator, pinned lock, geometry/layout tests | R5 loader, descriptor, CLI và assets owner-local. | Hash, manifest, geometry/test registry |
| tools/room_packages, docs/m6 | KEEP_ACTIVE · registry, assemble, descriptor | CLI, build, seed, room schema và paths legacy generator; giữ reference cần thiết. | Unit, CLI, live 150-ID registry |
| experiments/p507-g1-g2 và p507-webxr | HISTORICAL · G1/G2, R4 E0/E1 và vault | Generator tham gia research/assemble. Frozen IDs tham gia kế thừa 121. Vault dispatch guard hỗ trợ #22; giữ vì còn đích reproducibility và identity. | Historical manual workflows, active registry/state tests |
| PoC A/B, shared fixtures/UI, comparative browser runner | SAFE_TO_DELETE · nghiên cứu M0-B1 hoàn tất | Không có import/route/CLI/runtime consumer sau khi kiểm entry, shared fixtures, scripts và workflow. Git chứa full source và lockfiles. | M0 checker + App/Product/R5 thay mục tiêu chuyển tiếp; so sánh renderer vẫn tái lập ở SHA cũ |
| Workflow app, M0 và registry | CONSOLIDATE · application, checker và room validation | PR exact head, push main, names theo SHA; repository verification chỉ một job, không nâng permission. | Main/PR checks và evidence |
| Workflow E0/E1/TV/G1–G2 | HISTORICAL · R4/vault và research | Manual dispatch; GitHub App/private vault giữ guard cũ, Issue #22 còn mở. | Chưa chạy manual sau tái cấu trúc, không tự coi vault privileged PASS. |
| Lockfiles Web/Python | KEEP_ACTIVE · version đã dùng của runtime/build/test | Web có 8 runtime + 10 dev; phép audit gồm CSS, type-only imports, Vite plugin/IWER/playwright/axe. API có 10 direct, gồm test/lint. Giữ app locks; bỏ locks của ba package PoC. | Build/unit/PG/browser |
| Docs D01–D09, ADR, KPI, roadmap | CONSOLIDATE · nguồn thiết kế và truy vết | Retire ba snapshot architecture/data/API và inventory/handoff cũ sau khi chuyển nội dung; link pinned tới đúng trạng thái cũ. | Docs verifier, ERD ↔ actual schema, REST catalog ↔ OpenAPI, render |
| Notes lịch sử, evidence, research, G0 | HISTORICAL · phương pháp, nguồn, provenance và acceptance tại thời điểm cũ | Giữ hồ sơ duy nhất hoặc liên kết commit phục hồi. | G0, field plan và nghiệm thu riêng không suy diễn từ R5 |
| apps/web/node_modules, dist, API venv | KEEP_ACTIVE/reproducible · dependencies/build | Dùng cho regression, giữ locks và requirements; cấm track output. | Chạy build theo cả hai mode |
| Owner-local .local, R5 masters/candidates, private evidence, survey, snapshot | BLOCKED cleanup · nguồn duy nhất, ownership/restore chưa rõ | Chỉ xóa generated caches và deps PoC từ path xác nhận. Cụm PG cũ cần đối chiếu ownership/restore trước thao tác. Giữ repo_snapshot.txt pre-existing. | Hash/recovery bảo toàn, đo sau theo inventory |
| .git, userdata, vault/WIP UI worktree | KEEP_ACTIVE / BLOCKED mutation | Quan sát path/ancestry. Kết quả baseline/pr xác minh qua GitHub. | Không thao tác worktree UI/Lab, không dọn history |

Audit đối chiếu static imports, dynamic/lazy/HTML entry paths, Vite, tests, Python module discovery/CLI, Alembic, subprocess, workflow, asset references và links. Backend modules hiện hữu giữ ranh giới API/domain theo caller; việc tách file theo tên có thể làm tăng số điểm thay đổi mà không loại được trách nhiệm trùng. Chưa đo coverage theo dòng hoặc có graph import toàn repo. Core navigation dùng chung có helper của E0 và R5, closure test giữ các hành vi đó.

## Module moves, retirement và khôi phục

| Trước | Sau |
| --- | --- |
| src/p507-e1/core.ts | src/runtime/p507/navigation.ts |
| src/p507-e1/{load,scene-contract}.ts và src/p507-webxr-e1.ts, p507-preview.ts | src/diagnostics/r4/{load,scene-contract,webxr,lookdev}.ts |
| src/p507-r5/{chairs,load}.ts | src/runtime/p507/{chairs,load}.ts |
| src/p507-m5/ Desktop, Immersive, P507Stage, local, runtime, session, stageShared, timing | src/runtime/p507/ các module tương ứng |
| src/p507-m5/Visitor.tsx, visitor.css, src/app/P507App.tsx, AdminApp.tsx, src/p507-r5-review.ts | src/diagnostics/p507/ và review.ts |
| src/app/{roomAsset,p507Package}.ts | src/runtime/ các module tương ứng |
| docs/closure/WINDOWS-DEMO.md | [D09](../deployment/D09-OPERATIONS.md) |

Xóa tracked các nhóm `experiments/poc-a-r3f-xr/`, `experiments/poc-b-iwsdk/`, `experiments/browser-tests/`, `experiments/shared-fixtures/`, `experiments/shared-ui/` và `.github/workflows/poc-validation.yml`. Xóa snapshot `docs/12-official-system-architecture.md`, `docs/13-data-model.md`, `docs/14-api-contracts.md`, `docs/file-inventory.md` và `docs/closure/CURRENT-HANDOFF-2026-11-22.md`. Manifest chi tiết nằm trong ZIP. Tái lập nội dung bằng `git show 11d83a7:<path>`; [cây Git đúng SHA](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/tree/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec).

| Test cũ | Bảo toàn mục tiêu |
| --- | --- |
| Smoke A/B selection, viewport và fallback | Product UI Browser, App Browser, R5 native. |
| Shared domain PoC năm cube và synthetic state | Dữ liệu PoC chỉ sử dụng trong A/B cũ; ứng dụng có Catalog/State/identity unit và real PostgreSQL integration. |
| Comparative renderer/IWER experiment | Khôi phục đúng commit, dùng lockfiles và [comparison](../11-renderer-poc-comparison.md); kết luận lịch sử giữ nguyên. |
| E0/E1, G1/G2, TV diagnostic | Chạy thủ công với guard vault hiện hữu; bằng chứng R4 và khả năng so sánh được giữ. |

## GitHub và điều kiện nghiệm thu

- #35 current candidate. #34 là base/dependency. #36/#37/#38 đã có ancestry trong #35, hiện vẫn mở để trace review. #14/#15 là nhánh lịch sử. Chủ dự án quyết định xử lý sau khi review ứng viên, không thay trạng thái các PR trong lượt này.
- #27/#29/#30 có implementation kỹ thuật và evidence trong lịch sử/ứng viên. #33/#20 cần visual review và quyền chốt. #22 giữ OPEN lịch sử, thiếu proof privileged CI. #1/#2/#3 chờ không gian/khảo sát/quyền. #4/#5 chờ thiết bị và protocol.
- [Policy TO-BE](../closure/VISITOR-POLICY.md) bao gồm consent, payload/allowlist, session identity, retention/deletion, access, export, rollback và tiêu chí cần owner chốt. P507 và Feedback gates vẫn giữ.

## Evidence và hồi quy

Runtime HEAD dùng để chạy app regressions là 67411c9. Commit d3a7c14 chỉ sửa vòng đời harness Product UI Browser và thêm tùy chọn native; không đổi source runtime hay build config. Các file tài liệu và kiểm tài liệu có commit riêng để reviewer xác định chênh lệch. Raw logs và JSON sau đây nằm trong evidence ZIP local. Handoff độc lập vẫn IN_REVIEW.

| Mã | Evidence | Phạm vi |
| --- | --- | --- |
| E-preview | preview/report.json, preview-4173.log, preview/postgres-schema.json | Build thực ở cổng 4173, 6 checks PASS. M4 fixture SKIP ở preview do DEV-only, chạy riêng E-dev. |
| E-dev | dev-e2e/report.json và dev-real.log | 6/6 Vite dev, PostgreSQL và FastAPI thật, R5, M4 reports/export. |
| E-r5 | full-r5.log và browser report | Full R5 native Chrome, IWER AR/VR, loss/recovery, 34 chair inventory; thiết bị vật lý chưa có. |
| E-ui | product-browser.log và report | Browser contract/axe, UI snapshots và responsive. |
| E-api/E-web | api-unit.xml, api-unit.log, web-unit.log, ruff.log, compile.log | 75 API non-PG và 73 web unit; Ruff/compile PASS. |
| E-pg | postgres.log, postgres.xml và oracle JSON khi chạy Windows | SQL migrations/lifecycle, Catalog, CAS, outbox, WS, Visitor, isolation. |
| E-package | layout.log, registry-live.log, registry-unit.log, asset-hashes | Locked geometry, SHA-256, stable 150 UUID, 2 UNPLACED. |
| E-win | windows-postgres.log, windows-postgres.xml | Full Windows 92 PASS, 0 FAIL, 0 SKIP tại review base, một lượt tuần tự. |
| E-schema | schema/postgres-catalog.json, schema/openapi.json, schema/catalog-runtime.json | PostgreSQL catalog, OpenAPI 8/24 và runtime Catalog trên DB trống. |
| E-docs | repository.log, diagrams/report.json, crosscheck.json | D01–D09, Mermaid, links, RTM, schema/API cross-check. |

Regression đã phát hiện: trong commit `ddd69e7`, loader dùng glob trỏ lệch một cấp sau khi di chuyển. Preview E2E xác nhận lỗi ở render. Đổi sang static import lock trong `67411c9`, sau đó preview qua toàn bộ lối vào gồm archive isolation, private/public, CAS, reconnect và recovery. PG schema xuất từ disposable sau migration, không chứa row dữ liệu.


## Đối chiếu hồ sơ và accessibility · snapshot lần tái cấu trúc

D05 khớp 14 bảng, 105 cột và 12 FK trên PostgreSQL 18 tại Alembic head. D06 khớp 8 REST operations ở profile default, 24 operations ở profile local demo và mô tả hai đường dẫn WebSocket theo source. D08 truy vết 23 yêu cầu SRS và 13 KPI qua 19 use case và 17 test case. Mermaid 12.4.0 render 33/33 SVG, gồm 13 sequence, 3 state machine, một ERD, một class diagram và 15 flowchart.

Axe có 0 automated violation ở 5 màn hình đã quét. Đánh giá thủ công tám node incomplete ở Viewer cho tỷ lệ contrast tối thiểu 7,32:1 với lớp HUD và nền canvas trắng. Các node gồm nhãn kích thước, thông báo collision, bốn phím điều hướng, reset và fullscreen. Đây là đối chiếu CSS/DOM cho các node đó. Keyboard/focus, viewport và giới hạn phần cứng có evidence riêng. `manual-contrast.json` lưu targets và công thức.

Phép thử bổ sung gọi đúng guard CLI với bundle thật và sáu biến thể descriptor synthetic. Sai room UUID/code, package revision, asset revision, mapping entry hoặc file descriptor đều bị chặn trước registry. Negative paths rollback, concurrency và preserve history/outbox nằm ở suite PostgreSQL.

## Phương pháp số liệu và dữ liệu local

Baseline đo trước khi tạo output test. Windows 10.0.26300, Intel i5-12450HX, RTX 3050 Laptop, Node 22.16.0, Python 3.13.2, PostgreSQL 18.6. Product E2E Chrome dùng 1440×900 và SwiftShader; unassisted real GPU đo riêng nếu renderer đã xác nhận. Đếm size byte logic, các nhóm con có thể ghi chồng. R5 GLB 17.423.320 bytes, manifest 755.783 bytes, hash giữ từ lock. Các lượt build không bao gồm npm ci, bài đo chỉ thực hiện một lần mỗi phiên bản và có nhiễu.

Đã xóa tám path generated có thể tái tạo, giải phóng **672.600.604 byte cũ** theo tổng file logic. Dọn scoped đúng path, kiểm tracked/reparse point trước recursive delete. Dữ liệu test mới tạo và .local evidence mới tách khỏi byte đã giải phóng. Ba cluster cũ lớn khoảng 4,19 GB được giữ vì chưa xác minh backup/ownership đầy đủ. Nhóm R5 owner-local khoảng 5,02 GB chứa frozen bundle, master, ứng viên và evidence. Các nhóm không đủ căn cứ giữ nguyên. Kết quả đếm và scope chi tiết trong inventory evidence.


### Correction harness sau khi xuất bản thử

CI của ứng viên `b5f6fe3` ghi 90 PASS, 1 FAIL và 1 SKIP trong PostgreSQL Linux. `test_p507_browser_three_types` thất bại sau khi bấm “Tải lại P507”: locator `connected` có thể khớp replica trước khi thao tác xóa và khởi tạo lại Catalog có hiệu lực. Harness theo dõi kết nối bắt đầu sau thao tác, chờ Replica mới đã áp đúng sequence, rồi kiểm nguyên assertion `exhibit B`. Checkpoint lỗi và kết quả sau sửa ghi ở gói bàn giao. Scope thay đổi là test browser, tài liệu và trình xuất bản. Kết quả Windows 92/92 tại review base giữ phạm vi riêng; evidence exact final theo JUnit và CI trong gói bổ sung.

[CI checkpoint lỗi](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46556878562/job/142334078109).

## References phương pháp

Dùng cách tổ chức yêu cầu, architecture views, lifecycle và traceability phù hợp từ [SWEBOK V4](https://www.computer.org/education/bodies-of-knowledge/software-engineering/resources/), [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html), [ISO/IEC/IEEE 42010:2022](https://ieeesystemscouncil.org/standards/system-engineering-standards), [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1) và [C4 Model](https://c4model.com/). Hồ sơ này không áp dụng quy trình chứng nhận các tiêu chuẩn.
