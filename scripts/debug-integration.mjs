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
const state = await ctx.storageState();
const ctx2 = await browser.newContext({
  storageState: state,
  viewport: { height: 900, width: 1440 },
});
const p = await ctx2.newPage();
const msgs = [];
p.on('console', (m) => msgs.push(`${m.type()}: ${m.text().slice(0, 200)}`));
p.on('pageerror', (e) => msgs.push(`pageerror: ${e.message}`));
p.on('response', (r) => {
  if (r.status() >= 400) msgs.push(`HTTP ${r.status()} ${r.url()}`);
});
await p.goto(`${BASE}/sys/integration`, { waitUntil: 'domcontentloaded' });
await sleep(7000);
console.log('URL:', p.url());
const text = await p
  .locator('body')
  .innerText()
  .catch(() => '');
console.log('body text len:', text.trim().length);
console.log('messages:\n' + msgs.slice(0, 25).join('\n'));
await p.screenshot({ path: 'upgrade-logs/verify/integration-late.png' });
await browser.close();
