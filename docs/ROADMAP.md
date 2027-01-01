# Roadmap 2.0 — DATN-AIRC-WebXR

**Sau review 245153f.** Ưu tiên ngăn ghi đè khi mất mốc liên tab, phân biệt chậm đóng kết nối với chậm thoát CLI và kiểm lại cách hỏi công dụng, vai trò hướng dẫn, thiết bị thay thế. Chưa đóng 13 KPI. Giữ điều kiện review đúng SHA.

**M4 và TC-18 · PARTIAL.** Kiểm lại lỗi ghi ngoại tuyến và cách ly phòng theo [D08](testing/D08-TEST-RTM.md). Giữ nguyên thứ tự milestone và các điều kiện thực địa.

**01/01/2027 · P507.** Chặn chỉ dẫn sai phòng khi mã phòng viết tách, viết tắt hoặc kèm hậu tố. Đối soát qua TC-18 trước khi nghiệm thu #52. Giữ nguyên yêu cầu đánh giá độc lập.

**01/01/2027 · Nghiệm thu #52.** Kiểm lại thao tác nhiều tab và ca cập nhật CLI theo [D08](testing/D08-TEST-RTM.md). Giữ mốc 10 giây, 13 KPI, yêu cầu đánh giá độc lập và phạm vi P507.

**01/01/2027 · Sau c93b12e.** [D08](testing/D08-TEST-RTM.md) ghi nhận M4 đạt 10 lượt liên tiếp, ngắt và phục hồi PostgreSQL đạt trong bộ đầy đủ. M4 vẫn PARTIAL vì phạm vi kiểm tra nhiều tab có giới hạn. Luồng cập nhật riêng còn gặp quá hạn khi chạy đồng thời. Ưu tiên review độc lập, bộ câu hỏi độc lập và thực nghiệm trên thiết bị thật. Giữ nguyên 13 KPI, M6 BLOCKED. Các mốc dưới đây dùng để truy vết.

**01/01/2027 · Sau 30ef02b.** Hoàn thiện bảo vệ hàng đợi M4 khi đóng tab, kiểm tra gián đoạn PostgreSQL, Product R5 có WebGL và tư vấn thiết bị P507 theo trạng thái. Giữ M4 PARTIAL và M6 BLOCKED cho đến khi có bằng chứng tương ứng. Giữ 13 KPI và tách các thử nghiệm mô phỏng khỏi khảo sát độc lập.

**01/01/2027 · M4 PARTIAL.** Ưu tiên kiểm lại ghi đồng thời khi đồng hồ trong localStorage chậm hơn lần ghi của tab kia. Đối chiếu riêng lỗi đóng thông tin và khởi động lại API theo [D08](testing/D08-TEST-RTM.md).

**01/01/2027 · M4 và Product vẫn PARTIAL.** [Đối soát Windows](testing/D08-TEST-RTM.md) đã bao phủ một phiên R5 có WebGL ở `f772164`. Cần xem chuỗi chạy M4 theo SHA và lỗi sẵn sàng khi máy có tải trước khi nghiệm thu. Giữ điều kiện thực địa, thiết bị và 13 KPI.

**Tiếp sau 23b293e.** Tách hai việc có thể kiểm độc lập. UC-22 cần kiểm tra cách hỏi cùng nghĩa, đúng đối tượng và phòng. M4 cần tái hiện hai tab ngoại tuyến, phân biệt thời gian sẵn sàng của API với thiếu sự kiện, đối chiếu từng ID sau gửi lại. Giữ M3–M5 và M7 PARTIAL, M6 BLOCKED. Dùng một phiên Product có WebGL để đối soát tiếp, sau đó đánh giá trên tập độc lập. Giữ nguyên 13 KPI.

**31/12/2026 · Sau 3904347.** M3–M5 và M7 tiếp tục PARTIAL, M6 BLOCKED. Đã có kiểm tra phụ thuộc của đề xuất UC-22, thử giao diện hẹp và kiểm sơ bộ phiếu khảo sát. Ưu tiên đối soát luồng Product, kiểm chứng trên thiết bị đích, xin quyền và kiểm kê hai phòng tiếp theo. [Điều kiện thực địa](m6/README.md) · [Hồ sơ hiện tại](PROJECT_STATUS.md).

**Cập nhật 31/12/2026.** M3–M5 và M7 vẫn PARTIAL. M6 còn BLOCKED. Đối chứng DEC-P507-08 bổ sung kiểm tra theo vai và số lượt thành công có hồ sơ. Giữ 13 KPI, cần đo thực địa riêng cho ba phòng và thiết bị đại diện. [Trạng thái](PROJECT_STATUS.md).

