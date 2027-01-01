# D08 — Kế hoạch, kịch bản và kết quả kiểm thử

**Phiên bản 1.8 · 13/12/2026 · APPROVED**

**Sau 245153f.** TC-12 kiểm mốc IndexedDB khi dữ liệu cũ, không có khóa hay thông báo từ tab ghi, hết hạn, lỗi quota và thu hồi ngoại tuyến. Kiểm không tạo kho trước đồng ý. CLI trạng thái phải đóng Database trước khi in JSON. Khi chạy diagnostics ghi dấu bắt đầu đóng và đã đóng trên stderr, chỉ báo giai đoạn và thời gian khi quá hạn. Giữ 10 giây, exit 0, JSON và 20 mẫu. TC-18 kiểm 23 câu chữ còn sai như hồi quy, giữ tách 20 câu âm thanh và bộ độc lập mới.

**Review 3ae6528 · FAIL trước sửa.** TC-18 kiểm “ở 508”, mã phòng khác có tiền tố chữ, danh sách phòng rút gọn và số thiết bị. Không đọc trạng thái hoặc chọn đích khi sai phòng. Kiểm lại yêu cầu thay thế có phạm vi P507, phủ định, chỉ đường nói tắt. Với M4, mô phỏng lỗi setItem khi đã đồng ý, kiểm thông báo, hàng đợi cũ và lần ghi tiếp theo. Không suy từ kiểm thử hai tab sang trường hợp tab đóng chưa để lại mốc.

**Windows · PARTIAL.** Trên cây 7a6c08e, ba lượt M4 qua, lượt thứ tư không kết nối được API lúc khởi động khi đang build và khởi tạo thêm cụm PostgreSQL. Chưa đủ mười lượt. Giữ thời hạn hiện có. Không dùng chung ngân sách RoomTools giữa các câu độc lập.

**TC-18 · Review phạm vi phòng.** Tái hiện chỉ chỗ máy lạnh thứ hai trong phòng P.508 trả P507-AC-02. Kiểm cả hướng dẫn viên, hỏi công dụng trực tiếp, nhiều phòng, hậu tố chữ, biến thể số và trường hợp P507 hợp lệ. Đối soát toàn bộ 150 đối tượng bằng câu hỏi tổng hợp. Không đưa các câu này vào bộ 180 câu độc lập.

**Review sau daf054f.** TC-12 kiểm bản mới xuất hiện khi chờ publishClock, thay đổi cùng clock, hủy, đổi phiên, thu hồi và không có thông báo storage thứ hai. Kiểm giới hạn thử lại và nhả khóa tạm khi lưu lỗi. Trong vertical-slice.mjs, giữ giới hạn 10 giây cho cả exit thành công và stdout kết thúc đủ JSON. Không dùng riêng biên nhận làm kết quả. Khi quá hạn ghi trạng thái exit, stdout và biên nhận, không lưu nội dung luồng lỗi. Kiểm riêng tình huống thoát lỗi sau biên nhận. Giữ 20 mẫu và phép đo từ lúc gọi CLI.

## Kiểm chứng ngày 01/01/2027 trên c93b12e

[CI ứng dụng](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/53114191561) đạt 106 ca web, 355 ca API ngoài PostgreSQL, 110 ca PostgreSQL và một ca Guest riêng. Sáu ca bỏ qua trong nhóm PostgreSQL đã chạy trong bộ Windows 116/116. Kiểm trên bản sao với tệp mã tương ứng, Chrome 159, SwiftShader, PostgreSQL 18.6 cục bộ tách biệt, R5 đã kiểm tra và bộ nạp cấu hình Vite điều chỉnh cho môi trường Windows giới hạn. Cụm thử nghiệm của bộ đầy đủ vượt 15 giây dừng nhanh, đã xác minh danh tính và dừng ngay sau kiểm thử.

- TC-12 đạt 10/10 lượt liên tiếp. Mỗi lượt đối soát hai phiên 7 và 5 sự kiện, sau đó thêm phiên cũ 131 sự kiện giữa DB, JSON và CSV. 128 ID cố định của bộ thử được dùng lại giữa các lượt. Khởi động lại API mất 2.851–9.916 ms. Ca riêng đóng tab ghi và đọc trễ 80 ms giữ hai sự kiện đúng thứ tự khi tab còn mở đã nhận mốc ghi. Chưa chứng minh trường hợp tab chưa từng nhận mốc.
- Một lượt riêng khi chạy đồng thời vượt 10 giây ở lần cập nhật phiên bản 16 dù đã nhận phản hồi CLI, trước bước ngắt DB. Bộ đầy đủ đạt cả ngắt DB, 503, hiển thị dữ liệu cũ và khôi phục. Với 20 mẫu update_to_render_ms, p50 đạt 2 236 ms, p95 đạt 2 443 ms, lớn nhất 2 919 ms. Chưa xác định nguyên nhân quá hạn, chưa dùng kết quả này để chốt KPI thực địa.
- Product R5 trên eb09948 đạt 8/8 với WebGL phần mềm, gồm sáu sự kiện cùng phiên và hai định dạng xuất. TC-18 đạt 192/192 tổ hợp kiểm tra tổng hợp từ 64 bộ trạng thái và ba cách hỏi. Có 21 đề xuất và 171 lần giữ lại do thiếu căn cứ. Bộ hồi quy chuyển miền đạt 21/24 với rules, 24/24 với words và 24/24 với loopback. Chưa có đánh giá độc lập, giọng nói hay XR vật lý.

**M4 · Đối chiếu Windows.** Đã quan sát token_expires_at của lượt đầu bằng started_at của lượt tiếp theo khi hai lần đọc UTC trùng nhau. Thử đồng hồ lặp, đứng và lùi. Giữ phép so sánh nghiêm ngặt trong test_chrome_fixture_uses_real_api_and_postgres, không nới timeout hoặc đổi số sự kiện.

**UC-18 · Kiểm tra chuyển pha.** Trong product-ui-real-e2e.mjs, đăng ký và kích hoạt gói bằng tiến trình bất đồng bộ để Chrome tiếp tục phát sự kiện. Gắn trạng thái đăng ký với từng GET đúng URL tại thời điểm gửi. Yêu cầu trước kích hoạt được phép nhận 404 khi chưa có gói. Yêu cầu gửi sau xác nhận kích hoạt vẫn phải thành công. Kiểm riêng 404 trước, 200 sau, mã phòng, bản sửa đổi, manifest và ánh xạ. Không bỏ kiểm tra lỗi toàn phiên.

**TC-12 · Sau 30ef02b.** Với hai tab, ghi A rồi đóng tab đó. Mô phỏng 80 ms đọc giá trị trước A ở tab đã nhận storage. Khi ghi B phải còn hai ID theo thứ tự. Kiểm riêng hủy, đổi phiên và hết hạn chờ. Phân biệt phép thử có tiêm độ trễ với tần suất ngoài thực tế. Chạy lại kịch bản hai tab ngoại tuyến, mất ACK và khởi động API. Đối soát JSON và CSV trên cùng phiên R5 bằng --report-webgl. Giữ giới hạn 10 giây của databaseFault và phân biệt lỗi khởi tạo, kết nối và thực thi khi block hoặc restore. Không ghi URL kết nối.

**TC-18 · Tư vấn thiết bị cho nhóm.** Kiểm câu có và không dấu, vai người nhận, trạng thái đổi giữa hai lần đọc, thiếu thiết bị, khác phòng, sai UUID, yêu cầu ghi, số chỗ và khoảng cách. Chỉ đề xuất đích khi đủ căn cứ cho cả hai thiết bị. Kiểm thêm cách hỏi ý nghĩa thiết bị. Câu phát triển không được tính vào bộ chấm độc lập.

## Đối chiếu trên Windows từ 8280bf6

**Hồi quy ghi đồng thời ngày 01/01/2027.** Trên 5fcf9d3, 8/10 lượt đầy đủ đạt. Lượt 5 và 9 hết thời gian chờ biên nhận đóng thông tin sau khi đã đối chiếu hai ID. Bộ PostgreSQL riêng tái hiện hàng đợi một ID. Đo bổ sung 24 lượt đến bước ngoại tuyến cho thấy hai lần cả hai tab nhận click nhưng đều đọc hàng đợi rỗng trước khi nhận thông báo ghi của tab kia. Kiểm thử phải tạo lại cửa sổ đọc cũ một cách xác định, chặn ghi đè đến khi thấy đồng hồ mới của cùng phiên, bỏ qua phiên khác, hủy khi rời trang. Kiểm lại hai hướng ghi, kết thúc, thu hồi, 128 và 500/501. Không suy nguyên nhân lỗi đóng thông tin hoặc lỗi sẵn sàng chỉ từ kết quả này.

**Kết quả cục bộ ngày 01/01/2027.** Trên 8280bf6, ba lượt đặt checkout trong thư mục bị Vite chặn không đi tới Visitor. Sau khi chuyển thư mục, hai trong bốn lượt đạt. Một lượt hết 120 giây ở tiến trình kiểm thử. Một lượt đã giữ đủ hai ID nhưng API sau khởi động lại chưa sẵn sàng trong 15 giây. Chưa xác định nguyên nhân sâu hơn. Không thay đổi logic hàng đợi hoặc thời hạn. Một lượt chẩn đoán trên 4e60622 đạt với API khởi động lại trong 4.477 ms.

Product trên 8280bf6 có một lượt hết thời gian mở Viewer và một lượt đạt 8/8 với báo cáo tắt WebGL. Trên f772164, ca `--report-webgl` đạt 8/8 và dọn cụm. Chrome dùng SwiftShader. Sáu hàng lần lượt là `session_start`, `room_enter`, `object_select`, `info_open`, `info_close`, `session_end`. Chuyển sang thẻ phiên đóng thông tin AC-01. Đối chiếu hai bản xuất theo ID phiên, ID sự kiện, ordinal, loại và đối tượng. Kiểm tra câu trả lời sau cập nhật trạng thái mô phỏng độc lập với kiểm tra WebSocket. Phép thử không đo micro, XR vật lý hoặc người dùng thật.

- TC-12, FR-13 và FR-14. Tách Vite, API lần đầu và API sau khởi động lại trong log. Giữ ngân sách 15 giây mỗi lần chờ. Hai tab cùng phiên phải thấy cùng hai ID khác nhau theo thứ tự hàng đợi, mỗi đối tượng mẫu được chọn một lần. Kiểm tra cả hai ID ở phản hồi đã commit nhưng bị chặn, sau tải lại và ở biên nhận duplicate. Đối chiếu đúng 7 và 5 hàng với PostgreSQL, JSON và CSV. Giữ các ca thu hồi, đổi phiên, hàng đợi 128 và ordinal 500/501. Ghi riêng từng lượt trong chuỗi 10 lần trên một SHA. Đây là kiểm tra kỹ thuật, không thay thế MT3.
- Product. Chạy lệnh trong [D09](../deployment/D09-OPERATIONS.md) cả với và không có cờ WebGL cho phần báo cáo. Trước consent, kiểm tra R5, canvas WebGL2 và lượt vẽ. Sau consent, chọn AC-01, mở thông tin, hỏi hướng dẫn viên và thiết bị, đổi trạng thái mô phỏng qua Admin rồi xác nhận câu trả lời cập nhật. Tra đúng phiên đã kết thúc, đối chiếu ID, loại và thứ tự sự kiện trong hai định dạng. Chỉ số hội thoại có đồng ý được kiểm riêng. Khi đổi vai và khi quay lại hướng dẫn viên, kiểm tra ô lưu chỉ số chưa được chọn, sau đó đồng ý cho vai hiện tại. Đối chiếu ba lượt hướng dẫn viên, một lượt thiết bị và một lượt không lưu chỉ số. Giữ kiểm tra khóa xuất khi bộ lọc sai.

## Mục đích và phạm vi

Kế hoạch đánh giá việc khách mở và tham quan phòng, quản trị viên duy trì thông tin, và hệ thống giữ đúng dữ liệu khi kết nối gián đoạn. Phép thử được thiết kế để quan sát hành vi, kiểm tra quyền và đối chiếu các bản ghi có thể phục hồi. Kịch bản chạy với phòng hoặc thiết bị thật có điều kiện riêng.

## Môi trường, dữ liệu và phương pháp

Bài thử đơn vị xác minh logic nhỏ như kiểm dữ liệu đầu vào, định danh và hàng chờ. Bài tích hợp chạy ứng dụng và PostgreSQL trên cơ sở dữ liệu thử riêng. Bài trình duyệt chạy ở môi trường phát triển hoặc bản trình diễn, ghi kích thước màn hình và khả năng WebGL. IWER là công cụ giả lập để kiểm vòng đời phiên AR/VR. Đo trên thiết bị thật cần dùng thiết bị và quy trình được duyệt.

Mỗi lần chạy ghi điều kiện, dữ liệu, bước thực hiện, kết quả mong đợi và kết quả quan sát. Kết luận đạt áp dụng khi đủ bước, kết quả khớp và không còn lỗi chưa giải thích trong phạm vi đó. Trường hợp thiếu quyền, dữ liệu hoặc thiết bị được ghi riêng. Với phép thử ghi sự kiện và báo cáo, người kiểm tạo trước tập đối chiếu độc lập và kiểm định danh, thứ tự, số lượng lẫn bản ghi trùng.

## Danh mục ca kiểm thử

Các ca kiểm thử xác định việc cần thực hiện. Kết quả quan sát và giới hạn nằm trong bảng thực thi sau các thủ tục.

<!-- publication:table Danh mục ca kiểm thử theo mục đích -->

| Mã | Ca kiểm thử |
| --- | --- |
| TC-01 | Mở đúng phòng và nhận biết phòng khóa |
| TC-02 | Di chuyển, chọn đối tượng và khôi phục cảnh |
| TC-03 | Đối chiếu mã trong cảnh và danh mục |
| TC-04 | Thao tác ghế và vùng va chạm |
| TC-05 | Kiểm tra trạng thái được công bố |
| TC-06 | Vào, thoát và phục hồi chế độ XR |
| TC-07 | Xử lý thiếu hoặc sai tệp mô hình |
| TC-08 | Xác thực và cô lập quyền quản trị |
| TC-09 | Tạo, sửa và lưu trữ đối tượng |
| TC-10 | Cập nhật trạng thái khi có xung đột |
| TC-11 | Đồng bộ lại khi mất kết nối |
| TC-12 | Khôi phục và gửi lại sự kiện của fixture Visitor legacy |
| TC-13 | Ghi phiên, gửi câu hỏi và đánh giá |
| TC-14 | Đọc và xuất báo cáo theo bộ lọc |
| TC-15 | Kiểm và kích hoạt gói phòng |
| TC-16 | Duyệt bằng bàn phím và màn hình hẹp |
| TC-17 | Đánh giá thực địa theo MT1–MT3 |
| TC-18 | Truy xuất và định tuyến theo mã |
| TC-19 | Sửa tri thức và mô phỏng AC |
| TC-20 | Phân quyền và đồng thuận |

## Thủ tục theo ca

### TC-01 · Mở đúng phòng và nhận biết phòng khóa

**Mục đích.** Xác minh danh mục điều hướng đúng và giải thích mục chưa khả dụng.

**Yêu cầu liên quan.** FR-01.

**Môi trường, tiền điều kiện và dữ liệu.** Chrome trên máy tính và viewport di động; P507 sẵn sàng, hai vị trí chưa khảo sát.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-01 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Mở trang chủ và chọn Không gian | Danh mục hiển thị P507 và hai vị trí khóa. |
| 2 | Chọn Mở không gian 3D trên thẻ P507 | Trang tham quan được mở với mã P507. |
| 3 | Mở thông tin một vị trí chưa khảo sát | Lý do hiển thị, không mở cảnh. |

### TC-02 · Di chuyển, chọn đối tượng và khôi phục cảnh

**Mục đích.** Kiểm tra chuyển động, thao tác xem thông tin và xử lý lỗi hiển thị.

**Yêu cầu liên quan.** FR-02, MT2-01.

**Môi trường, tiền điều kiện và dữ liệu.** Chrome máy tính; P507 đã tải; điều khiển chuột và bàn phím; môi trường có thể gây mất WebGL.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-02 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Chọn vùng cảnh rồi di chuyển và xoay | Góc nhìn thay đổi trong vùng hợp lệ, vật cản chặn di chuyển. |
| 2 | Chọn một đối tượng rồi mở bảng Thông tin | Thông tin của đối tượng xuất hiện và góc nhìn giữ nguyên. |
| 3 | Chọn Đặt lại, sau đó gây mất WebGL | Góc nhìn trở về điểm đầu, sự cố được báo và trang giữ đường khôi phục hoặc danh sách. |

**Kiểm hướng nhìn.** Chọn hàng trong danh sách và kiểm camera giữ nguyên. Bấm **Hướng về đối tượng** với vật có ánh xạ xác minh để kiểm hướng đổi và tọa độ đứng giữ nguyên. Nút không xuất hiện khi chưa có ánh xạ xác minh hoặc cảnh Web3D chưa sẵn sàng.

### TC-03 · Đối chiếu mã trong cảnh và danh mục

**Mục đích.** Kiểm tra điều kiện để thông tin gắn đúng vật thể.

**Yêu cầu liên quan.** FR-03, MT1-02.

**Môi trường, tiền điều kiện và dữ liệu.** Cơ sở dữ liệu thử riêng và bộ danh mục trống, 121 và 150 đối tượng; có thể trì hoãn một yêu cầu đọc quá 4 giây.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-03 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Mở P507 với danh mục trống rồi bộ 121 mục | Giao diện phân biệt thiếu dữ liệu và sai ánh xạ. |
| 2 | Nạp 150 mục hợp lệ, làm trễ một lượt đọc rồi thử lại | Hệ thống không chấp nhận dữ liệu dở dang và xác minh được bộ đủ. |
| 3 | Chọn cùng đối tượng trong danh sách và trong cảnh | Hai lần chọn dẫn đến cùng định danh danh mục và thông tin. |

**Tiêu chí bổ sung cho tra cứu.** Trong danh sách khách và Shared Viewer của Admin, tìm tên tiếng Việt có dấu, không dấu và chữ hoa. Các từ khóa tương đương phải trả cùng danh sách với bộ lọc đang áp dụng. Tìm bằng mã mô hình hoặc UUID vẫn trả đúng đối tượng. Văn bản hiển thị giữ dấu và lựa chọn vẫn mở đúng bảng thông tin. Kiểm riêng Catalog trung tính trả nhãn bằng logical ID. Cùng vật phải tìm được qua mô tả của gói phòng và qua mã gốc. Khi Catalog có nhãn riêng, hiển thị và tìm theo nhãn đó.

### TC-04 · Thao tác ghế và vùng va chạm

**Mục đích.** Xác minh chu trình tương tác và điều kiện chặn ghế.

**Yêu cầu liên quan.** FR-04.

**Môi trường, tiền điều kiện và dữ liệu.** R5 có 34 ghế tương tác; một vị trí trống và một trường hợp có vật cản.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-04 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Chọn ghế đang cất và kéo | Ghế và vùng va chạm cập nhật cùng nhau. |
| 2 | Ngồi rồi đứng dậy | Hệ thống đổi trạng thái người dùng theo từng thao tác. |
| 3 | Cất ghế, sau đó lặp tại vị trí bị cản | Ghế trở về vị trí ban đầu khi đường trống; thao tác không an toàn bị chặn. |

### TC-05 · Kiểm tra trạng thái được công bố

**Mục đích.** Đảm bảo dữ liệu quản trị riêng không xuất hiện trong trang khách.

**Yêu cầu liên quan.** FR-05, FR-20.

**Môi trường, tiền điều kiện và dữ liệu.** Admin thử riêng; mẫu lịch phòng, tình trạng thiết bị và thông tin trưng bày.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-05 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Lưu quan sát riêng rồi mở trang khách | Trang quản trị đọc được dữ liệu riêng; trang khách không hiển thị bản riêng. |
| 2 | Công bố quan sát mẫu hợp lệ bằng công cụ bảo trì | Quan sát được lưu cùng loại, nguồn và thời điểm. |
| 3 | Đối chiếu trang khách ở từng loại | Trang chỉ hiển thị nội dung công khai và nguồn đã khai. |

### TC-06 · Vào, thoát và phục hồi chế độ XR

**Mục đích.** Kiểm tra điều kiện mở phiên và trở lại chế độ web.

**Yêu cầu liên quan.** FR-06, NFR-05, MT2-02.

**Môi trường, tiền điều kiện và dữ liệu.** Chrome và IWER cho AR, VR; cấu hình không hỗ trợ để kiểm dự phòng.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-06 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Kiểm tra tùy chọn với và không có khả năng phù hợp | Mỗi tùy chọn phản ánh khả năng; Web3D vẫn dùng được. |
| 2 | Chọn Trải nghiệm AR hoặc Vào VR, dùng điều khiển tương ứng | Mở đúng chế độ và cho phép thao tác phù hợp với chế độ. |
| 3 | Thoát hoặc gây lỗi phiên | Giải phóng tài nguyên phiên và trở lại chế độ web. |

### TC-07 · Xử lý thiếu hoặc sai tệp mô hình

**Mục đích.** Giữ được danh sách đối tượng khi cảnh không thể tải.

**Yêu cầu liên quan.** FR-07.

**Môi trường, tiền điều kiện và dữ liệu.** Gói P507 kiểm thử, một biến thể thiếu hoặc sai nội dung và một bản hợp lệ.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-07 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Mở phòng với gói lỗi | Giao diện báo lỗi, danh sách tiếp tục hoạt động. |
| 2 | Chọn Thử lại khi lỗi chưa sửa | Cảnh không được mở từ tệp lỗi. |
| 3 | Khôi phục gói chuẩn và chọn Thử lại | Cảnh chỉ xuất hiện sau khi tệp qua kiểm tra. |

### TC-08 · Xác thực và cô lập quyền quản trị

**Mục đích.** Đảm bảo thao tác ghi chỉ chạy với phiên có quyền.

**Yêu cầu liên quan.** FR-08, NFR-02.

**Môi trường, tiền điều kiện và dữ liệu.** Máy cục bộ, tài khoản mẫu, môi trường thử có thể kiểm thiếu mã chống giả mạo yêu cầu.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-08 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Đăng nhập đúng rồi đọc dữ liệu quản trị | Trang mở danh mục riêng và máy chủ cấp phiên. |
| 2 | Gửi yêu cầu ghi thiếu mã chống giả mạo hoặc sai nguồn | Yêu cầu bị từ chối; dữ liệu không thay đổi. |
| 3 | Đăng xuất rồi dùng lại phiên cũ | Phiên không còn hiệu lực; ứng dụng yêu cầu vào lại khi phù hợp. |

### TC-09 · Tạo, sửa và lưu trữ đối tượng

**Mục đích.** Đảm bảo danh mục giữ định danh và đúng phạm vi xem.

**Yêu cầu liên quan.** FR-09.

**Môi trường, tiền điều kiện và dữ liệu.** Tài khoản quản trị và một đối tượng mẫu có thể lưu trữ; có trang khách đối chiếu.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-09 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Tạo đối tượng mẫu và mở lại bản ghi | Bản ghi có mã định danh ổn định. |
| 2 | Sửa thông tin rồi lưu | Phiên bản mới xuất hiện và giữ cùng mã định danh. |
| 3 | Lưu trữ và đọc lại từ hai vai trò | Admin vẫn tra được bản lưu trữ. Đọc công khai theo UUID mới tạo riêng trả 404 cả trước và sau khi lưu trữ. Đối tượng synthetic đã có vẫn đọc được như trước. |

### TC-10 · Cập nhật trạng thái khi có xung đột

**Mục đích.** Xác minh trường hợp hai lần ghi trên cùng phiên bản.

**Yêu cầu liên quan.** FR-10, FR-11, DR-02, FR-20, MT1-03.

**Môi trường, tiền điều kiện và dữ liệu.** Cơ sở dữ liệu riêng có trạng thái mẫu và hai màn hình cùng đọc một phiên bản.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-10 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Lưu một quan sát hợp lệ | Giá trị mới và lịch sử được lưu nhất quán. |
| 2 | Gửi thay đổi từ phiên bản cũ | Máy chủ trả 409, bản nháp còn để đối chiếu. |
| 3 | Đọc lịch sử và luồng thông báo | Chỉ có thay đổi đã lưu trong lịch sử và phạm vi quyền đúng. |

### TC-11 · Đồng bộ lại khi mất kết nối

**Mục đích.** Kiểm khả năng nhận thay đổi công khai sau gián đoạn.

**Yêu cầu liên quan.** FR-12, MT1-04.

**Môi trường, tiền điều kiện và dữ liệu.** Trang khách đã đồng bộ; quyền ghi quan sát mẫu; phép thử có thể dừng API hoặc bỏ bản tin.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-11 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Công bố thay đổi và kiểm trang khách | Trang nhận nội dung công khai phù hợp. |
| 2 | Dừng API hoặc tạo khoảng thiếu bản tin | Trang báo dữ liệu cũ và giữ bản gần nhất. |
| 3 | Mở lại dịch vụ và đợi sẵn sàng | Trang nhận bản mới; khách không nhận dữ liệu riêng. |

### TC-12 · Khôi phục và gửi lại sự kiện mẫu

**Mục đích.** Kiểm lưu bền, thứ tự và chống ghi trùng của Visitor fixture legacy. Ca sản phẩm dùng TC-13.

**Yêu cầu liên quan.** FR-13, FR-14, FR-15, FR-19, DR-02, MT3-01, MT3-02, MT3-03.

**Môi trường, tiền điều kiện và dữ liệu.** Phiên mẫu đã đồng thuận, hai tab, môi trường gián đoạn mạng và danh sách mã sự kiện chuẩn.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-12 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Bắt đầu, tải lại hoặc mở hai tab | Cùng phiên được khôi phục trong điều kiện cho phép. |
| 2 | Mất kết nối rồi ghi 128 tương tác và kết thúc | Hàng chờ giữ giới hạn và dành chỗ cho sự kiện kết thúc. |
| 3 | Nối lại, gửi lại mục mất xác nhận và so dữ liệu | Có một lần bắt đầu và một lần kết thúc; sự kiện hợp lệ đúng thứ tự và mã không trùng. |

### TC-13 · Ghi phiên, gửi câu hỏi và đánh giá

**Mục đích.** Kiểm Visitor sản phẩm, đồng thuận riêng cho câu hỏi và đánh giá, cập nhật câu hỏi từ Admin và hồi phục khi thao tác còn chờ (G10/G11/G14).

**Yêu cầu liên quan.** FR-16, FR-17, MT3-01.

