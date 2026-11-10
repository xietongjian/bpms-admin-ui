import { mkdirSync, writeFileSync } from 'node:fs';

import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5666';
const PASS = process.env.TEST_PASSWORD;
const OUT = 'upgrade-logs/interact';
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = [
  ['应用管理', '/base/app'],
  ['人员管理', '/org/personal'],
  ['部门管理', '/org/dept'],
  ['账号管理', '/privilege/account'],
  ['新闻管理', '/portal/cms/news'],
  ['数据字典', '/base/dictionary'],
  ['外部接口', '/flow/externalDatabase'],
  ['模板管理', '/flowoperation/processDefinition'],
  ['表单字段类型', '/base/formFieldType'],
  ['表单组件类型', '/ai/formComponentInfo'],
  ['智能审批配置', '/flowauth/smartApproveConfig'],
  ['流程实例查询', '/search/execution'],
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
const results = [];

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

  let create = 'no-button';
  try {
    await p.goto(BASE + path, {
      timeout: 45_000,
      waitUntil: 'domcontentloaded',
    });
    await p
      .waitForLoadState('networkidle', { timeout: 15_000 })
      .catch(() => {});
    await sleep(1500);

    const btn = p
      .locator('button')
      .filter({ hasText: /新\s*建|新\s*增|添\s*加|导\s*入/ })
      .first();
    if ((await btn.count()) === 0) {
      create = 'no-button';
    } else {
      await btn.click({ timeout: 5000 });
      await sleep(1500);
      const dialog = p
        .locator('.ant-modal, [role="dialog"], .ant-drawer')
        .first();
      const visible = await dialog.isVisible().catch(() => false);
      create = visible ? 'ok' : 'no-dialog';
      await p.screenshot({
        path: `${OUT}/${path.replaceAll('/', '_')}-create.png`,
      });
      await p.keyboard.press('Escape');
      await sleep(500);
    }
  } catch (e) {
    create = `error: ${String(e).slice(0, 60)}`;
  }

  results.push({ create, errors: errs.slice(0, 5), name, path });
  console.log(
    `${create === 'ok' ? 'OK  ' : 'WARN'} ${path} create=${create} errors=${errs.length}`,
  );
  await p.close();
}

writeFileSync(
  'upgrade-logs/interact-result.json',
  JSON.stringify(results, null, 2),
  'utf8',
);
await browser.close();
