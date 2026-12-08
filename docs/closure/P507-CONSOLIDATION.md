# P507 consolidation inventory · 2026-11-29

**HISTORICAL / AS-OF** · 29/11/2026. Các lựa chọn và dự thảo Visitor trong snapshot phục vụ truy xuất. Xem [baseline R5](../decisions/P507-R5-ACTIVE-BASELINE.md), [D09](../deployment/D09-OPERATIONS.md) và [Visitor Policy](VISITOR-POLICY.md).

Baseline HEAD `541fe0e8826b14f1ee8f24a621188a826ff04e01`, base PR #37 `dbe9e643aaecc087d13a3c0830731dfefa67d43f`, main `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be`. Windows file sizes below are logical bytes. Generated results and database clusters created by this run vary over time.

| Classification | Paths and measured scope | Dependency and recovery |
|---|---|---|
| KEEP_ACTIVE | `apps/` 145 tracked files, 981,172 bytes at baseline | Vite main entry and dev product routes, FastAPI Catalog/State/Admin/Visitor, Alembic upgrade chain and API/browser tests. |
| KEEP_ACTIVE | `tools/` 15 tracked files, 57,700 bytes | Room Package verification and production, capability checks, repository validation. |
| KEEP_ACTIVE | `experiments/p507-r5/`, local R5 pinned serve directory | R5 loader and package use the pinned lock. Served manifest + GLB 18,179,103 bytes. R5 files under .local including evidence and tooling totaled 5,022,290,154 bytes. Keep master and acceptance inputs. |
| KEEP_ACTIVE | `experiments/p507-g1-g2/`, `experiments/p507-webxr/` shared sources | Room Package production imports Blender/geometry tooling and runtime imports shared navigation/raycast helpers. Existing historical HTML/review tooling still has standalone consumers. |
| CONSOLIDATE | `apps/web/src/app/P507App.tsx`, `p507-m5/Visitor.tsx`, `p507-r5/load.ts` | Package sidecar supplies 150 stable IDs; shared R5 loader supplies both product surfaces and Admin. Retain the existing evidence references on earlier UUIDs for compatible upgrades. |
| RETIRE_FROM_RUNTIME | R4 selector/loader branch in Visitor and Digital Twin; unused XR provider in offline scene | R4 historical E0/E1 and comparison remain isolated. Offline fixture uses orbit and object selection, with no XR session entry point. Recover older implementations from baseline HEAD. |
| ARCHIVE_ONLY | R1–R4 local candidate assets, acceptance evidence, PoC sources and research reports | Reproduction and thesis provenance. Keep unique material, vault and frozen history. R4 preservation instructions remain in `P507-R4-PRESERVATION.md`. No candidate archive is eligible for deletion without verified recovery. |
| SAFE_TO_REMOVE | `experiments/poc-a-r3f-xr/dist` 9 files / 7,446,095 bytes and `experiments/poc-b-iwsdk/dist` 13 files / 3,458,898 bytes | Ignored Vite build outputs regenerated using each PoC's pinned package lock and build script. Preserve source, fixture and evidence directories. |
| BLOCKED | `.local/` 205,642 files / 10,403,451,869 bytes at baseline, plus `repo_snapshot.txt` | Many clusters, private inputs, traces, logs and candidates. Individual copies require ownership/provenance and verified recovery before deletion. Preserve existing snapshot. |

Tracked baseline content totaled 3,057,504 bytes. Top-level directory measurements before the test run included `.git` 2,387,663 bytes, `apps` 345,532,413 bytes, `experiments` 685,276,114 bytes, `docs` 876,779 bytes, and `tools` 114,373 bytes. Baseline frontend build produced 7,456,553 bytes in 18.40 s and 62 web tests ran in 1.60 s. These single Windows wall-clock samples include process startup and have no hardware or KPI interpretation.

Cleanup removed 22 generated files totaling 10,904,993 logical bytes. Both targeted build output directories contain 0 file bytes after cleanup. Frontend build output separately changed from 7,456,553 to 1,189,197 bytes. Windows disk free space can differ from logical byte totals because of allocation, caching and newly produced evidence.

Issue #22 remains OPEN for authorized historical R4 restoration. R5 runtime uses the owner-local R5 serve bundle and has no R4 vault dependency.
## Visitor P507 v2 · đặc tả chuẩn bị, chờ quyết định

