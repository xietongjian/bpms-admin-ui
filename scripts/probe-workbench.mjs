import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { height: 900, width: 1440 } });

// 直接注入登录态：先走接口登录
const BASE = 'http://localhost:5666';
const gen = await (
  await fetch(`${BASE}/dragon-api/flow/verify/generate`)
).json();
const cap = { captchaId: gen.data.id, position: gen.data.gapX };
await fetch(`${BASE}/dragon-api/flow/verify/check`, {
  body: JSON.stringify(cap),
  headers: { 'Content-Type': 'application/json' },
  method: 'POST',
});
const loginRes = await (
  await fetch(`${BASE}/dragon-api/login`, {
    body: JSON.stringify({
      captchaId: cap.captchaId,
      password: process.env.TEST_PASSWORD,
      position: cap.position,
      username: process.env.TEST_USER,
    }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })
).json();
console.log('login:', JSON.stringify(loginRes).slice(0, 200));
const token = loginRes.data;

await page.goto(`${BASE}/auth/login`, {
  timeout: 60_000,
  waitUntil: 'networkidle',
});

// 写入 access store 所需的 localStorage
const accessKey = 'vben-web-antd-5.7.0-dev-core-access';
await page.evaluate(
  ([k, t]) => {
    const raw = localStorage.getItem(k);
    const value = raw ? JSON.parse(raw) : {};
    value.accessToken = t;
    localStorage.setItem(k, JSON.stringify(value));
  },
  [accessKey, token],
);

await page.goto(`${BASE}/dashboard/workbench`, {
  timeout: 60_000,
  waitUntil: 'networkidle',
});
await page.waitForTimeout(3000);
console.log('URL:', page.url());
console.log('body length:', (await page.locator('body').innerText()).length);

// 读取菜单接口
const menus = await page.evaluate(async () => {
  const res = await fetch('/dragon-admin-api/flow/main/getMenus', {
    credentials: 'include',
  });
  return { status: res.status, text: (await res.text()).slice(0, 500) };
});
console.log('menus probe:', JSON.stringify(menus));

await page.screenshot({ path: 'upgrade-logs/shot-workbench.png' });
await browser.close();
