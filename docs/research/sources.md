# Sổ nguồn M0-A

Ngày truy cập/xác minh **14/11/2026** cho tất cả URL dưới đây. VERIFIED chỉ phạm vi nội dung đọc được; không phải thử runtime. Nghiên cứu độc lập từ nguồn công khai, không sử dụng repository cũ làm template.

| ID | Nguồn chính thức | Nội dung dùng và giới hạn |
| --- | --- | --- |
| S01 | [Google ARCore devices](https://developers.google.com/ar/devices) | VERIFIED có dòng Samsung Galaxy A17 5G / Depth API; chưa thử variant máy |
| S02 | [Google WebXR requirements](https://developers.google.com/ar/develop/webxr/requirements) | VERIFIED secure context, ARCore/Play Services và USB forwarding; trang ghi updated 31/10/2024, truy cập 2026 không biến nó thành release mới |
| S03 | [Google WebXR](https://developers.google.com/ar/develop/webxr) | VERIFIED điểm bắt đầu tài liệu WebXR AR; không suy ra mọi feature được mọi browser hỗ trợ |
| S04 | [React Three XR introduction](https://pmndrs.github.io/xr/docs/getting-started/introduction) | VERIFIED XR store + tích hợp R3F và ví dụ input |
| S05 | [XR development setup](https://pmndrs.github.io/xr/docs/getting-started/development-setup) | VERIFIED IWER/devui và cảnh báo experimental; không thử emulator ở M0 |
| S06 | [R3F introduction](https://r3f.docs.pmnd.rs/getting-started/introduction) | VERIFIED React renderer, pair major, v10 alpha; đường pmndrs.github.io cũ không truy cập được bằng công cụ nghiên cứu, dùng docs chính thức hiện hành |
| S07 | [Meta IWSDK overview](https://developers.meta.com/vr/documentation/iwsdk/guides/overview/) | VERIFIED ECS/Three.js, input, locomotion, IWER; updated 04/09/2026 |
| S08 | [Meta WebXR overview](https://developers.meta.com/vr/documentation/web/webxr-overview/) | VERIFIED runtime detection và đường phát triển Meta; updated 21/07/2026 |
| S09 | [Apple Quick Look gallery](https://developer.apple.com/quick-look-gallery/) | VERIFIED USDZ/AR xem object; không chứng minh WebXR hay callback toàn bộ tracking |
| S10 | [gh repo create](https://cli.github.com/manual/gh_repo_create) | VERIFIED tạo repo private/source/remote; dùng CLI theo yêu cầu |
| S11 | [W3C WebXR](https://www.w3.org/TR/2026/CRD-webxr-20261109/) | VERIFIED bản Candidate Recommendation Draft 09/11/2026, secure API/session support; không coi draft là final Recommendation |
| S12 | [Chrome USB forwarding](https://developer.chrome.com/docs/devtools/remote-debugging/local-server) | VERIFIED truy cập localhost Android qua máy tính bằng USB |
| S13 | [Khronos glTF](https://www.khronos.org/gltf/) | VERIFIED định dạng asset 3D trao đổi, không phải pipeline export đã test |
| S14 | [Blender LTS](https://www.blender.org/download/LTS/) | VERIFIED 5.2.4/4.5.16 còn maintained, chưa cài/chốt |
| S15 | [PostgreSQL version policy](https://www.postgresql.org/support/versioning/) | VERIFIED 18.7 stable và support đến 14/11/2030; không cài DB |
| S16 | [FastAPI PyPI JSON](https://pypi.org/pypi/fastapi/json) | VERIFIED 0.162.7, Python >=3.11; trang hướng dẫn WebSocket không tải được trong lần nghiên cứu, không tuyên bố đã đọc trang đó |
| S17 | [Smithsonian virtual tour](https://naturalhistory.si.edu/visit/virtual-tour) | VERIFIED mô tả tour, map/floor arrows/close-up, desktop/mobile; chưa trực tiếp usability test tour |
| S18 | [Museum Views](https://artsandculture.google.com/project/streetviews) | VERIFIED danh mục 360 panorama; chưa thao tác tour trên thiết bị |
| S19 | [Autodesk Tandem](https://www.autodesk.com/products/tandem/overview) | VERIFIED mô tả asset/data theo không gian; chưa dùng dashboard live, không dùng giá hiển thị placeholder |
| S20 | [Matterport editing features](https://support.matterport.com/s/article/Overview-of-Matterport-s-Editing-Features?language=en_US) | PARTIAL: chỉ search index chính thức đọc được tags/start location; trực tiếp trả CSS Error. Discover redirect tới trang không có text; chưa xác minh UI live |
| S21 | [WCAG 2.2 quickref](https://www.w3.org/WAI/WCAG22/quickref/) | VERIFIED nguồn tiêu chí accessibility; đề xuất áp dụng, chưa audit conformance |

## Registry và repo kiểm tra version/maintenance/license

[versions.json](versions.json) lưu metadata chọn lọc, không chứa auth/token. npm `latest` là dist-tag tại ngày kiểm tra, không phải version đã cài hoặc lockfile.

- [three npm](https://registry.npmjs.org/three/latest), [three releases](https://github.com/mrdoob/three.js/releases/tag/r187).
- [React npm](https://registry.npmjs.org/react/latest), [fiber npm](https://registry.npmjs.org/@react-three/fiber/latest), [fiber releases](https://github.com/pmndrs/react-three-fiber/releases/tag/v9.8.2).
- [XR npm](https://registry.npmjs.org/@react-three/xr/latest), [XR release](https://github.com/pmndrs/xr/releases/tag/v6.6.0), [XR license](https://raw.githubusercontent.com/pmndrs/xr/main/LICENSE).
- [IWSDK npm](https://registry.npmjs.org/@iwsdk/core/latest), [exact 1.1.0 metadata](https://registry.npmjs.org/@iwsdk/core/1.1.0), [repo](https://github.com/meta/immersive-web-sdk), [releases trống](https://github.com/meta/immersive-web-sdk/releases), [source package](https://github.com/meta/immersive-web-sdk/blob/65c0b138da51263b1f58ffe032e88a43e33b4e92/packages/core/package.json).

Chênh lệch npm stable/source main/release page được giữ nguyên và giải thích trong 07. License exact tarball/transitive audit còn phải làm khi PoC được phép. Không có kết quả đo FPS/AR/VR được tạo từ nghiên cứu tài liệu.

## Cách kiểm tra lại

Đọc lại trang chính thức, tìm đúng model/feature và ngày cập nhật; dùng `gh api repos/<owner>/<repo>` lấy archived/pushed_at/license và `releases/latest` (404 IWSDK nghĩa chưa có latest release, không tự suy ra SDK ngừng duy trì). GET registry endpoint trên để đối chiếu version/peer/engine. Không lưu header đăng nhập hoặc stdout token. Khi nguồn đổi, cập nhật ngày/snapshot và ghi rõ thay đổi trước chọn stack.

## Nguồn CI cho review fixes — kiểm tra 14/11/2026

Đọc README/action.yml và GitHub release/API chính thức trước chọn: [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-node v7.1.0](https://github.com/actions/setup-node/releases/tag/v7.1.0), [setup-python v7.1.0](https://github.com/actions/setup-python/releases/tag/v7.1.0), [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2). Workflow pin SHA full của từng tag thay vì nhánh main; không dùng action cài browser. Node 22/Python 3.13, cache không cần nên tắt, checkout không lưu credential.

[Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax): filter PR base main, push branch và contents: read; không pull_request_target/secrets/deploy/write. [upload-artifact](https://github.com/actions/upload-artifact) dùng allowlist chỉ report/screenshot với retention 14 ngày; include-hidden-files chỉ vì output ở `.local`, không glob profile. PyYAML [6.0.3](https://pypi.org/project/PyYAML/6.0.3/) chỉ cài vào `.local/validation-deps` để parse YAML local bằng BaseLoader (giữ key on), không là dependency sản phẩm/runner/CI. Kết quả GitHub chạy thật được bàn giao bằng URL run, không suy ra từ parse local.

## M0-B1 — recheck trước code ngày 14/11/2026

- [R3F introduction](https://r3f.docs.pmnd.rs/getting-started/introduction), [XR introduction](https://pmndrs.github.io/xr/docs/getting-started/introduction), [XR development setup](https://pmndrs.github.io/xr/docs/getting-started/development-setup): React major pairing, XR store và emulator workflow đã kiểm tra lại; artifact/types thực tế là nguồn để xác minh API version đã pin.
- [IWSDK overview](https://developers.meta.com/vr/documentation/iwsdk/guides/overview/), [project setup](https://developers.meta.com/vr/documentation/iwsdk/guides/01-project-setup/), [React/Preact UI](https://developers.meta.com/vr/documentation/iwsdk/guides/17-react-preact-2d-ui/), [minimal scene](https://developers.meta.com/vr/documentation/iwsdk/guides/01b-minimal-scene/), [repo chính thức](https://github.com/meta/immersive-web-sdk): đọc manifest/virtual module/World/ECS/DOM ownership, không dùng template dự án cũ. Đường minimal-scene thử ban đầu 02-minimal-scene không tồn tại, dùng link chính thức 01b; trang testing-experience có lần timeout nên runtime validation dựa artifact/types/source + test thật.
- [Google WebXR requirements](https://developers.google.com/ar/develop/webxr/requirements): recheck secure context/native device prerequisites; không suy emulator ra thiết bị thật.
- [npm metadata XR exact](https://registry.npmjs.org/@react-three/xr/6.6.32), [R3F exact](https://registry.npmjs.org/@react-three/fiber/9.8.2), [IWSDK exact](https://registry.npmjs.org/@iwsdk/core/1.1.0), [plugin exact](https://registry.npmjs.org/@iwsdk/vite-plugin-dev/1.1.0), [Vite 7.3.8](https://registry.npmjs.org/vite/7.3.8): version/peer/engine/license kiểm tra qua registry/npm CLI, lockfiles bảo toàn artifact đã thử. Vite major 8 latest không thỏa peer plugin ^7, không mặc định dùng latest.
- [IWER official repo](https://github.com/meta-quest/immersive-web-emulation-runtime), [IWER 2.8 metadata](https://registry.npmjs.org/iwer/2.8.0), [DevUI 2.8 metadata](https://registry.npmjs.org/@iwer/devui/2.8.0): override A được xác minh bằng dependency graph, declarations/source trong package và session emulation thật. Không sửa node_modules để làm giả SDK. installRuntime forceInstall chỉ cho URL opt-in emulation; không là claim native support.
- UI tham khảo recheck: [Smithsonian](https://naturalhistory.si.edu/visit/virtual-tour), [Autodesk Tandem](https://www.autodesk.com/products/tandem/overview), [model-viewer](https://modelviewer.dev/examples/scenegraph/). Đọc trang sản phẩm/examples thực tế, không sao chép code/model/ảnh; không gọi đó là usability research với người thật.

Các nhận định so sánh maintainability/UX là PROPOSED từ mã đã triển khai và các thử nghiệm có giới hạn tại docs/11. License MIT của XR/Havok đã đọc ở package đã cài thay vì chỉ tin npm label. Không có API/dữ liệu/ảnh AIRC được truy cập. Không cài công cụ toàn hệ thống; formatter 3.6.2 chỉ dùng qua npm exec cache local, không là runtime dependency.

## Room Package · 01/12/2026

PostgreSQL dùng FK ghép không nullable để ràng buộc Object theo đúng Room và partial UNIQUE để giới hạn revision active theo profile. Registry xác minh descriptor, asset và mapping trước khi ghi. [PostgreSQL 18 constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) · [Partial indexes](https://www.postgresql.org/docs/18/indexes-partial.html).

Đăng ký so sánh digest nội dung ở cùng identity/revision và từ chối digest khác. Room Package áp dụng pattern nhận diện retry của Stripe và giữ projection lịch sử trong PostgreSQL. [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests).

- Visitor lấy pattern phân biệt visit và hành động từ Matomo. Ứng dụng giữ vòng đời theo consent, kết thúc hoặc proof hết hạn sau 8 giờ. Thời gian bất hoạt của công cụ tham khảo chỉ hữu ích cho phân tích. [Matomo visit semantics](https://matomo.org/faq/general/faq_36/).
- Client dùng Web Locks cho vùng chia sẻ browser storage theo origin. Pending ID vẫn được server đối chiếu canonical payload và ACK sau commit. [MDN Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) · [Stripe error handling](https://docs.stripe.com/error-low-level).
- Feedback lấy điểm hài lòng chung làm chỉ số trải nghiệm, giữ số mẫu riêng. Questions dùng lifecycle nội bộ open/reviewed/resolved và mở lại theo version. [GOV.UK measuring user satisfaction](https://www.gov.uk/service-manual/measuring-success/measuring-user-satisfaction) · [Zendesk ticket lifecycle](https://support.zendesk.com/hc/en-us/articles/8263915942938-About-the-ticket-lifecycle-and-ticket-statuses).
- Cô lập quyền theo tài nguyên và operation, dùng scoped HttpOnly cookie, kiểm origin, giới hạn body và số intent. Phạm vi áp dụng là loopback synthetic. [OWASP API Security](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
- Quy trình backup/restore đánh giá lại identity và schema trên database đích độc lập, theo bộ công cụ PostgreSQL hoặc snapshot logic local. [PostgreSQL 18 backup](https://www.postgresql.org/docs/18/backup-dump.html).

## Phương pháp hoàn thiện D01–D09 · 01/12/2026

| Tài liệu/biểu đồ | Nguồn phương pháp | Nguyên tắc | Phạm vi áp dụng | Giới hạn nguồn |
| --- | --- | --- | --- | --- |
| D01–D03 | [IEEE Computer Society, SWEBOK v4.0a](https://www.computer.org/education/bodies-of-knowledge/software-engineering/resources/) | Tách phát hiện, đặc tả và xác minh yêu cầu. | Nguồn, stakeholder, tiêu chí quan sát được. | Trang phát hành và mục lục chuyên ngành. |
| D02/D08 | [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) | Liên kết nhu cầu, thông tin yêu cầu và xác minh. | SRS và truy vết theo stable ID. | Ấn bản 2, công bố và xác nhận năm 2024, abstract và preview. [DIS 29148](https://www.iso.org/standard/94091.html) đang lấy ý kiến. |
| D04/DIA-01/02/09/10/13 | [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html) | Xác định concern, góc nhìn và phạm vi mỗi view. | Modular Monolith local. | Ấn bản 2 đã công bố. Abstract và thông tin thư mục. |
| D04 | [IEEE 1016-2009](https://standards.ieee.org/ieee/1016/4502/) | Mô tả cấu trúc, trách nhiệm và giao diện theo view. | Tổ chức SDD. | Trang trạng thái và abstract. Inactive–Reserved. |
| D08 | [ISO/IEC/IEEE 29119-3:2021](https://www.iso.org/standard/79429.html) | Liên kết đối tượng, điều kiện, thủ tục, kết quả và evidence. | Test theo mức và theo rủi ro. | Ấn bản 2 đã công bố. Abstract và thông tin thư mục. |
| DIA-03–08/12 và hành vi | [OMG UML 2.5.1](https://www.omg.org/spec/UML/About-UML) | Phân biệt actor, mục tiêu, hoạt động, cấu trúc và trạng thái. | Boundary, association, guard, transition và lifeline. | Trang phiên bản công bố và liên kết đặc tả. |
| DIA-01/02/09/10 | [C4](https://c4model.com/), [notation](https://c4model.com/diagrams/notation) | Title, scope, legend, cấp view và quan hệ có hướng. | Bối cảnh, container và thành phần. | Tài liệu công khai của tác giả. |
| DIA-03–08 và các hình còn lại | [PlantUML](https://plantuml.com/), [Mermaid](https://mermaid.js.org/) | Lưu nguồn văn bản và render SVG. | PlantUML cho use case/activity, Mermaid cho các hình phù hợp. | Tài liệu công cụ, cú pháp triển khai. |
| D05/DIA-14 | [PostgreSQL 18](https://www.postgresql.org/docs/18/), [constraints](https://www.postgresql.org/docs/18/ddl-constraints.html), [date/time](https://www.postgresql.org/docs/18/datatype-datetime.html), [catalog functions](https://www.postgresql.org/docs/18/functions-info.html) | Suy cardinality từ FK, nullability và UNIQUE. Dùng catalog cho kiểu vật lý. | Schema sau Alembic trên DB disposable. | Hướng dẫn PostgreSQL 18 và metadata của DB kiểm chứng. |
| D06 | [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1) | Đối chiếu operations, schemas, responses theo profile. | REST. WebSocket và CLI đọc từ source riêng. | Đặc tả 3.1. |
| D07/D08 | [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Kiểm focus, keyboard, nhãn, contrast và trạng thái. | Tiêu chí chọn lọc cho màn hình đã kiểm. | W3C Recommendation, evidence theo từng phép thử. |
| Xuất bản | [Pandoc User’s Guide](https://pandoc.org/MANUAL.html) | Tách Markdown, metadata, template và sản phẩm xuất bản. | D01–D09 giữ nội dung chính. | Manual công khai. Chọn renderer theo môi trường hiện có. |

Khảo sát thêm mô hình dữ liệu và phần mềm triển khai tại [mục 2.4 khóa luận](../m7/THESIS-DRAFT.md#24-nghiên-cứu-liên-quan-và-cách-chọn-đối-chứng). [Kritzinger và cộng sự](https://doi.org/10.1016/j.ifacol.2018.08.474) dùng hướng và mức tự động của trao đổi dữ liệu để phân loại mô hình. [Zhang và cộng sự](https://www.sciencedirect.com/science/article/pii/S2352710225013543) cung cấp cách phân tách thu nhận, tích hợp, phân tích và trực quan hóa. Phần được truy cập từ nhà xuất bản gồm tóm tắt và cấu trúc bài. Đối với AIRC, cần đo riêng độ trễ quan sát thủ công và độ trễ phân phối phần mềm. [WebXR Device API](https://www.w3.org/TR/webxr/) mô tả vòng đời phiên và phạm vi hỗ trợ. Phân biệt việc thử được vòng đời bằng phần mềm với việc cấp phiên trên thiết bị mục tiêu.

Nguồn yêu cầu dự án gồm [Charter](../01-project-charter.md), [KPI](../02-requirements-kpi.md), [Roadmap](../ROADMAP.md) và [ADR](../decisions/0001-technology-options.md). Kết quả thực nghiệm lấy từ [chỉ mục evidence](../evidence/RESTRUCTURE.md). Hồ sơ áp dụng có chọn lọc phương pháp trong phạm vi nguồn công khai.

## Hội thoại gắn với đối tượng

Hồ sơ trước Gói 1 dẫn [ISMAR 2024](https://doi.org/10.1109/ISMAR62088.2024.00042) cho hướng thể hiện bằng nhân vật và vật biết nói. Xem trạng thái xác minh bên dưới. [The Guide’s Apprentices](https://www.ephtron.de/2024/10/09/the-guides-apprentices/) là bản trình diễn kết hợp hai cách thể hiện. [Bản thảo phân loại agent](https://arxiv.org/abs/2601.18799) là đầu mối đọc lại, UNVERIFIED trong lượt Gói 1. Các bài tạp chí về [đồ thị phòng](https://doi.org/10.1016/j.autcon.2026.106791), [ontology vận hành](https://doi.org/10.1016/j.jobe.2025.112802) và [hướng dẫn bảo tàng](https://doi.org/10.1016/j.daach.2026.e00585) gợi ý tách quan hệ, trạng thái và đánh giá trải nghiệm. Với một phòng, dùng quan hệ SQL thay vì triển khai toàn bộ [Brick](https://brickschema.org/) hay [DTDL](https://github.com/Azure/opendigitaltwins-dtdl). Tham khảo [RAGAS](https://arxiv.org/abs/2309.15217) để tách truy xuất khỏi chất lượng phát ngôn và [Web Speech](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) cho giới hạn nhận dạng.

Đối chiếu mã GitHub, không nhập mã hoặc tài sản. google/xr-objects (FindMainCamera.cs, MIT phần chính, giấy phép riêng từng thư viện) dùng Unity. Liza228ko/llm-virtual-museum-guide (agent_prompts.py) tách điều hướng và thông tin. mac999/ifc-graphrag (cli.py) cần nhập và làm giàu IFC. Hai kho sau chưa xác định quyền tái sử dụng. PROSLab/BIM-IoT-Assistant (agent.py, BSD-3-Clause) tách sinh đáp án khỏi UI. Cobbie là đầu mối cho phân vai và kiểm chứng công cụ. Xem đánh giá và giấy phép repo bên dưới. pixiv/three-vrm (VRMLoaderPlugin.ts) và met4citizen/TalkingHead (talkinghead.mjs) dùng MIT nhưng cần avatar và quyền riêng cho tài sản. VinAIResearch/PhoWhisper (BSD-3-Clause, chưa thấy mã suy luận Python ở kho gốc) và pnnbao97/VieNeu-TTS (Apache-2.0) cần kiểm tra riêng trọng số, độ trễ và quyền giọng trước khi cài.

## Đối chiếu nguồn Agentic Digital Twins

Đã đọc README và metadata GitHub của các repository trong bảng, dùng SHA làm checkpoint đọc lại. Tình trạng hoạt động dựa trên commit/pushed_at và cờ archive do GitHub trả, chưa benchmark vận hành. Một số host ngoài allowlist Cloud trả CONNECT 403. UNVERIFIED nghĩa là chưa đối chiếu ấn phẩm gốc trong lượt này. License kho mã không tự áp dụng cho dữ liệu, trọng số hoặc tài sản. Đối với các dự án điều phối, khả năng tiếng Việt phụ thuộc corpus và model được cấu hình. Các số chi phí do repo công bố dùng môi trường nguồn, P507 cần phép đo riêng.

| Nguồn và phạm vi xác minh | Kiến trúc, phù hợp P507 và quyết định đề xuất |
| --- | --- |
| Digital Twin Consortium, định nghĩa chính thức · **UNVERIFIED trực tiếp** | Host nguồn 403. Giữ dẫn chiếu hiện có dưới dạng nguồn cần kiểm lại, không bổ sung trích dẫn nguyên văn hoặc diễn giải mới từ lần truy cập thất bại. [DTC](https://www.digitaltwinconsortium.org/initiatives/the-definition-of-a-digital-twin/) |
| Agentic Digital Twins: A Taxonomy of Capabilities for Understanding Possible Futures · **UNVERIFIED** | arXiv bị chặn. Chưa xác minh tác giả, version, venue, DOI và nội dung. Chưa làm căn cứ phân loại hoặc chọn dependency. [arXiv 2601.18799](https://arxiv.org/abs/2601.18799) |
| Speaking with Objects: Conversational Agents’ Embodiment in Virtual Museums · **UNVERIFIED trực tiếp** | IEEE và DOI bị chặn. Tên/DOI trong hồ sơ trước vẫn là đầu mối. Chưa xác nhận tác giả, kết quả, license hay hiệu quả nhân vật, giữ như câu hỏi thiết kế cần kiểm. [IEEE record](https://ieeexplore.ieee.org/abstract/document/10765460) |
| SceneQueryPlanner · repo nghiên cứu `655d32b` (2026-11-30), không archive | README ghi Choi, Oh và Kim, Findings of EMNLP 2026, DOI 10.18653/2026.findings-emnlp.16. Trang nhà xuất bản UNVERIFIED. Ghép truy vấn scene graph động vào vòng lặp lập kế hoạch. Thiết lập repo thử GPU NVIDIA ≥24 GB cho 8B fp16, simulator và trọng số riêng; chưa có chất lượng tiếng Việt ở P507. MIT code chính và VirtualHome CC BY-NC-SA 4.0 theo README. **Kế thừa ý tưởng** truy vấn quan hệ từ Room Package và kiểm lại state version qua SQL. Hoãn port simulator/model. [Mã và citation](https://github.com/Choi-JaeWoo/SceneQueryPlanner/tree/655d32b27d92a6ad6f0afeb732fb81faabaf2938) · [ACL](https://aclanthology.org/2026.findings-emnlp.16/) |
| LongMemEval · benchmark `9e0b455` (2026-05-11), MIT, không archive | README ghi Di Wu, Hongwei Wang, Wenhao Yu, Yuwei Zhang, Kai-Wei Chang và Dong Yu, preprint 2024 arXiv 2410.10813, được nhận ICLR 2025 theo repo. Nguồn venue UNVERIFIED. Dùng oracle evidence theo phiên, cập nhật, câu ngoài ký ức và abstention. Corpus lớn và reader/context dài làm tăng RAM, storage và latency, một số lệnh mẫu dùng hosted. **Kế thừa rubric** với dữ liệu Việt synthetic độc lập, không nhập corpus. Repo cũng liên kết V2 cho agentic memory, mới xác minh tồn tại. [LongMemEval](https://github.com/xiaowu0162/LongMemEval/tree/9e0b455f4ef0e2ab8f2e582289761153549043fc) · [V2](https://github.com/xiaowu0162/LongMemEval-V2) |
| Eclipse Ditto · framework `d0050b3` (2026-12-23), EPL-2.0, không archive | Digital Twin IoT, tách Thing, policy, connectivity và sự kiện. Có cách chạy local qua container. Triển khai đầy đủ tăng dịch vụ, RAM và chi phí quản trị, không cung cấp STT/LLM tiếng Việt. **Kế thừa ranh giới** quyền và projection. Hoãn đưa vào Postgres/FastAPI vì đã có Catalog/state/outbox. [Eclipse Ditto](https://github.com/eclipse-ditto/ditto/tree/d0050b3d6456efbf41ce74bc97fb5c0034d69045) |
| LangGraph · thư viện `b792412` (2026-12-26), MIT, không archive | Điều phối graph có trạng thái, nhánh, checkpoint và memory. Có thể làm việc với Python/FastAPI và provider local qua tích hợp đã kiểm, thêm chi phí persistence/checkpoint và kiểm policy xóa/replay. Không buộc WebXR đổi đường dữ liệu. **Dự phòng có điều kiện** nếu state machine P507 phức tạp dần. [LangGraph](https://github.com/langchain-ai/langgraph/tree/b792412387b682fae4e5468f39e197d6bafccd52) |
| OpenAI Agents SDK · thư viện `a5c9c90` (2026-12-26), MIT, không archive | Agent loop, handoff, tool, guardrail, tracing. Cần đánh giá provider local và tắt/giới hạn trace xuất dữ liệu. Framework nhỏ nhưng inference, token, handoff và lưu trace chi phối chi phí. **Hoãn tích hợp**, tham khảo bàn giao vai và trace tối thiểu. [SDK Python](https://github.com/openai/openai-agents-python/tree/a5c9c90380becbdc8f5a882e08f911b6a845918f) |
| Cobbie · prototype IFC `892ba9e` (2026-10-21), README CC BY 4.0, không archive | Tách vai tạo/kiểm công cụ và trả lời. Benchmark 200 câu trên 10 IFC theo repo, cần file BIM và provider. Chưa xác minh bài/publisher hoặc quyền dữ liệu IFC. Sinh hàm Python và tập dependency không phù hợp runtime P507. **Kế thừa vai xác minh kết quả**, bỏ phương án tạo công cụ động. [Cobbie](https://github.com/sylvainHellin/cobbie/tree/892ba9e26c093136940f077f5ded79076c4d3a1c) |
| Web Speech · tài liệu MDN qua mã nguồn GitHub | Web Speech nhận dạng có thể dùng dịch vụ nền tảng, hoặc on-device ở trình duyệt và ngôn ngữ hỗ trợ. Phát tiếng Việt phụ thuộc danh sách voice. Client nhẹ, độ trễ/khả dụng theo thiết bị và mạng. **Opt-in cho pilot và fallback chữ**, đo thực tế trước khuyến nghị. [Nguồn MDN](https://github.com/mdn/content/blob/main/files/en-us/web/api/web_speech_api/using_the_web_speech_api/index.md) |
| PhoWhisper · `b06f193`, BSD-3-Clause, repo cập nhật 2024-11-12 | README của VinAI ghi ICLR 2024 Tiny Papers, ASR cho tiếng Việt với nhiều bản kích cỡ; venue/rights của trọng số cần kiểm riêng. Có thể chạy local qua pipeline, tải và RAM/CPU/GPU theo bản. **Thử có điều kiện** trên giọng Việt, tên/mã P507 và độ trễ; chưa chọn model. [PhoWhisper](https://github.com/VinAIResearch/PhoWhisper/tree/b06f1937995cfee75b9e4ad3e2ae0798faf1a562) |
| VieNeu-TTS · `385394a` (2026-12-25), Apache-2.0, không archive | Repo mô tả TTS tiếng Việt on-device, preset và streaming, chạy CPU/GPU tùy bản. Chưa xác thực số benchmark nguồn trên P507, điều kiện trọng số và voice. **Thử preset có quyền** sau duyệt, tránh sao chép giọng. [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS/tree/385394a40bfef67b7f8ee9a8880891f6c15fc28e) |
| whisper.cpp · `c331e9c` (2026-12-11), MIT, không archive | Runtime STT C/C++ local, CPU/GPU và quantization, bảng RAM/disk theo kích thước của Whisper. Chỉ thử trọng số đa ngôn ngữ để đánh giá tiếng Việt. **Dự phòng STT local** nếu pipeline tiếng Việt đầu tiên quá tốn tài nguyên. [whisper.cpp](https://github.com/ggml-org/whisper.cpp/tree/c331e9ca30b539cb5104150cabd654b6d6cd011c) |

### Kiểm tra nguồn sau review độc lập

- [arXiv 2601.18799](https://arxiv.org/abs/2601.18799), [2602.05826](https://arxiv.org/abs/2602.05826), [2612.35342](https://arxiv.org/abs/2612.35342), [2501.13956](https://arxiv.org/abs/2501.13956), [2512.16909](https://arxiv.org/abs/2512.16909), [2603.10285](https://arxiv.org/abs/2603.10285) **UNVERIFIED** trực tiếp. Cloud trả CONNECT 403. Chưa gán tiêu đề, tác giả hoặc venue cho các mã mới.
- LongMemEval: [arXiv 2410.10813](https://arxiv.org/abs/2410.10813) bị chặn. Đã đối chiếu lại sáu tác giả, năm bản thảo và ghi chú ICLR 2025 trong [repository tác giả](https://github.com/xiaowu0162/LongMemEval). Nội dung P507 dùng ý tưởng đánh giá theo phiên, update và abstention từ mô tả repo.
- SceneQueryPlanner: [ấn phẩm ACL](https://aclanthology.org/2026.findings-emnlp.16/) bị chặn. BibTeX gồm ba tác giả, venue và DOI đã đối chiếu với [repository tác giả](https://github.com/Choi-JaeWoo/SceneQueryPlanner). Xác minh DOI ở trang nhà xuất bản vẫn mở.
- Speaking with Objects: [DOI 10.1109/ISMAR62088.2024.00042](https://doi.org/10.1109/ISMAR62088.2024.00042) đã đối chiếu tên bài qua [IEEE](https://ieeexplore.ieee.org/abstract/document/10765460) và tác giả qua [bản công bố](https://downloads.webis.de/publications/papers/garcia_2024.pdf). Chỉ dùng để giải thích hai cách thể hiện đối tượng hội thoại. Hiệu quả tại P507 cần đo riêng.

Không có số đo CPU/GPU/RAM, dung lượng, p95 hoặc điểm tiếng Việt của các ứng viên trên P507 trong Gói 1. Trước khi chọn runtime, pin release/schema và license model/dataset, định cỡ tệp và RSS/VRAM thực, đo cold/warm và tranh chấp CPU/GPU với Viewer. Dùng cùng oracle tiếng Việt và budget, so với luật local, và đánh giá tự vận hành khi thiếu mạng. [Thiết kế D04](../design/D04-SDD.md#phương-án-c--thiết-kế-chờ-duyệt) · [Phương pháp D08](../testing/D08-TEST-RTM.md#thiết-kế-thực-nghiệm-agent-chờ-duyệt).

### Đối chiếu do reviewer độc lập cung cấp cho Gói 2

Reviewer độc lập xác minh nguồn định nghĩa của [Digital Twin Consortium](https://www.digitaltwinconsortium.org/initiatives/the-definition-of-a-digital-twin/) và danh tính tác giả [Agentic Digital Twins](https://arxiv.org/abs/2601.18799) gồm Christopher Burr, Mark Enzer, Jason Shepherd và David Wagg. Cùng lượt đó xác minh Choi, Oh, Kim và DOI [10.18653/2026.findings-emnlp.16](https://aclanthology.org/2026.findings-emnlp.16/), cùng Di Wu, Hongwei Wang, Wenhao Yu, Yuwei Zhang, Kai-Wei Chang, Dong Yu của [LongMemEval](https://arxiv.org/abs/2410.10813), ICLR 2025. Đây là provenance reviewer do chủ dự án cung cấp. Trạng thái truy cập trực tiếp trong Cloud và kết quả đối chiếu GitHub ở các bảng trên giữ nguyên.

### Ứng viên suy luận cục bộ cho Gói 3

- Tài liệu Qwen3 công bố biến thể 4B Instruct-2507 dùng hướng instruction, phù hợp làm ứng viên gợi ý cấu trúc ý định. Lượt này chỉ kiểm tài liệu kỹ thuật và đường dẫn model card từ kho tác giả. [README Qwen3](https://github.com/QwenLM/Qwen3/blob/7a2f61ffc7a20d47efcd2bf97f6f2bf52729042e/README.md)
- llama.cpp có server tương thích OpenAI và grammar GBNF cho output có cấu trúc. Dự kiến benchmark đầu vào tiếng Việt, định dạng schema, tốc độ, RSS/VRAM và ảnh hưởng khi Viewer dùng GPU. Grammar giúp kiểm định dạng; backend vẫn kiểm quyền, đích và tính đúng. [README llama.cpp](https://github.com/ggml-org/llama.cpp/blob/3aac6b7107c80316abaf2920ec48f579485fca27/README.md)

### Bổ sung cho thiết kế bộ phân tích cục bộ · Draft #52

[JSON Schema, Object](https://json-schema.org/understanding-json-schema/reference/object) giải thích thuộc tính bắt buộc và việc cấm khóa thừa. [Pydantic, Strict Mode](https://docs.pydantic.dev/latest/concepts/strict_mode/) mô tả kiểm kiểu nghiêm ngặt. Đây là tài liệu kỹ thuật cho bước kiểm cấu trúc. Máy chủ vẫn cần kiểm chứng câu hỏi với dữ liệu có quyền. Khả năng nhận `response_format` của máy chủ suy luận cụ thể còn phải đo khi chọn model.

### Đối chiếu bổ sung cho vòng xác nhận P507

Đã tra cứu [SceneQueryPlanner](https://aclanthology.org/2026.findings-emnlp.16/), [arXiv 2612.35342](https://arxiv.org/abs/2612.35342) và [DNative-Twin](https://arxiv.org/abs/2609.03787). Giữ nguyên lịch sử kiểm nguồn trong các môi trường trước. Hai bản arXiv dùng làm tham khảo thiết kế. Áp dụng giới hạn ở việc phân tách quyết định với dữ liệu vận hành, đối chiếu trạng thái mới và truy vết từng bước. D04 giải thích lựa chọn. Kết quả của các tác giả không được dùng làm số đo P507.

### Cơ sở thiết kế hội thoại tại vật, rà ngày 29/12/2026

[Chatty art labels, Digital Applications in Archaeology and Cultural Heritage, 2026](https://vbn.aau.dk/en/publications/chatty-art-labels-evaluation-of-a-conversational-museum-guide/) ghi nhận khó khăn khi đặt câu hỏi và khi nói ở nơi công cộng. Vì thế, người tham quan P507 luôn có đường nhập chữ và gợi ý tại vật. [Choi, Oh và Kim, Findings of EMNLP 2026](https://aclanthology.org/2026.findings-emnlp.16/) kết hợp thông tin đã biết với truy vấn môi trường. P507 áp dụng ý tưởng kiểm tra lại đích và nguồn khi khách hỏi tiếp. Đây là căn cứ thiết kế, không dùng kết quả của nghiên cứu khác làm điểm của P507.

### Rà soát kỹ thuật và nghiên cứu ngày 29/12/2026

- [Graph-GT-GPT, Automation in Construction, 2026](https://www.sciencedirect.com/science/article/pii/S0926580526000324) phân rã truy vấn theo tác vụ và ràng buộc đầu ra vào dữ liệu bản sao số. P507 giữ các mô-đun định tuyến, đọc và kiểm tra nguồn riêng. Với một phòng đã có khóa và quan hệ, chưa có phép đo cho thấy lợi ích của việc chuyển sang CSDL đồ thị.
- [Ollama structured outputs](https://github.com/ollama/ollama/blob/main/docs/capabilities/structured-outputs.mdx) gợi ý giới hạn phản hồi theo lược đồ. P507 vẫn kiểm kiểu, trích dẫn và đối tượng ở máy chủ. Tương thích API phải được thử với đúng phiên bản model.
- [Langfuse](https://github.com/langfuse/langfuse) là ví dụ về trace và đánh giá theo bộ dữ liệu. Chỉ học cách tách phép đo và bộ câu hỏi, giữ dữ liệu trong môi trường dự án. [pmndrs/xr](https://github.com/pmndrs/xr) dùng để đối chiếu cách tách đầu vào XR khỏi thao tác ứng dụng. Giữ runtime hiện có và chưa kết luận gì về kính thật.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) hướng dẫn về đích bấm và tiêu điểm. Kiểm bàn phím, màn hình hẹp và nút thao tác rõ nhãn. Chưa đánh giá tuân thủ đầy đủ.

### Lựa chọn cho hội thoại tại P507 ngày 29/12/2026

[Graph-GT-GPT, 2026](https://www.sciencedirect.com/science/article/pii/S0926580526000324) gợi ý tách nhiệm vụ và đối chiếu với dữ liệu bản sao. Tại P507 chỉ cho mô hình đề xuất một ý định đọc và trích nguyên văn chủ thể. Thông tin có thể thay đổi phải lấy từ bản ghi đang có hiệu lực. Chưa cần thêm CSDL đồ thị.

[Ollama](https://docs.ollama.com/capabilities/structured-outputs) và [llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) hỗ trợ ràng buộc phản hồi. Chọn giao diện chat tương thích OpenAI trên loopback, thử [Qwen2.5 0.5B](https://ollama.com/library/qwen2.5:0.5b) để giảm tải CPU. Kích thước nhỏ có thể làm sai cả ý định lẫn thực thể. Chỉ tính là thử với trọng số khi có phản hồi thật và kiểm tra kết quả từng lượt. [Nạp trước](https://docs.ollama.com/faq) để tách thời gian tải khỏi hạn trả lời.

[MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally) mô tả yêu cầu xử lý tại máy. Khả năng hỗ trợ phụ thuộc trình duyệt và gói tiếng Việt. [whisper.cpp trên WebAssembly](https://github.com/ggml-org/whisper.cpp/blob/master/examples/whisper.wasm/README.md) là hướng so sánh khi cần tự mang mô hình nhận dạng. Chưa đưa thêm trọng số vào tải trang 3D trước khi đo bộ nhớ và tốc độ.

[SpeechRecognition.available](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static) và [SpeechRecognition.install](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static) cung cấp cách kiểm và cài gói nhận dạng riêng cho trình duyệt hỗ trợ. Giữ thao tác tải tách khỏi yêu cầu thu âm, không tự bật dịch vụ thay thế nếu cài thất bại.

## P507 · Đối thoại và hiển thị 3D (30/12/2026)

- [Graph-GT-GPT, Automation in Construction (2026)](https://www.sciencedirect.com/science/article/pii/S0926580526000324) gợi ý truy xuất theo quan hệ trong công trình. P507 giữ liên kết hồ sơ và đối tượng hiện có, không suy ra dữ liệu cảm biến. So sánh hai thiết bị theo bằng chứng thuộc thử nghiệm riêng.
- [Chatty art labels (2026)](https://www.sciencedirect.com/science/article/pii/S2212054826000925) là nguồn tham khảo cho việc đánh giá hướng dẫn hội thoại. Cần đo việc người dùng hoàn thành tác vụ trong phòng, không suy từ số lượt hỏi.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) mục 2.4.11 và 2.5.8 định hướng tách vùng cuộn khỏi ô nhập và giữ điều khiển có thể tiếp cận. Kiểm riêng bàn phím và màn hình hẹp trước khi kết luận về khả năng tiếp cận.
- Đối chiếu [pmndrs/xr trên GitHub](https://github.com/pmndrs/xr) và Three.js về [ánh sáng bán cầu](https://threejs.org/docs/pages/HemisphereLight.html), [vật liệu chuẩn](https://threejs.org/docs/pages/MeshStandardMaterial.html). Giữ tích hợp XR hiện có, gom hình học theo khớp và dùng màu đỉnh để giảm số lượt vẽ. Không thêm mô hình tải ngoài hoặc đèn đổ bóng thứ hai.

## P507 · Sửa hồ sơ đồng thời (30/12/2026)

[MDN về HTTP 409](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/409) giải thích xung đột với trạng thái tài nguyên. Quản trị hiện khóa làm mới khi đang chỉnh sửa. Cho phép đọc lại để so sánh riêng khi xung đột, không tự ghi đè hoặc bỏ chốt phiên bản.

## Đối chiếu vận hành và dẫn đường hội thoại (30/12/2026)

- [Graph-GT-GPT, 2026](https://doi.org/10.1016/j.autcon.2026.106791) và [Chatty art labels, 2026](https://www.sciencedirect.com/science/article/pii/S2212054826000925). Áp dụng cách biểu diễn vai chịu trách nhiệm theo từng bước, giữ lựa chọn gõ và soạn sẵn khi khách không muốn nói. Không áp số đo từ nghiên cứu khác cho P507.
- [SpeechRecognition trên MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) và [hướng dẫn Windows của Ollama](https://github.com/ollama/ollama/blob/main/docs/windows.mdx). Tách khả năng nhận dạng tại máy, quyền thu, tổng hợp tiếng Việt, tình trạng mô hình và khả năng kết nối. Đọc được phụ đề không chứng minh đã nhận âm thanh.
- [React Three Fiber trên GitHub](https://github.com/pmndrs/react-three-fiber). Kiểm tra trên canvas thực khi thay góc nhìn, chưa quy đổi số lần render hoặc tốc độ phần mềm thành FPS trên kính.

## Đối chiếu cho lựa chọn thiết bị · 30/12/2026

- [Eclipse Ditto, tổng quan trên GitHub](https://github.com/eclipse-ditto/ditto-website/blob/master/intro-overview.html.md) mô tả trạng thái gần nhất và quyền truy cập cho từng vật. P507 dùng lại hình thức đối chiếu trạng thái theo từng mã, giữ PostgreSQL và cơ chế công khai riêng.
- [Agentic Neuro-Symbolic Planning and Commissioning for Human-in-the-Loop Industrial Robotics with Digital Twins](https://arxiv.org/abs/2606.08214), bản tiền công bố năm 2026. Tham khảo nguyên tắc kiểm tra tính khả thi và cho con người quyết định bước tiếp. Không áp dụng điều khiển robot hoặc suy rộng số đo.
- [MDN, SpeechRecognition.install](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static) phân biệt tải gói nhận dạng với việc bắt đầu thu. P507 tách cài gói, kiểm tra khả dụng và đồng ý dùng micro.

## Đối chiếu ngày 31/12/2026 · P507

Số thứ tự theo Chương 2 và danh mục tài liệu tham khảo của bản thảo. Các tiền ấn phẩm cung cấp giả thuyết thiết kế. Hai kho mã cung cấp ví dụ kỹ thuật. Không chuyển số đo của tác giả sang AIRC.

19. J. Pang, Z. Xie, H. Han, Y. He, J. Wang và G. Liu (2026). [DNative-Twin: Decision Graphs and Digital Twins for Reconstructable Agentic Decisions](https://arxiv.org/abs/2609.03787). Tiền ấn phẩm, 03/09.
20. Y. Kim, J. Kim, G. Ryu và T. Woo (2026). [Design and Field Validation of a VR-Based RAG Historical NPC: Knowledge Grounding and Persona Grounding Can Fail Independently](https://doi.org/10.3390/app162110707). Applied Sciences 16(21), 10707.
21. J. Roy (2026). [SCOPE-DT: Dependency-Aware Authority Containment and Recovery for Agentic Digital Twins](https://arxiv.org/abs/2611.38064). Tiền ấn phẩm, 26/11.
22. E. Guiffo Kaigom (2026). [From AI/machine learning to governed action: a datadriven microservice-based architecture for cognitive agentic digital twins](https://arxiv.org/abs/2612.35342). Tiền ấn phẩm, 21/12.
23. Eclipse Ditto. [Twin và live trong giao thức Ditto](https://github.com/eclipse-ditto/ditto-website/blob/master/intro-overview.html.md) và [phân biệt kênh](https://github.com/eclipse-ditto/ditto-website/blob/master/protocol-twinlive.html.md). Tài liệu triển khai, truy cập 31/12/2026.
24. Sierra Research. [τ²-bench, Evaluation](https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md). Tài liệu mã nguồn mở, truy cập 31/12/2026.

Đọc cùng Burr và cộng sự [16] về vị trí năng lực tác tử, mức gắn kết, sự tiến hóa và Pan và cộng sự [17] về phân rã truy vấn đồ thị. Sự phụ thuộc vào trạng thái của cả máy gốc và máy thay thế là căn cứ chọn phép thử đổi ánh xạ giữa hai lượt. Phân biệt lỗi sai vai, sai thông tin và sai đích theo [20,24]. Không thêm nền tảng IoT, kho đồ thị hoặc dịch vụ bên ngoài.
