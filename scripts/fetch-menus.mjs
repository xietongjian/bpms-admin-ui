import { writeFileSync } from 'node:fs';

const BASE = 'http://localhost:5666';
const USER = process.env.TEST_USER || 'admin';
const PASS = process.env.TEST_PASSWORD;

async function login() {
  const gen = await (
    await fetch(`${BASE}/dragon-api/flow/verify/generate`)
  ).json();
  const captcha = { captchaId: gen.data.id, position: gen.data.gapX };
  await fetch(`${BASE}/dragon-api/flow/verify/check`, {
    body: JSON.stringify(captcha),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
  const res = await (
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
  if (!res.success) throw new Error(`login failed: ${JSON.stringify(res)}`);
  return res.data;
}

const token = await login();
const res = await fetch(`${BASE}/dragon-api/flow/main/getLoginModules`, {
  headers: { Authorization: `Bearer ${token}` },
});
const body = await res.json();
const list = body?.data || body;
console.log(
  'total menu rows:',
  Array.isArray(list) ? list.length : typeof list,
);
writeFileSync('upgrade-logs/menus.json', JSON.stringify(list, null, 2), 'utf8');

const pages = (Array.isArray(list) ? list : [])
  .filter((m) => m && m.component && m.component !== 'LAYOUT')
  .map((m) => ({
    component: m.component,
    name: m.name,
    path: m.path,
    url: m.url,
    showStatus: m.showStatus,
  }));
console.log('page-like menus:', pages.length);
console.log(JSON.stringify(pages.slice(0, 10), null, 1));

const missing = pages.filter((p) => p.component && p.component.startsWith('/'));
writeFileSync(
  'upgrade-logs/page-menus.json',
  JSON.stringify(pages, null, 2),
  'utf8',
);
console.log('with absolute component:', missing.length);
