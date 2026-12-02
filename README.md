# DATN AIRC WebXR

Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm.

**`main` là baseline phát triển duy nhất.** P507 R5 Compact chạy trên Windows loopback với Home, Spaces, Viewer tại `/visit/p507` và Admin tại `/admin`. Baseline kỹ thuật `9d11cb8` bao gồm P507 R5 Compact và Visual Alignment đã được chủ dự án chấp nhận về bố cục và hình thức mô phỏng. Các luồng Catalog, Visitor và Admin được kiểm chứng trong phạm vi local/synthetic. [PR #41](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41) · [PROJECT_STATUS](docs/PROJECT_STATUS.md).

- [Chạy và trải nghiệm P507 trên Windows](docs/deployment/D09-OPERATIONS.md)
- [Hồ sơ chính thức D01–D09](docs/README.md)
- [Roadmap 2.0 và thứ tự triển khai](docs/ROADMAP.md)
- [Quy tắc làm việc](AGENTS.md)

## Chạy demo Windows

Sau khi [thiết lập môi trường một lần](docs/deployment/D09-OPERATIONS.md#khởi-chạy-windows-bằng-launcher), chạy từ root:

```powershell
python tools/airc_demo.py start
python tools/airc_demo.py stop
```

Website mở tại http://127.0.0.1:4173/. Để tạo tài khoản cho [/admin](http://127.0.0.1:4173/admin), chạy `python tools/airc_demo.py admin` từ root khi demo đang chạy rồi nhập mật khẩu tại prompt.
