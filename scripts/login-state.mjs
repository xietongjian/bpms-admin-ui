/**
 * 通过 API 登录（滑块用后端返回的 gapX 自动求解），生成可靠的 storageState。
 * 用法: node scripts/login-state.mjs [输出文件] [user] [password]
 */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5666';
const OUT = process.argv[2] || 'upgrade-logs/storage-state.json';
const USER = process.argv[3] || 'admin';
const PASS = process.argv[4] || process.env.TEST_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!PASS) {
  console.error('请提供密码: node scripts/login-state.mjs <out> <user> <password>');
  process.exit(1);
}

// 1. API 登录拿 token
const gen = await (await fetch(`${BASE}/dragon-api/flow/verify/generate`)).json();
const captcha = { captchaId: gen.data.id, position: gen.data.gapX };
await fetch(`${BASE}/dragon-api/flow/verify/check`, {
  body: JSON.stringify(captcha),
  headers: { 'Content-Type': 'application/json' },
  method: 'POST',
});
const loginRes = await (
  await fetch(`${BASE}/dragon-api/login`, {
    body: JSON.stringify({
      captchaId: captcha.captchaId,
      password: PASS,
      position: captcha.position,
      username: USER,
    }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })
).json();
if (!loginRes.success) throw new Error(`API 登录失败: ${JSON.stringify(loginRes)}`);
const token = loginRes.data;
console.log('API 登录成功, token 长度:', token.length);

// 2. 用浏览器走完整登录流程（滑块由 gapX 驱动），确保 localStorage/cookie 完整
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { height: 900, width: 1440 } });
const page = await ctx.newPage();
let pageGapX = null;
page.on('response', async (r) => {
  if (r.url().includes('/verify/generate')) {
    try {
      const j = await r.json();
      if (j?.data?.gapX !== undefined) pageGapX = j.data.gapX;
    } catch {}
  }
});
await page.goto(`${BASE}/auth/login`, { waitUntil: 'networkidle' });
await page.fill('input[name=username]', USER);
await page.fill('input[type=password]', PASS);
await page.locator('button').filter({ hasText: /^登录$/ }).first().click();
await sleep(2500);
const block = page.locator('.verify-move-block').first();
const box = await block.boundingBox();
if (box && pageGapX !== null) {
  const width = await page.locator('.verify-img-panel').first()
    .evaluate((el) => el.getBoundingClientRect().width).catch(() => 310);
  const distance = pageGapX * (width / 310);
  const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(sx + (distance * i) / 12, sy);
    await sleep(25);
  }
  await page.mouse.up();
}
await sleep(4000);
console.log('登录后 URL:', page.url());

// 3. 注入 API token 到 localStorage（覆盖浏览器可能拿到的旧 token）
const state = await ctx.storageState();
for (const origin of state.origins || []) {
  for (const item of origin.localStorage || []) {
    if (item.name.includes('core-access')) {
      const obj = JSON.parse(item.value);
      if (obj.accessToken) obj.accessToken = token;
      if (obj.access_token) obj.access_token = token;
      item.value = JSON.stringify(obj);
    }
  }
}
for (const c of state.cookies || []) {
  if (c.name === 'flowtoken') c.value = token;
}
writeFileSync(OUT, JSON.stringify(state), 'utf8');
console.log('已保存 storageState:', OUT);
await browser.close();
