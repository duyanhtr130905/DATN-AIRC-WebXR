# Chuẩn bị luận văn và demo M7

## Kịch bản trình diễn P507 trong năm phút

1. **0–1 phút.** Mở phòng P507, nói rõ dữ liệu mô phỏng. Tìm điều hòa, chọn hàng rồi dùng chức năng hướng nhìn. Người xem kiểm tra camera giữ nguyên vị trí.
2. **1–2 phút.** Hỏi hướng dẫn viên “So sánh hai máy lạnh, máy nào dùng được?”. Đọc mã, phiên bản và thời điểm của cả hai bản ghi. Với dữ liệu ban đầu, AC-01 sẵn sàng và AC-02 ngoại tuyến.
3. **2–3 phút.** Hỏi “Máy nào thay thế AC 02?”. Trong cơ sở dữ liệu thử, đổi trạng thái trước khi xác nhận. Kiểm tra hệ thống từ chối hướng nhìn cũ. Nếu không có micro, ghi rõ thao tác nhập chữ.
4. **3–4 phút.** Chuyển sang giảng viên, hỏi lĩnh vực nghiên cứu, rồi quay về hướng dẫn viên. Phân biệt vai mô phỏng với thông tin của người thật.
5. **4–5 phút.** Với phiên Product đã đồng thuận, đối chiếu mã phiên trong Admin, xem báo cáo và xuất CSV. Giải thích cột P95 theo vai và giới hạn của phép đo trong bộ nhớ. Kết thúc phiên.

Chỉ công bố kết quả đã quan sát. Khi dịch vụ không sẵn sàng, dùng số liệu Chương 4 và ghi nhận phần demo chưa chạy.

[Bản thảo bốn chương, kết luận, đối chiếu 13 KPI và phụ lục](THESIS-DRAFT.md) đã có kết quả kỹ thuật ban đầu. Bảng sau dùng để chuẩn bị đánh giá và demo. Cần bổ sung dữ liệu được phép, thẩm định và hướng dẫn trình bày của trường.

| Nội dung dự kiến | Nguồn | Implementation hoặc bằng chứng | Có thể viết | Điều kiện còn thiếu |
| --- | --- | --- | --- | --- |
| Đặt vấn đề, mục tiêu, phạm vi, khảo sát | [D01](../analysis/D01-SURVEY.md), [D02](../requirements/D02-SRS.md) | Viewer P507 và quyết định R5 | Bối cảnh, câu hỏi nghiên cứu, phạm vi prototype | Hai phòng, số đo và kiểm kê |
| Tổng quan và cơ sở lý thuyết | [Nghiên cứu công nghệ](../11-renderer-poc-comparison.md), [ADR](../decisions/0001-technology-options.md) | PoC renderer, WebXR và tài liệu tham chiếu đã dùng | Tiêu chí lựa chọn, khái niệm, phạm vi so sánh | Rà soát tài liệu Digital Twin vật lý ở giai đoạn nghiên cứu sau |
| Yêu cầu và phân tích nghiệp vụ | [D02](../requirements/D02-SRS.md), [D03](../analysis/D03-USE-CASES.md) | Luồng Viewer, quản trị, Visitor và Guest | Tác nhân, quy tắc, KPI | Xác nhận quy trình tại AIRC |
| Kiến trúc, dữ liệu và giao diện | [D04](../design/D04-SDD.md), [D05](../design/D05-DATABASE.md), [D06](../design/D06-INTERFACES.md) | Modular Monolith, model/migration, REST và WebSocket | Giải thích các quyết định và luồng AS-IS | Nguồn vật lý, quyền và thiết kế đồng bộ sau khi chốt nguồn |
| Mô hình 3D, tương tác, WebXR | [R5](../decisions/P507-R5-ACTIVE-BASELINE.md), [D07](../ui-ux/D07-INTERACTION.md) | Room Package, adapter R5, ghế, lifecycle và IWER | Hình học, ánh xạ ID, điều hướng và kết quả hồi quy | Thiết bị thật, đối chiếu không gian |
| Đồng bộ và phân tích trải nghiệm | [M3](../m3/P507-M3-INTEGRATION.md), [M4](../m4/VISITOR-SESSIONS.md) | State/Outbox, Admin manual-first, Visitor, Analytics | Đồng bộ backend–Viewer và phương pháp xác minh các luồng synthetic | Trace nguồn vật lý và chính sách dữ liệu thực |
| Thiết kế thực nghiệm | [D08](../testing/D08-TEST-RTM.md), [phiếu M6](../closure/FIELD-AND-KPI-PROTOCOL.md) | Oracle, runner, 13 KPI gốc | Workload, kế hoạch đo, xử lý sai lệch | Duyệt protocol, người tham gia và thiết bị |
| Kết quả, thảo luận, hạn chế, kết luận và hướng phát triển | [D08](../testing/D08-TEST-RTM.md), [D09](../deployment/D09-OPERATIONS.md) | Evidence software, quy trình tái lập | Viết phạm vi đã kiểm và giới hạn hiện tại | Kết quả thực nghiệm có quyền, đánh giá giảng viên |

