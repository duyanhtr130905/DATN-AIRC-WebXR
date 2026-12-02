# Hạ tầng phát triển cục bộ

Không tự cài Docker. Nếu máy có Docker: copy root `.env.example` thành root `.env` (ignored), tự đặt POSTGRES_PASSWORD riêng; Compose chặn password rỗng. Từ root:

```powershell
docker compose --env-file .env -f infra/compose.yml config --quiet
docker compose --env-file .env -f infra/compose.yml up -d
```

PostgreSQL 18.7 bind `127.0.0.1:55432`; project `datn-airc-foundation`, volume `airc_foundation_pg18` dành riêng. Không privileged, không mount ổ C/D. Set DATABASE_URL trong `.env` theo mẫu, percent-encode password; khởi động lại API để nhận config. Kiểm `/api/ready` trước khi dùng DB.

Chạy migration và seed tường minh trên database dành riêng đã được xác minh. [D09](../docs/deployment/D09-OPERATIONS.md) có cách setup/confirm database và dùng Alembic hiện hành. Khởi động API kiểm readiness và quản lý kết nối.

Dừng an toàn: `docker compose --env-file .env -f infra/compose.yml stop`. Có thể down container/network khi cần, **không dùng down -v**, không xóa volume. Ctrl+C API/Vite riêng. Không prune/reset/DROP, không tắt service khác nếu cổng đang bận.

Nếu thiếu Docker/PostgreSQL: backend vẫn chạy health200/ready503, unit/build/browser không DB vẫn kiểm được; integration PostgreSQL local BLOCKED. CI dùng PostgreSQL service độc lập. Không deployment hoặc production secrets.
