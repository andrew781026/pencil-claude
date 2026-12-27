# 2026-12-27 GitHub Actions CI

## User Story
作為開發者，我希望每個 PR 自動跑 API 測試與 E2E 測試，以便審核時確認修改沒有破壞既有功能。

## Spec
- 觸發：`pull_request`（→ main）、`push`（main）、`workflow_dispatch`；同一 ref 新 push 取消舊工作
- Job `api-test`：Node 22、`npm ci`、`css:build`、`npm test`；`JWT_SECRET`／`NODE_ENV=test`／`DB_PATH=.ci/api-test.sqlite`
- Job `e2e`：快取 `~/.cache/ms-playwright`（key 含 Playwright 版本）、`fonts-noto-cjk`、`npm run test:e2e`；上傳 `e2e/report/`、`e2e/results/`（14 天）
- `playwright.config.js`：CI 時 `retries: 1`、`forbidOnly`、加 `github` reporter

## Tasks
- [x] 新增 `.github/workflows/ci.yml`
- [x] Playwright 設定支援 CI
- [x] 更新 TESTING／DEVELOPMENT／README／ARCHITECTURE／FEATURES／CHANGELOG
- [x] 在 PR 上確認 CI 全綠
