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

const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message.slice(0, 160)));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('ERR_CONNECTION_TIMED_OUT') && !m.text().includes('ERR_TIMED_OUT')) {
    errors.push('CONSOLE: ' + m.text().slice(0, 160));
  }
});

await page.goto(`${BASE}/process/todo`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(3000);

const firstRow = page.locator('.vxe-body--row').first();
const links = await firstRow.locator('a').evaluateAll((els) =>
  els.map((el) => (el.textContent || '').trim()),
);
console.log('row links:', JSON.stringify(links.slice(0, 8)));

const target = firstRow.locator('a').filter({ hasText: /号/ }).first();
const count = await target.count();
console.log('title link count:', count);
if (count > 0) {
  await target.click().catch((e) => console.log('click fail', String(e).slice(0, 80)));
  await sleep(5000);
  console.log('url after click:', page.url());
  await page.screenshot({ path: 'upgrade-logs/verify/todo-approve2.png' });
  const buttons = await page.locator('button').evaluateAll((els) =>
    els.map((el) => (el.textContent || '').trim()).filter(Boolean).slice(0, 12),
  );
  console.log('buttons:', JSON.stringify(buttons));
  await page
    .locator('button')
    .filter({ hasText: /审\s*批/ })
    .first()
    .click()
    .catch((e) => console.log('approve click fail', String(e).slice(0, 80)));
  await sleep(5000);
  await page.screenshot({ path: 'upgrade-logs/verify/todo-approve3.png' });
  console.log('url after approve:', page.url());
}
console.log('errors:', JSON.stringify([...new Set(errors)].slice(0, 6)));
await browser.close();
