# 開發規範

## 命名規則對照表

| 類別 | 規則 | 範例 |
|------|------|------|
| 檔案名稱（路由） | camelCase | `authRoutes.js`, `adminProductRoutes.js` |
| 檔案名稱（middleware） | camelCase | `authMiddleware.js`, `errorHandler.js` |
| 檔案名稱（測試） | camelCase + `.test.js` | `auth.test.js`, `adminOrders.test.js` |
| 檔案名稱（E2E） | kebab-case + `.spec.js` | `order-result.spec.js`, `checkout.spec.js` |
| 檔案名稱（前端 JS） | kebab-case | `header-init.js`, `admin-products.js` |
| 檔案名稱（EJS 模板） | kebab-case | `product-detail.ejs`, `order-detail.ejs` |
| 資料庫表名 | snake_case（複數） | `users`, `cart_items`, `order_items` |
| 資料庫欄位名 | snake_case | `user_id`, `created_at`, `password_hash` |
| API 路徑 | kebab-case | `/api/auth/register`, `/api/admin/products` |
| Request Body 欄位 | camelCase | `productId`, `recipientName`, `recipientEmail` |
| Response 欄位 | snake_case（與 DB 一致） | `order_no`, `total_amount`, `image_url` |
| JavaScript 變數 | camelCase | `cartItems`, `totalAmount`, `orderNo` |
| JavaScript 函式 | camelCase | `dualAuth()`, `getOwnerCondition()`, `generateOrderNo()` |
| 環境變數 | UPPER_SNAKE_CASE | `JWT_SECRET`, `ADMIN_EMAIL`, `FRONTEND_URL` |

> **注意**：Request Body 使用 camelCase，但 Response 使用 snake_case（直接映射資料庫欄位）。此為現有設計決策。

## 模組系統

本專案使用 **CommonJS**（`require` / `module.exports`）。

```javascript
// 引入
const express = require('express');
const db = require('../database');
const authMiddleware = require('../middleware/authMiddleware');

// 匯出
module.exports = router;
module.exports = authMiddleware;
module.exports = db;
```

注意事項：
- `vitest.config.js` 使用 ESM（`import`），因為 Vitest 要求
- 測試檔案（`tests/*.test.js`）與 E2E（`e2e/*.spec.js`、`playwright.config.js`）使用 CommonJS
- 前端 JS（`public/js/`）在瀏覽器中以 `<script>` 載入，使用全域變數模式

## 新增 API 端點步驟

1. **建立或選擇路由檔案**：在 `src/routes/` 下，依功能分類
2. **定義路由**：

```javascript
const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  // 驗證輸入
  // 執行業務邏輯
  // 回傳統一格式
  res.json({
    data: { /* 結果 */ },
    error: null,
    message: '成功'
  });
});

module.exports = router;
```

3. **掛載路由**：在 `app.js` 中加入：

```javascript
app.use('/api/your-path', require('./src/routes/yourRoutes'));
```

4. **加入認證**（如需要）：

```javascript
// 全路由認證
router.use(authMiddleware);
router.use(authMiddleware, adminMiddleware);

// 單一路由認證
router.get('/profile', authMiddleware, (req, res) => { ... });
```

5. **撰寫 JSDoc**（用於 OpenAPI 生成）：

```javascript
/**
 * @openapi
 * /api/your-path:
 *   get:
 *     summary: 端點說明
 *     tags: [YourTag]
 *     ...
 */
```

6. **撰寫測試**：在 `tests/` 下新增對應測試檔案
7. **更新 vitest.config.js**：在 `sequence.files` 中加入新測試檔案（注意順序依賴）
8. **若影響前台流程**：補上或更新 `e2e/*.spec.js`，執行 `npm run test:e2e`

## 新增 Middleware 步驟

1. 在 `src/middleware/` 下建立檔案
2. 遵循以下結構：

```javascript
function yourMiddleware(req, res, next) {
  // 邏輯處理
  // 成功：呼叫 next()
  // 失敗：直接回應
  if (/* 失敗條件 */) {
    return res.status(4xx).json({
      data: null,
      error: 'ERROR_CODE',
      message: '中文錯誤訊息'
    });
  }
  next();
}

module.exports = yourMiddleware;
```

3. 在 `app.js`（全域）或路由檔案（局部）中掛載

## 新增資料庫表步驟

