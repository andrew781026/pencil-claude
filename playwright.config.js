// @ts-check
const { defineConfig, devices } = require('@playwright/test');

// 讀 .env（CI 由 GitHub Secrets 產生；本機自行建立），取 JWT_SECRET 等設定
require('dotenv').config({ quiet: true });

const PORT = 3101;
const BASE_URL = `http://localhost:${PORT}`;

module.exports = defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/results',
  fullyParallel: false,
  workers: 1, // 所有案例共用同一個 E2E 資料庫
  forbidOnly: !!process.env.CI, // CI 上禁止殘留 test.only
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', { outputFolder: 'e2e/report', open: 'never' }]]
    : [['list'], ['html', { outputFolder: 'e2e/report', open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    video: 'on', // 成功或失敗都錄影，報告發佈到 GitHub Pages 供事後查核；勿改為 retain-on-failure
    screenshot: 'on',
    trace: 'retain-on-failure',
    locale: 'zh-TW',
    // 預設視為已看過首次進站開場，避免擋住其他案例；開場本身在 intro.spec.js 以空白 storageState 測試
    storageState: {
      cookies: [],
      origins: [{ origin: BASE_URL, localStorage: [{ name: 'flower_intro_seen', value: '1' }] }],
    },
    timezoneId: 'Asia/Taipei',
  },
  projects: [
    // 真連綠界 staging 的案例標 @ecpay-live，只在 ecpay-live project 跑（npm run test:e2e:ecpay）
    { name: 'desktop', grepInvert: /@ecpay-live/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', grepInvert: /@ecpay-live/, use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'ecpay-live', grep: /@ecpay-live/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    // 每次以全新的 E2E 資料庫啟動，不碰專案根目錄的 database.sqlite
    command: 'rm -rf e2e/.tmp && mkdir -p e2e/.tmp && npm run css:build && node server.js',
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      PORT: String(PORT),
      DB_PATH: 'e2e/.tmp/e2e.sqlite',
      JWT_SECRET: process.env.JWT_SECRET || 'e2e-secret',
      NODE_ENV: 'test',
      BASE_URL,
      FRONTEND_URL: BASE_URL,
    },
  },
});
