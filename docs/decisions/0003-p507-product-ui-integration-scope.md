# Quyết định phạm vi tích hợp Product UI từ UI Lab V2 — 29/11/2026

- **Trạng thái:** AUTHORIZED_LIMITED_SCOPE (thực hiện trên worktree/nhánh UI riêng)
- **Nhánh:** `feat/p507-product-ui-integration`
- **Worktree được phép:** `D:\Code\DATN-UI-WORKTREE` (ngoại lệ root có giới hạn do chủ dự án phê duyệt, tách biệt hoàn toàn khỏi checkout chính `D:\Code\DATN` do Codex sở hữu)
- **Baseline R5 ghim:** `ae126f2ca04d0d461c864c6454380fb9e4e1e589` ([Draft PR #34](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/34))
- **Base `main` tại thời điểm tách nhánh:** `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be`
- **Nguồn thiết kế tham chiếu (chỉ đọc):** `D:\Code\DATN-UI-LAB` (`DATN-UI-LAB-handoff-v2.zip`, SHA-256 `E7A748930C8BD064292397BD2F3C923EA635A0C11A2FA9D4A1751174AEEC4255`)

## Phạm vi và ràng buộc

1. **Chuyển giao có chọn lọc UI Lab V2 vào `apps/web`:**
   - Kế thừa design tokens 3 lớp (`tokens.css`, `base.css`, `components.css`, `pages.css`), font offline (`@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono`), icon `lucide-react`, accessibility hooks/components (`useFocusTrap`, `ConfirmDialog`, `ToastRegion`, `StatusBadge`, `ErrorBoundary`), `AppShell`, trang chủ (`HomePage`), trang chọn không gian (`SpacesPage`), trình xem Web3D (`ViewerPage`), và giao diện quản trị (`AdminPage`).
   - Loại bỏ toàn bộ mock repository (`store.ts`, `fixtures.ts`, `BroadcastChannel`), tài khoản demo hardcode (`operator_demo`), bộ chuyển mạng giả (`simulatedNetworkMode`), exporter giả phía client và scene hộp giả (`SyntheticP507Scene`).
2. **Tái sử dụng runtime và backend hiện có:**
   - Tái sử dụng runtime Web3D/WebXR/Chair/R4/R5 hiện có (`p507-e1`, `p507-r5`, `p507-m5`), không chỉnh sửa Blender/GLB, geometry/collision, shader R5 hoặc sửa file của Codex trừ phần tách presentation tối thiểu.
   - Tái sử dụng Catalog/State/WS v2 (`api/catalog.ts`, `features/realtime/`), M3 Admin auth/scrypt/CSRF/Catalog/State/History/WS (`/api/v1/admin/*`, `/ws/v1/admin/p507`), và M4 Visitor session/reports (`/api/v1/visitor/*`, `/api/v1/admin/visitor-reports*`), giữ nguyên mọi security/DEV/loopback guards và schema/migrations.
   - Các năng lực backend chưa tồn tại (`VisitorFeedback`, ánh xạ Catalog cho 29 logical ID mới của R5, ghi session trên P507, phòng 2 & 3 chưa khảo sát) được hiển thị trung thực trạng thái giới hạn/chưa ánh xạ, không giả lập thành công.
3. **Không tự nghiệm thu hoặc mở rộng phạm vi:**
   - Nhiệm vụ là chuẩn bị tích hợp UI trên nền M3/M4/M5/M6, không phải milestone mới, không sửa KPI, không tự merge hoặc deploy, và không ghi đè trạng thái kiểm chứng R5 trên PR #34.
