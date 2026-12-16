# API AIRC

FastAPI Modular Monolith, SQLAlchemy, Alembic và PostgreSQL. [D04](../../docs/design/D04-SDD.md) mô tả ranh giới module, [D05](../../docs/design/D05-DATABASE.md) có schema, và [D06](../../docs/design/D06-INTERFACES.md) có REST/WS/CLI contracts. Dùng [D09](../../docs/deployment/D09-OPERATIONS.md) để xác minh DB, upgrade, onboard R5, bootstrap Admin và chạy demo.

## Điểm vào và ranh giới profile

| Vai trò | Đường thực thi |
| --- | --- |
| ACTIVE_PRODUCT | `app/main.py:create_app` lắp router theo `app/core/config.py`. Room Package yêu cầu `room_packages_local_enabled`. `product_visitor.py` yêu cầu thêm `product_visitor_enabled`. Questions/Feedback gắn flag tương ứng. `product_reports.py` cần Room Package, Admin và `product_reports_enabled`; xuất dữ liệu có guard riêng. Guest dùng factory riêng trong `app/guest_preview.py` với tập route đọc. |
| SHARED_RUNTIME | `app/modules/{catalog,state,realtime}`, database connection/session/models và chuỗi `alembic` giữ nghiệp vụ, schema và ranh giới dữ liệu. `main.py` đăng ký Status, Catalog, Realtime và State ở factory chính. |
| HISTORICAL_COMPATIBILITY | `visitor.py` và `visitor_reports.py` phục vụ fixture v1. Router legacy yêu cầu `visitor_synthetic_enabled`, báo cáo yêu cầu thêm Admin. Launcher local vẫn bật cờ v1 bên cạnh Visitor v2, xem D09. Giữ các revision Alembic và test legacy để tái lập đúng checkpoint. |
| TEST_ONLY | `tests/` có unit, PostgreSQL với database disposable, Guest, recovery, reports và restore. `test_visitor_postgres.py` xác nhận fixture legacy; `test_product_visitor.py`, `test_product_recovery.py` và `test_product_reports.py` xác nhận hợp đồng sản phẩm. |

[D06](../../docs/design/D06-INTERFACES.md) là nguồn contract. [D09](../../docs/deployment/D09-OPERATIONS.md) xác định cấu hình và trình tự vận hành.

## Cài và kiểm thử

Từ root với Python 3.13:

```powershell
py -3.13 -m venv .local/api-venv
$apiPython = (Resolve-Path .local/api-venv/Scripts/python.exe).Path
& $apiPython -m pip install --require-hashes -r apps/api/requirements.lock
& $apiPython -m ruff check apps/api
& $apiPython -m compileall -q apps/api/app apps/api/alembic apps/api/tests
Push-Location apps/api
& $apiPython -m pytest -q -m 'not postgres'
Pop-Location
```

PostgreSQL suite chạy từ apps/api. Chọn instance PostgreSQL dành riêng cho test, loopback, và cấu hình TEST_DATABASE_URL cho database cơ sở airc_foundation_test, AIRC_ALLOW_TEST_DATABASES=1. Runner tạo các database disposable có tên UUID. Đặt CHROME_BIN và chuẩn bị foundation build với VITE_TEST_DIAGNOSTICS=1 theo [Web README](../web/README.md). Owner-local P507_TEST_R5_BUNDLE cho phép kiểm thêm R5 canonical. CI định nghĩa profile database độc lập. Ca Chrome Admin của pytest ghi báo cáo vào thư mục riêng cho ca khi chạy local. Đặt P507_ADMIN_BROWSER_OUT nếu cần đường dẫn lưu rõ ràng. CI đặt biến này để tải artifact ở vị trí hiện có.

```powershell
Push-Location apps/api
& $apiPython -m pytest -v -m postgres --junitxml=../../.local/postgres.xml
Pop-Location
```

Startup không chạy migration hay seed. Revision 0008–0011 chỉ nhận database disposable `airc_test_catalog_<32 hex>` đã xác minh. Chạy checkout baseline 0007 nếu cần dùng môi trường legacy `airc_foundation` hoặc `airc_visitor_local`. Dùng một Uvicorn process cho broker. D09 mô tả cờ sản phẩm, readiness và thủ tục bảo trì.

[Runbook lịch sử Catalog/State/vertical slice và ví dụ CLI](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/apps/api/README.md)
