const { test, expect } = require('@playwright/test');
const { shot, getProducts, cartBadge, toast } = require('./helpers');

test.describe('購物車（訪客）', () => {
  test('加入購物車、調整數量、免運進度、移除', async ({ page, request }, testInfo) => {
    const products = await getProducts(request);
    const succulent = products.find((p) => p.name === '迷你多肉組合盆'); // NT$ 低於免運門檻

    await page.goto('/cart');
    await expect(page.getByRole('heading', { name: '購物車裡還沒有花' })).toBeVisible();
    await shot(page, testInfo, 'cart-empty');

    await page.goto(`/products/${succulent.id}`);
    await page.getByRole('button', { name: '加入購物車' }).click();
    await expect(toast(page, '')).toBeVisible();
    await expect(cartBadge(page)).toHaveText('1');
    await shot(page, testInfo, 'added-to-cart');

    await page.goto('/cart');
    const item = page.locator('ul li').filter({ hasText: succulent.name });
    await expect(item).toBeVisible();
    const progress = page.getByRole('progressbar', { name: '免運進度' });
    await expect(progress).toBeVisible();
    if (succulent.price < 500) {
      await expect(page.getByText(/再買 NT\$ [\d,]+ 就免運/)).toBeVisible();
    }
    await shot(page, testInfo, 'cart-one-item');

    // 數量 +1，直到達免運門檻
    await item.getByRole('button', { name: '增加數量' }).click();
    await expect(item.getByRole('group')).toContainText('2');
    if (succulent.price * 2 >= 500) {
      await expect(page.getByText('已達免運門檻，這筆訂單不收運費')).toBeVisible();
    }
    // 徽章顯示的是品項數（不是件數），調整數量不變
    await expect(cartBadge(page)).toHaveText('1');
    await shot(page, testInfo, 'cart-qty-2');

    // 移除確認 modal：先按保留，再真的移除
    await item.getByRole('button', { name: '移除' }).filter({ visible: true }).click();
    const dialog = page.getByRole('dialog', { name: '從購物車移除這束花？' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(succulent.name);
    await shot(page, testInfo, 'remove-confirm');
    await dialog.getByRole('button', { name: '保留' }).click();
    await expect(dialog).toBeHidden();
    await expect(item).toBeVisible();

    await item.getByRole('button', { name: '移除' }).filter({ visible: true }).click();
    await dialog.getByRole('button', { name: '移除' }).click();
    await expect(page.getByRole('heading', { name: '購物車裡還沒有花' })).toBeVisible();
    await expect(cartBadge(page)).toHaveCount(0);
    await shot(page, testInfo, 'cart-removed');
  });

  test('訪客按前往結帳會被導向登入', async ({ page, request }, testInfo) => {
    const [first] = await getProducts(request);
    await page.goto(`/products/${first.id}`);
    await page.getByRole('button', { name: '加入購物車' }).click();
    await expect(cartBadge(page)).toHaveText('1');
    await page.goto('/cart');
    await page.getByRole('button', { name: '前往結帳' }).click();
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await shot(page, testInfo, 'checkout-requires-login');
  });
});
