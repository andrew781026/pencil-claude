# E2E 測試（Playwright，錄影＋截圖）— 已完成

- 工具：@playwright/test，Chromium；projects desktop（1440×900）、mobile（iPhone 13）
- 隔離：`DB_PATH` 環境變數，webServer 以 port 3101 + `e2e/.tmp/e2e.sqlite` 啟動，每次重建
- 產出：`use.video = 'on'`、`screenshot = 'on'`、`trace = 'retain-on-failure'`；`shot()` 依步驟具名截圖
- 外部依賴：綠界付款頁與 check-payment 以 `page.route` 攔截
- 結果：34 通過、2 fixme（登入密碼錯誤 toast 被 api.js 的 401 整頁導向吃掉）
- 說明文件：docs/TESTING.md「E2E 測試」一節
