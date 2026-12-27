const { test, expect } = require('@playwright/test');
const { shot, getProducts } = require('./helpers');

const FRESH = { cookies: [], origins: [] }; // 從未造訪過的瀏覽器

test.describe('Splash 首屏載入', () => {
  test('Vue 尚未載入時顯示 Splash，頁首頁尾之上', async ({ page }, testInfo) => {
    await page.route('https://unpkg.com/vue@*/**', (route) => route.abort());
    await page.goto('/cart');
    const splash = page.locator('#splash');
    await expect(splash).toBeVisible();
    await expect(splash).toHaveAttribute('role', 'status');
    await expect(splash).toContainText('花漾生活');
    await expect(splash).toContainText('正在整理今天的花');
    await page.waitForTimeout(800); // 等延遲淡入完成，截到完整畫面
    await shot(page, testInfo, 'splash', { fullPage: false }); // 固定覆蓋層，只截視窗
  });

  test('Vue 掛載後 Splash 移除，內容可操作', async ({ page }) => {
    await page.goto('/cart');
    await expect(page.locator('#splash')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: '購物車', exact: true })).toBeVisible();
  });
});

test.describe('首次進站開場', () => {
  test.use({ storageState: FRESH });

  test('首次進首頁顯示開場，按「進入花店」後翻頁離場且不再出現', async ({ page }, testInfo) => {
    await page.goto('/');
    const intro = page.getByRole('dialog', { name: /台北的小花店/ });
    await expect(intro).toBeVisible();
    await expect(intro.getByRole('button', { name: '進入花店' })).toBeFocused();
    await expect(intro).toContainText('十二月號');
    await expect(intro).toContainText('滿 NT$ 500 免運');
    await expect(intro.getByRole('img', { name: '花藝師在木桌上包紮花束' })).toBeVisible();
    await shot(page, testInfo, 'intro', { fullPage: false });

    await intro.getByRole('button', { name: '進入花店' }).click();
    await expect(page.locator('#intro')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: '冬日的花' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('flower_intro_seen'))).toBe('1');
    await shot(page, testInfo, 'after-intro');

    await page.reload();
    await expect(page.locator('#intro')).toBeHidden();
  });

  test('「略過」與 Esc 都會關閉開場並記錄', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '略過' }).click();
    await expect(page.locator('#intro')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('flower_intro_seen'))).toBe('1');

    const page2 = await context.browser().newPage({ storageState: FRESH });
    await page2.goto(page.url());
    await expect(page2.getByRole('dialog')).toBeVisible();
    await page2.keyboard.press('Escape');
    await expect(page2.locator('#intro')).toHaveCount(0);
    await page2.close();
  });

  test('開場期間頁面不能捲動，焦點留在開場內', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/intro-open/);
    const intro = page.getByRole('dialog');
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await intro.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
  });

  test('從商品連結進站不顯示開場', async ({ page, request }) => {
    const [product] = await getProducts(request);
    await page.goto(`/products/${product.id}`);
    await expect(page.locator('#intro')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  });

  test('系統開啟減少動態效果時直接淡出', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.getByRole('button', { name: '進入花店' }).click();
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 1000 });
  });
});
