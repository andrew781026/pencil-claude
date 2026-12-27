const { test, expect } = require('@playwright/test');
const { shot, registerViaApi, loginInBrowser, getProducts, createOrderViaApi, toast } = require('./helpers');

test.describe('付款結果頁', () => {
  let user;
  let order;

  test.beforeEach(async ({ page, request }) => {
    user = await registerViaApi(request, '付款結果測試員');
    const [first] = await getProducts(request);
    order = await createOrderViaApi(request, user.token, first.id, 1);
    await loginInBrowser(page, user);
  });

  test('從綠界導回：付款成功', async ({ page }, testInfo) => {
    // 模擬伺服器查詢綠界後回報已付款
    await page.route(`**/api/orders/${order.id}/check-payment`, (route) =>
      route.fulfill({ json: { data: { ...order, status: 'paid' }, error: null, message: '付款成功' } }));
    await page.goto(`/orders/${order.id}?payment=success`);
    await expect(page.getByText('付款成功，我們會盡快為你包紮出貨。')).toBeVisible();
    await shot(page, testInfo, 'payment-success');
  });

  test('從綠界導回：付款失敗', async ({ page }, testInfo) => {
    await page.goto(`/orders/${order.id}?payment=failed`);
    await expect(page.getByText('付款沒有成功，請確認付款資訊後再試。')).toBeVisible();
    await shot(page, testInfo, 'payment-failed');
  });

  test('付款結果尚未回傳：自動查詢，並可手動重新確認', async ({ page }, testInfo) => {
    let calls = 0;
    await page.route(`**/api/orders/${order.id}/check-payment`, (route) => {
      calls += 1;
      if (calls === 1) {
        return route.fulfill({ json: { data: order, error: null, message: '尚未完成付款' } });
      }
      return route.fulfill({ json: { data: { ...order, status: 'paid' }, error: null, message: '付款成功' } });
    });

    await page.goto(`/orders/${order.id}?payment=pending`);
    await expect(toast(page, '尚未完成付款')).toBeVisible();
    await expect(page.getByText(/付款結果還沒回傳/)).toBeVisible();
    expect(calls).toBe(1);
    await shot(page, testInfo, 'payment-pending');

    await page.getByRole('button', { name: '重新確認付款狀態' }).click();
    await expect(page.getByText('付款成功，我們會盡快為你包紮出貨。')).toBeVisible();
    await expect(page.getByText('已付款').first()).toBeVisible();
    await shot(page, testInfo, 'payment-rechecked-paid');
  });

  test('不能看別人的訂單', async ({ page, request }, testInfo) => {
    const other = await registerViaApi(request, '旁人');
    await page.addInitScript(([t, u]) => {
      localStorage.setItem('flower_token', t);
      localStorage.setItem('flower_user', u);
    }, [other.token, JSON.stringify(other.user)]);
    await page.goto(`/orders/${order.id}`);
    await expect(page.getByRole('heading', { name: '找不到這筆訂單' })).toBeVisible();
    await shot(page, testInfo, 'order-of-other-user');
  });
});
