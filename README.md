# DATN AIRC WebXR

Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm.

**Ứng viên phát triển duy nhất** là Draft PR #39 với P507 R5 Compact. Bản chạy Windows loopback có Home, Spaces, Viewer tại `/visit/p507` và Admin tại `/admin`. Phạm vi đã kiểm là local/synthetic. Xem tình trạng review, findings và các điều kiện nghiệm thu trong hồ sơ dự án. [Draft PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39) · [PROJECT_STATUS](docs/PROJECT_STATUS.md).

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
