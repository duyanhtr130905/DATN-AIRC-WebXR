# D07 — Thiết kế UI/UX và tương tác

**Phiên bản 1.2 · 02/12/2026 · Tích hợp qua PR #39** · [Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

## AS-IS — Sitemap và layout Antigravity

| Route | Bố cục và mục tiêu | Trạng thái |
| --- | --- | --- |
| / | AppShell, điều hướng và lối vào giới thiệu/duyệt không gian | Home product trên local product và DEV. Foundation mặc định có đường live riêng theo App. |
| /spaces | Danh mục không gian, CTA P507 và hai vị trí chưa khảo sát | P507 truy cập được. Placeholder khóa và nêu lý do. |
| /visit/:roomSlug | Thanh trạng thái, viewport, danh sách tìm/chọn vật thể và inspector | Viewer dùng chung cho Room Package synthetic đã kích hoạt. P507 dùng adapter R5 cho ghế và WebXR. TESTROOM dùng Web3D để kiểm kỹ thuật. Asset và Catalog có trạng thái riêng. Tab Phiên và Câu hỏi/Đánh giá lấy capability từ Room Context. |
| /admin | Login hoặc Admin shell với tổng quan, Catalog, state/history, phiên M4, Questions, Feedback và báo cáo sản phẩm | Có phân trang, lọc ngày/phòng, status, chi tiết phiên, tổng hợp và xuất dữ liệu khi được bật. |
| Route lạ | Hướng dẫn quay về Home hoặc Spaces | Phục hồi điều hướng bằng link chuẩn. |

Điều hướng desktop từ header, menu responsive, pane Viewer và drawer ở màn hẹp. Trang giữ URL khi chuyển item hoặc dùng phím điều hướng browser. Bố cục Viewer sử dụng canvas cùng inspector, panel chuyển vị trí khi căn theo viewport. Không gian AR tabletop có indicator hit-test và trạng thái khả dụng; VR dùng controller. Lỗi capability, asset và mất kết nối có đường trở về cảnh web hoặc danh sách. [UI shell](../../apps/web/src/components/AppShell.tsx) · [Viewer](../../apps/web/src/pages/ViewerPage.tsx) · [Admin](../../apps/web/src/pages/AdminPage.tsx) · [Sitemap và layout](../design/DIAGRAMS.md).

### Screen catalog

Các mục con Viewer và Admin dùng cùng route với màn hình chính. Mã màn hình dùng để tra thiết kế và test.

| Màn hình | Actor và đường vào/ra | Hành vi chính, phụ thuộc và trạng thái |
| --- | --- | --- |
| UI-01 Home | Khách, /, đến Spaces | AppShell, CTA và văn bản định hướng. Header co gọn và hỗ trợ keyboard. UC-01. |
| UI-02 Spaces | Khách, /spaces, mở P507 hoặc quay lại Home | Cards, Catalog summary và camera route. Loading, chưa seed, lỗi mapping và hai vị trí khóa được phân biệt. UC-01/05. |
| UI-03 Viewer | Khách, /visit/p507, về Spaces | Toolbar, canvas, list và mode theo capability. Asset lỗi giữ list. Catalog stale giữ cảnh local. UC-02/06/07. |
| UI-04 Inspector | Khách, chọn từ list/raycast rồi đóng hoặc đổi vật | Dữ liệu logical ID, mapping, provenance, age và phần thông tin. Đổi vật giữ pose. UI báo invalid/stale theo nguồn. UC-03/05. |
| UI-05 Viewer mobile | Khách, cùng route, chọn drawer | Bố cục dọc theo viewport. Tap chọn và điều hướng touch. Drawer trả focus khi đóng; availability phụ thuộc thiết bị. UC-02/03/06. |
| UI-06 Admin Login | Operator, /admin khi chưa có session | Nhãn form, trạng thái request, lỗi auth và unavailable khi backend tắt. Logout/expiry quay về login. UC-08. |
| UI-07 Admin Overview | Operator đã xác thực | Tổng quan snapshot, tab, trạng thái stale/refresh. WS private chỉ báo invalidation. UC-08/12. |
| UI-08 Catalog | Operator, tab Catalog | Tạo/sửa/archive có xác nhận. Conflict giữ draft, origin/CSRF áp cho ghi. UC-09. |
| UI-09 State/History | Operator, tab trạng thái | Chọn đối tượng/loại, nhập private, xem history và dữ liệu public riêng. CAS và lỗi đọc có thông báo. UC-10/11/12. |
| UI-10 Reporting | Operator, tab báo cáo, cả gate active | Lọc UTC, bảng và export. Empty, lỗi, vượt giới hạn và disabled thể hiện riêng. UC-18. |
| UI-11 Unavailable | Khách/Operator, lỗi route, asset hoặc API | Lối quay về route hợp lệ, retry và list khi canvas lỗi. Tooltip hoặc thông báo đi kèm trạng thái. UC-07/12. |

Ảnh Viewer lịch sử dùng local preview, viewport 1280 × 800 và mô hình R5 synthetic ở trạng thái Web3D local khi Catalog/State API không khả dụng. Capture thuộc review base `429dd87`. Bản chụp nằm trong gói bổ sung cùng report. Contact sheet `broad-a3a6e0a/product-browser/contact-sheet.png` trong gói tái cấu trúc ghi màn hình AS-IS ở checkpoint broad; truy viewport và trạng thái từng ảnh qua report browser cùng thư mục. Bố cục và trạng thái đề xuất theo Visitor policy.

### Ảnh chụp kiểm thử Windows

Bản xuất kèm ảnh Chrome local preview của P507, TESTROOM và Admin Analytics. Manifest ghi checkpoint ảnh, kích thước và SHA-256. Dữ liệu trên ảnh là synthetic. Mobile kiểm ở viewport mô phỏng của Chrome.

## Design System

Kịch bản preview có capture Home, Spaces, Viewer và các panel Viewer/Admin của Visitor, Questions, Feedback và Analytics. Report browser ghi source HEAD, profile, viewport và điều kiện dữ liệu synthetic. Các ảnh xuất trong thư mục evidence của lượt chạy preview.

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

Viewer khôi phục phiên theo cookie và trạng thái đã commit. Metadata chờ lưu ID và context. Questions/Feedback giữ nội dung chưa gửi và raw proof trong bộ nhớ trang, chỉ ghi ID/context an toàn trên trình duyệt. Khi reload, đọc trạng thái theo cookie xóa. Sau reload trước prepare, Visitor dùng lại attempt ID cũ và chỉ thử prepare khi máy chủ chưa xác thực được lần bắt đầu. Nếu chưa thể xác nhận, khách có thể chủ động bỏ theo dõi lần bắt đầu hoặc lượt gửi trên máy này. Questions/Feedback chỉ hiện gửi lại khi quyền gửi còn hiệu lực. Dữ liệu thao tác chưa ghi có thể được xóa riêng trên trình duyệt; quyền ghi phiên hiện tại độc lập với kết quả xóa phiên trước. Đối tượng đích hiển thị bằng tên trước khi gửi. Bộ lọc ngày báo cáo Admin kiểm khoảng UTC trước khi gửi.

## TO-BE · đề xuất cần duyệt

Xác nhận khả năng đọc trên nền cảnh GLB động, hỗ trợ mobile thật và thông báo trong XR vật lý. Trước thu thập thật, chốt UI consent/revoke theo policy và quyền báo cáo thực địa.

[Contract Visitor/Feedback](../closure/VISITOR-POLICY.md) · [Protocol field](../closure/FIELD-AND-KPI-PROTOCOL.md)
