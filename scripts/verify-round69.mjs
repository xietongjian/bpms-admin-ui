import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5666';
const STATE = process.argv[2] || 'upgrade-logs/storage-state-20261228.json';
const MODE = process.argv[3] || 'light';
const ROUTES = [
  '/process/report/efficiency',
  '/flowable/dmn/modelInfo',
  '/bpm/framework',
  '/portal/cms/notice',
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  storageState: STATE,
  viewport: { height: 900, width: 1440 },
});
const p = await ctx.newPage();
const result = { mode: MODE, pages: {}, totalErrs: 0, totalHttpErrs: 0 };

for (const route of ROUTES) {
  const errs = [];
  const httpErrs = [];
  const onConsole = (m) => {
    if (m.type() === 'error') errs.push(m.text().slice(0, 200));
  };
  const onPageError = (e) =>
    errs.push(`[pageerror] ${e.message.slice(0, 200)}`);
  const onResponse = (r) => {
    if (r.status() >= 400)
      httpErrs.push(`${r.status()} ${r.url().slice(0, 160)}`);
  };
  p.on('console', onConsole);
  p.on('pageerror', onPageError);
  p.on('response', onResponse);
  await p.goto(BASE + route, {
    timeout: 50_000,
    waitUntil: 'domcontentloaded',
  });
  await p.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  await p.waitForTimeout(7000);
  const rawText = await p
    .locator('#app')
    .innerText()
    .catch(() => '');
  const text = rawText.trim();
  const bg = await p
    .locator('.efficiency-dashboard')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor)
    .catch(() => '');
  await p.screenshot({
    timeout: 60_000,
    path: `upgrade-logs/verify-round69/${route.replaceAll('/', '_')}-${MODE}.png`,
  });
  result.pages[route] = {
    textLen: text.length,
    errs,
    httpErrs,
    dashboardBg: bg,
  };
  result.totalErrs += errs.length;
  result.totalHttpErrs += httpErrs.length;
  console.log(
    route,
    'len',
    text.length,
    'errs',
    errs.length,
    'http',
    httpErrs.length,
    bg ? `bg=${bg}` : '',
  );
  if (errs.length > 0) console.log('', errs.slice(0, 3));
  p.off('console', onConsole);
  p.off('pageerror', onPageError);
  p.off('response', onResponse);
}

console.log(JSON.stringify(result, null, 2));
await browser.close();
