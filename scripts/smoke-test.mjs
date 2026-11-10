import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://localhost:5666';
const out = process.argv[2] || 'upgrade-logs/shot-login.png';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { height: 900, width: 1440 } });

const logs = [];
page.on('console', (msg) => {
  if (['error', 'warning'].includes(msg.type())) {
    logs.push(`[console:${msg.type()}] ${msg.text()}`);
  }
});
page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`));

await page.goto(base, { timeout: 60_000, waitUntil: 'networkidle' });
await page.waitForTimeout(3000);

console.log('URL:', page.url());
console.log('TITLE:', await page.title());
await page.screenshot({ path: out });
console.log('SHOT:', out);
console.log('--- errors ---');
console.log(logs.slice(0, 30).join('\n') || '(none)');

await browser.close();
