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
    const reloaded = page.waitForEvent('load');
    await page.locator('form').getByRole('button', { name: '登入' }).click();
    await reloaded;
    await waitForVue(page);
    // 目前 apiFetch 遇 401 會整頁導回 /login，錯誤 toast 來不及顯示（見下方 fixme 案例）
    await page.waitForLoadState('load');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: '歡迎回來' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('flower_token'))).toBeNull();
    await shot(page, testInfo, 'login-wrong-password');

    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill(user.password);
    await page.locator('form').getByRole('button', { name: '登入' }).click();
    await expect(page).toHaveURL(/\/$/);
    await openMenuIfMobile(page, testInfo);
    await expect(page.locator('#auth-nav')).toContainText('陳既有');
    await shot(page, testInfo, 'login-success');
  });

  // 已知問題：public/js/api.js 對所有 401 都整頁導向 /login，登入密碼錯誤時看不到錯誤提示。
  // 修正後移除 fixme 即可。
  test.fixme('密碼錯誤時顯示錯誤 toast', async ({ page, request }) => {
    const user = await registerViaApi(request, '提示測試');
    await page.goto('/login');
    await waitForVue(page);
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill('wrong-password');
    await page.locator('form').getByRole('button', { name: '登入' }).click();
    await expect(page.locator('#notification-toast')).toBeVisible();
  });
});
