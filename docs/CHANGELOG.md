# 更新日誌

所有重大變更皆記錄於此文件。格式參考 [Keep a Changelog](https://keepachangelog.com/)。

## [Unreleased]

### Added
- frontend-design skill 改為放進專案 `.claude/skills/frontend-design/`（複製自官方 plugin 1.1.1，附 Apache 2.0 `LICENSE.txt`），移除 `.claude/settings.json` 的 plugin 啟用設定，避免與 plugin 版重複
- E2E `e2e/ecpay-webatm.spec.js`：依 skill `e2e-ecpay-checkout` 的流程，真連綠界 staging 以網路ATM（台灣土地銀行）模擬付款，驗證回站後訂單為已付款；新增 Playwright project `ecpay-live`（`@ecpay-live` 標記，desktop／mobile 排除）與 `npm run test:e2e:ecpay`；CI 以獨立步驟執行、失敗不擋合併，兩次執行的 blob 報告合併為同一份 HTML 報告（含錄影，發佈到 GitHub Pages）
- CI 的 `.env` 改由 GitHub Secrets／Variables 產生：新增 composite action `.github/actions/write-dotenv`（以 `.env.example` 為底，`JWT_SECRET` 取自 secret、`ECPAY_ENV` 取自 variable 且只允許 `staging`）；API 測試不再於 workflow 寫死 `JWT_SECRET`，`playwright.config.js` 改讀 `.env` 的 `JWT_SECRET`（無則沿用 `e2e-secret`）
- 專案 Claude Code 設定 `.claude/settings.json`：啟用官方 plugin `frontend-design@claude-plugins-official`，團隊成員開專案時提示安裝
- 專案 skill `e2e-ecpay-checkout`（`.claude/skills/`）：以 Playwright MCP 測註冊到綠界網路ATM 付款的完整流程；截圖目錄 `docs/e2e-screenshots/` 加入 `.gitignore`
- CI 新增 `發佈 E2E 報告（GitHub Pages）` job：`main` 每次執行後把 Playwright HTML 報告（含每個案例錄影、截圖，成功失敗皆錄）發佈到 https://andrew781026.github.io/pencil-claude/，E2E 失敗也照樣發佈，供事後查核
- `docs/e2e-mcp-prompt.md`：交給 Playwright MCP 的 E2E 驗收提示詞，涵蓋前台瀏覽、購物車與運費、註冊登入、結帳並在綠界 staging 以測試卡真實付款、我的訂單、權限、後台（桌機＋手機）
- 專案 MCP 設定 `.mcp.json`：Playwright MCP（`@playwright/mcp@latest`），供 Claude Code 操作瀏覽器檢查頁面
- 綠界付款結果通知 `POST /ecpay/notify`（ReturnURL）：驗證 CheckMacValue 與 MerchantID，RtnCode=1、非模擬付款且金額相符時把待付款訂單改為已付款；冪等處理重送；回純文字 `1|OK`
- `orders` 新增 `ecpay_trade_no`（綠界交易編號）、`paid_at`（付款時間），由 ReturnURL 或 QueryTradeInfo 寫入
- Splash 首屏載入（前台每頁）：直排品牌字＋花莖線載入動畫，Vue 掛載後淡出；延遲 300ms 才出現，快速載入不閃現
- 首次進站開場（僅首頁、只出現一次）：花曆月頁設計，「進入花店」／「略過」／Esc 關閉後月頁向上翻起離場；設計稿新增桌機與手機各 2 幅
- E2E `splash-intro.spec.js`；Playwright 預設 storageState 視為已看過開場
- GitHub Actions CI（`.github/workflows/ci.yml`）：PR／push main 自動執行 API 測試與 Playwright E2E，上傳 HTML 報告與錄影截圖為 artifact；Playwright 於 CI 啟用重試 1 次、`forbidOnly`、`github` reporter
- 綠界 ECPay AIO 金流串接：結帳後導向綠界付款頁面完成真實付款流程
- 新增 `src/utils/ecpay.js` 工具模組：CheckMacValue 簽章產生/驗證、ECPay 專用 URL 編碼、QueryTradeInfo API 查詢
- 新增 `GET /ecpay/payment/:orderId` 頁面路由：產生自動送出的 ECPay 付款表單
- 新增 `POST /api/orders/:id/check-payment` API：透過 QueryTradeInfo API 主動查詢付款狀態（取代本地端無法接收的 Server Notify）
- 訂單新增 `merchant_trade_no` 欄位：對應綠界 MerchantTradeNo，由 order_no 去除連字號產生

- 前台設計稿 `design/storefront.pen`（Pencil）：桌機 11 幅、手機 7 幅與共用元件
- 前台專用頁尾 `views/partials/front-footer.ejs`、結帳步驟 `views/partials/checkout-steps.ejs`
- 首頁、品牌、登入、404 用圖 `public/images/*.jpg`
- 8 款商品照片 `public/images/products/*.jpg`（取自設計稿，同一背景與光線）；種子資料 `image_url` 改指向此處，原本的 Unsplash 外連不再使用
- Playwright E2E 測試（`e2e/`，`npm run test:e2e`）：6 個檔案、18 個案例 × desktop／mobile，每案錄影與逐步截圖；綠界付款頁以攔截替身取代
- `src/database.js` 支援 `DB_PATH` 環境變數，E2E 使用獨立資料庫
- `CartBadge`（header-init.js）：桌機與手機兩個購物車徽章共用，加入或移除後向 `/api/cart` 重新取數

### Changed
- Toast 顏色改由主題控制：`<body data-theme>` 選色組，`input.css` 定義 `--toast-*` 變數；後台恢復鼠尾草綠／紅／杏／灰與較大圓角，前台維持松綠／胭脂／薑黃／靛墨
- `POST /api/orders/:id/check-payment` 改為只更新 pending 訂單，並記錄綠界交易編號與付款時間（與 ReturnURL 一致）
- 文件全面更新：README（E2E 指令、開發流程）、ARCHITECTURE（目錄結構、前端架構、ECPay ReturnURL 說明）、DEVELOPMENT（前端規範、色票、Git 分支與 PR 流程、環境變數修正）、FEATURES（前台頁面行為、已知問題）、TESTING（JWT_SECRET 與獨立資料庫）
- `docs/plans/archive/` 計畫檔依 `YYYY-MM-DD-<name>.md` 規範重新命名
- 前台全面改版為「直排花曆」風格：宣紙灰底（paper）、靛墨（ink）、胭脂（rouge）單一強調色，標題用霞鶩文楷 TC、內文用 Noto Sans TC；中文直排標題見於首頁、品牌、登入、購物車空狀態與 404
- 前台各頁（首頁、商品詳情、購物車、結帳、登入／註冊、我的訂單、訂單詳情、404）重寫版面，支援手機寬度；手機版頁首改為購物車圖示加選單
- 訂單狀態標籤、付款結果橫幅、Toast 改用新色；訂單時間顯示至分鐘（將 SQLite UTC 時間轉為當地時間）
- `public/css/input.css`：body 預設樣式移入 `@layer base`，前台 utility 才能覆蓋；保留舊色票供後台使用
- 結帳頁面（checkout.js）：送出訂單後導向綠界付款頁面，不再直接跳轉訂單詳情
- 訂單詳情頁面（order-detail.ejs / order-detail.js）：原「付款成功/失敗」模擬按鈕改為「查詢付款狀態」與「前往付款」按鈕；從綠界導回時自動觸發付款狀態查詢

### Fixed
- 未登入開 `/checkout`、`/orders`、`/orders/:id` 時，導向登入頁前 Vue 拋出 TypeError：頁面腳本原本在 `setup()` 內 `return {}`，模板讀到未定義的綁定值；改為未登入時不掛載 Vue。新增 E2E 斷言導向時 console 無錯誤
- `/favicon.ico` 回 404：新增 `public/favicon.svg`、`public/favicon.ico`（胭脂色五瓣花），`head.ejs` 加上 `<link rel="icon">`；`tests/layout.test.js` 新增檢查
- 後台無障礙：商品新增／編輯、刪除確認、訂單詳情三個視窗加上 `role="dialog"`、`aria-modal` 與名稱；商品表單 label 以 `for`／`id` 綁定輸入框；訂單詳情關閉鈕加 `aria-label`。新增 E2E 以角色與標籤操作
- Vue CDN 未鎖定版本：前後台 layout 原本載入 `vue@3`（Vue 發新版時網站會未經測試自動換用），改為鎖定 `vue@3.5.48` 並加上 SRI `integrity`；新增 `tests/layout.test.js` 防止改回只寫大版本
- 訪客購物車登入後消失：登入／註冊成功時依 `X-Session-Id` 把訪客購物車併入會員購物車（同商品數量相加、不超過庫存），回傳 `cart_merged`。原本訪客按「前往結帳」→ 登入後，結帳頁因購物車為空被導回購物車頁，訪客結帳流程等於中斷
- 登入密碼錯誤看不到錯誤提示：`apiFetch()` 原本對所有 401 都整頁導向 `/login`，toast 來不及顯示；現在登入／註冊端點的 401 交給頁面顯示「Email 或密碼錯誤」，其他 API 的 401 仍視為登入失效並導向登入頁
- Vue 掛載前閃現 `{{ }}` 與 v-if 各分支：所有頁面 `#app` 加上 `v-cloak`，`input.css` 新增 `[v-cloak] { display: none !important }`；新增 E2E `template-flash.spec.js`（攔下 Vue CDN 驗證）
- 運費未計入訂單金額：購物車與結帳頁顯示含 NT$150 運費，但訂單 `total_amount` 與綠界 `TotalAmount` 不含運費。現在後端依 `src/utils/shipping.js` 計算運費，`total_amount = subtotal + shipping_fee`

### Changed（運費）
- `orders` 新增 `subtotal`、`shipping_fee` 欄位（舊訂單回填 `subtotal = total_amount`、`shipping_fee = 0`）
- `GET /api/cart` 新增 `shipping_fee`、`grand_total`、`free_shipping_threshold`；訂單 API 與後台訂單 API 回傳 `subtotal`、`shipping_fee`
- 運費單獨列出：購物車、結帳、訂單詳情、後台訂單詳情分列小計／運費／總計；綠界 ItemName 多列「運費 x1」
- 前端不再寫死 500／150：金額取自 API，文案取自 `app.locals.shipping`

## [1.0.0] - 2026-04-12

### 新增
- 使用者註冊、登入、個人資料 API
- 商品列表與詳情 API（公開）
- 購物車 CRUD API（雙模式認證：JWT / X-Session-Id）
- 訂單建立、查詢、模擬付款 API
- 後台商品管理 API（CRUD）
- 後台訂單查詢 API（含狀態篩選）
- EJS 前台頁面（首頁、商品詳情、購物車、結帳、訂單）
- EJS 後台頁面（商品管理、訂單管理）
- SQLite 資料庫自動初始化與種子資料
- Vitest 測試套件（6 個測試檔案，循序執行）
- Swagger/OpenAPI 文件生成
- Tailwind CSS 樣式系統
- 專案文件結構建立
