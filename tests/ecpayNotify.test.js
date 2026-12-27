const { app, request, registerUser } = require('./setup');
const { generateCheckMacValue, ECPAY_CONFIG } = require('../src/utils/ecpay');

// 綠界 AIO 付款結果通知（ReturnURL）：POST /ecpay/notify
// 規格：https://developers.ecpay.com.tw/2878.md（2026-12-27 讀取）
describe('POST /ecpay/notify', () => {
  let productId;

  beforeAll(async () => {
    const res = await request(app).get('/api/products');
    productId = res.body.data.products[0].id;
  });

  async function createOrder() {
    const { token } = await registerUser();
    await request(app).post('/api/cart').set('Authorization', `Bearer ${token}`).send({ productId, quantity: 1 });
    const res = await request(app).post('/api/orders').set('Authorization', `Bearer ${token}`)
      .send({ recipientName: '通知測試', recipientEmail: 'notify@example.com', recipientAddress: '台北市測試路 1 號' });
    const detail = await request(app).get(`/api/orders/${res.body.data.id}`).set('Authorization', `Bearer ${token}`);
    return { token, order: detail.body.data };
  }

  function notifyParams(order, overrides = {}) {
    const params = {
      CustomField1: '', CustomField2: '', CustomField3: '', CustomField4: '',
      MerchantID: ECPAY_CONFIG.merchantId,
      MerchantTradeNo: order.merchant_trade_no,
      PaymentDate: '2026/12/27 12:26:09',
      PaymentType: 'Credit_CreditCard',
      PaymentTypeChargeFee: '10',
      RtnCode: '1',
      RtnMsg: '交易成功',
      SimulatePaid: '0',
      StoreID: '',
      TradeAmt: String(order.total_amount),
      TradeDate: '2026/12/27 12:25:43',
      TradeNo: '2612271225437371',
      ...overrides,
    };
    params.CheckMacValue = generateCheckMacValue(params, ECPAY_CONFIG.hashKey, ECPAY_CONFIG.hashIV);
    return params;
  }

  const notify = (params) => request(app).post('/ecpay/notify').type('form').send(params);
  const statusOf = async (token, id) =>
    (await request(app).get(`/api/orders/${id}`).set('Authorization', `Bearer ${token}`)).body.data;

  it('marks the order paid, stores TradeNo and replies plain 1|OK', async () => {
    const { token, order } = await createOrder();
    const res = await notify(notifyParams(order));

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/plain/);
    expect(res.text).toBe('1|OK');

    const updated = await statusOf(token, order.id);
    expect(updated.status).toBe('paid');
    expect(updated.ecpay_trade_no).toBe('2612271225437371');
    expect(updated.paid_at).toBe('2026/12/27 12:26:09');
  });

  it('is idempotent when ECPay resends the same notification', async () => {
    const { token, order } = await createOrder();
    const params = notifyParams(order);
    expect((await notify(params)).text).toBe('1|OK');
    expect((await notify(params)).text).toBe('1|OK');
    expect((await statusOf(token, order.id)).status).toBe('paid');
  });

  it('rejects an invalid CheckMacValue and leaves the order pending', async () => {
    const { token, order } = await createOrder();
    const params = { ...notifyParams(order), CheckMacValue: 'A'.repeat(64) };
    const res = await notify(params);
    expect(res.status).toBe(400);
    expect(res.text).not.toBe('1|OK');
    expect((await statusOf(token, order.id)).status).toBe('pending');
  });

  it('rejects tampered fields (signature no longer matches)', async () => {
    const { token, order } = await createOrder();
    const params = { ...notifyParams(order, { RtnCode: '10100252', RtnMsg: '額度不足' }), RtnCode: '1' };
    expect((await notify(params)).status).toBe(400);
    expect((await statusOf(token, order.id)).status).toBe('pending');
  });

  it('does not mark paid for a simulated payment (SimulatePaid=1)', async () => {
    const { token, order } = await createOrder();
    const res = await notify(notifyParams(order, { SimulatePaid: '1' }));
    expect(res.text).toBe('1|OK');
    expect((await statusOf(token, order.id)).status).toBe('pending');
  });

  it('keeps the order pending when RtnCode is not 1 (e.g. 10300066 待確認)', async () => {
    const { token, order } = await createOrder();
    const res = await notify(notifyParams(order, { RtnCode: '10300066', RtnMsg: '交易付款結果待確認中' }));
    expect(res.text).toBe('1|OK');
    expect((await statusOf(token, order.id)).status).toBe('pending');
  });

  it('does not mark paid when TradeAmt differs from the order total', async () => {
    const { token, order } = await createOrder();
    const res = await notify(notifyParams(order, { TradeAmt: String(order.total_amount - 1) }));
    expect(res.text).toBe('1|OK');
    expect((await statusOf(token, order.id)).status).toBe('pending');
  });

  it('rejects a notification for another MerchantID', async () => {
    const { token, order } = await createOrder();
    const res = await notify(notifyParams(order, { MerchantID: '9999999' }));
    expect(res.status).toBe(400);
    expect((await statusOf(token, order.id)).status).toBe('pending');
  });

  it('acknowledges an unknown MerchantTradeNo without error', async () => {
    const { order } = await createOrder();
    const res = await notify(notifyParams(order, { MerchantTradeNo: 'ORD20991231ZZZZZ' }));
    expect(res.status).toBe(200);
    expect(res.text).toBe('1|OK');
  });
});
