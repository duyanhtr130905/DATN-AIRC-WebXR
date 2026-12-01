# API AIRC

FastAPI Modular Monolith, SQLAlchemy, Alembic và PostgreSQL. [D04](../../docs/design/D04-SDD.md) mô tả ranh giới module, [D05](../../docs/design/D05-DATABASE.md) có schema, và [D06](../../docs/design/D06-INTERFACES.md) có REST/WS/CLI contracts. Dùng [D09](../../docs/deployment/D09-OPERATIONS.md) để xác minh DB, upgrade, onboard R5, bootstrap Admin và chạy demo.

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

PostgreSQL suite chạy từ apps/api. Chọn instance PostgreSQL dành riêng cho test, loopback, và cấu hình TEST_DATABASE_URL cho database cơ sở airc_foundation_test, AIRC_ALLOW_TEST_DATABASES=1. Runner tạo các database disposable có tên UUID. Đặt CHROME_BIN và chuẩn bị foundation build với VITE_TEST_DIAGNOSTICS=1 theo [Web README](../web/README.md). Owner-local P507_TEST_R5_BUNDLE cho phép kiểm thêm R5 canonical. CI định nghĩa profile database độc lập.

```powershell
Push-Location apps/api
& $apiPython -m pytest -v -m postgres --junitxml=../../.local/postgres.xml
Pop-Location
```

Startup không chạy migration hay seed. Revision 0008 bổ sung projection Room Package và chỉ nhận database disposable `airc_test_catalog_<32 hex>` đã xác minh. Môi trường baseline được cấp quyền dùng `airc_foundation` hoặc `airc_visitor_local` dừng tại `0007_visitor_terminal_capacity`. Dùng một Uvicorn process cho broker. Xem readiness và thủ tục dừng trong D09.

[Runbook lịch sử Catalog/State/vertical slice và ví dụ CLI](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/apps/api/README.md)
