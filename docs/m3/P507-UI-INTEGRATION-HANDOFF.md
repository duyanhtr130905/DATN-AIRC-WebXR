# P507 Product UI Integration — Handoff & Dependency Proposal

- **Branch:** `feat/p507-product-ui-integration` (Draft PR #35)
- **PR Base (R5 Baseline):** `feat/p507-r5-fidelity-circulation-chair-interaction` (`ae126f2ca04d0d461c864c6454380fb9e4e1e589` gốc nhánh; PR #34 hiện tại `dde2d1dc6f0db9c69a732d960ee94749e88860f1`)
- **Source Design System:** `DATN-UI-LAB` V2 (`DATN-UI-LAB-handoff-v2.zip`, SHA-256 `E7A748930C8BD064292397BD2F3C923EA635A0C11A2FA9D4A1751174AEEC4255`)
- **Decision Log:** [ADR / Scope Decision 0003](../decisions/0003-p507-product-ui-integration-scope.md)
- **Status:** `IN_REVIEW` (Hardening & Real PostgreSQL + FastAPI UI E2E completed in isolated UI worktree; Codex publish/mapping/v2-visitor merge, CI retarget to `main`, and physical headset testing remain `BLOCKED` / `NOT TESTED`)

---

## 1. Tổng hợp các Findings đã xử lý từ Review PR #35

1. **Ranh giới Admin → Public Viewer (`audience="admin"` vs `"public"`):**
   - Sửa `AdminStatesTab` và `AdminPage` để hiển thị đối chiếu chỉ đọc trạng thái Private đã lưu trong Admin so với trạng thái Public đang phát ra Viewer (`Public baseline` / `Chưa công bố công khai`), provenance & observation freshness.
   - Giữ nút công bố (`publish-contract-blocked`) ở trạng thái `disabled` với giải thích chờ hợp đồng publish chính thức từ Codex; tuyệt đối không tự mở dữ liệu `audience="admin"` ra public và không tạo nút/cơ chế publish giả ở client.
   - Sửa `tests/product-ui-browser.mjs` và bổ sung `tests/product-ui-real-e2e.mjs` với negative test chứng minh `PRIVATE_ADMIN_*` sau khi lưu trong Admin không tự xuất hiện trên Public Viewer.
2. **Viewer Runtime & Shared Stage (`P507Stage.tsx` ↔ `Visitor.tsx`):**
   - Tách helper dùng chung sang `apps/web/src/p507-m5/stageShared.tsx` (`XR_SUPPORT_LABELS`, `XR_STATUS_LABELS`, `classifyAssetError`, `buildDetailsMap`, `useEvidence`, `FrameEvidence`, `ShadowSync`, `ChairFrames`, `P507Lighting`) để dùng chung giữa `Visitor.tsx` (`?mode=p507-visit`) và `P507Stage.tsx` (`/visit/p507`), bảo toàn asset hashes, kích thước compact, 34 ghế, collider, camera poses, shadow config và DEV/loopback guards.
   - Sửa ổn định callback trong `P507Canvas` / `useP507Runtime` để chọn vật thể bằng raycast không tái khởi tạo `Desktop` / reset góc camera; sửa đồng bộ `ready` (`setReady`), hỗ trợ `?evidence=1` DEV-only cho R5 (`snapshotR5`), và ép `activeAsset` kiểm đúng `asset?.revision === revision` khi chuyển `R4 ↔ R5`.
3. **Digital Twin Inspector & Mapping Adapter (`mappingAdapter.ts`):**
   - Thay logic kiểm UUID cứng R4 bằng adapter có version `reconcileP507CatalogRows` + `resolveLogicalMapping` (`apps/web/src/features/p507/mappingAdapter.ts`), phân biệt rõ: `verified_mapped`, `provisional_extension`, `r5_unmapped`, `archived`, và `unmapped`, từ chối dữ liệu sai phòng hoặc không phải `synthetic`, không tự sinh UUID.
   - Memoize kết quả `useP507DigitalTwin` (`useMemo`) và chuẩn hóa dependency trong `ViewerPage` để loại bỏ lỗi vòng lặp render `Maximum update depth exceeded` khi chọn đối tượng.
   - Xử lý cleanly khi đổi `R5 → R4` lúc đang chọn ID chỉ có ở R5, khi `?obj=` không hợp lệ (`invalid-object-notice`), và khi asset load fail / `webglcontextlost`.
4. **Visitor Session & Hỏi đáp/Phản hồi (`p507SessionAdapter.ts`):**
   - Tạo capability probe `probeP507VisitorCapabilities` và bộ component `VisitorSessionPanel`, `VisitorFeedbackPanel`, `AdminFeedbackTab` sẵn sàng cho opt-in, start/end/recover, pending/ACK/retry, viewed-objects, câu hỏi/phản hồi và bảng lọc trong Admin.
   - Do backend hiện hành chỉ hỗ trợ `demo-room-foundation` và chưa có bảng/endpoint feedback, các điều khiển P507 Session & Feedback giữ trạng thái `disabled` + `BLOCKED` trung thực, không lưu giả ở client.
5. **UI/UX, Responsive Mobile & Accessibility:**
   - Gia cố `prefers-reduced-motion: reduce`, gọn nhẹ cụm HUD bottom trên mobile (`390×844`) để không cắt/che nút, giảm lặp nhãn kỹ thuật trong chế độ xem thường, ưu tiên tên tiếng Việt trong danh mục đối tượng, sửa xuống dòng tiêu đề `DEMO-P507`, thêm inline SVG favicon vào `apps/web/index.html` (khử 404 `/favicon.ico`).
   - Toàn bộ 5 màn hình kiểm toán (`Home /`, `Spaces /spaces`, `Viewer /visit/p507?revision=r5`, `Admin Login /admin`, `Admin Overview /admin`) đạt **0 vi phạm `axe-core` ở mọi mức độ (`critical`, `serious`, `moderate`, `minor`)**, verified tại `1440×900`, `1280×720`, `768×1024`, `390×844`.

---

## 2. Kiến trúc route & Đề xuất hợp đồng HTTPS Production

| Route / Entrypoint | Phục vụ trong DEV (`vite dev`) | Phục vụ trong Production build (`dist/`) hiện hành | Đề xuất hợp đồng HTTPS giai đoạn sau (khi được duyệt) |
| --- | --- | --- | --- |
| `/` | `HomePage` | `LiveApp` (giữ hành vi hiện có) | Hợp nhất landing khi có P507 public rights |
| `/spaces` | `SpacesPage` | `SpacesPage` | Mở phòng #2/#3 chỉ khi có survey & Catalog thật |
| `/visit/p507` | `ViewerPage` (`?revision=r4\|r5`) | Giữ guard `import.meta.env.DEV && loopback` | Bật theo feature flag + static/CDN GLB đã ký duyệt (`VISITOR_PUBLIC_ENABLED`) |
| `/admin` | `AdminPage` (`loopback` DEV) | Bị chặn (không mở ở build công khai) | Origin Admin riêng hoặc reverse-proxy ACL + OIDC/SSO + CSRF/HTTPS cookie |
| `?mode=offline\|live\|p507\|p507-visit\|admin` | Giữ nguyên 100% route kỹ thuật cũ | `?mode=offline\|live` giữ nguyên | Giữ cho smoke & verification nếu cần |

**Lưu ý CI & Retarget PR #35:** Draft PR #35 hiện đặt base trên nhánh PR #34 (`feat/p507-r5-fidelity-circulation-chair-interaction`). Workflow `.github/workflows/app-validation.yml` chỉ kích hoạt trên `pull_request` vào `main` với danh sách `head_ref` cố định, nên các job Web/API/PostgreSQL CI **chưa chạy** trên GitHub cho PR #35 (chỉ các workflow `P507 E0 E1`, `P507 G1 geometry`, `P507 TV bounds` chạy). Sau khi PR #34 hợp nhất vào `main`, cần **retarget PR #35 về `main`** và cập nhật trigger trong `app-validation.yml` để chạy đầy đủ CI Web + API + PostgreSQL tích hợp cuối.

---

## 3. Đối chiếu Read-only nhánh Codex (`feat/p507-synthetic-product-data` @ `d08d3ffb`) & Dependency còn thiếu

Đã kiểm tra read-only nhánh `feat/p507-synthetic-product-data` (`d08d3ffb9a278338338a0aa99a00dc625d874797`, chưa merge — không merge vào nhánh UI):

- Codex giữ `PUT /api/v1/admin/p507/state` ở ranh giới private (`audience="admin"`), **chưa** có endpoint publish `admin -> public`, **chưa** mở phiên/feedback P507 (dự kiến `/api/v2/visitor` khi governance được duyệt).
- Codex bổ sung `apps/web/src/app/p507-r5-mapping.json` (`revision: "p507-r5-synthetic-v1"`, `base_revision: "p507-r4-synthetic-v1"`, `additions`: **29** đối tượng mới thuộc 3 nhóm `equipment`, `exhibit`, `furniture`).
- **Điểm cần nối sau khi Codex merge:**
  1. Adapter `apps/web/src/features/p507/mappingAdapter.ts` đọc trực tiếp metadata từ `p507-r5-mapping.json` khi schema/Catalog R5 hợp nhất.
  2. Nút `Công bố ra Viewer` trong `AdminStatesTab.tsx` kết nối vào endpoint publish chính thức do Codex bàn giao.
  3. `p507SessionAdapter.ts`, `VisitorSessionPanel.tsx`, `VisitorFeedbackPanel.tsx`, `AdminFeedbackTab.tsx` kết nối vào `/api/v2/visitor/*` và `/api/v1/admin/feedback` (khi `VISITOR-POLICY` được chủ dự án duyệt).
  4. `AdminSessionsTab.tsx` & `AdminRoomsTab.tsx` nối chi tiết event theo session và chỉnh sửa phòng khi backend có `GET /admin/visitor-reports/{id}/events` / `PUT /admin/p507/rooms/{id}`.

---

## 4. Ma trận kiểm thử (Real / Contract-Mocked / Blocked) & GPU Baseline

| Bộ kiểm thử | Loại môi trường | Kết quả gần nhất | Ghi chú / Phạm vi |
| --- | --- | --- | --- |
| `node apps/web/tests/product-ui-real-e2e.mjs` | **REAL** (PostgreSQL disposable `ui_e2e_user` + Alembic `upgrade head` + FastAPI + Vite + Chrome) | **5/5 PASS** (`0` consoleErrors, `0` pageErrors, `0` unexpectedFailedResponses) | Login 401/200, CSRF 403, Catalog CRUD/archive/404, 3 loại state, 409 dirty-draft, History, Private/Public negative test + `p507_cli`->PG->WS->Viewer, M4 Session + Reports + CSV/JSON content oracle, Session expiry 401/Logout, Backend outage->STALE->Recovery |
| `node apps/web/tests/product-ui-browser.mjs` | **HYBRID** (Vite + FastAPI + R4/R5 GLB thật + IWER WebXR + Playwright route/WS contract cho Admin/Viewer isolation) | **9/9 PASS** (`0` consoleErrors, `0` pageErrors, `0` unexpectedFailedResponses) | Home/Spaces/R4/R5 (`150` IDs + toàn bộ `29` ID mới + chu kỳ 4 bước ghế `P507-CHAIR-A-07` + 2 lối đi A–B/B–C), IWER VR/AR exit & re-entry trực tiếp trên `/visit/p507?revision=r5`, 404/`?webgl=off`/`webglcontextlost` recovery, 4 viewports (`1440×900`, `1280×720`, `768×1024`, `390×844`), 5/5 màn hình `axe-core` 0 vi phạm mọi mức, contact sheet 15 ảnh |
| `npm run build --prefix apps/web` | **REAL** (`tsc --noEmit` + `vite build`) | **PASS** | Bundle production sạch, không đóng gói private route |
| `npm test --prefix apps/web` | **REAL** Node unit tests | **67/67 PASS** | Bao gồm `mappingAdapter`, `p507SessionAdapter`, `visitor` queue/receipts |
| `npm run test:browser --prefix apps/web` & `node apps/web/tests/m5-browser.mjs` | **REAL + ROUTE MOCK** Chrome | **PASS** (7/7 scenarios & 2/2 M5 checks) | Zero regression cho route kỹ thuật cũ (`?mode=*`, `?mode=p507-visit`) |
| `python -m compileall -q apps/api` & `pytest -q -m "not postgres" apps/api/tests` | **REAL** Python 3.13 | **PASS** (`75 passed, 89 deselected`) | `apps/api` không bị sửa trong nhánh UI |
| `checker.js`, `checker.test.cjs`, `verify_repository.py` | **REAL** CLI repo checks | **PASS** (`10/10` checker tests; `355` files / `339` links) | Không vi phạm UTF-8/links/PNG allowlist |
| `ruff` / `pytest -m postgres` | **NOT RUN** | — | `ruff` chưa cài trong Python 3.13 cục bộ; `apps/api` không đổi; real PG đã kiểm trực tiếp qua `product-ui-real-e2e.mjs` |
| P507 Session recording, VisitorFeedback, Publish Admin→Viewer, Physical Galaxy/VR headset | **BLOCKED / NOT TESTED** | — | Chờ backend contract Codex, phê duyệt `VISITOR-POLICY`, và thiết bị XR vật lý |

**GPU Baseline trên Route mới `/visit/p507?revision=r5` (Software Rasterizer — KHÔNG đại diện hardware GPU / 72 FPS kính):**
- **Viewport:** `1440×900` (Framebuffer `800×773`)
- **Renderer:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`
- **Raw Frame Intervals (`sampleCount: 4`):** `[384.5, 413.6, 539.3, 528.2]` ms/frame

Bằng chứng chi tiết (15 ảnh + `contact-sheet.png` + `report.json` + real-e2e `report.json` + archive ZIP trung tính có SHA-256) được lưu trong `.local/` (gitignored).
