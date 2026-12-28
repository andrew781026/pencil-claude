const { test, expect } = require('@playwright/test');
const { shot, uniqueEmail, registerViaApi, openMenuIfMobile, toast, waitForVue } = require('./helpers');

test.describe('登入與註冊', () => {
  test('註冊表單驗證錯誤', async ({ page }, testInfo) => {
    await page.goto('/login');
    await waitForVue(page);
    await page.getByRole('tab', { name: '註冊新帳號' }).click();
    await expect(page.getByRole('heading', { name: '建立帳號' })).toBeVisible();
    await page.getByRole('button', { name: '建立帳號' }).click();
    await expect(page.getByText('請輸入姓名')).toBeVisible();
    await expect(page.getByText('請輸入 Email')).toBeVisible();
    await expect(page.getByText('請輸入密碼')).toBeVisible();
    await shot(page, testInfo, 'register-empty-errors');

    await page.locator('#register-name').fill('小花');
    await page.locator('#register-email').fill(uniqueEmail());
    await page.locator('#register-password').fill('123');
    await page.getByRole('button', { name: '建立帳號' }).click();
    await expect(page.getByText('密碼至少 6 個字元')).toBeVisible();
    await expect(page.locator('#register-password')).toHaveAttribute('aria-invalid', 'true');
    await shot(page, testInfo, 'register-short-password');
  });

  test('註冊成功後頁首切換為登入狀態，可登出', async ({ page }, testInfo) => {
    await page.goto('/login');
    await waitForVue(page);
    await page.getByRole('tab', { name: '註冊新帳號' }).click();
    await page.locator('#register-name').fill('林小花');
    await page.locator('#register-email').fill(uniqueEmail());
    await page.locator('#register-password').fill('flower-123');
    await shot(page, testInfo, 'register-filled');
    await page.getByRole('button', { name: '建立帳號' }).click();

    await expect(page).toHaveURL(/\/$/);
    await openMenuIfMobile(page, testInfo);
    await expect(page.locator('#auth-nav')).toContainText('林小花');
    await expect(page.locator('#orders-link')).toBeVisible();
    await shot(page, testInfo, 'logged-in-header');

    await page.locator('#auth-nav').getByText('登出').click();
    await expect(page).toHaveURL(/\/$/);
    await openMenuIfMobile(page, testInfo);
    await expect(page.locator('#auth-nav').getByRole('link', { name: '登入' })).toBeVisible();
    await shot(page, testInfo, 'logged-out-header');
  });

  test('以既有帳號登入；密碼錯誤顯示提示', async ({ page, request }, testInfo) => {
    const user = await registerViaApi(request, '陳既有');
    await page.goto('/login');
    await waitForVue(page);
    await expect(page.getByRole('heading', { name: '歡迎回來' })).toBeVisible();

    await page.locator('form').getByRole('button', { name: '登入' }).click();
    await expect(page.getByText('請輸入 Email')).toBeVisible();
    await shot(page, testInfo, 'login-empty-errors');

    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill('wrong-password');
    await page.locator('form').getByRole('button', { name: '登入' }).click();
    // 密碼錯誤：留在原頁顯示錯誤提示，已填的 Email 不會被清掉
    await expect(toast(page, 'Email 或密碼錯誤')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('#login-email')).toHaveValue(user.email);
    expect(await page.evaluate(() => localStorage.getItem('flower_token'))).toBeNull();
    await shot(page, testInfo, 'login-wrong-password');

    await page.locator('#login-password').fill(user.password);
    await page.locator('form').getByRole('button', { name: '登入' }).click();
    await expect(page).toHaveURL(/\/$/);
    await openMenuIfMobile(page, testInfo);
    await expect(page.locator('#auth-nav')).toContainText('陳既有');
    await shot(page, testInfo, 'login-success');
  });

  test('登入狀態失效時，開需登入的頁面仍會導向登入頁', async ({ page }, testInfo) => {
    // 模擬 token 過期或被竄改：API 回 401 時應清除登入狀態並導向 /login
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; // 只在第一次載入寫入，導向後不再寫回
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('flower_token', 'expired-or-invalid-token');
      localStorage.setItem('flower_user', JSON.stringify({ id: 'x', name: '過期使用者', role: 'user' }));
    });
    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login/);
    await waitForVue(page);
    await expect(page.getByRole('heading', { name: '歡迎回來' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('flower_token'))).toBeNull();
    await shot(page, testInfo, 'expired-session-redirect');
  });

  test('未登入開需登入的頁面：導向登入前不拋出 JS 錯誤', async ({ page }) => {
    // 頁面腳本若在未登入時仍掛載 Vue，模板會讀到未定義的綁定值而拋 TypeError
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());
    });
    for (const path of ['/checkout', '/orders', '/orders/not-a-real-id']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?redirect=/);
      await waitForVue(page);
    }
    expect(errors).toEqual([]);
  });
});
