# DATN AIRC WebXR

Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm.

**`main` là baseline phát triển duy nhất.** [P507 R5 Compact](docs/decisions/P507-R5-ACTIVE-BASELINE.md) là baseline asset hiện hành. Xem [Project Status](docs/PROJECT_STATUS.md) để biết phiên bản đã tích hợp, ứng viên đang review và điều kiện nghiệm thu.

- [Chạy và trải nghiệm P507 trên Windows](docs/deployment/D09-OPERATIONS.md)
- [Hồ sơ chính thức D01–D09](docs/README.md)
- [Roadmap 2.0 và thứ tự triển khai](docs/ROADMAP.md)
- [Quy tắc làm việc](AGENTS.md)
- [Frontend](apps/web/README.md) · [Backend](apps/api/README.md) · [Công cụ và kiểm tra](tools/README.md)

## Chạy demo Windows

Sau khi [thiết lập môi trường một lần](docs/deployment/D09-OPERATIONS.md#khởi-chạy-windows-bằng-launcher), chạy từ root:

```powershell
python tools/airc_demo.py start
python tools/airc_demo.py stop
```

Website mở tại http://127.0.0.1:4173/. Để tạo tài khoản cho [/admin](http://127.0.0.1:4173/admin), chạy `python tools/airc_demo.py admin` từ root khi demo đang chạy rồi nhập mật khẩu tại prompt.