## Đóng góp kỹ thuật có thể trình bày

Thiết kế và tích hợp kiến trúc ứng dụng cùng Room Package, Viewer dùng chung và mapping identity ổn định. Xây dựng mô phỏng tương tác P507, adapter WebXR và Guest Preview đọc có giới hạn. Tích hợp Admin manual-first, State/Realtime, lifecycle Visitor, Questions/Feedback và báo cáo Analytics. Xây dựng regression, oracle và quy trình vận hành tái lập. Ghi Three.js, React Three Fiber, WebXR, FastAPI, PostgreSQL và IWER là công nghệ kế thừa. Phạm vi đồng bộ đã có bằng chứng là backend–Viewer trên dữ liệu synthetic.

## Kịch bản trình diễn Desktop P507

**Thời lượng dự kiến 2 phút 35 giây.** Dùng dữ liệu synthetic trên production preview p507-local và PostgreSQL loopback disposable. Luồng này diễn giải một MVP Web3D. Các mốc là ngân sách trình bày, còn thời gian thực phụ thuộc lần khởi chạy. Lượt tổng duyệt giao diện tự động P507-INDEX-DEMO-20261215-01 trên runtime a01ac8c đạt 7/7 bước. Thao tác và thời gian chờ từ lúc bắt đầu ca đến khi ghi bằng chứng cuối là khoảng 109 giây. Chưa bấm giờ phần trình bày có người nói.

| Mốc | Thao tác và điều cần chỉ ra |
| --- | --- |
| 0:00–0:25 | Mở P507 đã tải sẵn từ Home → Không gian → P507. Nêu phạm vi một phòng. Mở **Phiên**, giải thích lựa chọn đồng ý rồi chọn **Bắt đầu ghi phiên** cho lượt thử. |
| 0:25–0:55 | Chuyển sang **Thông tin**, click camera trần bằng chuột trong canvas. Chỉ ra tên và mã công khai trong bảng. Giải thích mô hình chọn theo danh tính của vật, hồ sơ có phạm vi và revision riêng. |
| 0:55–1:15 | Bỏ tham số obj trong cùng tab rồi tải lại. Lượt kiểm dùng history.replaceState để giữ state và đường dẫn trước khi reload. Nếu giữ obj trong URL, chỉ trình bày đây là mở lại bảng từ đường dẫn. Chỉ ra bảng của cùng vật mở lại. Nếu bước này không ổn định khi tổng duyệt, bỏ phần trực tiếp và giải thích từ C4-BR-01. |
| 1:15–1:50 | Mở **Hỏi & Phản hồi**, giữ phạm vi đối tượng, gửi một câu hỏi ghi rõ là thử. Quay lại **Phiên**, chọn **Kết thúc phiên**. Đồng ý gửi câu hỏi độc lập với đồng ý ghi phiên. |
| 1:50–2:25 | Chuyển sang context Admin đã đăng nhập. Tìm marker thử tại **Câu hỏi & Phản hồi**. Mở **Phân tích sản phẩm → Phiên tham quan → Xem phiên**, lọc P507 và ngày UTC với cận cuối loại trừ. Chỉ cùng đối tượng và hai loại sự kiện trong chi tiết. JSON/API chi tiết dùng để kiểm mã phiên khi cần. |
| 2:25–2:35 | Chốt câu hỏi gắn phòng, vật và revision, còn sự kiện gắn phiên/lượt ghé. Hai màn hình được đối chiếu theo vật trong ca thử. Báo cáo kết thúc ở mức kiểm chứng kỹ thuật trên P507. |

