const { test, expect } = require('@playwright/test');
const { shot, ADMIN, loginViaApi, loginInBrowser, registerViaApi, openMenuIfMobile, getProducts, createOrderViaApi, waitForVue, isMobile } = require('./helpers');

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

  test('商品新增／刪除視窗是對話框，欄位有標籤', async ({ page, request }, testInfo) => {
    // 後台尚無手機版排版：390px 寬時表格溢出，價格欄蓋住「刪除」按鈕（見 docs/TODO.md）
    test.skip(isMobile(testInfo), '後台商品表格在手機寬度無法操作');
    const admin = await loginViaApi(request, ADMIN);
    await loginInBrowser(page, admin);
    const name = `標籤測試花-${Date.now()}`;

    await page.goto('/admin/products');
    await waitForVue(page);
    await page.getByRole('button', { name: '+ 新增商品' }).click();
    const form = page.getByRole('dialog', { name: '新增商品' });
    await expect(form).toBeVisible();
    await form.getByLabel('商品名稱').fill(name);
    await form.getByLabel('商品描述').fill('E2E 測試商品');
    await form.getByLabel('價格').fill('320');
    await form.getByLabel('庫存').fill('5');
    await form.getByLabel('圖片 URL').fill('/images/products/succulent.jpg');
    await shot(page, testInfo, 'admin-product-dialog');
    await form.getByRole('button', { name: '儲存' }).click();
    await expect(form).toBeHidden();

    const row = page.getByRole('row').filter({ hasText: name });
    await expect(row).toContainText('NT$ 320');
    await row.getByRole('button', { name: '刪除' }).click();
    const confirm = page.getByRole('dialog', { name: '確認刪除' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: '確認刪除' }).click();
    await expect(row).toHaveCount(0);
  });

  test('訂單詳情視窗是對話框', async ({ page, request }, testInfo) => {
    const user = await registerViaApi(request, '後台詳情測試');
    const [first] = await getProducts(request);
    const order = await createOrderViaApi(request, user.token, first.id, 1);
    const admin = await loginViaApi(request, ADMIN);
    await loginInBrowser(page, admin);

    await page.goto('/admin/orders');
    await waitForVue(page);
    await page.getByRole('row').filter({ hasText: order.order_no }).click();
    const detail = page.getByRole('dialog', { name: '訂單詳情' });
    await expect(detail).toBeVisible();
    await expect(detail).toContainText(order.order_no);
    await shot(page, testInfo, 'admin-order-dialog');
  });
});
