# Đề xuất chính sách người tham quan và threat model

**Chính sách dữ liệu thật đang chờ quyết định.** [ADR-0002](../decisions/0002-m4-synthetic-visitor-scope.md) tiếp tục áp dụng cho fixture M4. Gói hoàn thiện bổ sung các capability local/synthetic ở D06. Các điều kiện dưới đây dành cho chủ dự án, AIRC và giảng viên trước thu thập thật.

## Phạm vi thử nghiệm local

- Viewer dùng được khi từ chối tracking. Consent ghi phiên, gửi câu hỏi và đánh giá độc lập. Questions/Feedback được gửi riêng, không lưu liên kết session.
- Proof ghi phiên có hạn 8 giờ và proof gửi có hạn 15 phút. Quyền xóa phiên v2 mới và quyền xóa lượt gửi là các proof HttpOnly riêng, ghim đường dẫn và có hạn 24 giờ. PostgreSQL giữ digest. Quyền xóa Visitor được cấp cùng lượt quota intent hiện có. Phiên legacy giữ quyền cũ đến hạn. Local storage giữ ID, context và trạng thái đồng bộ. Nội dung câu hỏi và raw proof chỉ nằm trong bộ nhớ lúc gửi.
- Admin dùng tài khoản có tên. Status mutation và export được kiểm quyền ở backend và ghi audit. Không xuất nội dung câu hỏi hoặc proof. Phạm vi file export là dữ liệu demo.
- Xóa phiên hoặc lượt gửi xóa nội dung trong database đang chạy sau khi chứng minh ownership. Khi mất proof, UI phân biệt việc dọn local với biên nhận xóa từ server. Backup và bản export cần quyết định riêng nếu dùng dữ liệu thật. [D06](../design/D06-INTERFACES.md) · [D09](../deployment/D09-OPERATIONS.md).

| Quyết định cần ký | Phương án cần so sánh | Bằng chứng quyết định |
| --- | --- | --- |
| Mục đích và phạm vi | Nghiên cứu tác vụ có consent riêng hoặc chỉ demo không thu thập. Chốt trường tối thiểu, ai sử dụng, đâu là mục đích ngoài phạm vi. | Bản thông báo, ngôn ngữ, người phê duyệt, phiên bản, cách rút lại. |
| Danh tính | Phiên ngẫu nhiên một lần hoặc mã nghiên cứu do điều phối viên cấp trong hệ thống tách riêng nếu protocol yêu cầu đối chiếu. | Quy trình cấp/rút mã, lưu riêng nếu cần mapping, không dùng IP/UA/fingerprint để khôi phục. |
| Lưu giữ, xóa và backup | Chủ dự án và đơn vị có thẩm quyền chọn thời hạn, cách xóa DB/export/backup, quy trình với dữ liệu đã ẩn danh hoặc đã công bố. | Thời hạn, cách kiểm rút lại, ai xử lý, phạm vi backup, biên nhận và kênh liên hệ. |
| Mất proof | Giữ fail-closed và quy trình hỗ trợ có kiểm chứng độc lập. Chỉ cân nhắc mã khôi phục nếu có thiết kế được duyệt, giới hạn quyền, hết hạn, revoke và audit. | Định danh tối thiểu được duyệt, phương pháp xác minh quyền, từ chối khi không đủ, kiểm thử replay và audit. |
| Đọc và xuất | Xác định ai xem aggregates, ai cần xuất hàng chi tiết, lọc trường nào, phê duyệt và nơi giữ tệp. | Ma trận người/role × thao tác × scope, thời hạn quyền, access review. |
| P507 và M6 | Dùng mapping ổn định room ID + logical ID → Catalog UUID có version nếu được chấp thuận. Pin revision, validator theo room và phân biệt thiết bị chưa đặt/INFO_ONLY. | Data contract, phạm vi use, phê duyệt P507 riêng, không đưa pose/camera/media vào visitor event. |

## Mối đe dọa và điều kiện kiểm tra

| Rủi ro | Kiểm soát hiện hành hoặc thiết kế cần duyệt | Kiểm thử |
| --- | --- | --- |
| Xóa phiên khác hoặc sửa phiên cũ | Proof HttpOnly/SameSite strict, khóa session, expiry/rotation, kiểm session ID. | GET/POST/DELETE thiếu proof, sai proof, hết hạn hoặc proof cũ sau rotation → 401 và không đổi hàng. |
| Đưa khách vào tracking dù chưa consent hoặc origin lạ | Chỉ local synthetic khi bật cờ và opt-in rõ ràng; lọc origin/proxy, không tái nhận diện. | Backend tắt, no-opt-in, cross-origin, host ngoài loopback, storage denied; duyệt cảnh bình thường và không ghi. |
| Retry, hai tab và mất ACK gây trùng hoặc mất hàng | ID ổn định, atomic batch, kiểm canonical content, khóa PG, nhận ACK sau commit. | Retry cùng ID, conflict nội dung, writer song song, restart/fault, thu hồi proof, báo cáo CSV/JSON đối chiếu độc lập. |
| Mất proof để lại hàng trên máy chủ | Client báo thiếu xác nhận xóa server. Quy trình xử lý thật chờ phê duyệt. | Mất proof rồi xóa local, giữ bằng chứng xóa server ở trạng thái chưa xác nhận. Không trả dữ liệu phiên từ đường hỗ trợ chưa thẩm định. |
| Report làm lộ dữ liệu | Named Admin và local synthetic gate; giới hạn schema, filter/date/size, CSV chỉ giá trị typed. | Visitor/unauthenticated request bị từ chối, báo cáo không có cookie/proof/PII; xác minh quyền export bằng cả CSV và JSON. |

