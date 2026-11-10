import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { height: 900, width: 1440 } });
await page.goto('http://localhost:5666/auth/login', {
  timeout: 60_000,
  waitUntil: 'networkidle',
});
await page.waitForTimeout(2000);

console.log('URL:', page.url());
const buttons = await page.locator('button').evaluateAll((els) =>
  els.map((el) => ({
    cls: el.className,
    text: (el.textContent || '').trim().slice(0, 20),
    type: el.getAttribute('type'),
  })),
);
console.log('buttons:', JSON.stringify(buttons, null, 1));
const inputs = await page
  .locator('input')
  .evaluateAll((els) =>
    els.map((el) => ({
      name: el.name,
      placeholder: el.placeholder,
      type: el.type,
    })),
  );
console.log('inputs:', JSON.stringify(inputs, null, 1));
await browser.close();
