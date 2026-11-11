import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5666';
const PASS = process.env.TEST_PASSWORD;
const PAGES = (process.env.TEST_PAGES || '').split(',').filter(Boolean);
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
page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 150));
});

for (const path of PAGES) {
  errors.length = 0;
  const name = path.replaceAll('/', '_').replace(/^_/, '');
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await sleep(2000);

  const addBtn = page
    .locator('button')
    .filter({ hasText: /新\s*增/ })
    .first();
  const hasAdd = await addBtn.isVisible().catch(() => false);
  let dialogVisible = false;
  if (hasAdd) {
    await addBtn.click().catch(() => {});
    await sleep(2200);
    dialogVisible = await page
      .locator('.z-modal, .ant-modal, [role="dialog"]')
      .first()
      .isVisible()
      .catch(() => false);
  }
  await page.screenshot({ path: `upgrade-logs/verify/modal-${name}.png` });
  console.log(
    JSON.stringify({ dialogVisible, hasAdd, path, errors: [...new Set(errors)].slice(0, 4) }),
  );
  await page.keyboard.press('Escape');
  await sleep(600);
}

await browser.close();
