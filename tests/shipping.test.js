const { app, request, getAdminToken, registerUser } = require('./setup');
const { buildAioFormHtml } = require('../src/utils/ecpay');

const RECIPIENT = {
  recipientName: '運費測試',
  recipientEmail: 'shipping@example.com',
  recipientAddress: '台北市測試路 1 號',
};

describe('Shipping fee', () => {
  let adminToken;
  let cheapId; // NT$ 200
  let midId; // NT$ 300

  beforeAll(async () => {
    adminToken = await getAdminToken();
    const create = async (name, price) => {
      const res = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name, description: '運費測試用', price, stock: 100 });
      return res.body.data.id;
    };
    cheapId = await create(`運費測試-200-${Date.now()}`, 200);
    midId = await create(`運費測試-300-${Date.now()}`, 300);
  });

  async function orderWith(items) {
    const { token } = await registerUser();
    for (const [productId, quantity] of items) {
      await request(app).post('/api/cart').set('Authorization', `Bearer ${token}`).send({ productId, quantity });
    }
    const cart = await request(app).get('/api/cart').set('Authorization', `Bearer ${token}`);
    const order = await request(app).post('/api/orders').set('Authorization', `Bearer ${token}`).send(RECIPIENT);
    return { token, cart: cart.body.data, order: order.body.data, status: order.status };
  }

  it('charges NT$150 when subtotal is below NT$500', async () => {
    const { cart, order, status } = await orderWith([[cheapId, 1]]);
    expect(cart.total).toBe(200);
    expect(cart.shipping_fee).toBe(150);
    expect(cart.grand_total).toBe(350);
    expect(cart.free_shipping_threshold).toBe(500);

    expect(status).toBe(201);
    expect(order.subtotal).toBe(200);
    expect(order.shipping_fee).toBe(150);
    expect(order.total_amount).toBe(350);
  });

  it('is free when subtotal is exactly NT$500', async () => {
    const { cart, order } = await orderWith([[cheapId, 1], [midId, 1]]);
    expect(cart.shipping_fee).toBe(0);
    expect(cart.grand_total).toBe(500);
    expect(order.subtotal).toBe(500);
    expect(order.shipping_fee).toBe(0);
    expect(order.total_amount).toBe(500);
  });

  it('is free when subtotal is above NT$500', async () => {
    const { order } = await orderWith([[midId, 2]]);
    expect(order.subtotal).toBe(600);
    expect(order.shipping_fee).toBe(0);
    expect(order.total_amount).toBe(600);
  });

  it('returns subtotal and shipping_fee in order list and detail', async () => {
    const { token, order } = await orderWith([[cheapId, 1]]);
    const list = await request(app).get('/api/orders').set('Authorization', `Bearer ${token}`);
    expect(list.body.data.orders[0]).toMatchObject({ subtotal: 200, shipping_fee: 150, total_amount: 350 });

    const detail = await request(app).get(`/api/orders/${order.id}`).set('Authorization', `Bearer ${token}`);
    expect(detail.body.data).toMatchObject({ subtotal: 200, shipping_fee: 150, total_amount: 350 });
  });

  it('returns subtotal and shipping_fee in admin order detail', async () => {
    const { order } = await orderWith([[cheapId, 1]]);
    const res = await request(app).get(`/api/admin/orders/${order.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.body.data).toMatchObject({ subtotal: 200, shipping_fee: 150, total_amount: 350 });
  });

  it('sends total including shipping to ECPay and lists shipping as its own item', () => {
    const html = buildAioFormHtml(
      { id: 'o1', merchant_trade_no: 'ORD20261227ABCDE', total_amount: 350, shipping_fee: 150 },
      [{ product_name: '小花', product_price: 200, quantity: 1 }]
    );
    expect(html).toContain('name="TotalAmount" value="350"');
    expect(html).toContain('name="ItemName" value="小花 x1#運費 x1"');
  });

  it('does not list shipping in ECPay items when free', () => {
    const html = buildAioFormHtml(
      { id: 'o2', merchant_trade_no: 'ORD20261227FGHIJ', total_amount: 600, shipping_fee: 0 },
      [{ product_name: '大花', product_price: 600, quantity: 1 }]
    );
    expect(html).toContain('name="TotalAmount" value="600"');
    expect(html).toContain('name="ItemName" value="大花 x1"');
  });
});
