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

const res = await page.evaluate(async () => {
  const key = Object.keys(localStorage).find((k) => k.includes('-core-access'));
  const token = key ? JSON.parse(localStorage.getItem(key) || '{}')?.accessToken : '';
  const now = new Date();
  const fmt = (d) => {
    const p = (n) => String(n).padStart(2, '0');
    return (
      d.getFullYear() +
      '-' +
      p(d.getMonth() + 1) +
      '-' +
      p(d.getDate()) +
      ' 00:00:00'
    );
  };
  const startOfMonth = fmt(new Date(now.getFullYear(), now.getMonth(), 1));
  const startOfNextMonth = fmt(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  const params = { startOfMonth, startOfNextMonth };
  const paths = {
    deptEfficiency: '/flow/mongo/bpr/task/getDeptEfficiencySharding',
    deptProcessStats: '/flow/mongo/bpr/task/getDeptProcessStats',
    fishedCompleted: '/flow/mongo/bpr/task/getFishedCompletedStats',
    deptMonthly: '/flow/mongo/bpr/task/getDeptMonthlyStats',
    currentNode: '/flow/mongo/bpr/procInst/getCurrentMonthEfficiencyData',
    topRate: '/flow/mongo/bpr/procInst/getTopProcDefByCompletionRate',
    node: '/flow/mongo/bpr/dept/efficiency/getDeptEfficiencyNode',
    metrics: '/flow/mongo/bpr/dept/efficiency/getDeptEfficiencyMetrics',
    top20: '/flow/mongo/bpr/dept/efficiency/getTop20ProcessCategories',
    top10Summary: '/flow/mongo/bpr/dept/efficiency/getTop10DeptProcessSummary',
    analysis: '/flow/mongo/bpr/dept/efficiency/getDeptProcessAnalysis',
  };
  const out = {};
  for (const [name, path] of Object.entries(paths)) {
    const r = await fetch('/dragon-api' + path, {
      body: JSON.stringify(params),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      method: 'POST',
    });
    const text = await r.text();
    out[name] = { status: r.status, sample: text.slice(0, 260) };
  }
  return out;
});
console.log(JSON.stringify(res, null, 1));
await browser.close();
