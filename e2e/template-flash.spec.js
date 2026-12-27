const { test, expect } = require('@playwright/test');
const { shot, registerViaApi, loginInBrowser, getProducts, createOrderViaApi, ADMIN, loginViaApi } = require('./helpers');

// 模擬「Vue 尚未載入」：攔下 unpkg 的 Vue，頁面停在掛載前的狀態。
// 這時 in-DOM template 不可以把 {{ ... }} 或 v-if 的各分支直接露給使用者。
async function blockVue(page) {
  await page.route('https://unpkg.com/vue@3/**', (route) => route.abort());
}

async function expectNoRawTemplate(page) {
  const visibleText = await page.locator('body').innerText();
  expect(visibleText).not.toContain('{{');
  await expect(page.locator('#app')).toBeHidden();
}

test.describe('Vue 掛載前不閃現模板', () => {
  test('前台公開頁面', async ({ page, request }, testInfo) => {
    const [product] = await getProducts(request);
    await blockVue(page);
    for (const [name, url] of [['home', '/'], ['product', `/products/${product.id}`], ['cart', '/cart'], ['login', '/login']]) {
      await page.goto(url);
      await expectNoRawTemplate(page);
      // 頁首、頁尾是伺服器渲染，不受影響
      await expect(page.locator('header')).toBeVisible();
      await shot(page, testInfo, `cloaked-${name}`);
    }
  });

  test('需登入的頁面', async ({ page, request }, testInfo) => {
    const user = await registerViaApi(request, '模板閃現測試');
    const [product] = await getProducts(request);
    const order = await createOrderViaApi(request, user.token, product.id, 1);
    await loginInBrowser(page, user);
    await blockVue(page);
    for (const [name, url] of [['checkout', '/checkout'], ['orders', '/orders'], ['order-detail', `/orders/${order.id}`]]) {
      await page.goto(url);
      await expectNoRawTemplate(page);
      await shot(page, testInfo, `cloaked-${name}`);
    }
  });

  test('後台頁面', async ({ page, request }, testInfo) => {
    const admin = await loginViaApi(request, ADMIN);
    await loginInBrowser(page, admin);
    await blockVue(page);
    for (const [name, url] of [['admin-products', '/admin/products'], ['admin-orders', '/admin/orders']]) {
      await page.goto(url);
      await expectNoRawTemplate(page);
      await shot(page, testInfo, `cloaked-${name}`);
    }
  });

  test('Vue 載入後正常顯示內容', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#app')).toBeVisible();
    await expect(page.locator('#app')).not.toHaveAttribute('v-cloak', /.*/);
    await expect(page.getByRole('heading', { name: '所有花藝' })).toBeVisible();
  });
});
