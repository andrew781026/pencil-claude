const { app, request } = require('./setup');

// Vue 從 CDN 載入：必須鎖定完整版本並帶 SRI，避免 Vue 發布新版時網站未經測試就自動換用
const VUE_SCRIPT = /<script src="https:\/\/unpkg\.com\/vue@(\d+\.\d+\.\d+)\/dist\/vue\.global\.prod\.js" integrity="sha384-[A-Za-z0-9+/=]+" crossorigin="anonymous"><\/script>/;

describe('Layout: Vue CDN script', () => {
  it.each([
    ['front layout', '/'],
    ['admin layout', '/admin/products'],
  ])('%s pins an exact Vue version with integrity', async (_name, path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(200);
    expect(res.text).toMatch(VUE_SCRIPT);
    expect(res.text).not.toMatch(/unpkg\.com\/vue@\d+\//); // 不可只寫大版本，如 vue@3/
  });

  it('front and admin use the same Vue version', async () => {
    const front = (await request(app).get('/')).text.match(VUE_SCRIPT);
    const admin = (await request(app).get('/admin/products')).text.match(VUE_SCRIPT);
    expect(front[1]).toBe(admin[1]);
  });
});

describe('Layout: favicon', () => {
  it('serves /favicon.ico', async () => {
    const res = await request(app).get('/favicon.ico');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^image\//);
  });

  it.each([
    ['front layout', '/'],
    ['admin layout', '/admin/products'],
  ])('%s declares an icon', async (_name, path) => {
    const res = await request(app).get(path);
    expect(res.text).toMatch(/<link rel="icon" href="\/favicon\.(ico|svg)"/);
  });
});