1. 在 `src/database.js` 的 `initializeDatabase()` 中加入 `CREATE TABLE IF NOT EXISTS` 語句
2. ID 使用 `uuid.v4()` 生成的 TEXT 類型
3. 時間欄位使用 `TEXT DEFAULT (datetime('now'))`
4. 加入適當的 `CHECK` 約束和 `FOREIGN KEY`
5. 若需要種子資料，在 `initializeDatabase()` 中新增 seed 函式

```sql
CREATE TABLE IF NOT EXISTS your_table (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (ref_id) REFERENCES other_table(id)
);
```

## 環境變數表

| 變數 | 用途 | 必要性 | 預設值 |
|------|------|--------|--------|
| `JWT_SECRET` | JWT 簽章密鑰 | **必要**（缺少會崩潰） | 無 |
| `PORT` | 伺服器監聽埠號 | 選填 | `3001` |
| `BASE_URL` | 伺服器基礎 URL | 選填 | `http://localhost:3001` |
| `FRONTEND_URL` | CORS 允許來源 | 選填 | `http://localhost:3001`（app.js fallback） |
| `ADMIN_EMAIL` | 種子管理員信箱 | 選填 | `admin@hexschool.com` |
| `ADMIN_PASSWORD` | 種子管理員密碼 | 選填 | `12345678` |
| `NODE_ENV` | 執行環境 | 選填 | 無（影響種子 admin 的 bcrypt salt rounds：`test` → 1，其他 → 10） |
| `DB_PATH` | SQLite 檔案路徑 | 選填 | 專案根目錄 `database.sqlite`（E2E 用 `e2e/.tmp/e2e.sqlite`） |
| `ECPAY_MERCHANT_ID` | 綠界商店代號 | 選填 | `3002607`（綠界測試特店） |
| `ECPAY_HASH_KEY` | 綠界 HashKey | 選填 | 測試特店金鑰（見 `src/utils/ecpay.js`） |
| `ECPAY_HASH_IV` | 綠界 HashIV | 選填 | 測試特店向量（見 `src/utils/ecpay.js`） |
| `ECPAY_ENV` | 綠界環境：`staging` 或 `production` | 選填 | `staging` |

### CI（GitHub Actions）的 `.env`

CI 不進版控 `.env`，而是每次執行時由 `.github/actions/write-dotenv` 以 `.env.example` 為底產生：

| 變數 | 來源 | 設定位置 |
|------|------|----------|
| `JWT_SECRET` | Repository **secret** `JWT_SECRET`（隨機 64 字元 hex） | Settings → Secrets and variables → Actions → Secrets |
| `ECPAY_ENV` | Repository **variable** `ECPAY_ENV`（`staging`） | 同上 → Variables |
| 其餘 | `.env.example` 原值（綠界商店代號／金鑰為公開的 staging 測試值）；`FRONTEND_URL` 改為 `http://localhost:3001` | — |

- `ECPAY_ENV` 不是 `staging` 時，該步驟直接失敗，CI 不會連到綠界正式環境
- 取不到 secret（例如 fork 發的 PR）時，以該次執行的隨機值代替，並在 log 留 warning
- 更換 `JWT_SECRET`：`openssl rand -hex 32 | gh secret set JWT_SECRET`（只影響 CI，不影響本機或正式環境）
- API 測試與 E2E（`playwright.config.js` 會讀 `.env`，把 `JWT_SECRET` 帶給測試伺服器）都使用這份 `.env`

> `BASE_URL` 也用於組綠界的 `ReturnURL`、`ClientBackURL`，需為瀏覽器可開啟的網址。部署時應設為 `https://<網域>`（不帶 port）：綠界只會把付款結果通知送到 443 port 的合法網域，且主機不可放在 CDN 後方，否則 `POST /ecpay/notify` 收不到通知。

## 前端開發規範

### 新增前台頁面步驟

1. 在 `src/routes/pageRoutes.js` 加路由，呼叫 `renderFront(res, '<page>', { title, pageScript: '<page>' })`（後台用 `renderAdmin`）
2. 在 `views/pages/` 新增 EJS，最外層為 `<div id="app" v-cloak>`（**一定要加 `v-cloak`**，否則 Vue 掛載前會露出 `{{ }}`）；需要傳給前端的值放 `data-*` 屬性
3. 在 `public/js/pages/` 新增同名腳本，以 `Vue.createApp(...).mount('#app')` 掛載；需登入的頁面開頭呼叫 `Auth.requireAuth()`
4. API 一律用 `apiFetch()`，提示用 `Notification.show()`，影響購物車數量時呼叫 `CartBadge.refresh()`
5. 補上 E2E 案例

