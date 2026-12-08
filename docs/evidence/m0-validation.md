# Bằng chứng M0-A — review fixes PR #6

Cập nhật 14/11/2026. Bản gốc được review: `cdf43fd8a64925a4466685d17456211be18812c1`. Kết quả dưới đây là chạy mới sau sửa P1–P4, không dùng kết quả cũ để báo PASS cho runner mới. Chưa merge, không triển khai sản phẩm hoặc M1.

## CI-01 · Chrome startup sau merge PR #44

Job M0 hậu merge trả exit 1 trước khi chạy scenario, với cả ba cờ cleanup trong report đều true. Artifact 16135556346 chỉ chứa result.json và thông báo cũ dùng chung cho Chrome thoát sớm và hết hạn. [Log job FAIL](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47986667403/job/147208687433) · [Artifact lịch sử](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47986667403/artifacts/16135556346).

| Đối chiếu | Trước merge | Hậu merge |
| --- | --- | --- |
| Trigger và SHA được checkout | pull_request, 7a6d755ceae2bce776a474213e88ca1e1c82fba3 | push, e6e019e2544ade162e805218b7d3082bafa8e7aa |
| Runner, image và toolchain | Actions 2.338.2, ubuntu-24.04 image 20261129.29.1, kernel 7.0.0-1018-aws, Node 22.23.5, Python 3.13.18 | Cùng phiên bản được ghi trong log |
| Chrome và scenarios | Chrome/158.0.8127.88 (CDP), mock/native/responsive-390 đều PASS | Chưa có executable, version hoặc exit code của Chrome, 0 scenario |

Hai SHA có cùng Git tree. Log và artifact lịch sử chưa đủ để kết luận về executable, sandbox, dependency, profile hoặc trạng thái máy runner. **CI-01 PARTIAL, root cause UNKNOWN.** Gói chẩn đoán mới thu executable/version theo khả năng của môi trường, kết quả chờ DevTools, mã thoát và Chrome stderr. Fixture Linux kiểm tuyến ghi bằng chứng bằng executable cố ý thoát sớm. Nó mô phỏng failure để kiểm chẩn đoán. Lỗi Chrome thực tế được kiểm lại qua bước smoke chuẩn của CI. [Log job PASS trước merge](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47982773143/job/147195812932) · [Runner và cấu trúc artifact hiện hành](../../tools/webxr-capability-check/README.md).

### PR #45 · hai lượt Chrome thật trên HEAD đã review

Hai lượt chạy trên Ubuntu tại `dfb68ad387dbf2498ada68a84a0b4b184d69f64e` đều dùng `/usr/bin/google-chrome` (Chrome/158.0.8127.88). Cả ba scenario `mock`, `native` và `responsive-390` đều PASS, Chrome exit 0 và cả ba cờ cleanup đều true. Cổng DevTools đọc được sau 14,028 giây ở lượt đầu và 9,616 giây ở lần chạy lại duy nhất. [Lượt 1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47990040661/job/147219818198) · [Artifact lượt 1](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47990040661/artifacts/16137040294) · [Lượt 2](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47990040661/job/147220736396) · [Artifact lượt 2](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47990040661/artifacts/16137095370).

### PR #45 · kiểm chứng upload khi startup thất bại có chủ đích

Một lượt GitHub Actions chạy riêng trên nhánh `test/pr45-failure-artifact`, HEAD `e6a1c999b6dd8939939dfabe10e40a381d7df973`. Worktree thử tái sử dụng executable của ca early-exit và chỉ đặt `CHROME_BIN` cho bước smoke. Lệnh chạy smoke, điều kiện và allowlist của bước `Upload browser failure diagnostics` giữ nguyên. Runner exit 1, report ghi `FAIL` và `scenarios: []`. Fixture ghi version `1.2.3.4`, `outcome: early_exit` và exit 42 trước/sau cleanup. Cả ba cờ cleanup đều true, bước kiểm tra trên runner xác nhận còn 0 profile tạm và không có screenshot. [Run 47991773739](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47991773739) · [Job 147225472618](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47991773739/job/147225472618).

Bước upload chẩn đoán thành công. ZIP tải về có 758 byte, SHA-256 `fc960090028ce800fcde2da23ce022179827d7c1837e11a7cf02f31205043df1` trùng digest trên GitHub. Hai archive member là `result.json` và `browser-stderr.txt`. Stderr gồm đúng 25 byte `injected startup failure\n`. Nội dung hai tệp đã đối chiếu với fixture và report, không có profile, cache hay bí mật. [Artifact 16137541149](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47991773739/artifacts/16137541149).

Ca regression deadline dùng đồng hồ mô phỏng và process còn sống để kiểm mốc 15 giây. Report kỳ vọng `deadline`, exit code trước cleanup là null, process kết thúc bằng SIGTERM trong mô phỏng, runner exit 1, stderr được giữ nguyên và profile tạm được xóa. Đây là kiểm chứng deterministic của tuyến deadline và cleanup.

### PR #45 · startup failure của Chrome thật trong CI thông thường