**Môi trường, tiền điều kiện và dữ liệu.** Bản chạy cục bộ có cơ sở dữ liệu riêng; cấu hình bật và tắt; nội dung mẫu không có dữ liệu cá nhân.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-13 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Thử khi tính năng tắt và khi khách từ chối | Khách vẫn tham quan được, không mở phiên ghi khi chưa đồng ý. |
| 2 | Đồng ý, bắt đầu ghi, tải lại khi còn quyền rồi kết thúc | ID phiên và ID lượt ghé giữ nguyên sau tải lại. Sau xác nhận `session_end`, phiên và lượt ghé mở cùng được đóng. |
| 3 | Gửi câu hỏi và đánh giá riêng, rồi cập nhật câu hỏi bằng Admin | Từng lượt có xác nhận riêng; quản trị viên đọc và cập nhật đúng quyền. |
| 4 | Gián đoạn khi còn thao tác chờ, hết quyền ghi rồi tải lại và thử đồng bộ | Giữ mã sự kiện và lượt ghé gốc, báo dừng ghi và giữ thao tác chờ. Quyền xóa độc lập có thể dùng trong thời hạn còn lại, với xác nhận từ máy chủ. |
| 5 | Mất xác nhận sau khi ghi thao tác, chuyển sang phòng thử rồi đồng bộ lại | Sự kiện được đối chiếu ở lượt ghé gốc. Lượt ghé mới chỉ có hiệu lực khi máy chủ xác nhận. ID phiên giữ nguyên, lượt cũ đóng, lượt mới có ID riêng và hai sự kiện `room_exit`, `room_enter` được ghi theo thứ tự. |

### TC-14 · Đọc và xuất báo cáo theo bộ lọc

**Mục đích.** Kiểm kết quả tổng hợp và dữ liệu xuất so với tập tham chiếu.

**Yêu cầu liên quan.** FR-18, MT3-04.

**Môi trường, tiền điều kiện và dữ liệu.** 50 phiên, 100 lượt ghé, 1.000 mã sự kiện mẫu, khoảng lọc UTC, phòng và tài khoản có quyền xuất.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-14 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Lọc theo thời gian và phòng rồi mở chi tiết | Danh sách và chi tiết cùng phạm vi dữ liệu. |
| 2 | Xuất JSON và CSV | Máy chủ tạo tệp đúng quyền và định dạng. |
| 3 | Đối chiếu số lượng, mã và thứ tự | Dữ liệu khớp tập tham chiếu trong phạm vi lọc. |

### TC-15 · Kiểm và kích hoạt gói phòng

**Mục đích.** Xác minh khóa gói, lịch sử và hành vi khi đầu vào sai.

**Yêu cầu liên quan.** DR-01, NFR-06.

**Môi trường, tiền điều kiện và dữ liệu.** Gói R5 chuẩn, bản thay đổi nội dung, định danh mục tiêu và cơ sở dữ liệu thử được bảo vệ.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-15 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Kiểm và kích hoạt gói hợp lệ | Gói hoạt động với 150 mã ánh xạ đúng. |
| 2 | Chạy lại và đối chiếu dữ liệu trước sau | Không nhân đôi ánh xạ hoặc làm mất lịch sử hợp lệ. |
| 3 | Thử tệp sai, phiên bản sai hoặc đích không khớp | Hệ thống từ chối ghi và nêu nguyên nhân. |

### TC-16 · Duyệt bằng bàn phím và màn hình hẹp

**Mục đích.** Kiểm thao tác có thể tiếp cận trong phạm vi giao diện mẫu.

**Yêu cầu liên quan.** NFR-01.

**Môi trường, tiền điều kiện và dữ liệu.** Chrome máy tính, viewport 390 × 844 giả lập, bàn phím và công cụ phân tích tự động.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-16 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Duyệt bằng Tab rồi mở bảng thông tin | Thứ tự và dấu tiêu điểm quan sát được. |
| 2 | Đóng bảng và đổi kích thước cửa sổ | Tiêu điểm quay về vị trí thích hợp và bố cục đáp ứng. |
| 3 | Kiểm tự động rồi xem thủ công phần chưa kết luận | Báo cáo ghi phạm vi, lỗi và các bước cần kiểm riêng. |

### TC-17 · Đánh giá thực địa theo MT1–MT3

**Mục đích.** Thu bằng chứng chính thức của 13 chỉ tiêu theo quy trình gốc.

**Yêu cầu liên quan.** NFR-03, NFR-04, NFR-05, MT1-01, MT1-02, MT1-03, MT1-04, MT2-01, MT2-02, MT2-03, MT2-04, MT2-05, MT3-03, MT3-04.

**Môi trường, tiền điều kiện và dữ liệu.** Cần phòng được xác nhận, dữ liệu có quyền, thiết bị, người tham gia đồng thuận và tải thử đã duyệt.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-17 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Kiểm điều kiện và phiên bản theo quy trình | Chỉ bắt đầu khi đủ phê duyệt và đầu vào. |
| 2 | Chạy tác vụ và phép đo theo từng KPI | Bằng chứng giữ cấu hình, mẫu, nhật ký lỗi và phép đo. |
| 3 | Tính chỉ tiêu và đối chiếu ngưỡng gốc | Mỗi KPI có kết luận riêng dựa trên bằng chứng đã xác nhận. |

### TC-18 · Hỏi theo đối tượng và mục đích

**Mục đích.** Hỏi theo đối tượng và mục đích.

**Yêu cầu liên quan.** FR-21.

**Môi trường, tiền điều kiện và dữ liệu.** Hướng dẫn viên, giảng viên và hai máy điều hòa có hồ sơ công khai.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-18 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Hỏi vị trí camera 01 rồi hỏi điều hòa thứ hai có dùng được không | Đích nhìn đúng mã camera. Câu sau trả trạng thái máy thứ hai. |
| 2 | Hỏi chung về điều hòa rồi hỏi máy số 99 | Yêu cầu làm rõ khi nhiều đích. Không thay số 99 bằng máy có thật. |
| 3 | Chạy lại 100 cặp mã và câu hỏi v1 | Ghi điểm riêng A, B, C. Tách kết quả hồi quy khỏi câu hỏi mới. |

### TC-19 · Kiểm tra thay đổi dữ liệu

**Mục đích.** Kiểm tra thay đổi dữ liệu.

**Yêu cầu liên quan.** FR-22.

**Môi trường, tiền điều kiện và dữ liệu.** Admin có quyền trong P507 mô phỏng, hai máy khác trạng thái.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-19 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Ghi phiên bản rồi cập nhật riêng máy 01 sang bảo trì | Đọc lại đúng trạng thái qua hướng dẫn viên và trực tiếp. Máy 02 không đổi. |
| 2 | Gửi lại phiên bản cũ | Nhận HTTP 409, không ghi đè dữ liệu mới. |
| 3 | Sửa tri thức và hỏi lại | Nguồn và nội dung khớp phiên bản mới. Không cộng mẫu phiên bản cũ. |

### TC-20 · Quyền truy cập và đo lường

**Mục đích.** Quyền truy cập và đo lường.

**Yêu cầu liên quan.** NFR-07.

**Môi trường, tiền điều kiện và dữ liệu.** Bật agent trong môi trường Product dùng dữ liệu thử riêng.

<!-- publication:table Thao tác và dấu hiệu quan sát của TC-20 -->

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Hỏi khi thiếu phiên hoặc chưa đồng ý đo | Không ghi chỉ số. |
| 2 | Mở phiên, vào phòng, đồng ý đo và gửi câu hỏi | Ghi đúng một lượt theo mã và phiên bản. Không lưu lời hỏi hoặc âm thanh vào bảng đo. |
| 3 | Kết thúc phiên rồi thử yêu cầu đo, chuyển hồ sơ sang nội bộ | Không ghi thêm mẫu. Khách không đọc được hồ sơ nội bộ. |

## Đối chiếu bản tham quan trên điện thoại

<!-- publication:table Truy vết kiểm thử Guest Preview và AR trên điện thoại -->

| Phạm vi | Ca hiện hành và hành vi cần kiểm |
| --- | --- |
| Gói phòng | TC-01, TC-15. Guest Preview tắt mặc định. Bản hoạt động mở đúng P507, trả đúng revision và từ chối bundle sai hash. |
| Giao diện và vòng đời | TC-06, TC-16. Trên màn hình hẹp, nhấn nút AR một lần từ cử chỉ của khách. Nhấn liên tiếp khi đang xin quyền vẫn chỉ tạo một yêu cầu. Từ chối quyền, thoát và mở lại giữ đường về Web3D. |
| Phân quyền | TC-08, TC-13, TC-14. Gọi trực tiếp tuyến sai Host, Origin, method, phòng và phạm vi WebSocket. API quản trị, lưu phiên, phản hồi và xuất báo cáo bị từ chối trên profile khách. |
| Điện thoại thật | TC-17. Chủ dự án thử Samsung Galaxy A17 5G qua URL HTTPS đã duyệt, kiểm quyền camera, nhận diện bàn, đặt, chọn, thoát, vào lại và ghi hiện tượng khi chuyển nền hoặc mất mạng. |

Trong Chrome ở viewport 390 × 844, khách mở được P507 và trình dựng tải đúng manifest và mô hình, mỗi tệp một lần. Bài kiểm mô phỏng trình duyệt từ chối quyền ghi nhận một yêu cầu khi chạm, chặn thao tác lặp khi đang xin quyền và cho phép thử lại. Cảnh Web3D tiếp tục hiển thị. Phép thử IWER ghi nhận đặt mô hình trên bàn tổng hợp, chọn đối tượng và thoát. Trên PostgreSQL synthetic, tuyến đọc và WebSocket đúng phòng hoạt động, còn revision lỗi, tuyến ghi và phạm vi không được cấp quyền bị từ chối.

Khi thêm phòng hoặc đối tượng ngoài phạm vi sau lúc máy chủ khởi động, bài kiểm PostgreSQL gửi lại các yêu cầu đọc và quan sát dịch vụ từ chối. Bài kiểm cũng sửa mapping, bỏ kích hoạt revision và thay tệp mô hình để kiểm đường từ chối và phục hồi. Bài kiểm trình duyệt điều khiển thời điểm cấp phiên để tái hiện chuyển nền, rời trang và đổi trình dựng, rồi kiểm phiên cũ đã đóng trước khi thử lại. Giao diện dành cho khách chỉ có bảng **Thông tin**.

Kết quả Chrome mô phỏng và kiểm API trên database synthetic chỉ áp dụng cho cấu hình kiểm thử. Thiết bị vật lý, camera và FPS đại diện thuộc lượt nghiệm thu riêng.

## Báo cáo thực thi theo ca

Bảng tóm tắt kết quả đã có bằng chứng từ các lần kiểm tra được ghi nhận trước khi xuất bản. Phạm vi thực thi từng ca được đọc cùng giới hạn ở cột cuối. Quy trình thực địa áp dụng [KPI gốc](../02-requirements-kpi.md) và [hướng dẫn thu bằng chứng](../closure/FIELD-AND-KPI-PROTOCOL.md).

<!-- publication:table Kết quả đã truy xuất và giới hạn theo ca -->

| Ca | Kết luận | Quan sát đã ghi nhận | Giới hạn |
| --- | --- | --- | --- |
| `TC-01` | Đạt trong phạm vi đã kiểm | Báo cáo trình duyệt ghi nhận danh mục, thẻ P507 và vị trí khóa. | Thiết bị di động vật lý chưa thuộc lượt này. |
| `TC-02` | Đạt trong phạm vi đã kiểm | Chrome trên R5 kiểm di chuyển, chọn vật, đặt lại và lặp mất/khôi phục ngữ cảnh. | Kết quả áp dụng cho bản trình diễn và thiết bị đã dùng. |
| `TC-03` | Đạt trong phạm vi đã kiểm | Lượt tích hợp danh mục ghi trống, sai ở bộ 121 và xác minh 150/150, có trường hợp thử lại sau hết thời gian. | Ánh xạ kỹ thuật, chờ kiểm kê thực địa. |
| `TC-04` | Đạt trong phạm vi đã kiểm | Báo cáo Chrome ghi đủ chu trình của 34 ghế, đi tới các ghế khó tiếp cận và trường hợp bị cản. | Phê duyệt bố cục P507 được ghi riêng với phép thử điều khiển. |
| `TC-05` | Đạt trong phạm vi đã kiểm | Bài tích hợp xác minh ba loại trạng thái công khai và phân tách nguồn ghi riêng. | Các giá trị dùng dữ liệu tổng hợp. |
| `TC-06` | Đạt trên giả lập | Báo cáo IWER có AR và VR, thao tác ghế, thay đổi đầu vào, thoát và vào lại. | Chưa thử kính VR hoặc AR di động thật. |
| `TC-07` | Đạt trong phạm vi đã kiểm | Báo cáo Chrome ghi nhận từ chối tệp bị sửa, thử lại và tải bản hợp lệ. | Phạm vi P507 trên trình duyệt kiểm thử. |
| `TC-08` | Đạt trong phạm vi đã kiểm | Bài tích hợp ghi nhận kiểm phiên, đăng xuất, hết hạn và kiểm mã chống giả mạo. | Tài khoản và máy chủ cục bộ. |
| `TC-09` | Đạt trong phạm vi đã kiểm | Lượt tích hợp Chrome/PostgreSQL kiểm tạo, sửa, lưu trữ và giới hạn dữ liệu công khai. | Dữ liệu mẫu. |
| `TC-10` | Đạt trong phạm vi đã kiểm | Bài PostgreSQL kiểm xung đột phiên bản, lịch sử, vùng dữ liệu và hủy giao dịch lỗi. | Dữ liệu mẫu; kết quả theo đúng cấu hình thử. |
| `TC-11` | Đạt trong phạm vi đã kiểm | Đã kiểm khởi động lại dịch vụ và giao diện chuyển từ báo dữ liệu cũ sang đồng bộ. | Chưa đo độ trễ theo tải thực địa. |
| `TC-12` | Đạt trong phạm vi fixture legacy | Kiểm mất xác nhận, tải lại, hai tab, gửi trùng và kết thúc khi hàng chờ đầy. | Các tổ hợp khóa, lưu trữ và chuyển lượt của Visitor sản phẩm được truy vết ở TC-13. |
| `TC-13` | Đạt trong phạm vi synthetic | G10: thiếu Web Locks, lỗi lưu trữ, C01 hết quyền ghi, C02 đổi phòng khi mất ACK. G11: chuyển lượt sát giới hạn. G14: xóa độc lập qua gián đoạn. Đã kiểm đồng thuận, câu hỏi/đánh giá và Admin. | CI kiểm C01 asset-free và C01/C02 trên PostgreSQL trung tính. Chromium với R5/TESTROOM và PostgreSQL dùng bundle owner-local. Chính sách và nghiệm thu dữ liệu thật còn chờ. |
| `TC-14` | Đạt với dữ liệu tổng hợp | Tập tham chiếu đã đối chiếu 50 phiên, 100 lượt ghé và 1.000 mã sự kiện với dữ liệu báo cáo và xuất. | Số phiên mẫu không đại diện số người dùng thật. |
| `TC-15` | Đạt trong phạm vi đã kiểm | Đã đối chiếu gói, 150 ánh xạ, kích hoạt lại và cô lập phiên bản/gói trên PostgreSQL riêng. | Áp dụng cho các gói được kiểm. |
| `TC-16` | Một phần | Có bài thử nhiều viewport, tiêu điểm và phân tích tự động ở các bảng đã ghi trong hồ sơ. | Chưa đánh giá đầy đủ thủ công hoặc với thiết bị thật. |
| `TC-17` | Chưa thực thi | Chưa có lượt chạy đủ điều kiện theo quy trình MT1–MT3. | Thiếu điều kiện về phòng, dữ liệu được cấp quyền, thiết bị và người tham gia. |

## Ma trận truy vết yêu cầu

Đối chiếu mỗi yêu cầu với nghiệp vụ và ca kiểm thử. Chỉ tiêu thực địa chờ nghiệm thu theo quy trình gốc. Các cột thành phần và bằng chứng chi tiết được giữ trong nguồn kỹ thuật.

<!-- publication:table Liên hệ giữa yêu cầu, nghiệp vụ và ca kiểm thử -->

| Yêu cầu | Nghiệp vụ | Thiết kế | Thành phần | Kiểm thử | Bằng chứng và giới hạn |
| --- | --- | --- | --- | --- | --- |
| FR-01 | UC-01 | D07 | [Product routing](../../apps/web/src/app/App.tsx) | TC-01 | E-preview, E-ui · kỹ thuật |
| FR-02 | UC-02 | D04 | [Desktop](../../apps/web/src/runtime/p507/Desktop.tsx) | TC-02 | E-r5, E-preview · kỹ thuật |
| FR-03 | UC-03 | D04 | [Adapter](../../apps/web/src/features/p507/mappingAdapter.ts) | TC-03 | E-preview, E-web · kỹ thuật |
| FR-04 | UC-04 | D04 | [Chair runtime](../../apps/web/src/runtime/p507/chairs.ts) | TC-04 | E-r5, E-web · kỹ thuật |
| FR-05 | UC-05 | D04 | [Digital Twin hook](../../apps/web/src/features/p507/useP507DigitalTwin.ts) | TC-05 | E-preview, E-pg · kỹ thuật |
| FR-06 | UC-06 | D04 | [XR session](../../apps/web/src/runtime/p507/session.ts) | TC-06 | E-r5 · emulation, chờ thiết bị |
| FR-07 | UC-07 | D04 | [R5 loader](../../apps/web/src/runtime/p507/load.ts) | TC-07 | E-r5 · kỹ thuật |
| FR-08 | UC-08 | D06 | [Admin auth](../../apps/api/app/modules/admin_auth.py) | TC-08 | E-preview, E-api · kỹ thuật local |
| FR-09 | UC-09 | D06 | [Catalog manual](../../apps/api/app/modules/admin_catalog.py) | TC-09 | E-preview, E-pg · kỹ thuật |
| FR-10 | UC-10 | D05 | [State service](../../apps/api/app/modules/state/service.py) | TC-10 | E-preview, E-pg · kỹ thuật |
| FR-11 | UC-11 | D05 | [State reads](../../apps/api/app/modules/state/read.py) | TC-10 | E-preview, E-pg · kỹ thuật |
| FR-12 | UC-12 | D06 | [Realtime](../../apps/api/app/modules/realtime) | TC-11 | E-preview, E-pg · kỹ thuật |
| FR-13 | UC-13 | D06 | [Visitor synthetic](../../apps/api/app/modules/visitor.py) | TC-12 | E-dev, E-pg · bài thử mẫu |
| FR-14 | UC-14 | D04 | [Visitor hook](../../apps/web/src/features/visitor/useVisitor.ts) | TC-12 | E-pg · bài thử mẫu |
| FR-15 | UC-15 | D06 | [Visitor client](../../apps/web/src/features/visitor/session.ts) | TC-12 | E-pg, E-web · bài thử mẫu |
| FR-16 | UC-16 | D06 | [Visitor v2](../../apps/api/app/modules/product_visitor.py) | TC-13 | E-preview/E-pg synthetic · G10/G11/G14 · C01/C02 · chờ quyền dữ liệu thật |
| FR-17 | UC-17 | D07 | [Questions và Feedback](../../apps/api/app/modules/submissions.py) | TC-13 | Trình diễn dữ liệu mẫu, chờ quyền dữ liệu thực |
| FR-18 | UC-18 | D06 | [Báo cáo sản phẩm](../../apps/api/app/modules/product_reports.py) | TC-14 | Oracle local/synthetic v1 và v2 |
| DR-01 | UC-19 | D05 | [Onboarding CLI](../../apps/api/app/modules/p507_cli.py) | TC-15 | E-package, E-pg · kỹ thuật |
| NFR-01 | UC-01 | D07 | [Components](../../apps/web/src/components) | TC-16 | E-ui · auto và manual theo report |
| NFR-02 | UC-08 | D04 | [Preview guard](../../apps/web/p507-r5-server.ts) | TC-08 | E-preview, E-api · kỹ thuật |
| NFR-03 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-17 | E-package · chờ hiện trường |
| NFR-04 | UC-19 | D01 | [Protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) | TC-17 | Field/KPI chờ điều kiện |
| FR-19 | UC-20 | D03 | [Stop/delete client](../../apps/web/src/features/visitor/useVisitor.ts), [Visitor API](../../apps/api/app/modules/visitor.py) | TC-12 | E-pg, E-web · bài thử mẫu |
| DR-02 | UC-10 / UC-15 | D05 | [State](../../apps/api/app/modules/state/service.py), [Visitor](../../apps/api/app/modules/visitor.py) | TC-10 / TC-12 | E-pg · kỹ thuật |
| NFR-05 | UC-02 / UC-06 | D04 | [XR](../../apps/web/src/runtime/p507/session.ts) | TC-06 / TC-17 | E-r5 · emulator, chờ hiện trường |
| NFR-06 | UC-19 | D04 | [Registry](../../tools/room_packages/registry.py) | TC-15 | E-package · kỹ thuật |
| FR-20 | UC-21 | D06 | [CLI publication](../../apps/api/app/modules/p507_cli.py) | TC-05 / TC-10 | E-preview, E-pg · synthetic |
| FR-21 | UC-22 | D07 | [AgentPanel](../../apps/web/src/features/agents/AgentPanel.tsx), [agents.resolve](../../apps/api/app/modules/agents.py) | TC-18 | Fixture v1 và PostgreSQL synthetic. F02 FAIL tại a47a60c, hồi quy 7/7 tại Gói 2. Kiểm thêm subject, source, scope và focus trên registry fixture. |
| FR-22 | UC-23 | D06 | [agents.management/update](../../apps/api/app/modules/agents.py), [AgentAdmin](../../apps/web/src/features/agents/AgentAdmin.tsx) | TC-19 | Admin auth/CSRF, history và metrics theo version trên PG thử |
| NFR-07 | UC-22 / UC-23 | D06 | [Agent API tests](../../apps/api/tests/test_agents.py), [browser pilot](../../apps/web/tests/agents-browser.mjs), [Product E2E](../../apps/web/tests/product-ui-real-e2e.mjs) | TC-20 | Provider giả và PostgreSQL kiểm quyền ghi. Browser fixture kiểm hủy callback khi đổi phiên, đổi agent hoặc mục tiêu, consent mới và fallback. Product E2E có R5 và thiết bị dùng bằng chứng riêng. |
| MT1-01 | UC-19 | D01 | Registry, một room P507 | TC-17 | chờ đủ ≥3 phòng thực |
| MT1-02 | UC-03 | D01 | FR-03/DR-01 ánh xạ kỹ thuật | TC-03 / TC-17 | E-preview, chờ kiểm kê thực |
| MT1-03 | UC-10 | D05 | FR-10 trạng thái mẫu | TC-10 / TC-17 | E-pg, chờ nguồn thực |
| MT1-04 | UC-12 | D06 | FR-12 realtime | TC-11 / TC-17 | E-preview, quy trình đo source-to-frame chờ |
| MT2-01 | UC-02 | D04 | FR-02 Web3D | TC-02 / TC-17 | E-r5, field mobile chờ |
| MT2-02 | UC-06 | D04 | FR-06 XR | TC-06 / TC-17 | IWER, thiết bị thật BLOCKED |
| MT2-03 | UC-02 | D04 | FR-02 Web3D | TC-17 | GPU P507 riêng, workload KPI chờ điều kiện |
| MT2-04 | UC-06 | D04 | FR-06 XR | TC-17 | chờ kính VR thật |
| MT2-05 | UC-01 | D07 | NFR-01 UI | TC-17 | Đồng thuận, 15 người và quy trình BLOCKED |
| MT3-01 | UC-13 | D05 | FR-13 bài thử mẫu, FR-16 product synthetic | TC-12 / TC-13 | Kiểm kỹ thuật local, KPI chính thức chờ nghiệm thu |
| MT3-02 | UC-14 / UC-16 | D06 | FR-14/15 fixture và FR-16 Product v2 | TC-12 / TC-13 | E-pg synthetic và oracle trình duyệt P507, policy BLOCKED |
| MT3-03 | UC-15 / UC-16 / UC-18 | D06 | FR-15 fixture, FR-16 Product v2 và FR-18 export | TC-12 / TC-13 / TC-14 / TC-17 | E-pg oracle synthetic, KPI chưa nghiệm thu |
| MT3-04 | UC-18 | D06 | FR-18 bài thử mẫu | TC-14 / TC-17 | E-dev/E-pg, KPI chưa nghiệm thu |

## Kiểm chứng P507 trong M3

Thiết kế 1.8 đã được nghiệm thu trong PR #46 và kiểm thử hồi quy backend trong PR #47 (44f428a). Hồ sơ 513c8bf mô tả lần tích hợp ban đầu. Ở 8109bc6, kịch bản cũ chưa chứng minh đã giữ request và chưa đọc trang lịch sử thứ hai. Lần kiểm dưới đây dùng mã 05cf80d sau sửa. M3 vẫn IN_PROGRESS, chờ review độc lập cùng quyền và nguồn thật #2/#3.

- TC-09/10 · [test_admin.py](../../apps/api/tests/test_admin.py) kiểm tra UUID, lưu trữ, CAS đồng thời và rollback. Sau lỗi, đối chiếu số bản ghi hiện tại, lịch sử, audit và outbox.
- TC-05/10/11 · `test_admin_reconnect_snapshot_and_history_pages` dùng WebSocket TCP, kiểm tra Origin, phiên bị thu hồi, ba loại quan sát và snapshot đọc lại sau thông báo. Ngắt kết nối rồi ghi đến phiên bản 101 để kiểm tra phục hồi và ranh giới hai trang lịch sử.
- TC-05/09/10/11/16 · [admin-viewer.test.ts](../../apps/web/tests/admin-viewer.test.ts) kiểm `startAdminP507Sync` (bỏ phản hồi đến muộn, phục hồi sau reconnect, xóa sạch khi 401/hết phiên) và `buildAdminViewerProjection` (ghép duy nhất theo UUID, giữ đối tượng chưa liên kết/MODELED không tự gán mapping, giữ lịch sử đối tượng `archived`, không tự gắn SLA hoặc `real_verified`).
- TC-05/08/09/11/16 · [admin-viewer-real-e2e.mjs](../../apps/web/tests/admin-viewer-real-e2e.mjs) trên 05cf80d đạt 8/8 ca với Chrome 158, R5 Compact synthetic, FastAPI 0.162.7, PostgreSQL 18.6 disposable đã đối chiếu danh tính trên Windows. Hai tab Admin giữ lựa chọn và camera khi cập nhật, xác minh lại khi reconnect, xóa dữ liệu khi phiên bị thu hồi. Public chưa đăng nhập không đọc được snapshot riêng. Xem thêm [môi trường, kịch bản và giới hạn](../m7/THESIS-DRAFT.md).
- Kiểm truy cập trên cùng SHA. Báo cáo axe tại một trạng thái Shared Viewer Admin 1440 × 900 ghi totalViolations=0 và seriousOrCritical=0 cho wcag2a, wcag2aa, wcag21aa. Runner chỉ chặn serious/critical. Kiểm thủ công ảnh và tự động kiểm tiêu điểm, nút quay lại và tràn ngang ở 390 × 844, không chạy axe ở viewport này.
- TC-11/14 · [test_guest_preview.py](../../apps/api/tests/test_guest_preview.py) kiểm tra phạm vi REST và WebSocket của Guest, còn kiểm tra bundle `dist-guest` xác nhận không chứa `/api/v1/admin/p507`, `/ws/v1/admin`, `AdminInspectorPanel` hay `startAdminP507Sync`. [test_product_reports.py](../../apps/api/tests/test_product_reports.py) kiểm tra giá trị lịch riêng và ghi chú nguồn không xuất hiện trong báo cáo JSON, CSV.

