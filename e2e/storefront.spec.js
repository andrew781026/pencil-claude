const { test, expect } = require('@playwright/test');
const { shot } = require('./helpers');

async function productTotal(request) {
  const res = await request.get('/api/products?page=1&limit=1');
  return (await res.json()).data.pagination.total;
}

test.describe('前台瀏覽', () => {
  test('首頁顯示 hero、本季精選與所有花藝', async ({ page, request }, testInfo) => {
    const total = await productTotal(request); // 其他案例可能新增測試商品
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '冬日的花' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '花藝師這個月推薦的三束' })).toBeVisible();
    await shot(page, testInfo, 'home-hero');

    const grid = page.locator('#products');
    await grid.scrollIntoViewIfNeeded();
    await expect(page.getByRole('heading', { name: '所有花藝' })).toBeVisible();
    await expect(grid.locator('article')).toHaveCount(Math.min(total, 9));
    await expect(page.getByText(`看全部 ${total} 款`)).toBeVisible();
    await shot(page, testInfo, 'home-full');
  });

  test('從首頁點商品進入詳情頁', async ({ page }, testInfo) => {
    await page.goto('/');
    const card = page.locator('#products article').filter({ hasText: '迷你多肉組合盆' });
    await card.locator('h3').getByRole('link').click();
    await expect(page).toHaveURL(/\/products\/[\w-]+$/);
    await expect(page.getByRole('heading', { level: 1, name: '迷你多肉組合盆' })).toBeVisible();
    await expect(page.getByRole('button', { name: '加入購物車' })).toBeEnabled();
    await shot(page, testInfo, 'product-detail');

    // 數量步進器
    await page.getByRole('button', { name: '增加數量' }).click();
    await page.getByRole('button', { name: '增加數量' }).click();
    await expect(page.getByRole('button', { name: '減少數量' })).toBeEnabled();
    await shot(page, testInfo, 'product-detail-qty');
  });

  test('不存在的商品顯示提示', async ({ page }, testInfo) => {
    await page.goto('/products/not-a-real-id');
    await expect(page.getByRole('heading', { name: '找不到這款花' })).toBeVisible();
    await shot(page, testInfo, 'product-not-found');
  });

  test('不存在的網址顯示 404 頁', async ({ page }, testInfo) => {
    const res = await page.goto('/this-page-does-not-exist');
    expect(res.status()).toBe(404);
    await expect(page.getByRole('heading', { name: '找不到頁面' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '找不到這個頁面' })).toBeVisible();
    await shot(page, testInfo, '404');
  });
});