### Checklist tổng duyệt

- Theo [D09](../deployment/D09-OPERATIONS.md), ghi SHA runtime và kiểm asset lock R5, readiness, backend/DB loopback, các cờ ghi phiên, câu hỏi và báo cáo chỉ trên môi trường disposable.
- Dùng browser context riêng cho Guest và Admin. Chuẩn bị cảnh ở góc nhìn mặc định, bảng thông tin và tiêu điểm canvas. Xác nhận có thể click camera trực tiếp. Chuẩn bị Admin đúng quyền, tên marker thử và bộ lọc P507 theo khoảng UTC của buổi diễn.
- Kiểm từ URL sạch rằng reload giữ phiên và vật. Kiểm xác nhận gửi, câu hỏi ở đúng màn và sự kiện ở chi tiết phiên. Giữ một lần thử riêng cho mọi tình huống lỗi để diễn giải đúng, lấy dữ liệu theo đúng khoảng ngày.
- Ghi số bước đạt, lỗi, SHA và thời gian thao tác. Tách lần chạy tự động với tổng duyệt có người nói và thao tác. Dọn tiến trình và DB dùng một lần khi xong.
- Báo quyền hiển thị P507, quyền dùng ảnh hoặc xuất báo cáo trước khi trình chiếu. Giữ bộ minh chứng và ảnh đã được phép ngoài Git theo [quyền dữ liệu và thiết bị](../closure/SECURE-DEVICE-AND-VAULT.md).

### Dự phòng

Mất mạng thì dùng loopback đã chuẩn bị. Khi preview hoặc API chưa sẵn sàng, kiểm readiness và log theo D09. Nếu chưa khôi phục được, trình bày sơ đồ và bảng kết quả đã lọc. Ảnh hoặc báo cáo chi tiết chỉ dùng khi được phép và có nhãn ngày/SHA. Nếu không thể click đúng từ góc mặc định, minh họa chọn từ danh sách và nói rõ đây là một thao tác khác. Nếu thiếu kính, giữ phần trình diễn ở desktop và trình bày điều kiện thử thiết bị.

### Câu hỏi hội đồng

| Câu hỏi | Trả lời ngắn |
| --- | --- |
| Bản sao số khác tour 3D ở điểm nào? | Mỗi vật có danh tính gắn với hồ sơ và revision. Thay đổi do người phụ trách ghi nhận có thể đồng bộ và lưu lịch sử. P507 hiện kiểm được đường đồng bộ thử, còn nguồn thực được phép và độ trễ toàn trình chờ xác nhận. |
| Vì sao số FPS cao vẫn chưa kết luận đạt? | P507-MOVE-v1 đo callback rAF trên một tuyến, một phòng và một máy. Sáu lượt đạt 123,87–126,03 FPS rAF nhưng có khoảng 1.090,90 ms. KPI cần tải và thiết bị đại diện. |
| Hai mươi đối tượng đã được kiểm kê chưa? | Hai mươi mã mới được ghép với UUID của R5. Cần đối chiếu từng vật thật và tương tác theo phiếu. Hai mã dự phòng đứng ngoài mẫu số. |
| Một nghìn sự kiện đến từ đâu? | Oracle Product gửi 1.000 ID client qua API trong 50 phiên tổng hợp, 100 lượt ghé, rồi đối chiếu PostgreSQL/JSON/CSV. Hai trăm dòng vòng đời ở ngoài mẫu số. Độ phủ trình duyệt cần ca riêng. |
| Ai được đọc dữ liệu và câu hỏi liên kết với gì? | Viewer có phạm vi công khai theo profile. Báo cáo và xử lý câu hỏi cần Admin đúng quyền. Trong ca thử, câu hỏi gắn vật/phòng/revision, không có khóa session/RoomVisit. Thao tác ghi và gửi có consent riêng. |
| Vì sao không trình diễn bằng kính? | Kịch bản này là Web3D Desktop. AR/VR thật cần điện thoại hoặc kính phù hợp và môi trường có quyền, còn ngưỡng VR cần timing từ thiết bị. Kết quả IWER chỉ minh họa vòng đời trong môi trường mô phỏng. |

