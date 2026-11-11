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

await page.goto(`${BASE}/process/launch`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(2500);

await page
  .locator('a, span, div')
  .filter({ hasText: /XTJ-表单智能填充1/ })
  .last()
  .click();
await sleep(5000);

await page.locator('.ai-launcher').first().click();
await sleep(1000);

const textarea = page.locator('.form-ai-chat textarea').first();
await textarea.fill('请把公司名填成“测试科技有限公司”，银行卡号填 6222021234567890');
await page
  .locator('.form-ai-chat button')
  .filter({ hasText: /发\s*送/ })
  .first()
  .click();
await sleep(12_000);

const values = await page
  .locator('.fm-form input, form input')
  .evaluateAll((els) =>
    els.map((el) => ({ name: el.name || el.id, value: el.value })).filter((it) => it.value),
  );
const bubbles = await page.locator('.form-ai-chat .bubble').allTextContents();
await page.screenshot({ path: 'upgrade-logs/verify/ai-launch-filled2.png' });
console.log('filled values:', JSON.stringify(values));
console.log(
  'last bubble:',
  JSON.stringify((bubbles.at(-1) || '').slice(0, 200)),
);
await browser.close();
