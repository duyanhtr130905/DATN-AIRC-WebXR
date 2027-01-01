# D09 — Triển khai, sử dụng và vận hành

**Kiểm thử Windows cô lập.** Khi pg_ctl không thể khởi động tiến trình trên Windows, có thể chạy postgres.exe trực tiếp trong cụm tạm riêng, chỉ lắng nghe 127.0.0.1. Kiểm tra tiến trình và postmaster.pid trước kết nối, giữ đối chiếu đường dẫn, tài khoản, DB, IP và cổng. Chỉ dọn cụm của lượt chạy sau khi xác minh marker, dừng và kiểm tra hết PID. Khi kiểm tra gián đoạn cơ sở dữ liệu, chỉ ghi tên bước, mã lỗi và thời gian, không tiết lộ cấu hình.

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

## Kiểm tra Product và M4 trên Windows

Từ gốc checkout, chạy `node apps/web/tests/product-ui-real-e2e.mjs --product-visitor --product-reports --agents`. Chạy thêm với `--report-webgl` để kiểm tra cùng phiên R5 từ lúc vào phòng tới lúc xuất báo cáo. Đặt `PRODUCT_UI_REAL_OUT` riêng cho từng lượt. SwiftShader thực thi WebGL bằng phần mềm. Tách kết quả khỏi GPU vật lý và XR.

Đặt checkout ngoài thư mục có tên `.local` vì Vite chặn đường dẫn này kể cả khi trang chủ nằm bên trong. Giữ bundle trong `.local/p507-r5/served` của checkout. Chuẩn hóa đường dẫn thư mục tạm trước khi tạo cụm để tránh sai khác chữ hoa/thường của Windows. Trước khi dọn vẫn phải xác nhận đường dẫn cụm, tệp đánh dấu, chủ sở hữu, PID, database và trạng thái dừng. Xem [D08](../testing/D08-TEST-RTM.md) để đối chiếu kết quả.

## Hệ thống và điều kiện cài đặt

Hướng dẫn này dành cho người chuẩn bị bản trình diễn P507 trên Windows, khách tham quan và quản trị viên. Ứng dụng chạy trên máy cục bộ. Cần Python 3.13, Node.js 22.12 đến hết nhánh 22, PostgreSQL 18 và trình duyệt có WebGL. Người vận hành cần có bộ tệp mô hình đã được cấp quyền sử dụng. Các tác vụ của mỗi vai trò được trình bày theo thứ tự sử dụng.

## Cài đặt lần đầu

1. Chuẩn bị một bản checkout được cấp quyền. Mở PowerShell tại thư mục đã tải. Dùng `py -3.13 --version`, `node --version` và `npm.cmd --version` để kiểm công cụ. Kiểm PostgreSQL 18 và Chrome trước khi chạy.
2. Tạo môi trường Python và cài các thư viện khóa phiên bản theo lệnh dưới đây.
3. Đặt `P507_R5_PROPOSAL.glb` và `asset-manifest.json` đã được cấp quyền vào `.local/p507-r5/served`. Giữ nguyên tên tệp và đối chiếu SHA-256 theo [asset lock R5](../../experiments/p507-r5/asset-lock.json). Dùng `Get-FileHash -Algorithm SHA256` cho cả hai tệp; nếu khác, dùng lại bản sao owner-local đã được cấp quyền.
4. Chuẩn bị PostgreSQL 18. Nếu thư mục lệnh PostgreSQL không ở vị trí chuẩn hoặc ngoài PATH, đặt `PG_BIN_DIR` đến thư mục chứa `initdb.exe`, `pg_ctl.exe` và `psql.exe`. Lần chạy đầu dùng môi trường riêng do launcher quản lý.

```powershell
py -3.13 -m venv .local/api-venv
$apiPython = (Resolve-Path .local/api-venv/Scripts/python.exe).Path
& $apiPython -m pip install --require-hashes -r apps/api/requirements.lock
npm.cmd ci --ignore-scripts --no-fund --prefix apps/web
```