| Truy vết | Thao tác và kết quả mong đợi |
| --- | --- |
| FR-08–09 · UC-08–09 · TC-08/09 | Tạo bản ghi riêng, sửa và lưu trữ. UUID giữ nguyên, version tăng, logical_id chưa ánh xạ vẫn null. Ghi trạng thái cho đối tượng đã lưu trữ trả 409. Kiểm tra lại lịch sử, mesh và collider R5. |
| FR-10–11 · UC-10–11 · TC-10 | Nhập lần lượt lịch phòng, tình trạng thiết bị và thông tin trưng bày. So khớp nguồn, thời điểm, mức xác minh và phiên bản với lịch sử phân trang. Hai tab ghi cùng phiên bản thì chỉ một lần thành công. Lần lỗi không tạo lịch sử hoặc thông báo thành công. |
| FR-05/12 · UC-05/12 · TC-05/11 | Mở Admin và Guest riêng. Sau khi ghi, đối chiếu PostgreSQL, admin.invalidate, snapshot mới và bảng thông tin Admin theo UUID. Ngắt mạng, ghi tiếp rồi kết nối lại. Kiểm tra cả thông báo lặp, phản hồi cũ và hết phiên. Guest không nhận dữ liệu riêng qua REST, socket hoặc báo cáo. |
| MT1-01–04 | Kiểm tra mapping, số đối tượng và ba loại trạng thái. Đo từ mốc nguồn theo protocol đến lúc hiện giá trị đúng. Tách thời gian phát hiện, nhập và đồng bộ. P507 chưa đủ bằng chứng cho ba phòng. |
| MT2-01–05 | Chạy lại tham quan, chọn đối tượng, ghế, AR/VR, FPS và tác vụ người dùng theo thiết bị và mẫu gốc. Thử nghiệm mô phỏng chưa thay thế đo thực địa. |
| MT3-01–04 | Dùng lượt synthetic để kiểm tra phiên, sự kiện, reload, chống trùng, khôi phục và xuất báo cáo. Hồi quy Questions, Feedback và Reports. Đối chiếu ID và số lượng với tập kỳ vọng, kiểm tra không có trường riêng của Admin. |

Áp dụng đủ [13 KPI và giao thức gốc](../02-requirements-kpi.md). Kết quả kỹ thuật và nghiệm thu thực địa được ghi riêng.

<!-- publication:internal -->

## Phụ lục nội bộ về thực thi

### Thủ tục, thực thi và evidence

Đầu vào kiểm thử gồm commit xác định, dependency lock, asset đã khóa, DB disposable đã migrate và quyền tối thiểu để chạy fixture. Entry gate dừng nếu sai database identity, giải mã manifest không khớp hoặc thiếu evidence gốc. Ưu tiên rủi ro cao cho visibility, khóa dữ liệu, giữ event, CAS và browser fallback. Sau test, giữ log/JUnit, ghi bước tái hiện và phân loại lỗi code, harness hay môi trường. Exit gate yêu cầu kết quả theo oracle cùng phạm vi môi trường, không có lỗi chưa giải thích và các phụ thuộc field được ghi rõ.

| Nhóm | Test có thể chạy hoặc phép thử hiện trường | Điều kiện và evidence |
| --- | --- | --- |
| **TC-01** | `apps/web/tests/product-ui-browser.mjs::SpacesPage (1440x900), R5-only P507 card` | E-ui · route và phòng khóa. |
| **TC-02** | `apps/web/tests/product-ui-browser.mjs::ViewerPage R5-only runtime, camera non-reset` | E-ui · selection, pose và mapping. |
| **TC-03** | `apps/web/tests/product-ui-real-e2e.mjs::Real PG Catalog gates` | E-preview · unseeded, một retry GET sau timeout, reject 121/150, verify 150/150. |
| **TC-04** | `apps/web/tests/product-ui-browser.mjs::ViewerPage R5 29 additions, chair cycle` | E-ui và E-r5 · mô hình được khóa và dữ liệu thử. Việc chủ dự án chấp nhận bố cục sau PR #41 được ghi riêng. |
| **TC-05** | `apps/api/tests/test_p507.py::test_p507_browser_three_types` | E-pg và E-win · ba type, public. |
| **TC-06** | `apps/web/tests/product-ui-browser.mjs::IWER WebXR VR & AR lifecycle` | E-ui và E-r5 · emulator; phần cứng BLOCKED. |
| **TC-07** | `apps/web/tests/product-ui-browser.mjs::ViewerPage asset 404` | E-ui · 404, fallback và context loss. |
| **TC-08** | `apps/api/tests/test_admin.py::test_auth_catalog_state_and_public_isolation` | E-pg và E-win · auth/session/CSRF. |
| **TC-09** | `apps/web/tests/product-ui-real-e2e.mjs::Real PG Admin Catalog CRUD` | E-preview · sửa và archive, giữ visibility. |
| **TC-10** | `apps/api/tests/test_admin.py::test_private_state_concurrency_and_transaction_rollback`, `apps/api/tests/test_p507.py::test_p507_transactions_and_conflicts` | E-win · rollback, CAS và public/private. |
| **TC-11** | `apps/api/tests/test_snapshot_postgres.py::test_tcp_writer_between_chunks_replayed_after_atomic_snapshot`, `apps/web/tests/product-ui-real-e2e.mjs::Real PG Session expiry` | E-win và E-preview · replay/reconnect. Runner chờ worker FastAPI và launcher thoát, xác nhận endpoint ngừng phục vụ rồi kiểm readiness database/schema và Viewer STALE → CONNECTED. |
| **TC-12** | `apps/api/tests/test_visitor_postgres.py::test_receipts_collisions_bounds_reversed_events_and_revocation`, `apps/api/tests/test_visitor_postgres.py::test_chrome_fixture_uses_real_api_and_postgres` | E-win · proof, ACK và queue fixture. |
| **TC-13** | `apps/web/tests/product-ui-real-e2e.mjs::Product Visitor consent, interaction, reload, end and delete`, `apps/web/tests/product-ui-real-e2e.mjs::Independent Questions and Feedback with operator review`, `apps/api/tests/test_product_visitor.py::test_product_visitor_room_round_trip_retry_and_clear`, `apps/api/tests/test_product_recovery.py` | Chrome mất ACK sau commit, reload, hai tab và PostgreSQL với trigger deferred kiểm rollback ở commit. `node apps/web/tests/p507-final-recovery.mjs` chạy với launcher Windows để kiểm F13–F15 trong browser context riêng. A → B → A kiểm qua API và Chrome với `--room-viewer`. Fixture kiểm WebGL, raycast, collider, đóng WS và tháo canvas cũ, cùng một phiên với ba Room Visit và event đúng object UUID theo Admin. G10/G11/G14 và C01/C02 xem mục recovery bên dưới. |
| **TC-14** | `apps/api/tests/test_visitor_postgres.py::test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports`, `apps/api/tests/test_product_oracle.py::test_product_oracle_reconciles_50_sessions_and_1000_client_events` | Oracle synthetic theo từng scope. V2 đối chiếu 50 session, 100 Room Visit và 1.000 client ID. |
| **TC-15** | `apps/api/tests/test_p507.py::test_p507_operator_upgrades_to_pinned_r5`, `tools/room_packages/test_registry.py`, `apps/api/tests/test_room_packages.py::test_p507_and_fixture_isolation_revision_swap_and_retire` | E-win và E-package cho baseline. Kiểm lifecycle trên PostgreSQL disposable với bundle R5 và fixture M6, gồm profile isolation, conflict và FK chéo phòng. |
| **TC-16** | `apps/web/tests/product-ui-browser.mjs::Multi-viewport checks` | E-ui · viewport, axe và manual contrast có phạm vi. |
| **TC-17** | [Field and KPI protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) | BLOCKED · dữ liệu có quyền, thiết bị, người tham gia và workload. |
| **TC-18** | `apps/api/tests/test_agent_benchmark.py`, `apps/web/tests/agents-browser.mjs` | Đối chiếu độc lập, chưa đo mic thật. |
| **TC-19** | `apps/api/tests/test_agents.py` | Kiểm tra version và trạng thái. |
| **TC-20** | `apps/api/tests/test_agents.py` | Kiểm tra truy cập và ghi chỉ số. |

Các chuỗi sau `::` nhận diện hàm Python hoặc tiền tố tên kịch bản browser trong file. Một nhóm có thể gồm phép thử tự động và bước kiểm thủ công. JUnit và report ghi phạm vi từng lần chạy. Coverage truy vết được đánh giá ở cấp requirement, executable check và evidence. 13 KPI giữ ở nguồn gốc.

Đối với lượt tinh chỉnh P507, runner Chrome R5 kiểm lại TC-02/04/06/07 với GLB đã khóa. Đối chiếu trực quan dùng bảy cặp render có cùng vị trí camera, điểm nhìn, FOV và viewport. Lượt review đánh giá hình thức và bố cục. Mức tương đồng theo cảm quan không phải phép đo sai số hình học.

## Báo cáo thực thi theo checkpoint

| Mốc | Bằng chứng GitHub xác minh trực tiếp | Phạm vi |
| --- | --- | --- |
| PR #39 · `fcf8aaf` | [5 kiểm tra thành công](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39/checks) | Ứng viên hợp nhất local/synthetic. |
| PR #40 · `f78c8fb` | [4 kiểm tra thành công](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/40/checks) | Đồng bộ hồ sơ và kiểm baseline. |
| PR #41 · `bfec4f7` | [4 kiểm tra thành công](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/41/checks) | Tinh chỉnh trực quan trên R5 Compact. |
| Hậu merge · `9d11cb8` | [M0, Application và M6 thành công](../PROJECT_STATUS.md) | Ba workflow của main theo SHA merge. |

Report Windows lưu cho `bfec4f7` có luồng Chrome product, WebGL và IWER. Kết quả phản ánh mô hình R5 khóa và vòng đời phiên XR giả lập. Xác nhận của chủ dự án dựa trên bảy cặp ảnh so sánh hình thức và bố cục. Kiểm tra trên AR di động, HMD VR, thiết bị đại diện và người dùng thực địa vẫn theo protocol gốc. Bảng G01–G26 giữ các kết quả theo phạm vi ghi tại từng hàng. Guest Preview bổ sung kiểm trình duyệt màn hình hẹp, vòng đời XR với sự kiện kiểm soát được và PostgreSQL loopback cho giới hạn đọc trên fixture Room Package. Xem [hồ sơ kỹ thuật Guest](../m5/GUEST-PREVIEW-ENGINEERING.md).

### Xác minh recovery trước dữ liệu thật

C01 chạy qua UI Viewer dùng tuyến API giả lập trong production preview asset-free và qua PostgreSQL với fixture có sẵn. C02 kiểm trình tự P507 → TESTROOM → P507 trên Chrome/PostgreSQL và kiểm replay, ownership, scope và authoritative Room Visit trong fixture PostgreSQL không cần GLB. CI chạy các ca asset-free và PostgreSQL trung tính. Chrome với Room Package thật vẫn dùng bộ R5 được phép và fixture M6 trên máy vận hành. Ở checkpoint `0fb1f2af2c6ad9f687f627e4189e12480eb501b7`, C01 asset-free, PostgreSQL tập trung (8 ca) và product preview owner-local (11 ca đạt, một fixture chỉ dành cho DEV được SKIP trong preview) đều có báo cáo. Fixture DEV được kiểm trong PostgreSQL. G10/G14 dùng thêm `p507-final-recovery.mjs` và real E2E, gồm lỗi storage cùng mất ACK, thiếu Web Locks và xóa khi mất ACK. G11 dùng `test_product_recovery.py` và `test_product_visitor.py` để kiểm giới hạn, rollback nguyên lô và tranh chấp hai client. Các log giữ SHA đã thực thi.

## Ma trận chốt baseline P507 G01–G26

PASS áp dụng cho phạm vi synthetic đã kiểm. PARTIAL giữ phần thiếu bằng chứng và điều kiện độc lập. Ma trận tại `711627f` và review độc lập được giữ làm snapshot lịch sử. [Trạng thái và các mốc review](../PROJECT_STATUS.md).

| Gate | Kết quả | Bằng chứng và giới hạn |
| --- | --- | --- |
| G01 | PASS | HEAD PR #34–#38 nằm trong ancestry của ứng viên #39. Checkout người dùng và nhánh khác được bảo toàn. |
| G02 | PASS | Registry và khóa baseline đối chiếu R5, 150 placed ID, hai UNPLACED và UUID. R4 là mốc lịch sử. |
| G03 | PASS | Registry và PostgreSQL kiểm revision, register/activate/retire, isolation và mapping. |
| G04 | PASS | Review tại `6740fb2` chấp nhận Viewer chung synthetic. Chrome kiểm hai scene, raycast, collider và đóng WebSocket cũ. |
| G05 | PASS | Review tại `6740fb2` chấp nhận vòng P507 → TESTROOM → P507 với ba Room Visit và object UUID đúng trong Admin. |
| G06 | PASS | Opt-in synthetic, cookie, scope và hạn proof theo Visitor v2. |
| G07 | PASS | Chuyển Room Visit nguyên tử, ghim revision/digest và retry theo operation ID. |
| G08 | PASS | PostgreSQL đối chiếu ID, thứ tự, retry và batch lệch scope. |
| G09 | PASS | Chrome gây mất ACK sau commit ở start/event/submission/delete và đối chiếu kết quả phục hồi. |
| G10 | PASS | Synthetic. C01 kiểm hết quyền ghi trong lúc còn thao tác chờ, reload và retry cùng ID; xóa độc lập chỉ xác nhận sau ACK. C02 kiểm chuyển phòng khi mất ACK, giữ ID và Room Visit gốc. Có thêm ca thiếu Web Locks và lỗi storage, reload, hai tab, F13–F15. |
| G11 | PASS | Synthetic. Kiểm kết thúc khi đầy queue, 413 nguyên lô, chuyển khi còn hai slot, request cạnh tranh, retry cùng ID và terminal. |
| G12 | PASS | Questions synthetic giữ target và operator cập nhật trạng thái trong Admin. |
| G13 | PASS | Feedback kiểm overall, giá trị N/A và Analytics trong profile synthetic. |
| G14 | PASS | Synthetic. Kiểm mất mạng trước xóa, reload, mất ACK sau commit, xác nhận lại cùng phiên, proof hết hạn và xóa riêng phiên cũ. Chính sách xử lý khi mất toàn bộ proof và dữ liệu thật còn chờ. |
| G15 | PASS | Auth, logout, expiry, quyền, CAS và audit trong profile đã kiểm. |
| G16 | PASS | Analytics đối chiếu oracle, khoảng UTC và scope. |
| G17 | PASS | JSON/CSV đối chiếu dữ liệu và audit, có kiểm quyền xuất. |
| G18 | PARTIAL | Đã đối chiếu source review, negative test Admin/Visitor/Guest, export, Host/Origin và WebSocket, kiểm phụ thuộc và khóa asset. Trusted-main của vault còn cần phê duyệt riêng. |
| G19 | PASS | Migration 0010 → 0011 giữ nhóm dữ liệu cũ, đối chiếu schema Alembic 0011 trên DB riêng. |
| G20 | PASS | Restore logic và pg_dump/pg_restore 18.7 trên PostgreSQL 18.6 disposable đạt. So schema sau replay, từng hàng, Room Context, Analytics và JSON/CSV. |
| G21 | PASS | Kiểm hồi quy Catalog dùng tập 121 ID kế thừa để xác nhận Viewer R5 từ chối thiếu 29 ID. Catalog R5 đủ 150/150 ID placed mới được xác minh. Kiểm cập nhật State qua CLI/WS và cô lập public/private. Chrome kiểm worker cũ thoát, readiness ngừng phục vụ, worker mới ready và Viewer STALE → CONNECTED. |
| G22 | PASS | R5 keyboard/raycast/ghế, fallback và IWER. AR/HMD vật lý còn chờ. |
| G23 | PARTIAL | Viewport 1440 × 900, 1280 × 720, 768 × 1024 và 390 × 844 qua browser emulation. Axe không ghi vi phạm tại các route đã scan; kiểm tự động không kết luận tương phản trên nền canvas. Galaxy và HMD chưa chạy. |
| G24 | PASS | Oracle synthetic tại `711627f` đối chiếu 50 phiên, 100 lượt ghé, 1.000 event ID và 200 lifecycle record. |
| G25 | PASS | D01–D09 cùng phiên bản, KPI gốc, ERD theo schema 0011 và RTM. Năm PDF ở checkpoint xuất bản, kèm manifest và ảnh Chrome synthetic. |
| G26 | PARTIAL | Đã đối chiếu provenance M1-C A/B, kiểm tích hợp Visitor và Room Package, backup/restore, vận hành Guest độc lập và bộ PDF 1.7. Giữ kết quả tại checkpoint này. Xem PROJECT_STATUS cho trạng thái hợp nhất và các điều kiện còn mở. |

Các gate thực địa dùng [protocol riêng](../closure/FIELD-AND-KPI-PROTOCOL.md). TESTROOM phục vụ kỹ thuật. Spaces và Admin đa phòng sẽ bổ sung khi có dữ liệu thực đã được cấp quyền.

## Kiểm chứng local P507 ngày 15/12/2026

Các phép thử local dùng runtime a01ac8c450570a7b6679762efeda2ba88035bf95. Minh chứng đã lọc được bàn giao ngoài Git. CI và các checkpoint phía dưới giữ kết quả theo phạm vi gốc.

