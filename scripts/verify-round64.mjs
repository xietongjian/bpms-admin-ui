import { chromium } from 'playwright';
const BASE = 'http://127.0.0.1:5666';
const STATE = 'upgrade-logs/storage-state-20261228.json';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  storageState: STATE,
  viewport: { height: 900, width: 1440 },
});
const p = await ctx.newPage();
const errs = [];
p.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text().slice(0, 200));
});
p.on('pageerror', (e) => errs.push(`[pageerror] ${e.message.slice(0, 200)}`));
for (const route of [
  '/bpm/framework',
  '/bpm/businessFlow',
  '/bpm/businessFlowModelinfo',
]) {
  await p.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(9000);
  const nodes = p.locator('.ant-tree-node-content-wrapper');
  console.log('===', route, 'tree nodes', await nodes.count());
  if ((await nodes.count()) > 1) {
    await nodes.nth(1).click();
    await p.waitForTimeout(5000);
    const svgNodes = await p
      .locator('svg g[data-node-id], .lf-node, [class*="lf-node"]')
      .count();
    const canvasSvg = await p.locator('svg').count();
    const appText = await p.locator('#app').innerText();
    console.log(
      '  svgNodes',
      svgNodes,
      'svg',
      canvasSvg,
      'textLen',
      appText.trim().length,
    );
    await p.screenshot({
      path: `upgrade-logs/verify-round63/interact64-${route.replaceAll('/', '_')}.png`,
    });
  }
}
console.log('errors', errs.length, errs.slice(0, 5));
await browser.close();