Khi cài xong, thư mục môi trường có Python và giao diện đã có các dependency. Nếu lệnh nào thất bại, đọc lỗi và sửa điều kiện cài đặt trước khi khởi động. [Chi tiết môi trường API](../../apps/api/README.md#cài-và-kiểm-thử).

## Khởi chạy Windows bằng launcher

1. Trong PowerShell ở thư mục dự án, chạy `python tools/airc_demo.py start`.
2. Chờ trình duyệt mở [trang chủ cục bộ](http://127.0.0.1:4173/). Nếu trình duyệt đã đóng, có thể mở lại địa chỉ này trong khi ứng dụng còn chạy.
3. Từ trang chủ, chọn **Không gian**. Khi P507 hiện nút mở mô hình, mở thử và kiểm tra cảnh, danh mục và bảng thông tin. Có thể xác nhận máy chủ bằng [trạng thái sẵn sàng](http://127.0.0.1:4173/api/ready). Phản hồi HTTP 200 với `status: ready` và `schema: ready` trong bản trình diễn xác nhận API đã sẵn sàng. Nếu không đạt, đọc thông báo launcher và nhật ký theo phần xử lý lỗi.
4. Khi dùng xong, chạy `python tools/airc_demo.py stop` từ thư mục dự án. Dữ liệu trình diễn vẫn được giữ để dùng lại.

Nếu cần tài khoản quản trị, giữ ứng dụng đang chạy và dùng `python tools/airc_demo.py admin`. Nhập mật khẩu riêng dài 14–256 ký tự tại lời nhắc. Tên mặc định là `demo_operator`. Thêm `--username` khi cần tên khác. Địa chỉ quản trị nằm tại [Quản trị](http://127.0.0.1:4173/admin).

## Hướng dẫn khách tham quan

Trên điện thoại, mở liên kết HTTPS được người vận hành cung cấp và chọn P507. Kiểm cảnh Web3D, nhấn **Trải nghiệm AR** và cấp quyền camera nếu trình duyệt hỏi. Hướng máy về mặt bàn trống, di chuyển nhẹ đến khi thấy lời nhắc đặt, rồi chạm để đặt mô hình. Chạm vào đối tượng để xem thông tin. Chọn **Thoát XR** hoặc thoát từ menu hệ thống để quay lại Web3D. Khi AR không khả dụng, tiếp tục bằng cảnh Web3D hoặc danh sách đối tượng.

Guest Preview cho phép xem Catalog và trạng thái. Người vận hành chuẩn bị bản đọc và lượt kiểm thiết bị theo [runbook Guest Preview](../m5/GUEST-PREVIEW.md). Trong Guest Preview, mở **Thông tin** để xem Catalog và trạng thái. Môi trường quản trị cục bộ có quy trình ghi phiên, hỏi đáp và phản hồi riêng.

### Mở phòng và xem đối tượng

1. Từ thanh điều hướng, chọn **Không gian**.
2. Trên thẻ P507, chọn **Mở không gian 3D**. Trang tham quan hiển thị mô hình và danh mục đối tượng.
3. Chọn một đồ vật trong cảnh hoặc trong **Danh mục**. Phần **Thông tin** hiện tên, nguồn và tình trạng nếu có.
4. Dùng các nút **Tiến**, **Lùi**, **Xoay trái** hoặc **Xoay phải**. Chọn **Đặt lại** để trở về góc nhìn ban đầu. Để quay về danh mục phòng, chọn **Không gian** ở đầu trang.

<!-- publication:photo 02-spaces.png -->

<!-- publication:photo 03-viewer.png -->

### Dùng chuột và bàn phím

Điều kiện là cảnh 3D đã mở. Chọn vùng cảnh để nhận thao tác.

1. Giữ chuột trái và kéo để nhìn quanh. Có thể dùng ← hoặc → khi vùng cảnh đang nhận bàn phím.
2. Dùng WASD để di chuyển, hoặc **Tiến**, **Lùi**, **Xoay trái**, **Xoay phải** ở thanh dưới cảnh. Vật cản giới hạn đường đi.
3. Chọn vật bằng chuột, nhấn Enter khi tâm ngắm trỏ đúng vật, hoặc dùng danh mục. Kiểm tên và nguồn tại **Thông tin**. Lựa chọn giữ nguyên góc nhìn.
4. Dùng **Đặt lại** để về góc nhìn đầu. Dùng Escape để rời điều khiển chuột khi cần.

<!-- publication:detail 12-viewer-mobile.png 0 566 390 100 Thanh điều khiển Web3D trên màn hình hẹp -->

### Tương tác với ghế

Điều kiện là khách đang dùng Web3D, đã chọn ghế có tương tác và đường kéo không bị cản. Đi đến vị trí đủ gần để chọn ghế.

1. Chọn ghế trong cảnh và chọn **Kéo ghế ra**. Ghế di chuyển nếu đường kéo trống.
2. Chọn **Ngồi xuống** khi ghế đã kéo và có vị trí ngồi hợp lệ. Góc nhìn chuyển về vị trí ngồi.
3. Chọn **Đứng dậy**. Trang đưa khách ra vị trí đứng hợp lệ.
4. Chọn **Cất ghế** khi ghế đã trống và đường cất không bị chặn. Ghế trở về vị trí ban đầu. Nếu lựa chọn bị khóa, kiểm vị trí và vật cản rồi thử lại.

Các nút phụ thuộc trạng thái của ghế đang chọn. [Quy tắc tương tác UC-04](../analysis/D03-USE-CASES.md#uc-04--tương-tác-ghế).

<!-- publication:photo r5-web-seated.png -->

### Ghi phiên, gửi câu hỏi và đánh giá

1. Khi chức năng ghi được bật, mở tab **Phiên** và đọc phần đồng thuận. Nếu muốn ghi, chọn đồng ý rồi bấm **Bắt đầu ghi phiên**. Trang báo khi đã bắt đầu.
2. Chọn **Kết thúc phiên** khi xong. Có thể tiếp tục tham quan sau khi kết thúc.
3. Để gửi nội dung, mở **Hỏi & Phản hồi** và chọn **Câu hỏi** hoặc **Đánh giá**. Kiểm tra phạm vi nhận, điền nội dung hoặc mức đánh giá, rồi đồng ý cho lượt gửi đó.
4. Chọn **Gửi câu hỏi** hoặc **Gửi đánh giá**. Chờ thông báo đã ghi nhận trước khi rời. Nếu thao tác chưa được xác nhận, đọc hướng dẫn trên bảng trước khi gửi lại.

<!-- publication:detail 06-questions.png 1081 117 357 454 Phạm vi, câu hỏi và đồng thuận trước khi gửi -->

<!-- publication:detail 07-feedback.png 1081 117 357 735 Mức hài lòng bắt buộc và các tiêu chí tùy chọn -->

### Dùng chế độ nhập vai

Khi trình duyệt bật **Trải nghiệm AR** hoặc **Vào VR**, chọn chế độ và cấp quyền nếu được hỏi. Trong AR, hướng thiết bị để tìm bề mặt đặt mô hình. Trong VR, sử dụng bộ điều khiển của phiên. Khi thoát, trang trở về chế độ web. Nếu nút bị vô hiệu hóa, tiếp tục bằng cảnh Web3D hoặc danh mục.

## Hướng dẫn quản trị viên

Chọn **Quản trị** và đăng nhập bằng tài khoản cục bộ đã được tạo. Sau khi vào, dùng menu bên trái để mở chức năng. Chọn **Đăng xuất** khi hoàn tất.

### Thêm, sửa và lưu trữ đối tượng

1. Mở **Quản lý đối tượng**. Chọn **Thêm đối tượng** để mở biểu mẫu mới hoặc chọn bản ghi đang có để sửa.
2. Điền **Tên đối tượng**, **Loại** và **Nhóm**, rồi điền vị trí, mô tả, mức mô hình hóa và nguồn phù hợp. Chọn **Tạo đối tượng mới** để ghi mới hoặc **Lưu danh mục** để cập nhật. Bản ghi đã sửa giữ mã định danh.
3. Để lưu trữ, mở bản ghi, chọn **Lưu trữ đối tượng**, chọn **Lưu danh mục** và xác nhận. Bản ghi rời danh sách hoạt động, lịch sử vẫn giữ được.
4. Nếu hệ thống báo có phiên bản mới, kiểm lại bản nháp rồi chọn **Nạp bản mới** để xem dữ liệu hiện hành. Chỉ áp lại thay đổi còn phù hợp.

<!-- publication:detail 08-admin-catalog.png 965 222 455 675 Biểu mẫu quản lý và nguồn dữ liệu của đối tượng -->

### Ghi tình trạng và xử lý xung đột

1. Mở **Trạng thái & Lịch**. Chọn biểu mẫu lịch phòng, tình trạng thiết bị hoặc thông tin trưng bày. Đối với tình trạng hoặc trưng bày, chọn đối tượng trước.
2. Điền giá trị, nguồn và thời điểm quan sát. Chọn **Lưu lịch phòng**, **Lưu tình trạng thiết bị** hoặc **Lưu thông tin trưng bày**. Khi lưu thành công, thông báo kèm phiên bản mới.
3. Nếu nhận cảnh báo bản mới, đọc giá trị đã ghi và đối chiếu nháp được giữ. Sau khi chọn bản cần dùng, lưu lại với phiên bản mới. Mở **Lịch sử thay đổi** để đối chiếu.
4. Kiểm rằng thông tin vừa ghi thuộc vùng riêng của quản trị. Trạng thái được công bố cho khách có quy trình riêng.

<!-- publication:detail 09-admin-state.png 270 249 1151 423 Biểu mẫu ghi lịch phòng của quản trị viên -->

### Đọc và xử lý câu hỏi

1. Mở **Câu hỏi & Phản hồi**, chọn danh sách câu hỏi và điều chỉnh bộ lọc nếu cần. Mở bản ghi để kiểm nội dung và phạm vi nhận.
2. Chọn **Đánh dấu đã xem**, **Đánh dấu đã xử lý** hoặc **Mở lại** theo tình trạng xử lý.
3. Đọc trạng thái và phiên bản sau khi lưu. Nếu có xung đột, mở lại bản ghi và đánh giá thay đổi của người xử lý khác trước khi cập nhật.

### Xem, lọc và xuất báo cáo

1. Mở **Phân tích sản phẩm** khi chức năng báo cáo được bật. Chọn **Phòng**, **Từ ngày UTC** và **Trước ngày UTC**. Khoảng lọc hợp lệ từ 1 đến 31 ngày.
2. Chọn **Áp dụng**. Ở **Tổng hợp**, đọc thống kê; ở **Phiên tham quan**, dùng thêm bộ lọc trạng thái và mở từng mục để tra chi tiết.
3. Khi cần tệp, chọn **Xuất JSON** hoặc **Xuất CSV**. Chỉ bật **Xuất cả phiên và từng sự kiện** khi cần dữ liệu chi tiết và tài khoản có quyền. Kiểm thời gian và phòng trong tệp đã tải.

<!-- publication:detail 11-admin-analytics.png 271 170 1148 285 Màn hình lọc và xuất báo cáo theo ngày UTC -->

## Lỗi thường gặp và cách xử lý

| Hiện tượng | Cách xử lý |
| --- | --- |
| Trang trình diễn không mở | Kiểm tra bản trình diễn đã khởi động. Đọc thông báo launcher nếu thiếu tệp hoặc một cổng đang được dùng. |
| Mô hình không tải | Dùng danh mục để xem đối tượng. Chọn thử tải lại khi tệp đã sẵn sàng hoặc báo người vận hành kiểm tra bộ mô hình. |
| Thông tin có cảnh báo cũ | Chờ trang kết nối lại hoặc yêu cầu làm mới. Kiểm nguồn và thời điểm trước khi sử dụng số liệu. |
| Mất phiên quản trị | Đăng nhập lại. Với thông báo xung đột, đối chiếu bản mới trước khi áp thay đổi. |
| Tùy chọn AR hoặc VR đang tắt | Dùng Web3D. Khả năng nhập vai phụ thuộc thiết bị, trình duyệt và quyền truy cập. |

Nếu một đường dẫn Cloudflare đã được cấp quyền gặp lỗi, trước tiên kiểm tra `/api/ready` ở origin cục bộ. Sau đó kiểm tra tải HTML, đường gọi API và tệp GLB qua cùng origin từ xa. Phân biệt yêu cầu bị chặn ở cổng xác thực, lỗi kết nối từ đường hầm tới origin và lỗi do ứng dụng trả về. Với WebSocket, đối chiếu yêu cầu nâng cấp kết nối và trạng thái đọc lại dữ liệu trong Viewer. Giữ nguyên xác thực, quyền dữ liệu và profile khi chẩn đoán. Bản trình diễn Admin của launcher dùng loopback.

## Vận hành, sao lưu và phục hồi

Launcher lưu dữ liệu và nhật ký trình diễn trong `.local/airc-demo`. Giữ cấu hình và dữ liệu của cùng phiên cài đặt. Windows bảo vệ bí mật kết nối theo tài khoản đã tạo. Khi cần xem lỗi, kiểm tra `launcher.log`, `frontend.log` và `postgres.log`. Các cổng mặc định 4173, 8000 và 55497 chỉ lắng nghe trên địa chỉ cục bộ.

1. Xác nhận đúng cụm và tên cơ sở dữ liệu trước khi sao lưu.
2. Lưu bản sao ở nơi có quyền phù hợp. Không đưa bản sao dữ liệu hoặc thông tin đăng nhập vào kho mã và hồ sơ chia sẻ.
3. Phục hồi thử trên cơ sở dữ liệu riêng. Kiểm phiên bản lược đồ, danh mục, lịch sử và báo cáo trước khi dùng lại.
4. Với mô hình, dùng bộ tệp và tệp mô tả đúng phiên bản. Đối chiếu định danh và tính toàn vẹn trước khi bật lại trang.

## Kiểm tra sau khi cập nhật P507 (AS-IS)

1. Dùng tài khoản cục bộ được cấp quyền. Kiểm tra đúng phòng, UUID, nguồn và giờ quan sát. Dùng dữ liệu tổng hợp khi diễn tập.
2. Sau khi lưu, mở lịch sử trạng thái và đối chiếu phiên bản ở tab Admin thứ hai. Nếu gặp 409, kiểm tra bản ghi đã lưu trữ hoặc có thay đổi đồng thời trước khi thử lại.
3. Nếu tab thứ hai chưa cập nhật, kiểm tra phiên, kết nối và tải lại danh mục. Khi chưa rõ lần ghi trước đã thành công hay chưa, đọc lại trước khi gửi. Giữ nguyên dữ liệu gốc và nhật ký đã lọc khi điều tra.
4. Mở Guest Preview độc lập để kiểm tra cách ly. Nếu thấy thông tin riêng, ngừng chia sẻ, ghi nhận phạm vi ảnh hưởng và kiểm tra lại cấu hình trước khi mở lại.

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

## Phạm vi phép kiểm trên Cloud

Dùng onboarding local của môi trường, kích hoạt toolchain đã chuẩn bị. Chạy kiểm thử PostgreSQL trên đúng DB ephemeral được guard của repo chấp nhận. Kết quả onboarding trên `557f417` thuộc baseline main. Kết quả tập trung trên runtime `a47a60c` xem D08. Để chạy đủ journey `--agents` cần R5 hợp lệ và profile loopback, cùng lượt đối chứng tắt agent theo D08. Khi thiếu bundle, ghi SKIP lý do, giữ nguyên guard. Không lấy thông số Cloud làm cấu hình máy cá nhân hoặc nghiệm thu trải nghiệm thiết bị. Quy trình Windows bên dưới mô tả lần vận hành đã thiết kế trước.

## Demo agent độc lập trên Windows

Trong PowerShell đặt `$env:AIRC_AGENT_DEMO='1'` trước khi gọi `python tools/airc_demo.py start --no-browser`. Dùng cùng biến cho `admin` (chủ máy tự nhập mật khẩu trong terminal riêng) và `stop`. Profile dùng 127.0.0.1, web 4174, API 8001, PostgreSQL 55498, thư mục riêng dưới LOCALAPPDATA/AIRC/P507-agents để tránh lỗi mã hóa đường dẫn PostgreSQL. Chỉ dùng bộ R5 synthetic, không trỏ tới DB thật. Có thể chỉ định AIRC_API_PYTHON và PG_BIN_DIR cho môi trường đã cài. Launcher bật AGENTS_ENABLED và VITE_AIRC_AGENTS cho profile này, đăng ký sau khi kích hoạt gói. Không chia sẻ cổng Admin. Đóng terminal hoặc bỏ biến để về cấu hình thường.

### Trình bày P507 thử nghiệm

Mở http://127.0.0.1:4174/visit/p507 và chọn Hỏi. Hỏi hướng dẫn viên về phòng rồi tìm giảng viên. Dùng nút Nhìn tới và chọn giảng viên để hỏi lĩnh vực nghiên cứu. So sánh AC-01 và AC-02 qua câu hỏi trạng thái. Muốn dùng micro, đọc thông báo và đồng ý riêng về dịch vụ nhận dạng, dừng thu, sửa câu và gửi. Chọn Nghe lại hoặc Dừng / Hủy. Nếu cần số liệu, bắt đầu phiên có đồng thuận và đánh dấu đồng ý lưu chỉ số trước khi hỏi.

Dùng http://127.0.0.1:4174/admin sau khi tự thiết lập tài khoản. Tại mục Agent tìm AC-01, chọn bảo trì trong điều khiển mô phỏng, hỏi lại cả hai máy. Ghi nhận phiên bản, sửa nội dung công khai và nguồn đã được duyệt, lưu rồi hỏi giới thiệu. Chọn mục Agent lần nữa để tải số liệu mới. Để kiểm tra phiên đã kết thúc, chọn Phiên & Báo cáo và đối chiếu mã với bản xuất trong khoảng UTC tương ứng. Phiên M4 là tập khác. Chỉ sửa dữ liệu thử, ghi lại trạng thái ban đầu để khôi phục sau khi trình bày.

### Chạy thử Gói 2

Dùng cấu hình agent synthetic đã có, backend/DB disposable và Viewer local. `register` đi qua guard và thêm quan sát còn thiếu cho P507 R5. Trước demo kiểm version công khai, trạng thái của hai AC và khả năng focus. Phục hồi trạng thái trong tab Agent bằng cập nhật có version; nếu cần workload lặp từ đầu, chuẩn bị DB disposable mới với Room Package đã xác minh. Dùng các gợi ý Guide cho A/B/C, đổi AC-01 sang bảo trì và hỏi lại, rồi thử dừng hoặc đổi mục tiêu. Kiểm cờ tắt sau kiểm thử. Để trống provider local nếu môi trường chưa có model được cấp.


Để tái lập benchmark dev v2, vào `apps/api` và chạy `python -m pytest -q -s tests/test_agent_journey.py tests/test_agent_benchmark.py`. Các kết quả JSON phân biệt số ca với số lần lặp latency; lưu output ngoài Git. Để kiểm đọc lại trạng thái trong cùng request, chạy `python -m pytest -q tests/test_agents.py -k journey` sau khi cấp PostgreSQL disposable theo D08. Agent Panel fixture chạy từ `apps/web` bằng `node tests/agent-panel-browser.mjs` với `CHROME_BIN` trỏ đến Chromium/Chrome có sẵn.

### Đồng bộ Windows sau hoàn thiện Gói 2

Dừng đúng profile đã chạy trước khi cập nhật Git. Giữ thư mục PostgreSQL local và bundle R5 đã kiểm. Hồ sơ đã seed được làm giàu ở đường đọc Visitor chỉ khi khớp mặc định cũ, đồng thời giữ nguyên nội dung lưu, source, version và history trong cơ sở dữ liệu. Ở Admin vẫn thấy bản lưu gốc của hồ sơ. Khi Admin lưu sửa, lần hỏi sau dùng nội dung đã biên tập. Dùng lại cùng launcher, file cấu hình và chính sách DB disposable. [Kịch bản R5 bật/tắt và đối chiếu](../m7/THESIS-AND-DEMO.md#chạy-đối-chứng-product-r5-trên-windows)

### Kiểm lại nền tảng phân tích · Draft #52

Sau khi dừng profile, kiểm `git status -sb`, `git worktree list`, `git stash list` và remote AIRC. Với cây sạch và nhánh chưa được mở ở worktree khác, dùng `git fetch origin`, `git switch feat/p507-agentic-twins`, `git merge --ff-only origin/feat/p507-agentic-twins`. Đối chiếu `git rev-parse HEAD` với SHA bàn giao. Nếu phân kỳ, giữ nguyên nhánh local và đối chiếu diff. Chạy lại lệnh start ở trên với cùng thư mục dữ liệu. Không reset seed.

Trong Admin đối chiếu nguồn, phiên bản, lịch sử, trạng thái bật và quyền của AC-02, tủ hồ sơ và giá treo trước và sau khi đọc từ Viewer. Tên hiển thị của bản seed cũ có thể đổi trong phản hồi mà không ghi lại hàng. Phiên bản khác 1, nguồn khác mẫu, nội dung đã biên tập hoặc UUID không khớp không được chiếu lại. Nếu không có đủ 150 vật, xác minh revision và quyền từng hồ sơ trước khi thử lại. Không bật hàng bị vô hiệu hóa để đủ số.

API có cờ `AGENT_SEMANTIC_ENABLED` mặc định false. Chỉ thử với dữ liệu synthetic khi đã duyệt model và cấu hình cả `AGENT_LOCAL_MODEL` lẫn `AGENT_LOCAL_PORT`. Khi bật, câu hỏi đi tới máy chủ trên 127.0.0.1, không qua proxy. Để chỉ chạy luật, bỏ cả ba biến. Chưa lựa chọn máy chủ hay model thật. Từ apps/api với Node 22 trong PATH, chạy `python -m pytest -qs tests/test_agent_catalog.py tests/test_agent_journey.py tests/test_agent_hybrid.py tests/test_agent_provider.py`.

### Tái lập review 240087f trên Windows

Từ root ở SHA bàn giao, dùng Node 22, Python 3.13 trong venv API, dependencies theo lock, Chrome qua `CHROME_BIN`. Dùng instance PostgreSQL loopback mới, riêng cho test, base `airc_foundation_test`, có quyền tạo DB. Cấu hình `TEST_DATABASE_URL` và `AIRC_ALLOW_TEST_DATABASES=1` theo [API](../../apps/api/README.md). Chỉ chạy sau xác minh danh tính bằng guard của suite. Cần bundle trung lập M6 cho Guest và client pg_dump/pg_restore tương thích. Không dùng DB Product. Diagnostics chỉ cho dist kiểm M1-C và M4 như workflow app-validation.

```powershell
$env:API_PYTHON = (Get-Command python).Source
$env:VITE_TEST_DIAGNOSTICS = '1'
try { npm.cmd run build --prefix apps/web } finally { Remove-Item Env:VITE_TEST_DIAGNOSTICS }
npm.cmd run build:guest --prefix apps/web
npm.cmd run build:p507-local --prefix apps/web
npm.cmd test --prefix apps/web
npm.cmd run test:browser --prefix apps/web
node apps/web/tests/guest-browser.mjs --asset-free
node apps/web/tests/p507-final-recovery.mjs --asset-free
node apps/web/tests/xr-lifecycle-browser.mjs
node apps/web/tests/m5-browser.mjs
Push-Location apps/web
node tests/agent-panel-browser.mjs
Pop-Location
Push-Location apps/api
python -m pytest -qs -m 'not postgres' (Get-ChildItem tests/test_agent*.py).FullName
python -m pytest -q -m 'not postgres'
python -m pytest -q -rs -m postgres
Pop-Location
python -m unittest discover -s experiments/p507-r5 -p 'test_*.py'
python -m ruff check apps/api
python tools/verify_repository.py
git diff --check 240087f HEAD
```

Để chỉ đo phần tăng thêm, chạy từ apps/api. Chỉ khi đã duyệt tên, phiên bản, cổng và máy chủ loopback, đặt `AGENT_LOCAL_MODEL` và `AGENT_LOCAL_PORT` theo cấu hình được duyệt trong shell riêng. Không khởi động Product từ shell này.

```powershell
$env:AGENT_SEMANTIC_ENABLED = 'true'
$env:AIRC_RUN_APPROVED_ANALYZER = '1'
try { python -m pytest -qs tests/test_agent_hybrid.py -k hint_increment }
finally { Remove-Item Env:AIRC_RUN_APPROVED_ANALYZER, Env:AGENT_SEMANTIC_ENABLED, Env:AGENT_LOCAL_MODEL, Env:AGENT_LOCAL_PORT }
```

Ghi CPU/GPU, RAM/VRAM và đỉnh bộ nhớ của server, phiên bản model, lượng tử hóa, backend và cấu hình. Ghi riêng lần khởi động nguội từ log server, để nguyên tiến trình khi đo 5 lượt ấm mỗi câu. `LocalAnalyzer` dùng temperature 0 và giới hạn 96 token. Kết quả parser riêng kiểm cặp ý định và đoạn trích. Hybrid chấm cả phản hồi trên cùng fixture. Không có cấu hình duyệt thì bỏ khối thứ hai và ghi BLOCKED. Với R5 dùng [đối chứng Product](../m7/THESIS-AND-DEMO.md#chạy-đối-chứng-product-r5-trên-windows).

### Vận hành hội thoại trong P507

Dùng quy trình Product R5 ở trên với dữ liệu mô phỏng, một tiến trình API và AIRC_AGENT_DEMO=1. Không chạy nhiều worker cho TaskStore trong bộ nhớ. Cờ tắt khi không đặt. Sau khởi động lại, hãy hỏi lại thay vì dùng đề xuất cũ. Nếu đo lượt hỏi, giữ nguyên cookie phiên Product và quyền ghi chỉ số. Không chuyển header hội thoại, task_id, câu hỏi hoặc audio sang log.

Trong Viewer, chọn Nói trực tiếp, đồng ý nhận dạng rồi bấm Bấm để hỏi. Nếu trình duyệt thiếu nhận dạng, dùng ô nhập. Giọng đọc ưu tiên tiếng Việt cục bộ, thiếu giọng thì đọc phụ đề. Không dùng dữ liệu riêng với dịch vụ nhận dạng của trình duyệt. Có thể xóa tùy chọn cách nhập bằng cách bỏ chọn trong Giọng đọc và tùy chọn nhập. Nhớ đích và đồng ý ghi chỉ số là hai tùy chọn riêng.

Hỏi tìm điều hòa sẵn sàng rồi chuyển thiết bị được đề xuất sang bảo trì trong Admin. Xác nhận đích cũ phải bị từ chối. Hỏi lại để chọn đích khác nếu có. Kiểm quyền và phiên bản hồ sơ khi gặp lỗi lưu, giữ lại nội dung cần dùng trước khi bỏ thay đổi và tải lại. Kiểm chế độ hiển thị trong bảng hội thoại và log của máy chủ model nếu cấu hình suy luận. Nhãn chế độ chỉ phản ánh cấu hình.

#### Kiểm chứng bổ sung P507

Bật cờ Agent ở cả API và bản build nội bộ mới có hỏi đáp. Giữ mặc định tắt. Để chạy kiểm thử tích hợp, chuẩn bị môi trường PostgreSQL tạm theo hồ sơ CI, cài phụ thuộc khóa của API và web, có Chrome, Node.js và cổng 5173 trống. Trong apps/api chạy `python -m pytest -q -m postgres tests/test_agents.py`. Giữ guards TEST_DATABASE_URL và AIRC_ALLOW_TEST_DATABASES. Luồng kiểm Chrome dùng tài khoản sinh riêng cho CSDL tạm, không dùng tài khoản demo. Khi cần kiểm asset, trỏ P507_TEST_R5_BUNDLE đến thư mục riêng chứa manifest và GLB đã duyệt.

#### Hồ sơ chạy đối chứng ngôn ngữ

Trong môi trường API thử đã cài phụ thuộc, tại apps/api chạy `python -m pytest -q -s tests/test_agent_comparison.py`. Mặc định chỉ xử lý dữ liệu mô phỏng tại chỗ. Với mô hình loopback được chọn riêng, đặt AIRC_RUN_APPROVED_ANALYZER=1 và dùng tham số model, port và cờ phân tích đã định nghĩa trong Settings. Kiểm server hỗ trợ JSON Schema trước khi dùng. Chạy lại cùng lệnh và đối chiếu số lần áp dụng, lỗi, kết quả đúng và độ trễ. Nếu máy chủ không trả gợi ý hợp lệ phải ghi rõ nguyên nhân và giữ đường tra cứu thường. Không dùng bí mật dịch vụ từ xa, không gửi hồ sơ người dùng.

#### Chọn bộ phân loại trong tiến trình

Trong cấu hình P507 synthetic đã bật Agent, đặt AGENT_SEMANTIC_ENABLED=1 và AGENT_LOCAL_MODEL=p507-words-v1. Bỏ trống bằng cách không khai báo AGENT_LOCAL_PORT. Khởi động lại ứng dụng, mở Viewer và kiểm nhãn “Phân loại từ”. Thử “AC 01 giờ ổn chứ?” và đối chiếu nguồn trạng thái. Gỡ hai tham số để trở về luật. Không áp dụng cho Guest, không thay đổi mặc định. Đây là lựa chọn thí nghiệm giới hạn ở hai máy lạnh, không cần tải trọng số hoặc dịch vụ mạng.

### P507 · Trải nghiệm Windows với PostgreSQL và Ollama

Bản đóng gói chạy riêng, giải nén vào đường dẫn ngắn và mở P507.cmd. Dùng lại Python 3.13 từ môi trường dự án, PostgreSQL 18, Node 22 và hai tệp R5 được duyệt. Không cập nhật worktree. Chọn P507-LLM.cmd để thử Qwen2.5 0.5B đã cài trong Ollama tại 127.0.0.1:11434. Nếu thiếu Ollama, cài từ [trang chính thức](https://ollama.com/download/windows), mở Ollama và chạy `ollama pull qwen2.5:0.5b` một lần. Không chuyển bản ghi người dùng ra Internet. Không cấp quyền điều khiển thiết bị.

Cách tương đương trong repo khi đã có dependency là đặt AIRC_AGENT_DEMO=1, AIRC_P507_PROVIDER=ollama hoặc words, chạy `python tools/airc_demo.py start` bằng Python của API. Lệnh stop với cùng AIRC_AGENT_DEMO=1 trước khi đổi chế độ. Giữ chế độ cũ khi không đặt AIRC_P507_PROVIDER. Không tự thay supervisor đang chạy. Đọc thông báo sẵn sàng trước khi mở /visit/p507 trên cổng 4174. Dữ liệu synthetic riêng của bản Agent được giữ khi dừng. Không chạy lại migration trên cơ sở dữ liệu khác.

Trong bảng Hỏi, thử loa, chọn chế độ nhận dạng và cấp quyền sau khi đọc thông báo. Nói “AC 01 giờ ổn chứ?” hoặc nhập nguyên văn để kiểm nhãn. Thử “Điều hòa nằm ở đâu?” rồi chọn AC-02. Nếu thiếu bộ tiếng Việt tại máy, có thể nhập chữ hoặc chủ động chọn nhận dạng qua trình duyệt và đồng ý riêng. Nút Dừng / Hủy ngắt lượt đang chạy. Dùng P507-Stop.cmd để dừng phiên demo.

Bộ mở nhanh dùng thư mục riêng LOCALAPPDATA/AIRC/P507-voice khi AIRC_P507_PROVIDER là words hoặc ollama để giữ nguyên P507-agents cũ. Cả ba nút chạy cùng profile này. P507-Stop.cmd không dừng dịch vụ khác. AIRC_P507_RESOURCES chỉ đến thư mục dự án nguồn có Python, PostgreSQL và tài nguyên. Mặc định bộ mở dùng D:\Code\DATN. Chuẩn bị bản sao hai tài nguyên đã kiểm tra và thư viện web có tệp khóa trùng trong thư mục giải nén mới. Không ghi vào dự án nguồn. Nếu đổi máy chủ mô hình, dừng rồi chạy lại. Nạp trước tối đa 30 giây chờ đọc, giữ ngân sách phân tích 2 giây và không thay đổi thời hạn của luồng thông thường. Thử nghiệm tùy chọn trên CI dùng runner tạm thời, Ollama và mô hình trong vùng loopback, chỉ cho thay đổi tích hợp của PR #52.

Nếu môi trường Python cũ không thể chạy, bộ mở thử môi trường riêng trong .local/p507-python của bản giải nén. Với uv có sẵn, tạo mới bằng Python 3.13 nếu đường dẫn chưa tồn tại rồi cài gói nhị phân theo requirements.lock có kiểm tra hash. Bước này có thể tải Python và thư viện. Không ghi vào môi trường cũ. Cổng và thư mục dữ liệu không thay đổi. P507-LLM.cmd cần dịch vụ Ollama riêng. Có thể cài trọng số trước bằng lệnh trong mục Trải nghiệm Windows.

Với profile P507-voice, chạy trực tiếp TypeScript và Vite của bộ thư viện đã kiểm tra, dùng --configLoader runner khi build và preview để không phụ thuộc các lối tắt trong node_modules/.bin. Các chế độ khác giữ lệnh cũ.

Kết quả khởi động ở 34aa200 cho thấy cổng Docker có thể nhận kết nối trước khi Ollama trả được HTTP. Kiểm tra phiên bản tối đa 20 lần sau lần đầu, cách nhau một giây, thử lại cả khi kết nối bị đặt lại. Dùng đúng digest ảnh đã thử. Ghi kết quả mô hình tách khỏi PostgreSQL thường và trả lỗi sau cùng nếu phép thử mô hình thất bại. Thay thế hạn 2 giây phía trên bằng hạn 8 giây chỉ cho LocalAnalyzer với qwen2.5:0.5b ở 11434 theo D04.

Trong Chrome hỗ trợ quản lý gói tiếng nói, bật “Chỉ nhận dạng trên máy này”. Nếu hiện nút “Cài tiếng Việt”, bấm để trình duyệt tải gói vi-VN. Chờ báo sẵn sàng, xác nhận đồng ý rồi thử micro. Chỉ bật chế độ có thể gửi âm thanh đi khi chủ động chấp nhận dịch vụ nhận dạng của trình duyệt. Không cần cài thêm giọng đọc nếu Chrome đã thấy Microsoft An và nút thử loa hoạt động.

Với bản ZIP lấy trực tiếp từ GitHub, giải nén toàn bộ thư mục rồi chạy P507.cmd trong thư mục chứa tools. GitHub dùng LF, còn bản nguồn Windows có thể dùng CRLF. Khi đối chiếu requirements.lock và package-lock.json, quy đổi duy nhất cặp CRLF thành LF ở cả hai phía trong bộ nhớ. Dừng khi khác bất kỳ byte nội dung nào sau bước đó. Không ghi lại tệp khóa, không bỏ qua bước kiểm tra phiên bản hoặc kiểm tra hash lúc cài gói.

## Phân biệt lỗi máy chủ và lỗi phiên Windows (30/12/2026)

Mở P507-LLM.cmd khi máy đã có mô hình qwen2.5:0.5b trong Ollama. Kiểm tra nhãn ngay ở câu trả lời, vì khi không nạp được mô hình, chương trình dùng phân loại từ. Dùng P507-Stop.cmd trước khi đổi chế độ. Bộ mở kiểm tra khả năng tự kết nối TCP ở 127.0.0.1 trước khi tạo dữ liệu. Nếu gặp WinError 10013 khi kết nối, không liên tục khởi động lại hoặc xóa dữ liệu. Phiên chạy phải cho phép giao tiếp nội bộ. Kiểm tra riêng quyền dùng gói tiếng Việt, micro và giọng đọc. Bấm Hỏi để dùng bàn phím nếu nhận dạng chưa sẵn sàng.

## Thử lựa chọn thiết bị và nhận dạng tiếng Việt

Mở P507-LLM.cmd trong Windows có quyền kết nối nội bộ. Khi mở lại một phiên, kiểm tra mới câu AC 01 không lưu chỉ số. Chỉ nhận nhãn llm nếu câu trả lời thành công và thực sự dùng phân tích đó. Nếu đường hỏi chưa xác nhận, xem lại hồ sơ và trạng thái công khai. Không tự đặt lại dữ liệu đã chỉnh.

Trong vai hướng dẫn viên, chọn **So sánh** rồi **Gửi**. Với dữ liệu ban đầu, thử “Tìm thiết bị thay thế AC-02”. Mở nguồn và chỉ chuyển vai khi muốn. Nếu tình trạng đã đổi, hỏi lại. Chọn nhận dạng trên máy và cài gói vi-VN khi cần. Khi gói đang tải, tự kiểm tra tối đa mười lần cách nhau ba giây, sau đó dùng **Kiểm tra lại**. Sau lỗi ngôn ngữ cần chủ động đồng ý thu lại. Có thể nhập chữ bất kỳ lúc nào khi không thu.
