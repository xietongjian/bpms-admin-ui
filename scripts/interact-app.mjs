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
page.on('pageerror', (e) => errs.push(`[pageerror] ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('route component is invalid'))
    errs.push(m.text().slice(0, 160));
});

await page.goto(`${BASE}/base/app`, { waitUntil: 'domcontentloaded' });
await sleep(3000);
await page.screenshot({ path: 'upgrade-logs/verify/app-before.png' });

// 点击“新建”
await page
  .locator('button')
  .filter({ hasText: /新\s*建/ })
  .first()
  .click();
await sleep(2000);
const modalVisible = await page
  .locator('.ant-modal, [role="dialog"]')
  .first()
  .isVisible()
  .catch(() => false);
await page.screenshot({ path: 'upgrade-logs/verify/app-create-modal.png' });
console.log('create modal visible:', modalVisible);

// 关闭弹窗（Esc）
await page.keyboard.press('Escape');
await sleep(800);

// 点击“查看密钥”
const keyBtn = page.getByText('查看密钥').first();
if ((await keyBtn.count()) > 0) {
  await keyBtn.click();
  await sleep(1500);
  const visible = await page
    .locator('.ant-modal, [role="dialog"]')
    .first()
    .isVisible()
    .catch(() => false);
  await page.screenshot({ path: 'upgrade-logs/verify/app-secret-modal.png' });
  console.log('secret modal visible:', visible);
} else {
  console.log('no 查看密钥 action');
}

// 搜索
await page.locator('input[placeholder="请输入关键字"]').first().fill('流程');
await page
  .locator('button')
  .filter({ hasText: /搜\s*索/ })
  .first()
  .click();
await sleep(2000);
await page.screenshot({ path: 'upgrade-logs/verify/app-search.png' });
console.log('errors:', errs.slice(0, 6));
await browser.close();
