const { test, expect } = require('@playwright/test');
const { shot, registerViaApi, loginInBrowser, getProducts, createProductViaApi, cartBadge, waitForVue } = require('./helpers');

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
    await waitForVue(page);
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

  test('未滿免運門檻：運費單獨列出並計入訂單與綠界金額', async ({ page, request }, testInfo) => {
    const cheap = await createProductViaApi(request, { name: `小雛菊-${Date.now()}`, price: 200 });
    const user = await registerViaApi(request, '運費測試員');
    await loginInBrowser(page, user);

    let ecpayPost = '';
    await page.route(ECPAY, async (route) => {
      ecpayPost = decodeURIComponent((route.request().postData() || '').replace(/\+/g, ' '));
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><h1>ECPay stub（E2E 攔截）</h1>' });
    });

    await page.goto(`/products/${cheap.id}`);
    await page.getByRole('button', { name: '加入購物車' }).click();
    await expect(cartBadge(page)).toHaveText('1');

    // 購物車：小計 200、運費 150、總計 350
    await page.goto('/cart');
    const summary = page.locator('aside').filter({ hasText: '訂單摘要' });
    await expect(page.getByText('再買 NT$ 300 就免運')).toBeVisible();
    await expect(summary).toContainText('NT$ 200');
    await expect(summary.locator('div').filter({ hasText: /^運費/ })).toContainText('NT$ 150');
    await expect(summary).toContainText('NT$ 350');
    await shot(page, testInfo, 'cart-with-shipping');

    // 數量 +2 → 小計 600，改為免運
    const item = page.locator('ul li').filter({ hasText: cheap.name });
    await item.getByRole('button', { name: '增加數量' }).click();
    await item.getByRole('button', { name: '增加數量' }).click();
    await expect(page.getByText('已達免運門檻，這筆訂單不收運費')).toBeVisible();
    await expect(summary.locator('div').filter({ hasText: /^運費/ })).toContainText('免運');
    await expect(summary).toContainText('NT$ 600');
    await shot(page, testInfo, 'cart-free-shipping');

    // 改回 1 件，再去結帳
    await item.getByRole('button', { name: '減少數量' }).click();
    await item.getByRole('button', { name: '減少數量' }).click();
    await expect(summary).toContainText('NT$ 350');

    await page.getByRole('button', { name: '前往結帳' }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await waitForVue(page);
    const checkoutSummary = page.locator('aside').filter({ hasText: '這次的花' });
    await expect(checkoutSummary).toContainText('NT$ 150');
    await expect(checkoutSummary).toContainText('NT$ 350');
    await page.locator('#recipient-name').fill('王小美');
    await page.locator('#recipient-email').fill('receiver@example.com');
    await page.locator('#recipient-address').fill('台北市大安區復興南路一段 1 號');
    await shot(page, testInfo, 'checkout-with-shipping');

    await page.getByRole('button', { name: '建立訂單並前往付款' }).click();
    await page.waitForURL(/payment-stage\.ecpay\.com\.tw/);
    expect(ecpayPost).toContain('TotalAmount=350');
    expect(ecpayPost).toMatch(/ItemName=[^&]*#運費 x1/);

    // 訂單詳情：商品小計、運費、總計三行
    await page.goto('/orders');
    await expect(page.locator('ul li').first()).toContainText('NT$ 350');
    await page.locator('ul li').first().getByRole('link').click();
    const tfoot = page.locator('tfoot');
    await expect(tfoot.locator('tr').nth(0)).toContainText('NT$ 200');
    await expect(tfoot.locator('tr').nth(1)).toContainText('NT$ 150');
    await expect(tfoot.locator('tr').nth(2)).toContainText('NT$ 350');
    await shot(page, testInfo, 'order-detail-with-shipping');
  });

  test('訪客加入購物車 → 結帳時註冊 → 購物車保留並回到結帳頁', async ({ page, request }, testInfo) => {
    const products = await getProducts(request);
    const lily = products.find((p) => p.name === '白色百合花禮盒');

    // 訪客加入 2 件
    await page.goto(`/products/${lily.id}`);
    await waitForVue(page);
    await page.getByRole('button', { name: '增加數量' }).click();
    await page.getByRole('button', { name: '加入購物車' }).click();
    await expect(cartBadge(page)).toHaveText('1');

    await page.goto('/cart');
    await page.getByRole('button', { name: '前往結帳' }).click();
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcheckout|\/login\?redirect=\/checkout/);
    await waitForVue(page);
    await shot(page, testInfo, 'guest-to-login');

    // 在登入頁註冊新帳號
    await page.getByRole('tab', { name: '註冊新帳號' }).click();
    await page.locator('#register-name').fill('訪客轉會員');
    await page.locator('#register-email').fill(`guest-${Date.now()}@example.com`);
    await page.locator('#register-password').fill('flower-123');
    await page.getByRole('button', { name: '建立帳號' }).click();

    // 回到結帳頁，訪客時加入的商品還在
    await expect(page).toHaveURL(/\/checkout$/);
    await waitForVue(page);
    const summary = page.locator('aside').filter({ hasText: '這次的花' });
    await expect(summary).toContainText(lily.name);
    await expect(summary).toContainText(`NT$ ${(lily.price * 2).toLocaleString()}`);
    await expect(cartBadge(page)).toHaveText('1');
    await shot(page, testInfo, 'checkout-after-register');
  });

  test('未登入直接開結帳頁會被導向登入', async ({ page }, testInfo) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcheckout/);
    await shot(page, testInfo, 'checkout-redirect-login');
  });
});