**Roadmap 2.0 · APPROVED.** Chủ dự án phê duyệt kế hoạch M0–M7 ngày 18/11/2026 qua trao đổi ChatGPT. Phạm vi phê duyệt là kế hoạch và quy tắc quản lý tiến độ. Các task và feature vẫn cần quyền tương ứng. Roadmap đã được nghiệm thu và tích hợp qua [PR #16](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/16). Đọc [PROJECT_STATUS](PROJECT_STATUS.md) để biết trạng thái triển khai, baseline P507 synthetic đã tích hợp qua PR #39 và các điều kiện nghiệm thu.

Ưu tiên P507 và MT1–MT3. Xem [hiện trạng](PROJECT_STATUS.md) và điều kiện nghiệm thu từng mốc bên dưới.

Mobile WebXR và Guest Preview thuộc M5. PR #43 đã tích hợp cấu hình Guest đọc riêng, vòng đời WebXR và kiểm thử hồi quy. Cấu hình dùng baseline R5 Compact và quy trình nghiệm thu vật lý hiện hành. Quyền công bố P507 và bằng chứng Galaxy A17 5G tiếp tục mở. [Trạng thái dự án](PROJECT_STATUS.md).

## Thứ tự thực hiện

Hồ sơ 1.5 cập nhật đặc tả, ca kiểm thử và hướng dẫn tiếp quản theo các mốc bên dưới. Phạm vi nghiệm thu tiếp tục căn cứ tám milestone và quy trình KPI ban đầu. [Chỉ mục hồ sơ](README.md).

1. Chuẩn hóa repository.
2. Đơn giản hóa khởi chạy website.
3. Chủ dự án trải nghiệm P507.
4. Hoàn thiện P507 và xử lý findings.
5. Chốt baseline tích hợp P507 synthetic. Đã tích hợp tại `1f8f67d` qua [PR #39](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/39).
6. Mở rộng phòng và thực nghiệm.

Chủ dự án áp dụng Product-first, Data-driven, Incremental Delivery và Human-in-the-loop. Mỗi phần chạy được được kiểm chứng trực tiếp trên sản phẩm trước khi chủ dự án quyết định nghiệm thu. Thứ tự này nằm trong tám milestone hiện hành và tuân theo DoD, dependency và [KPI gốc](02-requirements-kpi.md).

Các snapshot nghiệm thu M4/M5, quyền thực hiện #30 và checkpoint PR #32, #34–#38 có tại [Roadmap trước chuẩn hóa](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/711627f49185ab797e91a6d1b53b0fa56c6705ee/docs/ROADMAP.md).

## Source of truth và thứ tự ưu tiên

**Tài liệu này là nguồn chính thức, hiện hành và duy nhất của roadmap.** Chỉ có tám milestone cấp dự án M0–M7; không tạo milestone bổ sung hoặc biến work item/checkpoint thành milestone.

1. Quyết định có thẩm quyền mới nhất và task được chủ dự án phê duyệt xác định quyền/phạm vi; ghi thay đổi vào decision log trước triển khai. Quyền AIRC và nghiệm thu học thuật thuộc người có thẩm quyền tương ứng.
2. [Requirements/KPI](02-requirements-kpi.md) giữ các ngưỡng gốc; [ADR-0001 ACCEPTED](decisions/0001-technology-options.md) giữ stack/kiến trúc. Roadmap không tự thay KPI, quyền dữ liệu hay ADR.
3. ROADMAP quản lý milestone, DoD, phụ thuộc và quyết định kế hoạch; [PROJECT_STATUS](PROJECT_STATUS.md) quản lý snapshot, nghiệm thu và GitHub live theo SHA. [AGENTS](../AGENTS.md) quy định thực thi, deviation guard và đồng bộ. README chỉ dẫn đường.
4. Acceptance/evidence/PR/commit là nguồn truy xuất kết quả từng checkpoint; nguồn mới chỉ thay kết luận cũ trong phạm vi được duyệt. Nội dung trên PR chưa merge phải phân biệt với main; tài liệu lịch sử không cấp quyền tiếp tục.

Nếu có xung đột chưa có quyết định, nêu nguồn, thời điểm, tác động và chờ quyết định cần thiết theo AGENTS; không tự chọn cách hiểu hoặc hạ tiêu chí. Không dùng phần trăm tiến độ không có cơ sở.

## Ngữ nghĩa trạng thái

| Chiều | Giá trị và điều kiện |
| --- | --- |
| `plan_status` | `PROPOSED` hoặc `APPROVED`; kế hoạch M0–M7 hiện APPROVED |
| `execution_status` | `PLANNED`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`; phản ánh việc làm/đánh giá, không gộp blocker vào đây |
| `dependency_status` | `NONE`, `PARTIAL`, `BLOCKED`; ghi dependency cụ thể bên cạnh |
| Trạng thái công việc/PR | `IMPLEMENTED` = có source; `TECHNICAL_PASS` = checks xác định trên SHA đạt; `ACCEPTED` = có quyết định nghiệm thu trong phạm vi; `MERGED` = GitHub xác nhận tích hợp; `PARTIAL/FAIL` = thiếu/không đạt tiêu chí |

Draft/open/merged là trạng thái GitHub riêng. Green CI không thay ACCEPTED hoặc MERGED. DONE cần DoD đạt, quyết định nghiệm thu và trạng thái tích hợp rõ ràng; không kết luận chỉ vì có mã. Kết luận review PASS/PARTIAL/FAIL/BLOCKED không thay các enum ba chiều trên.

## Tổng quan tám milestone

Ngày last verified trong bảng là ngày đối chiếu kế hoạch/snapshot, không phải ngày hoàn thành KPI.

| Milestone | Mục tiêu | Plan approval | Execution status | Dependency flag | Dependencies | DoD summary | Evidence/PR | Blockers | Next action | Last verified |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M0 | Nghiên cứu, lựa chọn công nghệ và nền tảng | APPROVED | DONE | NONE | Đề bài và quyền task M0 | Nghiên cứu, PoC, ADR, foundation đã nghiệm thu/tích hợp | PR #6/#7/#8, acceptance bên dưới | Không còn blocker trong DoD M0; blocker thực địa chuyển tiếp | Bảo toàn lịch sử | 2026-11-18 |
| M1 | Prototype hệ thống và luồng dữ liệu synthetic | APPROVED | DONE | NONE | M0 | Catalog, state/realtime, vertical slice synthetic đã tích hợp | PR #9/#10/#11, acceptance bên dưới | Không phải real Digital Twin hoặc visitor tracking | Tái sử dụng baseline theo task được giao | 2026-11-18 |
| M2 | Prototype 3D tương tác phòng P507 | APPROVED | DONE | NONE_IN_APPROVED_DOD | M0 → M1; bảo toàn R4 lịch sử; R5 là baseline hiện hành | 7/7 DoD prototype chức năng đã được ChatGPT review ở đúng HEAD và merge; không chứng nhận fidelity/hardware/XR | [PR #24 MERGED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/24) head `b0a4e0f6`, merge `0b727a06`; [M2 final matrix](3d-production/P507-M2-FINAL-ACCEPTANCE.md); [PR #21](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/21), [PR #23](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/23) | #22 OPEN: App CI chưa chạy/thực hiện quyền; #20/#33 OPEN: hình thức R5 đã được chủ dự án chấp nhận; kích thước/vị trí và lưu thông thực địa còn chờ; physical-mobile/GPU30/VR72 và AIRC real data chưa nghiệm thu | M3 technical slice đã MERGED qua PR #25 (full field DoD còn BLOCKED #2/#3); #22 giữ OPEN, không tự mở M4 | 2026-11-19 |
| M3 | Tích hợp Digital Twin và dữ liệu P507 | APPROVED | IN_PROGRESS | BLOCKED | M1/M2 DONE; manual-first Admin được owner duyệt; quyền/nguồn thực #2/#3 | Stable mapping, 3 trạng thái có nguồn thật, realtime/freshness, source → UI và evidence/quyền | [PR #25 MERGED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25), [PR #46](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/46), [PR #47](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/47) (`44f428a`); [M3 acceptance](m3/P507-M3-INTEGRATION.md); [D08](testing/D08-TEST-RTM.md) | Mapping lịch sử 121/121, R5 150/150. Shared Viewer Admin 513c8bf là mốc tích hợp trước review. 05cf80d đạt 8/8 ca E2E với PostgreSQL tạm và dữ liệu synthetic, còn chờ review độc lập; **FULL_DOD_BLOCKED #2/#3** (inventory thật, ba quan sát thật, cadence và disclosure quyền chưa có) | Nghiệm thu độc lập phần tích hợp Shared Viewer trong Admin; xác nhận nguồn → UI thực và quyền dữ liệu (#2/#3) trước M3 DONE. | 2026-12-13 |
| M4 | Lưu vết trải nghiệm và báo cáo phiên | APPROVED | IN_PROGRESS | BLOCKED | M1 + synthetic interaction DONE; real visitor data policy not approved | Sessions/events persistence, opt-in, expiry, retry/idempotency/recovery, restricted reports/export, independent oracle | [PR #28 MERGED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/28) merge `05a60e8b`; [independent final technical review](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/28#pullrequestreview-5975532440); [M4 runbook](m4/VISITOR-SESSIONS.md); 49 web + 75 API unit + 86 PostgreSQL PASS | TECHNICAL_ACCEPTED synthetic/local; full DoD BLOCKED for consent/identity/retention/access/deletion; correction terminal capacity đã merge trong PR #32; P507 Visitor/Questions/Feedback local synthetic đã tích hợp qua #39; policy cho dữ liệu thật và nghiệm thu KPI M6 còn mở | Xem quyết định chủ dự án trong PROJECT_STATUS và Visitor Policy | 2026-12-02 |
| M5 | Tích hợp WebXR AR/VR | APPROVED | IN_PROGRESS | DEVICE_BLOCKED | M2 prototype đã nghiệm thu; R5 Compact là baseline P507 synthetic; #4/#5 còn mở | Web3D P507, VR/AR lifecycle/interaction/fallback plus native hardware evidence | [PR #31 MERGED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/31) merge `aeffe01a8b3a`; [independent M5 final review](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/31#pullrequestreview-5977083763); [runbook M5](m5/P507-WEBXR.md); [PR #43 MERGED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/43) tích hợp Mobile WebXR và Guest Preview dùng R5; [D08](testing/D08-TEST-RTM.md) ghi phạm vi software và emulation | TECHNICAL_ACCEPTED synthetic DEV/loopback; FULL_DOD_DEVICE_BLOCKED #4/#5; no physical AR/VR, hardware 30/72 FPS or KPI PASS; #22 CI vault jobs still SKIPPED | [Post-M5 consolidated M0–M5 gaps #30](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/30) đã có triển khai merged #32; R5 synthetic đã tích hợp qua #39; M6 chờ thực địa | 2026-12-02 |
| M6 | Mở rộng không gian và nghiệm thu MT1–MT3 | APPROVED | PLANNED | BLOCKED | M3/M4/M5; ≥3 phòng thật; protocol KPI | Toàn bộ MT1–MT3 có evidence và nghiệm thu | [KPI](02-requirements-kpi.md); [one authorized post-M5 M0–M5 closure #30](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/30) (20/11/2026) merged #32; Room Package readiness #37 được đưa vào #39 | SCOPE_BLOCKED: #1 plus field rights #2/#3, hardware #4/#5, #20/#22 and policies; no KPI PASS assumed | Xác minh điều kiện thực địa và protocol với chủ dự án/giảng viên | 2026-12-02 |
| M7 | Hoàn thiện luận văn, demo và bảo vệ | APPROVED | PLANNED | PARTIAL | Kết quả/evidence các milestone; yêu cầu giảng viên | Luận văn, demo, hướng dẫn, rehearsal/bảo vệ có căn cứ | Chưa có deliverable nghiệm thu M7 | Biểu mẫu/lịch và kết quả M6 chưa sẵn sàng | [Bản thảo và kịch bản demo](m7/THESIS-AND-DEMO.md) hỗ trợ chuẩn bị. Word lần 4 bàn giao riêng. Bản thảo Markdown đã đối chiếu tài liệu mẫu, còn duyệt hình thức HUS và bằng chứng M6 | 2026-11-18 |

## Definition of Done có thể kiểm chứng

### M0 — Nghiên cứu, lựa chọn công nghệ và nền tảng (DONE / MERGED)

Giữ nguyên M0-A/B1/B2 theo PR #6/#7/#8: nghiên cứu có nguồn, capability checker và regression; hai PoC renderer synthetic có evidence/browser và giới hạn; ADR-0001 ACCEPTED, foundation và runbooks. DoD/acceptance, commit/CI và quyết định lịch sử được dẫn trong bảng lịch sử bên dưới; không chạy lại hoặc gán metrics cũ sang SHA mới. DONE cho phạm vi M0, không phải KPI sản phẩm.

### M1 — Prototype hệ thống và luồng dữ liệu synthetic (DONE / MERGED)

Giữ M1-A/B/C theo PR #9/#10/#11: Catalog và constraints/migrations được phép, state/realtime/history/outbox, bounded atomic snapshots và vertical slice PostgreSQL → API → browser/scene/panel. Evidence/acceptance lịch sử bên dưới kiểm logic, PostgreSQL/TCP/Chrome theo SHA. **M1 không là real Digital Twin P507; state history không là visitor tracking.**

### M2 — Prototype 3D tương tác phòng P507 (DONE — FUNCTIONAL PROTOTYPE SCOPE, 2026-11-19)

**Nghiệm thu prototype chức năng (19/11/2026):** [PR #24](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/24) MERGED vào main tại `0b727a06aef0773063dd4427a066054a3a87cd7d` sau độc lập review HEAD `b0a4e0f6f8d48053a470cbf5f20f9f44e5bc7d45`. **7/7 M2 DoD đạt trong phạm vi một prototype P507 tương tác**, theo [M2 FINAL ACCEPTANCE MATRIX](3d-production/P507-M2-FINAL-ACCEPTANCE.md): vault owner-local original restore, E0 contract/121 IDs, E1 Chrome 15/15, selection/panel provisional, error/recovery, desktop/responsive/fallback evidence và ChatGPT nghiệm thu. CI tại HEAD: **13 SUCCESS (2 chỉ báo status) + 2 privileged App SKIPPED; 0 FAIL**; không gọi App token restore PASS. Ảnh/bộ bằng chứng Windows final HEAD được Codex lưu local và đưa báo cáo định lượng trong PR; reviewer không trực tiếp xem ảnh của gói local final. #22 vận hành CI vẫn OPEN, #20 owner-deferred; `G1_CIRCULATION=PARTIAL`, `G2_VISUAL=PENDING_OWNER_APPROVAL`; không ký nghiệm thu 1:1, physical phone/touch, GPU30/VR72 hay nguồn AIRC thực. Phần thực địa M3 còn phụ thuộc #2/#3.

**AS-OF trước PR #24 (lịch sử):**

**Sau PR #21:** P507 R4/E0/E1 đã nằm trên `main` ở `42a34979`. E0 reference và Chrome E1 15/15 smoke PASS trong phạm vi PR #21, owner-private vault remote restore đã được Codex xác minh bằng evidence và GitHub xác nhận object archive tồn tại trong PRIVATE repo. **Không** công nhận G2 visual/fidelity, full circulation, 30FPS/VR72/mobile/XR hay MT1–MT3. CI post-expiry [#22](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/22) còn BLOCKED, R4 vẫn provisional; M2 chưa DONE.

**AS-OF trước nghiệm thu 19/11:** PR #24 từng là Draft closure candidate. Đã được đánh giá/merge; trạng thái hiện hành ở bản tóm tắt nghiệm thu prototype chức năng phía trên. #22 App activation vẫn chưa hoàn thành, #20 vẫn hoãn.

**Definition of Done M2 bên dưới vẫn hiện hành.** Những đoạn mô tả PR #21 còn Draft/chưa có trên main trong phần giải trình cũ là **snapshot AS-OF trước merge**, không phải trạng thái hiện tại.

Từng tiêu chí cần expected/actual, build/asset SHA hoặc hash, môi trường và kết luận review:

1. Frozen GLB, manifest và source có hash/provenance tái lập được; ghi source SHA khác checkout merge SHA. Dùng R4 provisional đã được owner cho phép cho thử chức năng; không tự thay lock/baseline.
2. E0 validation contract được duyệt; actual geometry, stable ID/ancestor mapping, units/axes, identity transform, floor/room/openings và oriented proxy/spawn/navigation hard checks PASS. Báo pre/post export drift riêng; không tăng tolerance hoặc bỏ lỗi để tuyên bố PASS. Source PR #15 scoped TECHNICAL_PASS; integration E0 actual Chrome PASS on clean `69176aa`, final HEAD evidence linked below.
3. E1 thực thi trong Chrome/browser thật, tải asset và render không bị chặn ở E0; test WASD/mouse/reset, lifecycle và collision, ghi rõ tuyến đi được/không đi được. Source/unit PASS riêng không chứng minh walkthrough.
4. Chọn logical ID và Information Panel đúng dữ liệu có provenance; không đếm mesh thành object hoặc gọi metadata provisional là real_verified.
5. Loading/unsupported/error/retry/recovery được kiểm bằng kịch bản expected/actual, có ảnh/log lỗi và kết quả sau recovery.
6. Browser walkthrough có ảnh/video đã sanitize, logs và số đo hiệu năng cơ bản với browser/OS/GPU/viewport/build/asset, raw samples và giới hạn. Review desktop/mobile/fallback trong phạm vi prototype; viewport emulation phải ghi rõ.
7. ChatGPT nghiệm thu độc lập chức năng P507; owner quyết định tích hợp; cập nhật ROADMAP/PROJECT_STATUS cùng PR/HEAD/CI/evidence và trạng thái branch/main.

AS-OF trước PR #21, bằng chứng tại thời điểm đó: G0 đã merge; R4 và E0/E1 từng chỉ có trên PR chưa merge: [G0 tại c0eff075](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/c0eff0755d2d058b38944de60f40fb17387f2a91/docs/3d-production/P507-G0-PRODUCTION-SPEC.md), [R4 freeze tại acd21c62](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/acd21c62c24b94d7dda4bbf25c80fe0b4224cc31/docs/3d-production/P507-G1-G2-R4-VIRTUAL-FREEZE.md), [asset handoff](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/acd21c62c24b94d7dda4bbf25c80fe0b4224cc31/docs/3d-production/P507-WEBXR-ASSET-HANDOFF.md), [E0/E1 report tại 43a38286](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/43a3828654ca90a8a1d1a05750c4f06e36f6bba6/docs/3d-production/P507-WEBXR-E0-E1-EXPERIMENT.md), [TV diagnostic](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/43a3828654ca90a8a1d1a05750c4f06e36f6bba6/docs/3d-production/P507-E0-TV-BOUNDS-DIAGNOSTIC.md). Các evidence chưa đủ nghiệm thu M2; CI hiện hành nằm trong STATUS. Evidence mới sau correction cần gắn đúng HEAD và quyết định nghiệm thu, không chỉ thêm mã.

**M2 không đòi đủ ba phòng, dữ liệu AIRC thật, visitor persistence, headset, VR72 hoặc G2 visual hoàn thiện.** Issue #1 không chặn E0/E1/nghiệm thu prototype chức năng. R4 không là photorealistic hay bản sao AIRC hoàn thiện. `G2_VISUAL=PENDING_OWNER_APPROVAL`; không cần G2 visual PASS trước desktop E1. Visual sign-off, quyền ảnh/nhãn và fidelity đánh giá riêng trước demo/nghiệm thu cuối; không tự mở G3.

#### AS-OF 18/11 trước merge — M2 integration work item #19 (historical)

Owner explicitly approved [Issue #19](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/19): integrate reviewed R4/E0/E1 into a new branch from main `458569026edc917fa38d945ecd190bd4574b925f`, fix diagnostic exit status, verify offline demo and update current progress in this same PR. Branch `integrate/m2-p507-issue-19`, history-preserving merge `3f06344`; [Draft PR #21](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/21)/final HEAD/checks linked from [integration evidence](3d-production/P507-M2-INTEGRATION-19.md). Source #14 `acd21c62` and #15 `c3c8002` remain Draft and unchanged. Main does not yet contain this feature.

Integration IN_REVIEW; initial 76 G1/G2 +18 E0/diagnostic/reference Python and frozen six hashes PASS, clean `69176aa` local E0 Chrome PASS and E1 15/15 PASS; final HEAD/CI results are recorded in Draft PR #21 and the integration report. Reviewed #15 scoped E0/E1 technical acceptance remains historical source evidence, not final integration certification. Diagnostic negative regression rejects final ROOT_CAUSE_UNRESOLVED; real same-version CLI CI [44247798568](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/44247798568) confirms exit0 for matching and exit1 for both Three mismatches on clean `69176aa`. Current [runbook](../experiments/p507-webxr/README.md) opens standalone Vite E1 without M1 backend. Original artifact expires 24/11/2026 14:46:36 Asia/Saigon; authorized permanent storage absent, durable reproducibility BLOCKED pending owner decision. See report for exact tests and M2 DoD assessment.

Owner-deferred [Issue #20](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/20) retains chair-row circulation, dimensions and placement discrepancies. No frozen source/asset lock/survey/collision modification permitted. G1_CIRCULATION=PARTIAL; G2_VISUAL=PENDING_OWNER_APPROVAL; no physical-GPU30/VR72 acceptance. **M2 remains IN_PROGRESS**, Roadmap 2.0 APPROVED with exactly M0–M7; M3–M7 states/dependencies unchanged. Independent ChatGPT review is the next gate; Codex stops at Draft PR.

#### Owner-approved R4 preservation — 18/11/2026

[Decision](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/21#issuecomment-6973024761) permits separate PRIVATE owner vault and clean independent restore within current M2/#19, same Draft PR21. Original ZIP11369216bytes/SHA256 `4255b199c6892c53b6709b1c66ce873cbcb4088dfa8ecef679a8e3e4713249f8` preserved at [vault](https://github.com/duyanhtr130905/DATN-AIRC-WebXR-asset-vault) commit `908a5cbb1f77b75b28666fd424cbd85f2aba4c1f`; six frozen hashes unchanged, privacy checked before/after upload. [Restore evidence](3d-production/P507-R4-PRESERVATION.md) records runbook/tests and exact final HEAD via PR21. Earlier absent-storage statements are AS-OF before this approval; independent owner remote restore PASS at clean `193720b` (archive/all28members/six hashes/reference/E0/E1 15groups), numeric evidence in linked report. Final documentation HEAD repeats restore and CI, exact SHA/results in PR21. CI cross-repo remains BLOCKED without separately approved credential/access; no PAT/secret granted, original CI artifact expires24/11/2026. M2 IN_PROGRESS, #20 DEFERRED, circulation PARTIAL/visual PENDING; M3–M7 dependencies unchanged. Existing corrected M2 dependency row retained. Next independent ChatGPT review; no autonomous merge/M3.

#### AS-OF trước merge PR #24 — Issue22 secure private-vault CI, 18/11/2026

Owner authorized implementation/tests/runbook/Draft PR, not App/PAT/secrets/grants. New branch `feat/m2-secure-vault-ci-22` from main42a34979; reviewed PR23 snapshot0f63a671 preserved/reconciled while PR23 remains Draft, not merged. PR21 MERGED/#19 CLOSED; #22 current. [Security/functional report](3d-production/P507-ISSUE22-SECURE-CI.md) records separate App identity/selected installation/Contents-read token, main-only protected environment, immutable restore and no artifact fallback. **App CI actual proof BLOCKED / SECURITY_APPROVAL_REQUIRED**; credentials/protected environment not configured. Legacy actual Chrome checks do not close this gate. Exact final HEAD/checks/evidence in [Draft PR24](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/24); owner-remote checkpoint6ed7c82 E0/E1 15/15 and responsive390/768 PASS (not App proof); precommit30Python+13Node security tests PASS, responsive emulation rendering PASS, full mobile navigation PARTIAL, no physical-device/GPU KPI certification. M2 stays IN_PROGRESS, #20 DEFERRED/circulation PARTIAL/visual PENDING, M3 PLANNED/DEPENDENCY_BLOCKED; M3–M7 states/dependencies and existing DoD unchanged. Next security review then owner-only configuration approval, no autonomous merge/M3.

### M3 — Tích hợp Digital Twin và dữ liệu P507 (IN_PROGRESS — technical accepted / field blocked)

Mapping stable survey IDs ↔ Catalog/API/Information Panel được kiểm không thiếu/trùng/sai room; nguồn/quyền và owner/cadence/timestamps của room_schedule, equipment_status, exhibit_info được xác nhận. Chạy end-to-end từng loại từ nguồn → API/realtime → UI với raw traces; kiểm freshness/stale/error/reconnect và recovery. Evidence pack gồm source matrix có quyền, mapping revision, test scripts/logs, build SHA và nghiệm thu. Synthetic tiếp tục mang nhãn synthetic, không chuyển thành `real_verified`. M1 generic slice và metadata chọn object của M2 không chứng minh M3 hoàn thành.

**Thiết kế và tích hợp M3 · 13/12/2026.** Backend ghi Admin → PostgreSQL → WebSocket riêng `admin.invalidate` → snapshot đã hợp nhất qua PR #46 (`3402d0b`) và PR #47 (`44f428a`). Shared Viewer theo UUID trong phạm vi Admin đã được tích hợp và kiểm với PostgreSQL tạm + fixture có nhãn; giữ nguyên hình học R5 và cách ly Guest. [Hồ sơ 1.8](README.md) · [Phạm vi hoãn](decisions/P507-MANAGED-DIGITAL-TWIN.md).

**Quyết định ngày 19/11/2026.** Ưu tiên hoàn thiện và nghiệm thu M3 vào thời điểm đó. Phạm vi demo tham quan được duyệt riêng theo M4/M5. M3 giữ IN_PROGRESS/BLOCKED cho đến khi đủ inventory thực, nguồn và quyền #2/#3, cùng trace nguồn → UI. DoD và KPI giữ nguyên.

**Technical acceptance (2026-11-19):** Owner-authorized [PR #25](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25) has MERGED at `ba5139d34de1454029d9b71958123f2d5aec1375` after independent technical [review](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25#pullrequestreview-5971384295) of exact head `a7acadc951ab554360606d324cc427da354ec090`. Admin manual-first (protected login, private Catalog, provenance, three state types, State/History/Outbox/WS, two-tab invalidation) is **TECHNICAL_ACCEPTED in synthetic/provisional local scope**, not M3 full DoD. 121 placed R4 IDs stay mapped. Existing [source matrix](m3/P507-DATA-SOURCE-MATRIX.md) distinguishes fixture from owner-entered data. Inventory of small items, representative real entries for all three types, manual operating cadence, confirmed provenance/permission to use in demo/thesis or publish, and real source→UI traces are **PENDING (#2/#3)**. Not real_verified, no source-to-render KPI claim, no deployment in the PR #25 scope.

### M4 — Lưu vết trải nghiệm và báo cáo phiên (IN_PROGRESS / POLICY_BLOCKED)

Visitor session/event contract, schema và quyền ghi/export được duyệt; chính sách consent/identity/retention/xóa rõ trước thu thập. Tests chứng minh persistent storage, retry/dedupe/order/offline/reload/recovery kể cả storage bị chặn/token hết hạn. Oracle event IDs độc lập đối chiếu expected/actual/missing/duplicate; CSV/JSON tái tính từ raw records được. Evidence gồm thiết kế đã duyệt, migration/guard review nếu có, test reports/database traces đã sanitize và mẫu export có nhãn. Không dùng state_history/outbox M1 thay visitor tracking; tỷ lệ ≥99% và ≥50 phiên nghiệm thu đầy đủ tại M6.

### M5 — Tích hợp WebXR AR/VR (IN_PROGRESS / DEVICE_BLOCKED)

Protocol/thiết bị được duyệt; user gesture/permissions, requestSession, input/navigation/interactions, enter/exit/re-entry/cleanup và denied/unsupported fallback được thử có expected/actual. Chạy AR/VR trên thiết bị thật đã chọn; evidence pack ghi model/OS/browser/XR runtime/build/asset, video/log lifecycle và raw performance/frame timing. Emulator chỉ là evidence phát triển, không thay thiết bị thật hay VR72. Thiếu thiết bị ghi BLOCKED, không tự bỏ KPI.

### M6 — Mở rộng không gian và nghiệm thu MT1–MT3 (PLANNED)

Giảng viên/người có thẩm quyền duyệt scope/protocol; giữ nguyên [toàn bộ KPI và phương pháp](02-requirements-kpi.md). Evidence pack từng KPI phải truy xuất input/script/build/asset/source/device/raw output, kết luận PASS/FAIL/BLOCKED và quyết định nghiệm thu:

- ≥3 phòng thực được xác nhận có quyền và mapping; ≥20 đối tượng tương tác có căn cứ, không đếm mesh/nhân phòng; ≥3 loại trạng thái có nguồn.
- Source → UI latency ≤5s theo protocol/clock uncertainty; không thay ngưỡng mọi mẫu bằng p95 hoặc dùng synthetic CLI làm nguồn AIRC.
- Web3D ≥30 FPS trên workload đại diện; VR mục tiêu ≥72 FPS trên kính thật đã chọn; raw frame samples/thiết bị/môi trường, không lấy software/emulator làm bằng chứng hardware.
- ≥90% tác vụ với ≥15 người đồng thuận theo script/protocol đã duyệt, công khai thất bại/bỏ cuộc.
- MT3 đầy đủ: session/event persistence, recovery; ≥99% unique valid expected events theo oracle độc lập; export ≥50 phiên phân biệt, nhãn synthetic nếu có, không gọi 50 phiên là 50 người.

Không tự thay ngưỡng/phương pháp kiểm chứng trong task này; protocol còn PROPOSED phải được duyệt trước đo nghiệm thu. M6 hội tụ các phần M3/M4/M5; chưa có KPI sản phẩm PASS.

### M7 — Hoàn thiện luận văn, demo và bảo vệ (PLANNED)

Đã chuẩn bị [bản thảo bốn chương](m7/THESIS-DRAFT.md) và [bảng rà soát](testing/D08-TEST-RTM.md). M3 đã kiểm lại hai tab Admin tại 05cf80d, chờ review độc lập và nguồn thật. M6 còn phép đo theo protocol. Chưa chốt kết quả M7.

Luận văn/sơ đồ/phương pháp/benchmark/phân tích kết quả truy ngược evidence các milestone, ghi giới hạn và phần chưa đạt. Demo script và phương án dự phòng rehearsal được; hướng dẫn chạy/tái lập rõ phiên bản/dữ liệu/quyền, không lộ bí mật. Chủ dự án/giảng viên review theo biểu mẫu/lịch thực được cung cấp và nghiệm thu/nộp/bảo vệ; không tự cam kết deadline hoặc công bố. Evidence: bản tài liệu/version, traceability số liệu, rehearsal logs và quyết định review. Dàn ý có thể làm sớm khi được giao.

## Ma trận phụ thuộc và khả năng chuẩn bị song song

| Đích | Phụ thuộc / điều kiện |
| --- | --- |
| M1 | M0 → M1 |
| M2 | M0 → M1 → M2; M2 DONE trong phạm vi prototype chức năng qua PR #24. #20 deferred và #22 OPEN riêng |
| M3 | M1 + prototype chức năng M2 + quyết định nguồn/quyền (#2/#3) |
| M4 | M1 + luồng tương tác đã có + event contract/chính sách dữ liệu; có thể chuẩn bị song song khi dependency liên quan sẵn sàng và được giao |
| M5 | Asset/trải nghiệm M2 + quyết định thiết bị/XR protocol (#4/#5) |
| M6 | Hội tụ M3/M4/M5 + scope ≥3 phòng (#1) + protocol KPI |
| M7 | Tổng hợp kết quả/evidence các milestone; dàn ý sớm khi được giao |

Không giả định M3/M4/M5 phải code tuần tự tuyệt đối; chuẩn bị song song không tự cấp quyền triển khai hoặc bỏ dependency.

## Ánh xạ kỹ thuật lịch sử G/R/E

| Checkpoint/work item lịch sử | Milestone chịu trách nhiệm | Quyền và giới hạn |
| --- | --- | --- |
| G0 Production specification | M2 | Phương pháp đã chốt; PR #13 MERGED, `cce30c06` (không phải G2_VISUAL PASS) |
| G1 Geometry; G2 Hero lookdev | M2 | Technical geometry/pipeline tách visual approval |
| R1–R4 revisions của G1/G2 | M2 | Giữ nguyên tên/lịch sử; R4 frozen provisional dùng thử chức năng |
| E0 Asset validation; E1 Desktop Web 3D walkthrough | M2 | TECHNICAL_PASS theo review ChatGPT trên PR #15 HEAD `c3c8002`: E0 PASS, E1 Chrome 15 nhóm smoke PASS, 5/5 CI PASS. PR Draft/chưa MERGED; không suy ra M2 DONE, KPI hoặc G2 visual PASS |
| G3 Full-room art production | M2 hoặc chuẩn bị fidelity cuối tại M6 | Chỉ khi owner cho phép; không bắt đầu chỉ vì R4 freeze; visual gate riêng |
| G4 WebXR runtime | M5 | [Tích hợp kỹ thuật](m5/P507-WEBXR.md) đã merge #31, thiết bị thật còn chờ |
| G5 Digital Twin mapping/state | M3 | Chưa tích hợp dữ liệu thật P507 |
| E2/E3 nếu được đề xuất | Tên thí nghiệm lịch sử, chưa được giao | Không tạo milestone mới, không mặc nhiên cấp quyền; ánh xạ theo phạm vi trước task |

## Phạm vi P507 và dependency mở

- M2 chỉ prototype **một phòng P507**. Issue #1 vẫn OPEN: **`DEFERRED_FOR_M2; REQUIRED_FOR_M6`**. MT1-01 ≥3 phòng không đổi; không chặn E0/E1 hoặc nghiệm thu chức năng M2, không chia P507 thành ba phòng giả và không tự công nhận MT1-01 PASS.
- R5 Compact là baseline đang dùng với kích thước ảo **7,26 × 10,76 × 3,50 m**. Số đo khảo sát do chủ dự án cung cấp **6,00 × 8,10 × 3,50 m** mang nhãn `USER_REPORTED` và chờ đối chiếu thực địa. R4 **6,90 × 9,315 × 3,50 m** giữ vai trò đối chứng lịch sử. Xem [quyết định R5](decisions/P507-R5-ACTIVE-BASELINE.md).
- #2 survey/inventory: M3 xác thực mapping/dữ liệu và M6 inventory/KPI; M2 dùng provisional có provenance, chưa đóng #2. #3 nguồn/quyền: M3 và quyền dùng dữ liệu/ảnh/nhãn tại demo/nghiệm thu cuối; không có quyền công bố raw photos. #4 AR và #5 VR: M5, evidence KPI tại M6. Cả năm issue vẫn OPEN.
- G3 cần ủy quyền riêng. Xem PROJECT_STATUS về phần đã triển khai M3–M7. Auth, quyền ghi, consent, retention, hosting, nguồn API AIRC và protocol học thuật cần quyết định theo phạm vi từng task.

## Decision / change log

| Ngày | Quyết định | Thẩm quyền / tác động |
| --- | --- | --- |
| 2026-12-07 | Chốt kỹ thuật trước dữ liệu thật | Chủ dự án giao rà soát tồn đọng M0–M5, chuẩn bị [M6](m6/README.md) và [M7](m7/THESIS-AND-DEMO.md). Tích hợp vật lý chờ nguồn, quyền, thiết bị và protocol. |
| 2026-12-02 | Tích hợp baseline P507 synthetic | PR #39 đã merge vào `main` tại `1f8f67d`. R5 Compact là baseline asset đang dùng. Phạm vi nghiệm thu kỹ thuật và điều kiện thực địa được ghi trong PROJECT_STATUS. |
| 2026-12-01 | Chuẩn hóa quy trình và thứ tự làm việc theo sản phẩm | Chủ dự án duyệt Product-first, Data-driven, incremental delivery và kiểm chứng trực tiếp. Áp dụng trên ứng viên #39. |
| 2026-11-18 | Roadmap 2.0 APPROVED, duy nhất M0–M7 | Chủ dự án qua yêu cầu ChatGPT; thay kế hoạch quản lý PROPOSED ngày 15/11, không đổi lịch sử M0/M1 hoặc tự giao feature |
| 2026-11-18 | M2 P507-only prototype | Owner xác nhận phạm vi; không dùng yêu cầu ba phòng chặn thử chức năng |
| 2026-11-18 | ≥3 rooms deferred tới M6; KPI unchanged | #1 `DEFERRED_FOR_M2; REQUIRED_FOR_M6`, vẫn OPEN |
| 2026-11-18 | R4 provisional được phép thử E0/E1; G2 visual vẫn pending | Xác nhận quyền thử đã có; không cần visual PASS trước E1, không mở G3 hoặc công nhận photorealism |
| 2026-11-18 | TV root cause ACCEPTED theo nghiệm thu ChatGPT được owner thuật lại | Diagnostic không thay E0 FAIL/E1 BLOCKED; Option A/B chưa triển khai, không có permalink chat được cung cấp |
| 2026-11-18 | Post-review progress synchronization bắt buộc | Kể cả PASS/PARTIAL/FAIL/BLOCKED đều cập nhật ROADMAP/STATUS, commit, đọc lại diff/HEAD; phân biệt branch/main |
| 2026-11-18 | Roadmap deviation warning trước phần lệch phạm vi | Theo guard và mẫu trong AGENTS; ngoại lệ được duyệt phải ghi decision log/ROADMAP/STATUS trước triển khai |
| 2026-11-18 | Ủy quyền merge trong lượt nghiệm thu PR hiện tại | Chủ dự án cho phép ChatGPT merge trực tiếp các PR **đủ điều kiện** sau review độc lập, xác minh CI/HEAD/mergeability và không còn blocker; quyền này không cấp cho Codex, không áp dụng vô hạn cho mọi PR tương lai |
| 2026-11-18 | ChatGPT nghiệm thu và merge PR #16, PR #13, đồng bộ PR #17 | Roadmap 2.0 MERGED `0efaf50a`; G0 spec MERGED `cce30c06`; status sync MERGED `2deb9267`. Dòng E0_FAIL/E1_BLOCKED phản ánh **thời điểm trước correction**, không còn là kết quả mới nhất của PR #15; G2 visual vẫn pending, M2 chưa DONE |
| 2026-11-18 | ChatGPT nghiệm thu kỹ thuật E0/E1 trên PR #15 HEAD `c3c8002` | E0 reference frozen SHA-bound / 1mm proxy, 3mm bounds PASS; 15 nhóm Chrome smoke E1 PASS; 5/5 checks CI PASS. Draft PR #15 chưa merge, PR #14 vẫn Draft. Ghi lỗi phụ diagnostic runner có thể exit 0 khi Three mismatch, cần sửa/test trước khi chứng nhận pipeline toàn diện. Tiếp theo: review demo/visual và reconciliation không ghi đè roadmap |

| 2026-11-18 | ChatGPT review kỹ thuật PR #21 tại `a0b91a8` | 12/12 exact-head CI SUCCESS; R4 lock, G1/G2 source và E0/E1 runtime giữ nguyên; diagnostic exit lỗi âm tính đã sửa, Chrome E1 15/15 PASS. **Kết luận: TECHNICAL_PASS phạm vi tích hợp, PR tổng thể PARTIAL/IN_REVIEW, chưa MERGE_READY** do bảng phụ thuộc M2 đã cần chỉnh và durable asset archive chưa được owner quyết định. Issue #20 deferred, G2_VISUAL PENDING/G1_CIRCULATION PARTIAL, M2 IN_PROGRESS |
| 2026-11-18 | Chủ dự án cho phép kho PRIVATE và Codex bảo toàn bản original R4 | Vault commit `908a5cbb`: ZIP 11,369,216 bytes, SHA256 `4255b199…3249f8`, 28 members, sáu locks; owner remote restore/E0/E1 theo [evidence](3d-production/P507-R4-PRESERVATION.md). Không cấp token CI cross-repo |
| 2026-11-18 | ChatGPT nghiệm thu và MERGE PR #21 | HEAD đã review `27ab5838` 12/12 exact-head CI SUCCESS, E0 PASS, E1 15/15; merge main `42a34979d5f48b31f3e58f17f59b7b7f6010bfe8`. Nghiệm thu **phạm vi tích hợp chức năng và lưu trữ nguyên bản**; không phải M2 DONE. Theo dõi [#22](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/22) vì nguồn CI vẫn dùng artifact gốc hết hạn 24/11 và 4 HIGH dependency cần triage; #20 giữ deferred; không mở M3 |
| 2026-11-18 | ChatGPT reviewed Draft PR #24 at `997c9303` and MERGED docs PR #23 | PR #23 exact-head 12/12 CI PASS and main `5b971f59`; PR #24 unprivileged tests/legacy E0/E1 PASS (14 SUCCESS including 2 readiness reports; 2 App jobs SKIPPED), overall PARTIAL/SECURITY_APPROVAL_REQUIRED. Real App proof missing; current PR checks still depend on artifact ending 24/11, readiness main fails before activation, branch conflict after #23. Must approve App/secret/environment separately, reconcile main and update exact CI before merging #24; M2 IN_PROGRESS, no M3 |

| 2026-11-19 | Owner ủy quyền merge, ChatGPT tích hợp M3 technical PR #25 | Review độc lập đúng head `a7acadc951ab554360606d324cc427da354ec090` [ACCEPTED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25#pullrequestreview-5971384295); 13 SUCCESS (2 status-only) + 2 privileged SKIPPED, 76 PostgreSQL tests PASS, F1 provenance/F2 populated migration/F3 private multi-tab PASS. [PR #25 MERGED](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25) merge `ba5139d34de1454029d9b71958123f2d5aec1375`. **M3 kỹ thuật ACCEPTED**, tổng milestone IN_PROGRESS/BLOCKED vì #2/#3 thiếu bản ghi AIRC thật/cadence/quyền demo hoặc công bố. Không kích hoạt M4–M7; #20/#22 riêng. |
| 2026-11-19 | ChatGPT nghiệm thu cuối M2 và MERGE PR #24 | Độc lập review head `b0a4e0f6f8d48053a470cbf5f20f9f44e5bc7d45`: 13 SUCCESS + 2 privileged App SKIPPED (không phải 15 PASS), E0/E1 actual owner-local PASS và 15/15 Chrome evidence, vault Private nguyên gốc; PR24 MERGED main `0b727a06aef0773063dd4427a066054a3a87cd7d`. Đóng **M2 trong phạm vi prototype chức năng** 7/7 DoD, không phải G2 visual/real-world fidelity/mobile/XR/KPI; #22 vẫn OPEN operational security/CI App (chưa setup/trusted proof), #20 DEFERRED, M3 PLANNED/DEPENDENCY_BLOCKED #2/#3, chỉ code khi owner giao task riêng |

Snapshot lịch sử (19/11/2026): M0/M1/M2 DONE. [PR #25](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25) đã MERGED, M3 Admin manual-first/synthetic technical accepted, nhưng M3 vẫn IN_PROGRESS/BLOCKED về nguồn/quyền thực địa theo #2/#3; không báo M3 DONE. #20 visual/circulation owner hoãn; #22 GitHub App private-vault trusted CI chưa có live proof. M4 IN_REVIEW trên nhánh #27, M5–M7 PLANNED.


AS-OF trước merge #21: owner approved integration #19 and deferred #20; Draft PR #21 lúc đó pending review/archival decision. Lịch sử này đã được thay bởi dòng MERGED #21 trong decision log; current gate là quyền CI private-vault #22 và nghiệm thu chức năng M2 còn thiếu. Không có milestone mới.

## Lịch sử M0/M1 — giữ nguyên checkpoint và evidence

Bảng M0-A/M0-B/M1/M2/M3/M4 trong charter là **đề xuất lịch sử** tại thời điểm nghiên cứu. M1 ở bảng đó nói về PoC/chọn stack, khác M1-A/B/C thực thi sau này. Không ánh xạ một-một, đổi tên hồi tố hoặc coi toàn bộ bảng lịch sử đã được duyệt. Acceptance và checkpoint cũ giữ nguyên trạng thái tại lúc bàn giao; các câu “chưa merge”, “chưa bắt đầu” không mô tả hiện tại. Xác nhận merge dưới đây dựa trên lịch sử `origin/main` và PR #11 ngày 15/11/2026.

| Mốc thực thi | Mục tiêu và phạm vi đã làm | Phụ thuộc thực tế | Definition of Done / bằng chứng bàn giao | Trạng thái merge |
| --- | --- | --- | --- | --- |
| M0-A | Foundation, nghiên cứu, checklist và capability checker | Repo độc lập và đề bài | Tài liệu/checker/test/PR theo [acceptance](10-m0-acceptance.md); không gỡ blocker thực địa | DONE — [PR #6](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/6), `1a736d5` |
| M0-B1 | Hai PoC renderer synthetic cô lập | M0-A; task cho phép PoC | So sánh A/B, browser/IWER và giới hạn thiết bị theo [acceptance](m0-b1-acceptance.md) | DONE — [PR #7](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/7), `3ebd2ec` |
| M0-B2 | Foundation React XR/FastAPI/PostgreSQL | M0-B1; ADR-0001 ACCEPTED | Nền tảng chính thức, runbooks và regression theo [acceptance](15-m0-b2-acceptance.md) | DONE — [PR #8](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/8), `b4e4b91` |
| M1-A | Catalog rooms/objects, Alembic, read-only API synthetic | M0-B2; task Catalog riêng | Migration/constraints/API trên PostgreSQL và guarded seed theo [acceptance](16-m1-a-catalog-acceptance.md) | DONE — [PR #9](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/9), `99f6537` |
| M1-B | State/history/outbox/cursor, REST/WebSocket synthetic | M1-A; task state/realtime riêng | Transaction/concurrency/replay/guards và PostgreSQL/TCP theo [acceptance](17-m1-b-state-realtime-acceptance.md) | DONE — [PR #10](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/10), `66e1666` |
| M1-C | Synthetic vertical slice PostgreSQL → API → Chrome/R3F/Panel | M1-B; gates C1 → C2 → C3 | Snapshot/adapter/reducer/scene và real PG/TCP/Chrome evidence theo [acceptance](18-m1-c-vertical-slice-acceptance.md) | DONE — [PR #11](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/11), `33ba38b00e2d6c218c1ab97ba1cc7201d1e92a58` |

**M1 chỉ hoàn thành prototype synthetic.** DONE/merge không đồng nghĩa hoàn thành Digital Twin P507 hoặc nghiệm thu MT1–MT3. Primitive layout/20 objects/41 states không là inventory hoặc transform thực địa; history/outbox không là lưu vết khách tham quan. Thông tin chưa khảo sát trong acceptance cũ là AS-OF lúc bàn giao; nguồn P507 hiện có ở mức USER_REPORTED, chưa AIRC verified.


## Lịch sử kế hoạch và mâu thuẫn cố ý bảo lưu

- Bản roadmap ngày 15/11/2026 (PROPOSED) đã được thay bằng 2.0; bản nguyên văn và các nhóm ĐX-UX/P507/XR/TRACE/KPI/REPORT vẫn truy xuất tại [ROADMAP trên main baseline e9a72caa](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/e9a72caa084d9f2cbc4af2656b73509ea57b6d4b/docs/ROADMAP.md). Chúng là lịch sử đề xuất, không phải hệ milestone hiện hành thứ hai. Nội dung tương ứng nay thuộc DoD M2–M7 theo quyết định 18/11.
- Charter M0–M4 là lịch sử; không đổi tên hồi tố. Acceptance M0/M1 giữ nguyên các snapshot IN REVIEW/chưa merge và SHA/metrics; bảng merge lịch sử ở trên cùng STATUS giải thích hiện tại.
- ADR-0001 giữ ACCEPTED stack/kiến trúc/UI; các câu chưa duyệt schema ở foundation phải đọc cùng bổ sung M1-A và acceptance M1-B/C, không suy thành quyền session/production. Không sửa ADR hồi tố.
- Infra runbook còn câu chưa có migration ở foundation; revision 0001/0002 đã có theo API runbook/model. Đây là giới hạn lịch sử; task có DB phải đối chiếu trước thao tác, PR này không sửa runbook/DB.
- Metadata M0-B1/PROPOSED đã được đồng bộ về M2/ACCEPTED trong task này; YAML chỉ là index, không là roadmap hay quyền tự triển khai. Không phát hiện parser/schema/enum consumer trong repository khi quét tracked source/config; giữ nguyên bộ field.
- Các snapshot PR #13–#15 có câu chờ xác nhận/số ghế/layout/CI đang chạy theo thời điểm cũ. Giữ nguyên branch đó; snapshot hiện hành ở STATUS phân biệt owner cho thử chức năng, diagnostic ACCEPTED và visual pending. Mâu thuẫn về quyền AIRC/protocol chưa được quyết định không tự giải quyết bằng tài liệu.

### Demo-first priority decision — 2026-11-19

**AS-OF quyết định trước đó — 2026-11-19 (demo-first, inventory deferred, đã được thay thế):** Chủ dự án tạm dừng thu thập/bổ sung vật nhỏ trong inventory P507 để ưu tiên thử demo chức năng sớm. **Không thay đổi M3 execution_status=IN_PROGRESS/dependency_status=BLOCKED; M3 full DoD nguồn thật #2/#3 chưa đạt.** Được phép chuẩn bị/tự chạy thử local demo các phần đã merge: E1 standalone có đi bộ, M3 Admin private manual-first có 3 state types, và trang P507 public synthetic riêng (không coi là một trải nghiệm viewer tích hợp). **Admin private không tự publish sang public WS**; mọi phương án hợp nhất viewer/publication phải được đánh giá về quyền dữ liệu trước khi code. M4/M5/M6/M7 giữ PLANNED; kế hoạch và task code mới cần owner phê duyệt riêng.

### M3 owner authorization — 2026-11-19

Owner approved technical implementation of the P507 M3 slice in one branch and one Draft PR. AIRC source and rights dependency remains BLOCKED by #2/#3. See [source matrix](m3/P507-DATA-SOURCE-MATRIX.md). G3 and M4–M7 remain outside this task.

M3 manual-first Admin được chủ dự án duyệt 2026-11-19 trong PR #25. Xem [quyết định](m3/P507-ADMIN-DECISION.md). M3 IN_REVIEW / PARTIAL **(AS-OF trước merge)**, quyền công bố chưa xác nhận. Nghiệm thu phân biệt sẵn sàng merge kỹ thuật với đạt đầy đủ DoD, theo [ma trận ứng viên M3](m3/P507-M3-INTEGRATION.md#final-technical-and-field-gates).

**Quyết định cập nhật:** a7acadc9 đã được [review](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25#pullrequestreview-5971384295) và [merge PR #25](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25) tại `ba5139d34de1454029d9b71958123f2d5aec1375`; M3 giữ IN_PROGRESS/BLOCKED thực địa. Chỉ chủ dự án/người có thẩm quyền mới xác nhận các bản ghi AIRC và phạm vi công bố; merge kỹ thuật không đóng #2/#3.

### AS-OF 28/11/2026 · P507 R5 (IN_REVIEW — Compact Layout & Visual Polish)

Công việc được chủ dự án giao cho các hạng mục fidelity/circulation M2 và trải nghiệm DEV WebXR M5 theo #33/#20 sau merge PR #32, đang review trên nhánh `feat/p507-r5-fidelity-circulation-chair-interaction` ([Draft PR #34](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/34)). Ngày 28/11/2026 chủ dự án bác kích thước R5 cũ `80b5d6f` (`8,63 × 15,55 × 3,50 m`) vì quá rộng; phương án compact mới thu gọn phòng về `7,26 × 10,76 × 3,50 m` (giữ nguyên 34 ghế, 150 ID bố trí / 2 UNPLACED, capsule `0,30 × 1,80 m`, lối đi occupied `A–B = 0,902 m` / `B–C = 0,907 m` >= `0,90 m`), đồng thời nâng cấp ánh sáng/PBR/silhouette, mở rộng E2E WASD + raycast `Enter` và bổ sung 22 góc ảnh + contact sheet 3 cột + video walkthrough Chrome. Giữ `OWNER_VISUAL_APPROVAL=PENDING`, `PHOTO_REFERENCE_UNAVAILABLE`; chưa merge PR #34, chưa chứng nhận hardware KPI. [Phạm vi và trạng thái ứng viên](3d-production/P507-R5-REVISION-PROPOSAL.md)

### AS-OF 29/11/2026 · P507 R5 compact (IN_REVIEW)

Draft PR #34 tại `ae126f2`. Lenovo LOQ RTX 3050 ghi nhận 142,78–143,93 FPS ở ba góc Web3D và 143,91 FPS khi ghế đang di chuyển trong phép đo kỹ thuật một phòng. Windows PostgreSQL 18.6 đạt 89/89 và frozen Admin/P507 đạt 2/2. Asset lock, renderer và frozen R4 giữ nguyên. Poster còn che khuất ở hai góc. Owner visual, thẩm tra độc lập nguồn/restore và vault #22 còn mở. Archive R5 owner-local đã kiểm hash. D10 còn chờ reviewer tái lập và nguồn backup độc lập. [Hồ sơ chốt kỹ thuật](3d-production/P507-R5-CLOSURE-2026-11-29.md)

### 29/11/2026 · P507 synthetic product data (M3/M4, chuẩn bị M6)

Nhánh `feat/p507-synthetic-product-data` phụ thuộc Draft PR #34. Scope gồm Catalog R5 versioned, seed synthetic và publication CLI, giữ private Admin. Visitor P507 và feedback chờ duyệt contract và policy. [Quyết định phạm vi](decisions/P507-SYNTHETIC-PRODUCT-DATA-SCOPE.md)

## Nhánh thực nghiệm sau seminar

Song song với kiểm tra M4–M5, thử hội thoại trên P507 synthetic theo UC-22/23. Tách profile và dữ liệu, kiểm tra hồi quy khi tắt. Giữ điều kiện kích hoạt AI sau ổn định AR/VR và lưu phiên. M6 vẫn cần thiết bị và người tham gia thật.

Phương án C đã được chọn làm hướng phát triển P507. Đề xuất tiếp tục trong profile synthetic opt-in sau khi duyệt thiết kế Gói 2, với cờ mặc định tắt, DB disposable riêng, không phục vụ Guest hoặc dữ liệu thật. Đây là phạm vi thử nghiệm cô lập đã có tiền lệ trên Draft #52. Điều kiện kích hoạt AI ở sản phẩm sau khi ổn định AR/VR và lưu phiên vẫn áp dụng, kể cả khi thử nghiệm đạt.

Gói 2 có hồi quy F02, seed PostgreSQL, hành trình planner theo luật và dev v2 cho G2-01–06. Dev v2 có các ca riêng biệt và lặp đo thời gian tách riêng; reviewer đánh giá holdout trên SHA bàn giao. Tiếp theo cần Product E2E bật/tắt với R5, đánh giá holdout, quyết định schema/contract tác vụ và đo theo vai, rồi mới xem xét memory liên phiên và voice trên thiết bị thật. Cờ agent vẫn tắt mặc định. Phạm vi Gói 1 là tài liệu và bằng chứng review, trạng thái PARTIAL. Quyền triển khai, schema/contract, policy và dependency có quyết định riêng. Các ca thực địa M6 tiếp tục theo DoD gốc. [Hiện trạng theo SHA](PROJECT_STATUS.md) · [Thiết kế D04](design/D04-SDD.md#phương-án-c--thiết-kế-chờ-duyệt) · [Đối chứng D08](testing/D08-TEST-RTM.md#thiết-kế-thực-nghiệm-agent-chờ-duyệt).

### Phạm vi phục hồi M6

Đối chiếu từng phiên Product giữa PostgreSQL, JSON và CSV trước khi cộng số sự kiện. Kiểm tra riêng Guest Preview trên máy thử. Đo vòng lặp hiển thị và độ trễ của ba loại quan sát trên P507 mô phỏng trước khi lập kế hoạch đo tại phòng. Giữ nguyên điều kiện nghiệm thu thực địa.

Hiệu chỉnh hoàn thiện Gói 2 trên Draft #52 xác minh fixture catalog 150 UUID, xử lý mục tiêu hội thoại theo điều kiện và nguồn, chuyển vai có xác nhận, seed tương thích và dev v3. Trạng thái PARTIAL trong khi còn kiểm Product R5 Agent ON/OFF và đánh giá độc lập. Trong Gói 3, tiếp tục theo mức độ hoàn thành: ưu tiên đo baseline bằng oracle hiện hành, rồi thử parser cục bộ có kiểm soát nếu được duyệt. Việc lưu task/handoff, telemetry theo vai và memory cần quyết định contract, schema và consent riêng. [Thiết kế Gói 3](design/D04-SDD.md#gói-3--phương-án-đề-xuất) · [D08](testing/D08-TEST-RTM.md#benchmark-phát-triển-v3)

### Gói 2 và nền tảng Gói 3 · Draft #52 · PARTIAL

**29/12/2026 · P507 và hồ sơ bảo vệ.** Tại 5cc93f3, CI đạt 5/5. Chế độ phân loại từ trong tiến trình là lựa chọn riêng cho thử nghiệm. Với 24 câu diễn đạt lại, luật đạt 18 và cấu hình kết hợp đạt 22. Kết quả giới hạn ở hai máy lạnh và dữ liệu tổng hợp. Tại a43e345 đã sửa tràn ngang của ô phiên trên Tổng quan. [Phương pháp và số đo](testing/D08-TEST-RTM.md#đối-chứng-p507-tại-5cc93f3) · [Phân tích lỗi](m7/THESIS-DRAFT.md#429-phân-tích-lỗi-trên-hai-tập-câu-tiếng-việt). Còn chờ kiểm Product R5 đồng thời với PostgreSQL, thiết bị thật, người tham gia, LLM và thẩm định độc lập. 13 KPI giữ nguyên, 7 một phần và 6 chưa đủ điều kiện.

Ngày 29/12/2026, hoàn thành đối chứng trình duyệt với PostgreSQL tạm và kiểm giao diện riêng với GLB R5. Đã đồng bộ [D08](testing/D08-TEST-RTM.md#đối-chứng-p507-ngày-29-12-2026) và Chương 4. Bước còn lại là chạy cả hai cùng lúc trong môi trường có bundle được duyệt, kiểm thiết bị và đối chiếu độc lập. Giữ phạm vi P507, MT1–MT3 và 13 KPI.

M7 đã bổ sung [truy vết từ màn hình và dữ liệu về MT1–MT3](m7/THESIS-DRAFT.md#427-kiểm-tra-ngược-từ-màn-hình-đến-mục-tiêu). Còn chờ ảnh Product được phép sử dụng và hướng dẫn trình bày của HUS.

Review 240087f đã kiểm loại trừ khi commit đồng thời, chỉ đường sau tìm, xác nhận và hủy chuyển vai, lọc trước parser và [đo riêng trên fixture](testing/D08-TEST-RTM.md#review-240087f). Bước còn mở là đối chứng R5, rà soát độc lập và quyết định model theo [D09](deployment/D09-OPERATIONS.md#tái-lập-review-240087f-trên-windows). Không thay đổi thứ tự M0–M7.

Đã đưa nhãn dùng chung, điều kiện hội thoại, xác nhận chuyển vai, phân tích tùy chọn và đối chứng synthetic vào nhánh thử nghiệm. Giữ mặc định tắt. UC-22 đã có hỏi bằng mic, xác nhận hướng nhìn, chuyển hồ sơ, tham chiếu ngắn hạn và thống kê theo vai nhận. Tách phần đã kiểm ở mức hàm và fixture khỏi thực nghiệm trên người dùng. Kiểm tra trực tiếp trên R5 riêng cùng mic, loa và thiết bị XR khi có điều kiện. Đã triển khai xác nhận hoặc hủy đề xuất qua request trong một worker, hiển thị vai từng bước và lưu tùy chọn nhập có thời hạn khi đồng ý. Đã đo thời gian tạo từng bước theo vai và phiên bản trong Viewer khi có đồng ý. Còn thiếu đối chứng chất lượng theo vai, review độc lập và đo model thật. Chưa lưu nội dung hội thoại liên phiên. Giữ M0–M7 và 13 KPI. [Bằng chứng](testing/D08-TEST-RTM.md) · [Bản thảo](m7/THESIS-DRAFT.md).

### Bổ sung cho P507 trong phạm vi MT1–MT3

Ưu tiên chạy PostgreSQL và đối chiếu từng lượt có dùng LLM cục bộ, tiếp theo là kiểm luồng thoại trên trình duyệt. Giữ một phòng R5, giữ các mục tiêu và tiêu chí thực địa đã duyệt. Đối chứng giữa luật, bộ phân loại và mô hình có trọng số phải tách riêng.

**29/12/2026 · 5a90656**. Đã chạy [tác tử với trọng số và PostgreSQL](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/52523327702/job/162498036950) trên CI bằng đầu vào tiếng nói mô phỏng. Tiếp theo cần đo sai số bản chép và độ trễ trên thiết bị thật, dùng câu hỏi ngoài bộ phát triển và đối chiếu GLB riêng trên cùng máy chủ. Chưa thay đổi nghiệm thu 13 KPI.

## Tiếp nối kiểm thử P507 (30/12/2026)

Đối chiếu D08 UI-P507-01 đến UI-P507-03 trên bản có nhân vật mới với mốc 07f9f8b cùng thiết bị và góc nhìn. Đo thời gian tìm thiết bị, số lần cuộn, lỗi chọn nhầm và khả năng dừng phát. Đánh giá quyết định so sánh và thay thế thiết bị ở nhánh riêng trước khi ghép vào Viewer. Không coi đề xuất là chức năng đã nghiệm thu.

## Luồng tham quan có hướng dẫn · 30/12/2026

Kiểm tra từ yêu cầu giới thiệu phòng đến chuyển sang giảng viên, rồi thử tình huống thiết bị đổi trạng thái trước xác nhận. So sánh và đề xuất thiết bị thay thế vẫn là luồng độc lập. Xác nhận mức sẵn sàng của từng thành phần trên máy chạy. Chỉ kết luận demo chung khi cùng một phiên sử dụng cả R5, dữ liệu từ PostgreSQL, Qwen và giọng thật.

## Sau phép đo 6c7fe70 · 30/12/2026

Đã kiểm tra đường xoay tại chỗ, hiển thị hai vai và bản nháp. Cần chạy lại cùng bản R5 trên Windows có TCP nội bộ, PostgreSQL và Ollama, ghi nhận câu nói thực và kiểm tra loa. Đo riêng thời gian từ hết lời đến phụ đề và đến bắt đầu đọc. Không dùng ảnh của phiên dữ liệu thử làm minh chứng cho phiên trực tuyến. Còn thiếu người dùng độc lập và thiết bị XR.

## Quyết định triển khai P507 · 30/12/2026

Theo yêu cầu tiếp tục phần còn thiếu, giữ FR-21 và FR-22 trong pilot tự nguyện. Tại 5177677 chưa tìm thấy nhánh feat/p507-agent-decisions trên kho nguồn. Tách chính sách đọc trạng thái và phép thử khỏi phần tích hợp Viewer, sau đó ghép trên Draft #52. Không nhập mã từ tài khoản khác. Phụ thuộc vào hồ sơ công khai trong cùng phiên bản phòng, trạng thái hiện hành và bước xác nhận. Giữ nguyên các mốc, workload và cả 13 KPI. Đối chiếu DEC-P507 trong D08 trước khi trình diễn, chỉ chủ dự án quyết định nghiệm thu.

Sau khi tích hợp tại 65b0eee, bổ sung DEC-P507-07 cho vùng đọc trong Viewer trên điện thoại. Tiếp tục giữ riêng kết quả tự động, thử mô hình và đánh giá với người tham gia.