### 樣式規則

- **Tailwind class 必須是完整字面字串**：Tailwind v4 會掃描原始碼產生 CSS，JS 內不可用字串拼接 class（如 `'bg-' + color`），要寫成 `{ success: 'bg-pine text-white' }` 這類完整字串
- **前台色票與字型**（定義於 `public/css/input.css` 的 `@theme`）：

| token | 色碼 | 用途 |
|-------|------|------|
| `paper` | #F4F5F0 | 頁底 |
| `ink` / `ink-soft` / `ink-muted` | #1F2B3A / #4A5563 / #7C8590 | 主文字與按鈕、次要文字、輔助文字 |
| `rouge` / `rouge-dark` | #B23A55 / #962D46 | 唯一強調色：價格、CTA hover、錯誤 |
| `pine` | #3F6B5A | 成功、已付款 |
| `turmeric` | #B7791F | 待付款、警示 |
| `line` | #D8DBD2 | 分隔線、輸入框邊 |

- 標題用 `font-display`（霞鶩文楷 TC），內文用預設 `font-sans`（Noto Sans TC），金額加 `tabular-nums`
- 中文直排標題用 `vertical` utility（`writing-mode: vertical-rl`），只用於首頁 hero、品牌段、登入、購物車空狀態、404
- 圓角：圖片 2px、按鈕與輸入框 `rounded-md`、彈窗 10px；卡片不加陰影
- 後台沿用舊色票（rose／cream／sage…），**不要在後台頁面使用前台 token**；修改前後台共用檔（`head.ejs`、`notification.*`、`api.js`、`auth.js`）時要一併檢查後台
- **元件主題**：`<body data-theme="storefront">`（前台）／`data-theme="admin"`（後台）決定共用元件的色組。主題變數寫在 `input.css`（目前有 Toast 的 `--toast-success`／`-error`／`-warning`／`-info`／`-radius`／`-shadow`），共用元件只用 `.toast` 這類語意 class，不寫死顏色；要換色或新增主題，改 `input.css` 的 `[data-theme=…]` 區塊即可
- 設計稿在 `design/storefront.pen`（以 Pencil 開啟），改版前先改稿
- **z-index 層級**：頁首 `z-50`、刪除確認 modal `z-[60]`、Splash `z-[90]`、首次進站開場 `z-[95]`、Toast `z-[100]`
- **localStorage key**：`flower_token`、`flower_user`、`flower_session_id`、`flower_intro_seen`（開場已看過）

### 升級 Vue 版本

Vue 從 unpkg 載入，鎖定完整版號並帶 SRI，**不會自動升級**。要升級時：

1. 查最新版：`npm view vue@3 version`
2. 計算雜湊：`curl -sL https://unpkg.com/vue@<版本>/dist/vue.global.prod.js | openssl dgst -sha384 -binary | openssl base64 -A`
3. 同時修改 `views/layouts/front.ejs` 與 `views/layouts/admin.ejs` 的 `src` 版號與 `integrity="sha384-…"`（兩者必須相同，`tests/layout.test.js` 會檢查）
4. 開 PR，CI 的 E2E 全過才合併；雜湊錯誤時瀏覽器會拒絕載入 Vue，E2E 會全部失敗

## MCP 伺服器（Claude Code）

專案根目錄的 `.mcp.json` 是團隊共用的 MCP 設定，Claude Code 第一次在本專案啟動時會詢問是否啟用。

| 名稱 | 指令 | 用途 |
|------|------|------|
| `playwright` | `npx -y @playwright/mcp@latest` | 讓 Claude 操作瀏覽器檢查頁面（點擊、填表、截圖、看 console）；先 `npm run start` 再請 Claude 開 `http://localhost:3001` |

- 使用 `@latest`，每次啟動自動取最新版；若遇到新版不相容，再改為固定版本號並走 PR
- 自動化測試仍以 `npm run test:e2e`（`@playwright/test`）為準，MCP 只用於互動式檢查

## Claude Code Plugin（專案層級）

`.claude/settings.json` 是團隊共用的 Claude Code 設定（會 commit；個人設定請放 `.claude/settings.local.json`，已被 git 忽略）。

