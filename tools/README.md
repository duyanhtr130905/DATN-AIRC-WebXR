# Công cụ AIRC

| Công cụ hoặc đường thực thi | Vai trò |
| --- | --- |
| [`airc_demo.py`](airc_demo.py) | ACTIVE_PRODUCT · Launcher Windows local. D09 giữ quy trình start, stop, onboarding và bootstrap Admin. |
| [`room_packages/`](room_packages/) và [CLI P507](../apps/api/app/modules/p507_cli.py) | SHARED_RUNTIME · Assemble/validate bundle và contract identity/hash, sau đó onboard hoặc cập nhật State qua CLI theo D09. |
| [`publication/`](publication/), [`render_system_diagrams.mjs`](render_system_diagrams.mjs), [`export_design_contracts.py`](export_design_contracts.py) | DIAGNOSTIC · Dựng PDF/manifest, render để duyệt bố cục, đối chiếu sơ đồ và trích hợp đồng. [Pipeline canonical](../docs/README.md#xuất-bản-trên-windows). |
| [`verify_repository.py`](verify_repository.py) | TEST_ONLY · Kiểm tính nhất quán repository, liên kết nội bộ, pattern bí mật và nguồn D01–D09. |
| [`webxr-capability-check/`](webxr-capability-check/README.md) | DIAGNOSTIC · Checker M0 khảo sát capability của thiết bị. Kịch bản và kết quả WebXR sản phẩm ở D08. |
| [`experiments/`](../experiments/README.md) | DIAGNOSTIC · Pipeline layout/export/asset-lock R5. HISTORICAL_COMPATIBILITY · R4 E0/E1, G1/G2 và PoC M0 giữ để tái lập. |
| [`infra/`](../infra/README.md) | SHARED_RUNTIME · Compose cung cấp PostgreSQL cục bộ. Cách chuẩn bị database hiện hành ở D09. |
| [CI workflows](../.github/workflows/) | TEST_ONLY · M0 kiểm repository/capability, Application kiểm app/browser/PostgreSQL và M6 kiểm Room Package. DIAGNOSTIC / HISTORICAL_COMPATIBILITY · Workflow G1/G2, E0/E1 và TV giữ kiểm chứng R4 theo phạm vi và quyền tương ứng. |

[Runbook D09](../docs/deployment/D09-OPERATIONS.md) · [Ma trận D08](../docs/testing/D08-TEST-RTM.md)
