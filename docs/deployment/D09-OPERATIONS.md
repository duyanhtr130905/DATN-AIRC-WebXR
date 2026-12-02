# D09 — Triển khai, hướng dẫn sử dụng và bảo trì

**Phiên bản 1.3 · 03/12/2026 · IN_REVIEW**

[Baseline hiện hành](../PROJECT_STATUS.md) · [Checkpoint hồ sơ](../evidence/RESTRUCTURE.md#checkpoint-và-nguồn-xuất-bản)

## Cài đặt và khởi chạy cho người vận hành

### Khởi chạy Windows bằng launcher

Chuẩn bị một lần từ thư mục repository. Các lệnh bên dưới dùng `D:\Code\DATN` làm ví dụ trên máy phát triển. Dùng Python 3.13, Node 22.12–22.x, PostgreSQL 18 và trình duyệt hỗ trợ WebGL. Cài [môi trường API](../../apps/api/README.md#cài-và-kiểm-thử) tại `.local/api-venv` và chạy `npm.cmd ci --ignore-scripts --no-fund --prefix apps/web`. Đặt hai tệp đã được cấp quyền `P507_R5_PROPOSAL.glb` và `asset-manifest.json` trong `.local/p507-r5/served`. Launcher nhận PostgreSQL 18 từ bản cài chuẩn, bundle portable hiện có hoặc PATH. Đặt `PG_BIN_DIR` trỏ tới thư mục bin nếu dùng đường dẫn khác.

```powershell
python tools/airc_demo.py start
python tools/airc_demo.py stop
```

Lệnh start mở http://127.0.0.1:4173/ sau khi API, proxy và P507 sẵn sàng. Dùng `--no-browser` cho phiên kiểm tự động. Chạy start lần nữa khi đang chạy sẽ dùng lại cùng phiên. Cổng PostgreSQL 55497, API 8000 và website 4173 đều bind 127.0.0.1. Nếu cổng bận, xem thông báo và kiểm tiến trình đang chiếm cổng trước khi chạy lại.

Để tạo tài khoản Admin lần đầu, giữ demo đang chạy và nhập mật khẩu riêng 14–256 ký tự tại prompt. Sau đó đăng nhập `demo_operator` tại http://127.0.0.1:4173/admin. Có thể chọn tên mới bằng `--username` nếu tên mặc định đã dùng. Launcher giữ tài khoản và dữ liệu giữa các phiên chạy.

```powershell
python tools/airc_demo.py admin
```

Launcher giữ cụm demo và các log tại `.local/airc-demo`. Mật khẩu PostgreSQL của cụm demo được bảo vệ bằng Windows DPAPI theo tài khoản đã tạo. Giữ thư mục và cấu hình database cùng nhau. Launcher báo lỗi khi nhận diện cụm thất bại hoặc dữ liệu đã tạo bị thiếu. Xem `launcher.log`, `frontend.log` và `postgres.log` trong thư mục đó. Các bước bên dưới phục vụ chạy thủ công và diagnostics trên cụm riêng.

## Hướng dẫn sử dụng cho khách và Admin

**Khách.** Mở bản preview loopback cổng 4173, đi từ Home tới Spaces và chọn P507. Chọn từ danh sách hoặc raycast để đọc inspector. Chọn AR/VR khi nút capability hiện sẵn sàng. Khi canvas lỗi, dùng danh sách hoặc thử tải lại asset. Nếu dữ liệu stale, chờ reconnect hoặc dùng nút làm mới Catalog.

**Operator.** Mở /admin, đăng nhập bằng tài khoản local đã bootstrap. Dùng tab Catalog để sửa hoặc archive, dùng State/History để ghi manual private và đọc version. Khi 409, xem phiên bản mới trước khi áp lại draft. Báo cáo/CSV/JSON chỉ phục vụ fixture synthetic. Thoát bằng logout.

**Developer.** Chạy guard DB, migration, onboarding và readiness trước khi mở frontend. Dùng từng terminal cho PostgreSQL, FastAPI và Vite. Khi đổi từ DEV sang built preview, đặt lại origin theo cổng 4173 và build theo lệnh ở trên. Dừng Vite và API trước, xác nhận đúng thư mục khi dừng cụm test.

**Kiểm thử.** Chạy theo D08 với một DB disposable riêng và lưu JUnit. Các query mode `/?mode=offline`, `/?mode=p507`, `/?mode=p507-visit`, `/?mode=admin` là điểm vào diagnostics. Chỉ dùng fixture synthetic cho test Visitor, ghi rõ DEV hoặc preview và HEAD trong evidence.

## Vận hành nâng cao cho developer

### Chạy P507 R5 Compact thủ công trên Windows

Dùng checkout `D:\Code\DATN`, Node 22.12–22.x, Python 3.13, Chrome, Vite và PostgreSQL 18. Chuẩn bị môi trường Python theo [runbook API](../../apps/api/README.md). Chạy với bundle R5 owner-local đã được cấp quyền.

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

## Onboarding và backend

```powershell
& $demoPython -m app.modules.p507_cli --confirm-database $demoDb --authorize-synthetic p507-r5-synthetic-v1 --onboard-bundle $r5Bundle --package-action activate
if ($LASTEXITCODE) { throw 'R5 Catalog onboarding failed' }
# Chạy bootstrap nếu trình diễn Admin, nhập mật khẩu tại prompt.
& $demoPython -m app.modules.admin_bootstrap --confirm-database $demoDb --username demo_operator
& $demoPython -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Receipt sau commit ghi `matched: 150` và `package_active: true`. Với database demo cũ có 121 ID, áp dụng migration 0008 trên database disposable rồi chạy onboarding. Transaction bổ sung ID thiếu và ghi projection. Mặc định CLI chỉ register. Dùng `--package-action retire` cùng descriptor để rút revision khỏi Room Context và giữ lịch sử. Viewer cục bộ còn có thể mở bundle R5 đã cài qua adapter riêng.

### Frontend và readiness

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

Chạy demo hai phòng trên Windows với cụm PostgreSQL riêng. Dùng bundle TESTROOM đã assemble theo [mẫu kỹ thuật](../m6/README.md) và đặt biến môi trường `AIRC_ROOM_TEST_BUNDLE` trỏ vào thư mục đó. Từ gốc repository chạy:

```powershell
npm.cmd --prefix apps/web run build:p507-local
node apps/web/tests/product-ui-real-e2e.mjs --preview --product-visitor --product-submissions --product-reports --room-viewer
```

Ca Chrome mở P507, bắt đầu ghi phiên, chuyển nội bộ sang `/visit/testroom`, chọn thiết bị rồi trở lại `/visit/p507` và kết thúc. TESTROOM chỉ được kích hoạt trong DB kiểm thử, nằm ngoài danh sách Spaces và KPI. Launcher mặc định tiếp tục mở P507.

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

## Trình tự trình diễn sản phẩm

1. Truy cập `http://127.0.0.1:4173/`, từ Home sang Spaces (`/spaces`) và mở `/visit/p507`.
2. Kiểm canvas, list, inspector và trạng thái mapping/provenance. Trên XR khả dụng, kiểm vào, điều hướng, thoát và trở lại Web3D.
3. Mở tab Phiên, opt-in, chọn đối tượng, reload và kết thúc phiên. Tab Câu hỏi/Đánh giá dùng đồng thuận riêng.
4. Mở `/admin`, xử lý câu hỏi, xem đánh giá, chi tiết phiên và báo cáo theo ngày/phòng. Chọn xuất tổng hợp hoặc chi tiết khi có quyền. Fixture M4 có lối DEV riêng.

### Bài kiểm kỹ thuật DEV

| Đường vào diagnostic | Phép kiểm kỹ thuật |
| --- | --- |
| http://127.0.0.1:5173/?mode=offline | Xoay cảnh, chọn khối mẫu. Khi bật M4, bấm đồng ý, chọn khối, mở/ẩn thông tin. Dừng API trong lúc trang vẫn mở, thực hiện thêm thao tác và kết thúc. Khởi động lại API, bấm thử đồng bộ nếu cần, kiểm trạng thái đã kết thúc rồi mở lượt mới. |
| http://127.0.0.1:5173/?mode=p507 | Chọn phòng và vật thể, đối chiếu stable ID và nhãn nguồn synthetic. Dùng CLI `--observation` với revision R5 và DB disposable để công bố quan sát synthetic. Đọc [contract nhập quan sát](../m3/P507-SYNTHETIC-PRODUCT-DATA-V1.md). |
| http://127.0.0.1:5173/?mode=p507-visit | Chọn từ canvas hoặc danh sách, kéo để nhìn, WASD khi canvas có focus, thử reset và lối đi ngắn phía tây. Nút vào AR/VR phụ thuộc runtime có hỗ trợ. |
| http://127.0.0.1:5173/?mode=admin | Đăng nhập bằng tài khoản vừa bootstrap, chọn bản ghi synthetic và nhập quan sát có nguồn và timestamp. Vào báo cáo phiên, lọc theo ngày UTC, kiểm số sự kiện và tải CSV/JSON. |

Khi API mất kết nối nhưng Vite còn chạy, vẫn có thể reload để kiểm hàng đợi M4. Khi Vite cũng tắt, mở lại Vite cùng origin trước khi reload. Nếu mất mã phiên, giữ dữ liệu đang chờ đến khi quyết định xử lý. Trạng thái 413 cho biết batch bị từ chối và dữ liệu chưa ACK vẫn còn trên trình duyệt. Tại cổng sai hoặc thiếu /api/ready, kiểm port, DATABASE_URL và Vite proxy. Lỗi Admin/visitor 403 cần kiểm loopback và origin đã cấu hình cho profile đang chạy (DEV 5173, preview 4173). Nếu asset unavailable, kiểm lại bundle và hash theo runbook. Khi WebGL không khả dụng, dùng danh sách.

Kết thúc buổi demo, đăng xuất Admin và Ctrl+C ở cửa sổ Vite/API. Nếu đã tạo cụm riêng, dùng `pg_ctl -D <đúng-thư-mục-cụm-demo> -m fast -w stop`. Đóng cửa sổ PowerShell chứa cấu hình DB. Dùng profile Chrome demo riêng nếu cần dọn dữ liệu site, và chỉ dọn khi đã xác nhận các phiên cần giữ hoặc đã xuất báo cáo. Giữ database dùng riêng để đối chiếu, hoặc xóa thủ công sau khi chủ dự án xác nhận đúng cụm/thư mục và không còn cần dữ liệu.

Chrome/IWER kiểm kỹ thuật qua XR mô phỏng. SwiftShader là render phần mềm. Phép thử Galaxy A17/HMD và KPI Web3D 30 FPS/VR 72 FPS cần thiết bị và protocol riêng. [Hồ sơ thiết bị và vault lịch sử](../closure/SECURE-DEVICE-AND-VAULT.md)

## Bảo trì và phục hồi cho developer

- Xem topology AS-IS trong [D04](../design/D04-SDD.md). Build foundation dùng npm run build, preview local product dùng npm run preview:p507-local với DB/API/R5 đủ điều kiện. Cổng 4173 dùng origin tương ứng.
- Operator xác thực lại khi 401. Khi 409, xem phiên bản mới trước khi áp lại thay đổi. Chọn đúng tab báo cáo sản phẩm hoặc scope M4 khi đối chiếu dữ liệu.
- Sau nâng cấp, sao lưu DB cần giữ bằng công cụ PostgreSQL được owner chấp thuận, xác minh quyền truy cập, thử restore sang DB tách riêng, kiểm Alembic revision và registry trước mở demo. Phục hồi tài nguyên R5 theo asset lock và provenance. R4 dùng hồ sơ lịch sử riêng.
- Tái lập preview E2E bằng `npm.cmd run build:p507-local --prefix apps/web` rồi `node apps/web/tests/product-ui-real-e2e.mjs --preview --product-visitor --product-submissions --product-reports`. Đặt API_PYTHON, PG_BIN_DIR và CHROME_BIN nếu đường dẫn khác. Chạy không có `--preview` để kiểm Vite DEV và fixture M4/report. Runner dùng cụm PostgreSQL disposable riêng.
- Kiểm thay đổi theo [D08](../testing/D08-TEST-RTM.md), cập nhật [trạng thái](../PROJECT_STATUS.md) và lưu bằng chứng đúng HEAD. Không dùng database thật cho test hoặc demo.

### Bảo trì dữ liệu synthetic

Dùng database loopback disposable đã xác nhận theo bước migration. Lệnh sau chỉ đếm bản ghi đủ điều kiện. Sau khi kiểm đúng database, thêm `--apply` để chạy cleanup có giới hạn. Cấu hình demo dùng 30 ngày cho phiên và 90 ngày cho lượt gửi. CLI giữ tombstone cần cho replay và dọn proof đã hết hạn. Catalog, State, audit và Visitor v1 nằm ngoài cleanup.

```powershell
& $demoPython -m app.modules.product_maintenance --confirm-database $demoDb
```

### Sao lưu và thử phục hồi

Trên cụm PostgreSQL dành riêng cho demo, xác minh lại database nguồn bằng tên, cổng và SQL `current_database()`. Với PostgreSQL client tools đầy đủ, dùng `pg_dump --format=custom` vào thư mục được phép rồi dùng `pg_restore --single-transaction --exit-on-error` vào database disposable mới có tên riêng. Kiểm revision, Catalog UUID, mapping lịch sử, Visitor, Questions, Feedback, constraints và báo cáo sau restore. Bản dump có thể chứa digest và nội dung thử nghiệm nên giữ ngoài Git và ngoài evidence chia sẻ. Bài kiểm `test_product_restore.py` luôn có ca logical. Đặt `AIRC_PG_CLIENT_BIN` trỏ đến thư mục chứa cả pg_dump và pg_restore tương thích để bật ca native. Test native so lược đồ sau replay, từng hàng, Room Context, Analytics và nội dung JSON/CSV trên đích. Phép thử chạy dữ liệu fixture trên DB disposable riêng.

## TO-BE

Production hosting, quyền truy cập ngoài loopback, retention/backup của dữ liệu thật và release khách thật cần quyết định owner/AIRC. Bộ cấu hình hiện hành phục vụ local. [Visitor policy](../closure/VISITOR-POLICY.md)
