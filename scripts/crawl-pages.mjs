import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:5666';
const USER = process.env.TEST_USER || 'admin';
const PASS = process.env.TEST_PASSWORD;
const OUT = 'upgrade-logs/pages';
const BATCH = Number(process.env.BATCH_SIZE || 20);
const MAX_PAGES = Number(process.env.MAX_PAGES || 9999);
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'msedge', headless: true });

// ---------- 1. 登录 ----------
const ctx = await browser.newContext({
  viewport: { height: 900, width: 1440 },
});
const page = await ctx.newPage();

let gapX = null;
let menuPayload = null;
page.on('response', async (res) => {
  try {
    if (res.url().includes('/verify/generate')) {
      const body = await res.json();
      if (body?.data?.gapX !== undefined) gapX = body.data.gapX;
    }
    if (res.url().includes('getLoginModules') && !menuPayload) {
      menuPayload = await res.json();
    }
  } catch {
    /* ignore */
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

const block = page.locator('.verify-move-block').first();
const box = await block.boundingBox();
if (box && gapX !== null) {
  const width = await page
    .locator('.verify-img-panel')
    .first()
    .evaluate((el) => el.getBoundingClientRect().width)
    .catch(() => 310);
  const distance = gapX * (width / 310);
  const sx = box.x + box.width / 2;
  const sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(sx + (distance * i) / 12, sy);
    await sleep(25);
  }
  await page.mouse.up();
}
await sleep(4000);
console.log('after login:', page.url());
if (!menuPayload) {
  const state = await ctx.storageState();
  await ctx.close();
  console.error('未捕获到菜单数据');
  process.exit(4);
}
const state0 = await ctx.storageState();
writeFileSync(
  'upgrade-logs/storage-state.json',
  JSON.stringify(state0),
  'utf8',
);
await ctx.close();

// ---------- 2. 解析路由 ----------
const rows = menuPayload?.data || menuPayload || [];
writeFileSync(
  'upgrade-logs/menus-raw.json',
  JSON.stringify(rows, null, 2),
  'utf8',
);

const targets = [];
const seen = new Set();
for (const item of Array.isArray(rows) ? rows : []) {
  if (!item?.component || item.component === 'LAYOUT' || item.showStatus === 0)
    continue;
  const comp = String(item.component).replace(/\/index(\.vue)?$/, '');
  const path = comp.startsWith('/') ? comp : `/${comp}`;
  if (seen.has(path)) continue;
  seen.add(path);
  targets.push({ name: item.name || path, path });
}
console.log('targets:', targets.length);

// ---------- 3. 分批遍历 ----------
const results = [];
const slice = targets.slice(0, MAX_PAGES);

for (let i = 0; i < slice.length; i += BATCH) {
  const chunk = slice.slice(i, i + BATCH);
  const context = await browser.newContext({
    storageState: 'upgrade-logs/storage-state.json',
    viewport: { height: 900, width: 1440 },
  });
  const p = await context.newPage();
  let currentPath = '';
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error')
      errs.push({ path: currentPath, text: m.text().slice(0, 240) });
  });
  p.on('pageerror', (e) =>
    errs.push({
      path: currentPath,
      text: `[pageerror] ${e.message}`.slice(0, 240),
    }),
  );

  for (const t of chunk) {
    currentPath = t.path;
    const before = errs.length;
    let status = 'ok';
    try {
      await p.goto(BASE + t.path, {
        timeout: 45_000,
        waitUntil: 'domcontentloaded',
      });
      await p
        .waitForLoadState('networkidle', { timeout: 15_000 })
        .catch(() => {});
      await sleep(1500);
      const text = await p
        .locator('#app')
        .innerText()
        .catch(() => '');
      if (text.trim().length < 60) status = 'blank';
    } catch (e) {
      status = `nav-error: ${String(e).slice(0, 60)}`;
    }
    const shot = `${OUT}/${t.path.replaceAll('/', '_')}.png`;
    await p.screenshot({ path: shot }).catch(() => {});
    const pageErrs = errs.slice(before, before + 5);
    results.push({
      errors: pageErrs,
      name: t.name,
      path: t.path,
      shot,
      status,
    });
    if (status !== 'ok') console.log(`FAIL ${t.path} (${t.name}) ${status}`);
  }
  await context.close();
  console.log(
    `batch done ${Math.min(i + BATCH, slice.length)}/${slice.length}`,
  );
}

writeFileSync(
  'upgrade-logs/page-crawl-result.json',
  JSON.stringify(results, null, 2),
  'utf8',
);
const bad = results.filter((r) => r.status !== 'ok');
console.log(`visited: ${results.length}, not-ok: ${bad.length}`);
await browser.close();
