# P507 R5-Only Product UI Integration — Handoff

**HISTORICAL / AS-OF** · PR #35, hội tụ UI R5 A0–A8. Xem [D07](../ui-ux/D07-INTERACTION.md), [D08](../testing/D08-TEST-RTM.md) và [D09](../deployment/D09-OPERATIONS.md) cho sản phẩm hiện hành.

- **Branch:** `feat/p507-product-ui-integration` (Draft PR #35)
- **Worktree:** `D:\Code\DATN-UI-WORKTREE` (không chỉnh `D:\Code\DATN`)
- **Merged Technical Baseline (PR #38):** `1119b211af8b4e035f18a0a665ee32043475ba7d` (`feat/p507-single-room-product-completion`)
- **Active Room Baseline:** R5 Compact (`7,26 × 10,76 × 3,50 m`, 150 placed IDs, 34 placed chairs, 2 historical `UNPLACED` chairs)
- **Decision Log:** [ADR / Scope Decision 0003](../decisions/0003-p507-product-ui-integration-scope.md)
- **Status:** `IN_REVIEW` (Chờ ChatGPT kiểm tra ứng viên sản phẩm thống nhất trên exact integration HEAD và CI `app-validation.yml`)

---

## 1. Các hạng mục đã hội tụ & hoàn thiện (A0–A8)

1. **A0 — Hội tụ Git bảo toàn lịch sử:**
   - Merge PR #38 (`1119b211af8b4e035f18a0a665ee32043475ba7d`) vào `feat/p507-product-ui-integration` bằng merge commit thông thường (`--no-ff`), giữ toàn bộ thiết kế UI đã duyệt và giải quyết conflict có căn cứ tại `Visitor.tsx`, `docs/ROADMAP.md`, `docs/PROJECT_STATUS.md`.
2. **A1 — Giao diện R5-only:**
   - Loại bỏ revision selector R4/R5, R4 default/fallback, nhãn/kích thước R4 (`6,90 × 9,315 m`), chia chế độ 121/29 và duplicate loader `loadFrozenP507`/`Navigation` khỏi product UI (`HomePage.tsx`, `SpacesPage.tsx`, `ViewerPage.tsx`, `AdminPage.tsx`, `P507Stage.tsx`, `stageShared.tsx`, `Visitor.tsx`).
   - Tham số `?revision=r4` hoặc `?revision=r5` nếu có trên URL không còn đổi asset; chỉ phục vụ duy nhất gói R5 Compact đã kiểm SHA-256.
   - Giữ `AIRC-R02` và `AIRC-R03` ở trạng thái locked placeholder (`Chưa khảo sát`).
3. **A2 — Digital Twin mapping authoritative 150 ID (khắc phục A01/A02):**
   - `catalogMetadata.ts` và `mappingAdapter.ts` đọc trực tiếp bộ 150 ID từ `docs/m6/p507-r5-room-package.json` kết hợp `apps/web/src/app/p507-r5-mapping.json` và `p507-mapping.json`.
   - Khớp strictly theo UUID chuẩn; loại bỏ hoàn toàn logic suy luận logical ID từ `metadata.label` hay `name`.
   - Reject khi sai UUID, `room_id`, `type`, `metadata.description` (revision/evidence_ref), `source_kind` (`synthetic`), trùng lặp hoặc thiếu hàng (ví dụ DB chỉ có 121 ID R4).
   - Không bao giờ trả/hiển thị `verified_mapped` khi Catalog chưa được kiểm chứng; phân biệt rõ `unavailable`, `stale`, `unseeded`, và `invalid_mapping`.
4. **A3 — Admin integration:**
   - Giữ nguyên auth scrypt/cookie, CSRF, CAS (`expected_version` / 409), dirty-draft recovery và audit history.
   - Sửa `adminFetchPublicStates` và `adminProbeVisitorStatus` trong `apps/web/src/api/admin.ts`, `AdminStatesTab.tsx`, `AdminSessionsTab.tsx`, `AdminPage.tsx` để không nuốt lỗi HTTP/network thành empty public state (`Chưa công bố`) hay `VISITOR_SYNTHETIC_ENABLED=false`.
   - Bổ sung trạng thái loading / error / stale / freshness timestamp và nút làm mới kênh công khai/Admin; giữ nút publish (`publish-contract-blocked`) bị khóa khi chưa có contract được duyệt.
5. **A4 — Visitor / Feedback UI:**
   - `p507SessionAdapter.ts` kiểm tra capability tường minh, loại bỏ suy đoán theo prefix `P507-`; giữ P507 tracking và `VisitorFeedback` ở trạng thái `BLOCKED` (`disabled` + `aria-disabled="true"`) khi backend/policy/handler chưa được phê duyệt và triển khai.
6. **A5 — Shared runtime & route thống nhất:**
   - `P507Stage.tsx` và `Visitor.tsx` dùng chung `stageShared.tsx`, `loadR5`, `ChairRoom`, `Desktop`, `Immersive`, `runtime.ts` (không có runtime 3D thứ hai).
   - Route sản phẩm chính: `/`, `/spaces`, `/visit/p507`, `/admin`; route kỹ thuật cũ (`?mode=*`) không đưa vào điều hướng chính.
   - Bảo toàn camera khi chọn đối tượng (không reset góc nhìn khi click danh sách hay raycast), kiểm collision, 34 ghế, mobile touch, AR/VR lifecycle, fallback 404/WebGL off, context loss recovery và cleanup.
7. **A6 — UI/UX & Accessibility:**
   - Kiểm 4 viewports (`1440×900`, `1280×720`, `768×1024`, `390×844`), bàn phím (`Tab`, `Arrow`, `Home/End`, `Escape`), focus trap, `prefers-reduced-motion`, ẩn nút walk/enter-XR thừa khi `xr.active` để HUD không che nội dung WebXR, và lưu raw violations `axe-core` theo từng mức (`critical`, `serious`, `moderate`, `minor`).
8. **A7 & A8 — Real E2E, CI & Evidence:**
   - `product-ui-real-e2e.mjs` tạo PostgreSQL cluster disposable với thư mục duy nhất mỗi lượt kèm marker xác minh ownership trước khi dọn; kiểm `unseeded` -> từ chối `121-ID R4` -> onboard `150-ID R5` -> Auth/CSRF -> Catalog CRUD/Archive -> 3 loại state -> 409 dirty-draft -> History -> Private/Public isolation -> `p507_cli` observation (kể cả đối tượng mới R5 `P507-COMPUTER-03`, `P507-POSTER-01`) -> WS -> Viewer -> Visitor M4 CSV/JSON strict oracle -> session expiry/outage/recovery -> feature gates.
   - Cập nhật `.github/workflows/app-validation.yml` để kích hoạt `web` + `api` jobs trên push của nhánh `feat/p507-product-ui-integration` (và `pull_request` `head_ref`), bảo đảm GitHub Actions chạy trực tiếp trên exact integration HEAD của PR #35 (không mượn CI của PR #38).

---

## 2. Ranh giới kiểm chứng & Known Blockers

- **REAL E2E:** FastAPI, PostgreSQL 18 disposable, Alembic, `p507_cli` 150-ID R5 onboarding, WebSocket v2, R5 Compact GLB, Chrome desktop/mobile emulation.
- **EMULATOR / SOFTWARE RENDERER:** IWER `2.8.0` kiểm vòng đời WebXR; SwiftShader software GPU baseline khi headless (không đại diện hiệu năng GPU/kính thật).
- **NOT TESTED / BLOCKED:**
  - Thiết bị AR/VR vật lý: Galaxy A17 5G (#4) và kính VR (#5).
  - Dữ liệu thực địa AIRC, quyền sử dụng/công bố (#1–#3) và phê duyệt visual R5 từ chủ dự án (`OWNER_VISUAL_APPROVAL=PENDING`).
  - Hợp đồng publish Admin → Public Viewer, bảng/route `VisitorFeedback`, và chính sách Visitor P507 v2 (`VISITOR-POLICY`).
  - Private R4 vault Actions CI (#22).

Bằng chứng raw logs, JUnit XML, JSON reports, screenshots desktop/mobile, `contact-sheet.png`, raw `axe-core`, GPU frame timing và API/WS evidence của exact HEAD được đóng gói trong `.local/` (gitignored).
