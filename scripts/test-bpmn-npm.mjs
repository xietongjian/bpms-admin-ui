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
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + (e.stack || e.message).slice(0, 300)));
page.on('console', (m) => {
  const t = m.text();
  if (
    m.type() === 'error' &&
    !t.includes('ERR_CONNECTION_TIMED_OUT') &&
    !t.includes('ERR_TIMED_OUT') &&
    !t.includes('api.iconify')
  ) {
    errors.push('CONSOLE: ' + t.slice(0, 300));
  }
});

// 1. 流程引擎 -> 流程图预览
await page.goto(`${BASE}/flowable/bpmn/modelInfo`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(3000);
const firstRow = page.locator('.vxe-body--row').first();
const actionCell = firstRow.locator('td').last();
const buttons = actionCell.locator('button');
console.log('action buttons:', await buttons.count());
await buttons.first().click({ force: true }).catch((e) => console.log('click fail', String(e).slice(0, 80)));
await sleep(5000);
await page.screenshot({ path: 'upgrade-logs/verify/bpmn-preview-npm.png' });
const svgCount = await page.locator('.bjs-container svg, .djs-container svg, svg').count();
console.log('svg count after preview:', svgCount);
console.log('modal visible:', await page.locator('.z-modal, .ant-modal').first().isVisible().catch(() => false));

// 2. 业务建模 -> 左树选择后查看 BpmnViewer
await page.keyboard.press('Escape');
await sleep(800);
await page.goto(`${BASE}/bpm/businessFlow`, { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
await sleep(2500);
const treeNode = page.locator('.ant-tree-node-content-wrapper, .n-tree-node-content').first();
if ((await treeNode.count()) > 0) {
  await treeNode.click().catch(() => {});
  await sleep(4000);
}
await page.screenshot({ path: 'upgrade-logs/verify/bpm-businessFlow-viewer.png' });

console.log('errors:', JSON.stringify([...new Set(errors)].slice(0, 5)));
await browser.close();
