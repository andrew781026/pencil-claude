# 花卉電商網站（backend-project）

花卉電商全端應用，提供前台商品瀏覽、購物車、訂單管理，以及後台商品與訂單管理功能。支援訪客購物車（X-Session-Id）與會員登入（JWT）雙模式。

## 技術棧

| 分類 | 技術 | 版本 |
|------|------|------|
| 執行環境 | Node.js | — |
| Web 框架 | Express | ~4.16.1 |
| 資料庫 | SQLite（better-sqlite3） | ^12.8.0 |
| 模板引擎 | EJS | ^5.0.1 |
| CSS 框架 | Tailwind CSS | ^4.2.2 |
| 認證 | JSON Web Token（jsonwebtoken） | ^9.0.2 |
| 密碼雜湊 | bcrypt | ^6.0.0 |
| ID 生成 | uuid（v4） | ^11.1.0 |
| CORS | cors | ^2.8.5 |
| 環境變數 | dotenv | ^16.4.7 |
| API 文件 | swagger-jsdoc | ^6.2.8 |
| 測試框架 | Vitest | ^2.1.9 |
| HTTP 測試 | supertest | ^7.2.2 |
| E2E 測試 | Playwright（@playwright/test） | ^1.66.1 |
| 前端互動 | Vue 3（CDN，in-DOM template） | 3.x |
| 設計稿 | Pencil（`design/storefront.pen`） | — |

## 快速開始

```bash
# 1. 安裝依賴
npm install

# 2. 設定環境變數
cp .env.example .env
# 編輯 .env，至少設定 JWT_SECRET

# 3. 啟動伺服器（含 CSS 編譯）
npm run start
# 伺服器預設在 http://localhost:3001

# 4. 開發模式（分別啟動）
npm run dev:server   # 啟動 Express 伺服器
npm run dev:css      # Tailwind CSS watch 模式

# 5. 執行測試
npm run test                     # API 測試（Vitest）
npx playwright install chromium  # E2E 首次執行前安裝瀏覽器
npm run test:e2e                 # E2E 測試（Playwright，錄影＋截圖）

# 6. 生成 OpenAPI 文件
npm run openapi
```

### 預設帳號

| 角色 | Email | 密碼 |
|------|-------|------|
| 管理員 | admin@hexschool.com | 12345678 |

管理員帳號在伺服器首次啟動時自動建立（可透過 `ADMIN_EMAIL` / `ADMIN_PASSWORD` 環境變數自訂）。

## 常用指令

| 指令 | 說明 |
|------|------|
| `npm run start` | 編譯 CSS + 啟動伺服器 |
| `npm run dev:server` | 僅啟動伺服器 |
| `npm run dev:css` | Tailwind CSS watch 模式 |
| `npm run css:build` | 編譯並壓縮 CSS |
| `npm run test` | 執行 API 測試（Vitest） |
| `npm run test:e2e` | 執行 E2E 測試（Playwright，desktop + mobile，錄影＋截圖） |
| `npm run test:e2e:ecpay` | 真連綠界 staging 的 E2E（網路ATM 付款到回站已付款） |
| `npm run test:e2e:report` | 開啟 E2E HTML 報告 |
| `npm run openapi` | 生成 openapi.json |

## 開發流程

- **不可直接在 `main` commit／push**（GitHub 已開分支保護）。每次修改開新分支，推上後開 PR 送審，審核通過才合併。詳見 [DEVELOPMENT.md](./DEVELOPMENT.md#git-分支與-pr-流程)。
- 每個 PR 由 GitHub Actions 自動跑 API 測試與 E2E 測試，錄影與截圖可在該次執行的 Artifacts 下載。
- `main` 最新一次 E2E 報告（含每個案例的錄影，成功失敗都有）發佈在 GitHub Pages：https://andrew781026.github.io/pencil-claude/
- 功能開發先在 `docs/plans/` 寫計畫，完成後移至 `docs/plans/archive/`，並更新 `FEATURES.md`、`CHANGELOG.md`。
- 還沒做或待決定的事記在 [TODO.md](./TODO.md)；完成後移到「已完成」並附上 PR 編號。

## 文件索引

| 文件 | 說明 |
|------|------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 架構、目錄結構、資料流 |
| [DEVELOPMENT.md](./DEVELOPMENT.md) | 開發規範、命名規則、計畫歸檔流程 |
| [FEATURES.md](./FEATURES.md) | 功能列表與完成狀態（含行為描述） |
| [TESTING.md](./TESTING.md) | 測試規範與指南 |
| [CHANGELOG.md](./CHANGELOG.md) | 更新日誌 |
| [TODO.md](./TODO.md) | 待辦清單：待審核、待辦、待討論、已完成 |
| [plans/](./plans/) | 開發計畫目錄 |
| [plans/archive/](./plans/archive/) | 已完成計畫歸檔 |
