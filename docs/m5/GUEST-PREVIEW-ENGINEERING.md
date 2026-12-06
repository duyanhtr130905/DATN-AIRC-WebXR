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

## Khắc phục sau thẩm định

- REST, bundle và các lần đọc snapshot, visibility, replay đều kiểm package và tập định danh trong cùng giao dịch PostgreSQL chỉ đọc với cùng snapshot. Drift làm dừng đọc hoặc đóng luồng realtime. Sau khi phục hồi fixture hợp lệ, yêu cầu mới có thể tiếp tục. Tài nguyên frontend lấy từ manifest của bản build Guest.
- XR giữ quyền mở phiên xuyên chuyển route khi trình duyệt còn đang xử lý. Chuyển nền trong lúc chờ cấp quyền đánh dấu yêu cầu cũ để đóng ngay nếu được cấp muộn. Sau khi cấp, dùng trạng thái visibility của phiên để điều khiển tương tác. Rời route, đổi renderer hay mất context kết thúc quyền sở hữu cũ.
- CI dùng Room Package trung tính sinh bằng assembler hiện có và PostgreSQL loopback riêng để kiểm drift. Playwright chạy kiểm giao diện Guest của bản build và thử vòng đời với thời điểm grant điều khiển được. R5 owner-local vẫn dùng cho sự kiện đặt mô hình, chọn và thao tác VR với hình học thật.
- Capability của Room Context quyết định các tab ghi trong giao diện Guest. Viewer cục bộ tiếp tục hiển thị các chức năng và trạng thái hiện hành của profile local.

## Kiểm tra tích hợp và tự review

- Guest chỉ chạy sau khi bật tường minh. FastAPI dùng cùng renderer và handler Room Package, Catalog, State và realtime. Chính sách tuyến, HTTP method, Host và Origin tách ở ASGI. Giữ guard loopback trên router local. Uvicorn bỏ diễn giải proxy header. Class GuestAccess chỉ nhận HTTP GET và WS đọc đúng phòng.
- Cơ sở dữ liệu Guest được khởi tạo qua Alembic và CLI hiện hành, xác minh room, revision, Catalog và bundle khi tiến trình khởi động. Các kết nối ứng dụng dùng transaction PostgreSQL chỉ đọc. Build Guest từ cùng mã nguồn, bỏ các entry của Admin, offline, diagnostics và emulator của XR. Không thêm dependency, migration hoặc tài sản mô hình.
- Chỉ Viewer hiện hành quản lý cảnh và phiên WebXR. Sau khi cảnh vẽ frame đầu tiên, action AR gọi WebXR trên cùng call stack của thao tác chạm. Kiểm tra lúc đóng và kiểm thế hệ của request bảo vệ trường hợp rời trang, đổi renderer hoặc mất context trong lúc request đang chờ.
- Build local baseline có 74 tệp assets với 8.300.821 byte. Build Guest có 53 tệp với 2.046.879 byte. Đây là hai cấu hình build, gồm các chunk tải theo yêu cầu. Dung lượng tải một lượt cần đo trên thiết bị và mạng tương ứng. Chrome mô phỏng ghi nhận một canvas và hai lượt đọc bundle khi vào P507. Kết quả này không dùng để nghiệm thu FPS hay định lượng cải thiện tốc độ trên điện thoại.
- Browser Guest chạy FastAPI, PostgreSQL và bundle R5 thật trên loopback; riêng kết quả cấp quyền đến từ fixture trình duyệt. IWER chứng minh hit-test, placement và selection trên mặt bàn tổng hợp. Kiểm đầy đủ Galaxy A17 5G và quyền HTTPS vẫn mở. CI và review độc lập theo SHA được ghi trong bàn giao.
