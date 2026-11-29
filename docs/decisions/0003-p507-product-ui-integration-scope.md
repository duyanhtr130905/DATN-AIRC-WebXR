# Quyết định phạm vi tích hợp Product UI R5-Only từ UI Lab V2 — 29/11/2026

- **Trạng thái:** AUTHORIZED_LIMITED_SCOPE (thực hiện trên worktree/nhánh UI riêng)
- **Nhánh:** `feat/p507-product-ui-integration` (Draft PR #35)
- **Worktree được phép:** `D:\Code\DATN-UI-WORKTREE` (tách biệt hoàn toàn khỏi checkout chính `D:\Code\DATN`)
- **Baseline kỹ thuật hội tụ:** Draft PR #38 (`1119b211af8b4e035f18a0a665ee32043475ba7d`, `feat/p507-single-room-product-completion`) + [Quyết định baseline R5 Compact](P507-R5-ACTIVE-BASELINE.md)
- **Base `main`:** `bd2d0baf4a593e73dfe1c6e8d8a5e74fd45ae3be`
- **Nguồn thiết kế tham chiếu (chỉ đọc):** `D:\Code\DATN-UI-LAB` (`DATN-UI-LAB-handoff-v2.zip`, SHA-256 `E7A748930C8BD064292397BD2F3C923EA635A0C11A2FA9D4A1751174AEEC4255`)

## Phạm vi và ràng buộc

1. **Tích hợp UI sản phẩm R5-only vào `apps/web`:**
   - Giữ nguyên design system, accessibility (`useFocusTrap`, `ConfirmDialog`, `ToastRegion`, `StatusBadge`, `ErrorBoundary`), `AppShell`, các route sản phẩm thống nhất (`/`, `/spaces`, `/visit/p507`, `/admin`) và tương tác đã triển khai.
   - Loại bỏ toàn bộ revision selector R4/R5, R4 default/fallback, nhãn và kích thước R4, tách chế độ 121/29, và mọi loader/runtime trùng lặp. Chỉ dùng R5 Compact (`7,26 × 10,76 × 3,50 m`, 150 ID bố trí, 34 ghế tương tác, 2 UNPLACED lịch sử).
   - Không dựng thêm phòng chưa khảo sát (`AIRC-R02`, `AIRC-R03` giữ locked placeholder theo Issue #1).
2. **Tái sử dụng shared contract và runtime Codex:**
   - Dùng `p507Package.ts`, `p507-r5-room-package.json`, `p507-r5-mapping.json`, `roomAsset.ts`, `p507-r5/load.ts`, `p507-r5/chairs.ts`, `p507-m5/Desktop.tsx`, `Immersive.tsx`, `runtime.ts`, `stageShared.tsx` (dùng chung cho cả `Visitor.tsx` và `P507Stage.tsx`).
   - Đối chiếu Catalog nghiêm ngặt đủ 150 ID theo UUID chuẩn (không suy từ label/name; reject sai UUID, phòng, type, revision, provenance; không hiển thị verified khi Catalog chưa được kiểm chứng; phân biệt `unavailable`, `stale`, `unseeded`, `invalid_mapping`).
   - Giữ nguyên ranh giới Private Admin / Public Viewer, sửa lỗi biến HTTP/network error thành empty public state, bổ sung loading/error/stale/freshness và refresh, giữ nút publish bị khóa khi chưa có contract.
   - Giữ P507 tracking và `VisitorFeedback` ở trạng thái `BLOCKED` cho đến khi backend/policy được duyệt; capability contract tường minh, không suy từ prefix tên object và không mở khóa nút khi thiếu handler/backend.
3. **Không tự nghiệm thu hoặc mở rộng phạm vi:**
   - Không force push, không merge `main`, không tự đóng PR, không chỉnh sửa `D:\Code\DATN`.
   - Mọi kết luận PASS/PARTIAL/FAIL/BLOCKED do ChatGPT/chủ dự án nghiệm thu độc lập trên exact HEAD và CI thực tế.
