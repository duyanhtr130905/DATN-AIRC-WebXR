# M5 · Hồ sơ kỹ thuật Mobile WebXR và Guest Preview

Baseline main `a92201c9a7061f218d7ee95e43b8da9802fe2dd1`, baseline kỹ thuật `9d11cb88689d843ebe1e53d7a5c4c4ad663c7576`. Ba workflow sau merge PR #42 qua. Checkout làm việc tách riêng.

## G1 · Bản đồ tái sử dụng trước triển khai

| Trách nhiệm | Implementation hiện có | Điểm tích hợp |
| --- | --- | --- |
| Room Context và revision | `room_packages.py` tra revision active và mapping PostgreSQL. P507 lấy identity từ descriptor versioned. | Dùng lại projection và kiểm descriptor, revision, mapping với chính sách Guest ở biên. |
| Tải mô hình | `p507/load.ts` và `roomAsset.ts` kiểm checksum, GLB, manifest, bounds và giải phóng scene. | Guest dùng URL bundle theo descriptor. Local giữ URL của Vite. |
| Sẵn sàng và session | `P507Stage` cấp renderer cho `session.ts`. `ViewerPage` gọi action entry trực tiếp từ click. | Làm rõ nút chính và trạng thái đóng. Chỉ bắt đầu khi scene sẵn sàng. |
| Placement và selection | `Immersive` dùng hit-test, scale 0,08, mặt cắt, raycast và cleanup theo session. | Giữ hình học, transform và quyền sở hữu tài nguyên. Cải thiện chỉ dẫn. |
| Catalog và State | `useP507DigitalTwin` đọc Rooms, Objects và room state, rồi subscribe WS. | Dùng projection đọc hiện có với database chỉ chứa fixture đã xác nhận và WS giới hạn P507. |
| Admin và Visitor | FastAPI có router và flags riêng, UI nhận capability qua Room Context. | Guest đăng ký router đọc cần thiết và tắt probe legacy Visitor. |
| Vận hành | `airc_demo.py` điều khiển local. `p507_cli` onboard descriptor pinned trên database disposable. | Guest có tiến trình loopback riêng, dùng lại CLI và frontend build Vite cùng source. |

Guest phục vụ frontend và API cùng origin bằng FastAPI sau HTTPS gateway. R4/R5, UUID, schema, launcher local, Web3D và VR giữ contract hiện hành. Publication P507 và bằng chứng thiết bị do chủ dự án xác nhận.
