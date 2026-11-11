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
page.on('pageerror', (e) =>
  errors.push('PAGEERROR: ' + (e.stack || e.message).slice(0, 600)),
);
page.on('console', (m) => {
  const t = m.text();
  if (
    m.type() === 'error' &&
    !t.includes('ERR_CONNECTION_TIMED_OUT') &&
    !t.includes('ERR_TIMED_OUT') &&
    !t.includes('api.iconify')
  ) {
    errors.push('CONSOLE: ' + t.slice(0, 160));
  }
});

await page.goto(`${BASE}/process/launch`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(3000);
await page.screenshot({ path: 'upgrade-logs/verify/ai-launch-list.png' });

// 点击第一个流程卡片/链接发起
const card = page
  .locator('a, span, div')
  .filter({ hasText: /XTJ-表单智能填充1/ })
  .last();
const hasCard = await card.isVisible().catch(() => false);
console.log('has launch card:', hasCard);
if (hasCard) {
  await card.click().catch((e) => console.log('click fail', String(e).slice(0, 60)));
  await sleep(5000);
}
console.log('url:', page.url());
await sleep(3000);
console.log('errors before AI open:', JSON.stringify([...new Set(errors)].slice(0, 4)));
const launcher = page.locator('.ai-launcher');
console.log('ai launcher count:', await launcher.count());
await page.screenshot({ path: 'upgrade-logs/verify/ai-launch-modal.png' });

if ((await launcher.count()) > 0) {
  await launcher.first().click();
  await sleep(1200);
  await page.screenshot({ path: 'upgrade-logs/verify/ai-launch-panel.png' });
  const textarea = page.locator('.form-ai-chat textarea');
  if ((await textarea.count()) > 0) {
    await textarea.first().fill('帮我填写表单，姓名张三，电话13800138000');
    const resp = page.waitForResponse(
      (r) => r.url().includes('/flow/api/form/chatModel'),
      { timeout: 30_000 },
    );
    await page
      .locator('.form-ai-chat button')
      .filter({ hasText: /发\s*送/ })
      .first()
      .click()
      .catch((e) => console.log('send fail', String(e).slice(0, 80)));
    const r = await resp.catch(() => null);
    console.log('chat api status:', r ? r.status() : 'no-response');
    if (r && r.status() >= 400) {
      console.log('chat api body:', (await r.text().catch(() => '')).slice(0, 300));
    }
    await sleep(6000);
    await page.screenshot({ path: 'upgrade-logs/verify/ai-launch-filled.png' });
    const bubbles = await page
      .locator('.form-ai-chat .bubble')
      .allTextContents();
    console.log('bubbles:', JSON.stringify(bubbles.map((t) => t.slice(0, 80))));
  }
}
console.log('errors:', JSON.stringify([...new Set(errors)].slice(0, 6)));
await browser.close();
