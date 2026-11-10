import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5666';
const PASS = process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = [
  ['/base/dictionary', 'dictionary'],
  ['/flowoperation/processDefinition', 'processDefinition'],
];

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
const state = await ctx.storageState();
await ctx.close();

const ctx2 = await browser.newContext({
  storageState: state,
  viewport: { height: 900, width: 1440 },
});
for (const [path, tag] of targets) {
  const p = await ctx2.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await p.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await sleep(2500);
  const buttons = await p
    .locator('button')
    .evaluateAll((els) =>
      els
        .map((el) => ({
          text: (el.textContent || '').trim(),
          visible: el.offsetParent !== null,
        }))
        .filter((it) => it.text),
    );
  console.log(`== ${path} ==`);
  console.log('buttons:', JSON.stringify(buttons.slice(0, 10)));
  console.log('errors:', errs.length ? errs.join(' | ') : '(none)');
  await p.screenshot({ path: `upgrade-logs/verify/diag-${tag}.png` });
  await p.close();
}
await browser.close();
