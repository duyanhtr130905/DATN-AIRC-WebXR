# P507 Product UI Integration — Handoff & Dependency Proposal

- **Branch:** `feat/p507-product-ui-integration`
- **Base / R5 Baseline:** `ae126f2ca04d0d461c864c6454380fb9e4e1e589` ([Draft PR #34](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/34))
- **Source Design System:** `DATN-UI-LAB` V2 (`DATN-UI-LAB-handoff-v2.zip`, SHA-256 `E7A748930C8BD064292397BD2F3C923EA635A0C11A2FA9D4A1751174AEEC4255`)
- **Decision Log:** [ADR / Scope Decision 0003](../decisions/0003-p507-product-ui-integration-scope.md)
- **Status:** `IN_REVIEW` (Technical UI integration in isolated worktree; parallel PostgreSQL & physical WebXR headset checks are `NOT RUN`)

---

## 1. Kiến trúc route & ranh giới DEV / Production

| Route / Entrypoint | Phục vụ trong DEV (`vite dev`) | Phục vụ trong Production build (`dist/`) | Nguồn dữ liệu / Ghi chú |
| --- | --- | --- | --- |
| `/` | `HomePage` | `LiveApp` (giữ hành vi hiện có) | Catalog API thật nếu bật, fallback an toàn `Chỉ 3D cục bộ` |
| `/spaces` | `SpacesPage` | `SpacesPage` | P507 khả dụng (`6.90 × 9.315 × 3.50 m` R4 / `7.26 × 10.76 × 3.50 m` R5 Proposal); Phòng #2 & #3 khóa trung thực (`Chưa khảo sát`) |
| `/visit/p507` | `ViewerPage` (`?revision=r4\|r5`) | Không đóng gói asset cục bộ (route `/admin` & `/visit/p507` giữ `import.meta.env.DEV && loopback`) | Dùng lại `loadFrozenP507`, `loadR5`, `Desktop`, `Immersive`, `ChairRoom`, `useP507Session`, `useP507DigitalTwin` |
| `/admin` | `AdminPage` (`loopback` DEV) | Bị chặn (không bundle Admin private vào build công khai) | API thật `/api/v1/admin/*` + WebSocket `/ws/v1/admin/p507` |
| `?mode=offline\|live\|p507\|p507-visit\|admin` | Giữ nguyên 100% route kỹ thuật cũ | `?mode=offline\|live` giữ nguyên | Đảm bảo zero regression cho test suite của M0–M5 & R5 |

## 2. Đề xuất ánh xạ 29 Logical ID mới của R5 Compact (Chưa có UUID trong Catalog)

Mapping hiện hành (`apps/web/src/app/p507-mapping.json`, revision `p507-r4-synthetic-v1`) chỉ ánh xạ **121 logical ID** từ bản R4. R5 Compact bổ sung **29 logical ID** vật thể mới (`experiments/p507-r5/props.py`). Frontend tuyệt đối **không** tự sinh UUID production hay gán nhầm trạng thái; tại Viewer và Inspector, 29 ID này được gắn nhãn `R5 Proposal` + `Chưa ánh xạ Catalog`.

Đề xuất cho task tích hợp dữ liệu / migration Catalog tiếp theo (sau khi PR #34 R5 được nghiệm thu và merge):

| Nhóm Logical ID | Số lượng | Logical IDs trong R5 GLB | Trạng thái hiện tại | Đề xuất phân loại Catalog tiếp theo |
| --- | ---: | --- | --- | --- |
| Máy tính để bàn | 6 | `P507-COMPUTER-01` .. `P507-COMPUTER-06` | `Chưa ánh xạ` | `equipment` · `Equipment / Computing` · `MODELED` |
| Máy in | 1 | `P507-PRINTER-01` | `Chưa ánh xạ` | `equipment` · `Equipment / Computing` · `MODELED` |
| Bộ ấm chén | 1 | `P507-TEA-SET-01` | `Chưa ánh xạ` | `furniture` · `Pantry / Surface` · `MODELED` |
| Chậu lan | 1 | `P507-ORCHID-01` | `Chưa ánh xạ` | `exhibit` · `Decor` · `MODELED` |
| Tranh / Poster tường | 5 | `P507-POSTER-01` .. `P507-POSTER-05` | `Chưa ánh xạ` | `exhibit` · `Wall Art` · `MODELED` |
| Đồng hồ treo tường | 1 | `P507-CLOCK-01` | `Chưa ánh xạ` | `equipment` · `Facility` · `MODELED` |
| Máy pha cà phê | 1 | `P507-COFFEE-MAKER-01` | `Chưa ánh xạ` | `equipment` · `Pantry` · `MODELED` |
| Bình xịt | 1 | `P507-SPRAY-BOTTLE-01` | `Chưa ánh xạ` | `furniture` · `Utility Shelf` · `MODELED` |
| Hộp / Giỏ / Đồ trên kệ | 8 | `P507-SHELF-CANISTER-01`, `P507-SHELF-BASKET-01`, `P507-SHELF-DISHES-01`, `P507-SHELF-BOX-01`, `P507-SHELF-DETERGENT-01`, `P507-SHELF-DETERGENT-02`, `P507-SHELF-UTENSILS-01`, `P507-SHELF-BOTTLE-01` | `Chưa ánh xạ` | `furniture` · `Utility Shelf` · `MODELED` |
| Bình nước | 4 | `P507-WATER-JUG-01` .. `P507-WATER-JUG-04` | `Chưa ánh xạ` | `furniture` · `Hydration` · `MODELED` |

Tổng cộng: **121** ID đã ánh xạ (`p507-r4-synthetic-v1`) + **29** ID mới đề xuất R5 = **150** placed IDs trong R5 Compact (cùng 2 ghế lịch sử `P507-CHAIR-C-09`, `P507-CHAIR-C-10` ở trạng thái unplaced trong R4).

## 3. Khoảng trống Backend / Governance được giữ trung thực trên UI

Không có API giả hay mock fallback được nhúng vào runtime ứng dụng:

1. **Hỏi đáp & Phản hồi khách tham quan (`VisitorFeedback`):** `apps/api/app/modules/visitor.py` và `admin_catalog.py` chưa có endpoint `POST /visitor/feedback` hoặc `GET/PATCH /admin/feedback`. Tab `Hỏi & Phản hồi` trong `ViewerPage` và `Câu hỏi & Phản hồi` trong `AdminPage` hiển thị ranh giới kỹ thuật rõ ràng và chỉ cho phép tương tác phiên M4 thật trong scope `VISITOR_SYNTHETIC_ENABLED`.
2. **Ghi phiên tham quan cho P507 ngoài scope synthetic DEV:** Mặc định chỉ bật khi cấu hình backend cho phép `synthetic_local` đã duyệt; UI luôn yêu cầu opt-in tường minh của người dùng, không tự đánh dấu đồng ý.
3. **Sửa thuộc tính Phòng & Xem từng sự kiện trong chi tiết phiên:** `GET /api/v1/admin/visitor-reports` trả về tổng hợp theo phiên (`session_id`, `outcome`, `total_events`, `interaction_count`, `feedback_submitted`, `survey_submitted`...), chưa có endpoint `GET /visitor-reports/{session_id}/events` hay `PUT /p507/rooms/{id}`. Panel chi tiết phiên và danh mục phòng hiển thị trung thực các trường hiện có từ backend.
4. **Phòng nghiên cứu #2 & #3 (MT1-01):** Chưa có survey thật nên bị khóa trên `/spaces` và hiển thị trung thực trong tab `Danh mục phòng` của `/admin`.

## 4. Hướng dẫn kiểm tra cục bộ

- Build & Typecheck: `npm run build --prefix apps/web`
- Unit test (bao gồm `tests/product-ui.test.ts`): `npm test --prefix apps/web`
- E2E Product UI + `axe-core` + 4 viewports (dùng GLB R4/R5 thật trong `.local/` và kiểm tra hợp đồng API/WS Admin):
  ```powershell
  $env:API_PYTHON="<path-to-api-venv>\python.exe"
  $env:CHROME_BIN="C:\Program Files\Google\Chrome\Application\chrome.exe"
  node apps/web/tests/product-ui-browser.mjs
  ```
- Bằng chứng ảnh chụp & JSON report được lưu cục bộ tại `.local/ui-integration/` (gitignored để tuân thủ kiểm tra PNG của `tools/verify_repository.py`).
