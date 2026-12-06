# Vận hành Guest Preview và thử AR trên điện thoại

Guest Preview phục vụ P507 và Catalog/State đọc với dữ liệu tổng hợp. Hồ sơ quyền hiện tại là `BLOCKED_PUBLICATION_RIGHTS`. Chỉ mở đường dẫn từ xa sau khi chủ dự án xác nhận phạm vi được cung cấp.

## 1. Chuẩn bị một lần tại máy vận hành

1. Dùng Python của API và Node đã thiết lập theo [D09](../deployment/D09-OPERATIONS.md). Chạy `npm.cmd run build:guest --prefix apps/web` từ gốc repository.
2. Tạo một cụm PostgreSQL loopback dùng một lần trên cổng riêng, ví dụ 55498, theo thủ tục PostgreSQL riêng trong D09. Chọn tên `airc_test_catalog_` theo sau là 32 ký tự hex, sau đó chạy Alembic với `confirm_catalog_database`. Dùng cụm và role chỉ phục vụ fixture Guest. Giữ URL ở biến môi trường phiên máy chủ; chọn tài khoản chỉ đọc để chạy profile sau khi hoàn tất seed. Giữ cơ sở dữ liệu dành riêng và dừng Guest trước khi thay dữ liệu. Cổng 55497 của launcher local dành riêng cho launcher đó.
3. Chép ba tệp được cấp quyền vào `.local/room-packages/p507/p507-r5-synthetic-v1/`. Lấy `room-package.json` từ descriptor P507 trong `docs/m6`. Dùng đúng manifest và GLB R5 theo [baseline](../decisions/P507-R5-ACTIVE-BASELINE.md). Thư mục và các tệp phải là đường dẫn thật bên trong worktree. Từ `apps/api`, dùng `DATABASE_URL` của cụm disposable đã xác minh để chạy `python -m app.modules.p507_cli --confirm-database <tên-DB> --authorize-synthetic p507-r5-synthetic-v1 --onboard-bundle <thư-mục-bundle> --package-action activate`.
## 2. Khởi chạy và kiểm tra trước mỗi lượt thử

1. Trong terminal máy chủ riêng tại `apps/api`, đặt `AIRC_GUEST_DATABASE_URL` tới cơ sở dữ liệu Guest vừa chuẩn bị. Nếu URL disposable đã được xác minh ở bước chuẩn bị vẫn nằm trong `DATABASE_URL` của terminal này, dùng lại biến đó. Chạy:

   ```powershell
   $env:AIRC_GUEST_DATABASE_URL = $env:DATABASE_URL
   python -m app.guest_preview --enable-guest-preview --origin http://127.0.0.1:4185
   ```

2. Kiểm `http://127.0.0.1:4185/api/ready` trả `status: ready`, Room Context P507 trả `mapping: ready`, và `/visit/p507` dựng cảnh. Cổng loopback phục vụ kiểm tại máy chủ. Chạy bài kiểm Chrome của repository từ gốc bằng `node apps/web/tests/guest-browser.mjs`. Bài kiểm dùng viewport hẹp, touch và phản hồi quyền giả lập.
3. Khi Catalog hoặc Room Context trả 503, kiểm kết nối, đúng database, revision active và mapping. Nếu có dữ liệu ngoài phạm vi, khôi phục fixture đã duyệt rồi kiểm lại. Khi bundle lỗi hash, giữ bản hiện có để đối chiếu và dùng lại bộ tệp được duyệt. Tệp nguồn cần được giữ nguyên.

4. Dừng tiến trình Guest bằng Ctrl+C trong terminal này. Dừng riêng cụm PostgreSQL Guest theo thư mục đã ghi lúc khởi tạo. Launcher local có vòng đời riêng.

## 3. HTTPS sau khi được cấp quyền

- Với nhóm giới hạn, dùng Named Tunnel và Cloudflare Access đã được phê duyệt. Đặt upstream `http://127.0.0.1:4185`; request tới backend cần giữ Host là hostname HTTPS đã cấu hình. Dùng tài khoản, hostname và chính sách Access được cấp cho đợt thử.
- Quick Tunnel chỉ dành cho fixture đã được phép truy cập công khai, trong thời gian ngắn. Chạy `cloudflared tunnel --url http://127.0.0.1:4185` rồi lấy origin HTTPS mà công cụ cấp. URL có thể được chia sẻ ngoài dự kiến, nên cần xác nhận quyền công khai trước khi bắt đầu. Quick Tunnel chỉ là cổng truyền tải. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).
- Dừng bản loopback và khởi động lại Guest trong terminal máy chủ. Thay `<hostname-đã-duyệt>` bằng chính hostname của đợt thử, không kèm dấu gạch chéo cuối.

  ```powershell
  python -m app.guest_preview --enable-guest-preview --origin https://<hostname-đã-duyệt> --confirm-publication
  ```

- Mở endpoint `/api/ready` qua HTTPS, rồi mở P507 bằng trình duyệt có xác thực hợp lệ. Khi kết thúc, dừng Tunnel trước rồi dừng tiến trình Guest. [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/).

## 4. Phiếu thử Galaxy A17 5G

| Bước | Quan sát cần ghi |
| --- | --- |
| Mở URL HTTPS trong Chrome, chọn P507 | Phiên bản Android, Chrome, trạng thái WebXR trên trang, cảnh Web3D đã dựng và phản hồi chạm. |
| Nhấn **Trải nghiệm AR** | Một yêu cầu mở phiên từ lần nhấn. Ghi lời nhắc quyền camera và trạng thái chấp nhận. |
| Hướng camera về mặt bàn, di chuyển nhẹ và chạm | Ghi khả năng nhận diện, đặt mô hình và vị trí đặt quan sát được. Đây là mô hình thu nhỏ để bàn. |
| Quan sát và chọn đối tượng | Ghi mã đối tượng hiển thị và khả năng quan sát. |
| **Thoát XR**, vào lại, rồi thoát từ menu hệ thống | Web3D dùng được sau hai cách thoát. Có thể vào lại. |
| Từ chối quyền, chuyển nền, mất mạng và tải lại | Ghi thời điểm, thao tác, trạng thái thực tế và cách phục hồi. |

Gửi kết quả từng bước, giờ thử, phiên bản phần mềm, tình trạng secure context từ bảng WebXR và mô tả phần bị chặn. Chỉ lưu ảnh giao diện đã bỏ thông tin riêng. Bản Guest không bật tiện ích đo thời gian khung hình dành cho kỹ thuật viên. Dùng quy trình đo/KPI đã duyệt nếu cần đo phần cứng. Nghiệm thu Galaxy và kính VR cần kết quả thực tế của thiết bị tương ứng.