Lượt PR tại `363c2a075657003d7b132a96c922a543ed73ac29` ghi `deadline` sau 15,017 giây trên Ubuntu. Runner exit 1 trước khi chạy scenario. Tiến trình `/usr/bin/google-chrome` còn sống lúc hết hạn, exit code sau cleanup là `-9`, version probe ghi `158.0.8127.88` và cả ba cờ cleanup đều true. [Run 47992193393](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47992193393) · [Job 147226844566](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47992193393/job/147226844566).

ZIP chẩn đoán thật đã tải và kiểm tra. SHA-256 `a0f37d11560eb329a6adddd6c6d7f55b6eefc2aedca71c3dfd79329d5371135b` trùng digest GitHub. Stderr có dòng `DevTools listening` và lỗi kết nối D-Bus/UPower. Thông báo listening không có timestamp và log không xác lập thời điểm file `DevToolsActivePort` xuất hiện, hoặc quan hệ nhân quả với D-Bus. Lượt này tái hiện triệu chứng timeout bằng Chrome thật. **CI-01 vẫn PARTIAL, root cause UNKNOWN** đối với lỗi lịch sử và độ trễ startup quan sát được. [Artifact 16136209003](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/47992193393/artifacts/16136209003).

## Checkpoint lịch sử PR #6 · môi trường và regression local

Windows 11; Python 3.13.2; Node 22.16.0; Chrome/157.0.8103.51 headless, GPU disabled. Timestamp thực tế trong [report schema v2](browser-smoke.json), múi giờ +07:00. Không lưu hostname, profile cá nhân hay dữ liệu duyệt web.

| Kiểm tra | Expected | Actual / kết quả |
| --- | --- | --- |
| Node syntax cho checker và toàn bộ JS/CJS tests/driver | không lỗi cú pháp | PASS |
| `node --test tools/webxr-capability-check/tests/checker.test.cjs` | 10 unit/DOM tests thành công | PASS 10/10, chạy lại trên bản sửa |
| `python -m compileall -q tools` | mọi Python file compile được | PASS |
| `python -m unittest discover -s tools/webxr-capability-check/tests -p test_runner.py -v` | discovery/override/cleanup đúng | PASS 8/8, có nhánh Windows/POSIX mock |
| `python tools/webxr-capability-check/tests/run_browser_smoke.py` | hoàn tất native/mock/responsive, cleanup đúng | PASS, xem JSON từng scenario |
| CHROME_BIN trỏ file không tồn tại | exit 2, NOT RUN, không khởi tạo browser | đúng expected; [report NOT RUN](browser-not-run.json) |
| Repository verifier | link nội bộ hợp lệ, UTF-8/PNG allowlist, không trúng mẫu secret | PASS: 44 file / 47 link ở commit triển khai; verifier chạy lại sau bổ sung record CI |
| Diff whitespace và rà soát file | không whitespace lỗi, không profile/cache/secret | PASS local và CI; kiểm tra trước mỗi push, đối chiếu PR checks |
| Logic checker sản phẩm so với commit review | không đổi | `git diff cdf43fd -- tools/webxr-capability-check/checker.js` không có thay đổi |

## Browser report tái lập

- **Native browser — PASS về hành vi utility:** secure context có, navigator.xr có, immersive-ar và immersive-vr trả “API báo không hỗ trợ mode này”; UI hoàn tất và nút bật lại. Không suy ra khả năng của Galaxy/iPhone/kính.
- **Mocked XR — PASS về nhánh xử lý:** AR reject NotAllowedError, VR true; kết quả hiển thị độc lập. Mock true không là bằng chứng phần cứng.
- **Viewport emulation — PASS:** 390×900 CSS px, `innerWidth=390`, `scrollWidth=390`; ảnh chụp trang checker ở trạng thái ban đầu, không giả là ảnh Galaxy. Không mở camera/session để làm bằng chứng.
- Cleanup thực tế: browser_stopped, server_closed, temporary_profile_removed đều true. Unit tests còn kiểm tra fallback chỉ nhắm PID do runner sở hữu; không thử kill browser cá nhân.

![Checker ở viewport emulation 390px, không phải Galaxy thật](checker-390.png)

PNG thật do Chrome CDP chụp, khoảng 52 KB, đã xem và chỉ có UI checker. Verifier chỉ cho phép PNG đúng đường dẫn này, signature/width/giới hạn 200 KB; không bỏ qua mọi file binary. Report và screenshot được copy có chủ đích vào docs/evidence để review; profile/cache/stderr vẫn ở `.local/` ignored và không upload. CI artifact riêng không ghi đè evidence đã commit.

## Runner portable và thời hạn

[README tái lập](../../tools/webxr-capability-check/README.md) có lệnh Windows/Linux, CHROME_BIN/PATH/common-path discovery, exit 0/1/2. Python stdlib + Node >=22 built-in WebSocket/CDP, không npm dependency hoặc tải browser. Local server và remote debugging chỉ loopback. Profile riêng tạm dưới workspace; startup deadline 15s, Node driver deadline 65s và deadline riêng cho CDP/scenario. finally đóng server/thread, Browser.close khi driver hoàn tất, fallback kết thúc process tree được runner tạo và xóa profile tạm. Không dùng virtual-time-budget ở runner mới.

