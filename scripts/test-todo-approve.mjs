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
await sleep(4000);

const errs = [];
page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text().slice(0, 160));
});

await page.goto(`${BASE}/process/todo`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(3000);
await page.screenshot({ path: 'upgrade-logs/verify/todo-list.png' });

const rowCount = await page.locator('.vxe-body--row').count();
console.log('todo rows:', rowCount);

if (rowCount > 0) {
  const link = page
    .locator('.vxe-body--row')
    .first()
    .locator('a, .ant-typography')
    .first();
  if ((await link.count()) > 0) {
    await link
      .click({ timeout: 5000 })
      .catch((e) => console.log('link click failed', String(e).slice(0, 60)));
  } else {
    await page.locator('.vxe-body--row').first().click();
  }
  await sleep(5000);
  console.log('after title click url:', page.url());
  await page.screenshot({
    path: 'upgrade-logs/verify/todo-approve.png',
    fullPage: false,
  });
  console.log('errors after open:', errs.slice(0, 6));
}

const buttons = await page.locator('button').evaluateAll((els) =>
  els
    .map((el) => (el.textContent || '').trim())
    .filter(Boolean)
    .slice(0, 15),
);
console.log('buttons:', JSON.stringify(buttons));
console.log('errors:', errs.slice(0, 6));
await browser.close();
