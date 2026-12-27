const { app, request, getAdminToken, registerUser } = require('./setup');

// 訪客購物車（X-Session-Id）在登入或註冊時併入會員購物車
describe('Guest cart merge on login/register', () => {
  let adminToken;
  let productA; // stock 10
  let productB; // stock 5

  beforeAll(async () => {
    adminToken = await getAdminToken();
    const create = async (name, stock) => {
      const res = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: `${name}-${Date.now()}`, description: '合併測試', price: 300, stock });
      return res.body.data.id;
    };
    productA = await create('合併測試A', 10);
    productB = await create('合併測試B', 5);
  });

  const sid = () => `merge-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const guestAdd = (sessionId, productId, quantity) =>
    request(app).post('/api/cart').set('X-Session-Id', sessionId).send({ productId, quantity });
  const userCart = async (token) =>
    (await request(app).get('/api/cart').set('Authorization', `Bearer ${token}`)).body.data;
  const guestCart = async (sessionId) =>
    (await request(app).get('/api/cart').set('X-Session-Id', sessionId)).body.data;
  const qtyOf = (cart, productId) => (cart.items.find((i) => i.product_id === productId) || {}).quantity;

  it('merges the guest cart when registering', async () => {
    const sessionId = sid();
    await guestAdd(sessionId, productA, 2);

    const email = `merge-reg-${Date.now()}@example.com`;
    const res = await request(app)
      .post('/api/auth/register')
      .set('X-Session-Id', sessionId)
      .send({ email, password: 'password123', name: '合併註冊' });

    expect(res.status).toBe(201);
    expect(res.body.data.cart_merged).toBe(1);
    const cart = await userCart(res.body.data.token);
    expect(qtyOf(cart, productA)).toBe(2);
    expect((await guestCart(sessionId)).items).toHaveLength(0);
  });

  it('merges on login, summing quantities of the same product', async () => {
    const email = `merge-login-${Date.now()}@example.com`;
    const { token } = await registerUser({ email, password: 'password123' });
    await request(app).post('/api/cart').set('Authorization', `Bearer ${token}`).send({ productId: productA, quantity: 1 });

    const sessionId = sid();
    await guestAdd(sessionId, productA, 3);
    await guestAdd(sessionId, productB, 1);

    const res = await request(app)
      .post('/api/auth/login')
      .set('X-Session-Id', sessionId)
      .send({ email, password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.data.cart_merged).toBe(2);
    const cart = await userCart(res.body.data.token);
    expect(cart.items).toHaveLength(2);
    expect(qtyOf(cart, productA)).toBe(4);
    expect(qtyOf(cart, productB)).toBe(1);
    expect((await guestCart(sessionId)).items).toHaveLength(0);
  });

  it('caps the merged quantity at stock', async () => {
    const email = `merge-cap-${Date.now()}@example.com`;
    const { token } = await registerUser({ email, password: 'password123' });
    await request(app).post('/api/cart').set('Authorization', `Bearer ${token}`).send({ productId: productB, quantity: 4 });

    const sessionId = sid();
    await guestAdd(sessionId, productB, 3); // 4 + 3 > stock 5

    const res = await request(app).post('/api/auth/login').set('X-Session-Id', sessionId).send({ email, password: 'password123' });
    expect(qtyOf(await userCart(res.body.data.token), productB)).toBe(5);
  });

  it('does nothing without a session id or with an empty guest cart', async () => {
    const email = `merge-none-${Date.now()}@example.com`;
    await registerUser({ email, password: 'password123' });

    const noHeader = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    expect(noHeader.status).toBe(200);
    expect(noHeader.body.data.cart_merged).toBe(0);

    const empty = await request(app).post('/api/auth/login').set('X-Session-Id', sid()).send({ email, password: 'password123' });
    expect(empty.body.data.cart_merged).toBe(0);
  });

  it('does not merge when login fails', async () => {
    const email = `merge-fail-${Date.now()}@example.com`;
    await registerUser({ email, password: 'password123' });
    const sessionId = sid();
    await guestAdd(sessionId, productA, 1);

    const res = await request(app).post('/api/auth/login').set('X-Session-Id', sessionId).send({ email, password: 'wrong' });
    expect(res.status).toBe(401);
    expect((await guestCart(sessionId)).items).toHaveLength(1);
  });
});
