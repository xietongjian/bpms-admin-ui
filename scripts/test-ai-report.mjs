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

const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200));
});
page.on('pageerror', (e) => consoleErrors.push(`[pageerror] ${e.message}`));

await page.goto(`${BASE}/report/aiReport`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(2000);
await page.screenshot({ path: 'upgrade-logs/verify/ai-1-list.png' });
console.log(
  'route-invalid errors:',
  consoleErrors.filter((t) => t.includes('route component is invalid')).length,
);

// 新建
await page
  .locator('button')
  .filter({ hasText: /新\s*建/ })
  .first()
  .click();
await sleep(1000);
await page.screenshot({ path: 'upgrade-logs/verify/ai-2-create.png' });

// 输入需求并生成 SQL
const promptArea = page.locator('textarea').first();
await promptArea.fill('统计流程模板数量，按流程名称分组，取前10条');
await page
  .locator('button')
  .filter({ hasText: /生成\s*SQL/ })
  .first()
  .click();
await sleep(15_000);
await page.screenshot({ path: 'upgrade-logs/verify/ai-3-sql.png' });

const textareas = await page.locator('textarea').count();
const sqlText =
  textareas > 1 ? await page.locator('textarea').nth(1).inputValue() : '';
console.log('sql length:', sqlText.length, '| preview:', sqlText.slice(0, 80));

if (sqlText) {
  await page
    .locator('button')
    .filter({ hasText: /数据预览/ })
    .first()
    .click();
  await sleep(8000);
  await page.screenshot({ path: 'upgrade-logs/verify/ai-4-preview.png' });
  const tableRows = await page.locator('.ant-table-tbody tr').count();
  const headers = await page.locator('.ant-table-thead th').allInnerTexts();
  console.log('preview rows:', tableRows, 'headers:', headers.join('|'));

  // 生成图表
  await page
    .locator('button')
    .filter({ hasText: /生成图表/ })
    .first()
    .click();
  await sleep(1500);
  await page.screenshot({ path: 'upgrade-logs/verify/ai-5-chart-modal.png' });
  await page.locator('textarea').last().fill('用柱状图展示');
  await page
    .locator('.ant-modal-footer button, [role="dialog"] button')
    .filter({ hasText: /确\s*定|确\s*认/ })
    .first()
    .click()
    .catch(() => {});
  await sleep(20000);
  await page.screenshot({ path: 'upgrade-logs/verify/ai-6-chart.png' });
  const canvas = await page.locator('canvas').count();
  console.log('chart canvas count:', canvas);
}

console.log('errors total:', consoleErrors.length);
console.log(consoleErrors.slice(0, 5).join('\n'));
await browser.close();
