/**
 * 第 63 轮回归：bpm / dashboard 手写样式 Tailwind 化后的亮/暗双模式验证。
 * 用法: node scripts/verify-round63.mjs [storageState] [light|dark]
 */
import { mkdirSync } from 'node:fs';

import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5666';
const STATE = process.argv[2] || 'upgrade-logs/storage-state-20261228.json';
const MODE = process.argv[3] || 'light';
const OUT = 'upgrade-logs/verify-round63';
mkdirSync(OUT, { recursive: true });

const routes = [
  '/dashboard/workbench',
  '/dashboard/analysis',
  '/bpm/framework',
  '/bpm/businessFlow',
  '/bpm/businessFlowModelinfo',
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  storageState: STATE,
  viewport: { height: 900, width: 1440 },
});
const p = await ctx.newPage();
const results = {};

for (const route of routes) {
  const errs = [];
  const httpErrs = [];
  const onConsole = (m) => {
    if (m.type() === 'error') errs.push(m.text().slice(0, 180));
  };
  const onPageError = (e) =>
    errs.push(`[pageerror] ${e.message.slice(0, 180)}`);
  const onResponse = (r) => {
    if (r.status() >= 400)
      httpErrs.push(`${r.status()} ${r.url().slice(0, 160)}`);
  };
  p.on('console', onConsole);
  p.on('pageerror', onPageError);
  p.on('response', onResponse);

  await p.goto(BASE + route, {
    timeout: 45_000,
    waitUntil: 'domcontentloaded',
  });
  await p.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  await p.waitForTimeout(5000);
  const rawText = await p
    .locator('#app')
    .innerText()
    .catch(() => '');
  const text = rawText.trim();
  const shot = `${OUT}/${route.replaceAll('/', '_')}-${MODE}.png`;
  await p.screenshot({ path: shot }).catch(() => {});
  results[route] = {
    textLen: text.length,
    errs,
    httpErrs,
    shot,
  };
  p.off('console', onConsole);
  p.off('pageerror', onPageError);
  p.off('response', onResponse);
}

console.log(
  JSON.stringify(
    {
      mode: MODE,
      totalErrs: Object.values(results).reduce((s, r) => s + r.errs.length, 0),
      totalHttpErrs: Object.values(results).reduce(
        (s, r) => s + r.httpErrs.length,
        0,
      ),
      pages: results,
    },
    null,
    2,
  ),
);
await browser.close();
