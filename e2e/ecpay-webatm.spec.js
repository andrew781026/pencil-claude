const { test, expect } = require('@playwright/test');
const { shot, uniqueEmail, waitForVue, cartBadge } = require('./helpers');

/**
 * 真連綠界 staging 的完整付款流程（對應 .claude/skills/e2e-ecpay-checkout）。
 *
 * - 只在 `ecpay-live` project 執行（`npm run test:e2e:ecpay`），預設的 desktop／mobile 不跑
 * - CI 中以獨立步驟執行、失敗不擋合併；結果與錄影併入 HTML 報告
 * - 綠界的付款結果通知（ReturnURL）打不到測試伺服器，訂單狀態靠回到訂單頁時呼叫 check-payment（QueryTradeInfo）更新
 */
test.describe('綠界網路ATM 真實付款 @ecpay-live', () => {
  test('註冊 → 登入 → 加入購物車 → 結帳 → 網路ATM（台灣土地銀行）付款 → 回站為已付款', async ({ page }, testInfo) => {
    test.setTimeout(180_000); // 綠界測試站偏慢

    const name = 'E2E測試';
    const email = uniqueEmail('e2e-ecpay');
    const password = 'Test123456';
    let orderNo = '';

    await test.step('1. 註冊', async () => {
      await page.goto('/login');
      await waitForVue(page);
      await page.getByRole('tab', { name: '註冊新帳號' }).click();
      await page.locator('#register-name').fill(name);
      await page.locator('#register-email').fill(email);
      await page.locator('#register-password').fill(password);
      await page.getByRole('button', { name: '建立帳號' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('#auth-nav')).toContainText(name);
      await shot(page, testInfo, 'register');
    });

    await test.step('2. 登出後以新帳號登入', async () => {
      await page.locator('#auth-nav').getByText('登出').click();
      await expect(page.locator('#auth-nav').getByRole('link', { name: '登入' })).toBeVisible();
      await page.goto('/login');
      await waitForVue(page);
      await page.locator('#login-email').fill(email);
      await page.locator('#login-password').fill(password);
      await page.locator('form').getByRole('button', { name: '登入' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('#auth-nav')).toContainText(name);
      await expect(page.locator('#auth-nav').getByText('登出')).toBeVisible();
      await shot(page, testInfo, 'login');
    });

    await test.step('3. 從「所有花藝」加入迷你多肉組合盆', async () => {
      await waitForVue(page);
      await page.locator('#products article').filter({ hasText: '迷你多肉組合盆' })
        .getByRole('button', { name: '加入購物車' }).click();
      await expect(cartBadge(page)).toHaveText('1');
      await page.goto('/cart');
      const summary = page.locator('aside').filter({ hasText: '訂單摘要' });
      await expect(summary).toContainText('商品小計（1 件）');
      await expect(summary).toContainText('NT$ 580');
      await shot(page, testInfo, 'cart');
    });

    await test.step('4. 結帳並導向綠界', async () => {
      await page.getByRole('button', { name: '前往結帳' }).click();
      await expect(page).toHaveURL(/\/checkout$/);
      await waitForVue(page);
      await page.locator('#recipient-name').fill(name);
      await page.locator('#recipient-email').fill(email);
      await page.locator('#recipient-address').fill('台北市信義區測試路1號');
      await shot(page, testInfo, 'checkout');
      await page.getByRole('button', { name: '建立訂單並前往付款' }).click();
      await page.waitForURL('https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5', { timeout: 30_000 });
      await expect(page).toHaveTitle('選擇支付方式|綠界科技');
      // 綠界顯示的是去掉連字號的 MerchantTradeNo，例如 ORD2026122801181
      orderNo = ((await page.locator('body').innerText()).match(/ORD\d{8}[0-9A-Z]+/) || [''])[0];
      expect(orderNo).not.toBe('');
    });

    await test.step('5. 選網路ATM／台灣土地銀行', async () => {
      await page.getByRole('listitem', { name: 'WebATM' }).click(); // 「網路ATM」，不是「ATM虛擬帳號」
      const bank = page.locator('#selWebATMBank');
      await expect(bank).toBeVisible();
      await bank.selectOption({ label: '台灣土地銀行' });
      await expect(bank.locator('option:checked')).toHaveText('台灣土地銀行');
      await expect(page.locator('body')).toContainText('迷你多肉組合盆 x1');
      await expect(page.locator('body')).toContainText('NT$580');
      // 綠界以 JS 淡入付款區塊；等銀行選單與其外層都不透明再截圖
      await bank.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        for (let el = document.querySelector('#selWebATMBank'); el; el = el.parentElement) {
          if (parseFloat(getComputedStyle(el).opacity) < 1) return false;
        }
        return true;
      });
      await shot(page, testInfo, 'ecpay-bank', { fullPage: false });
    });

    await test.step('6. 前往付款 → 模擬銀行頁', async () => {
      await page.getByRole('link', { name: '前往付款' }).click();
      await expect(page.getByText('綠界科技貼心提醒您，將跳轉至銀行頁面進行後續付款!').filter({ visible: true })).toBeVisible();
      await shot(page, testInfo, 'ecpay-dialog', { fullPage: false });
      await page.getByRole('button', { name: '關閉' }).click();
      await page.waitForURL('https://pay-stage.ecpay.com.tw/MockMPPost/LandWebAtm', { timeout: 30_000 });
      await expect(page.getByRole('textbox', { name: 'RC' })).toHaveValue('0');
      await expect(page.getByRole('textbox', { name: 'MSG' })).toHaveValue('交易成功');
      await expect(page.getByRole('textbox', { name: 'CurAmt' })).toHaveValue('580');
      await shot(page, testInfo, 'mock-bank');
    });

    await test.step('7. Save → 綠界付款成功', async () => {
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL(/\/webatm\/result/, { timeout: 30_000 });
      await expect(page).toHaveTitle('付款成功|綠界科技');
      const body = page.locator('body');
      await expect(body).toContainText(orderNo);
      await expect(body).toContainText('網路ATM');
      await expect(body).toContainText('NT$ 580');
      await shot(page, testInfo, 'ecpay-success');
    });

    await test.step('8. 返回商店 → 訂單為已付款', async () => {
      await page.getByRole('link', { name: '返回商店' }).click();
      await expect(page).toHaveURL(/\/orders\/[\w-]+\?payment=pending$/);
      await expect(page.getByText('付款成功，我們會盡快為你包紮出貨。')).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText('已付款').first()).toBeVisible();
      await shot(page, testInfo, 'order-paid');
    });
  });
});
