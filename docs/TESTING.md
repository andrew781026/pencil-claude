# 測試規範與指南

## 測試框架

| 工具 | 用途 |
|------|------|
| [Vitest](https://vitest.dev/) | 測試執行器（相容 Jest API） |
| [supertest](https://github.com/ladjs/supertest) | HTTP 請求測試（直接對 Express app 發請求，不啟動伺服器） |
| [Playwright](https://playwright.dev/) | E2E 瀏覽器測試（見下方「E2E 測試」） |

## 執行指令

```bash
# 執行全部 API 測試（需要 JWT_SECRET，見「常見陷阱」）
npm run test

# 沒有 .env 時可臨時指定
JWT_SECRET=test-secret npm test

# 等同於
npx vitest run
```

## 測試設定

**設定檔**：`vitest.config.js`

```javascript
export default defineConfig({
  test: {
    globals: true,          // describe/it/expect 為全域變數，無需 import
    fileParallelism: false, // 停用檔案平行執行（循序執行）
    sequence: {
      files: [              // 指定執行順序
        'tests/auth.test.js',
        'tests/products.test.js',
        'tests/cart.test.js',
        'tests/orders.test.js',
        'tests/adminProducts.test.js',
        'tests/adminOrders.test.js',
        'tests/shipping.test.js',
        'tests/cartMerge.test.js',
        'tests/ecpayNotify.test.js',
        'tests/layout.test.js',
      ],
    },
    hookTimeout: 10000,     // beforeAll/afterAll 等 hook 的逾時時間（10 秒）
    include: ['tests/**/*.test.js'], // 只收 API 測試，避免撿到 e2e/*.spec.js
  },
});
```

## 測試檔案表

| 檔案 | 測試範圍 | 依賴 |
|------|----------|------|
| `tests/setup.js` | 輔助函式（非測試檔案） | — |
| `tests/auth.test.js` | 註冊、登入、重複 email、個人資料 | 無（首先執行，建立種子資料） |
| `tests/products.test.js` | 商品列表、分頁、詳情、404 | 依賴種子商品存在 |
| `tests/cart.test.js` | 加入購物車、查看、更新數量、刪除、訪客 vs 登入 | 依賴商品存在 + 使用者認證 |
| `tests/orders.test.js` | 建立訂單、空購物車、認證要求、訂單列表、詳情、付款 | 依賴購物車有品項 |
| `tests/adminProducts.test.js` | 後台商品列表、新增、更新、刪除、權限檢查 | 依賴 admin 帳號 |
| `tests/adminOrders.test.js` | 後台訂單列表、詳情、狀態篩選 | 依賴訂單存在 + admin 帳號 |
| `tests/cartMerge.test.js` | 註冊／登入時合併訪客購物車、同商品數量相加且不超過庫存、無 session 或空購物車不合併、登入失敗不合併 | admin 帳號（自行建立測試商品） |
| `tests/ecpayNotify.test.js` | 綠界 ReturnURL：付款成功改 paid 並存 TradeNo、重送冪等、檢查碼錯誤或欄位竄改、模擬付款、RtnCode≠1、金額不符、MerchantID 不符、找不到訂單 | 種子商品 |
| `tests/layout.test.js` | 前後台 layout 的 Vue CDN 必須鎖定完整版本並帶 SRI，且兩者版本相同 | 無 |
| `tests/shipping.test.js` | 運費（未滿／剛好／超過 NT$500）、訂單與後台回傳小計與運費、綠界 TotalAmount／ItemName | admin 帳號（自行建立 NT$200／300 測試商品） |

## 執行順序與依賴關係

```
auth.test.js          ← 第 1 順位：建立使用者，驗證認證機制
    ↓
products.test.js      ← 第 2 順位：驗證種子商品（依賴 DB 初始化）
    ↓
cart.test.js          ← 第 3 順位：需要商品 + 認證 token
    ↓
orders.test.js        ← 第 4 順位：需要購物車有品項
    ↓
adminProducts.test.js ← 第 5 順位：需要 admin token
    ↓
adminOrders.test.js   ← 第 6 順位：需要訂單存在 + admin token
```

**為何要循序執行**：測試間存在資料依賴（例如 cart 測試新增的品項會在 orders 測試中用來建立訂單）。`fileParallelism: false` 確保測試檔案依序執行，避免競態條件。

## 輔助函式說明

**檔案**：`tests/setup.js`

### `getAdminToken()`

```javascript
async function getAdminToken()
```

- **用途**：以種子管理員帳號（`admin@hexschool.com` / `12345678`）登入，回傳 JWT token
- **回傳**：`string`（JWT token）
- **使用場景**：所有需要 admin 權限的測試

### `registerUser(overrides?)`

```javascript
async function registerUser(overrides = {})
```

- **用途**：註冊新測試使用者並回傳認證資訊
- **參數**：
  - `overrides.email`：自訂 email（預設：`test-{timestamp}-{random}@example.com`）
  - `overrides.password`：自訂密碼（預設：`password123`）
  - `overrides.name`：自訂名稱（預設：`測試使用者`）
- **回傳**：`{ token: string, user: { id, email, name, role } }`
- **使用場景**：需要一般使用者 token 的測試

### 共用匯出

```javascript
module.exports = { app, request, getAdminToken, registerUser };
```

- `app`：Express 應用實例（從 `../app` 引入）
- `request`：supertest 函式（已綁定 app）

## 撰寫新測試的步驟

### 1. 建立測試檔案

在 `tests/` 下建立 `yourFeature.test.js`：

```javascript
const { app, request, getAdminToken, registerUser } = require('./setup');

describe('Your Feature', () => {
  let token;
  let adminToken;

  beforeAll(async () => {
    // 取得測試用 token
    const { token: userToken } = await registerUser();
    token = userToken;
    adminToken = await getAdminToken();
  });

  describe('GET /api/your-endpoint', () => {
    it('should return data successfully', async () => {
      const res = await request(app)
        .get('/api/your-endpoint')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.error).toBeNull();
    });

    it('should return 401 without token', async () => {
      const res = await request(app)
        .get('/api/your-endpoint');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('UNAUTHORIZED');
    });
  });
});
```

### 2. 註冊測試執行順序

在 `vitest.config.js` 的 `sequence.files` 陣列中加入新檔案路徑，確保放在其依賴的測試之後：

```javascript
sequence: {
  files: [
    'tests/auth.test.js',
    'tests/products.test.js',
    'tests/cart.test.js',
    'tests/orders.test.js',
    'tests/adminProducts.test.js',
    'tests/adminOrders.test.js',
    'tests/yourFeature.test.js',  // ← 新增
  ],
},
```

### 3. 測試模式

```javascript
// 測試成功案例
it('should create resource', async () => {
  const res = await request(app)
    .post('/api/resource')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'test', value: 123 });

  expect(res.status).toBe(201);
  expect(res.body.data.name).toBe('test');
});

// 測試驗證錯誤
it('should return 400 for missing fields', async () => {
  const res = await request(app)
    .post('/api/resource')
    .set('Authorization', `Bearer ${token}`)
    .send({});

  expect(res.status).toBe(400);
  expect(res.body.error).toBe('VALIDATION_ERROR');
});

// 測試權限
it('should return 403 for non-admin', async () => {
  const res = await request(app)
    .get('/api/admin/resource')
    .set('Authorization', `Bearer ${token}`);  // 一般使用者

  expect(res.status).toBe(403);
  expect(res.body.error).toBe('FORBIDDEN');
});

// 測試訪客模式（X-Session-Id）
it('should work with session ID', async () => {
  const sessionId = 'test-session-' + Date.now();
  const res = await request(app)
    .get('/api/cart')
    .set('X-Session-Id', sessionId);

  expect(res.status).toBe(200);
});
```

## 常見陷阱

### 1. 測試順序依賴

測試檔案之間有隱式資料依賴。若調整 `sequence.files` 順序，可能導致後續測試因缺少前置資料而失敗。例如 `orders.test.js` 預期購物車中已有品項（由 `cart.test.js` 新增）。

### 2. 共用資料庫狀態

所有測試共用同一個 SQLite 資料庫檔案。測試中建立的資料不會自動清除，且可能影響後續測試。設計測試時應考慮：
- 使用唯一的 email/名稱，避免衝突
- `registerUser()` 已自動生成唯一 email（含 timestamp + random）

### 3. bcrypt 速度

測試環境下 `NODE_ENV=test` 會將 bcrypt salt rounds 降至 1，加速密碼雜湊。若未設定 `NODE_ENV=test`，每次註冊/登入會使用 10 rounds，顯著拖慢測試速度。

> **注意**：seed admin 的 bcrypt rounds 取決於 `database.js` 首次執行時的 `NODE_ENV`。但 `authRoutes.js` 中的 `register` 端點固定使用 `bcrypt.hashSync(password, 10)`（寫死 10 rounds），不受 NODE_ENV 影響。

### 4. hookTimeout 設定

`hookTimeout: 10000`（10 秒）。若 `beforeAll` 中需要多次 HTTP 請求（如註冊 + 登入 + 加入購物車），應注意是否超時。

### 5. 無 afterAll 清理

目前測試未實作資料清理。每次完整測試運行會累積測試資料在 `database.sqlite` 中。這通常不影響測試結果（因為使用唯一識別碼），但長期可能使測試資料庫膨脹。

### 6. 必須設定 JWT_SECRET

`.env` 不進版控。新 clone 的專案若沒有 `.env`，`JWT_SECRET` 為空，所有需要簽發或驗證 token 的測試都會回 500。先 `cp .env.example .env`，或以 `JWT_SECRET=test-secret npm test` 執行。

### 7. API 測試使用開發資料庫

Vitest 直接 `require('../app')`，資料寫入專案根目錄的 `database.sqlite`（與開發共用）。若不想污染開發資料，可指定獨立檔案：

```bash
DB_PATH=/tmp/api-test.sqlite JWT_SECRET=test-secret npm test
```

### 8. supertest 直接使用 app

測試透過 `request(app)` 直接對 Express 實例發送請求，不會啟動實際 HTTP 伺服器。這意味著：
- 不需要管理埠號衝突
- 不會觸發 `server.js` 中的 `app.listen()`
- `database.js` 在 `require('../app')` 時即初始化（建表 + 種子資料）

## E2E 測試（Playwright）

以真實瀏覽器走過前台主要流程，**每個案例都會錄影並截圖**。

```bash
npm run test:e2e          # 執行 E2E（desktop 1440×900 + mobile iPhone 13 兩組；不含真連綠界的案例）
npm run test:e2e:ecpay    # 只跑真連綠界 staging 的案例（ecpay-live project）
npm run test:e2e:report   # 開啟 HTML 報告，可逐案例看影片、截圖、trace
npx playwright test e2e/cart.spec.js --project=desktop   # 只跑單一檔案／裝置
```

首次執行前需安裝瀏覽器：`npx playwright install chromium`。

### 隔離資料庫

`playwright.config.js` 的 `webServer` 會以 port **3101** 啟動 `node server.js`，並帶入 `DB_PATH=e2e/.tmp/e2e.sqlite`（`src/database.js` 支援此環境變數）。每次執行前會刪除 `e2e/.tmp/`，所以都是全新的種子資料，不會碰到專案根目錄的 `database.sqlite`。

### 案例

| 檔案 | 涵蓋 |
|------|------|
| `e2e/storefront.spec.js` | 首頁 hero／精選／8 款商品、進入商品詳情與數量步進器、商品不存在、404 |
| `e2e/auth.spec.js` | 註冊欄位驗證、註冊後頁首切換與登出、既有帳號登入、密碼錯誤留在原頁顯示提示、登入失效時導向登入頁、未登入開需登入頁面時導向前不拋 JS 錯誤 |
| `e2e/cart.spec.js` | 訪客加入購物車與徽章、調整數量與免運進度、移除確認 modal、未登入結帳導向登入 |
| `e2e/checkout.spec.js` | 登入 → 結帳表單驗證 → 建立訂單 → 導向綠界 → 我的訂單／訂單詳情出現待付款；未滿免運門檻時運費單獨列出並計入購物車、結帳、綠界與訂單金額；訪客加入購物車 → 結帳時註冊 → 商品保留並回到結帳頁 |
| `e2e/order-result.spec.js` | 付款成功、付款失敗、結果未回傳時自動查詢並可重新確認、不能看別人的訂單 |
| `e2e/ecpay-webatm.spec.js` | **真連綠界 staging**（`@ecpay-live`，只在 `ecpay-live` project 跑）：註冊 → 登出再登入 → 首頁加入迷你多肉組合盆 → 結帳 → 綠界選網路ATM／台灣土地銀行 → 前往付款 → 模擬銀行頁 Save → 綠界付款成功 → 返回商店顯示已付款。對應 skill `e2e-ecpay-checkout` |
| `e2e/admin.spec.js` | 管理員進入商品／訂單管理、一般會員被擋、商品新增／刪除視窗與訂單詳情視窗為對話框且欄位有標籤（商品視窗案例僅桌機，後台尚無手機版排版） |
| `e2e/splash-intro.spec.js` | Splash：Vue 未載入時顯示、掛載後移除；開場：首次進首頁顯示、進入花店／略過／Esc 關閉並記錄、鎖捲動與焦點、非首頁不顯示、減少動態效果 |
| `e2e/template-flash.spec.js` | 攔下 Vue CDN，確認前台、需登入頁、後台在 Vue 掛載前都不露出 `{{ }}`；Vue 載入後正常顯示 |

> **以 Playwright MCP 手動驗收（含綠界真實付款）**：見 [e2e-mcp-prompt.md](./e2e-mcp-prompt.md)，貼給 Claude Code 即可依步驟操作並產出報告。

共用工具在 `e2e/helpers.js`：API 註冊／登入、寫入 localStorage 登入狀態、API 建單、`shot()` 具名全頁截圖、`waitForVue()`。

> **預設已看過首次進站開場**：`playwright.config.js` 的 `use.storageState` 預先寫入 `flower_intro_seen`，其他案例進首頁不會被開場擋住。要測開場時以 `test.use({ storageState: { cookies: [], origins: [] } })` 模擬全新瀏覽器。
>
> **固定覆蓋層截圖用 `shot(page, testInfo, name, { fullPage: false })`**：全頁截圖會把覆蓋層底下的頁面也印出來。

> **操作表單前先 `await waitForVue(page)`**：Vue 從 CDN 載入，CI 上較慢；在 `@submit.prevent` 綁定前點送出，表單會原生送出並重新載入，導致測試不穩定。

### 外部服務

- 除 `e2e/ecpay-webatm.spec.js` 外，綠界付款頁（`https://payment-stage.ecpay.com.tw/**`）以 `page.route` 攔截，回傳替身頁面，並斷言送出的表單含 `MerchantTradeNo`、`CheckMacValue`。
- `POST /api/orders/:id/check-payment` 會由伺服器向綠界查詢，E2E 在瀏覽器端以 `page.route` 回傳 mock 結果。

### 產出

- 錄影：`e2e/results/<案例>-<desktop|mobile>/video.webm`
- 截圖：同資料夾 `01-xxx.png`、`02-xxx.png`…（依步驟編號），另有結束時的 `test-finished-1.png`
- 報告：`e2e/report/index.html`
- 失敗時另保留 `trace.zip`（`npx playwright show-trace <路徑>`）

以上目錄皆已列入 `.gitignore`。

### CI（GitHub Actions）

`.github/workflows/ci.yml` 在以下時機自動執行：對 `main` 開的 PR、推上 `main`、手動觸發（Actions 頁面的 Run workflow）。

| Job | 內容 |
|-----|------|
| `API 測試（Vitest）` | 建立 `.env`（見 DEVELOPMENT.md「CI 的 .env」）→ `npm ci` → `npm run css:build` → `npm test`（`NODE_ENV=test` 由 workflow 提供；`DB_PATH` 指向 `.ci/`，不用專案資料庫） |
| `E2E 測試（Playwright）` | 建立 `.env` → `npm ci` → 安裝 Chromium（依 Playwright 版本快取）與中文字型 → `npm run test:e2e` → `npm run test:e2e:ecpay`（**失敗不擋合併**，job 仍顯示成功，另留 warning 與 summary）→ 兩次的 blob 報告合併成一份 HTML 報告 |
| `發佈 E2E 報告（GitHub Pages）` | 只在 `main` 的 push／手動執行時跑：把 HTML 報告發佈到 GitHub Pages，**E2E 成功或失敗都發佈** |

- CI 上 Playwright 會：失敗重試 1 次、禁止殘留 `test.only`、以 `github` reporter 在 PR 上標註失敗位置
- 每次執行（含失敗）都會上傳兩個 artifact，保留 14 天：
  - `e2e-report`：HTML 報告，下載解壓後開 `index.html`
  - `e2e-results`：每個案例的 `video.webm` 與逐步截圖
- 下載位置：PR 的 Checks → 點該次 CI → 頁面底部 Artifacts；或 `gh run download <run-id>`

### 線上 E2E 報告（GitHub Pages）

**https://andrew781026.github.io/pencil-claude/** 永遠是 `main` 最新一次 E2E 的 HTML 報告，供事後查核：

- 每個案例（含失敗與重試）都有錄影與逐步截圖，在報告中點案例即可播放；失敗案例另附 trace。
- `playwright.config.js` 的 `video: 'on'` 是刻意的：成功的案例也要留影片，請勿改為 `retain-on-failure`。
- PR 的執行不會發佈（`github-pages` 環境只允許 `main`），PR 的報告請下載 artifact。
- 下一次 `main` 執行會覆蓋報告；要找更早的紀錄，到該次 Actions 執行下載 artifact（保留 14 天）。
- 報告是公開網頁，內容只有 E2E 隔離資料庫裡的測試資料。