Sau lỗi ghi, giữ các ID chưa được ACK. Máy chủ rollback nguyên batch vượt giới hạn với 413. Client thử tiền tố nhỏ hơn và giữ các ID chưa ACK. Nếu chạm giới hạn và còn terminal, người tham quan có thể chọn giữ thao tác chưa ghi trên máy và kết thúc phiên. Thao tác xóa là lựa chọn rõ ràng của người giữ proof. Tài liệu này cần chữ ký của chủ dự án, người có thẩm quyền về dữ liệu và người duyệt protocol trước khi triển khai bất kỳ phương án mới nào.

## Điều kiện dữ liệu thật để duyệt

| Bản ghi | Trường tối thiểu và quy tắc |
| --- | --- |
| Consent | ID của phiên, phiên bản thông báo, phạm vi đã chọn và thời điểm theo đồng hồ máy chủ. Đồng ý riêng cho ghi phiên và gửi phản hồi. Từ chối vẫn sử dụng được Viewer. |
| Phiên | UUID ngẫu nhiên do máy chủ cấp, scope, room ID, package revision và manifest digest đã xác minh, consent version, thời điểm mở/kết thúc/hết hạn. Proof ngẫu nhiên trong cookie HttpOnly giới hạn đường dẫn, digest ở máy chủ, có hạn và thu hồi được. Chốt TTL và cơ chế mất proof trước triển khai. |
| Sự kiện | UUID một lần mỗi thao tác, session UUID, schema version, event type cho phép, logical ID tùy loại sự kiện, occurred-at, received-at và ordinal máy chủ. Resolve ID theo revision được ghim lúc mở phiên bằng mapping có thẩm quyền. Retry dùng nguyên UUID và nội dung. Chỉ bỏ hàng đợi sau ACK đã commit. Cùng ID khác phiên hoặc khác nội dung bị từ chối nguyên lô. |
| Phản hồi | UUID của lượt gửi, phiên bản câu hỏi, revision của phòng và các lựa chọn có giới hạn. Đề xuất tắt văn bản tự do trong đợt đầu. Liên kết session UUID cần một quyết định riêng và consent cụ thể. Khi được duyệt, máy chủ xác nhận lưu trước khi giao diện báo thành công. |

Các cờ ghi phiên, phản hồi và export mặc định tắt ở máy chủ. Duyệt từng scope và role riêng. Báo cáo mặc định đề xuất dùng tổng hợp. Export chi tiết cần named role, phạm vi, giới hạn thời gian/dung lượng và audit truy cập. Owner cần chốt thời hạn riêng cho phiên, hàng đợi, phản hồi, audit, export và backup. Quy trình xóa cần thu hồi proof, dừng ghi, xóa hoặc xử lý dữ liệu liên quan theo policy đã ký và xác nhận phạm vi đã hoàn thành. Khi restore backup, áp dụng lại các yêu cầu xóa còn hiệu lực trước khi cấp quyền đọc.

Migration đề xuất theo hướng bổ sung sau duyệt, giữ scope synthetic và hợp đồng hiện hành cho phiên cũ. Kiểm upgrade trên snapshot tổng hợp đã có phiên và outbox, giữ package revision cũ để diễn giải lịch sử. Khi rollback, tắt cờ ghi trước, bảo toàn dữ liệu đã commit dưới quyền hạn chế và xác minh bản ứng dụng cũ đọc được scope cũ. Mọi downgrade có nguy cơ mất dữ liệu cần quyết định riêng và kiểm restore trước.

Oracle độc lập giữ fixture phiên bản cố định với expected IDs, thứ tự nhận, package revision, mapping và phản hồi. Đối chiếu theo từng hàng với DB, JSON và CSV, gồm thao tác cấp quyền, consent riêng, rút quyền, retry sau mất ACK, sai revision, hai tab, xóa, retention và upgrade/rollback. Bằng chứng phê duyệt cần ghi rõ trường được phép, người có quyền, mục đích, TTL và quy trình xóa trước khi mở cờ.


## Phiếu đồng thuận và ghi tác vụ

**DRAFT — CHƯA ĐƯỢC PHÊ DUYỆT THU THẬP DỮ LIỆU THẬT**