| Plugin | 來源 | 用途 |
|--------|------|------|
| `frontend-design` | `claude-plugins-official`（官方 marketplace） | 前端介面設計指引：做新頁面或改版時，讓 Claude 依明確的美學方向挑選字體、配色、版面，避免千篇一律的樣板感 |

- 第一次在本專案開 Claude Code 時，若本機尚未安裝，會提示安裝；也可執行 `/plugin install frontend-design@claude-plugins-official`
- 本專案前台已有既定設計（「直排花曆」，見 `design/storefront.pen` 與 `public/css/input.css` 的色票），使用此 plugin 時以既有設計為準

### 專案 Skill

| Skill | 位置 | 用途 |
|-------|------|------|
| `e2e-ecpay-checkout` | `.claude/skills/e2e-ecpay-checkout/SKILL.md` | 以 Playwright MCP 走註冊 → 登入 → 加入購物車 → 結帳 → 綠界 staging「網路ATM／台灣土地銀行」模擬付款 → 回站驗證已付款，每步截圖存 `docs/e2e-screenshots/<RUN_ID>/`（已被 git 忽略） |

- 說「跑 E2E」「測綠界網路ATM」等即會觸發；也可輸入 `/e2e-ecpay-checkout`
- 與 [e2e-mcp-prompt.md](./e2e-mcp-prompt.md) 的分工：該提示詞涵蓋完整主流程（信用卡付款、桌機＋手機）；此 skill 專測網路ATM 付款一條路徑

## Git 分支與 PR 流程

- **禁止直接在 `main` commit 或 push**。GitHub 已對 `main` 開啟分支保護：必須經 PR 合併，管理員也不例外，且禁止 force push 與刪除
- 每次修改從最新的 `main` 開新分支：

| 前綴 | 用途 | 範例 |
|------|------|------|
| `feat/` | 新功能 | `feat/wishlist` |
| `fix/` | 修正錯誤 | `fix/login-401-toast` |
| `test/` | 測試 | `test/e2e-checkout` |
| `docs/` | 文件 | `docs/update-md` |
| `chore/` | 設定、依賴、雜項 | `chore/bump-playwright` |

- Commit 訊息採 Conventional Commits 風格：`<type>: <中文摘要>`，例如 `fix: 登入密碼錯誤時顯示錯誤提示`
- 推上分支後以 `gh pr create` 開 PR，說明改了什麼、如何驗證；GitHub Actions（`.github/workflows/ci.yml`）會自動跑 API 與 E2E 測試，**CI 全綠才合併**
- 合併後：`git checkout main && git pull`，刪除已合併的分支

## JSDoc / OpenAPI 格式說明

路由檔案中使用 `@openapi` JSDoc 標記，供 `swagger-jsdoc` 解析生成 OpenAPI 3.0.3 規格。

### 範例

```javascript
/**
 * @openapi
 * /api/products:
 *   get:
 *     summary: 取得商品列表
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: 成功
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     products:
 *                       type: array
 *                       items:
 *                         type: object
 *                     pagination:
 *                       type: object
 *                 error:
 *                   type: string
 *                   nullable: true
 *                 message:
 *                   type: string
 */
```

### 標記規則

- `tags`：功能分類，使用 `[Auth]`、`[Products]`、`[Cart]`、`[Orders]`、`[Admin Products]`、`[Admin Orders]`
- `security`：需認證的端點加上 `- bearerAuth: []`，購物車端點同時列出 `- sessionId: []`
- `responses`：每個可能的 HTTP 狀態碼都應列出（200/201/400/401/403/404/409）
- 所有回應 schema 必須包含 `data`、`error`、`message` 三個頂層欄位

## 計畫歸檔流程

1. 計畫檔案命名格式：`YYYY-MM-DD-<feature-name>.md`（日期為計畫建立日）
2. 計畫文件結構：User Story → Spec → Tasks
3. 功能完成後：移至 `docs/plans/archive/`
4. 更新 `docs/FEATURES.md` 和 `docs/CHANGELOG.md`

### 計畫範本

```markdown
# YYYY-MM-DD 功能名稱

## User Story
作為 [角色]，我希望 [功能]，以便 [目的]。

## Spec
### API 規格
- 端點、方法、認證、Request/Response

### 資料庫變更
- 新增/修改的表與欄位

### 業務規則
- 驗證邏輯、錯誤處理、邊界條件

## Tasks
- [ ] 建立資料庫遷移
- [ ] 實作 API 端點
- [ ] 撰寫測試
- [ ] 更新文件
```
