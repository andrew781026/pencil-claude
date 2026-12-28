# 待辦清單

記錄還沒做、等待決定的事，以及已調整過的項目，方便之後回顧。

- 完成一項時：從「待辦」移到「已完成」，附上 PR 編號。
- 新發現的問題：先記在這裡；確定要修時，再依 `DEVELOPMENT.md` 的流程開分支、送 PR。
- 已知問題的行為描述另見 [FEATURES.md](./FEATURES.md#已知問題)，詳細變更見 [CHANGELOG.md](./CHANGELOG.md)。

最後更新：2026-12-28

---

## 待審核

| 項目 | PR | 狀態 |
|------|----|------|
| — | — | 目前沒有待審核的 PR |

---

## 待辦

### 1. 部署前：確認綠界付款通知收得到

- `BASE_URL` 設為 `https://<網域>`、443 port、主機不在 CDN 後方。
- 正式環境改用專屬的 `ECPAY_MERCHANT_ID`／`ECPAY_HASH_KEY`／`ECPAY_HASH_IV`，並設 `ECPAY_ENV=production`。
- 用綠界廠商後台的「模擬付款」確認 `/ecpay/notify` 收得到（模擬付款不會把訂單改為已付款，看伺服器 log 即可）。

### 2. 後台沒有手機版排版

- 2026-12-28 修後台對話框時發現。390px 寬時側欄加表格超出畫面，商品表格的價格欄會蓋住「編輯／刪除」按鈕，手機上無法操作。
- 目前 E2E「商品新增／刪除視窗」案例在 mobile 略過。要支援手機管理時再處理（例如表格改卡片式、側欄收合）。

---

## 待討論

### 1. 註冊時密碼固定以 bcrypt 10 輪加密

- **現況**：`src/routes/authRoutes.js` 的註冊寫死 `bcrypt.hashSync(password, 10)`，不像種子管理員帳號會依 `NODE_ENV=test` 降為 1 輪。
- **影響**：只影響測試速度，使用者感受不到。
- **待決定**：要不要改？若要改，輪數是否改由環境變數設定？（2026-12-27 決定先不改，之後再討論）

---

## 已完成

| 日期 | 項目 | PR |
|------|------|----|
| 2026-12-28 | frontend-design skill 改放專案 `.claude/skills/frontend-design/`（官方 1.1.1，Apache 2.0），移除 plugin 啟用 | [#26](https://github.com/andrew781026/pencil-claude/pull/26) |
| 2026-12-28 | 新增真連綠界 staging 的網路ATM 付款 E2E `e2e/ecpay-webatm.spec.js`（`ecpay-live` project，CI 失敗不擋合併，報告合併） | [#24](https://github.com/andrew781026/pencil-claude/pull/24) |
| 2026-12-28 | CI 的 `.env` 改由 GitHub Secrets（`JWT_SECRET`）／Variables（`ECPAY_ENV`，只允許 staging）產生 | [#22](https://github.com/andrew781026/pencil-claude/pull/22) |
| 2026-12-28 | 專案層級啟用 frontend-design plugin（`.claude/settings.json`）、新增專案 skill `e2e-ecpay-checkout` | [#20](https://github.com/andrew781026/pencil-claude/pull/20) |
| 2026-12-28 | CI 新增 E2E 報告發佈到 GitHub Pages（https://andrew781026.github.io/pencil-claude/ ，成功失敗皆錄影） | [#19](https://github.com/andrew781026/pencil-claude/pull/19) |
| 2026-12-28 | 修正 Playwright MCP E2E 發現的缺陷：未登入頁面 Vue 拋錯、favicon 404、後台對話框無障礙 | [#18](https://github.com/andrew781026/pencil-claude/pull/18) |
| 2026-12-28 | 新增 Playwright MCP E2E 驗收提示詞 `docs/e2e-mcp-prompt.md`，首次實跑並依結果修正；`.gitignore` 加入 `.playwright-mcp/` | [#17](https://github.com/andrew781026/pencil-claude/pull/17) |
| 2026-12-28 | 新增專案 MCP 設定 `.mcp.json`，安裝 Playwright MCP（`@latest`） | [#15](https://github.com/andrew781026/pencil-claude/pull/15) |
| 2026-12-27 | Toast 顏色改由主題（`data-theme`）控制，後台恢復鼠尾草綠／紅／杏／灰 | [#13](https://github.com/andrew781026/pencil-claude/pull/13) |
| 2026-12-27 | 同步 TODO（PR #10、#11 合併後） | [#12](https://github.com/andrew781026/pencil-claude/pull/12) |
| 2026-12-27 | 綠界付款結果通知 `POST /ecpay/notify`（ReturnURL），訂單記錄綠界交易編號與付款時間 | [#11](https://github.com/andrew781026/pencil-claude/pull/11) |
| 2026-12-27 | 鎖定 Vue CDN 版本 3.5.48 並加上 SRI | [#10](https://github.com/andrew781026/pencil-claude/pull/10) |
| 2026-12-27 | 新增待辦清單 `docs/TODO.md` | [#9](https://github.com/andrew781026/pencil-claude/pull/9) |
| 2026-12-27 | 登入或註冊時合併訪客購物車（訪客結帳流程恢復正常） | [#8](https://github.com/andrew781026/pencil-claude/pull/8) |
| 2026-12-27 | 登入密碼錯誤時顯示錯誤提示（`apiFetch` 不再對登入／註冊的 401 整頁導向） | [#7](https://github.com/andrew781026/pencil-claude/pull/7) |
| 2026-12-27 | Splash 首屏載入與首次進站開場（含設計稿） | [#6](https://github.com/andrew781026/pencil-claude/pull/6) |
| 2026-12-27 | Vue 掛載前不再閃現 `{{ }}`（`v-cloak`） | [#5](https://github.com/andrew781026/pencil-claude/pull/5) |
| 2026-12-27 | 運費計入訂單金額並單獨列出（`src/utils/shipping.js`、`orders.subtotal`／`shipping_fee`） | [#4](https://github.com/andrew781026/pencil-claude/pull/4) |
| 2026-12-27 | GitHub Actions CI（API 測試＋E2E，上傳錄影截圖）；`main` 分支保護要求 CI 通過 | [#3](https://github.com/andrew781026/pencil-claude/pull/3) |
| 2026-12-27 | 專案 MD 文件全面更新並補漏 | [#2](https://github.com/andrew781026/pencil-claude/pull/2) |
| 2026-12-27 | CLAUDE.md 新增分支與 PR 流程規則；`main` 開啟分支保護 | [#1](https://github.com/andrew781026/pencil-claude/pull/1) |
| 2026-12-27 | Playwright E2E 測試（錄影＋逐步截圖），`DB_PATH` 隔離資料庫 | 直接提交 `45c4521`（建立 PR 流程前） |
| 2026-12-24 | 前台全面改版「直排花曆」、商品照片換成設計稿那組 | 初始提交 `0383264` |
