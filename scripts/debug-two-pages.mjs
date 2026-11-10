import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5666';
const USER = process.env.TEST_USER || 'admin';
const PASS = process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = [
  ['/sys/integration', 'integration'],
  ['/base/calendarManage/maintain', 'calendar'],
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  viewport: { height: 900, width: 1440 },
});
const page = await ctx.newPage();
let gapX = null;
page.on('response', async (res) => {
  if (res.url().includes('/verify/generate')) {
    try {
      const j = await res.json();
      if (j?.data?.gapX !== undefined) gapX = j.data.gapX;
    } catch {}
  }
});
await page.goto(`${BASE}/auth/login`, {
  timeout: 60_000,
  waitUntil: 'networkidle',
});
await page.locator('input[name="username"]').fill(USER);
await page.locator('input[type="password"]').fill(PASS);
await page
  .locator('button')
  .filter({ hasText: /^登录$/ })
  .first()
  .click();
await sleep(2500);
const box = await page.locator('.verify-move-block').first().boundingBox();
if (box && gapX !== null) {
  const w = await page
    .locator('.verify-img-panel')
    .first()
    .evaluate((el) => el.getBoundingClientRect().width)
    .catch(() => 310);
  const d = gapX * (w / 310);
  const sx = box.x + box.width / 2;
  await page.mouse.move(sx, box.y + box.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(sx + (d * i) / 12, box.y + box.height / 2);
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
  const bad = [];
  p.on('response', (res) => {
    if (res.status() >= 400) bad.push(`${res.status()} ${res.url()}`);
  });
  p.on('requestfailed', (req) =>
    bad.push(`FAILED ${req.url()} ${req.failure()?.errorText}`),
  );
  p.on('pageerror', (e) => bad.push(`[pageerror] ${e.message}`));
  await p.goto(BASE + path, { timeout: 45_000, waitUntil: 'domcontentloaded' });
  await p.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
  await p.waitForTimeout(2500);
  console.log(`== ${path} ==`);
  console.log(
    'bad responses:',
    bad.length ? '\n  ' + bad.join('\n  ') : '(none)',
  );
  const html = await p
    .locator('#app')
    .innerHTML()
    .catch(() => '');
  console.log('app html length:', html.length);
  await p.screenshot({ path: `upgrade-logs/verify/debug-${tag}.png` });
  await p.close();
}
await browser.close();
