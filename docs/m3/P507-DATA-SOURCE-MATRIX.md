# P507 data source matrix

**Cập nhật triển khai 13/12/2026.** Admin nhập khi có thay đổi được biết. Phần mềm tự phân phối invalidation và đọc lại snapshot trong phạm vi Admin. Nhịp kiểm cursor không phải nhịp quan sát tài sản. Sai số hình học và độ trễ nguồn đến frame chưa được xác nhận. [Mô hình sáu thành phần và giới hạn](../m7/THESIS-DRAFT.md) · [Kiểm chứng](../testing/D08-TEST-RTM.md).

**CURRENT / AS-OF** · Ranh giới nguồn và quyền trong bảng dẫn chiếu quyết định ngày 19/11/2026. Dùng [Field and KPI Protocol](../closure/FIELD-AND-KPI-PROTOCOL.md) cho chuẩn bị thực địa và [Project Status](../PROJECT_STATUS.md) cho blocker hiện hành.

On 2026-11-19 the owner confirmed AIRC has no management API or existing device management software, selected manual-first and confirmed permission to inventory lab equipment for the thesis. The project owner enters observations through a named Admin account. R5 Compact is the active synthetic baseline with 150 placed logical IDs and two UNPLACED records. Inventory of small objects and reconciliation with physical identities remain pending. R4 is retained for historical comparison. See [Issue #3](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/3) and the [PR decision](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/pull/25#issuecomment-6999885792).

| Type | Operator and method | Scope and timestamp | Cadence / institutional status |
| --- | --- | --- | --- |
| room_schedule | Owner enters status and activity manually in Admin | P507 room; explicit time of observation/application and system mutation timestamp | Manual/on-change; official schedule source and SLA unconfirmed |
| equipment_status | Owner records equipment status manually | P507 object UUID; explicit time of observation and system mutation timestamp | Manual/on-change; R5 identity reconciliation with field inventory and authoritative device status pending |
| exhibit_info | Owner enters title, description and source note | P507 object UUID; observation/content revision time and system mutation timestamp | Manual/on-change; institutional content authority and SLA unconfirmed |

Timezone is explicit on the wire. The prototype browser interprets the wall time in the operator's local timezone and converts it to UTC. System time and version are assigned independently. Private observations remain in the Admin audience with `source_kind=unknown` for transport. The per-revision audit stores provenance separately. The UI labels explicit fixtures `SYNTHETIC_TEST / NOT_AIRC`, explicit owner entries `OWNER_ENTERED / PENDING_VERIFICATION`, and legacy entries without provenance `UNKNOWN`. Tests use generated fictional content and ephemeral credentials. Public readers remain synthetic-only.

| Data use / disclosure | Project owner statement, 2026-11-19 | Institutional/third-party authorization status |
| --- | --- | --- |
| Survey/inventory for thesis | Owner confirmed survey permission | Scope for restricted files and photographs not established |
| Private Admin display / manual entry | Yes (owner confirmation) | Private/manual workflow selected; actual records still need provenance |
| Demo for academic supervisor / examination committee | Yes (owner confirmation) | AIRC authorization for internal or restricted material not evidenced |
| Include information in thesis | Yes (owner confirmation) | Content/image copyright, privacy and institutional clearance not evidenced |
| Publish information/assets to website or GitHub | Yes (owner's intended scope) | **NOT AUTHORIZED by this statement alone**: specific AIRC and third-party rights/approved content remain PENDING |
| `real_verified` promotion | No owner evidence of institutional verification | BLOCKED until documented source verification and appropriate rights |

## Quy trình cập nhật dự kiến cho P507 · TO-BE

Trong hồ sơ thực địa, mỗi quan sát gắn UUID của chủ thể, nguồn quản lý, thời điểm quan sát có múi giờ, người ghi, lần đối chiếu và quyền sử dụng. Người phụ trách vận hành xác nhận đầu mối và nhịp theo từng nguồn trước khi nhận dữ liệu thật. Khi có phản hồi hoặc thông tin mâu thuẫn, người vận hành đối chiếu nguồn và ghi quan sát mới. Nếu cần xử lý tại phòng, người có thẩm quyền thực hiện và người vận hành ghi lần đối chiếu tiếp theo. Dữ liệu OWNER_ENTERED cần giữ nhãn chờ xác minh cho đến khi có xác nhận riêng. [Thiết kế](../decisions/P507-MANAGED-DIGITAL-TWIN.md) · [Protocol thực địa](../closure/FIELD-AND-KPI-PROTOCOL.md)

## Phạm vi của xác nhận ngày 19/11/2026

The four owner-selected "Yes" responses are recorded as **owner-reported scope only**, not AIRC authorization. Until actual permitted records/content are reviewed, keep unpublished real data within the protected Admin workflow, keep public Catalog/REST/WebSocket synthetic-only, do not upload raw/sensitive AIRC photos or details to GitHub, and do not classify data as `real_verified`. See Issue #3 owner-scope note. Admin-entry-to-UI latency can be measured with fixtures. Physical change to discovery, manual entry and panel update requires a separate field protocol. [Issue #2](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/issues/2) and #3 remain open.
