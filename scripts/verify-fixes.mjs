import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5666';
const USER = process.env.TEST_USER || 'admin';
const PASS = process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = [
  ['系统集成-企业微信', '/sys/integration'],
  ['日历维护', '/base/calendarManage/maintain'],
  ['流程报表统计', '/report/processInstanceCount'],
  ['表单统计', '/report/formCount'],
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  viewport: { height: 900, width: 1440 },
});
const page = await ctx.newPage();

let gapX = null;
page.on('response', async (res) => {
  if (res.url().includes('/verify/generate')) {
    try {
      const j = await res.json();
      if (j?.data?.gapX !== undefined) gapX = j.data.gapX;
    } catch {}
  }
});

await page.goto(`${BASE}/auth/login`, {
  timeout: 60_000,
  waitUntil: 'networkidle',
});
await page.locator('input[name="username"]').fill(USER);
await page.locator('input[type="password"]').fill(PASS);
await page
  .locator('button')
  .filter({ hasText: /^登录$/ })
  .first()
  .click();
await sleep(2500);
const box = await page.locator('.verify-move-block').first().boundingBox();
if (box && gapX !== null) {
  const w = await page
    .locator('.verify-img-panel')
    .first()
    .evaluate((el) => el.getBoundingClientRect().width)
    .catch(() => 310);
  const d = gapX * (w / 310);
  const sx = box.x + box.width / 2;
  const sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(sx + (d * i) / 12, sy);
    await sleep(25);
  }
  await page.mouse.up();
}
await sleep(4000);
console.log('login ->', page.url());
const state = await ctx.storageState();
await ctx.close();

const ctx2 = await browser.newContext({
  storageState: state,
  viewport: { height: 900, width: 1440 },
});
for (const [name, path] of targets) {
  const p = await ctx2.newPage();
  const errs = [];
  p.on('console', (m) => {
    if (
      m.type() === 'error' &&
      !m.text().includes('route component is invalid')
    )
      errs.push(m.text().slice(0, 160));
  });
  p.on('pageerror', (e) => errs.push(`[pageerror] ${e.message}`.slice(0, 160)));
  let status = 'ok';
  let len = 0;
  try {
    await p.goto(BASE + path, {
      timeout: 45_000,
      waitUntil: 'domcontentloaded',
    });
    await p
      .waitForLoadState('networkidle', { timeout: 20_000 })
      .catch(() => {});
    await p.waitForTimeout(2000);
    len = (
      await p
        .locator('#app')
        .innerText()
        .catch(() => '')
    ).trim().length;
    if (len < 60) status = 'blank';
  } catch (e) {
    status = `nav-error ${String(e).slice(0, 50)}`;
  }
  const shot = `upgrade-logs/verify/${name}.png`;
  await p.screenshot({ path: shot }).catch(() => {});
  console.log(
    `${status === 'ok' ? 'OK  ' : 'FAIL'} ${path} text=${len} errors=${errs.length}`,
  );
  if (errs.length > 0) console.log('   ' + errs.slice(0, 3).join('\n   '));
  await p.close();
}
await browser.close();
