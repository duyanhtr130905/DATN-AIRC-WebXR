# Trạng thái dự án

**01/01/2027 · Sau 245153f · PARTIAL.** Cây Windows 5028fb5 khớp bản bàn giao. Đối chiếu đủ 117 ca PostgreSQL, 8 ca Product và 10 lượt M4 đã báo cáo. Tái hiện giới hạn khi mất dấu mốc ghi. Chủ dự án duyệt dùng IndexedDB riêng cho mốc M4. Bộ 160 câu chữ đạt 95 trước sửa và 137 khi hồi quy. Không dùng làm điểm độc lập sau tinh chỉnh.

**Review 3ae6528 · PARTIAL.** Truy vấn “ở 508” và “phòng 507 và 508” vẫn trả AC-02 của P507. M4 nuốt lỗi ghi sau khi nhận khóa. Cần hồi quy độc lập trên bản sửa. Chưa xác nhận an toàn nếu tab ghi đóng trước khi tab khác nhận mốc hoặc nhìn thấy dữ liệu mới.

**01/01/2027 · TC-18 · PARTIAL.** Review #52 phát hiện câu hỏi vị trí tại P.508 vẫn chọn AC-02 của P507. Kiểm tra trước khi tích hợp. Trên Windows, TypeScript và 109 ca web đã đạt ở b86fa82. Bốn ca CLI riêng gồm JSON hợp lệ, JSON lỗi, thoát lỗi và treo sau biên nhận cho kết quả dự kiến.

**01/01/2027 · Review sau daf054f · PARTIAL.** Kiểm lại cửa sổ ghi M4 khi chờ Web Lock và phân biệt tiến trình CLI thoát với đóng luồng chẩn đoán. Giữ các mốc kiểm tra bên dưới theo đúng SHA. Chưa có review độc lập hay kết quả thiết bị thật.

**01/01/2027 · P507 c93b12e · PARTIAL.** [Kết quả và giới hạn](testing/D08-TEST-RTM.md) gồm CI 5/5, Windows PostgreSQL 116/116, M4 10/10 liên tiếp, Product 8/8 trên eb09948 và kiểm tra tư vấn thiết bị nhóm. Đã kiểm lại ca ngắt PostgreSQL. Còn rủi ro quá hạn khi chạy đồng thời. Chờ review độc lập trên bản bàn giao. Các kết quả trước đây bên dưới là lịch sử.

**01/01/2027 · Tích hợp trên 8280bf6 · PARTIAL.** Bản vá Windows 30ef02b có 10/10 lượt M4 với 120 ID và 8/8 Product có WebGL phần mềm theo hồ sơ bàn giao. PostgreSQL 115 đạt, 1 lỗi khi mô phỏng ngắt DB. Tái hiện nguy cơ ghi đè khi đóng tab ghi và cho tab còn mở đọc dữ liệu cũ 80 ms. Đối chiếu lại theo D08 sau sửa. Các mốc bên dưới là lịch sử.

## M4 · Ghi hàng đợi từ nhiều tab · PARTIAL

[Đo trên 5fcf9d3](testing/D08-TEST-RTM.md) xác nhận hai tab có thể đọc cùng bản cũ dù đã dùng Web Locks. Cần kiểm chứng lại trên SHA bàn giao và review độc lập. Không nâng KPI hoặc thay đổi quyền dữ liệu.

## P507 · Windows từ 8280bf6 · PARTIAL

Ngày 01/01/2027, Product có WebGL đạt 8/8 ở `f772164`. Chrome dựng R5 bằng SwiftShader. Admin tìm đúng phiên và xuất sáu sự kiện. Xem [D08](testing/D08-TEST-RTM.md) để phân biệt chỉ số Agent, lỗi môi trường và ca M4. Chưa kết luận nguyên nhân lỗi khởi động lại API hay mất ID. Giữ Draft #52 và chờ review độc lập.

## P507 · Tích hợp chọn lọc bản vá Windows trên 23b293e · PARTIAL