## Kiểm tra và trình diễn phần hội thoại

Dùng kịch bản chính khi cờ agent tắt. Với profile P507 synthetic opt-in, mở Guide hỏi trạng thái AC-01, chuyển đến Lecturer từ đích đã xác minh và minh họa text fallback. Cho thấy thay đổi trạng thái do Admin có quyền, giữ nguồn/version, theo dõi chỉ số gán cho Guide và đối chiếu phiên/CSV/JSON Product riêng M4. Nếu thiếu R5 hoặc chưa có evidence toàn tuyến trên bản demo, trình bày từ D08 cùng điều kiện đo. Trình diễn lập kế hoạch theo luật trong một lượt và chuyển vai có xác nhận. Ghi nhớ liên phiên và phép đo giọng nói vật lý chưa có bằng chứng Product. [D08](../testing/D08-TEST-RTM.md#phạm-vi-đã-đối-chiếu-trên-runtime-a47a60c).

Đã đối chiếu ba tài liệu Tinhting về đặc tả, kiến trúc, trình bày màn hình và độ khớp xuyên chương. Dùng mục 4.1.1 của [bản thảo](THESIS-DRAFT.md#411-giao-diện-theo-hành-trình-sử-dụng) để chọn màn hình theo ca sử dụng. Mỗi ảnh cho bản xuất cần nhãn build, luồng và quyền sử dụng. Quy chuẩn trình bày chính thức của HUS và bộ ảnh được phép còn cần xác nhận.

## Demo pilot Gói 2

Theo D09, chuẩn bị profile P507-local và đăng ký hồ sơ trong DB disposable. Dùng Guide hỏi ba gợi ý hành trình. Mở nội dung có nguồn/version, chọn nút hướng nhìn theo ý khách và thử Hỏi tiếp rồi quay về Guide. Trong Admin đổi AC-01 thành bảo trì, hỏi lại và đối chiếu không đề xuất AC-01. Khi AC-02 đang offline, kết quả nêu thiếu thiết bị. Đổi AC-02 sang available nếu được phép trong demo, thử lại và kiểm đích thay thế. Dừng hoặc thay mục tiêu khi đang chờ. Bằng chứng Cloud tách browser fixture, registry HTTP và R5 thật. [D08](../testing/D08-TEST-RTM.md#bằng-chứng-gói-2-trên-cloud)


Kịch bản review Gói 2: mở Guide và hỏi “Hãy giới thiệu phòng, sau đó đưa tôi đến gặp giảng viên nghiên cứu WebXR”. Mở hỏi tiếp ở Lecturer, sau đó chủ động chọn lại Guide. Hỏi “Điều hòa 01 ở đâu và có đang bảo trì không?” để kiểm hai ý và nguồn. Đặt hai điều hòa sẵn sàng, rồi hỏi “Tìm điều hòa đang sẵn sàng, không chọn điều hòa 01”; đích chỉ có thể là AC-02. Admin chuyển AC-02 sang bảo trì và khách hỏi lại để kiểm điều kiện loại trừ. Demo này là hai request; ca PostgreSQL ở D08 mới kiểm lập lại kế hoạch ngay trong một request.

### Chạy đối chứng Product R5 trên Windows

Dùng bundle R5 Compact đã đối chiếu hash, Node 22, Python 3.13, Chromium/Chrome và PostgreSQL disposable local. Kiểm tra working tree và xác minh đúng commit bàn giao trước khi chạy.

```powershell
git status --short --branch
git pull --ff-only origin feat/p507-agentic-twins
git rev-parse HEAD

Remove-Item Env:AIRC_AGENT_DEMO -ErrorAction SilentlyContinue
python tools/airc_demo.py start --no-browser
# Mở /visit/p507 và /admin trên cổng launcher thông báo.
python tools/airc_demo.py stop

$env:AIRC_AGENT_DEMO = '1'
python tools/airc_demo.py start --no-browser
# Mở http://127.0.0.1:4174/visit/p507 và /admin.
# Chạy các ca dưới đây, sau đó dừng đúng profile Agent.
python tools/airc_demo.py stop
Remove-Item Env:AIRC_AGENT_DEMO
```

- Trên Chrome với Agent ON, dùng mic và loa thật nếu được phép. Chọn **Nói trực tiếp**, đọc thông báo về dịch vụ nhận dạng, đồng ý rồi bấm **Bấm để hỏi**. Nói “Tìm điều hòa đang sẵn sàng, đừng đề xuất điều hòa số một”. Với cả hai máy sẵn sàng, kiểm câu trả lời AC-02, nguồn và phụ đề. Quan sát Guide trong khi nghe và nói. Kiểm giọng Việt cục bộ hoặc thông báo thiếu giọng.
- Bấm lại khi Agent đang đọc để ngắt lời. Nói “Nhìn tới đó” rồi ở lượt kế nói “Hỏi tiếp đối tượng này”. Kiểm hướng nhìn và hồ sơ AC-02 riêng. Đồng ý mic cho vai mới rồi hỏi “Điều hòa này đang hoạt động thế nào?”. Chọn **Sửa trước khi gửi** nếu nhận dạng sai. Hủy giữa câu, thu gọn, từ chối mic và thử lại bằng chữ. Kiểm không ghi chỉ số khi chưa đồng ý đo.
- Ghi trình duyệt, thiết bị âm thanh, giọng đọc, số câu nhận đúng và thao tác thành công riêng. Không lưu âm thanh hay nội dung riêng tư. Tách chỉ số sự kiện browser khỏi thời gian nghe được qua loa.
- Trở về Guide, bật Nhớ đích trước khi hỏi, tìm AC-02 rồi hỏi “Nó ở đâu?”. Kiểm mã được ghi rõ. Đổi trạng thái mô phỏng trong Admin, hỏi “Nó có đang hoạt động không?”. Sau khi bấm Quên không được tự điền mã cũ. So sánh hai phiên bản hồ sơ nếu có lượt đã đồng ý ghi và kiểm bảng hiệu năng theo vai tiếp nhận.
- Agent OFF. Mở cảnh, chọn vật và ghế, thử góc nhìn, phiên có và không có ghi, refresh/reconnect và kết thúc. Đối chiếu Viewer và báo cáo Product. Thử WebXR trên thiết bị có sẵn theo protocol.
- Agent ON. Chọn điều hòa 02 rồi hỏi “Điều hòa này ở đâu?” và “Cái này có khả dụng không?”. Dùng Guide để yêu cầu nói chuyện với Lecturer. Kiểm tra nút Hỏi tiếp, sau đó kiểm Hướng nhìn bằng thao tác riêng. Quay về Guide.
- Trong Admin của profile Agent, đặt AC-01 và AC-02 sẵn sàng. Guide hỏi “Tìm điều hòa sẵn sàng, đừng chọn điều hòa 01”, kết quả là AC-02. Chuyển AC-02 sang bảo trì rồi hỏi lại, kết quả thiếu đích với câu cũ và chọn AC-02 với câu “Tìm điều hòa không sẵn sàng”. Đây là hai lượt hỏi. Ca tái lập trong một request có ở D08.
- Yêu cầu đổi trạng thái từ Visitor, kiểm Admin current/version/history trước và sau. Thử sửa hồ sơ cửa sổ từ bản seed cũ và hỏi lại để kiểm nguồn/phiên bản. Thử đóng panel trong lúc chờ, thay phiên, thu hồi cho phép ghi, đồng thời kiểm feedback timeout và chế độ chữ khi thiếu mic/giọng đọc.
- Nếu ghi bằng chứng ảnh, dùng cùng build đã kiểm. Ghi SHA, bộ asset, phiên bản trình duyệt, cấu hình mock hoặc thiết bị và trạng thái Agent ON/OFF. Không dùng ảnh fixture cho mục chứng minh Product R5.

### Đối chiếu phương pháp và kiểm lại Draft #52

Cẩm nang 3.2.1–3.2.6 đề nghị đi từ vai và danh sách ca tới đặc tả, dữ liệu và thông điệp. Báo cáo 9.2, tr. 34–78, minh họa cách đặt điều kiện trước luồng cơ bản và diễn giải sơ đồ. Vì thế UC-22 có cùng số bước trong D03, DIA-46 và Chương 3. Mục 3.3 bổ sung ví dụ chạy tay theo cẩm nang. Từ tr. 79–93 của mẫu và mục 4.1–4.2 của cẩm nang, tách hành trình màn hình khỏi đối chiếu phép đo, nguyên nhân và hướng xử lý. ZIP mẫu phân biệt nguồn, ghi chép, hình và kết quả tự đo. Trong dự án, dùng sổ nguồn, DIAGRAMS và D08 tương ứng, giữ ảnh thử ngoài Git. Mẫu không quy định thể thức HUS.

Trên Windows dùng [D09](../deployment/D09-OPERATIONS.md#demo-agent-độc-lập-trên-windows). Chụp cùng build các bước mở P507, chọn giá treo, hỏi Guide, nhìn tới Lecturer, xác nhận đổi vai rồi hỏi nghiên cứu, trở về Guide, hỏi điều hòa 02 và kiểm phiên bản sau cập nhật Admin. Chỉ khi có đồng thuận tương ứng mới đối chiếu phiên với báo cáo. Ghi cả trường hợp từ chối cấp micro. Không thay ảnh Product bằng ảnh fixture.

### Demo review 240087f

Theo [D09](../deployment/D09-OPERATIONS.md#tái-lập-review-240087f-trên-windows), ghi rõ demo fixture hoặc Product. Với hai máy sẵn sàng, yêu cầu “Tìm điều hòa đang sẵn sàng, bỏ điều hòa 01 ra”. Đối chiếu AC-02 và phiên bản. Admin chuyển AC-02 sang bảo trì. Hỏi lại cùng câu, kiểm không xuất hiện AC-01. Với AC-01 còn sẵn sàng, yêu cầu tìm rồi chỉ tới chỗ giảng viên, đọc từng phần và xác nhận thủ công. Trở lại Guide, yêu cầu nối sang đại diện AC-02, hủy, gửi lại rồi xác nhận. Kiểm vai, camera và nguồn sau mỗi thao tác. Kết thúc phiên và đối chiếu báo cáo theo quyền đã cấp. [Bằng chứng riêng từng tầng](../testing/D08-TEST-RTM.md#review-240087f).

#### Đối chiếu khi bảo vệ

[Phụ lục B](THESIS-DRAFT.md#đối-chiếu-ba-tài-liệu-mẫu) ghi các trang, mục và đường dẫn đã đọc trực tiếp. Trong ZIP, từ gốc `khoa-luan-folder-mau/`, các tệp `01-tai-lieu/ghi-chep/DOC-TOI.md`, `03-so-do/anh/DOC-TOI.md`, `04-code/DOC-TOI.md`, `05-kiem-thu/DOC-TOI.md` và `06-bao-ve/DOC-TOI.md` tách ghi chép, sơ đồ, mã, kết quả và kịch bản. Khi diễn tập, mở [DIA-46](../design/DIAGRAMS.md#dia-46--lượt-hỏi-p507), [D08](../testing/D08-TEST-RTM.md#review-240087f) và [bảng truy ngược](THESIS-DRAFT.md#427-kiểm-tra-ngược-từ-màn-hình-đến-mục-tiêu) cạnh nhau.

| Câu hỏi khi demo | Thao tác và dấu hiệu cần chỉ ra | Giới hạn cần nói rõ |
| --- | --- | --- |
| Vì sao máy 01 không xuất hiện trở lại? | Ở bước 4 loại máy 01 trước tra cứu. Bước 5 kiểm lại máy 02. Đối chiếu thử nghiệm hai kết nối ở D08 với hai lượt hỏi trong demo. | Hai lượt hỏi thủ công chỉ minh họa trạng thái trước và sau. Chính phép thử DB mới đặt lần ghi giữa hai lần đọc trong cùng yêu cầu. |
| Ai đang trả lời và ai là chủ thể? | Chỉ vào bộ chọn Guide, nguồn của AC-02 và nút “Hỏi tiếp”. Hủy trước, sau đó gửi lại và xác nhận. | Thay đổi vai không chứng minh camera đã di chuyển hoặc một agent khác đã thực thi. |
| Có thể suy số phiên từ số lượt hỏi không? | Đối chiếu tab Agent theo hồ sơ và phiên bản với báo cáo Product theo phiên và lượt ghé. Kiểm đúng phạm vi trước khi xuất. | Hai phép đo có điều kiện đồng thuận riêng. Không cộng lượt M4 vào báo cáo Product. |

### Kế hoạch thực nghiệm và bảo vệ cho P507

Đối chiếu cẩm nang trang 62–67 và bố cục khóa luận mẫu 9,2. Mỗi màn hình trong Chương 4 cần ghi rõ lúc sử dụng, hành động, phản hồi, lý do thiết kế và điều kiện thử. Dùng bốn chương, kết luận theo từng mục tiêu, nguồn có thể truy vết và phụ lục thử nhiệm vụ. Giữ dữ liệu thiếu ở trạng thái chưa đo. Không dùng trường, tác giả, lời cam đoan hay kết quả kiểm tra trùng lặp của khóa luận mẫu.

Kịch bản trình diễn đi từ tìm AC-02, kiểm tra mã, hỏi hai điều hòa và xác nhận hướng nhìn tới đọc phiên có đồng ý và đối chiếu thống kê. Nếu phần trình diễn trực tiếp bị gián đoạn, dùng hình có nhãn môi trường. Bộ bảo vệ gồm báo cáo Word/PDF, slide, kịch bản và câu hỏi phản biện. Không công bố tài khoản hoặc dữ liệu riêng.

### Kịch bản bảo vệ và trình diễn P507

| Khoảng thời gian | Việc trình bày | Dấu hiệu cần chỉ ra |
| --- | --- | --- |
| 0–1 phút | Nêu tình huống hai máy lạnh cùng loại và giới hạn một phòng | Mã AC-01 và AC-02, dữ liệu mô phỏng |
| 1–3 phút | Trình bày MT1–MT3, quan hệ giữa cảnh và dữ liệu | UUID, phiên bản gói, sự tách biệt quyền quản trị |
| 3–5 phút | Tìm “dieu hoa”, mở AC-02, hỏi về vật và kiểm mã | Câu hỏi chưa gửi, nguồn và mã trên thẻ |
| 5–6 phút | Quay về Guide, hỏi “Điều hòa nằm ở đâu?”, chọn AC-02, xác nhận nhìn rồi chuyển vai | Trước và sau xác nhận, ai là vai nhận |
| 6–7 phút | Trong phiên thử đã đồng ý, hỏi giới thiệu phòng và gặp giảng viên | Vai thực thi khác nhau, tổng số câu không tăng theo số bước |
| 7–8 phút | Xem quản trị, lọc lỗi, so lượt và P95, đối chiếu báo cáo phiên | Không suy ra chất lượng từ độ trễ. Kiểm số mẫu. |
| 8–10 phút | Giải thích bảng kết quả và hai lỗi, kết luận từng mục tiêu | 18/24 và 22/24, phạm vi một phòng, dữ liệu và thiết bị còn thiếu |

Nếu mạng hoặc dịch vụ gián đoạn, chuyển sang Hình 4–9 ở mục 4.1.2, nêu đây là trình duyệt với phản hồi HTTP mô phỏng. Không nhập tài khoản khi đang chiếu. Hỏi đáp dự phòng gồm cơ chế giữ nguyên UUID khi đổi mô hình, lý do không để mô hình tự ghi, điều kiện từ chối đề xuất cũ, sự khác biệt giữa thời gian hàm và độ trễ người dùng, cách thu hồi đồng ý, và giới hạn của phép thử hai máy lạnh.

### Kiểm tra trước khi diễn thử bằng tiếng Việt

Dùng dữ liệu mô phỏng. Mở bảng hỏi của hướng dẫn viên, thử giọng đọc rồi hỏi “AC 01 giờ ổn chứ?”. So mã nhận dạng và nhãn đường xử lý với nguồn hiển thị. Nếu âm thanh thiếu gói tiếng Việt thì soạn lại bằng chữ. Thử trường hợp hai máy lạnh để minh họa việc hỏi lại khi chưa đủ thông tin. Ghi rõ dữ liệu mô phỏng và giới hạn thiết bị khi trình bày.