Bản đọc cho người tham gia nêu mục đích đánh giá khả năng sử dụng của Viewer, tác vụ dự kiến, quyền từ chối hoặc dừng, kênh liên hệ và các loại dữ liệu sẽ ghi theo quyết định đã duyệt. Trước khi đưa phiếu vào sử dụng, điền mã protocol và phê duyệt, đơn vị chịu trách nhiệm, thông tin liên hệ, quyền truy cập/xuất, thời hạn lưu, quy trình xóa và cách xử lý khi mất proof. Các mục này đang `PENDING`. Ghi lựa chọn đồng thuận, ngày giờ và phiên bản thông báo theo quy trình được duyệt.

Đề xuất tác vụ gồm tìm phòng, đọc lịch, tìm đối tượng, xem tình trạng, mở nội dung trưng bày và quay lại phiên. Duyệt trước điều kiện bắt đầu, giới hạn thời gian, mức trợ giúp và tiêu chí từng tác vụ. Mỗi hàng phiếu kết quả dùng mã nghiên cứu, mã tác vụ, thiết bị, giờ bắt đầu/kết thúc, thành công/thất bại/bỏ cuộc, mức trợ giúp, nguyên nhân và tham chiếu bằng chứng. Giữ riêng hồ sơ đồng thuận theo quyết định được duyệt.

MT2-05 cần tối thiểu 15 người đồng thuận và ≥90% lượt tác vụ thành công trên toàn bộ lượt được giao, gồm cả thất bại và bỏ cuộc. Xem [nguồn KPI](../02-requirements-kpi.md) và [phiếu thực nghiệm](FIELD-AND-KPI-PROTOCOL.md).

## Ghi nhớ qua phiên · đề xuất chờ duyệt

Tracking Visitor, gửi Questions/Feedback, đo agent và cung cấp micro có mục đích riêng. Ghi nhớ qua phiên cần một quyết định và consent riêng. Mặc định khách mới ẩn danh và mỗi phiên độc lập. Không dùng session/proof của Product để nối khách giữa phiên, fingerprinting, IP, UA, mã đối tượng đã xem hoặc lịch sử trang. Trong nghiên cứu chỉ xem xét chủ thể synthetic ghép hai lượt bằng đồng ý rõ, mã thử do điều phối cấp và có thể thu hồi. Một cơ chế định danh tự nguyện dùng thực tế cần duyệt riêng theo mục đích, quyền, dự phòng mất proof, TTL và bảo vệ dữ liệu.

| Kiểu ký ức | Dữ liệu, mục đích và scope | Vòng đời đề xuất |
| --- | --- | --- |
| Working | Mục tiêu đang thực thi và tham chiếu tool/result tối thiểu, giới hạn theo lượt/room/revision. | Xóa khi hoàn thành, hủy, thay mục tiêu hoặc hết deadline, vô hiệu callback muộn. |
| Session / short-term | Lựa chọn hiện tại, danh sách các điểm dừng và tham chiếu nguồn đã đọc, theo context một khách. | Mặc định bộ nhớ UI và đóng/rời/reload thì xóa. Phục hồi sau reload của agent cần duyệt riêng. |
| Long-term | Sở thích khai báo rõ như ưu tiên điểm dừng, phiên bản consent, thời điểm xác nhận, liên kết riêng. | TTL cấu hình chờ duyệt. Xem, sửa, quên, rút lại theo từng chủ thể. Từ chối ghi hoặc truy xuất khi thiếu proof/consent. |
| Semantic | Tri thức phòng/vật công bố có provenance và version do Admin duyệt. | Quản trị, version và thu hồi theo D05. Sở thích khách chỉ tác động chọn hành trình. |
| Episodic | Tóm tắt có cấu trúc của tác vụ đã đồng ý lưu, ví dụ điểm dừng đã hoàn thành, không giữ câu thoại. | Mặc định tắt. TTL chờ duyệt riêng. Hết quyền thì chặn cả bản sao cache và replay. |

Mỗi lần đọc kiểm lại chủ thể, mục đích, quyền hiện hành, room/revision và độ mới. Bản cập nhật sở thích có xác nhận và version, xung đột phải hỏi lại, không ghi đè từ lời suy diễn. Một sở thích cũ không thắng trạng thái hiện hành hoặc lịch đã hết hạn. Xóa hết dữ liệu của chủ thể theo phạm vi đã duyệt, vô hiệu cache, bản sao, hàng đợi và xử lý lượt chưa hoàn tất. Quy định xóa export/backup và bằng chứng quên cần quyết định trước lưu lâu dài. Không mặc định lưu audio/transcript hay tái sử dụng chúng để huấn luyện.

### Giới hạn adapter Gói 2

`PreferenceMemory` chỉ nhận mã chủ thể giả trong test/process nghiên cứu, với đồng ý, sở thích theo enum và mốc hết hạn. Tách ID chủ thể khỏi phiên/sự kiện Product. Thu hồi xóa bản ghi ở adapter. Adapter không tiếp nhận âm thanh, prompt, transcript hoặc identity thật. Bản lưu liên phiên qua tiến trình khác, UI consent liên phiên và API đọc/xóa cần duyệt riêng.
