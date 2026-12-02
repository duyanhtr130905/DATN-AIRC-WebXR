# D09 — Triển khai, sử dụng và vận hành

**Phiên bản 1.4 · 03/12/2026 · IN_REVIEW**

## Hệ thống và điều kiện cài đặt

Hướng dẫn này dành cho người chuẩn bị bản trình diễn P507 trên Windows, khách tham quan và quản trị viên. Ứng dụng chạy trên máy cục bộ. Cần Python 3.13, Node.js 22.12 đến hết nhánh 22, PostgreSQL 18 và trình duyệt có WebGL. Người vận hành cần có bộ tệp mô hình đã được cấp quyền sử dụng. Các tác vụ của mỗi vai trò được trình bày theo thứ tự sử dụng.

## Cài đặt lần đầu

1. Mở PowerShell ở thư mục dự án. Thiết lập môi trường Python của API tại `.local/api-venv` theo [hướng dẫn phụ thuộc](../../apps/api/README.md#cài-và-kiểm-thử).
2. Cài các phụ thuộc giao diện bằng `npm.cmd ci --ignore-scripts --no-fund --prefix apps/web`.
3. Đặt `P507_R5_PROPOSAL.glb` và `asset-manifest.json` đã được cấp quyền vào `.local/p507-r5/served`. Giữ nguyên tên tệp.
4. Chuẩn bị PostgreSQL 18. Nếu dùng bộ cài ngoài vị trí chuẩn và ngoài PATH, đặt `PG_BIN_DIR` tới thư mục chứa các lệnh PostgreSQL trước khi chạy.

## Khởi chạy Windows bằng launcher

1. Trong PowerShell ở thư mục dự án, chạy `python tools/airc_demo.py start`.
2. Chờ trình duyệt mở [trang chủ cục bộ](http://127.0.0.1:4173/). Nếu trình duyệt đã đóng, có thể mở lại địa chỉ này trong khi ứng dụng còn chạy.
3. Từ trang chủ, chọn **Không gian**. Khi P507 hiện nút mở mô hình, bản trình diễn đã sẵn sàng để tham quan.
4. Khi dùng xong, chạy `python tools/airc_demo.py stop` từ thư mục dự án. Dữ liệu trình diễn vẫn được giữ để dùng lại.

Nếu cần tài khoản quản trị, giữ ứng dụng đang chạy và dùng `python tools/airc_demo.py admin`. Nhập mật khẩu riêng dài 14–256 ký tự tại lời nhắc. Tên mặc định là `demo_operator`. Thêm `--username` khi cần tên khác. Địa chỉ quản trị nằm tại [Quản trị](http://127.0.0.1:4173/admin).

## Hướng dẫn khách tham quan

### Mở phòng và xem đối tượng

1. Từ thanh điều hướng, chọn **Không gian**.
2. Trên thẻ P507, chọn **Mở không gian 3D**. Trang tham quan hiển thị mô hình và danh mục đối tượng.
3. Chọn một đồ vật trong cảnh hoặc trong **Danh mục**. Phần **Thông tin** hiện tên, nguồn và tình trạng nếu có.
4. Dùng các nút **Tiến**, **Lùi**, **Xoay trái** hoặc **Xoay phải**. Chọn **Đặt lại** để trở về góc nhìn ban đầu. Để quay về danh mục phòng, chọn **Không gian** ở đầu trang.

<!-- publication:photo 02-spaces.png -->

<!-- publication:photo 03-viewer.png -->

### Ghi phiên, gửi câu hỏi và đánh giá

1. Khi chức năng ghi được bật, mở tab **Phiên** và đọc phần đồng thuận. Nếu muốn ghi, chọn đồng ý rồi bấm **Bắt đầu ghi phiên**. Trang báo khi đã bắt đầu.
2. Chọn **Kết thúc phiên** khi xong. Có thể tiếp tục tham quan sau khi kết thúc.
3. Để gửi nội dung, mở **Hỏi & Phản hồi** và chọn **Câu hỏi** hoặc **Đánh giá**. Kiểm tra phạm vi nhận, điền nội dung hoặc mức đánh giá, rồi đồng ý cho lượt gửi đó.
4. Chọn **Gửi câu hỏi** hoặc **Gửi đánh giá**. Chờ thông báo đã ghi nhận trước khi rời. Nếu thao tác chưa được xác nhận, đọc hướng dẫn trên bảng trước khi gửi lại.

<!-- publication:photo 06-questions.png -->

### Dùng chế độ nhập vai

Khi trình duyệt bật **Vào AR** hoặc **Vào VR**, chọn chế độ và cấp quyền nếu được hỏi. Trong AR, hướng thiết bị để tìm bề mặt đặt mô hình. Trong VR, sử dụng bộ điều khiển của phiên. Khi thoát, trang trở về chế độ web. Nếu nút bị vô hiệu hóa, tiếp tục bằng cảnh Web3D hoặc danh mục.

## Hướng dẫn quản trị viên

1. Chọn **Quản trị** và đăng nhập bằng tài khoản cục bộ đã được tạo.
2. Chọn **Quản lý đối tượng** để tìm hoặc bảo trì một hồ sơ. Kiểm tên và phiên bản bản ghi trước khi thay đổi. Khi có xung đột, đọc bản mới trước khi áp lại nháp.
3. Chọn **Trạng thái & Lịch** để ghi lịch phòng hoặc tình trạng. Chọn đối tượng và loại trạng thái, nhập nguồn và thời điểm, rồi dùng nút lưu phù hợp với biểu mẫu. Mở **Lịch sử thay đổi** để đối chiếu thao tác đã ghi.
4. Chọn **Câu hỏi & Phản hồi** để đọc lượt gửi và xử lý câu hỏi theo quyền. Chọn **Phân tích sản phẩm** để lọc phạm vi ngày và phòng. Dùng chức năng xuất nếu tài khoản và môi trường cho phép.
5. Chọn **Đăng xuất** khi hoàn tất.

<!-- publication:photo 09-admin-state.png -->

<!-- publication:photo 11-admin-analytics.png -->

## Lỗi thường gặp và cách xử lý

| Hiện tượng | Cách xử lý |
| --- | --- |
| Trang trình diễn không mở | Kiểm tra bản trình diễn đã khởi động. Đọc thông báo launcher nếu thiếu tệp hoặc một cổng đang được dùng. |
| Mô hình không tải | Dùng danh mục để xem đối tượng. Chọn thử tải lại khi tệp đã sẵn sàng hoặc báo người vận hành kiểm tra bộ mô hình. |
| Thông tin có cảnh báo cũ | Chờ trang kết nối lại hoặc yêu cầu làm mới. Kiểm nguồn và thời điểm trước khi sử dụng số liệu. |
| Mất phiên quản trị | Đăng nhập lại. Với thông báo xung đột, đối chiếu bản mới trước khi áp thay đổi. |
| Tùy chọn AR hoặc VR đang tắt | Dùng Web3D. Khả năng nhập vai phụ thuộc thiết bị, trình duyệt và quyền truy cập. |

## Vận hành, sao lưu và phục hồi

Launcher lưu dữ liệu và nhật ký trình diễn trong `.local/airc-demo`. Giữ cấu hình và dữ liệu của cùng phiên cài đặt. Windows bảo vệ bí mật kết nối theo tài khoản đã tạo. Khi cần xem lỗi, kiểm tra `launcher.log`, `frontend.log` và `postgres.log`. Các cổng mặc định 4173, 8000 và 55497 chỉ lắng nghe trên địa chỉ cục bộ.

1. Xác nhận đúng cụm và tên cơ sở dữ liệu trước khi sao lưu.
2. Lưu bản sao ở nơi có quyền phù hợp. Không đưa bản sao dữ liệu hoặc thông tin đăng nhập vào kho mã và hồ sơ chia sẻ.
3. Phục hồi thử trên cơ sở dữ liệu riêng. Kiểm phiên bản lược đồ, danh mục, lịch sử và báo cáo trước khi dùng lại.
4. Với mô hình, dùng bộ tệp và tệp mô tả đúng phiên bản. Đối chiếu định danh và tính toàn vẹn trước khi bật lại trang.

## Phụ lục kỹ thuật

Phần dưới hỗ trợ người tiếp quản chạy riêng từng dịch vụ, kiểm cơ sở dữ liệu và phục hồi. Luồng cài đặt và sử dụng thông thường nằm ở các chương trước.

### Chạy P507 R5 Compact thủ công trên Windows

Dùng thư mục dự án, Node 22.12–22.x, Python 3.13, Chrome, Vite và PostgreSQL 18. Chuẩn bị môi trường Python theo [runbook API](../../apps/api/README.md). Chạy với bundle R5 owner-local đã được cấp quyền.

### Phụ thuộc và kiểm bundle

```powershell
Set-Location D:\Code\DATN
npm.cmd ci --ignore-scripts --no-fund --prefix apps/web
if ($LASTEXITCODE) { throw 'Khong cai duoc frontend dependencies' }
$demoPython = (Resolve-Path .local/api-venv/Scripts/python.exe).Path
$r5Bundle = (Resolve-Path .local/p507-r5/served).Path
& $demoPython tools/room_packages/registry.py --room docs/m6/p507-r5-room-package.json $r5Bundle
if ($LASTEXITCODE) { throw 'R5 package verification failed' }
```

### PostgreSQL riêng và migration

Dùng PostgreSQL 18 dành riêng cho demo. Chọn cổng trống, chỉ bind 127.0.0.1, và xác minh đúng cụm PostgreSQL trước khi tạo database. Nếu cần tạo cụm mới, dùng `initdb -D <thư-mục-mới> -U airc_demo -A scram-sha-256 -W`, rồi `pg_ctl -D <thư-mục-mới> -l <log-riêng> -o "-h 127.0.0.1 -p 55497" -w start`. Ghi lại thư mục để dừng đúng tiến trình. Nhập mật khẩu demo tại prompt. Ví dụ dưới dùng `createdb` của cụm demo trên cổng 55497 và role `airc_demo`. `createdb` phải thành công trước migration hoặc seed.

```powershell
Set-Location D:\Code\DATN
$demoDb = 'airc_test_catalog_' + [Guid]::NewGuid().ToString('N')
createdb -h 127.0.0.1 -p 55497 -U airc_demo -W $demoDb
if ($LASTEXITCODE -ne 0) { throw 'Chưa tạo được database demo mới' }
$demoSecret = Read-Host 'Mật khẩu PostgreSQL demo' -AsSecureString
$demoEncoded = [Uri]::EscapeDataString([PSCredential]::new('airc_demo', $demoSecret).GetNetworkCredential().Password)
$env:DATABASE_URL = "postgresql+psycopg://airc_demo:${demoEncoded}@127.0.0.1:55497/$demoDb"
Remove-Variable demoSecret,demoEncoded
$env:ADMIN_ORIGIN = 'http://127.0.0.1:5173'
$env:CORS_ORIGINS = $env:ADMIN_ORIGIN
$env:VISITOR_SYNTHETIC_ENABLED = 'true'
$env:ADMIN_ENABLED = 'true'
$env:ROOM_PACKAGES_LOCAL_ENABLED = 'true'
$env:REALTIME_DISPATCHER_ENABLED = 'true'
$demoPython = (Resolve-Path .local/api-venv/Scripts/python.exe).Path
Set-Location apps/api
& $demoPython -m alembic -x "confirm_catalog_database=$demoDb" upgrade head
if ($LASTEXITCODE -ne 0) { throw 'Migration demo thất bại' }
```

### Đăng ký gói phòng và khởi động API

```powershell
& $demoPython -m app.modules.p507_cli --confirm-database $demoDb --authorize-synthetic p507-r5-synthetic-v1 --onboard-bundle $r5Bundle --package-action activate
if ($LASTEXITCODE) { throw 'R5 Catalog onboarding failed' }
# Chạy bootstrap nếu trình diễn Admin, nhập mật khẩu tại prompt.
& $demoPython -m app.modules.admin_bootstrap --confirm-database $demoDb --username demo_operator
& $demoPython -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Receipt sau commit ghi `matched: 150` và `package_active: true`. Với database demo cũ có 121 ID, áp dụng migration 0008 trên database disposable rồi chạy onboarding. Transaction bổ sung ID thiếu và ghi projection. Mặc định CLI chỉ register. Dùng `--package-action retire` cùng descriptor để rút revision khỏi Room Context và giữ lịch sử. Viewer cục bộ còn có thể mở bundle R5 đã cài qua adapter riêng.

### Khởi động giao diện và kiểm tra sẵn sàng

Trong PowerShell riêng, chỉ proxy tới backend loopback đã khởi động.

```powershell
Set-Location D:\Code\DATN\apps\web
$env:API_PROXY_TARGET = 'http://127.0.0.1:8000'
npm.cmd run dev -- --port 5173 --strictPort
```

Kiểm `http://127.0.0.1:8000/api/ready` và `http://127.0.0.1:5173/api/ready`. Web3D/XR có thể mở riêng với Vite và asset R5 đã xác minh. Catalog, state, Admin và báo cáo cần backend.

Khi đã bật Room Context, kiểm `/api/v1/room-contexts/p507` qua proxy. HTTP 404 nghĩa là route chưa được bật hoặc phòng chưa có revision active. Với route đã bật, response `ROOM_PACKAGE_UNAVAILABLE` phân biệt trường hợp revision thiếu. HTTP 503 cho lỗi kết nối, database identity hoặc schema. Kết quả `mapping: unavailable` báo Catalog không còn khớp mapping đã đăng ký.

### Thêm Room Package synthetic

1. Chuẩn bị `room-package.json`, manifest và GLB self-contained có tag logical ID. Giữ room UUID và object UUID qua các revision. Kiểm quyền nguồn và chạy registry như trong [Room Package v1](../m6/README.md).
2. Đặt bundle đã duyệt vào `.local/room-packages/<slug>/<revision>/` với routing profile `local-synthetic`. Chọn rõ DB PostgreSQL loopback disposable đã migrate qua `DATABASE_URL`. Kích hoạt bằng `python -m app.modules.room_package_cli --confirm-database <tên-DB> --slug <slug> --authorize-synthetic <revision>` từ `apps/api` bằng Python của API. Nếu cần tạo Catalog từ fixture đã duyệt, thêm `--seed-catalog` để chỉ chèn các hàng synthetic còn thiếu. P507 tiếp tục dùng CLI và R5 ghim riêng.
3. Truy cập `/visit/<slug>` trên cùng origin với website. Viewer lấy revision đang active, xác minh hai tệp từ Room Package và dùng các API sản phẩm hiện có. Room Package chung hỗ trợ Web 3D. WebXR và tương tác ghế hiện do adapter P507 cung cấp.

Để thử nhiều phòng, dùng bộ thử trên cơ sở dữ liệu riêng theo phụ lục kiểm thử của [D08](../testing/D08-TEST-RTM.md). Danh mục chính chỉ mở các phòng có dữ liệu và quyền phù hợp.

### Build sản phẩm dành cho máy demo

Chuẩn bị gói R5 theo các bước kiểm hash ở trên. Khi khởi động lại FastAPI cho bản build, đặt `ADMIN_ORIGIN` và `CORS_ORIGINS` thành `http://127.0.0.1:4173`. Giữ xác thực Admin và cấu hình quyền của database demo. Chạy từ `D:\Code\DATN`.

```powershell
npm.cmd run build:p507-local --prefix apps/web
$env:API_PROXY_TARGET = 'http://127.0.0.1:8000'
npm.cmd run preview:p507-local --prefix apps/web
```

Mở `/visit/p507` và `/admin` trên `http://127.0.0.1:4173`. Kiểm `/api/ready` qua cùng origin trước khi dùng Admin. Build ghi bundle vào `apps/web/dist-p507-local`. Preview bind loopback và phục vụ hai tệp R5 trong allowlist `.local`. Viewer đối chiếu manifest và SHA-256 đã ghim. Các fixture chẩn đoán M4 dùng Vite dev.

Để thử toàn bộ luồng local/synthetic, trước khi khởi động API hãy đặt các cờ sau trong terminal của API và giữ `ADMIN_ENABLED`, `ROOM_PACKAGES_LOCAL_ENABLED` theo bước trên. Cờ mới mặc định tắt. Giữ tắt khi chỉ trình diễn tham quan.

```powershell
$env:PRODUCT_VISITOR_ENABLED = 'true'
$env:PRODUCT_QUESTIONS_ENABLED = 'true'
$env:PRODUCT_FEEDBACK_ENABLED = 'true'
$env:PRODUCT_REPORTS_ENABLED = 'true'
$env:PRODUCT_REPORTS_EXPORT_ENABLED = 'true'
```

### Bảo trì dữ liệu synthetic

Dùng database loopback disposable đã xác nhận theo bước migration. Lệnh sau chỉ đếm bản ghi đủ điều kiện. Sau khi kiểm đúng database, thêm `--apply` để chạy cleanup có giới hạn. Cấu hình demo dùng 30 ngày cho phiên và 90 ngày cho lượt gửi. CLI giữ tombstone cần cho replay và dọn proof đã hết hạn. Catalog, State, audit và Visitor v1 nằm ngoài cleanup.

```powershell
& $demoPython -m app.modules.product_maintenance --confirm-database $demoDb
```

### Sao lưu và thử phục hồi

Trên cụm PostgreSQL dành riêng cho demo, xác minh lại database nguồn bằng tên, cổng và SQL `current_database()`. Với PostgreSQL client tools đầy đủ, dùng `pg_dump --format=custom` vào thư mục được phép rồi dùng `pg_restore --single-transaction --exit-on-error` vào database disposable mới có tên riêng. Kiểm revision, Catalog UUID, mapping lịch sử, Visitor, Questions, Feedback, constraints và báo cáo sau restore. Bản dump có thể chứa digest và nội dung thử nghiệm nên giữ ngoài Git và ngoài evidence chia sẻ. Bài kiểm `test_product_restore.py` luôn có ca logical. Đặt `AIRC_PG_CLIENT_BIN` trỏ đến thư mục chứa cả pg_dump và pg_restore tương thích để bật ca native. Test native so lược đồ sau replay, từng hàng, Room Context, Analytics và nội dung JSON/CSV trên đích. Phép thử chạy dữ liệu fixture trên DB disposable riêng.

### Điều kiện đưa vào vận hành chính thức

Production hosting, quyền truy cập ngoài loopback, retention/backup của dữ liệu thật và release khách thật cần quyết định owner/AIRC. Bộ cấu hình hiện hành phục vụ local. [Visitor policy](../closure/VISITOR-POLICY.md)
