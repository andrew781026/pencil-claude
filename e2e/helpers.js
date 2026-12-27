const { expect } = require('@playwright/test');

const ADMIN = { email: 'admin@hexschool.com', password: '12345678' };

function uniqueEmail(prefix = 'e2e') {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

/** 經 API 註冊新使用者，回傳 { token, user, email, password } */
async function registerViaApi(request, name = 'E2E 測試員') {
  const email = uniqueEmail();
  const password = 'e2e-pass-123';
  const res = await request.post('/api/auth/register', { data: { name, email, password } });
  expect(res.ok(), await res.text()).toBeTruthy();
  const { data } = await res.json();
  return { ...data, email, password };
}

async function loginViaApi(request, { email, password }) {
  const res = await request.post('/api/auth/login', { data: { email, password } });
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).data;
}

/** 將登入狀態寫入瀏覽器 localStorage（與 public/js/auth.js 相同 key） */
async function loginInBrowser(page, { token, user }) {
  await page.addInitScript(([t, u]) => {
    if (!localStorage.getItem('flower_token')) {
      localStorage.setItem('flower_token', t);
      localStorage.setItem('flower_user', u);
    }
  }, [token, JSON.stringify(user)]);
}

/** 以管理員建立測試商品（種子商品都 ≥ NT$500，測運費需要便宜商品） */
async function createProductViaApi(request, { name, price, stock = 50 }) {
  const admin = await loginViaApi(request, ADMIN);
  const res = await request.post('/api/admin/products', {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { name, description: 'E2E 測試商品', price, stock, image_url: '/images/products/succulent.jpg' },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).data;
}

async function getProducts(request) {
  const res = await request.get('/api/products?page=1&limit=20');
  return (await res.json()).data.products;
}

/** 以使用者 token 建立一筆待付款訂單，回傳訂單 */
async function createOrderViaApi(request, token, productId, quantity = 1) {
  const headers = { Authorization: `Bearer ${token}` };
  const add = await request.post('/api/cart', { headers, data: { productId, quantity } });
  expect(add.ok(), await add.text()).toBeTruthy();
  const res = await request.post('/api/orders', {
    headers,
    data: { recipientName: '王小美', recipientEmail: 'receiver@example.com', recipientAddress: '台北市大安區復興南路一段 1 號' },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  const { id } = (await res.json()).data;
  // 取完整訂單（含收件資訊與品項），供頁面 mock 使用
  const full = await request.get(`/api/orders/${id}`, { headers });
  return (await full.json()).data;
}

/** 全頁截圖並附到報告；檔名帶序號，方便依步驟閱讀 */
async function shot(page, testInfo, name, { fullPage = true } = {}) {
  testInfo._shotNo = (testInfo._shotNo || 0) + 1;
  const file = testInfo.outputPath(`${String(testInfo._shotNo).padStart(2, '0')}-${name}.png`);
  // 全頁截圖時 sticky 頁首會被印在頁面中段，截圖當下改為 static
  await page.screenshot({ path: file, fullPage, animations: 'disabled', style: 'header.sticky { position: static !important; }' });
  await testInfo.attach(name, { path: file, contentType: 'image/png' });
}

/**
 * 等 Vue 掛載完成（Vue 3 會在掛載容器加上 data-v-app）。
 * in-DOM template 在掛載前就看得到，若太早操作，事件尚未綁定（例如表單會原生送出）。
 */
async function waitForVue(page) {
  await page.waitForFunction(() => document.querySelector('#app')?.hasAttribute('data-v-app'));
}

function isMobile(testInfo) {
  return testInfo.project.name === 'mobile';
}

/** 手機版的帳號區在漢堡選單內，需先展開 */
async function openMenuIfMobile(page, testInfo) {
  if (!isMobile(testInfo)) return;
  const toggle = page.locator('#menu-toggle');
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(page.locator('#site-menu')).toBeVisible();
}

function cartBadge(page) {
  return page.locator('[data-cart-badge]:visible');
}

function toast(page, text) {
  return page.locator('#notification-toast', { hasText: text });
}

module.exports = {
  ADMIN, uniqueEmail, registerViaApi, loginViaApi, loginInBrowser, getProducts, createProductViaApi,
  createOrderViaApi, shot, waitForVue, isMobile, openMenuIfMobile, cartBadge, toast,
};
