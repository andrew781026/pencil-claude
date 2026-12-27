const { test, expect } = require('@playwright/test');
const { shot, registerViaApi, loginInBrowser, getProducts, cartBadge } = require('./helpers');

// 綠界測試站：一律攔截，E2E 不對外送出付款表單
const ECPAY = 'https://payment-stage.ecpay.com.tw/**';

test.describe('結帳流程', () => {
  test('登入 → 加入購物車 → 填收件資料 → 導向綠界 → 我的訂單出現待付款', async ({ page, request }, testInfo) => {
    const user = await registerViaApi(request, '結帳測試員');
    await loginInBrowser(page, user);
    const products = await getProducts(request);
    const rose = products.find((p) => p.name === '粉色玫瑰花束');

    let ecpayPost = null;
    await page.route(ECPAY, async (route) => {
      ecpayPost = route.request().postData() || '';
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><h1>ECPay stub（E2E 攔截）</h1>' });
    });

    await page.goto(`/products/${rose.id}`);
    await page.getByRole('button', { name: '加入購物車' }).click();
    await expect(cartBadge(page)).toHaveText('1');

    await page.goto('/cart');
    await shot(page, testInfo, 'cart-before-checkout');
    await page.getByRole('button', { name: '前往結帳' }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole('heading', { name: '收件資料' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '這次的花' })).toBeVisible();
    await shot(page, testInfo, 'checkout-empty');

    // 欄位驗證
    await page.getByRole('button', { name: '建立訂單並前往付款' }).click();
    await expect(page.locator('#recipient-name')).toHaveAttribute('aria-invalid', 'true');
    await shot(page, testInfo, 'checkout-errors');

    await page.locator('#recipient-name').fill('王小美');
    await page.locator('#recipient-email').fill('receiver@example.com');
    await page.locator('#recipient-address').fill('台北市大安區復興南路一段 1 號');
    await shot(page, testInfo, 'checkout-filled');

    await page.getByRole('button', { name: '建立訂單並前往付款' }).click();
    await page.waitForURL(/payment-stage\.ecpay\.com\.tw/);
    await expect(page.getByRole('heading', { name: /ECPay stub/ })).toBeVisible();
    expect(ecpayPost).toContain('MerchantTradeNo=');
    expect(ecpayPost).toContain('CheckMacValue=');
    await shot(page, testInfo, 'ecpay-stub');

    await page.goto('/orders');
    await expect(page.getByRole('heading', { name: '我的訂單' })).toBeVisible();
    const row = page.locator('ul li').first();
    await expect(row).toContainText('待付款');
    await expect(row).toContainText(`NT$ ${rose.price.toLocaleString()}`);
    await shot(page, testInfo, 'orders-list');

    await row.getByRole('link').click();
    await expect(page).toHaveURL(/\/orders\/[\w-]+$/);
    await expect(page.getByText('王小美')).toBeVisible();
    await expect(page.getByRole('link', { name: '前往綠界付款' })).toBeVisible();
    await shot(page, testInfo, 'order-detail-pending');
  });

  test('未登入直接開結帳頁會被導向登入', async ({ page }, testInfo) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcheckout/);
    await shot(page, testInfo, 'checkout-redirect-login');
  });
});