Bản vá ngoài kho có sáu tệp. Đối chiếu mã băm trước và sau áp dụng, tái hiện ba lỗi trong sáu ca bổ sung và kiểm lại 185 ca hội thoại, so sánh trên bản vá gốc. Chọn giữ các kiểm tra Product và mở rộng xử lý ngữ cảnh theo [D08](testing/D08-TEST-RTM.md#thử-nghiệm-hội-thoại-p507). Chưa xác minh lịch sử commit ngoài kho. Các số liệu Windows bên dưới và trong D08 gắn với từng bản chạy, không tự chuyển sang bản tích hợp. M4 còn lỗi chưa ổn định. Không nâng trạng thái KPI.

## P507 · Rà soát cuối ngày 31/12/2026 · PARTIAL

Sau 7a3b17f, [đặc tả 8a2fcf9](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/8a2fcf9705e074c556a1058a337a8e32ff6d3fe5) đi trước [thay đổi 3904347](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/390434746648507fe05cbc8e98afd26243369c3c). Windows kiểm tra Web 104 ca, API 215 ca chọn lọc và tóm tắt thực địa 5 ca. Ba chế độ dựng đạt. Kiểm tra giao diện ở 320, 390, 1440 px dùng Chrome, GLB và manifest khớp mã băm, phản hồi API mô phỏng. TCP loopback bị chặn 10013. Không công nhận kết quả thiết bị thật, khảo sát, phiên tích hợp Windows hoặc đánh giá độc lập. Mục [4.2.15](m7/THESIS-DRAFT.md) giải thích việc chuyển tập 24 câu sang hồi quy. Các mốc bên dưới là lịch sử.

## P507 · 31/12/2026 · PARTIAL

Trên nền e02103a, đặc tả 8b2fca1 và triển khai 8bc943c bổ sung câu hỏi nói tự nhiên, kiểm tra nguồn, đo theo bốn vai và phân biệt kết quả có minh chứng. Hai tệp R5 tại máy kiểm tra khớp SHA-256 trong Room Package. Kết nối thử tới chính cổng đang lắng nghe trên loopback Windows bị từ chối với mã 10013. Không có căn cứ xác nhận phiên chạy chung R5, PostgreSQL, Qwen và âm thanh thật. Xem [số liệu theo vai](m7/THESIS-DRAFT.md) và [điều kiện demo](m7/THESIS-AND-DEMO.md). Các mốc bên dưới là lịch sử.

## P507 · Kiểm tra lựa chọn thiết bị · 30/12/2026 · PARTIAL

Mốc [5177677](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/5177677b2c91b41a525b89f5cf666a4bba2feff8) đã qua 5 tác vụ CI, gồm PostgreSQL 18.7 và Qwen với tín hiệu thoại mô phỏng. Trên 24 câu thử, luật đúng 18, phân loại từ đúng 22, cấu hình kết hợp Qwen đúng 21. Duy trì phân loại từ làm mặc định. Đã triển khai trên 65b0eee theo [D08](testing/D08-TEST-RTM.md), mã DEC-P507, gồm so sánh, tìm thiết bị thay thế và phục hồi nhận dạng. Chưa nghiệm thu độc lập, chưa có phiên R5 kết hợp micro thật, suy luận và PostgreSQL trên máy đích. Kiểm tra R5 tại 65b0eee phát hiện vùng đọc hẹp khi có cảnh báo đồng bộ. Đã kiểm tra lại chiều cao vùng đọc trên ba kích thước bằng bản dựng với mô hình R5 và phản hồi thử, xem DEC-P507-07. Các mốc dưới đây là lịch sử.

### P507 · Mở rộng lần chạy với PostgreSQL và giọng nói

**29/12/2026 · 5a90656 · PARTIAL**. [CI ứng dụng](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52523327702/job/162498036950) đã chạy Chrome, FastAPI, PostgreSQL 18.7 và Ollama 0.40.16 với qwen2.5:0.5b. Ca AC 01 đạt cả ở chế độ LLM và chế độ phân loại từ độc lập. Bản chép và giọng phát được mô phỏng. Đã kiểm GLB R5 riêng ở hai độ rộng với HTTP mô phỏng. Cần chạy đồng thời GLB riêng, PostgreSQL và micro, loa thật trên máy Windows. Chưa có kết quả chất lượng độc lập hoặc KPI mới. Xem [RTM](testing/D08-TEST-RTM.md) và [vận hành](deployment/D09-OPERATIONS.md).

## Draft #52 · Gói 2 và nền tảng Gói 3 · PARTIAL

**29/12/2026 · P507 và hồ sơ bảo vệ.** Tại 5cc93f3, CI đạt 5/5. Chế độ phân loại từ trong tiến trình là lựa chọn riêng cho thử nghiệm. Với 24 câu diễn đạt lại, luật đạt 18 và cấu hình kết hợp đạt 22. Kết quả giới hạn ở hai máy lạnh và dữ liệu tổng hợp. Tại a43e345 đã sửa tràn ngang của ô phiên trên Tổng quan. [Phương pháp và số đo](testing/D08-TEST-RTM.md#đối-chứng-p507-tại-5cc93f3) · [Phân tích lỗi](m7/THESIS-DRAFT.md#429-phân-tích-lỗi-trên-hai-tập-câu-tiếng-việt). Còn chờ kiểm Product R5 đồng thời với PostgreSQL, thiết bị thật, người tham gia, đánh giá chất lượng LLM và thẩm định độc lập. 13 KPI giữ nguyên, 7 một phần và 6 chưa đủ điều kiện.

**UC-22/23 · 29/12/2026.** Đã kiểm luồng hỏi, làm rõ, đổi trạng thái và xác nhận lại trên Chrome với PostgreSQL tạm tại e723bc3. Bản 211a58d sửa tiêu điểm trên màn hình hẹp. Trang chủ, danh sách phòng, Viewer và quản trị cùng dùng phạm vi P507. Tách truy vấn thống kê theo phiên bản và giữ nguyên quyền truy cập. [Kết quả, môi trường và giới hạn](testing/D08-TEST-RTM.md#đối-chứng-p507-ngày-29-12-2026). Giữ mặc định tắt Agent, chưa nghiệm thu Product toàn tuyến.

**UC-22 · Đo theo bước, 28/12/2026.** Tại d7c05b2, Viewer phân biệt vai tiếp nhận và vai tạo từng bước. Hành trình giới thiệu phòng rồi gặp giảng viên có hai vai thực thi riêng, yêu cầu khách xác nhận trước khi chuyển. Đóng phiên đo làm mất hiệu lực đề xuất. [Kiểm thử và giới hạn](testing/D08-TEST-RTM.md#đối-chứng-tại-d7c05b2). Chờ đánh giá độc lập, Product R5 toàn tuyến và thiết bị thật. Giữ mức PARTIAL.

**UC-22 · Đối thoại nối tiếp.** Mã 2eb8cc5 bổ sung tham chiếu tự nguyện trong tối đa năm phút, chỉ số theo vai tiếp nhận và thông báo khi bộ phân tích lỗi. Kiểm riêng GLB R5 và phép chiếu AC-02 đã đạt. Sàng lọc ngoài tập phát triển có 17/32 ca thỏa đồng thời ba điều kiện ở mức hàm, chưa đủ để kết luận chất lượng hội thoại. [Kết quả và phạm vi](testing/D08-TEST-RTM.md#kết-quả-thử-nối-tiếp-trên-mã-2eb8cc5).

**UC-22 · Nói trực tiếp.** Đặc tả b26b684, mã f2b0f18. Viewer nhận từng câu nói sau khi đồng ý, đọc bằng giọng Việt cục bộ nếu có, cho ngắt lời và xác nhận hướng nhìn hoặc chuyển hồ sơ bằng giọng nói. Bổ sung kiểm thử loại trừ và yêu cầu chuyển quản trị. [Phạm vi kiểm chứng](testing/D08-TEST-RTM.md#kiểm-tra-trên-windows--mã-f2b0f18) và [cách thử](m7/THESIS-AND-DEMO.md#demo-pilot-gói-2). Giữ mặc định tắt. Chưa nghiệm thu giọng nói vật lý, R5 toàn tuyến hay KPI.

Đã đối chiếu trực tiếp hai PDF và ZIP, bổ sung [nguồn theo trang và mục](m7/THESIS-DRAFT.md#đối-chiếu-ba-tài-liệu-mẫu) và [kịch bản bảo vệ](m7/THESIS-AND-DEMO.md#đối-chiếu-khi-bảo-vệ).

**Review 240087f** · Tại `85f6a93`, bảy cách loại AC-01 đều chọn AC-02, hai bước chỉ đường có nguồn và hai đích chuyển vai cần xác nhận. Giữ 900/900 lượt nhãn. [TC-18–20 và giới hạn](testing/D08-TEST-RTM.md#review-240087f) tách 52 ca độ bền khỏi sáu câu đo hint. Model thật và Product R5 còn BLOCKED. Cần review độc lập trên HEAD của #52, chưa nghiệm thu KPI.

Từ baseline `14df703`, runtime `adb5b89` và test `0878ebc` đã đối chiếu trực tiếp 150 nhãn Viewer với Admin mặc định và UUID cho ba cách hỏi. Trước sửa đúng 71/150 mỗi mẫu, sau sửa 150/150. Bổ sung bộ phân tích loopback mặc định tắt, giữ luật và bộ nhớ synthetic. [Kết quả và giới hạn](testing/D08-TEST-RTM.md#tc-18--kết-quả-nhãn-viewer-và-phân-tích-tùy-chọn). Còn chờ review độc lập, Product R5 trên Windows, voice và model thật. Chưa đóng gói hoặc nghiệm thu KPI.

## Baseline và nhánh đang rà soát

| Phạm vi | SHA kỹ thuật đã đối chiếu | GitHub và CI trên chính SHA |
| --- | --- | --- |
| Baseline tích hợp `main` | `557f4171d6b0ba3586d7656c47266cb0737b8888` | [Merge #50](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/50), [5/5 checks](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/557f4171d6b0ba3586d7656c47266cb0737b8888/checks) |
| Base của #52 | `e1a82dc3076651bc6a471e9e987086561cb2d46f` | [Draft #51](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/51) → `main`, [4/4 checks](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/e1a82dc3076651bc6a471e9e987086561cb2d46f/checks) |
| Phạm vi thử nghiệm Gói 1 | `a47a60ce216319e45cfb32ca2cafc122654e06ba` | [Draft #52](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/52), `feat/p507-agentic-twins`, [5/5 checks](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/a47a60ce216319e45cfb32ca2cafc122654e06ba/checks) |

#51 bổ sung tìm không dấu, hướng góc nhìn theo yêu cầu và bằng chứng khóa luận. #52 thêm hội thoại theo quy tắc, đăng ký hồ sơ, báo cáo Product riêng M4, và phục hồi đường đọc Guest qua cookie cùng nguồn. R5 Compact là baseline asset. Phương án C đã được chọn về hướng nghiên cứu. [D04](design/D04-SDD.md#phương-án-c--thiết-kế-chờ-duyệt) và [D08](testing/D08-TEST-RTM.md#thiết-kế-thực-nghiệm-agent-chờ-duyệt) giữ phần chờ duyệt. Dữ liệu thật (#1–#3), thiết bị (#4/#5), chẩn đoán Chrome (#45), quyền vault (#22), bố trí #20/#33 và các điều kiện còn mở của #27/#29/#30 theo dõi riêng.

**Gói 1 · PARTIAL sau review độc lập.** Hồ sơ rà soát ban đầu là `c5bd97116c05843aefcaf4eef21b77fe12188af8`, con của runtime `a47a60c`. Lượt hiệu chỉnh tái hiện F02 (P1): Guide có thể trả thành công về sai đối tượng khi câu hỏi nêu vật ngoài tập tham chiếu nhận diện. F01 được hiệu chỉnh theo React remount và cleanup. Giữ điều kiện kiểm Product khi bật/tắt agent, kiểm bộ câu độc lập và xác minh hình học thực địa. Gói 1 còn chờ nghiệm thu của chủ dự án. [Findings và hồi quy](testing/D08-TEST-RTM.md#hiệu-chỉnh-sau-review-độc-lập).

**Gói 2 · PARTIAL, đã triển khai pilot trên Draft #52.** Baseline thiết kế `39655b8`, đặc tả `6c9b9a3` có trước implementation `4bcff8a`. F02 qua hồi quy resolver trên sidecar 150 mã; hành trình Guide đọc registry synthetic và kiểm lại trạng thái qua PostgreSQL. Planner theo luật, opt-in, trong một request. Adapter sở thích chỉ dùng trong test. Chưa mở API task/memory, chưa chạy Product E2E với R5 riêng, model thật, voice vật lý hoặc đánh giá độc lập. Giữ cổng kích hoạt AI trong sản phẩm, 13 KPI và trạng thái nghiệm thu thực địa. [Bằng chứng Gói 2](testing/D08-TEST-RTM.md#bằng-chứng-gói-2-trên-cloud).

**Hoàn thiện Gói 2 · PARTIAL trên Draft #52.** Baseline `8941766`, đặc tả `102e9ad`, triển khai `d3bec4b`, hồi quy tên hiển thị `e0dcfb0` đạt 150/150. Quan sát synthetic, hồ sơ 31 nhóm cho 150 mã R5, ghép bước hỏi, loại trừ/phủ định, Visitor chỉ đọc và chuyển vai có xác nhận đã qua kiểm thử phát triển. Backend unit và PostgreSQL Agent tập trung đạt. RQ1/RQ2/RQ3 dev v3 tách correctness khỏi timing. Đã đối chiếu cả ba tài liệu Tinhting với bản thảo. Chờ kiểm R5 thật bật/tắt Agent, holdout và thiết bị bởi reviewer độc lập. Gói 3 giữ ở mức thiết kế các hợp đồng cần duyệt. [D08](testing/D08-TEST-RTM.md#bằng-chứng-hoàn-thiện-gói-2) · [Draft #52](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/52).

**Hiệu chỉnh sau review Gói 2.** Baseline reviewer `a52f577`, thiết kế `63d109d`, implementation `1884aa7`. G2-01–06 có hồi quy phát triển và kiểm lại đường đọc PostgreSQL. Agent vẫn opt-in và bộ nhớ chỉ nằm trong adapter synthetic. Trạng thái Gói 2 giữ PARTIAL chờ review trên R5 và tập độc lập. [Kết quả theo cấu hình](testing/D08-TEST-RTM.md#bằng-chứng-hiệu-chỉnh-gói-2).


| Mốc | Đánh giá Gói 1 | Căn cứ và việc còn mở |
| --- | --- | --- |
| M0 | PASS | Đã tích hợp foundation #6–#8. #45 theo dõi chẩn đoán startup, kiểm tra browser trên a47a60c đạt. |
| M1 | PASS | #9–#11 tích hợp prototype Catalog → state/outbox → Viewer synthetic. |
| M2 | PASS | DoD prototype chức năng #24. Fidelity, lưu thông thực địa và tải phần cứng theo dõi riêng. |
| M3 | PARTIAL | Manual-first, Shared Viewer, identity R5 và ba loại trạng thái mẫu có bằng chứng. Nguồn, quyền và t0–t4 thật còn mở. |
| M4 | PARTIAL | M4 fixture và Product v2 có đường báo cáo riêng. Oracle synthetic đối chiếu từng ID; policy khách thật chờ duyệt. |
| M5 | PARTIAL | WebXR lifecycle trên IWER, Guest Preview và same-origin read có bằng chứng phần mềm. Galaxy A17 5G, HMD và quyền phát hành còn mở. |
| M6 | BLOCKED | Có Room Package và phép chuẩn bị synthetic. Cần ba phòng, quyền, nguồn, thiết bị và protocol/người tham gia theo KPI. |
| M7 | PARTIAL | Đã đối chiếu ba tài liệu mẫu và bổ sung truy vết từ mục tiêu đến giao diện, phép kiểm và kết luận. Còn quy chuẩn HUS, quyền dùng ảnh, kết quả M6 và nghiệm thu học thuật. |

## AS-OF · Hiện trạng ngày 16/12/2026

**[PR #49 đã hợp nhất](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/49).** Main tại e6b267f9b0b14186c0651cd9141d2bf127b458ee. Smoke checkout gốc trên P507 R5 và Admin đạt 8/8 ở lượt kiểm lại. CI sau merge đạt 4/5 check. [Job browser M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49508226217) dừng ở khởi động Chrome trước kịch bản, cả lần đầu và lần kiểm lại. Sau phản biện 8109bc6, bản 05cf80d sửa hai lỗi lịch sử và tracking. [D08](testing/D08-TEST-RTM.md) ghi 5/5 ca lịch sử và 8/8 ca E2E trên PostgreSQL tạm với R5. Ở mốc 05cf80d, một phiên Product có 8 tương tác đã đối chiếu qua E2E. Trên HEAD `a01ac8c`, oracle PostgreSQL riêng của Product đã đối chiếu 50 phiên, 100 lượt ghé tại hai phòng mô phỏng và 1.000 client event ID (950 info_open, 50 session_end) với PostgreSQL, JSON và CSV. 200 bản ghi lifecycle không vào mẫu số client ID. Đây là bằng chứng synthetic của sản phẩm, độc lập với oracle legacy và với nghiệm thu M6/thực địa. [CI Product oracle](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49123006975/job/151108449912). [Bản thảo M7](m7/THESIS-DRAFT.md) bổ sung nghiên cứu liên quan, kiến trúc, dữ liệu, thực nghiệm và 13 KPI. Chưa nghiệm thu M3 hoặc KPI thực địa.

- **Kiểm chứng local trên runtime a01ac8c.** C4-BR-01 (P507-THESIS-C4-20261215-01) đạt 7/7 bước liên tục trong một lượt synthetic trên P507. Ca giữ nguyên phiên, RoomVisit và vật sau reload, gửi câu hỏi gắn vật và đối chiếu hai màn Admin. Câu hỏi chỉ gắn phòng, vật và revision trong ca này. Đồng ý gửi riêng, không có khóa phiên/RoomVisit trong bản ghi câu hỏi theo [Visitor Policy](closure/VISITOR-POLICY.md). P507-MOVE-v1 gồm sáu lượt 120 giây trên RTX 3050, nhịp rAF 123,87–126,03 FPS và khoảng dài nhất 1.090,90 ms. Đây là pilot một phòng. Xem [diễn giải và nguồn](testing/D08-TEST-RTM.md#kiểm-chứng-local-p507-ngày-15122026).
- **Oracle trình duyệt P507.** MT3-P507-BROWSER-ORACLE-20261215-v1/run-01 trên main e6b267f. 30 phiên tự động Chrome desktop trên P507 R5 đều chọn cùng camera từ danh sách. Mạng bình thường, reload URL bỏ obj và ngắt/nối lại trong context lần lượt khớp 360/360. Tổng 1.080/1.080 giữa PostgreSQL, Product JSON và CSV. Có 80 sự kiện phát sinh trong cửa sổ ngắt mạng thuộc mẫu 1.080. Ba lần gửi lặp cùng ID (2 reload, 1 ngắt mạng) tạo 0 dòng trùng. Không có sự kiện thiếu, sai hoặc đến muộn theo hạn thử 12 giây. 60 dòng vòng đời do server sinh nằm ngoài mẫu số. Xem [đối chiếu D08](testing/D08-TEST-RTM.md#oracle-trình-duyệt-p507--15122026).
- **Giới hạn nghiệm thu.** MT1 có 1/3 phòng; 20 ứng viên kiểm kê còn chờ đối chiếu vật thật, chưa đủ nguồn được duyệt và số đo t0–t4. MT2 còn thiếu tải đại diện, AR/VR vật lý và đánh giá với ít nhất 15 người đồng thuận. MT3 chưa chứng minh ≥99% thao tác trình duyệt ở workload quy định. [Phiếu và protocol](closure/FIELD-AND-KPI-PROTOCOL.md).
- **Baseline tại checkpoint.** `main` là baseline tích hợp. Mốc xác minh ngày 08/12/2026 là merge PR #44. SHA và đối chiếu nhánh ở [bằng chứng baseline](evidence/P507-R5-OBJECT-AUDIT.md). [P507 R5 Compact](decisions/P507-R5-ACTIVE-BASELINE.md) là baseline asset hiện hành. Viewer local dùng Room Package và Room Context chung, với adapter R5 cho hình học, ghế và WebXR. TESTROOM là fixture kỹ thuật ngoài phạm vi phòng AIRC và KPI.
- **M3 · IN_PROGRESS.** [PR #46](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/46) (`3402d0b`) đã hợp nhất thiết kế 1.8 và [PR #47](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/47) (`44f428a`) đã hợp nhất kiểm thử hồi quy backend vào `main`. Đã tích hợp Shared Viewer theo UUID vào phạm vi Admin (`AdminPage` → `Không gian 3D P507`, `adminP507Sync`, `adminViewerAdapter`, `AdminInspectorPanel`) từ 513c8bf. Kết quả tại mốc cũ không thay thế phép thử trên bản sửa. Giữ nguyên R5 Compact và tách bundle Guest (`build:guest`). Việc đối chiếu nguồn thật, quyền sử dụng dữ liệu #2/#3 và đo KPI thực địa vẫn còn mở trước khi chuyển M3 sang DONE. [D08](testing/D08-TEST-RTM.md) · [Quyết định và phạm vi hoãn](decisions/P507-MANAGED-DIGITAL-TWIN.md).
- **Milestone.** M0 và M1 hoàn tất. M2 hoàn tất trong phạm vi prototype chức năng. M3–M5 còn điều kiện nghiệm thu. M6–M7 đang chuẩn bị theo [Roadmap 2.0](ROADMAP.md).
- **Còn thiếu.** Khảo sát và quyền nguồn AIRC (#1–#3), policy Visitor/Feedback thật, Galaxy A17 5G và HMD (#4/#5), quyền xuất bản HTTPS cho Guest, quyền trusted-main vault (#22), nghiệm thu MT1–MT3. G18/G23/G26 còn PARTIAL. [Backlog](backlog/README.md) · [Thực địa và KPI](closure/FIELD-AND-KPI-PROTOCOL.md) · [Visitor Policy](closure/VISITOR-POLICY.md) · [Chuẩn bị M7](m7/THESIS-AND-DEMO.md).
- **Nguồn chính.** [Hồ sơ D01–D09](README.md) · [Vận hành D09](deployment/D09-OPERATIONS.md) · [13 KPI gốc](02-requirements-kpi.md) · [Guest Preview](m5/GUEST-PREVIEW.md).

## Điều kiện còn mở ở luồng ghi phiên P507

Lượt canary synthetic riêng ngày 16/12 trên main e6b267f mở được P507 R5. FastAPI ghi HTTP 201 khi tạo phiên, nhưng công cụ quan sát trình duyệt hết hạn chờ phản hồi tương ứng. Lượt rà soát sau đó trên cùng mã nguồn bằng Chrome 159 xác nhận ghi ngay lần đầu. Viewer và Admin đối chiếu một phiên, sáu dòng Product theo thứ tự. Hai ca chạy trong điều kiện khác nhau và nguyên nhân lượt trước còn mở. Xem [D08](testing/D08-TEST-RTM.md#rà-soát-đường-ghi-phiên-ngày-16122026). Các ca trước vẫn giữ phạm vi bằng chứng ban đầu.

## Lịch sử · kết quả theo checkpoint

### AS-OF PR #43 · Mobile WebXR và Guest Preview

PR #43 đã được nghiệm thu kỹ thuật và tích hợp vào main tại `f9a3df9256fe76d62028edf6ac41bc929f5bfb49` với HEAD đã review `cb0604d2c8fd0e29cf1000060641263662f8c90a`. Phạm vi Guest được kiểm trong giao dịch đọc. Bản tích hợp sửa vòng đời cấp quyền WebXR, có fixture CI và dùng Viewer và Room Package P507 R5 hiện hành, với nút **Trải nghiệm AR** trên giao diện di động và profile đọc riêng. Quyền mở HTTPS cho P507 đang `BLOCKED_PUBLICATION_RIGHTS`. Điện thoại thật chờ chủ dự án thực hiện và kính VR đang `HARDWARE_BLOCKED`. [Vận hành và kiểm thiết bị](m5/GUEST-PREVIEW.md) · [Hồ sơ kỹ thuật](m5/GUEST-PREVIEW-ENGINEERING.md).

Ba workflow hậu merge đều thành công. [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47623900720) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47623900781) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47623900698).

### AS-OF PR #39–#42 và các hồ sơ trước

Ấn bản 1.4 đã được chủ dự án đọc và đánh giá tại `f53ddc4`. Ấn bản 1.5 đã tích hợp qua [PR #42](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/42) hoàn thiện các ca kiểm thử, đặc tả API, giao diện, hướng dẫn và phân trang sơ đồ. Baseline kỹ thuật P507 và các điều kiện dữ liệu, thiết bị, KPI tiếp tục áp dụng. [Chỉ mục hồ sơ](README.md) · [Hồ sơ nội bộ](evidence/RESTRUCTURE.md#hiệu-đính-hồ-sơ-15).

| Nhóm | Trạng thái đã đối chiếu |
| --- | --- |
| Checkpoint tích hợp | `main` đã tích hợp P507 synthetic tại [`1f8f67d`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/1f8f67d1309589cda8e0484e4b7b2cae0875645b) qua [PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39), **MERGED**. Đợt tích hợp này sử dụng R5 Compact. |
| Ứng viên đã duyệt | [`fcf8aaf`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/fcf8aaf81d964d6bacd84a99418014f78d4e4177), được nghiệm thu source, CI và evidence ZIP trong phạm vi synthetic. Tree của merge commit trùng tree ứng viên. |
| PR tiền nhiệm | GitHub ghi nhận [#34](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/34) đã merge. Sáu PR tiền nhiệm đã đóng và được đối chiếu bên dưới. |
| Nhánh có commit riêng | `docs/project-roadmap-source-of-truth` giữ đề xuất cũ. Các nhánh `docs/m0-foundation`, `feat/m0-b1-renderer-poc`, `feat/m0-b2-app-foundation`, `feat/m1-a-catalog`, `feat/m1-b-state-realtime` và `feat/m1-c-digital-twin-vertical-slice` giữ commit nguồn riêng của các phần đã tích hợp trong #6–#11. Giữ refs để truy xuất lịch sử và bằng chứng. |

Checkpoint kỹ thuật của PR #41 là [`9d11cb88689d843ebe1e53d7a5c4c4ad663c7576`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/9d11cb88689d843ebe1e53d7a5c4c4ad663c7576). [PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39) tích hợp sản phẩm P507 synthetic. [PR #40](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/40) đồng bộ hồ sơ và kiểm tra baseline. [PR #41](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41) hoàn thiện lớp Visual Alignment. Chủ dự án đã chấp nhận hình thức và bố cục mô phỏng qua bảy cặp ảnh cùng góc nhìn. Digital Twin nâng cao và tương tác đồ vật kiểu game tạm hoãn.

Ba workflow hậu merge #41 đã hoàn tất thành công trên `9d11cb8`. [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46913531128) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46913531246) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46913531254).

### AS-OF PR #39 · checkpoint tích hợp và CI

Merge commit `1f8f67d` có hai parent là main trước tích hợp `bd2d0ba` và ứng viên `fcf8aaf`. Phạm vi từ main cũ đến ứng viên gồm 46 commit và 250 tệp. CI trước merge đạt 5/5 trên SHA ứng viên. CI hậu merge đạt 5/5 trên SHA merge. [M0](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46828159746) · [Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46828159754) · [M6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/46828159812).

### Đối chiếu PR tiền nhiệm

GitHub xác nhận cả sáu PR đã đóng. Từng HEAD là tổ tiên của `1f8f67d` tại lượt đối chiếu PR #39. Giữ các liên kết để truy xuất lịch sử, thảo luận và bằng chứng.

| PR | HEAD GitHub | Nội dung đã tích hợp và mốc lưu hồ sơ |
| --- | --- | --- |
| [#14](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/14) | `acd21c6` | Frozen R4 G1/G2 qua [#21](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/21). Giữ nhánh nguồn cho provenance và khôi phục R4. |
| [#15](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/15) | `c3c8002` | E0/E1 qua #21. Giữ review và runner lịch sử để tái lập checkpoint R4. |
| [#35](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/35) | `f5528c7` | UI tích hợp và hồ sơ thiết kế qua #39. Giữ nhánh và worktree UI vì HEAD local `cccbec2` khác HEAD GitHub. |
| [#36](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/36) | `d08d3ff` | Catalog và công bố dữ liệu synthetic qua #39. Giữ checkpoint fixture và contract dữ liệu. |
| [#37](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/37) | `dbe9e64` | Room Package qua #39. Giữ evidence readiness synthetic. Nghiệm thu mở rộng thực địa vẫn thuộc M6. |
| [#38](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/38) | `1119b21` | Hội tụ P507 và lifecycle qua #39. Giữ checkpoint kỹ thuật R5 để đối chiếu. |

Giữ các ref trong lượt chốt này. Chủ dự án quyết định việc dọn nhánh ở lượt riêng sau khi đối chiếu khác biệt local và mốc phục hồi.

### Bằng chứng sản phẩm theo checkpoint

- **P507 · đã chấp nhận hình thức mô phỏng.** Cảnh Viewer dùng R5 Compact đã kiểm checksum, sau đó áp dụng chữ AIRC, ảnh minh họa tổng hợp, thiết bị bàn làm việc, phụ kiện và tỷ lệ tủ kính/kệ giày. Hai vùng va chạm nội thất được căn theo mesh tương ứng. Bảy góc Chrome trước/sau dùng cùng camera để nghiệm thu. Độ giống tổng thể với phòng thật và hiệu năng thiết bị đại diện chờ đánh giá độc lập.
- **Kiểm chứng kỹ thuật tại `711627f`.** PR #39 ghi nhận 74 web unit, 79 API unit, 103 PostgreSQL, 9 Chrome product preview và 9 Chrome R5/IWER đạt trên Windows. Một fixture chỉ dành cho DEV được bỏ qua trong preview và đã chạy trong bộ PostgreSQL. Oracle đối chiếu 50 phiên, 100 lượt ghé, 1.000 client event ID và 200 bản ghi lifecycle. CI M0, Application và M6 thành công trên SHA này. Đây là checkpoint trước khi nghiệm thu kỹ thuật phạm vi tích hợp tại `fcf8aaf`. [Bằng chứng và ma trận PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39).
- **Launcher Windows.** Đã kiểm Home → Spaces → P507 với GLB R5 và lệnh vẽ WebGL2 trong Chrome (SwiftShader), cùng Visitor, Questions, Feedback và Admin Analytics trên PostgreSQL demo. Lệnh chạy lặp giữ nguyên tiến trình. Dừng rồi mở lại giữ câu hỏi, đánh giá và phiên synthetic. Ca thiếu PostgreSQL, thiếu bundle và xung đột cổng đều báo lỗi. Chủ dự án đã trải nghiệm P507 và đánh giá khá ổn. [Cách chạy](deployment/D09-OPERATIONS.md#khởi-chạy-windows-bằng-launcher).
- **Hai kết quả tại `711627f`.** Ma trận tự đánh giá của Codex ghi 17 PASS / 9 PARTIAL. Review độc lập ghi 12 PASS trong phạm vi / 14 PARTIAL. Hai ma trận ghi trạng thái tại SHA đã review. Xem giới hạn nghiệm thu hiện hành bên dưới.
- **Findings tại `711627f`.** Viewer và chuyển giữa hai phòng (G04/G05), mất ACK sau commit và recovery khi có hai tab, mất Web Locks hoặc lỗi storage (G09/G10), chuyển lượt sát giới hạn (G11), revoke/xóa/replay khi browser bị gián đoạn (G14), fault injection và review bảo mật/mã nguồn độc lập (G18), các form mới trên mobile và thiết bị thật (G23), xác nhận tổng thể bằng chứng tích hợp (G26). Các mục trên đến từ ma trận Codex. Giữ thêm các mục PARTIAL của review độc lập trên SHA đã review, kể cả khi CI xanh.
- **Checkpoint P507 recovery.** Chủ dự án duyệt quyền xóa độc lập 24 giờ trong profile synthetic, dùng cùng quota intent và không tạo identity xuyên phiên. GET trạng thái lượt gửi chỉ trả ID/kind/trạng thái theo cookie xóa. Windows đã kiểm luồng launcher bắt đầu → tương tác → reload → kết thúc → xóa và đọc lại dữ liệu Admin. Migration 0010 → 0011 trên cụm demo giữ hash của 11 nhóm dữ liệu cũ. 14 test PostgreSQL tập trung đạt, gồm rollback thực tại COMMIT và retry theo ID. Các ca Chrome tập trung đã kiểm mất ACK ở start/event/submission/delete, khôi phục hai tab, terminal khi queue đầy, ngày Admin đảo ngược và Visitor kết thúc khi chạy XR IWER. Review độc lập tại `3d9d5f8` xác nhận CI 5/5 và chấp nhận hướng quyền xóa 24 giờ, GET trạng thái, migration 0011 và test COMMIT. Lượt F13–F15 sửa tiếp recovery cùng attempt ID, kiểm quyền gửi còn hiệu lực, tách lỗi xóa phiên cũ và cho khách xóa riêng thao tác chưa ghi trên máy. Windows đã tái hiện và kiểm đạt 3/3 ca regression F13–F15 trên Chrome qua launcher; Admin vẫn đọc dữ liệu demo cũ. 15 test PostgreSQL liên quan và 74 web unit đạt. Review độc lập tại `e0c8a61` chấp nhận F13–F15. Khi mất cả thông tin chờ và cookie, hệ thống không thể xác nhận hoặc khôi phục thao tác cũ. [D06](design/D06-INTERFACES.md) · [D08](testing/D08-TEST-RTM.md).
- **Checkpoint Viewer dùng chung.** Catalog chỉ đánh giá mapping khi đã lấy đủ trang. Chrome đã tái hiện trường hợp request vượt deadline 4 giây dẫn đến `offline-only` nên ca kiểm chờ badge 121-ID hết thời gian. Retry một lần cho trang GET bị timeout. Log lần lỗi cũ không đủ để xác nhận cùng nguyên nhân. Chrome Windows và PostgreSQL riêng xác nhận 121/150 bị từ chối, 150/150 được xác minh và một phiên P507 → TESTROOM → P507 có ba Room Visit với object UUID đúng theo Admin. Đã kiểm raycast, collider, tháo canvas và đóng WebSocket cũ. Review độc lập tại `6740fb2` chấp nhận G04/G05 trong phạm vi synthetic, Catalog retry và CI 5/5. [D08](testing/D08-TEST-RTM.md) · [D09](deployment/D09-OPERATIONS.md#thêm-room-package-synthetic).
- **Checkpoint P507 synthetic · MERGED.** Phạm vi tại thời điểm tích hợp gồm Launcher, Viewer, Visitor/Questions/Feedback và Admin synthetic. Tại checkpoint kiểm thử `5c7f6ff`, từng ca Chrome tổng hợp đã đạt, kể cả STALE → CONNECTED. Runner ghi log riêng của hai worker, giữ deadline 30 giây và đối chiếu 404 dự kiến trước kích hoạt. R5/IWER đầu cuối và phục hồi native cũng đã đạt. Launcher Windows đã trả HTTP 200 sau stop/start với fingerprint 12 bảng demo khớp. Chrome 390 × 844 đã kiểm Viewer, consent, Questions/Feedback và màn đăng nhập Admin. Xem kết quả kỹ thuật tại [ma trận G01–G26](testing/D08-TEST-RTM.md#ma-trận-chốt-baseline-p507-g01g26). Spaces và Admin đa phòng chờ dữ liệu phòng thật đã được cấp quyền.
- **Smoke hậu merge tại `1f8f67d` · PASS.** Chrome Windows xác nhận Home → Spaces → P507, tải và di chuyển trong R5, mở thông tin đối tượng, bắt đầu/khôi phục cùng ID/kết thúc phiên, gửi Questions và Feedback, đăng nhập Admin và đọc Analytics. Launcher chạy trên bản trích xuất của main với ba cổng loopback riêng và PostgreSQL synthetic mới. Sau stop/start, readiness đạt và fingerprint của 12 bảng khớp. Demo đang chạy ở cổng mặc định được kiểm HTTP ở chế độ chỉ đọc.

Các mốc và DoD nằm trong [Roadmap](ROADMAP.md). Hồ sơ [D01–D09](README.md) là nguồn chính thức. Bằng chứng #35 và hồ sơ xuất bản trước đó nằm tại [checkpoint `f5528c7`](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/f5528c7add67d9360a60d865486b28ddc2adc371/docs/evidence/RESTRUCTURE.md). [Snapshot trạng thái trước hội tụ R5](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/docs/PROJECT_STATUS.md) lưu lại lịch sử trước đó. Xem [thứ tự thực hiện](ROADMAP.md#thứ-tự-thực-hiện) để tiếp tục.

## Bổ sung sau PR #51 · PARTIAL

Điểm xuất phát e1a82dc trên Draft #51. Phạm vi thử nghiệm gồm đối chiếu báo cáo Product/M4 và UC-22/23. Chưa nghiệm thu giọng nói, thiết bị hay KPI thực địa.

### Kết quả kiểm thử cục bộ · PARTIAL

[Draft #52](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/52) nối tiếp #51. Bản thử nghiệm trên loopback dùng P507 R5, 153 hồ sơ mô phỏng gồm 150 mã vật, một phòng và hai nhân vật. Bốn tình huống agent đã chạy trên Chrome. Phiên Product khớp mã tại Admin và hai bản xuất trong phép thử tập trung. Xem [kết quả và giới hạn](testing/D08-TEST-RTM.md#kết-quả-kiểm-tra-trên-nhánh-thử-nghiệm). Kiểm tra thiết bị thật, tiếng nói hai chiều, provider có trọng số và KPI thực địa vẫn mở. Chưa thay đổi kết luận nghiệm thu M3–M6.

23/12/2026 · PARTIAL. Rà soát UC-22/23 theo TC-18–20. Phân biệt người nhận câu hỏi với đối tượng được hỏi. Chờ kiểm chứng toàn tuyến khi bật agent.

### Đối chiếu bản lưu ngày 26/12/2026

Giữ P507 R5 và nhánh phát triển của PR #52. Phần phục hồi gồm kiểm tra Guest Preview với cookie cùng nguồn, chẩn đoán Chrome và công cụ đo thử M6. Các số đo cũ gắn với phiên bản đã chạy. Việc đưa công cụ trở lại không xác nhận kết quả mới hay thay đổi 13 KPI. Xem [quy trình M6](m6/README.md).

### P507 · cập nhật 28/12/2026

Từ đặc tả 9179075 đến triển khai 8e4ffce, Visitor có xác nhận đích ở máy chủ, hiển thị nguồn theo bước và ưu tiên cách nhập có thời hạn. Admin có lọc hồ sơ, giữ nháp, đối chiếu hiệu năng và xuất theo bộ lọc. Một tiến trình API giữ đề xuất tối đa năm phút. Cờ Agent mặc định tắt. [Kết quả kiểm tra và giới hạn](testing/D08-TEST-RTM.md). Chưa kết luận các KPI từ kiểm thử mô phỏng hoặc kiểm GLB tách riêng.

### Kết quả đối chứng trên 1c623b4

[Đối chứng 48 câu](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52532527786/job/162529498422) cho thấy bộ phân loại từ đạt 22/24 và cấu hình kết hợp Qwen đạt 21/24 ở tập diễn đạt lại. Bản chạy nhanh giữ bộ phân loại từ, P507-LLM.cmd dành cho thử mô hình. Xem [Chương 4](m7/THESIS-DRAFT.md#4211-đối-chứng-với-mô-hình-ngôn-ngữ-cục-bộ). Chưa có đánh giá khách độc lập.

## Phạm vi kiểm chứng 30/12/2026

Từ 07f9f8b, ưu tiên thao tác hỏi đáp trong không gian hẹp, chuyển động theo lời thoại và chi phí dựng hai vai. D04, D07 và D08 định nghĩa thay đổi và các ca UI-P507-01 đến UI-P507-03. Tách kiểm thử tự động khỏi quan sát R5, giọng thật và XR. Chưa thay đổi kết luận KPI.

## Vòng kiểm chứng trực tiếp P507 · 30/12/2026

Điểm xuất phát 6e19c7e. Thực hiện D08 UI-P507-01 đến 05 và VO-P507-01 đến 04. Ưu tiên kiểm tra PostgreSQL, phân tích cục bộ và hội thoại tiếng Việt trên CI, đối chiếu riêng mô hình R5, giọng đọc và giao diện trên Windows. Giữ nguyên mục tiêu và trạng thái nghiệm thu cho đến khi có kết quả đúng phạm vi.

## Kết quả kiểm chứng P507 · 30/12/2026

Đã kiểm tra luồng hỏi, xem và chuyển sang giảng viên trên R5 với dữ liệu thử, kiểm tra tay trên bàn A05, bảo toàn bản nháp và nhận diện lỗi kết nối Windows. Xem [VO-P507 và hiển thị R5](testing/D08-TEST-RTM.md#kết-quả-vo-p507-và-hiển-thị-r5--30122026) và mục 4.2.12 bản thảo. PostgreSQL cùng Qwen được kiểm tra trên CI. Gói vi-VN chưa cài và phiên Windows từ chối TCP nội bộ nên chưa nghiệm thu nói và nghe thật trong cùng phiên. Giữ nguyên 13 KPI.
