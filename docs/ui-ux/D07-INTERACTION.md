# D07 — Thiết kế UI/UX và tương tác

**Phiên bản 1.0 · 2026-11-30 · Baseline kỹ thuật 67411c9 · IN_REVIEW**

## AS-IS — Sitemap và layout Antigravity

| Route | Bố cục và mục tiêu | Trạng thái |
| --- | --- | --- |
| / | AppShell, điều hướng và lối vào giới thiệu/duyệt không gian | Home product trên local product và DEV. Foundation mặc định có đường live riêng theo App. |
| /spaces | Danh mục không gian, CTA P507 và hai vị trí chưa khảo sát | P507 truy cập được. Placeholder khóa và nêu lý do. |
| /visit/p507 | Thanh trạng thái, viewport, danh sách tìm/chọn vật thể và inspector | Asset và Catalog có trạng thái riêng; giữ list khi cảnh hỏng. Inspector thể hiện provenance, age, dữ liệu lỗi/stale, session/QA bị khóa. |
| /admin | Login hoặc Admin shell với tổng quan, Catalog, state/history, phiên/báo cáo và Feedback | Forms có validation, xung đột giữ draft; reports synthetic có điều kiện, Feedback bị khóa. |
| Route lạ | Hướng dẫn quay về Home hoặc Spaces | Phục hồi điều hướng bằng link chuẩn. |

Điều hướng desktop từ header, menu responsive, pane Viewer và drawer ở màn hẹp. Trang giữ URL khi chuyển item hoặc dùng phím điều hướng browser. Bố cục Viewer sử dụng canvas cùng inspector, panel chuyển vị trí khi căn theo viewport. Không gian AR tabletop có indicator hit-test và trạng thái khả dụng; VR dùng controller. Lỗi capability, asset và mất kết nối có đường trở về cảnh web hoặc danh sách. [UI shell](../../apps/web/src/components/AppShell.tsx) · [Viewer](../../apps/web/src/pages/ViewerPage.tsx) · [Admin](../../apps/web/src/pages/AdminPage.tsx) · [Sitemap và layout](../design/DIAGRAMS.md).

## Design System

| Token/domain | Giá trị hoặc component triển khai |
| --- | --- |
| Nền và chữ | Stone 100 #f4f5f2, stone 900 #121c1a, canvas slate 900 #131a1d. |
| Tương tác | Teal 600 #0e5a4f, terracotta 600 #a5430f cho focus, semantic ok/warn/danger/info có màu nền, viền và chữ. |
| Typography | Be Vietnam Pro 400/500/600/700, JetBrains Mono 400/600 cho định danh và số liệu. |
| Space | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px; button 36/42/48 px; header 64 px. |
| Breakpoints | Bộ breakpoint trang 1120, 1040, 960, 900, 820, 767 px, navigation component 860 px, style nền 760 px. |
| Components | AppShell, StatusBadge, ConfirmDialog, ToastRegion, ErrorBoundary, VisitorSessionPanel, VisitorFeedbackPanel. |

[Tokens](../../apps/web/src/styles/tokens.css) · [Page layout](../../apps/web/src/styles/pages.css) · [Component styles](../../apps/web/src/styles/components.css).

## Tương tác và accessibility

- Skip link, focus-visible và label giúp điều hướng bàn phím. Overlay dùng focus trap và trả focus cho trigger. ConfirmDialog xác nhận thao tác archive. Reduced motion bỏ chuyển động không thiết yếu.
- Viewer lấy focus ở canvas trước WASD và có list cho keyboard; tránh giữ canvas focus khi mở drawer. Xử lý pointer thô trên màn hình mobile và cung cấp tiêu đề/nhãn tiêu điểm khi chọn vật.
- Loading, empty, unavailable, stale và mapping invalid có tín hiệu riêng. Retry, focus và aria-live kiểm trong browser với viewport desktop/mobile. Axe bắt vi phạm tự động, các node incomplete còn cần đánh giá context và nền thực tế.
- Admin dùng đăng nhập, menu tab và thông báo lỗi tại form. Khi realtime báo xung đột, người dùng quyết định nạp bản mới hoặc giữ draft. Export hiển thị phạm vi synthetic. [Test Browser](../../apps/web/tests/product-ui-browser.mjs) · [D08](../testing/D08-TEST-RTM.md)

## TO-BE · đề xuất cần duyệt

Xác nhận khả năng đọc trên nền cảnh GLB động, hỗ trợ mobile thật, thời lượng thao tác và các thông báo trong XR vật lý. Sau policy, chốt UI consent/revoke, Feedback không thu thập định danh ngoài scope và hình thức báo cáo được phép. Giữ screenshot hiện hành từ đúng HEAD trong evidence và đánh dấu hình đề xuất nếu bổ sung.

[Contract Visitor/Feedback](../closure/VISITOR-POLICY.md) · [Protocol field](../closure/FIELD-AND-KPI-PROTOCOL.md)
