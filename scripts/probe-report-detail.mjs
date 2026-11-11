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

const result = await page.evaluate(async () => {
  const key = Object.keys(localStorage).find((k) => k.includes('-core-access'));
  const token = JSON.parse(localStorage.getItem(key) || '{}')?.accessToken;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const pager = await (
    await fetch('/dragon-api/flow/form/custom/formInfoSql/reportDesigner/getPagerModel', {
      body: JSON.stringify({ entity: {}, query: { pageNum: 1, pageSize: 5 } }),
      headers,
      method: 'POST',
    })
  ).json();

  const row = pager?.data?.rows?.[0] ?? pager?.rows?.[0];
  if (!row) return { pager };

  const detail = await (
    await fetch(
      `/dragon-api/flow/form/custom/formInfoSql/reportDesigner/getFormInfoSqlById?id=${row.id}`,
      { headers },
    )
  ).json();

  const preview = await (
    await fetch(
      '/dragon-api/flow/form/custom/formInfoSql/reportDesigner/generateReportDataByPagerModel',
      {
        body: JSON.stringify({ id: row.id, formInfoSql: JSON.parse(JSON.stringify(row)), params: { entity: [], query: { pageNum: 1, pageSize: 3, sqlOrderBy: {} } } }),
        headers,
        method: 'POST',
      },
    )
  ).json();

  return { detail, pagerRow: row, preview };
});

console.log(JSON.stringify(result && result.preview ? result.preview : result, null, 1).slice(0, 2500));
await browser.close();
