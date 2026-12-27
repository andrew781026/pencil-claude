const { test, expect } = require('@playwright/test');
const { shot, ADMIN, loginViaApi, loginInBrowser, registerViaApi, openMenuIfMobile } = require('./helpers');

test.describe('後台', () => {
  test('管理員可進入商品管理與訂單管理', async ({ page, request }, testInfo) => {
    const admin = await loginViaApi(request, ADMIN);
    await loginInBrowser(page, admin);

    await page.goto('/');
    await openMenuIfMobile(page, testInfo);
    await page.locator('#auth-nav').getByRole('link', { name: '後台管理' }).click();
    await expect(page).toHaveURL(/\/admin\/products$/);
    await expect(page.getByText('粉色玫瑰花束').first()).toBeVisible();
    await shot(page, testInfo, 'admin-products');

    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/admin\/orders$/);
    await page.waitForLoadState('networkidle');
    await shot(page, testInfo, 'admin-orders');
  });

  test('一般會員開後台會被導回登入頁', async ({ page, request }, testInfo) => {
    const user = await registerViaApi(request, '一般會員');
    await loginInBrowser(page, user);
    await page.goto('/admin/products');
    await expect(page).toHaveURL(/\/login$/);
    await shot(page, testInfo, 'admin-forbidden');
  });
});