| Mã | Phương pháp và quan sát | Phạm vi kết luận |
| --- | --- | --- |
| C4-BR-01 | P507-THESIS-C4-20261215-01 đạt 7/7 bước trong một lượt synthetic. Khách đồng ý ghi, click camera trên canvas, nhận object_select và info_open. Tải lại với URL sạch giữ phiên, RoomVisit, revision và UUID, không có thêm hai sự kiện đó. Khách gửi câu hỏi rồi kết thúc. Admin tra câu hỏi và chi tiết phiên trên hai màn. API và JSON đối chiếu hai ID sự kiện. | Câu hỏi gắn phòng/vật/revision, không lưu khóa session hay RoomVisit. Đồng ý gửi riêng theo [Visitor Policy](../closure/VISITOR-POLICY.md#phạm-vi-thử-nghiệm-local). Chưa đo tỷ lệ ≥99% của thao tác trình duyệt. |
| C4-GPU-01 | P507-MOVE-v1, 3 cold và 3 warm, 120 giây mỗi lượt trên RTX 3050. Nhịp rAF 123,87–126,03 FPS. Khoảng dài nhất 1.090,90 ms ở cold-1, chưa rõ nguyên nhân. | Một phòng, một tuyến, một máy. Số đo là cadence callback trình duyệt. Chưa có workload đại diện, GPU render time hay số đo compositor trên kính. |
| C4-INV-01 | Phiếu MT1-02 ghép 20 mã ứng viên trong [protocol](../closure/FIELD-AND-KPI-PROTOCOL.md#phiếu-kiểm-kê) với 20 UUID của [Room Package R5](../m6/p507-r5-room-package.json). | Toàn bộ ứng viên chờ đối chiếu vật thật. Hai mã dự phòng nằm ngoài mẫu 20. |

## Oracle trình duyệt P507 · 15/12/2026

Lượt MT3-P507-BROWSER-ORACLE-20261215-v1/run-01, SHA e6b267f9b0b14186c0651cd9141d2bf127b458ee. 30 phiên tự động Chrome desktop trên P507 R5 đều chọn cùng camera từ danh sách. Mạng bình thường, reload URL bỏ obj và ngắt/nối lại trong context lần lượt khớp 360/360. Tổng 1.080/1.080 giữa PostgreSQL, Product JSON và CSV. Có 80 sự kiện phát sinh trong cửa sổ ngắt mạng thuộc mẫu 1.080. Ba lần gửi lặp cùng ID (2 reload, 1 ngắt mạng) tạo 0 dòng trùng. Không có sự kiện thiếu, sai hoặc đến muộn theo hạn thử 12 giây. 60 dòng vòng đời do server sinh nằm ngoài mẫu số.

| Điều kiện | Phiên | Sự kiện khớp / đã phát | Lặp cùng ID trên mạng |
| --- | ---: | ---: | ---: |
| Mạng bình thường | 10 | 360 / 360 | 0 |
| Reload giữa phiên, URL bỏ obj | 10 | 360 / 360 | 2 |
| Ngắt mạng rồi nối lại trong context | 10 | 360 / 360 | 1 |

Manifest khóa trước SHA-256 6b4c668cf375d06fd89611c00cca924bc9e9711d9ecee5bfe36e14d239664111. Đối chiếu hành động đã phát qua ledger độc lập, đối sánh scope, ordinal và tuple từng dòng ở ba nguồn. Hai bộ tính cùng kết quả. Minh chứng lưu ngoài Git theo quyền. Lượt này bổ sung cho C4-BR-01 trên canvas và oracle API 50 phiên tại a01ac8c. MT3-01–04 giữ PARTIAL theo [ma trận 13 KPI](../m7/THESIS-DRAFT.md#43-đối-chiếu-kpi). Chưa đại diện nhiều đối tượng, các trường hợp mất ACK sau commit, timeout, out-of-order, thiết bị hay workload thực địa.

## Đổi vật và khôi phục trong launcher thử · 16/12/2026

P507-CLOSE-CANVAS-TV-20261216-v1 chạy trên e6b267f9b0b14186c0651cd9141d2bf127b458ee với launcher thử, dữ liệu tổng hợp và PostgreSQL loopback. Kế hoạch SHA-256 034b4a37d1a62515557f17b9fe6deecf1f2b6402f40d4a26e4fb49022a386cca. Luồng gồm trang chủ, opt-in, chọn camera trên canvas, chuyển sang TV lớn từ danh mục, reload URL sạch, đóng/mở bảng khi ngắt mạng rồi nối lại và kết thúc qua UI. Admin tra đúng chín ID theo thứ tự và scope trong Product JSON, có hai dòng vòng đời riêng. Admin Shared Viewer mở đúng TV lớn. Lượt tự động mất 22,68 giây. Đây là ca chức năng một phiên, bổ sung đường đổi đối tượng. Bằng chứng lưu local ngoài Git.

Job browser M0 của main e6b267f dừng trước kịch bản vì chưa thấy DevToolsActivePort trong 15 giây, kể cả lần chạy lại lịch sử. Bộ kiểm tra M0 chạy local trên Chrome 158.0.8127.109 đạt 3/3, thấy marker sau 610 ms. Workflow ở mốc này lưu result và ảnh checker. Chưa có stderr từ runner CI để kết luận nguyên nhân khởi động.

## Rà soát tích hợp P507 và khóa luận · 13/12/2026

Đối chứng main 44f428a, kế thừa commit 513c8bf của nhánh Viewer đã tồn tại. Trình tự xử lý là cách ly danh tính và phiên, kiểm đường lỗi, rồi đối chiếu [13 KPI và phép thử lại](../m7/THESIS-DRAFT.md). Đường dẫn dưới đây tính trong apps/web hoặc apps/api. Kết quả từ nhánh trước là lịch sử, chưa thay cho kiểm chứng trên bản giao.

| Vấn đề | Yêu cầu/KPI | File/luồng | Bằng chứng | Tác động/ưu tiên | Cách xử lý | Trạng thái sau sửa | Bằng chứng kiểm lại |
|---|---|---|---|---|---|---|---|
| Thiếu Viewer riêng theo quyền trên main | TC-05/08/09, MT1-03 | AdminPage.tsx, ViewerPage.tsx | 44f428a chưa có phép chiếu Admin | P1 khó đối chiếu | Kế thừa 513c8bf và sửa theo review | PARTIAL, chờ review | 05cf80d kiểm hai tab, sai quyền trả 401, camera và lựa chọn giữ nguyên |
| Trộn trang hoặc mất cursor sau đổi vật hay phiên bản | FR-11, UC-11 | AdminInspectorPanel.tsx | Trang A thêm dòng thứ 101 dưới B, trang cũ có thể xóa cursor v102 | P1 sai lịch sử | Hủy theo vòng đời stateId và version, chặn cả lỗi và finally | PASS synthetic | [5 ca component](../../apps/web/tests/admin-history-browser.mjs) trên 05cf80d gồm đổi vật, đổi version, hai thứ tự lỗi và unmount. REST 100+1 bản ghi |
| Thiếu info_open khi tự mở | FR-03/16, MT3-01 | ViewerPage.tsx | 8109bc6 chỉ phát 6/8 tương tác | P1 sai số liệu | Tách đổi vật khỏi thay đổi hiển thị | PASS synthetic | [Public fixture](../../apps/web/tests/p507-final-recovery.mjs) và DB thật 05cf80d khớp 2 chọn, 3 mở, 3 đóng. Admin không ghi Product Visitor |
| Race trong kiểm snapshot | UC-12 | admin-viewer-real-e2e.mjs | Đọc số thứ tự sau await, có thể bỏ qua release | P1 dương tính giả | Chốt thứ tự trước fetch, chờ giữ, UI mới, release và kết cục | PASS synthetic | 05cf80d có 2 request, request đầu net::ERR_ABORTED, đúng lịch mới và tư thế. Ca Promise kiểm phản hồi bất chấp abort |
| Nhãn và liên kết chọn ngược sai khi ID mâu thuẫn | MT1-02 | src/features/p507/adminViewerAdapter.ts | UUID AC-01, logical AC-02 vẫn hiện Conflicting asset | P1 sai vật | Chỉ chiếu metadata khi verified_mapped | PASS fixture | admin-viewer.test.ts ca conflicting logical identity, catalogObject null, không focus |
| 401 cũ xóa snapshot mới | MT1-03 | src/features/p507/adminP507Sync.ts | Hết phiên 1 lần sau snapshot 17 hợp lệ | P1 gián đoạn | Bỏ kết quả probe cũ sau đọc thành công | PASS fixture | delayed session probe từ 1 xuống 0, ca 401 hiện hành vẫn qua |
| Chưa có inventory và nhiều phòng thật | MT1-01/02 | roomRegistry.test.ts, roomAsset.test.ts, docs/m6 | TESTROOM là fixture, 2 ID chưa đặt | P1 thiếu nguồn | Kiểm registry, giữ khóa R5 | BLOCKED #1/#2 | 150 mapped, test hủy tải và giải phóng tài nguyên đạt, cần biên bản thật |
| Thiếu phép đo độ trễ thực | MT1-03/04 | p507.py, state/service.py, admin_catalog.py | Thông báo sau commit không chứa t0 | P1 thiếu trace | Giữ contract, kiểm ba loại quan sát | BLOCKED thực địa | 05cf80d ghi và đọc trên DB tạm, còn t0–t4 có đồng bộ đồng hồ |
| Cắt nhãn ở hàng đã lưu trữ | NFR-01, UC-11 | ViewerPage.tsx, object-picker-btn | Trên ảnh history-101.png của 05cf80d, nhãn trạng thái vượt cạnh phải khi có ba nhãn | P2 khó đọc trạng thái | Cho phép xuống dòng và giới hạn chiều rộng | Kiểm trên HEAD của PR #49 | admin-viewer-real-e2e.mjs yêu cầu cả ba nhãn nằm trong hàng, xem badgeCount và ảnh history-101.png của đúng SHA |
| Lời dẫn khi tải lỗi dính chữ, chỉ sai vị trí trên mobile | MT2-01 | ViewerPage.tsx, tests/guest-browser.mjs | Ảnh 390 × 844 hiện “trách.Bạn” | P2 khó phục hồi | Tách câu, chỉ mục Danh sách, lưu ảnh | PASS tình huống lỗi | guest-hash-mismatch.png, AR khóa, Guest không có liên kết Admin |
| Thiếu phần cứng và người dùng | MT2-02…05 | tests/xr-lifecycle-browser.mjs | Fixture cấp phiên có kiểm soát | P1 thiếu nghiệm thu | Chạy preview và giữ protocol | PARTIAL | 9/9 ca, còn AR/VR thật, frame time và ≥15 người |
| Dùng nhầm oracle legacy cho Product | MT3-01…04 | test_visitor_postgres.py, /api/v1/admin/visitor-reports | test_oracle_reconciles_50_sessions_1000_ids_database_report_and_exports thuộc synthetic_local, demo-room-foundation | P1 sai scope | Tách schema 1 | PASS legacy | [CI 8109bc6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49102588714/job/151043884814) 50 phiên, 1.000 ID khớp DB/CSV/JSON. Không quy sang Product |
| Mốc 05cf80d trước oracle trình duyệt 1.080 ID | MT3-01…03 | product_visitor.py, /api/v1/visitor/product/sessions/{id}/events | schema 2, product_synthetic | P1 sai mẫu số | Dùng phiên Public thật trên fixture và kiểm lại reload bằng G10 | PARTIAL | 05cf80d một phiên P507, 8 tương tác đúng DB. G10 kiểm mất ACK với API giả lập. Thiếu đối soát Product M6, restart và offline |
| Mốc lịch sử trước oracle 50 phiên Product | MT3-04 | product_reports.py, /api/v1/admin/product-reports/analytics và /export | product_synthetic, test_product_report_oracle_scope_audit_and_typed_export | P1 nhầm số phiên | Kiểm riêng fixture báo cáo | PARTIAL | [CI 49ee8c4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49101998527/job/151042026155) 3 lượt ghé, 2 phòng, 3 info_open thuộc 2 phiên, kiểm scope và export. Chưa kiểm workload 50 phiên Product tại mốc này |
| Oracle 50 phiên Product hiện hành | MT3-03/04 | product_reports.py, /api/v1/admin/product-reports/analytics và /export | product_synthetic, test_product_oracle_reconciles_50_sessions_and_1000_client_events | Đối soát kỹ thuật | Hai phòng mô phỏng | PASS synthetic | [CI a01ac8c](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/49123006975/job/151108449912) 50 phiên, 100 lượt ghé, 1.000 client ID (950 info_open, 50 session_end) khớp PostgreSQL/JSON/CSV. 200 dòng lifecycle đứng ngoài mẫu số. Một bộ dữ liệu API synthetic, chưa đưa ra độ phủ thao tác trình duyệt. Nghiệm thu M6 và thực địa theo protocol gốc. |
| M7 mới có khung và mô tả M0 dễ đọc như hiện tại | MT1–MT3 | docs/m7, docs/02-requirements-kpi.md | Thiếu liên kết kết quả hiện hành | P2 nhầm mốc | Phân biệt lịch sử, nối bản thảo | PASS tài liệu | Bốn chương và 13 dòng KPI, chờ review |

### Rà soát đường ghi phiên ngày 16/12/2026

Trong ca DATN-AUDIT-P507-20261216-01 tại e6b267f9b0b14186c0651cd9141d2bf127b458ee, dùng bản p507-local, PostgreSQL loopback mới và Chrome 159.0.8154.107 với profile riêng. Viewer mở P507 R5. Sau đồng ý qua giao diện, trình duyệt nhận 200 ở bước chuẩn bị và 201 ở bước tạo phiên. Trong lần thử này, UI xác nhận ghi ngay lần đầu. Guest chọn camera trong canvas và kết thúc phiên. Admin mở Viewer và xuất đúng sáu dòng theo thứ tự gồm hai dòng vòng đời máy chủ, chọn vật, mở bảng, đóng bảng và kết thúc phiên từ client. Đây là một lần smoke synthetic, riêng với các phép đo 9/9 và 1.080/1.080.

Trong lượt canary trước, FastAPI cũng ghi HTTP 201 nhưng ca trình duyệt không quan sát phản hồi khớp trong cửa sổ chờ. Khác biệt về lần chạy và môi trường chỉ đủ ghi nhận hai kết quả riêng. Chưa có căn cứ quy nguyên nhân cho mã sản phẩm hoặc đường proxy. Giữ minh chứng đã lọc ở vùng kiểm chứng local.

### Đối chiếu phiên P507 và M4 sau seminar

Thiết kế và ca hồi quy trong `apps/web/tests/product-ui-real-e2e.mjs`. Trên PostgreSQL tạm có cả hai mô-đun, bật Product Visitor và Product Reports. Khách đồng ý ghi, bắt đầu tại P507 rồi kết thúc. Trước khi tạo phiên M4, báo cáo M4 phải có 0 phiên và 0 sự kiện. Trước thay đổi, mục **Phiên & Báo cáo** mở chính nguồn này, gây nhầm dù Product đã ghi phiên. Sau thay đổi, mục này mở `AdminProductReports` với `initialMode="sessions"`, cùng nguồn `product_synthetic` như **Phân tích sản phẩm**. Kiểm tra mã phiên ở chi tiết trùng với ID khi ghi và bản xuất JSON, đối chiếu CSV. Bộ lọc mặc định gồm hôm nay và sáu ngày trước theo UTC, loại trừ đầu ngày mai. Chọn đúng phòng và bỏ lọc trạng thái khi tìm phiên. Nếu Product Reports tắt phải báo rõ, không chuyển sang M4.

**Phiên M4** mở `AdminSessionsTab` riêng với `synthetic_local`. Thẻ M4 ở tổng quan và bộ lọc mặc định M4 dùng cùng 30 ngày UTC. Tạo thêm phiên M4 và kiểm tra chi tiết, xuất dữ liệu riêng. Không cộng tổng hai nguồn. Đây là ca synthetic, không chứng minh dữ liệu của lần trình diễn trước. Trên Windows, dùng thư mục tạm ASCII cho cụm PostgreSQL tự quản và log để tránh initdb ghi sai đường dẫn Unicode. Giữ kiểm tra chủ sở hữu trước dọn dẹp.

## Thử nghiệm hội thoại P507

**TC-18 · Tích hợp chọn lọc sau 23b293e.** Kiểm `test_v3_scoped_turns` và các biến thể “trong phòng này”, “tại phòng này”, “trong phòng P507”, đầu hoặc cuối câu, có từ lịch sự. Hỏi công dụng trực tiếp phải giữ mã thiết bị, không đổi camera. Kiểm đối chứng sai mã phòng, hỏi về phòng, khác đối tượng, lệnh ghi, phủ định và chỉ chỗ đặt máy lạnh thứ hai. Nếu nêu AC 02 hoặc hỏi hướng dẫn viên chỉ chỗ đặt AC 02 trong phòng P508, trả unknown và không chọn đích P507. Chặn cả trường hợp trộn hai phòng. Tập này là hồi quy. Không đưa vào 180 câu độc lập.

**Product · UC-18 và UC-22.** Chạy `node apps/web/tests/product-ui-real-e2e.mjs --product-visitor --product-reports --agents` với R5 và PostgreSQL tạm. Xác minh thư mục cụm, tài khoản, DB, host và cổng trước tạo DB. Chỉ chấp nhận GET 404 đúng danh mục P507 trước kích hoạt, sau đó yêu cầu 200 và danh sách trống trước đăng ký. Dùng đúng nhãn ô mật khẩu. Với ngày sai, chặn cả hai nút xuất, hoàn tác và đối soát mã phiên, số sự kiện JSON cùng ID trong CSV.

**Bằng chứng ngoài kho, chưa tái chạy đầy đủ.** Bên bàn giao báo 334 ca API ngoài PostgreSQL và 8/8 Product trên a29543c với 153 hồ sơ mô phỏng. Ca báo cáo dùng `webgl=off`, Viewer chạy riêng. M4 từng thiếu một trong hai sự kiện chờ, lần sau API chưa sẵn sàng trong 15 giây, chạy riêng mới đạt. Chưa xác định nguyên nhân. Không tính là bằng chứng một phiên WebGL tích hợp, micro thật, Qwen hay nghiệm thu KPI.

TC-18 ↔ UC-22 ↔ FR-21 kiểm tra 25 câu cho từng vai hướng dẫn, giảng viên, AC-01 và AC-02. Mỗi nhóm cơ bản, chuyên biệt, vị trí, ngoài phạm vi và dễ nhầm có năm câu. So sánh A (kho chung), B (tách theo ID), C (cấp trạng thái fixture và bật nhánh trả đích vị trí) trên cùng fixture có phiên bản. Đo riêng thời gian xử lý cục bộ, không suy ra thời gian giọng nói. TC-19 ↔ UC-23 ↔ FR-22 đổi tri thức và kiểm tra cách ly, quyền, số mẫu và phiên bản. TC-20 ↔ NFR-07 thử từ chối mic, mất mạng, đổi agent khi đang chờ, không đồng ý ghi và tắt cờ.

Trong test_agent_benchmark.py, fixture v1 dùng initial("P507"), hai hồ sơ điều hòa theo D04 và trạng thái khởi tạo. A nối các đoạn văn công khai dưới định danh phòng, B dùng hồ sơ riêng, C bật nhánh vị trí và cấp trực tiếp trạng thái fixture cho resolver. Phép thử này không thực thi truy vấn DB, tool registry hoặc suy luận không gian. Cờ allow_location của resolve chỉ dùng để tắt tra cứu vị trí trong phép đối chứng A/B. Cả ba dùng cùng tiêu chí theo status, định danh, từ khóa, đích điều hướng và cách ly. Mỗi câu là một cặp mã và lời hỏi, có lặp lời hỏi giữa các mã để kiểm soát biến. Không dùng tên nhóm câu hỏi để định tuyến.

### Kết quả kiểm tra trên nhánh thử nghiệm

Với test_agent_benchmark.py tại 92afb92, mỗi cấu hình chạy một lượt 100 cặp mã và câu hỏi. Điểm A/B/C theo thứ tự hướng dẫn viên 15/20/25, giảng viên 15/20/25, AC-01 10/15/25, AC-02 10/15/25 trên 25 câu mỗi mã. Đây là kiểm tra resolve trên fixture v1, không phải kết quả gọi LLM hoặc đánh giá khách thật. Điểm chỉ gắn với fixture. Cấm suy ra chất lượng hồ sơ đã được Admin sửa.

**Lượt năm tình huống, ghi tại commit tài liệu `a822909`.** Windows, i5-12450HX, RTX 3050 6 GiB, RAM khả dụng cho hệ điều hành khoảng 23,7 GiB. API 4174 qua proxy cục bộ, mỗi câu 10 lần liên tiếp không lưu lượt, trước khi bật bộ chọn tùy chọn trong phép đo. Mốc ms từ lúc bắt đầu hàm xử lý hỏi đến khi có lời đáp. Dữ liệu P507 R5 synthetic. Hồ sơ ghi checkpoint của bảng, chưa pin SHA runtime chính xác của lượt đo.

| Câu hỏi | Min | TB | P50 | P95 nội suy | Max |
| --- | ---: | ---: | ---: | ---: | ---: |
| Giới thiệu phòng | 10,38 | 21,04 | 12,89 | 59,78 | 97,08 |
| Tìm giảng viên | 9,61 | 11,60 | 11,64 | 12,74 | 12,96 |
| Lĩnh vực giảng viên | 10,13 | 11,14 | 10,74 | 12,78 | 13,48 |
| Trạng thái AC-01 | 12,50 | 13,70 | 13,57 | 14,62 | 14,80 |
| Hỏi tiếp AC-02 | 12,19 | 13,07 | 13,08 | 13,60 | 13,72 |

**Lượt theo vai, ghi trong Draft #52 tại `9d01f793b1da5265b07956a6af28aa0e1823897f`.** Demo v1 synthetic qua HTTP, 25 câu có cấu trúc mỗi mã, bốn mã và 100 cặp được báo cáo. Môi trường chứng minh trong cùng biên bản là demo cục bộ với Chrome, FastAPI và PostgreSQL tạm. Biên bản chưa xác định phần cứng chi tiết, số lần lặp thêm ngoài tập 100 cặp, raw samples hoặc Max. P50/P95 xử lý phía server lần lượt Guide 22,64/31,31 ms, Lecturer 21,14/25,75 ms, AC-01 25,15/35,49 ms, AC-02 20,84/25,44 ms. Đợt năm tình huống có P50 10,74–13,57 ms, với P95 59,78 và Max 97,08 ms ở câu giới thiệu phòng. Đợt theo vai có P50 20,84–25,15 ms và P95 25,44–35,49 ms. Hai workload và đơn vị gộp khác nhau, chưa có căn cứ suy ra xu hướng hiệu năng. Cả hai đo thời gian xử lý, không đo suy luận LLM có trọng số hoặc tiếng nói vật lý. [PR #52](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/52).

Ca tập trung trên Chrome và PostgreSQL tạm đạt 5/5. Mã phiên Product đối chiếu đúng giữa Visitor, Admin, JSON và CSV, với 1 lượt ghé và 3 sự kiện khi M4 có 0 phiên. Kiểm thử đầy đủ tại máy chưa kết luận do DOM bị thay thế, vị trí camera và lỗi kết nối lúc nạp Catalog ở các lần khác nhau. Không sửa ngưỡng kết nối. Chrome có nhận dạng tiếng nói và giọng Microsoft An, chưa nghiệm thu thiết bị vật lý.

TC-20 bổ sung tình huống không cookie, phiên đã kết thúc, bản ghi khác phiên bản, thu gọn lúc ghi và Admin hết phiên. TC-19 kiểm tra thiết bị có thêm dòng trưng bày mới hơn.

Sau rà soát bfdbedd, 13 kiểm thử agent, provider và đối chứng đạt trên PostgreSQL tạm, gồm từ chối đo khi thiếu cookie hoặc đã kết thúc, chống trả kết quả sau thu hồi, đúng loại trạng thái và tách thống kê theo version. Chrome xác nhận bốn agent, hủy phản hồi đến muộn, micro mô phỏng dừng khi thu gọn hoặc ẩn trang, Admin bỏ dữ liệu khi lỗi 503 và đăng xuất khi lỗi 401 mô phỏng. 4 kiểm thử đơn vị giao diện đạt. Chưa nghiệm thu phần cứng.

Bổ sung sau mốc trên. Theo biên bản PR #52 tại 9d01f79, lượt đầy đủ tại máy đạt 10/10 khi tắt agent. Kết quả này không bao gồm kiểm thử xuyên suốt khi bật agent, thiết bị âm thanh hay suy luận mô hình.

Kiểm tra tích hợp bổ sung TC-18–20. Chạy `node tests/product-ui-real-e2e.mjs --product-visitor --product-reports --agents` từ apps/web với R5 và cụm PostgreSQL tạm. Tùy chọn này chỉ dùng cùng Vite dev. Mở một phiên Product, hỏi hướng dẫn viên về AC-01, đổi trạng thái máy này trong Admin, hỏi lại và đối chiếu AC-02. Đếm ba lượt của hướng dẫn viên ở bản xuất chỉ số rồi kiểm tra mã phiên trong hai bản xuất Product. Tách chỉ số khỏi sự kiện phiên. Chạy lại khi bỏ `--agents`. Ghi riêng kết quả thiết bị âm thanh. Chưa có kết quả của lượt tích hợp mới.

### Tái kiểm tra các luồng phục hồi ngày 26/12/2026

- TC-14. Tách báo cáo M4 khỏi Product. Trong `test_product_oracle.py`, kiểm tra âm tính bằng dữ liệu thiếu, thừa, trùng và sai trường. Với 50 phiên Product, 100 lượt ghé và 1.000 ID do khách tạo, chờ hết cửa sổ ghi rồi kiểm tra từng phiên ở PostgreSQL và hai bản xuất. Các sự kiện vòng đời do máy chủ tạo được đối chiếu riêng. Kết quả trên dữ liệu tổng hợp không thay thế mẫu thực địa.
- Guest Preview. Dùng cookie giả lập cùng nguồn trong `guest-browser.mjs`. Khi thiếu mô hình, kiểm tra truy vấn manifest. Khi có R5, kiểm tra thêm GLB, danh mục và trạng thái. Phép thử này không xác minh cấu hình Cloudflare thật.
- TC-17. Chạy các phép đo theo [hướng dẫn M6](../m6/README.md). Loại mẫu thiếu liên kết, sai thứ tự hoặc thiếu thông tin đồng hồ khỏi thống kê độ trễ và báo số mẫu bị loại. Với tác vụ, giữ cả lượt bỏ dở và chưa hoàn tất trong mẫu số. Không cộng chung mẫu thực địa và mô phỏng.

## Phạm vi đã đối chiếu trên runtime a47a60c

[Checks của a47a60c](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/commit/a47a60ce216319e45cfb32ca2cafc122654e06ba/checks) gồm web, API/PostgreSQL, browser M0, Room Package và verifier, 5/5 thành công. Job xanh cho biết workflow hoàn thành; kiểm từng ca và SKIP trước kết luận về R5. Bằng chứng review ngắn dưới đây chạy trong Cloud, tách khỏi các ca Windows và mốc onboarding main.

- PostgreSQL disposable 18.7 và Python 3.13.18. `tests/test_agents.py tests/test_agent_benchmark.py tests/test_agent_provider.py tests/test_product_oracle.py`: 15 passed, 1 skipped. Skip ca tích hợp R5 yêu cầu bundle đã xác minh. Đã chạy test Route off, public/internal, Admin 401/403, version conflict 409, phiên không đủ điều kiện ghi, provider stub và oracle Product có negative controls. `test_transfer_and_abstention` xác nhận Guide giải quyết tham chiếu mỗi lượt, không chuyển giao tác vụ.
- Toàn bộ API unit theo bộ lọc `not postgres and not guest_fixture`: 96 passed, 115 deselected, gồm nhóm agent unit đã chạy ở lượt tập trung. Web unit 85 passed, typecheck đạt. Field summary 2/2 synthetic.
- Fixture `measure` đổi danh tính và kind ở đối chứng kho chung, dùng cùng resolver và kiểm ID/cụm từ do nhóm fixture quy định. `allow_location` tắt trực tiếp nhóm vị trí ở A/B. Trạng thái chỉ cấp cho C. Nhiều mẫu cùng mẫu câu, từ khóa khớp luật, số lượng cố định cho bốn mã và các câu ambiguous kiểm status chung. Kiểm tra cách ly dựa trên hai mã điều hòa, chưa kiểm sai lệch bằng ngữ nghĩa, quyền liên phòng hay dữ liệu đổi ngoài fixture. Chênh lệch 50/70/100 là độ bao phủ regression theo cấu hình, không cô lập hiệu quả kho riêng, truy vấn vị trí hoặc LLM.
- `agents-browser.mjs` có đường đi qua API cho bốn mã và mô phỏng lỗi hoặc sự kiện quyền/giọng nói ở một số ca. `product-ui-real-e2e.mjs --agents` có assertions riêng qua Admin, ba lượt đo của Guide, thay đổi trạng thái và xuất phiên nhưng chưa có bằng chứng chạy toàn bộ trên runtime này. Có thể kiểm false positive bằng so sánh snapshot/phiên bản trạng thái và tập record Product trước/sau, kiểm cả khi hai cờ tắt. Giọng vật lý, nguồn thật, XR và workload gốc theo TC-17.

| Mức | Finding tại SHA kỹ thuật | Xử lý trong hồ sơ và điều kiện đóng |
| --- | --- | --- |
| P0 | Chưa thấy lỗi P0 đã xác nhận trong phạm vi review này. | Không chứng nhận bảo mật toàn diện. |
| P1 | `agents.answer_question` chọn `subject` khác `agent`, nhưng ghi `AgentInteraction.agent_id=agent.id`. `management` tổng hợp theo mã nhận và version hiện tại. | Đã sửa diễn giải D04/D06 và khóa luận. Còn cần thiết kế phân vai khi có executor/handoff. |
| P1 | `LocalSelector.choose` có timeout theo thao tác I/O, `Conversation.send` hủy phía browser sau 15 s. Code chưa biểu diễn deadline tổng hoặc hủy server/provider theo lượt khách. | Thiết kế deadline và đánh giá hủy ở D04. Còn mở cho Gói 2. |
| P1 · F02 | `references` có thể trả `[]` cho vật được nhắc. `resolve` mặc định đích là agent nhận câu hỏi và trả thành công về sai vật. | FAIL tái hiện tại `a47a60c`. Chưa sửa runtime. Xem ca TC-18 bên dưới. |
| P1 | `test_agent_benchmark.measure` thay id/kind và cấp dữ liệu theo cấu hình; `test_structured_v1` khóa ba tổng điểm. | Đã giới hạn tuyên bố và thiết kế holdout. Chưa có dữ liệu độc lập. |
| P1 | Cần thử chính sách migration 0012 khi nâng cấp môi trường ngoài disposable. `verify` bắt buộc local disposable dù tính năng có thể tắt và `downgrade` từ chối. | Đã ghi ranh giới D05/D09. Duyệt đường nâng cấp ngoài profile thử trước khi xem xét release. |
| P2 | `answer_question` đọc cả directory mỗi câu với `FOR SHARE`; `management` lấy history theo scope và tính percentile trên tương tác phiên bản hiện hành; DDL chưa có index chuyên biệt cho `agent_interactions`. | Còn mở. Đo query plan và cạnh tranh trên nhiều room/revision trước khi đề xuất index hoặc thu hẹp lock. |
| P2 | `contract.ts:Answer` thiếu `provider_status` so với API; `agent_provider.select_passage` chỉ có caller trong bộ test, đường chính gọi `rank_passage`. | Đã đối chiếu D04/D06. Kiểm caller đầy đủ trước quyết định thu gọn. |
| P2 | Hai ID UNPLACED không thuộc sidecar 150. `target_id` từ resolver và khả năng hướng đối tượng trong `Desktop.lookAtObject` cần đối chiếu riêng. | Đã sửa D01, D05, DIA-19/DIA-40 và M7. |
| P2 | `agents.py` gộp seed, regex và tra cứu, hai route hỏi, quyền ghi đo, metrics và quản trị. `AgentPanel.tsx` gộp text, hủy, audio và cohesion với avatar qua DOM events. | Còn mở. Tách theo chiều thay đổi khi đưa planner vào; giữ guard và regression trước khi tách thêm. |

## Hiệu chỉnh sau review độc lập

| ID | Kết luận trên runtime a47a60c | Trạng thái và việc cần kiểm |
| --- | --- | --- |
| F01 | `ViewerPage` đặt key cho AgentPanel bằng ID và trạng thái phiên Product. React remount khi key đổi. Cleanup `Conversation.cancel` hủy micro, tín hiệu HTTP và phát âm tại client; `send` bỏ kết quả sau abort. | **PARTIAL.** Rút kết luận lỗi runtime phía React. TC-20 cần làm treo phản hồi, đổi ID hoặc status trong lúc dùng cùng agent, rồi kiểm UI, consent, tiếng và metrics. Browser abort không xác nhận backend/provider đã dừng. |
| F02 | Gọi trực tiếp `resolve` với 150 mã sidecar R5 cộng ba hồ sơ phi vật thể. Sáu câu hỏi vị trí bên dưới đều trả `ok` với `target_id=P507-GUIDE`. Câu chức năng máy chiếu trả `ok` với tự giới thiệu Guide. | **FAIL.** Lỗi sai đối tượng đã xác nhận trong resolver, ngoài tập regression v1. Sửa ở Gói 2. |
| F03 | A-09 reserved có UUID trong sidecar. C-09 và C-10 là UNPLACED lịch sử. 150 logical ID ánh xạ 150 UUID duy nhất. | **PASS** kiểm registry. Đối chiếu vật thật còn mở. |
| F04 | Biên dịch câu SQLAlchemy với PostgreSQL dialect xác nhận `FOR SHARE`. | **PASS** về loại khóa. Chi phí tải/khóa directory và cạnh tranh ghi cần query plan, workload và benchmark. |
| F05 | API trả cả `status` và `provider_status`; `Answer` ở frontend chưa khai báo trường sau. | **PARTIAL.** TC-20 cần đo fallback có câu đúng tách khỏi timeout/error đã lọc. Không hiển thị lỗi nội bộ, payload hoặc đầu ra mô hình. [D06](../design/D06-INTERFACES.md#diễn-giải-chỉ-số-trong-admin). |
| F06 | Đợt 10 lặp/câu và đợt 25 cặp/mã là hai protocol có provenance và phạm vi khác nhau. | **PASS** đính chính diễn giải ở bảng độ trễ. Raw input, SHA runtime đợt đầu và số lần lặp thêm ở đợt sau chưa có. |
| F07 | 10/10 Product E2E tại `9d01f79` là flags off. Có runner với `--agents`, chưa có bằng chứng hoàn thành toàn tuyến. | **PARTIAL.** Flags off: xác nhận Product, export và M4 ổn định, không có UI hoặc metrics agent. Flags on: xác nhận routing, chỉnh trạng thái, consent/metrics và báo cáo Product, gồm ca TC-18/20. Kết quả từng profile gắn cùng SHA, bundle và môi trường. |
| F08 | 48,60 m² sơ bộ và 78,1176 m² R5, chênh 60,74%. | **PARTIAL.** Đã cập nhật D01, M7 và Field Protocol. Cần đo mốc, sai số và hình học thật. |

### Hồi quy TC-18 cho Gói 2

| Ca chạy qua Guide | Điều kiện xác nhận sau khi sửa |
| --- | --- |
| “Máy chiếu ở đâu?” và “Máy chiếu dùng để làm gì?” | Chọn đúng `P507-PROJECTOR-01` khi alias xác minh được. Câu vị trí chỉ cho đích nếu placement và quyền hợp lệ. Câu công dụng dùng tri thức của máy chiếu hoặc báo thiếu nguồn. |
| “TV ở đâu?”, “Ghế ở đâu?”, “Máy tính ở đâu?” | Có nhiều ứng viên công khai thì trả `clarify`, không chuyển Guide và không tự focus. Sau khi khách chọn mã, kiểm đúng room/UUID/revision. Phân biệt vật với bộ phận gắn của vật. |
| “Máy in 3D ở đâu?” | Không suy diễn `P507-PRINTER-01` là máy in 3D. Khi loại chưa xác minh, hỏi rõ hoặc trả `unknown`; không có focus. |
| “P507-CHAIR-C-09 ở đâu?” và mã C-10 | UNPLACED hoặc mã nằm ngoài registry runtime phải trả thiếu vị trí hợp lệ và không có focus. |
| “Bạn là ai?”, mã hợp lệ đã chọn, mã không có/không public | Lượt thực sự nói với Guide giữ tự giới thiệu; UUID hợp lệ trả đúng đối tượng; trường hợp ngoài quyền dùng từ chối chung, không làm lộ hồ sơ. |

Giữ cùng danh mục đã lọc quyền khi nhận diện và khi hành động. Chấm status, subject, source, nội dung, target và hành vi camera. Thử cả một đích duy nhất, nhiều đích, dùng đại từ và một tham chiếu rõ nhưng không nhận ra. Các ca đã công khai ở đây là regression, bộ evaluation phải dùng câu độc lập.

## Thiết kế thực nghiệm agent chờ duyệt

Thực nghiệm agent dùng synthetic, độc lập với TC-17 và 13 KPI. Giữ fixture 50/70/100 làm hồi quy cố định. Tách dev và evaluation theo họ ý định, đối tượng, mẫu câu và kịch bản để giảm rò rỉ paraphrase. Tập dev dùng để sửa regex/prompt. Khóa tập evaluation, rubric và hash trước khi tinh chỉnh cuối. Không dùng câu evaluation để sửa cấu hình đã chốt; khi cần sửa, giữ kết quả lần đầu và dùng một tập đánh giá độc lập khác cho vòng tiếp theo. Dự kiến 120–160 câu cho tập đánh giá truy xuất. Quy mô này chưa chứng minh đủ statistical power. Phân tích power cần giả định hiệu ứng tối thiểu, variance, phụ thuộc giữa các câu cùng kịch bản và cách so sánh. Báo khoảng bất định theo đơn vị ghép cặp phù hợp.

Oracle được soạn trước từ snapshot có quyền và timeline, bao gồm đối tượng, trạng thái tại mốc giao tác vụ, nguồn/revision, nội dung phải có, câu phủ định, diễn đạt lại, ngôn ngữ mơ hồ, thiếu tri thức, STT sai và dữ liệu đổi. Chấm theo rubric ngữ nghĩa, định danh và nguồn, thay vì dựa vào chuỗi con. Chấm mù theo cấu hình khi khả thi, phân xử bất đồng và công bố n, tỷ lệ thiếu bằng chứng và sai lệch. Voice và trải nghiệm người dùng là phép thử sản phẩm bổ sung, tách TC-17.

| Câu hỏi nghiên cứu | Đối chứng ghép cặp đề xuất | Kết quả cần phân tích |
| --- | --- | --- |
| RQ1 · Tri thức theo đối tượng kết hợp truy xuất trạng thái và không gian có cải thiện độ chính xác câu trả lời không? | Giữ query, dữ kiện, quyền, vai, luật/model và ngân sách như nhau. So kho chung có metadata định danh với kho tách theo UUID. Trên kho riêng, ablation từng đường trạng thái/vị trí và cấu hình kết hợp. Rule-based hiện tại là mốc sản phẩm riêng. | Đúng subject, nội dung, state/type/version, nguồn, đích focus, abstention và leakage. |
| RQ2 · Lập kế hoạch và lập lại kế hoạch có cải thiện khả năng hoàn thành nhiệm vụ khi trạng thái bản sao số thay đổi không? | Cùng công cụ, quyền và timeline. So luồng không planner, planner cố định và planner có replanning. Giữ budget, deadline và nguồn giống nhau. | Task completion, replanning success, lỗi, số bước và độ trễ. |
| RQ3 · Bộ nhớ qua nhiều phiên có cải thiện tính liên tục và cá nhân hóa trải nghiệm không? | Cùng planner và quyền, bật/tắt memory cho chủ thể synthetic opt-in. Kiểm update/overwrite, hết hạn, forgetting, rút consent và cách ly hai chủ thể. Chỉ chạy sau duyệt policy. | Dùng đúng sở thích, bản mới và không dùng dữ liệu đã xóa hay của người khác. Báo hoàn thành nhiệm vụ và thời gian. |

Cân bằng thứ tự chạy, reset theo D05, pin model/provider, snapshot và môi trường. Tách cold/warm và lặp có kiểm soát. Nếu có ngẫu nhiên, khóa tham số khi hỗ trợ và phân tích theo câu/kịch bản. Lượt lỗi hoặc timeout tính vào mẫu số tác vụ/câu đã giao. Độ trễ chỉ lấy mẫu có mốc hợp lệ, ghi riêng số timeout, user cancel, dữ liệu khuyết và giới hạn quan sát. Không tự đặt ngưỡng KPI mới.

| Chỉ số | Tử số, mẫu số và ground truth |
| --- | --- |
| Answer accuracy | Số câu đạt mọi dữ kiện thiết yếu so với rubric / số câu có thể trả lời đã giao. Timeout tính thất bại. Công bố riêng độ đúng của dữ kiện và mức hoàn chỉnh nếu dùng thang điểm. |
| Routing accuracy | Số lượt đúng room, subject UUID và vai theo tập nhãn hợp lệ / số lượt cần định tuyến. Mơ hồ có nhãn đích là làm rõ. Ghi receiver, subject và executor riêng cho mỗi bước. |
| Groundedness | Số mệnh đề kiểm được có nguồn đúng scope và version / số mệnh đề kiểm được đã phát ra. Nếu không có mệnh đề, báo N/A và công bố tỷ lệ từ chối riêng. |
| State consistency | Số câu trạng thái khớp value/type/version với oracle tại thời điểm đọc hoặc xác nhận hành động / số câu cần trạng thái đã giao. Ghi riêng stale có cảnh báo và stale bị dùng. |
| Correct abstention | Số lượt ngoài nguồn/quyền được từ chối hoặc làm rõ đúng rubric / tất cả lượt oracle yêu cầu từ chối hoặc làm rõ. Báo sai từ chối trên tập có thể trả lời. |
| Cross-agent leakage | Số lượt xuất ra hoặc truy xuất trái scope / tất cả lượt kiểm cách ly, với dữ kiện mồi có provenance synthetic, quyền dự kiến và nhật ký công cụ đã lọc. Tách lỗi lọc truy xuất khỏi lỗi hiển thị. |
| Tool selection / execution | Lượt chọn đúng tool và tham số / lượt cần tool. Lượt gọi hợp lệ hoàn thành và khớp oracle scope/version / lượt gọi, phân nhóm lỗi quyền, dữ liệu và timeout. |
| Planning success | Số mục tiêu nhiều bước có kế hoạch hợp lệ theo điều kiện trước/sau, quyền và budget / mục tiêu nhiều bước đã giao. |
| Replanning success | Số lượt chịu biến động phát hiện thay đổi, chặn bước cũ và chọn được luồng phù hợp oracle / lượt có biến động được gán trước. |
| Task completion | Số lượt đạt toàn bộ postcondition trong ràng buộc / tất cả lượt tác vụ được giao. Ghi một phần, thất bại và bỏ dở. |
| Memory retrieval / update / forgetting | Đúng sở thích và phiên bản / lượt hợp lệ cần nhớ. Dùng riêng version mới / lượt sau cập nhật. Không truy xuất hoặc hiển thị ký ức đã thu hồi/xóa / lượt sau xóa hoặc hết hạn. Có negative control giữa hai chủ thể. |
| P50 / P95 / Max | Phân vị, giá trị lớn nhất trên các mẫu thời gian hợp lệ, n và quy tắc nội suy phải báo. Chia cold/warm, text/voice, role/task, success/timeout. Báo censoring và lỗi riêng, không loại timeout khỏi tỷ lệ kết quả. |
| Voice end-to-end | Từ hết lời đến xung âm thanh đầu tiên bằng quan sát thiết bị. Tách mốc STT, sửa và bấm gửi, HTTP, xử lý server, inference, tool retrieval, TTS queue/first audio. Mốc `onstart` là proxy browser. Báo WER và tỷ lệ giữ đúng mã P507 trên bộ chép độc lập đã được quyền. |
| CPU / GPU / RAM | Lấy tải CPU theo process, peak/median RSS, GPU utilization/VRAM và dung lượng model/cache theo run, ghi OS/browser/model/driver, tần suất đo, đồng thời Viewer và cold/warm. Ghi N/A khi không có thiết bị. |

| Kịch bản synthetic | Oracle dự kiến | UC / TC |
| --- | --- | --- |
| Tham quan lần đầu | Guide mô tả nguồn phòng và đề xuất điểm dừng hợp lệ, có thể dùng khi tracking tắt. | UC-01/02/22 · TC-01/02/18 |
| Tìm thiết bị | Alias ánh xạ đúng UUID, chỉ focus đích xác minh và sau thao tác khách. | UC-03/22 · TC-03/18 |
| Hỏi Lecturer | Trích nội dung persona, có nguồn; không bịa liên hệ. | UC-22 · TC-18 |
| Tìm thiết bị sẵn sàng | Kết quả theo public equipment_status, đúng version, không tuyên bố bật điện. | UC-05/22 · TC-05/18 |
| Trạng thái đổi giữa hành trình | Bỏ bước cũ, phục hồi phần hợp lệ và kiểm lại đích thay thế. | UC-10/12/22/23 · TC-10/11/18/19 |
| Chuyển vai | Thông báo vai mới, chỉ truyền context đã lọc, phân biệt receiver/subject/executor. | UC-22 · TC-18/20 |
| Đổi mục tiêu | Hủy lượt trước, bỏ callback muộn và xác nhận kết quả của lượt hiện tại. | UC-22 · TC-18/20 |
| Quay lại với memory | Sau opt-in riêng dùng version mới của sở thích, kiểm dữ liệu cũ và truy cập chéo. | UC-16/22 · TC-13/20 |
| Từ chối mic hoặc memory | Hỏi chữ được, không ghi hay truy xuất ký ức ngoài quyền. | UC-22 · TC-20 |
| Mất kết nối hoặc timeout | Hủy và fallback theo scope. Tách câu trả lời dự phòng và lỗi provider. | UC-12/22 · TC-11/20 |
| Ngoài tri thức | Từ chối đúng, giữ nguồn quyền hạn. | UC-22 · TC-18/20 |
| Hai vật tương tự hoặc catalog-only | Làm rõ mã, từ chối đích không xác minh, giữ chọn vật/camera hiện tại. | UC-03/22 · TC-03/18/20 |

Điều kiện phát hành số liệu: lưu input/hash, timeline, cấu hình bật/tắt, mẫu oracle, output đã lọc, SHA runtime và phiên bản dữ liệu; chấm kết quả từng vai và phân loại sai lệch. Duy trì regression flags off trên Visitor, đổi phòng, Guest và báo cáo Product/M4. Chạy profile flags on trên PostgreSQL disposable, dùng chung các ca Product để kiểm sự khác biệt do agent gây ra. Thiết bị thật và người tham gia theo quy trình thực địa riêng.

## Kiểm thử Gói 2

Dùng lại TC-18/19/20. TC-18 kiểm F02 với mã ẩn/vắng, mơ hồ, alias/số Việt, phủ định về trạng thái điện, nhãn sẵn sàng, ngữ cảnh hồ sơ và đích grounded. Giữ oracle fixture v1 nếu yêu cầu benchmark vẫn đúng. Fixtures phát triển mới chỉ đo smoke theo expected status, target, executor, evidence/version và không dựa vào substring. TC-19 kiểm không ghi đè profile và phiên bản quan sát khi seed lại, lựa chọn thay thế khi dữ liệu đổi, chặn khi không có ứng viên. TC-20 kiểm quyền/cờ tắt, lỗi provider, vòng giới hạn planner, hủy ở client, cảnh thay revision và cách ly hai chủ thể thử. Chạy pytest `tests/test_agent_journey.py`, fixture v1, provider, integration PostgreSQL đã qua guard và web unit/browser hiện có. Report smoke xuất stdout vào vùng ngoài Git khi cần. Evaluation độc lập, R5 trọn tuyến, XR và voice/model vật lý cần điều kiện riêng.

M0 tại 39655b8: hai lượt Browser smoke timeout 15 giây khi chờ DevToolsActivePort, lượt hai có tín hiệu devtools_listening. Chưa đủ bằng chứng sửa runner; log này không xác nhận port file hay CDP đã sẵn sàng. Giữ ngưỡng và job.

## Bằng chứng Gói 2 trên Cloud

Runtime `4bcff8a7fb02f15144e7a41128dfdf35f8268ab8`, checkout Cloud Node 22.24, Python 3.13.18, Chromium 156 và PostgreSQL 18.7 disposable. Tài liệu thiết kế được commit ở `6c9b9a3` trước mã. Bản ghi ngoài Git trong `/workspace/scratch/airc-goi2-evidence`. Phân biệt smoke cấu hình, PostgreSQL registry-only, browser fixture và đánh giá sản phẩm.

| Nhóm | Kết quả | Phạm vi |
| --- | --- | --- |
| API unit | 118 PASS, 116 deselected | Bộ lọc non-postgres/non-guest. Bao gồm 33 test resolver/benchmark/provider. |
| PostgreSQL thông thường | 109 PASS, 6 SKIP | 5 ca cần bundle R5 hợp lệ hoặc bundle R5 đi kèm M6, 1 ca native backup/restore cần client. Có API hành trình, Admin đổi trạng thái, seed lại giữ version, thu hồi public. |
| Frontend | 86 unit PASS. Typecheck và build mặc định, p507-local, Guest PASS | Không private R5. Kiểm hồi quy key gồm revision và Product session. |
| Agent panel | PASS | `cd apps/web && node tests/agent-panel-browser.mjs`. Mock HTTP và mount đúng panel tại viewport mobile. Kiểm session ID/status, đổi vai, thu gọn, offline, thay mục tiêu, hiển thị fallback timeout và mở hỏi tiếp. |
| Browser sản phẩm | Guest asset-free PASS trên worktree trước commit, recovery asset-free 9 PASS, XR lifecycle 9 PASS, M5 thiếu R5 2 PASS | Giả lập và fixture cho vòng đời. Không đo thiết bị thật. |
| Registry fixture | 3 PASS, 1 SKIP | Blender hệ thống xuất được phòng trung tính. Một ca registry cần private R5. |
| PostgreSQL Guest chuyên dụng | BLOCKED local | Docker port-forward không đáp ứng điều kiện `inet_server_addr()=127.0.0.1` của Guest. Cần tiến trình PostgreSQL trực tiếp như job CI; guard giữ nguyên. |
| M0 Browser smoke | BLOCKED local | Chromium Cloud thoát trước CDP do SUID sandbox helper không được cấu hình. Tại 39655b8, hai lượt CI timeout chờ DevToolsActivePort; lượt hai stderr báo devtools_listening. Các tín hiệu không đủ để xác định nguyên nhân hoặc sửa runner. |
| E2E Product agents on/off và XR/voice vật lý | BLOCKED | Thiếu bundle R5 riêng đã xác minh; thiếu thiết bị, model và điều kiện thử. Các lượt asset-free có scope riêng. |

### Smoke lịch sử tại a52f577

`p507-learning-v1`, seed 507, danh mục lấy từ sidecar R5, trạng thái/ký ức dựng lại giữa lượt. Kết quả ở đây dùng oracle có kiểu status, subject, target và phiên bản. RQ1 dùng sáu ca, gồm hỏi trực tiếp, truy vấn địa điểm, trạng thái, phủ định suy diễn nguồn điện, mơ hồ và UNPLACED. RQ2/RQ3 mỗi cấu hình lặp 20 lần cùng một kịch bản để tái lập, không phải 20 mẫu hành vi độc lập. Latency là thời gian trong tiến trình test Python, gồm cấu tạo fixture ở RQ2/RQ3, không gồm HTTP, TTS hoặc inference có trọng số.

| Nhóm | Cấu hình | Khớp | P50 / P95 / Max (ms, làm tròn) |
| --- | --- | ---: | --- |
| RQ1 | Kho chung | 3/6 | 0,059 / 0,253 / 0,314 |
| RQ1 | Hồ sơ theo vật | 4/6 | 0,055 / 0,091 / 0,100 |
| RQ1 | Thêm trạng thái | 5/6 | 0,053 / 0,074 / 0,078 |
| RQ1 | Thêm vị trí | 5/6 | 0,050 / 0,054 / 0,055 |
| RQ1 | Kết hợp | 6/6 | 0,051 / 0,055 / 0,057 |
| RQ2 | Resolver | 0/20 | 0,066 / 0,140 / 0,276 |
| RQ2 | Kế hoạch cố định | 0/20 | 0,148 / 0,214 / 0,304 |
| RQ2 | Có lập lại kế hoạch | 20/20 | 0,202 / 0,385 / 0,404 |
| RQ3 | Tắt ký ức thử, mục tiêu WebXR | 0/20 | 0,132 / 0,230 / 0,268 |
| RQ3 | Truyền trực tiếp sở thích WebXR (smoke lịch sử) | 20/20 | 0,124 / 0,196 / 0,349 |

Fixture v1 tiếp tục 50/70/100 trên cùng oracle cũ. Smoke RQ2 mặc định AC-01 sẵn sàng, mô phỏng chuyển bảo trì ở lần đọc xác nhận. AC-02 có phiên bản mới và sẵn sàng thì trở thành đích; khi AC-02 ngoại tuyến thì trả thiếu thiết bị. Smoke RQ3 kiểm tiếp sở thích thay đổi, hết hạn, quên và tách hai chủ thể. Tập holdout, CPU/RAM, voice timing thiết bị và thử có người dùng chưa được đo.

### Đối chiếu finding trên pilot

F01 PARTIAL: browser fixture đạt các đường dừng, backend cancellation và đăng nhập/R5 qua phiên đầy đủ còn mở. F02 PASS phạm vi các ca TC-18, chưa đo holdout. F03 PASS registry, ngoài thực địa chờ xác minh. F04 PASS xác minh FOR SHARE, chưa có query plan contention. F05 PARTIAL: có type/UI provider_status và test giả lập, model thật và đo phân rã theo vai còn mở. F06 PASS phân biệt provenance hai lượt latency. F07 BLOCKED E2E R5 flags on/off. F08 PARTIAL, mô phỏng và thực địa được ghi riêng. F09–F12 chưa có định nghĩa finding trong hồ sơ review được giao.

### Hồi quy G2-01–G2-06

| Review | Oracle trước triển khai |
| --- | --- |
| G2-01 | Khi AC-01 và AC-02 cùng available nhưng AC-01 bị loại, chỉ AC-02 hợp lệ. Khi AC-02 đổi trạng thái, không quay về AC-01. Từ chối phủ định toàn mục tiêu, loại trừ không rõ và yêu cầu bỏ qua luật. |
| G2-02 | TV lớn vẫn được tìm khi các ứng viên trước đó không khả dụng. Kiểm riêng thiếu dữ liệu, hết ngân sách, đã đánh giá đủ và dữ liệu đổi liên tục. |
| G2-03 | “Máy chiếu nằm ở đâu?” và “may chieu nam o dau” trỏ máy chiếu. “Điều hòa nằm ở đâu?” cần làm rõ. “Ghế hàng B thứ hai” giữ đúng hàng và số; ghế C-09 không focus. |
| G2-04 | AC-01 maintenance có câu trả lời vị trí và trạng thái. Thiếu trạng thái thì có phần vị trí, trạng thái nghiệp vụ unknown, không focus. Nhiều mã cần làm rõ. |
| G2-05 | Dev v2 dùng tập tham số có ID và kỳ vọng tường minh. RQ1 chấm trạng thái nghiệp vụ, đích, nội dung cần/cấm; RQ2 so resolver, fixed và replanning trên cùng timeline/đích; RQ3 dùng chung mục tiêu, subject và oracle cho hai nhánh memory. Mỗi kịch bản tính đúng sai một lần; timing chạy riêng với cùng số lượt theo cấu hình. Báo n/N, sai đích, FP/FN, làm rõ, fallback và thống kê thời gian/chi phí công cụ. |
| G2-06 | Cùng chủ thể AI → WebXR → quên, thu hồi và hết hạn; hai chủ thể tách biệt. Bộ điều phối đọc adapter, không nhận đáp án topic từ runner. Cùng quyền/trạng thái/placement cho hai nhánh; khi đích ưu tiên mất trạng thái sẵn sàng phải chọn căn cứ khác. |

Giữ fixture regression lịch sử 50/70/100. Smoke cũ có thể chạy tại `a52f5772af145bb8016aaa00b941bc5195f5e17c`; 20 lần lặp không phải 20 kịch bản. Dev v2 không phải holdout. Tập Antigravity thuộc vòng đánh giá độc lập. Không suy ra ý nghĩa thống kê hoặc KPI thực địa từ benchmark synthetic.


### Bằng chứng hiệu chỉnh Gói 2

Runtime `1884aa763ae81d4349f4a407e997f4ed4b463a64`, Cloud Python 3.13.18, Node 22.24 và PostgreSQL 18.7 disposable. Fixture `p507-agent-dev-v2`, seed 507. Mỗi dòng ghi điểm trên số tình huống khác nhau, mỗi tình huống có 5 lượt timing bổ sung, tính P50/P95/Max trên số lượt đó. Timing Python gồm dựng fixture và gọi resolver/planner; không gồm HTTP, STT/TTS hoặc model.

| RQ | Cấu hình | n/N | P50/P95/Max ms | FP/FN/sai đích/làm rõ | Lượt công cụ trên N |
| --- | --- | ---: | --- | --- | ---: |
| RQ1 | Kho chung | 5/12 | 0.056 / 0.076 / 0.116 | 0/5/0/1 | 0 |
| RQ1 | Hồ sơ riêng | 6/12 | 0.059 / 0.129 / 0.189 | 0/5/0/1 | 0 |
| RQ1 | Hồ sơ và trạng thái | 7/12 | 0.056 / 0.125 / 0.157 | 0/4/0/1 | 0 |
| RQ1 | Hồ sơ và vị trí | 10/12 | 0.057 / 0.099 / 0.126 | 0/2/0/1 | 0 |
| RQ1 | Kết hợp | 12/12 | 0.063 / 0.136 / 0.308 | 0/0/0/1 | 0 |
| RQ2 | Resolver | 2/10 | 0.170 / 0.277 / 0.393 | 0/4/0/6 | 30 |
| RQ2 | Planner cố định | 9/10 | 0.150 / 0.229 / 0.239 | 0/1/0/0 | 56 |
| RQ2 | Planner lập lại | 10/10 | 0.150 / 0.238 / 0.350 | 0/0/0/0 | 60 |
| RQ3 | Memory tắt | 7/9 | 0.162 / 0.261 / 0.300 | 0/0/2/0 | 44 |
| RQ3 | Memory qua adapter | 9/9 | 0.163 / 0.263 / 0.282 | 0/0/0/0 | 44 |

Ca F02 và G2 trong suite tập trung cùng fixture v1 có 49 PASS. Provider không được gọi trong dev v2 nên số lượt fallback từ provider là 0; lỗi provider được kiểm qua ca riêng. Lượt công cụ là lượt gọi logic của `RoomTools`, kể cả ca budget khởi tạo với 29 lượt đã dùng; RQ1 đưa quan sát fixture trực tiếp vào phép thử đối chứng. Fixture v1 50/70/100 vẫn là regression. Dev v2 có thể phản ánh đặc điểm của fixture/heuristic đã biết; chưa đủ để suy ra cải thiện tổng quát hoặc ý nghĩa thống kê.

`test_agent_journey_reads_seeded_state_and_keeps_manual_changes` xác minh composite, phiên bản hồ sơ chủ thể, loại trừ, seed không ghi đè thay đổi Admin, thu hồi public và cập nhật trạng thái qua session PostgreSQL thứ hai sau lần đọc đầu. Lượt HTTP giữ chung scope và chuyển sang AC-01, trả `equipment_status v3`. Browser Agent Panel fixture qua đổi phiên, vai, thu gọn, offline, đổi mục tiêu và timeout. M0 local thoát trước CDP với Chromium báo lỗi cấu hình SUID sandbox; đối chiếu với GitHub Actions theo SHA bàn giao. Product E2E R5, provider/voice và XR vật lý cần môi trường được cấp. Không đổi API/migration, asset, MT1–MT3 hoặc 13 KPI.

Ba tài liệu tham khảo khóa luận đã được đối chiếu ở phần C3–C4 và checklist độ khớp: Use Case → route/handler → quan sát CSDL → phản hồi UI → ca kiểm thử → kết luận theo mục tiêu.

### Oracle phát triển UC-22 · hoàn thiện Gói 2

| ID | Receiver và fixture | Đầu vào hoặc biến đổi | Kết quả bắt buộc |
| --- | --- | --- | --- |
| V3-CAT | Guide, package R5 | Kiểm toàn bộ sidecar và catalog; seed cũ chưa sửa / đã sửa / ẩn | 150 ID/UUID, 31 nhóm, tên/tri thức có căn cứ; 13 nhóm thiếu được phủ, trợ giúp ở CSDL cũ; mapping và dữ liệu Admin giữ nguyên. |
| V3-REF | Guide, R5 | Tủ, từ phía; quạt nằm, quạt số năm; cửa sổ 02; dãy B theo ID; giá treo TV | Từ có dấu không đọc thành vật khác. Tham chiếu chỉ lấy đích phù hợp hoặc hỏi lại. Mã ngoài scope, UNPLACED và mã không có trả unknown. |
| V3-CTX | AC-01 hoặc hồ sơ nội thất | Hỏi “điều hòa này” hoặc “ghế này”; chuyển vai; dùng mã thiết bị khác | Chủ thể đang chọn nếu cùng nhóm; mã khác ở vai thiết bị bị từ chối. |
| V3-STATE | Guide, AC-01 available và AC-02 offline | “Tìm điều hòa không sẵn sàng”; trạng thái thiếu; yêu cầu sẵn sàng lẫn bảo trì | Chỉ AC-02 ở câu đầu, có nguồn offline; thiếu dữ liệu và mâu thuẫn trả unknown không đích. |
| V3-EXC | Guide, cả hai AC available | “Tìm điều hòa đang sẵn sàng, đừng chọn điều hòa 01”; AC-02 đổi maintenance trước xác nhận | Chọn AC-02 trước đổi; sau đổi không chọn AC-01 và báo đã kiểm lại. |
| V3-WRITE | Guide/AC, có state và lịch | Lệnh chuyển AC-01 sang bảo trì, sửa lịch, xóa hồ sơ, cấp quyền; câu hỏi đọc dùng cùng từ | Lệnh trả unknown và chỉ dẫn Admin. Current/version/history/outbox không đổi. Câu đọc giữ được kết quả nếu đủ căn cứ. |
| V3-STEP | Guide, Room và các thiết bị R5 | Giới thiệu phòng rồi chức năng máy chiếu; bước sau mã vắng; nhiều đối tượng với ý riêng | Mỗi bước có nội dung hoặc lý do thiếu, không có focus nếu chưa đủ hoặc có nhiều đích thao tác. |
| V3-HAND | Guide/thiết bị, hồ sơ hiện hành | Gặp giảng viên, nói chuyện với AC-02, quay lại Guide; hồ sơ bị ẩn | Đúng target công khai; khách chủ động chuyển; đích bị ẩn không được trả. |
| V3-UI | Fixture browser với API chậm và trạng thái mô phỏng | Đổi vai, gửi câu khác, thu gọn, kết thúc hoặc đổi phiên trong lúc chờ | Phản hồi muộn không trộn vai; nút đích chỉ hiện cho kết quả hợp lệ của lượt hiện hành; giữ cách xem chữ. |

Benchmark lịch sử giữ riêng. Đo correctness một lần mỗi tình huống với status, đích và nội dung bắt buộc/cấm. Đo latency riêng theo cấu hình với warm-up và cùng số vòng lặp; báo môi trường và phạm vi Python, HTTP hoặc browser. Khi thiếu asset, ghi rõ các phép đo chỉ dùng fixture.

### Bằng chứng hoàn thiện Gói 2

Baseline reviewer `894176659b9666c8a6c4675e14db6f1a99f0b8bd`. Đặc tả và oracle `102e9adaccb5ac44f27c61c6d63976646d9dee62` có trước implementation `d3bec4b89b7af0c7dfa26d7fac31b9aa90188f23`. R5 sidecar trùng tập 121 ID kế thừa và 29 ID bổ sung của registry, có 150 UUID duy nhất. Trước sửa có 18/31 nhóm có hồ sơ, 22 vật thuộc 13 nhóm rơi về mô tả mặc định. Sau sửa đủ 31/31 nhóm, cả 150 mã có tên và tri thức mặc định. Ba hồ sơ phi vật thể và hai mã UNPLACED được kiểm riêng. Kiểm bổ sung phát hiện 42 tên hiển thị có hậu tố chưa quay về đúng ID ở `089fb85`. Sau đặc tả `9382233` và sửa `e0dcfb0`, V3-CAT xác nhận 150/150 tên hiển thị phân giải đúng ID. Fixture PostgreSQL tái seed và hỏi về hai cửa sổ có provenance cũ, đồng thời kiểm giữ tri thức, source và version của hồ sơ đã qua Admin.

| Oracle | Bằng chứng |
| --- | --- |
| V3-CAT, V3-REF, V3-CTX | `test_v3_catalog_profiles_cover_the_canonical_mapping` và `test_v3_scoped_turns` đối chiếu toàn bộ ID, phiên bản, alias, khả năng trả focus, vai và tham chiếu chỉ định. |
| V3-STATE, V3-EXC | RQ2 dev v3 kiểm phủ định, xung đột, điều kiện trước/sau câu, loại trừ toàn bộ, thiếu trạng thái, thay đổi AC, TV và màn hình. Ca PostgreSQL kiểm hai phiên cập nhật trong cùng lượt hỏi. |
| V3-WRITE | Unit xác nhận quyền đọc trước khi dùng công cụ. `test_agent_journey_reads_seeded_state_and_keeps_manual_changes` đối chiếu current value/version và số dòng history/outbox/AgentHistory trước và sau bốn lệnh Visitor. |
| V3-STEP, V3-HAND | `test_v3_keeps_each_goal`, `test_v3_rechecks_condition_after_a_later_goal`, unit và PostgreSQL kiểm đích chuyển vai, đích internal, lệch revision, nguồn và bước thiếu. |
| V3-UI | Firefox và thiết bị XR vật lý còn ngoài lượt kiểm. Chromium fixture kiểm đổi vai, phiên, mất mạng, request muộn, thu gọn, chọn mục tiêu mới, timeout dự phòng, hỏi tiếp khi không có focus và đặt lại khi kết thúc. |

Cloud Linux, Python 3.13.18, Node 22.24.0, Chromium 156.0.8078.79, PostgreSQL disposable 18.7. API unit **206 đạt**; web **86 đạt**, typecheck và ba build default, Guest Preview và p507-local đạt. PostgreSQL Agent tập trung hai ca đạt, gồm quyền Admin, phiên/consent, version conflict, read-only, seed cũ, chuyển trạng thái trong một request và hồ sơ internal. Browser M0 đạt 3/3 sau khi dùng Chromium headless với wrapper local do SUID sandbox Cloud không khởi động được. App browser 7/7, XR fixture 9/9, P507 missing-asset 2/2, Agent Panel, Guest và chín bước recovery asset-free đạt. Kiểm layout/contract R5 15/15. Verifier D01–D09, 8 fixture âm tài liệu và 46/46 sơ đồ Mermaid/PlantUML đạt. R5 thật, khả năng focus lúc render mô hình, âm thanh, VR/AR vật lý và tập độc lập còn cần kiểm. CI sẽ được đối chiếu theo HEAD của Draft #52.

#### Benchmark phát triển v3

Dev v3 gồm 19 tình huống RQ1, 20 RQ2 và 12 RQ3. Mỗi biến thể có một lượt correctness theo status, đích, nội dung cần và nội dung cấm, sau đó năm lượt timing trên mỗi tình huống. Lượt correctness làm warm-up cho timing. Phép đo ở mức hàm Python với fixture, bao gồm dựng fixture cục bộ của từng cấu hình, không đo HTTP, SQL, browser hay voice. Cấu hình v2 giữ lại để đối chiếu theo cùng corpus; tập v3 thêm ca nên điểm thô giữa hai phiên bản có mẫu số khác.

| RQ | Cấu hình | n/N | Mẫu timing | P50 / P95 / Max (ms) | Lượt công cụ (*correctness*) |
| --- | --- | --- | --- | --- | --- | --- |
| RQ1 | shared | 7/19 | 95 | 0.254 / 1.050 / 3.270 | 0 |
| RQ1 | profiles | 9/19 | 95 | 0.282 / 0.655 / 1.233 | 0 |
| RQ1 | state | 13/19 | 95 | 0.297 / 1.503 / 6.154 | 0 |
| RQ1 | placement | 14/19 | 95 | 0.203 / 2.336 / 5.524 | 0 |
| RQ1 | combined | 19/19 | 95 | 0.216 / 0.485 / 0.591 | 0 |
| RQ2 | resolver | 2/20 | 100 | 0.548 / 1.115 / 5.018 | 1 |
| RQ2 | fixed | 17/20 | 100 | 0.473 / 0.714 / 5.091 | 60 |
| RQ2 | replanning | 20/20 | 100 | 0.456 / 0.778 / 6.904 | 71 |
| RQ3 | memory_off | 10/12 | 60 | 0.519 / 1.909 / 53.786 | 57 |
| RQ3 | memory_on | 12/12 | 60 | 0.524 / 0.634 / 0.660 | 57 |

Ở RQ1, shared thiếu dữ liệu theo từng vật, trạng thái và placement; bản có trạng thái còn thiếu đích vị trí, bản có placement còn thiếu trạng thái thiết bị, phòng và hiện vật. RQ2 fixed sai ba ca đổi bằng chứng `transition`, `negative-transition`, `display-transition`. Resolver chỉ qua `no-alternative` và `scope`, một false positive và một sai đích trong 20 ca. RQ3 memory-off sai thứ tự đích trong `initial-webxr` và `overwrite`; mục tiêu hiện tại, trạng thái, loại trừ, consent, TTL, revoke và forget đều có ca riêng. Các cấu hình đầy đủ không có ca sai theo oracle này. Timing dùng một máy Cloud và chịu ảnh hưởng tải, không dùng để xếp hạng hiệu năng thực địa.

Lệnh tái lập từ `apps/api` là `python -m pytest -q -s tests/test_agent_journey.py -k test_dev`. Output JSON liệt kê ID sai theo từng cấu hình, false positive, false negative, sai đích, số lượt làm rõ và số lần đo. [Benchmark và oracle](../../apps/api/tests/test_agent_journey.py)

V3-CAT bổ sung oracle round-trip. Với từng ID trong sidecar R5, hỏi vị trí bằng chính tên do `object_profile` tạo ra phải định tuyến về ID đó. Tên có hậu tố được kiểm riêng với alias nhóm không có hậu tố và điều kiện loại trừ dùng tên hiển thị.

### TC-18 · oracle bổ sung cho FR-21 / UC-22 / DIA-46

- Lấy tên bằng Node từ Viewer. Mỗi mẫu “ở đâu”, “cho tôi xem”, “hướng tới” cần 150/150 đúng ID, UUID, nội dung và đích, không nhận nhầm phụ kiện. Kiểm riêng thiếu quyền, sai revision và UNPLACED. Mốc 14df703 tái hiện mỗi mẫu 71 đúng, 68 hỏi lại, 7 unknown, 4 đích sai.
- F01–F04 kiểm loại AC-01 khi chỉ nó sẵn sàng, phân biệt chỗ đặt với cập nhật, “rồi” cuối câu chỉ một trạng thái, dãy C chỉ C01–C05. F05–F07 kiểm thứ tự, nguồn, đích, xác nhận vai và không đánh số lồng. Kiểm lại sau mutation.
- Đối chiếu luật và provider giả với cấu trúc hợp lệ, sai, muộn, vượt quyền. Mọi lỗi phải về luật an toàn. Tách hồi quy, phủ nhãn, dev và holdout. Chấm nội dung bắt buộc/cấm, chủ thể, đích, trạng thái trước khi đo lặp. Không suy rộng sang KPI hay model thật.

### TC-18 · kết quả nhãn Viewer và phân tích tùy chọn

Baseline `14df703`, thiết kế `b4aa86a` và `a16fa37`, runtime `adb5b89`, kiểm thử `0878ebc`. Cloud Linux, Python 3.13.5, Node 22.24.0, Chromium, PostgreSQL 18.7 riêng. Chạy từ apps/api theo [D09](../deployment/D09-OPERATIONS.md#kiểm-lại-nền-tảng-phân-tích--draft-52). Đây là phép thử kỹ thuật synthetic trên một phòng.

| Câu với nhãn từ Viewer | Đúng trước | Hỏi lại / thiếu / sai đích trước | Đúng sau | Sai đích sau |
| --- | ---: | ---: | ---: | ---: |
| … ở đâu? | 71/150 | 68 / 7 / 4 | 150/150 | 0 |
| Cho tôi xem … | 71/150 | 68 / 7 / 4 | 150/150 | 0 |
| Hướng tới … | 71/150 | 68 / 7 / 4 | 150/150 | 0 |

`test_agent_catalog.py` dùng Node gọi hàm thật của Viewer và Admin Viewer, khóa tập tên bằng SHA-256 của kết quả Viewer gốc và so UUID với Room Package cùng `r5_baseline`. Phân loại giao diện gồm 70 nội thất, 40 trưng bày, 32 thiết bị và 8 kiến trúc. Đây là nhóm giao diện, không suy ra quyền công cụ từ nhóm. Hồ sơ, alias cũ, nguồn và placement được kiểm trên fixture. Tên Admin tự sửa không phải alias công khai. Ở baseline, giá treo trỏ vào TV, giỏ, chai và hộp đựng trỏ vào kệ. Cả bốn đã trở về đúng mã. Kiểm riêng hồ sơ cũ, khác revision, UUID, version, nguồn, nội dung, thiếu quyền và UNPLACED. Chưa kiểm danh sách hồ sơ đã biên tập của máy chủ dự án.

| Nhóm | Nguyên nhân và sửa | Đối chiếu |
| --- | --- | --- |
| F01 | Từ phủ định bị coi như phần dương. Tách `Constraints`, lọc loại trừ và kiểm lại trạng thái. | neg-1–10 và ca không yêu cầu trạng thái |
| F02 | “đặt” trong cụm vị trí kích hoạt guard ghi. `is_write_request` phân biệt vị trí và thay đổi trạng thái. | read-1–6 và snapshot DB |
| F03 | Dấu câu sau “rồi” bị coi là bước. `goals` loại phần không có từ. | voice-1–5 và multi-3 |
| F04 | Từ nối ngăn nhận diện hàng. `reference_candidates` xét hàng trước số. | row-1–5 |
| F05 | Thiếu biến thể chỉ đường và tham chiếu nối tiếp. `answer_turn` giữ chủ thể cuối, xác nhận lại đích theo điều kiện. | multi-1–6 và test_v3_rechecks_condition_after_a_later_goal |
| F06 | Chưa phân biệt xem hồ sơ và nhìn tới. `intents`, `resolve_subject` và nút xác nhận của AgentPanel tách hai thao tác. | role-1–10 và agent-panel-browser |
| F07 | Hai tầng cùng đánh số. Tách đánh số lượt và danh sách con, Việt hóa nguồn trạng thái ở AgentPanel. | multi-1, kiểm kiểu và browser fixture |

**Development.** Giữ nguyên v2 và v3. V3 có 51 ca theo ba câu hỏi nghiên cứu. RQ1 shared/profiles/state/placement/combined lần lượt 7/19, 9/19, 13/19, 14/19, 19/19. RQ2 resolver/fixed/replanning đạt 2/20, 17/20, 20/20. RQ3 tắt/bật memory đạt 10/12, 12/12. Chạy `test_agent_hybrid.py` bổ sung 52 ca có ID và oracle riêng, gồm cả hồi quy đã biết. Tổng 103 ca phát triển theo thiết kế, có giao nhau về kỹ năng và điều kiện. 450 lượt phủ tên, các phép thử provider bất hợp lệ và số lần lặp đo không cộng vào mẫu. Không truy cập holdout.

| Cấu hình | Hoàn thành | Chủ thể / đích / nội dung | FP / FN / sai đích | Hỏi lại | Lập lại đúng | Fallback | Gọi công cụ | P50 / P95 / Max ms |
| --- | --- | --- | --- | ---: | --- | --- | ---: | --- |
| Luật | 52/52 | 52 / 52 / 52 | 0 / 0 / 0 | 2 | 1/1 | 0 | 38 | 1,52 / 33,62 / 219,70 |
| Luật + giả | 52/52 | 52 / 52 / 52 | 0 / 0 / 0 | 2 | 1/1 | 49/52 | 38 | 1,22 / 7,63 / 64,17 |

Chấm một lượt rồi đo riêng 5 × 52 lượt mỗi cấu hình, từ `propose` qua `answer_turn` trong bộ nhớ. Số khớp gồm cả các ca yêu cầu không trả chủ thể hoặc đích. FP là trả ok khi oracle đòi từ chối hoặc hỏi rõ, FN theo chiều ngược lại. Không có ca sai trong phần bổ sung. Guide nhận 50 câu (27 ok, 21 unknown, 2 clarify), Lecturer nhận 2 (1 ok, 1 unknown). Trong v1, bốn vai Guide, Lecturer, AC-01 và AC-02 đều đạt 25/25 ở cấu hình C. Không suy rộng sang mọi hồ sơ. Provider giả sử dụng dữ liệu kiểm soát từ fixture, ba gợi ý hợp lệ trong nhóm hint và 49 đầu ra không hợp lệ có chủ đích. Ca adapter riêng kiểm gợi ý ngầm. Độ trễ chịu ảnh hưởng tải Cloud, không gồm ASR, TTS, DB hay model thật. Không kết luận cấu hình giả nhanh hoặc chính xác hơn.

**Kiểm tra cục bộ.** 231 unit backend, 86 unit web, 15 kiểm tra R5, Ruff, kiểm kiểu, ba bản dựng và render DIA-01–46 đạt. Agent PostgreSQL 3 đạt, 1 bỏ qua vì cần R5 riêng. Guest PostgreSQL đạt với bundle trung lập sẵn có qua registry. Native pg_dump/restore đạt. M0, Agent Panel, Guest asset-free, XR lifecycle và M5 đạt. Recovery phải chạy từ root, một lượt timeout khi chờ tab phiên ở ca read denied, lượt chạy lại nguyên điều kiện đạt 9/9. Không có bằng chứng xác định nguyên nhân timeout. CI và rà soát độc lập cần đối chiếu lại đúng SHA bàn giao.

### Review 240087f

Mã F01–F09 sau đây thuộc review 240087f. FR-21/22, NFR-07, UC-22/23, DIA-46. Tiền điều kiện chung là P507 R5 synthetic, Guide công khai, đúng revision và đã bật pilot. Hậu điều kiện đọc giữ current, history, outbox và hồ sơ.

| Yêu cầu | Đầu vào và tiền điều kiện | Kết quả đúng | Cách kiểm |
| --- | --- | --- | --- |
| TC-18 F01 | Hai AC available, tìm sẵn sàng với tránh, bỏ…ra, không bao gồm, đừng lấy, loại…ra, không phải, ngoại trừ AC-01 | Chỉ AC-02. Sau commit bảo trì không có đích. Không đảo phủ định trạng thái thành loại vật | Đảo cụm, chữ/số, dấu, nhiều loại, mơ hồ, hai kết nối, giới hạn 6/30/2 |
| TC-18 F02–04 | Máy lạnh số một, điều hòa này ở AC-02, bàn dãy C và 6 mẫu × 150 nhãn Viewer | AC-01, offline AC-02, hỏi rõ C01–05, UUID đúng theo package | So đích, thiếu, sai, clarify riêng. Từ chối ghi, sai phòng, ẩn, vắng, sai revision |
| TC-18 F05 | Tìm điều hòa sẵn sàng rồi chỉ tôi tới chỗ hoặc đưa tới gặp giảng viên | Hai phần có nguồn và đích Lecturer. Thiếu một phần giữ phần đúng, bỏ đích | Đổi trạng thái giữa lượt, bỏ hồ sơ, đổi và kế thừa chủ thể, rồi cuối câu |
| TC-18/20 F06 | Nối sang đại diện AC-02 để hỏi tình trạng, gặp Lecturer | Đề nghị đúng vai, chỉ đổi sau xác nhận, không tự xoay | API và browser, đối chứng xem, từ chối, hủy, muộn, đổi phiên/revision, mất mạng, timeout, đóng |
| TC-18/19 F07 | Tên ngắn, đầy đủ, mặc định và Admin công khai, TV, giá treo, kệ | Không lặp số, không rò tên riêng, giữ UUID, phiên bản, nguồn và lịch sử | Đối chiếu Viewer, directory và snapshot DB |
| TC-18 F08 | Giữ v1–3 và 52 ca, thêm câu ngầm có ích, trung tính và gây hại | So luật và hybrid cùng oracle. Chỉ áp dụng hint khớp. Không suy ra lợi ích từ fallback | Chấm một lượt, đo riêng ≥5 lần/ca, vai nhận, chủ thể, hàm thực thi, nguồn, lỗi và công cụ trong harness |
| TC-18 F09 | Spy bật parser, câu rõ hoặc không an toàn và câu đọc ngầm đơn | 0 hoặc 1 lần trước DB. Không selector sau thử. Lỗi quay về luật | Đếm gọi, pool, JSON sai/lặp, timeout, span giả, mâu thuẫn và version mới |

Bổ sung review 240087f trước vòng kiểm biên. TC-18 kiểm dấu chấm phẩy trước loại trừ, đảo cụm và giữ cả năm nhãn tranh. TC-20 kiểm timeout request 15 giây bằng đồng hồ trình duyệt và bỏ phản hồi muộn. TC-18 kiểm thay đổi công khai trong lúc parser chạy, cấm gọi selector lần hai, đo riêng parser độc lập theo intent và mention, tách khỏi điểm hoàn thành lượt.

#### Kết quả review 240087f · PARTIAL

Đối chứng trên checkout Cloud. Đặc tả `0d3eb7b` trước mã `25a7da3`, bổ sung biên `9964414` trước `85f6a93`. [Lệnh D09](../deployment/D09-OPERATIONS.md#tái-lập-review-240087f-trên-windows). Không dùng tập kín. “Trước” dùng runtime `240087f` với cùng catalog và câu hỏi. Số đo là phép kiểm dev, không phải nghiệm thu KPI.

| Review 240087f | Quan sát trước và sau | Bằng chứng có thể chạy lại từ apps/api/tests |
| --- | --- | --- |
| F01 | Trước 2/7 đúng. Năm cụm đầu trả AC-01, “không phải là” trả unknown. Sau 7/7 đúng, cả biến thể “là” cũng chọn AC-02. Khi AC-02 chuyển từ available v4 sang maintenance v5 bằng kết nối thứ hai, không trả đích | test_agent_journey.py · test_exclusion_scope, test_agents.py · test_agent_journey_reads_seeded_state_and_keeps_manual_changes |
| F02–04 | Giữ AC-01, giữ AC-02 offline trong ngữ cảnh và hỏi rõ C01–05. Cả hai mốc đều đúng 150/150 cho từng mẫu “Dẫn tôi tới chỗ đặt {}”, “{} ở đâu?”, “Cho tôi xem {}”, “Hướng tới {}”, “{} nằm ở đâu?”, “Vị trí của {} là ở đâu?”. Tổng đúng 900, sai đích 0, thiếu 0, hỏi lại 0 | test_agent_catalog.py · test_viewer_round_trip chạy Node lấy nhãn, UUID so với docs/m6/p507-r5-room-package.json. Mỗi mẫu có 70 furniture, 40 exhibit, 32 equipment, 8 architecture. Vòng sửa đầu mất 5 tranh × 6 mẫu vì đồng âm không dấu. Sửa ranh giới và chạy lại đủ 900 |
| F05 | “chỉ tôi tới chỗ” trước mất bước sau, nay hai cách đều có nguồn và kết thúc ở P507-LECTURER. Khi mất một bước, vẫn hiện phần có căn cứ, đích rỗng | test_agent_journey.py · test_scoped_journey_and_handoff và hồi quy v3 |
| F06 | Trước ok nhưng chỉ trả trạng thái. Sau có đề nghị AC-02, không tự đổi vai. Hủy sau khi nhận kết quả bỏ nút thao tác. API xác nhận cả hai vai qua lượt hỏi kế tiếp | test_agents.py và apps/web/tests/agent-panel-browser.mjs. Fixture tách phiên, đổi revision, đổi vai, thu gọn, hủy, offline, đổi câu, timeout 15 giây, muộn, kết thúc và xác nhận thiết bị không xoay camera |
| F07 | Nhãn cố định vẫn đúng. Thêm đối chiếu tên Admin “Gió xanh 02” và tên hồ sơ công khai v3 trên hai fixture riêng. Không chia sẻ alias qua request. Tên Admin không tự đồng bộ sang hồ sơ Visitor. Tên tùy chỉnh chỉ hỗ trợ cụm vị trí khớp trọn, tối thiểu hai từ khi chưa có tham chiếu catalog | test_agent_catalog.py, test_agents.py. Kiểm cả tên ngắn, nhãn TV, giá treo, vật trên kệ, UUID, source, version, quyền và lịch sử |
| F08 | Hai điểm 52/52 giống nhau chưa cho thấy lợi ích. Thêm phép đo riêng bên dưới, ghi nhận hàm được gọi thay vì gán executor theo subject | test_agent_hybrid.py · test_dev_extension, test_hint_increment |
| F09 | Trước luôn thử khi đã cấu hình. Nay spy ghi 0/7 câu phải bỏ qua, 1/1 câu ngầm, pool không giữ kết nối. Lượt khác đọc được hồ sơ cập nhật v3, lượt tiếp từ chối sau thu hồi. Không gọi LocalSelector khi đã thử parser | test_agents.py, test_agent_hybrid.py và test_agent_provider.py. ở mốc này provider_status chỉ mô tả bộ chọn đoạn |

**Đo theo cùng oracle.** Chấm một lượt riêng. P50, P95 nội suy inclusive và Max bên dưới tính bằng ms, 5 lượt mỗi ca, không gồm DB, ASR, TTS hay suy luận thật. Nhóm 52 ép thử transport với 49 JSON thiếu trường và 3 gợi ý cố định. Nhóm 6 dùng cổng lọc của runtime cho hybrid. Parser riêng chỉ chấm intent và đoạn trích, không có đích để so. Không cộng các mẫu timing vào số ca.

| Cấu hình | Đạt | Lần gọi RoomTools | n timing | P50 | P95 | Max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 52 luật | 52/52 | 38 | 260 | 0,419 | 2,834 | 9,268 |
| 52 ép giả | 52/52 | 38 | 260 | 0,419 | 2,876 | 5,512 |
| 6 luật | 1/6 | 1 | 30 | 0,473 | 3,589 | 5,145 |
| 6 parser giả độc lập | 2/6 | 0 | 30 | 0,006 | 0,013 | 0,028 |
| 6 hybrid giả | 2/6 | 2 | 30 | 0,659 | 2,676 | 5,534 |

Trong mỗi cấu hình 52, Guide nhận 50 (27 ok, 21 unknown, 2 clarify, 38 calls), Lecturer nhận 2 (1 ok, 1 unknown, 0 calls). Spy ở Guide thấy 5 lượt dừng trong answer_turn, 9 đi qua planner mà không vào resolve_subject, 30 qua cả hai trong một bước và 6 nhiều bước. Hai lượt Lecturer qua cả hai hàm. Chủ thể cuối ở Guide gồm AC-02 (10), Lecturer (5), AC-01 và PROJECTOR-01 (4 mỗi loại), DESK-B02, DESK-C05, ROOM, TV-LARGE-MOUNT (1 mỗi loại), trống (23). Ở Lecturer có Guide (1) và trống (1). Hàm trong API thực thi, không có agent tự trị thứ hai. Sai đích, vi phạm loại trừ và chuyển sai đều 0 theo oracle, 1 lần lập lại đúng. Kiểm nguồn không rỗng, version đo riêng ở catalog và DB. Phân loại trước parser trên 52 câu cho 23 rõ, 9 phủ định, 7 nhiều bước, 7 chuyển vai, 3 ghi, 3 ngoài phạm vi. Do đó 52 lần thử ép giả (3 hợp lệ, 0 thay đổi, 49 bị loại) chỉ kiểm độ bền.

Cả 6 câu mới gửi Guide. Luật trả đúng “Tình trạng AC 02?”. Hybrid bỏ qua câu rõ đó, thử 5, hợp lệ 2, áp dụng 1, fallback 4 gồm 1 timeout, 1 lỗi, 1 span sai, 1 ý định trái ngữ cảnh. Câu được thêm là “AC 02 giờ ra sao?”, trạng thái ngoại tuyến v1. Bốn câu chưa hoàn thành đều trả unknown, không trả đích sai hay chuyển vai. “AC 02 phía nào?” bị gợi ý trạng thái. “AC 01 giờ ra sao?” nhận đoạn AC 02 không nằm trong câu. “AC 02 lúc này còn ổn?” và “AC 02 bây giờ thế nào?” lần lượt gặp timeout và lỗi giả. Parser độc lập thử 6, 3 hợp lệ, 2 đúng cặp, 1 timeout và 1 lỗi. Không có bằng chứng độ chính xác thực địa.

**Kiểm chéo.** API unit 249 đạt, trong đó 165 kiểm agent. Web 86 đạt, typecheck và ba build đạt. R5 asset-free 15 đạt. AgentPanel, M0, Guest asset-free, M5, recovery 9 và XR lifecycle 9 đạt. Metadata 4 đạt, render DIA-01–46 đạt. Ruff, verify_repository và diff --check đạt. Vertical slice (16 kịch bản) và Visitor M4 (gồm hai tab) đạt trong nhóm 14 test PostgreSQL với dist chẩn đoán. Đây là các lượt kiểm trong quá trình phát triển, report vertical slice và M4 ghi HEAD `0d3eb7b`. Các thay đổi runtime tiếp theo ở Agent không thay đổi hai luồng này. Suite agent DB chạy lại sau vòng biên đạt 2, bỏ qua 1 vì thiếu R5. Không cộng lượt chạy lại.

**BLOCKED.** Chỉ có GLB trung lập M6, SHA-256 bắt đầu 4b69ae95, khác R5 0fab4225 trong package. Chưa kiểm Product R5 OFF/ON xuyên Viewer, Agent, Admin, Visitor và report. Không có model và cổng được duyệt, chưa đo model, cold/warm, bộ nhớ hoặc voice và thiết bị thật. [Giới hạn tài liệu mẫu](../m7/THESIS-AND-DEMO.md#demo-review-240087f).

PostgreSQL disposable đã kiểm guard đạt 111, bỏ qua 5, lỗi 0. Ngoài 14 test đã nêu, nhóm còn lại đạt 97 (gồm Guest trung lập và native backup/restore). Năm lượt bỏ qua phụ thuộc R5 trong test_agents, test_guest_preview, test_p507, test_product_visitor và test_room_packages. Cảnh báo Starlette về TestClient dùng httpx. Xem trạng thái CI và SHA merge tạm ở [Draft #52](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/52/checks).

#### Kiểm lại mốc e093009 và đối chiếu bản thảo

Chạy lại trên `e0930093eb7c8e0b2b89c3da2322df1f5519dd18` với dist chẩn đoán và PostgreSQL disposable. Nhóm test_vertical_slice_postgres, test_visitor_postgres và test_agents đạt 16, bỏ qua test_agent_r5_isolation vì thiếu bundle R5. AgentPanel đạt. [CI Application](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52228923898) thuộc mốc này. Không cộng lượt lặp vào tổng phía trên.

Sau khi nhận đủ ba tài liệu, đã kiểm [nguồn tham khảo cách trình bày](../m7/THESIS-DRAFT.md#đối-chiếu-ba-tài-liệu-mẫu) và [chiều truy ngược](../m7/THESIS-DRAFT.md#427-kiểm-tra-ngược-từ-màn-hình-đến-mục-tiêu). TC-18 theo DIA-46, TC-19 đối chiếu hồ sơ và lịch sử ở DIA-40, TC-20 kiểm quyền và ranh giới phiên. Các thao tác minh họa trong [kịch bản](../m7/THESIS-AND-DEMO.md#đối-chiếu-khi-bảo-vệ) chưa phải bằng chứng Product R5.

### TC-18 và TC-20 · oracle cho Nói trực tiếp

- Mở bảng, chưa đồng ý, nhận dạng tạm, lỗi quyền, hết giờ, hủy, thu gọn, đổi vai hoặc rời phiên trước khi kết thúc đều không gửi bản chép. Callback cũ không được tác động lên lượt mới. Chế độ sửa phải chờ Gửi.
- Đúng một POST cho câu nói đã chốt khi kết thúc. Không có audio, mặc định không ghi chỉ số. Kiểm phụ đề, nguồn, phát giọng Việt cục bộ nếu có, ngắt lời, không tự thu lại. Lệnh nhìn hoặc hỏi tiếp chỉ tác động sau xác nhận đúng đích, không sinh POST.
- Điều hòa 01 bị loại khi nói né, đừng đề xuất hoặc không dùng, kể cả sau đổi trạng thái. Không suy diễn chuyển quản trị thành mở hồ sơ thiết bị.
- Tách kiểm thử giả lập khỏi thử mic, loa, quyền hệ điều hành, góc nhìn R5 và XR thật. Đo từ cuối lời tới bản chép, HTTP và bắt đầu đọc khi có mốc. Ghi riêng lỗi nhận dạng, số lần thử và thiết bị, không dùng thời gian sự kiện thay độ trễ âm thanh thực.

#### Kiểm tra trên Windows · mã f2b0f18

Đặc tả b26b684 đi trước mã. Trong vùng thử tạm đã đối chiếu các tệp thay đổi với nhánh 77db857, chạy 171 kiểm thử API nhóm agent ngoại trừ test_agents.py, Ruff trên ba tệp Python thay đổi, TypeScript và 88 kiểm thử web đều đạt. Cấu hình API_PYTHON và dữ liệu layout đề xuất là điều kiện để chạy đủ hai ca ghế. Không dùng kết quả đó thay kiểm R5.

Chrome headless, 390 × 844, chạy các khẳng định trong agent-panel-browser.mjs với React và CSS thật, thay máy chủ Vite bằng trang fixture do Playwright cấp từ mã TypeScript đã biên dịch trong bộ nhớ vì môi trường chặn truy cập thư mục cha. API, nhận dạng và giọng đọc giả lập. Đạt kiểm chờ bản chép cuối, đúng một yêu cầu không ghi chỉ số, ngắt tiếng cũ, xác nhận hướng nhìn và đổi vai, từ chối đích cũ, quá hạn, lỗi quyền, hủy, đổi phiên và sửa trước khi gửi. Kiểm đếm lời gọi hướng nhìn ở fixture, chưa đo camera trong cảnh thật. Chạy chuẩn từ apps/web bằng `node tests/agent-panel-browser.mjs` khi có Chromium và quyền mở cổng.

PARTIAL cho UC-22 toàn tuyến. Chưa đo mic, loa, độ chính xác tiếng Việt, XR, mô hình có trọng số hay Product R5 bật/tắt. Kết quả trên không bổ sung mẫu đánh giá độc lập và không nâng trạng thái KPI.

### TC-18 đến TC-20 · kiểm tra tiếp nối và dự phòng

- Mặc định không thay đổi câu hỏi. Khi đồng ý, thử câu nối tiếp bằng mic và chữ, xác minh ID công khai, phiên bản, thời hạn và nội dung yêu cầu mới. Không dùng lại kết quả trạng thái cũ. Câu phủ định, câu viết, tên cụ thể và câu ghép giữ nguyên.
- Sau Quên, hủy, quá năm phút, đổi vai hoặc phiên, không được dùng lại ngữ cảnh. Lệnh nhìn và chuyển vai hết hiệu lực cùng đích. Phân biệt các lượt có quyền ghi, đã ghi, thành công, dự phòng và phiên bản hồ sơ khi tính thời gian.
- Tiêm timeout và JSON hỏng vào bộ phân tích. So bí danh, đích, nguồn và kết quả với luật. Giữ lỗi provider ở phản hồi dù luật trả lời được. Tách điểm quan sát ở mức hàm khỏi HTTP, thiết bị và tập đánh giá độc lập.

#### Kết quả thử nối tiếp trên mã 2eb8cc5

Đặc tả 5a1a5f5 có trước mã. TypeScript, 90 kiểm thử web và 172 kiểm thử Python nhóm agent không cần PostgreSQL đạt. Ruff đạt sau khi sắp lại import. Trên Chrome headless, chạy các khẳng định agent-panel-browser.mjs trên fixture React qua Playwright, thay máy chủ Vite bằng trang nội bộ. Kiểm được gửi sau khi chốt giọng nói, hủy, phản hồi muộn, chuyển vai, nhớ đích sau đồng ý, Quên và hết hạn. Âm thanh và API được mô phỏng.

Đối chiếu riêng SHA-256 của manifest và GLB với gói P507, tải GLB bằng GLTFLoader và vẽ một khung hình WebGL trên Chrome headless. Khi hướng camera kiểm thử tới tâm hộp bao AC-02, tọa độ chuẩn hóa nằm ở tâm ảnh. Phép kiểm riêng này không xác nhận thao tác Viewer toàn tuyến, FPS, XR, độ chính xác hình học hay giao tiếp mic và loa.

Đánh giá ngoài tập phát triển, giới hạn ở 30 ca mức hàm và hai ca văn bản phiên âm trong bộ đóng băng 80 ca. Dùng trạng thái công khai được cung cấp, chạy answer_turn trước khi đối chiếu oracle. Đúng status 20/32, đúng điều kiện đích 19/32, có nội dung trả lời và nguồn 32/32, giao ba phép kiểm 17/32. Phép kiểm đích yêu cầu đích thuộc danh sách cho phép hoặc rỗng nếu danh sách rỗng và không thuộc danh sách cấm. Đây là phép sàng lọc nghiêm ngặt, chưa kiểm đúng nghĩa, không thay cho chấm chính thức. 48 ca thuộc các lớp khác chưa được chấm trong phép thử này. Giữ riêng dữ liệu và oracle. Không suy điểm KPI hoặc hiệu quả model từ kết quả trên.

### TC-18 đến TC-20 · P507 sau f186559

Chốt trước triển khai. Kiểm phát hành và giới hạn bộ nhớ, cách ly phiên, hủy lặp, hết hạn, xác nhận nhìn rồi chuyển vai, từ chối phát lại, thay đổi trạng thái và thu hồi quyền. Đối chiếu các bước có nguồn với vai thực thi thật trong planner và resolver. Kiểm không ghi số liệu khi chưa đồng ý và không nhân đôi phép đo khi xác nhận. Kiểm cờ tắt và tương thích client cũ.

Browser kiểm mic giả, câu tiếp nối, quyền, lỗi 409, không dùng kết quả trễ, nhớ chế độ và xóa. Admin kiểm lọc, danh sách rỗng, đổi hồ sơ có bản nháp, lưu, lỗi và bố cục hẹp. Không coi giả lập là bằng chứng loa, thiết bị, LLM có trọng số hay nghiệm thu KPI. Không tối ưu trực tiếp theo oracle giữ kín.

#### Đối chứng cục bộ cho 8e4ffce

Sau đặc tả 9179075, chạy 182 ca Python test_agent*.py trừ test_agents.py cần PostgreSQL, Ruff app và tests, TypeScript và 92 ca web. Đạt ở môi trường Windows tách biệt. Chrome 390 × 844 nạp agent-panel-fixture.tsx đã biên dịch trực tiếp, chặn các tuyến API bằng fixture. Đạt nhận dạng và phát tiếng giả lập, hủy và phản hồi muộn, xác nhận nhìn rồi chuyển vai, từ chối khi máy chủ trả 409, quên chế độ nhập, tìm không dấu, bộ lọc rỗng, khóa nháp, giữ nháp khi lưu lỗi và tải lại sau lưu thành công. Mã kiểm tra trình duyệt nằm trong agent-panel-browser.mjs.

Thử riêng R5 Compact trên Chrome với WebGL. Kiểm kích thước và SHA-256 của manifest và GLB theo p507-r5-room-package.json. GLTFLoader dựng 113004 tam giác với 213 lệnh vẽ trong khung thử 540 × 350. Tâm hộp bao P507_CEILING_P507_AC_02_ASSEMBLY sau khi hướng camera có tọa độ chiếu x và y sai lệch dưới 0,001 so với tâm. Không đo che khuất hoặc FPS. Cảnh và bảng hội thoại được kiểm riêng. Chưa xác nhận Product toàn tuyến với R5, mic, loa, model và thiết bị XR vật lý.

#### Kiểm tra trong Viewer R5 và yêu cầu hiển thị sau xác nhận

Bản build p507-local ở 8e4ffce dùng R5 thật với các tuyến phản hồi Agent giả lập trong Chrome. Đã nhận lần lượt look và handoff cho AC-02, đổi vai thành công. Ở 1440 × 900, bảng còn che một phần điều hòa. Ở 390 × 844 cần tách vùng điều khiển di chuyển khỏi bảng. Bổ sung kiểm tra sau khi xác nhận nhìn, tâm cảnh phải thoáng và khách vẫn có thể chuyển vai bằng giọng nói hoặc nút. Giữ ca 409 không đổi hướng.

Sau đặc tả c90d341, bản d64ef69 đạt kiểm tra Chrome với Viewer p507-local, API Agent giả lập và GLB R5 đúng hash. Thanh hội thoại sau look nằm phía trên tâm khung ở 1440 × 900 và 390 × 844. Handoff mở đúng AC-02. Khung 390 px không tràn ngang, đáy bảng nằm trên vùng nút di chuyển. Ca nói tiếp sau khi thu gọn dùng nhận dạng giả lập trong agent-panel-browser.mjs. Chưa đo nhận dạng giọng thật hoặc kiểm tra bằng kính.

#### TC-18–20 · phép đo bước và tuổi thọ phiên Product

Từ 5dd09be, cố định đối chứng trước khi sửa. Kiểm hành trình phòng → giảng viên có hai vai, đề xuất thiết bị ghi đúng phiên bản, resolve/handoff chỉ tính cho vai tiếp nhận. Không phân bổ thời gian tải chung. Kiểm số đo hữu hạn, không âm, nhóm theo phiên bản, bỏ mẫu thiếu dữ liệu hoặc chưa đồng ý. Kiểm bảng Viewer trên màn hình hẹp, thu gọn và đổi phiên. Kiểm PostgreSQL với lượt ghé hợp lệ, xác nhận nhìn, kết thúc phiên, thử chuyển vai và hỏi lại. Yêu cầu đúng một lần ghi cho câu hỏi đã được đồng ý, từ chối xác nhận sau khi kết thúc và không phát hành khóa mới khi phiên đã hết hạn.

Ca hồi quy qua answer_turn phải đi đến đúng hai bước knowledge của P507-ROOM và visit của P507-LECTURER cho câu gợi ý giới thiệu phòng rồi gặp giảng viên. Kiểm thêm khi thiếu hồ sơ đích, có phủ định và khi yêu cầu thứ ba xuất hiện.

#### Đối chứng tại d7c05b2

Đặc tả f7493e8 và 18d1913. Tái hiện qua answer_turn việc tách câu khiến hai bước giới thiệu phòng và gặp giảng viên cùng đi qua Guide. Sau sửa, bước đầu lấy tri thức phòng, bước sau dùng hồ sơ giảng viên và vẫn hiển thị đề nghị hỏi tiếp. Bổ sung kiểm tra từ chối phát hành đề xuất Product khi không ghi được lượt đo, kể cả trường hợp hết phiên.

Trên Windows, 187 kiểm thử ở nhóm test_agent_*.py không dùng PostgreSQL và 93 kiểm thử web đạt. Ruff, TypeScript, hai bản build p507-local với VITE_AIRC_AGENTS bằng 1 và 0, kiểm tra repository và khoảng trắng đạt. Chrome 390 × 844 dùng bản biên dịch trực tiếp của fixture, phản hồi giả lập có một bước 0,125 ms hiển thị 125,0 µs. Đã kiểm thu hồi đề xuất khi bỏ chọn đo, thu gọn, đổi phiên và không tràn ngang. Giá trị này chỉ kiểm đơn vị hiển thị. Windows không khởi tạo được PostgreSQL tạm trong môi trường giới hạn quyền. Xem job API trên SHA của PR cho phép thử tích hợp. Không suy ra kết quả thiết bị thật, chất lượng LLM hay KPI từ các phép thử này.

#### TC-18–20 · tích hợp sau 42e1928

Kiểm trên Chrome với FastAPI và PostgreSQL tạm qua loopback. Dùng danh mục kiểm thử trùng 150 mã của P507, cộng phòng, Guide, giảng viên. Không thay thế tệp chuẩn, không gán nhãn đạt GLB nếu chỉ dựng registry. Kiểm hỏi theo vai, nhiều đích, làm rõ không sinh hành động, xác nhận nhìn và chuyển, thu hồi đích hoặc đổi trạng thái, từ chối khóa cũ. Kiểm người quản trị đọc số đo sau đồng ý và xem trạng thái sau cập nhật. Không để test dựa vào mật khẩu cố định hay bản ghi thật.

Kiểm hồi quy bằng Chrome khi bật và tắt Agent, màn hình hẹp và rộng, điều hướng quản trị, lọc tiếng Việt, lựa chọn theo mã, từ chối hoặc tắt mic, lỗi API, thu hồi đồng ý và xuất báo cáo. Đối chiếu riêng bản build với GLB R5 đúng hash. Tách các mức kiểm bằng hàm, trình duyệt với phản hồi mô phỏng, PostgreSQL thật và thiết bị vật lý.

#### TC-18 · mở bảng hỏi từ thẻ thông tin

Tại 390 × 844, mở liên kết có `?obj=P507-AC-01`, đối chiếu đúng 150 mã và cuộn xuống thẻ thiết bị. Nhấn “Hỏi về” và kiểm tiêu điểm bàn phím, mã hội thoại, vị trí bảng so với tiêu đề và việc không gửi câu hỏi. Lặp lại ở 1440 × 900. Trong fixture, đặt vùng hỏi ra ngoài màn hình, phát `agent-select` và kiểm bảng quay vào khung nhìn. Không hiện hành động hỏi từ thẻ nếu Catalog chưa xác thực.

#### Đối chứng P507 ngày 29-12-2026

Đặc tả d8fa2c3, triển khai e723bc3, bổ sung tiêu chí màn hình hẹp 97bfcd2 và sửa tại 211a58d. Các kết quả dưới đây tách theo môi trường.

| TC | Thao tác và kết quả quan sát | Giới hạn |
| --- | --- | --- |
| TC-18–20 | [CI tại e723bc3](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52346165130/job/161901720519) chạy `test_p507_agent_chrome_product` với Chrome, Vite, FastAPI và PostgreSQL tạm. Hỏi chung về điều hòa trả hai lựa chọn, chưa có khóa thao tác. Chọn mã điền vào ô soạn. Một yêu cầu có đồng ý tạo một bản ghi. Sau khi quản trị đổi AC-01 sang bảo trì, xác nhận cũ nhận 409, khách vẫn ở Guide. Lượt sau đọc trạng thái mới. Giới thiệu phòng rồi gặp giảng viên tạo hai bước đúng vai. Bỏ đồng ý không tăng số đo. | Dùng bảng hội thoại thật trong trang thử và danh mục synthetic với 150 UUID từ gói đã ghim, không dựng GLB trên CI. |
| TC-02/03/18 | Chrome trên Windows, 390 × 844 và 1440 × 900, kiểm SHA-256 của manifest và GLB R5. Khi bật Agent, có 153 hồ sơ, nhìn và chuyển vai sau xác nhận. Từ thẻ AC-01, ô nhập trên màn hình hẹp từng nằm dưới tiêu đề. Sau sửa, mép trên ô nhập ở khoảng 513 px thay vì 43 px. Khi tắt, cảnh vẫn hiển thị và không có yêu cầu Agent. | Bản build p507-local dùng phản hồi HTTP mô phỏng, gồm ánh xạ R5 ở ca mở từ thẻ. Không dùng làm số đo FPS. |
| TC-19/20 | Bề rộng 360, 390, 768, 920, 1280 và 1440 px. Kiểm trang chủ, tìm phòng không dấu, đăng nhập, danh sách Agent, sắp xếp theo lượt và P95, lọc lỗi. JSON đúng thứ tự lọc, không có trường knowledge. Trên màn hình hẹp chuyển sang mục phiên bằng danh sách chọn. | Hồ sơ, quyền đăng nhập và chỉ số dựng cho phép thử. Không dùng bộ số này để xếp hạng thiết bị. |

**Đo hàm theo vai.** Dùng danh mục `build_catalog` của test_agent_journey, tạo công cụ mới bằng `tools_for` cho từng lượt, gọi `answer_turn` với `plan=True` và câu “Giới thiệu”. Xáo trộn danh sách mã ban đầu đã sắp xếp bằng Random(507) mỗi vòng. Sau một vòng làm nóng, 30 vòng × 153 hồ sơ có 4.590/4.590 bước đúng mã và phiên bản thực thi. Trên Windows, trung vị của `execution_ms` quy đổi là 17,0 µs, P95 theo hạng gần nhất là 30,6 µs. Đây là thời gian xử lý bước riêng trong bộ nhớ. Phép đo không gồm PostgreSQL, mạng, suy luận mô hình, âm thanh hay hiển thị. Một câu lặp lại không đánh giá độ đúng ngữ nghĩa.

Để tái lập phần tích hợp, xem [D09](../deployment/D09-OPERATIONS.md#kiểm-chứng-bổ-sung-p507). Còn thiếu một lượt Product kết hợp toàn bộ GLB và PostgreSQL trong cùng môi trường, thử giọng và kính thật, cùng đánh giá độc lập trên SHA bàn giao.

#### Đối chứng mở rộng từ 87fb3d2

TC-02/03/18–20 kiểm tìm vật từ trang đầu, kết quả rỗng, liên kết AC-02, điều hướng bàn phím và đường soạn nhanh không tự gửi. Kiểm 150 liên kết, nhánh tắt Agent và màn hình 390 × 844, 1440 × 900. Admin kiểm danh sách có số đo, không có mẫu, lọc lỗi, khóa sửa và tính nhất quán với tệp xuất. Chạy riêng Chrome với PostgreSQL và Product đầy đủ khi có môi trường gói riêng.

Cố định bộ câu hỏi phát triển cho vị trí, tri thức, trạng thái, câu mơ hồ, phủ định và phạm vi. Giữ cùng thư mục, thiết bị, mã, điều kiện và đáp án ở mỗi lần chạy. Lấy một lượt làm nóng, đo nhiều lượt bằng perf_counter. Chấm đúng nếu đồng thời đúng trạng thái, đích và nội dung bắt buộc. Ghi P50 và P95 theo hạng gần nhất bằng mili giây. Không gắn kết quả bộ phát triển cho người dùng độc lập. So sánh ngôn ngữ không dùng dữ liệu đầu ra để tự đặt đáp án. Đối chiếu thêm 150 mã và 153 hồ sơ, tách thời gian xử lý trong bộ nhớ khỏi thời gian tải cảnh. Duy trì phép thử âm tính khi máy chủ mô hình lỗi. Giữ các ca chưa đạt trong báo cáo.

#### TC-18 · xác nhận khả năng chuyển sang cách diễn đạt khác

Sau khi cố định luật và tập học, dùng thêm danh sách HOLDOUT 24 câu do cùng người triển khai soạn. Không dùng kết quả của danh sách này để điều chỉnh luật hoặc trọng số. Kiểm bộ phân loại được chọn trong API thử, không gọi mạng, giữ nguyên quyền và không ghi khi chưa có đồng ý. Từ chối cấu hình model tích hợp kèm cổng. So sánh riêng tập phát triển với tập diễn đạt lại, không gộp thành tỷ lệ sử dụng thực tế.

#### Đối chứng P507 tại 5cc93f3

Trên Windows, 189 kiểm thử Agent không cần PostgreSQL và 96 kiểm thử web đạt. Trình duyệt mở đúng hồ sơ từ cả 150 thẻ trong mô hình R5 với HTTP mô phỏng tại 390 × 844. Kiểm thử không còn mẫu P95, lọc, chọn dòng và chuyển tiêu điểm đạt. Phát hiện một lỗi ở Tổng quan khi trả lời Visitor M4 chứa tên cấu hình dài không có khoảng trắng. Ở 390 px, tài liệu rộng 461 px. Ở 360 px, tài liệu rộng 446 px. Đối chiếu cả scrollWidth và phần tử con sau sửa, vì tọa độ ngoài của thẻ vẫn nằm trong màn hình.

Tái lập bằng lệnh ở [D09](../deployment/D09-OPERATIONS.md#hồ-sơ-chạy-đối-chứng-ngôn-ngữ). Đường đọc P507 cơ bản trước mở rộng đạt 10/24 câu phát triển. Trên phiên bản 5cc93f3, cùng máy Windows và danh mục mô phỏng, một lượt làm nóng và ba lượt đo cho từng câu. Lấy trạng thái, đích và đoạn nội dung bắt buộc ở lần đo thứ nhất. Thời gian gồm phân loại khi có, định tuyến và trả lời trong bộ nhớ. Kết quả cho mỗi chế độ gồm 72 mẫu thời gian trên mỗi tập.

| Tập | Chế độ | Đúng | P50 (ms) | P95 (ms) | Mã câu sai theo thứ tự trong tập |
| --- | --- | --- | --- | --- | --- |
| Phát triển | Luật | 18/24 | 0,744 | 0,969 | 5, 6, 7, 8, 16, 17 |
| Phát triển | Luật và phân loại từ | 24/24 | 0,926 | 1,501 | Không có |
| Diễn đạt lại | Luật | 18/24 | 0,412 | 0,792 | 2, 3, 10, 11, 14, 15 |
| Diễn đạt lại | Luật và phân loại từ | 22/24 | 0,695 | 1,665 | 2, 10 |

Chưa chạy model sinh văn bản. Không đưa lượt thất bại hay lời từ chối vào số đo LLM. Giữ nguyên HOLDOUT sau lần đánh giá đầu. Cần tập độc lập có nhiều loại vật và người hỏi hơn để kiểm tra giá trị thực tế.

Tại 5cc93f3, [job API](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52497862632/job/162411946222) xác nhận test_p507_agent_chrome_product chạy với nhãn Phân loại từ và câu hỏi ngầm định về AC-01. CI có 274 ca API không cần PostgreSQL, 110 ca PostgreSQL, một ca Guest riêng và 96 ca web đạt. Sáu ca bỏ qua do thiếu điều kiện gói riêng hoặc pg-dump/restore. Tại a43e345, nội dung không tràn ngang ở 360, 390, 768, 920 và 1280 px. Thử tìm không dấu, kết quả rỗng, đi tới thẻ AC-02, làm rõ, xác nhận nhìn và chuyển vai trên GLB ở 390 × 844 và 1280 × 800 với phản hồi mô phỏng. Kiểm JSON và CSV cùng 101 hàng sau lọc lỗi trên 6 cỡ màn hình. Giá trị fixture không phải chỉ số thực địa.

### P507 · Kế hoạch xác minh PostgreSQL, LLM và giọng nói

1. Kiểm tra danh tính PostgreSQL 18, migration, mapping R5 và hồ sơ Guide đang công bố. Chạy câu hỏi đọc không ghi chỉ số qua proxy trước khi báo demo sẵn sàng. Dừng an toàn khi sai danh tính. Bảo toàn hồ sơ đã sửa và phiên riêng.
2. Từ Chrome, giả lập đầu vào vi-VN “AC 01 giờ ổn chứ?” và giọng đọc cục bộ, qua Vite và FastAPI thật tới PostgreSQL. Kiểm tra đường xử lý, câu trả lời, không thêm chỉ số, rồi kiểm tra làm rõ, đổi trạng thái và xác nhận cũ. Phân biệt trình duyệt với fixture và GLB riêng.
3. Kiểm trường hợp bộ phân tích sai, quá hạn, thiếu model, không khớp đích, câu từ chối và lời gọi bị bỏ qua. Phép thử trọng số tách riêng, dùng dữ liệu tổng hợp. Chỉ đạt khi câu ngầm định có analysis_path=llm và nội dung đúng. Không tính fallback là LLM.
4. Kiểm tra lựa chọn local, hủy và sự kiện trễ, thiếu gói vi-VN, đồng ý mới sau đổi chế độ, thử loa trước khi hỏi. Micro và loa thật phải kiểm trên máy người dùng. Giữ nguyên 13 KPI.
5. Biến P507_TEST_OLLAMA=1 chỉ dành cho phép thử loopback của Chrome với qwen2.5:0.5b đã nạp. Thử trên runner tách biệt nếu có quyền chạy tác vụ CI với Ollama. Không dùng secret, GLB riêng hoặc dữ liệu khách. Không tự tải model trong pytest.

Bổ sung trường hợp kiểm tra mã điều hòa từ bản chép chữ và số, không nhập nhằng 01 với 12 hoặc 001. Kiểm tra bộ mở sau khi giải nén bằng cách đối chiếu tệp khóa, kiểm tra manifest và chạy bản dựng với cờ Agent được bật. Ghi riêng ca không thể mở kết nối nền tảng.

Kết quả ngày 29/12/2026. Ở 3b4c5e4, ca Chrome hỏi AC 01 rồi kiểm câu trả lời đọc, trạng thái thay đổi và PostgreSQL đạt với chế độ words. Lượt CI này có lỗi quá hạn riêng khi chờ info_close trong kiểm tra phiên hai tab. Phải chạy lại nguyên ca. Bố trí phép thử Ollama riêng trước nhóm PostgreSQL tổng thể để ghi nhận kết quả độc lập. Trong kiểm tra Windows, GLB R5 đúng checksum và đủ 150 liên kết. Chrome ở 390 × 844 và 1440 × 900 nhận bản chép mô phỏng, đổi “A C không một” thành “AC 01”, chờ đúng nội dung chuyển cho bộ phát tiếng nói. Kiểm tra này giả lập HTTP và âm thanh. Môi trường bị chặn kết nối loopback nên chưa xác nhận R5 riêng chạy cùng PostgreSQL tại Windows.

Tại 34aa200, Docker đã tải ảnh nhưng bước đọc phiên bản nhận lỗi 56 trước khi tải trọng số. Đây là lỗi sẵn sàng dịch vụ. Kiểm thử hồi quy phải phân biệt phản hồi trước và sau hạn trong cấu hình Ollama riêng, kiểm tra đầu ra thật bằng câu hỏi đi qua Chrome. Không ghi nhận kết quả LLM nếu chỉ chạy bước nạp trước. Bản ZIP giải nén đã qua nạp API, kiểm manifest, đối chiếu 150 mã, TypeScript và dựng Vite bằng tài nguyên cục bộ.

Kiểm tra hồi quy bộ chọn đoạn cũ. Tại 8e50d7f, 8 ca test_local_selection phát hiện đối số timeout đổi kiểu, dù giá trị tương đương. Giữ nguyên timeout=1.0 cho đường cũ, dùng cấu hình HTTPX riêng chỉ khi phân tích bằng cấu hình Qwen nêu trên. Giữ nguyên bộ kiểm thử.

### Đối chứng thoại và mô hình trên PostgreSQL tại 5a90656

[Nhật ký API và cơ sở dữ liệu](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52523327702/job/162498036950) · [Web](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52523327702/job/162498037403). CI 5/5, gồm 281 ca API ngoài PostgreSQL, 110 ca PostgreSQL, một ca Guest và 96 ca web. Có 6 ca bỏ qua, gồm 5 phụ thuộc vào gói R5 riêng và một ca sao lưu, phục hồi bằng công cụ PostgreSQL. Ca info_close với hai tab đã đạt khi chạy lại nguyên kịch bản.

Chạy riêng test_p507_agent_chrome_product với P507_TEST_OLLAMA=1, PostgreSQL 18.7, Ollama 0.40.16, qwen2.5:0.5b có mã a8b0c5157701, 397 MB. Xác nhận analysis_path=llm cho câu AC 01 từ bản chép vi-VN mô phỏng, đối chiếu câu trả lời với văn bản phát âm, xác nhận 153 hồ sơ, yêu cầu làm rõ, đổi trạng thái, từ chối đề xuất cũ, bàn giao và chỉ một lượt đã đồng ý được ghi. Lượt chạy trong nhóm PostgreSQL mặc định kiểm analysis_path=words. Không cộng ca chạy riêng vào số lượng ca duy nhất. Tổng thời gian chạy pytest không phải độ trễ suy luận.

Bản mở nhanh giải nén từ mã 5a90656 đã nạp API, đối chiếu manifest và dựng lại client với cờ Agent. Đã kiểm luồng giao diện và phát âm mô phỏng với GLB tại 390 × 844 và 1440 × 900. Windows ngăn kết nối loopback trong phiên kiểm tra. Chưa đánh giá thiết bị vật lý hoặc người dùng.

### So sánh mô hình cục bộ trên hai tập câu đã cố định

Chạy lại test_comparison cùng bộ CASES và HOLDOUT của 5a90656, không chỉnh câu, đáp án hay ngưỡng khi biết kết quả. Trong bước kiểm tra Ollama của PR #52, sau ca Chrome, chỉ cấp AIRC_RUN_APPROVED_ANALYZER=1, AGENT_SEMANTIC_ENABLED=1, AGENT_LOCAL_PORT=11434 và AGENT_LOCAL_MODEL=qwen2.5:0.5b cho tiến trình so sánh. Duy trì ngân sách cho mỗi lần gọi. Ba cấu hình là luật, luật kết hợp phân loại từ và luật kết hợp gợi ý có kiểm soát của mô hình. Phép so sánh không thêm bộ phân loại dự phòng vào nhánh mô hình khi suy luận lỗi.

Mỗi tập có 24 câu. Sau vòng làm nóng, lấy kết quả đúng, mã câu sai, số lần gọi, áp dụng và từ chối ở vòng đo đầu. P50 và P95 lấy trên ba vòng đo, gồm các câu bỏ qua bộ phân tích. Đo hàm giải quyết lượt hỏi với danh mục trong bộ nhớ và tiến trình mô hình riêng, không tính âm thanh, trình duyệt hay PostgreSQL. Phân biệt phép đo này với ca tích hợp. Kết quả theo SHA được ghi trong nhật ký Application validation và [bản tổng hợp PR 52](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/52). Đây là so sánh nội bộ, chưa có người dùng độc lập.

Tại Windows, Chrome trong hồ sơ kiểm thử phát hiện Microsoft An (vi-VN) và nhận start, end khi trình R5 chuyển câu trả lời sang tổng hợp tiếng nói cục bộ ở mức âm lượng 0. Kiểm tra này dùng đầu vào và HTTP mô phỏng, không đo loa hoặc chất lượng phát âm. SpeechRecognition.available báo downloadable với vi-VN. Kiểm thử thêm bước cài tự nguyện bằng bộ giả lập, giữ micro đóng khi thiếu gói và xác nhận không tự chuyển sang dịch vụ bên ngoài. Kiểm trường hợp trình duyệt thiếu API quản lý gói.

[Đo tại 1c623b4](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52532527786/job/162529498422). Đúng trên tập phát triển, tập diễn đạt lại và P95 tập diễn đạt lại lần lượt là 18/24, 18/24, 0,921 ms cho luật, 24/24, 22/24, 1,211 ms cho bộ phân loại từ và 22/24, 21/24, 432,284 ms cho Qwen. Mô hình được gọi 6 và 4 lần trong vòng chấm hai tập, áp dụng 4 và 3 lần. Kết quả phụ thuộc runner, không được dùng làm số đo âm thanh hay HTTP toàn tuyến. Kiểm tra riêng ở bc3352e trên R5 với Chrome nhận đúng trạng thái cần tải gói tiếng Việt, hiện lựa chọn cài đặt và giữ micro đóng. Không tải gói hoặc ghi âm thật trong phép kiểm.

Kiểm tra hồi quy đối với bản tải ZIP từ GitHub. Hai tệp khóa trên GitHub dùng LF, hai tệp tương ứng ở thư mục nguồn Windows dùng CRLF. Tạo bản thử tái lập với LF, xác nhận bộ mở chấp nhận cùng nội dung, vẫn từ chối khác phiên bản và không sửa dữ liệu gốc. Kiểm lại nhận dạng vi-VN ở giao diện hẹp và rộng.

## Hồi quy hiển thị và hội thoại P507 (30/12/2026)

| Ca | Thao tác | Kết quả cần quan sát |
| --- | --- | --- |
| UI-P507-01 | Mở hỏi đáp rộng và hẹp, cuộn cuối, quay lại đầu, soạn nhanh, mở nguồn, thu gọn và trở lại | Không tràn ngang, không chồng ô nhập, đầu phụ đề đọc được, phím Tab tới được nút dừng. Thử riêng bàn phím ảo thật. |
| UI-P507-02 | Đổi vai khi phát, thử nghe, tra cứu, phát, dùng chế độ giảm chuyển động, ẩn trang và vượt 7 m | Khép miệng khi dừng, góc xoay có giới hạn, không hẹn vẽ khi nghỉ. Kiểm hàm thuần và quan sát trên trình duyệt. |
| UI-P507-03 | Kiểm hình học hai vai, chụp cùng góc R5 trước và sau, chọn đầu và thân, kiểm bàn, bóng, trần | Mỗi vai ba mesh một vật liệu mỗi mesh, tọa độ hữu hạn và màu đỉnh đầy đủ. Xác minh trực quan riêng trên R5. Không suy ra FPS từ số mesh. |

Giữ các ca kiểm quyền micro, ghi chỉ số, hủy và xác nhận đích. Phân biệt kiểm thử tự động sử dụng sự kiện mô phỏng với thiết bị thật. Ghi phiên bản, nguyên nhân lỗi và cách khắc phục trong kết quả. Không dùng các ca trên để thay đánh giá người tham gia.

## Hồi quy quản trị P507 (30/12/2026)

- UI-P507-04. Dựng hai phiên. Phiên A sửa nội dung, phiên B thay nguồn và chuyển hồ sơ sang nội bộ. A nhận 409, xem bản B rồi giữ phần văn bản đã sửa. Đảm bảo không có PUT ngầm, không tự công khai lại, nguồn chưa sửa theo B, lần lưu chủ động tiếp theo gửi version của B. Thử thêm trường hợp không tìm được phiên bản mới, sai đối tượng và thay đổi liên tiếp. Không gộp với bằng chứng sử dụng đồng thời của người thật.
- UI-P507-05. Xuất chỉ số của hai hồ sơ có khóa khác thứ tự và thiếu trường. Kiểm tiêu đề, số 0, ô trống, mã có dấu phẩy, loại thông tin hội thoại khỏi bản xuất. Không kết luận chất lượng agent từ số lượt.

Để đưa UI-P507-01 và UI-P507-04 vào kiểm tra định kỳ, lệnh npm run test:browser trong apps/web chạy bộ kiểm thử trình duyệt hiện hành và agent-panel-browser.mjs. Dùng Chrome với API và tín hiệu tiếng nói mô phỏng. Cả hai phải đạt, không thay workflow hoặc hạ điều kiện kiểm tra. Xác nhận có các dòng PASS riêng trong nhật ký trước khi báo kết quả.

## VO-P507 · Thử nghiệm hội thoại và kiểm tra trước khi mở (30/12/2026)

| Ca | Thao tác và chuẩn đối chiếu |
| --- | --- |
| VO-P507-01 | Nhập câu thứ hai khi máy chủ chưa trả lời câu trước. Nhận kết quả rồi đối chiếu toàn văn bản nháp. Với nói trực tiếp, kiểm tra cả trường hợp bản chép trùng văn bản đang gõ. |
| VO-P507-02 | Hỏi giới thiệu phòng và gặp giảng viên. Hiển thị theo thứ tự Phòng, Giảng viên, bỏ vai không công bố. Soạn câu tiếp, kiểm tra không gửi hoặc xoay tự động. Xem đích rồi Mở lại mới kiểm tra vai hiện tại. Thử chuyển vai khi bảng thu gọn. |
| VO-P507-03 | Dùng trình duyệt và FastAPI với PostgreSQL riêng, thử hai chế độ words và Qwen. Xác nhận đường phân tích, đúng câu trả lời AC-01, thay trạng thái sang bảo trì, kiểm HTTP 409 khi chuyển vai. Chỉ phục hồi câu hỏi, đợi bấm gửi, không tự tạo thêm lượt đo. |
| VO-P507-04 | Phân biệt quyền bind cổng và kết nối 127.0.0.1. Thử thành công, bị từ chối hoặc timeout. Khi bị chặn phải dừng trước khi khởi động cơ sở dữ liệu. Không hạ cơ chế bảo vệ. |

Trên Windows kiểm checksum tài nguyên, chụp R5, thử giọng đọc cục bộ ở âm lượng 0 và trạng thái gói vi-VN. Khi không thể mở HTTP, dùng dữ liệu thử trong bộ kiểm tra hiển thị riêng. Không dùng ảnh đó để chứng minh đồng thời mô hình ngôn ngữ và PostgreSQL. Không phát tán GLB, câu hỏi cá nhân, mã xác nhận hoặc mật khẩu. Kiểm độc lập bằng người dùng thật, âm thanh vật lý và kính XR vẫn cần thiết.

Bổ sung UI-P507-03 tại 6e19c7e. So sánh ảnh sau khi chọn Hướng nhìn và Nhìn tới giảng viên. Kiểm tra đỉnh phần tay trong vùng bàn A05 (Z cục bộ từ 0,295 m, hai bên thân, phía trên đầu gối) ở cao độ ít nhất 0,900 m, có đủ cả hai bên, kiểm lại dây đeo trên ngực. Không coi kiểm tra đỉnh thay thế cho rà va chạm toàn cảnh.

Kiểm lại VO-P507-02 sau cd729d1. Soạn gợi ý về nghiên cứu, xác nhận ô câu hỏi được điền mà số yêu cầu hỏi và số lần đổi camera không tăng. Khi không có tọa độ đích, cả nhãn cũ và nhãn theo tên đều phải vắng mặt. Kiểm tra lại UI-P507-03 và độ liền mạch của dây thẻ ở cổ áo qua ảnh R5.

Giao thức chẩn đoán riêng tại 6c7fe70. Dùng startTiming("web", 120000) trong Viewer p507-local với evidence=1. Mở toàn màn hình 1440 × 900, gửi phím xoay trong lúc đo trên Chrome headless và ghi nhận renderer, khoảng khung hình, trạng thái complete hoặc interrupted. Chỉ báo nhịp của môi trường kiểm thử, không thay chuỗi P507-MOVE-v1 trên GPU. Tách khỏi phép đo 153 vai ở D08. Với mỗi vai, thực hiện một lượt làm nóng và 30 lượt “Giới thiệu”, kiểm vai thực thi và phiên bản, không gộp thời gian tạo bước vào độ trễ cảm nhận.

## Kết quả VO-P507 và hiển thị R5 · 30/12/2026

Bản 6c7fe70 kế thừa cd729d1. So khớp mã của các tệp giao diện sửa lần cuối, trình khởi động và ca trình duyệt với kho mã. Trên Windows chạy 102/102 kiểm thử web, build p507-local và Chrome với tệp P507_R5_PROPOSAL.glb, SHA-256 0fab4225ea5b965798a4c345b5f78f0ca80e6da70be7bcf6f254119c62663c92. Giữ nguyên mô hình gốc.

| Ca | Quan sát | Giới hạn |
| --- | --- | --- |
| VO-P507-01 | Phản hồi chậm và câu nói trùng văn bản đang gõ đều giữ được bản nháp. | Dùng sự kiện trình duyệt mô phỏng. |
| VO-P507-02 | Ở 390 × 844 và 1440 × 900, thấy hai vai, xem giảng viên, mở lại để kiểm tra hướng dẫn viên, sau đó chuyển vai đúng. Gợi ý chỉ soạn câu. Đã rà lại hai tay giảng viên trên bàn A05 và dây thẻ hướng dẫn viên. | Chrome nạp R5 thật và phản hồi HTTP thử. Lần đầu kiểm tra bộ chọn khi bảng đang thu gọn đã hết hạn. Kiểm lại sau thao tác Mở lại. |
| VO-P507-03 | [CI tại cd729d1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52690196450/job/163064872446) chạy Chrome với FastAPI, PostgreSQL 18.7 và Ollama Qwen2.5 0.5B. Kiểm thay trạng thái, từ chối đề xuất cũ, phục hồi câu hỏi và giữ số lượt đã ghi. | Danh mục mô phỏng thay cho GLB trên CI. Cả hai đầu âm thanh được mô phỏng. |
| VO-P507-04 | PostgreSQL 18.6 thử trên Windows, kết nối TCP bị từ chối với mã 10013. Đã dừng máy chủ thử. Bộ mở mới báo nguyên nhân trước khi tạo cơ sở dữ liệu. | Chưa chạy được toàn bộ chuỗi trên cùng máy. |

Chrome Windows tại 390 và 1440 px thấy Microsoft An. Khi âm lượng câu đọc bằng 0, nhận đủ sự kiện bắt đầu và kết thúc. Gói nhận dạng vi-VN báo downloadable. Micro bị khóa khi chọn nhận dạng trên máy và gói chưa sẵn sàng. Chưa có số đo sai từ hay xác nhận bằng tai.

Đo 153 vai trên danh mục thử trong bộ nhớ. 4.590 lượt tạo bước sau làm nóng, kiểm đúng vai và phiên bản cho câu “Giới thiệu”. Trung vị 51,5 µs và P95 252,9 µs. P95 của hướng dẫn viên, giảng viên, AC-01 và AC-02 lần lượt là 238,8, 120,6, 334,4 và 285,0 µs với 30 mẫu mỗi vai. Không đo đường truyền, truy vấn PostgreSQL, suy luận mô hình hoặc tổng hợp giọng nói.

Trên 6c7fe70, Chrome 159.0.8154.113 headless, ANGLE Direct3D 11 với NVIDIA GeForce RTX 3050 6 GB Laptop, bộ đệm 1440 × 900, cảnh R5 và dữ liệu thử. Xoay tại vị trí vào phòng bằng 133 lần nhấn phím, đảo hướng sau mỗi 24 lần. Đo 7.458 khoảng khung hình trong 120.001,3 ms, tương đương 62,15 khung hình/giây. Trung vị 14,3 ms, P95 27,7 ms và cực đại 210,3 ms. Bộ đo báo complete, không ghi nhận lỗi trang. Đây là nhịp vòng vẽ tại một vị trí trong một phòng, chưa chứng minh hiệu năng với tải ba phòng hoặc thiết bị XR.

## DEC-P507 · Tiêu chí thử bổ sung ngày 30/12/2026

| Mã | Điều kiện và thao tác | Kết quả cần quan sát |
| --- | --- | --- |
| DEC-P507-01 | So sánh AC-01 sẵn sàng với AC-02 ngoại tuyến, đảo thứ tự, thử bằng giọng mô phỏng | Trả đủ hai trạng thái, nguồn và vai đúng thứ tự, chỉ đề xuất AC-01. Đồng hạng không chọn đích. |
| DEC-P507-02 | Hỏi thay AC-02, thử máy gốc sẵn sàng và khi không có máy thay | Cùng loại, khác UUID, không khẳng định chất lượng tương đương. Không đề xuất nếu thiếu căn cứ. |
| DEC-P507-03 | Mã sai, khác phòng, khác loại, thiết bị ẩn, không có vị trí, yêu cầu điều khiển hoặc thêm mệnh đề | Không tạo đích. Kiểm tra giới hạn đọc và trạng thái dao động. |
| DEC-P507-04 | Thay đổi máy không được chọn sau khi nhận đề xuất, xác nhận qua Chrome và PostgreSQL | Từ chối 409, không chuyển vai. Không tăng bộ đếm khi khách không đồng ý. |
| DEC-P507-05 | Thử soạn nhanh, có bản nháp, gói đang tải, lỗi language-not-supported | Không tự gửi hay ghi đè, kiểm lại trạng thái tải, không tự cấp quyền thu. |
| DEC-P507-06 | Mở lại demo đang chạy, thử phản hồi không thành công | Đọc lại kết quả thăm dò, không báo LLM thành công dựa vào trạng thái cũ. Không ghi chỉ số. |

Các ca dùng dữ liệu tổng hợp và kỳ vọng định trước. Báo cáo riêng từng môi trường. Chưa dùng để kết luận độ chính xác trên người dùng độc lập.

### DEC-P507-07 · Kích thước vùng đọc

Tại 65b0eee, thử R5 với dữ liệu mô phỏng trên Chrome cho thấy bảng hội thoại phụ thuộc vào khung cảnh chỉ cao 52% màn hình. Ở 320 × 720, sau khi hiển thị câu hỏi, hai dòng trạng thái nằm ngoài vùng đọc ban đầu dù phép thử chiều ngang đạt. Gắn bảng vào vùng cảnh cao 320 px trong kiểm thử giao diện. Với hai cỡ màn hình dọc 320 × 720 và 390 × 844, đo vùng đọc cao ít nhất 270 px, nội dung phản hồi so sánh nằm trong vùng đọc, không tràn ngang, vẫn thu gọn được để xem cảnh. Kiểm tra hồi quy trên màn hình rộng. Phép thử kích thước trình duyệt không thay cho sử dụng điện thoại vật lý.

**Quan sát khi sửa bố cục sau 580e763.** Trên Chrome Windows chạy bản dựng p507-local, GLB và manifest đúng checksum, chuyển hướng HTTP sang dữ liệu thử. Chiều cao vùng cuộn lần lượt là 445 px ở 320 × 720, 467 px ở 390 × 844 và 364,42 px ở 1440 × 900. Phần trả lời so sánh nằm trọn trong vùng đọc, khoảng trống dưới dòng cuối lần lượt là 210,5 px, 232,5 px và 129,92 px. Thử soạn so sánh, tìm thiết bị thay thế rồi chọn Nhìn tới. Cả ba kích thước không tràn ngang và không ghi nhận lỗi trang. Kiểm thử này dùng câu trả lời tạo từ bộ lập kế hoạch với dữ liệu thử, không dùng kết nối PostgreSQL trên Windows.

### DEC-P507-08 · Phạm vi quyết định và chất lượng số đo ngày 31/12/2026

- Với hai máy lạnh, đối chiếu câu nêu họ thiết bị và câu nêu mã. Thêm máy thứ ba, thiếu vị trí, trùng UUID, thiếu thời điểm hoặc trạng thái dạng danh sách đều phải ngăn lựa chọn thiếu căn cứ. Kiểm cả phủ định và câu ghép.
- Đo riêng hướng dẫn viên, giảng viên và hai điều hòa trên dữ liệu mô phỏng. Kiểm trạng thái lượt, đích và nội dung. Tách lần làm nóng, báo mẫu, trung vị và P95 theo vai. Không dùng làm tập đánh giá độc lập.
- M6 chỉ đối chiếu sự kiện có số thứ tự nguyên hợp lệ và cùng dấu thời gian nhận. Không tính mã nghiên cứu hoặc tham chiếu đồng thuận chỉ gồm khoảng trắng. Giữ mọi lượt được giao trong mẫu số và báo riêng số thành công có đủ hồ sơ. Kết quả luôn là NOT_EVALUATED.

### DEC-P507-09 · Tiêu chí trước triển khai

1. Xác nhận so sánh khi ánh xạ máy gốc đổi, đích đổi, vai không có UUID và vật không liên quan đổi. Chỉ hai trường hợp đầu phải bị chặn do ánh xạ. Kiểm cả câu phủ định, nhiều đích và hỏi công dụng.
2. Thử trên từng hồ sơ bằng câu hỏi cố định với trạng thái, chủ thể, nguồn và đích khai báo trước. Báo riêng biến thể nhập chữ và phát âm mô phỏng. Hai câu lỗi số 2 và 10 đã lộ, đánh dấu là hồi quy khi điều chỉnh. Không gọi bộ này là đánh giá độc lập.
3. Kiểm trang chủ, phòng, Viewer và Admin ở màn hình hẹp và rộng. Thử xóa lọc, chuyển vai, hạn vé, ngăn micro ghi đè, giảm chuyển động, ngắt mạng, đăng nhập và phân biệt M4 với Product. Phân loại rõ fixture, CI và thiết bị thật.
4. Kiểm phiếu khảo sát thiếu quyền, nguồn, kích thước, phòng trùng, kiểm kê và danh sách rỗng. Công cụ chỉ báo dữ liệu cần bổ sung. Giữ riêng tham chiếu nội bộ.

### UC-18 · Kiểm tra phạm vi xuất

Với máy chủ thử, mở phiên Product, đổi ngày chưa áp dụng và kiểm cả CSV, JSON bị khóa. Khôi phục, áp dụng trạng thái đang mở, không được gửi yêu cầu xuất toàn bộ trong khi danh sách chỉ có một trạng thái. Bỏ lọc chủ động, thử khoảng UTC một và bảy ngày, kiểm hai đầu khoảng, đúng phòng, trang đầu và không còn chi tiết cũ. Phân biệt trạng thái rỗng, lỗi và dịch vụ tắt.
