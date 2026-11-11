import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5666';
const PASS = process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { height: 900, width: 1440 } });
const page = await ctx.newPage();
let gapX = null;
page.on('response', async (r) => {
  if (r.url().includes('/verify/generate')) {
    try {
      const j = await r.json();
      if (j?.data?.gapX !== undefined) gapX = j.data.gapX;
    } catch {}
  }
});
await page.goto(`${BASE}/auth/login`, { waitUntil: 'networkidle' });
await page.fill('input[name=username]', 'admin');
await page.fill('input[type=password]', PASS);
await page
  .locator('button')
  .filter({ hasText: /^登录$/ })
  .first()
  .click();
await sleep(2500);
const b = await page.locator('.verify-move-block').first().boundingBox();
if (b && gapX !== null) {
  const w = await page
    .locator('.verify-img-panel')
    .first()
    .evaluate((el) => el.getBoundingClientRect().width)
    .catch(() => 310);
  const d = gapX * (w / 310);
  const sx = b.x + b.width / 2;
  const sy = b.y + b.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(sx + (d * i) / 12, sy);
    await sleep(25);
  }
  await page.mouse.up();
}
await sleep(4000);

const result = await page.evaluate(async () => {
  const key = Object.keys(localStorage).find((k) => k.includes('-core-access'));
  const token = JSON.parse(localStorage.getItem(key) || '{}')?.accessToken;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const post = async (path, body = {}) =>
    (await (
      await fetch('/dragon-api' + path, {
        body: JSON.stringify(body),
        headers,
        method: 'POST',
      })
    ).json());

  const pager = await post('/flow/external/api/getPagerModel', {
    entity: {},
    query: { pageNum: 1, pageSize: 5 },
  });
  const row = pager?.data?.rows?.[0];

  const detail = row ? await post(`/flow/external/api/getById/${row.id}`) : null;
  const systems = await post('/flow/external/system/getAll');
  const categories = await post('/flow/external/category/getAll');

  return {
    categories: (categories?.data || []).slice(0, 5),
    detail: detail?.data,
    rowKeys: row ? Object.keys(row) : [],
    systems: (systems?.data || []).slice(0, 5),
  };
});

console.log(JSON.stringify(result, null, 1).slice(0, 3000));
await browser.close();
