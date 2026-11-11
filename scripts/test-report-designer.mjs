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

const errs = [];
page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text().slice(0, 120));
});

await page.goto(`${BASE}/report/formReportDesigner`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
await sleep(2000);

// 新增
await page
  .locator('button')
  .filter({ hasText: /新\s*增/ })
  .first()
  .click();
await sleep(2000);
await page.screenshot({ path: 'upgrade-logs/verify/report-create.png' });
const dialogVisible = await page
  .locator('.z-modal, [role="dialog"], .ant-modal')
  .first()
  .isVisible()
  .catch(() => false);
console.log('create modal visible:', dialogVisible);
await page
  .locator('button')
  .filter({ hasText: /取\s*消/ })
  .first()
  .click()
  .catch(() => page.keyboard.press('Escape'));
await sleep(800);

// 预览（第一行眼睛图标）
const eye = page.locator('.vxe-body--row').first().locator('button, .action-item, i').nth(1);
const iconCount = await page.locator('.vxe-body--row').first().locator('button').count();
console.log('row action buttons:', iconCount);
await page.locator('.vxe-body--row').first().locator('button').nth(1).click().catch((e) => console.log('preview click failed', String(e).slice(0, 60)));
await sleep(2500);
await page.screenshot({ path: 'upgrade-logs/verify/report-preview.png' });
console.log('errors:', errs.slice(0, 5));
await browser.close();
