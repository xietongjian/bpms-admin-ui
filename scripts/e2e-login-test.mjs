import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:5666';
const USERNAME = process.env.TEST_USER;
const PASSWORD = process.env.TEST_PASSWORD;
const OUT_DIR = process.env.OUT_DIR || 'upgrade-logs';

if (!USERNAME || !PASSWORD) {
  console.error('缺少 TEST_USER / TEST_PASSWORD 环境变量');
  process.exit(2);
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { height: 900, width: 1440 } });

const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

// 记录服务端返回的滑块缺口位置
let gapX = null;
page.on('response', async (res) => {
  if (res.url().includes('/verify/generate')) {
    try {
      const body = await res.json();
      if (body?.data?.gapX !== undefined) gapX = body.data.gapX;
    } catch {
      /* ignore */
    }
  }
});

await page.goto(`${BASE}/auth/login`, {
  timeout: 60_000,
  waitUntil: 'networkidle',
});
await page.waitForTimeout(1000);

const userInput = page.locator('input').first();
await userInput.fill(USERNAME);
await page.locator('input[type="password"]').first().fill(PASSWORD);

// 打开滑块验证
const loginBtn = page
  .locator('button')
  .filter({ hasText: /^登录$/ })
  .first();
await loginBtn.click();
await page.waitForTimeout(2500);

console.log('gapX =', gapX);
await page.screenshot({ path: `${OUT_DIR}/shot-captcha.png` });

// 拖动滑块
const block = page.locator('.verify-move-block').first();
const bar = page.locator('.verify-bar-area').first();
const blockBox = await block.boundingBox();
const barBox = await bar.boundingBox();
if (!blockBox || !barBox || gapX === null) {
  console.error('无法定位滑块或未拿到 gapX', { blockBox, barBox, gapX });
  await page.screenshot({ path: `${OUT_DIR}/shot-captcha-fail.png` });
  await browser.close();
  process.exit(3);
}

const displayWidth = await page
  .locator('.verify-img-panel')
  .first()
  .evaluate((el) => el.getBoundingClientRect().width)
  .catch(() => 310);
const distance = gapX * (displayWidth / 310);
console.log('displayWidth =', displayWidth, 'drag distance =', distance);

const startX = blockBox.x + blockBox.width / 2;
const startY = blockBox.y + blockBox.height / 2;
await page.mouse.move(startX, startY);
await page.mouse.down();
for (let i = 1; i <= 12; i++) {
  await page.mouse.move(startX + (distance * i) / 12, startY, { steps: 1 });
  await page.waitForTimeout(30);
}
await page.mouse.up();
await page.waitForTimeout(3000);

console.log('after login URL:', page.url());
await page.screenshot({ path: `${OUT_DIR}/shot-after-login.png` });
console.log(
  'token present:',
  await page.evaluate(() => JSON.stringify(Object.keys(localStorage))),
);
console.log('--- errors ---');
console.log(errors.slice(0, 20).join('\n') || '(none)');

await browser.close();
