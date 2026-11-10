import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5666';
const PASS = process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = [
  ['工作台', '/dashboard/workbench'],
  ['AI报表', '/report/aiReport'],
  ['智能审批配置(旧地址)', '/flowConfig/smartApproveConfig'],
  ['智能审批配置(新地址)', '/flowauth/smartApproveConfig'],
  ['流程建模-表单流程(旧地址)', '/procModeling/custom'],
  ['流程建模-流程魔方(旧地址)', '/procModeling/biz'],
  ['流程建模-规则引擎(旧地址)', '/procModeling/dmn'],
  ['应用管理(旧地址)', '/flowsetting/app'],
  ['人员管理(旧地址)', '/org/personal'],
  ['应用管理(新地址)', '/base/app'],
];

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
const state = await ctx.storageState();
await ctx.close();

const ctx2 = await browser.newContext({
  storageState: state,
  viewport: { height: 900, width: 1440 },
});
for (const [name, path] of targets) {
  const p = await ctx2.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  let len = 0;
  let status = 'ok';
  await p
    .goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 45_000 })
    .catch((e) => {
      status = 'nav-error';
    });
  await p.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await sleep(1500);
  len = (
    await p
      .locator('#app')
      .innerText()
      .catch(() => '')
  ).trim().length;
  if (len < 60) status = 'blank';
  const url = p.url();
  await p.screenshot({
    path: `upgrade-logs/verify/alias-${name.replaceAll(/[^\w\u4e00-\u9fa5-]/g, '_')}.png`,
  });
  console.log(
    `${status === 'ok' ? 'OK  ' : 'FAIL'} ${path} -> ${url} text=${len} errs=${errs.length}`,
  );
  if (errs.length) console.log('   ' + errs.slice(0, 3).join(' | '));
  await p.close();
}
await browser.close();
