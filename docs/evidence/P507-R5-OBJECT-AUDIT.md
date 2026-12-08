# Bằng chứng đọc Room Package R5 và baseline tài liệu

**08/12/2026 · Khảo sát cấu trúc chỉ đọc, môi trường local**

- Remote GitHub xác nhận main tại `e6e019e2544ade162e805218b7d3082bafa8e7aa` (merge PR #44). PR #43, #41, #39 đã merge. PR #45 là Draft riêng. Nhánh UI remote ở `f5528c7`, worktree UI gốc ở `cccbec2` không có thay đổi theo git status. Không thấy nhánh remote có tên khớp *lab*. Stash chính không liệt kê bản ghi.
- Checkout chính ở `f9a3df9`. `repo_snapshot.txt` tồn tại untracked trước đợt này. Worktree tài liệu được tạo từ main đã đối chiếu. Không tìm thấy `BanSaoSo_GiangDuong2.html` trong hai vùng tài liệu local của đợt này.
- Kiểm hai tệp frozen theo [asset lock](../../experiments/p507-r5/asset-lock.json). GLB 17.423.320 byte, manifest 755.783 byte, SHA-256 cả hai khớp. [Baseline](../decisions/P507-R5-ACTIVE-BASELINE.md)

## Phương pháp

Đọc chunk JSON của GLB v2 chỉ sau kiểm hash. Duyệt scene mặc định, gán node vào `extras.survey_instance_id` gần nhất trên đường từ gốc; tính node có mesh, mesh index và material index theo tập ID chủ quản (kể cả lớp nền). Đối chiếu trường instances, collision_proxies, interaction_colliders, supports và visual_envelopes trong manifest. Kiểm [mapping adapter](../../apps/web/src/features/p507/mappingAdapter.ts), [runtime](../../apps/web/src/runtime/p507/stageShared.tsx), [visual alignment](../../apps/web/src/runtime/p507/visualAlignment.ts) và [nguồn Blender](../../experiments/p507-r5/generate_blender.py).

| Hạng mục | Quan sát |
| --- | --- |
| Scene | 443 node, 323 mesh, 57 material, 4 texture, 0 animation; không thấy URI ngoài ở buffers/images. Có 380 node mang mesh, trong đó 37 thuộc nền không có ID chủ quản. |
| Danh tính | 150 logical ID có node mesh, manifest có 152 instance gồm hai UNPLACED. Tag ID xác định phạm vi chọn, không bao hết phụ thuộc hiển thị. |
| Tài nguyên chia sẻ | 4 mesh index và 35 material index dùng qua nhiều nhóm chủ quản (bao gồm nền). Ẩn instance node có thể giữ tài nguyên chia sẻ; sửa trực tiếp material hoặc geometry có thể đổi nhóm khác. |
| Mẫu kiểm | Ghế A-01, bàn A01 và tủ thấp mỗi nhóm có 2 node mesh. TV lớn có 5. Máy pha cà phê 01 có một mesh trong assembly. R5 dùng contact shadow của một số bàn tách khỏi nhóm ID; sàn và các phần kiến trúc thuộc nền. |
| Va chạm và chọn | Manifest có 87 collision proxy, 291 interaction collider, 150 visual envelope và 6 nhóm supports. Collider không tự dời cùng scene mesh. Ghế có trạng thái runtime và swept geometry riêng. |
| Hiệu chỉnh runtime | Tủ tài liệu và kệ giày có transform mesh, contact shadow và collider tương ứng. Artwork bảng trắng gắn vào nhóm, một số artwork logo thay node, ảnh khung dùng atlas. Đồ trên bàn được tạo ở tọa độ phòng và merge theo màu. |

Hệ quả là khả năng tìm một logical root có thể kiểm bằng dữ liệu frozen. Khả năng ẩn hoặc di chuyển trọn vẹn cần đối chiếu chủ sở hữu bóng, vật thể phụ thuộc, phần ghép, collider và visual alignment. Đợt này giữ toàn bộ nhóm R5 trong lớp nền và dùng mô hình độc lập cho lớp động. Khảo sát này không xuất lại GLB, không chạy thử di chuyển phần baked, không đo FPS hoặc xác nhận tương ứng tài sản thật.