Pin room UUID, package revision và asset revision từ sidecar vào phiên synthetic. Event object chỉ hợp lệ khi cặp logical ID/UUID tồn tại trong đúng package của phiên. Event room và terminal yêu cầu object null. Giữ proof theo từng phiên và đối chiếu ACK với ID phía client qua reload và retry. Giữ queue chưa ACK khi response mất hoặc ghi bị rollback. Reject sai scope, revision, unplaced và text ngoài endpoint feedback đề xuất.

Oracle cần đối chiếu DB, report JSON và CSV cho phiên synthetic mới và recovery. So từng ID/generation, bảo toàn lịch sử phiên cũ khi mở phiên mới, kiểm duplicate và terminal tại giới hạn, và kiểm retry sau khi server commit nhưng client mất ACK. Báo cáo chỉ mở qua Admin theo quyền được duyệt. Free text tách khỏi event và cần quyết định riêng về moderation, export, retention và deletion. Giữ gate mặc định tắt. Migration additive cần có đường rollback gate/API trước khi xét rollback schema. Các trường, thời hạn và người có quyền xuất/xóa hiện chờ owner.

Xem đề xuất chi tiết tại [Synthetic Product Data](../m3/P507-SYNTHETIC-PRODUCT-DATA-V1.md).

## Traceability

- Frozen E0/E1, TV diagnostics and PoC histories retain their reference assets and test entry points. Routine CI triggers focus on relevant files. Reproduce the historical M5 actual R4 browser suite from `541fe0e8826b14f1ee8f24a621188a826ff04e01` with its pinned bundle.
- The active Web3D/XR smoke verifies missing R5 behavior, all 150 list identities and the insecure/unsupported capability path without owner assets. The owner-local R5 suite exercises actual GLB, input, all 34 chairs, R5 navigation/collision, mobile touch, IWER controller paths and context recovery. Run `node apps/web/tests/r5-browser.mjs --native` when Chrome can use the local GPU. Use `--scenario="<name prefix>"` to isolate a scenario without altering the default suite.
- The full application PostgreSQL job takes over the stacked PR's duplicate room-isolation suite. The independent Room Package export and registry job stays active. Issue #22 checks are still historical privileged checks, subject to existing vault access.
- The old WASD controller accepted a waypoint too far from the intended turn and cut across the collision boundary near P507-CHAIR-A-01. The revised test follows collinear runs and steers back to each turn using real keyboard input. The tight-route scenario advances input frames explicitly in the DEV-only fixture to remove OS scheduling drift, with stagnation diagnostics. The occupied-aisle scenario still uses the live renderer clock. Runtime geometry, caps and collision behavior retain the pinned definitions.
- On `f26ffe794aea18feff9e539f869971ff361f4ab1`, Windows PostgreSQL passed 92/92 in 323.77 s. The two earlier Windows CLI/Chrome timeouts did not recur in that full run. The previous logs establish timeout symptoms. They lack process timings to attribute either timeout to a single earlier cause. The boundary for the M1 CLI now waits for output streams to close and reports elapsed time and receipt status on failure.
- The earlier disposable cluster took longer than the pg_ctl initial stop deadline while completing an outstanding checkpoint. A subsequent status check confirmed it was fully shut down. This involved the test cluster created for consolidation.

## Candidate evidence

Technical HEAD `d4026628c517957b30ba173aaf172f3ecf586fe2`. [Application workflow](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46244862850) result: success. [Historical Blender workflow](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46244862966) result: success.

The earlier Twin browser test exceeded its deadline during DOMContentLoaded. The current test records separate HTTP navigation, connected Catalog/WS and first WebGL draw gates, keeps the existing deadlines, and uses Chrome's local default renderer in the owner-asset case.

The serial owner-local run exercised Chrome and the pinned R5 GLB with 9/9 passing scenarios. PostgreSQL Windows recorded 92/92 passing tests in 262.17 seconds, with 0 skipped. API non-PostgreSQL recorded 75 tests. The actual Twin mapped and selected `P507-COMPUTER-03` and recorded 8 synthetic observations through React apply. Renderer handle counts, frame intervals, command statuses, SQL/report/export oracle and OpenAPI are in the owner-local evidence directory for the technical HEAD.

Independent review, owner visual sign-off, physical XR, authorized field data and P507 Visitor/Feedback policy remain pending. The representative KPI protocol remains separate from local simulator and preview measurements.
