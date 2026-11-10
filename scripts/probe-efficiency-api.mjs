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

const res = await page.evaluate(async () => {
  const key = Object.keys(localStorage).find((k) => k.includes('-core-access'));
  const token = key ? JSON.parse(localStorage.getItem(key) || '{}')?.accessToken : '';
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();
  const params = { startOfMonth, startOfNextMonth };
  const call = async (path) => {
    const r = await fetch(`/dragon-api/flow/deptEfficiency/${path}`, {
      body: JSON.stringify(params),
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    });
    const text = await r.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    const data = json?.data ?? json;
    return {
      sample: JSON.stringify(data).slice(0, 400),
      shape: Array.isArray(data) ? `array(${data.length})` : typeof data,
      status: r.status,
    };
  };
  return {
    dept: await call('deptProcessEfficiency'),
    node: await call('nodeEfficiency'),
    quality: await call('quality'),
    top10: await call('processEfficiencyTop10'),
    volume: await call('deptProcessVolume'),
  };
});
console.log(JSON.stringify(res, null, 1));
await browser.close();
