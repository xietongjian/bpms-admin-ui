import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5666';
const PASS = process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  viewport: { height: 900, width: 1440 },
});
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
await sleep(5000);

await page.goto(`${BASE}/dashboard/workbench`, {
  waitUntil: 'domcontentloaded',
});
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(4000);

const info = await page.evaluate(() => {
  const items = [...document.querySelectorAll('.vgl-item')];
  const prefKey = Object.keys(localStorage).find((k) =>
    k.endsWith('-preferences'),
  );
  let layout = null;
  try {
    const pref = JSON.parse(localStorage.getItem(prefKey) || '{}');
    layout = pref?.app?.workbenchLayout || null;
  } catch {}
  return {
    itemCount: items.length,
    items: items.map((el) => {
      const rect = el.getBoundingClientRect();
      const widgetEl = el.querySelector('[data-widget-field]');
      return {
        field: widgetEl?.getAttribute('data-widget-field') || '',
        h: Math.round(rect.height),
        text: (el.textContent || '')
          .replaceAll(/\s+/g, ' ')
          .trim()
          .slice(0, 30),
        w: Math.round(rect.width),
        x: Math.round(rect.x),
        y: Math.round(rect.y),
      };
    }),
    layout,
  };
});
console.log(JSON.stringify(info, null, 1).slice(0, 4000));
await page.screenshot({ path: 'upgrade-logs/verify/workbench-after.png' });
await browser.close();
