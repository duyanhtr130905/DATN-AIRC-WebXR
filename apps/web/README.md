# Ứng dụng web AIRC

React, Vite, Three.js và WebXR. [D04](../../docs/design/D04-SDD.md) mô tả các lớp app, pages, features, API và runtime P507. [D07](../../docs/ui-ux/D07-INTERACTION.md) ghi routing, giao diện và accessibility thực tế. [D09](../../docs/deployment/D09-OPERATIONS.md) dùng cho bản sản phẩm P507 R5 Compact ở loopback.

Từ root repository với Node 22.12–22.x:

```powershell
npm.cmd ci --ignore-scripts --no-fund --prefix apps/web
npm.cmd run typecheck --prefix apps/web
npm.cmd test --prefix apps/web
npm.cmd run build --prefix apps/web
```

Dev/preview proxy /api và /ws về API loopback. Đặt API_PROXY_TARGET phía Node nếu đổi cổng. Backend cần CORS_ORIGINS và ADMIN_ORIGIN theo origin thực tế. Product preview dùng build:p507-local và preview:p507-local theo D09.

## Browser regression

```powershell
$env:API_PYTHON = 'D:/Code/DATN/.local/api-venv/Scripts/python.exe'
$env:CHROME_BIN = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:VITE_TEST_DIAGNOSTICS = '1'
npm.cmd run build --prefix apps/web
npm.cmd run test:browser --prefix apps/web
Remove-Item Env:VITE_TEST_DIAGNOSTICS
```

Foundation smoke dùng FastAPI và Vite loopback, DB không cấu hình, Chromium có sẵn. Report tạo ở .local/app-browser. Chạy full R5 với bundle owner-local đã qua registry: node apps/web/tests/r5-browser.mjs --native. Product UI Browser có node apps/web/tests/product-ui-browser.mjs --native. D09 nêu E2E dev và preview với DB thật. Benchmark, software WebGL, IWER và viewport emulation có phạm vi xác minh riêng theo [D08](../../docs/testing/D08-TEST-RTM.md).

[Runbook foundation lịch sử](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/11d83a71fa2fca5e1bbd2ca252fb0d45bec879ec/apps/web/README.md)