Windows đã thử thực tế. Linux đã chạy thật trong GitHub Actions, xem record dưới đây; test mock PATH không được dùng thay cho runtime Linux. Thiếu runtime báo NOT RUN/exit 2 với expected/actual, không có PASS giả. Một browser bị lỗi startup/driver hoặc cleanup là FAIL, không bị che bởi cơ chế skip.

## GitHub Actions

[Workflow](../../.github/workflows/m0-validation.yml): pull_request vào main và push docs/m0-foundation; hai job Ubuntu 24.04, Node 22/Python 3.13. Chỉ `contents: read`, checkout không giữ credentials; SHA pin action stable theo [sổ nguồn](../research/sources.md). Không secrets riêng, pull_request_target, write permission, auto-commit/merge hoặc deploy.

Job validation: JS syntax, Node unit/DOM, Python syntax, runner unit tests, verifier và diff whitespace toàn nhánh so với origin/main. Job browser: chạy browser có sẵn; absence xuất warning/NOT RUN và report, lỗi thật exit 1 làm FAIL. Upload allowlist đúng `.local/browser-smoke/result.json` và `checker-390.png`, retention 14 ngày; không upload profile/cache/stderr. GitHub đã chạy thật thành công ở hai trigger; kết quả từng job và artifact được đối chiếu dưới đây, không suy PASS từ YAML local.

YAML local đã parse bằng PyYAML 6.0.3 tại `.local/validation-deps`; kiểm tra hai trigger, hai Ubuntu jobs, permission read và không pull_request_target. Thư viện này không là dependency runner/sản phẩm và không commit. GitHub parse/run mới là bằng chứng CI thực tế.

## NOT RUN và blocker không đổi

Galaxy A17 5G, iPhone, VR emulator và kính thật: NOT RUN / thiết bị vật lý NOT TESTED. Latency, FPS, recovery/99% event, ≥50 phiên và ≥15 người: NOT RUN vì chưa có sản phẩm/dataset/thiết bị. Không có benchmark hoặc AR/VR phần cứng PASS.

Theo trao đổi mới do người dùng cung cấp: giảng viên cho biết hiện chỉ phòng 507; anh Quang có thể hỗ trợ inventory sau khi chọn phòng và cho biết chưa có phần mềm quản lý thiết bị. Đây chưa phải khảo sát hoặc xác nhận scope chính thức. Issues #1/#2/#3 vẫn BLOCKED, #4/#5 vẫn mở; KPI ≥3 phòng giữ nguyên. Nhập tay qua admin chỉ PROPOSED, không triển khai.

## Lịch sử bằng chứng

Bản cdf43fd dùng Windows path cố định, browser --dump-dom/virtual time và native timeout; ảnh 390px khi đó chỉ ở .local. Các hạn chế này là lý do review fixes, không bị viết lại thành test tốt ngay từ đầu. Report hiện tại thay thế report cũ cho runner mới; xem Git history để đối chiếu. Workspace/root/remote và head ban đầu đã xác minh đúng AIRC, sạch, bằng commit review; không truy cập dự án cấm.

## Record CI thật trên commit triển khai 48bad170d9625ad96d0c1563a09de0fcf71046c6

Ngày 14/11/2026; đã đọc job/step logs, tải đúng artifact vào `.local` để đối chiếu JSON và xem ảnh. Không có run FAIL trong lần triển khai này.

| Trigger / run | Validation job | Browser job |
| --- | --- | --- |
| [pull_request — 43562578619](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/43562578619) | PASS: JS/Python syntax, 10 Node tests, 8 runner tests, verifier và whitespace | PASS: native/mock/390px và cleanup, không skip |
| [push — 43562578161](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/43562578161) | PASS toàn bộ steps | PASS browser và upload evidence |

Runtime logs: Ubuntu 24.04.5, Node 22.23.4, Python 3.13.18; [bản sao report Linux có provenance](ci-browser-smoke.json) ghi Chrome/157.0.8103.50. Native AR/VR đều báo không hỗ trợ; mock riêng và viewport 390/scrollWidth 390 PASS. Ba cleanup flags true. Quyền runtime chỉ Contents: read và Metadata: read mặc định.

[Artifact pull_request](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/43562578619/artifacts/14101360639) chứa đúng `result.json` + `checker-390.png`, không profile/cache; retention 14 ngày nên cần tải trước khi hết hạn. Ảnh CI khoảng 108 KB đã xem, chỉ có checker UI; field screenshot trong CI JSON tham chiếu file bên trong artifact. Ảnh Windows 52 KB ở trên được commit để review lâu dài. CI success không chứng minh thiết bị XR thật hoặc KPI sản phẩm.

Commit tài liệu tiếp theo chỉ bổ sung record CI này; checks của head bàn giao cuối được xác minh live và cung cấp trong PR description/báo cáo cuối để tránh tự tham chiếu SHA của chính tài liệu. Không dùng record run cũ để khẳng định head mới đã chạy khi chưa xác minh.
