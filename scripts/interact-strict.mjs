/**
 * 严格交互测试：使用已保存的可靠登录态，逐个页面点击"新建/新增"验证弹窗。
 * 用法: node scripts/interact-strict.mjs [storageState文件]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5666';
const STATE = process.argv[2] || 'upgrade-logs/storage-state-fresh.json';
const OUT = 'upgrade-logs/interact-strict';
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = [
  ['应用管理', '/base/app'], ['人员管理', '/org/personal'], ['部门管理', '/org/dept'],
  ['公司管理', '/org/company'], ['岗位管理', '/org/positionInfo'], ['职级管理', '/org/jobGrade'],
  ['通用角色', '/org/role'], ['账号管理', '/privilege/account'], ['用户组管理', '/privilege/group'],
  ['菜单管理', '/privilege/module'], ['新闻管理', '/portal/cms/news'], ['公告管理', '/portal/cms/notice'],
  ['数据字典', '/base/dictionary'], ['字典分类', '/base/dicType'], ['平台配置', '/base/platformConfig'],
  ['系统变量', '/base/systemConfig'], ['接口管理', '/base/apiInfo'], ['流程监听', '/base/flowListener'],
  ['模板管理', '/flowoperation/processDefinition'], ['表单字段类型', '/base/formFieldType'],
  ['表单组件类型', '/ai/formComponentInfo'], ['智能审批配置', '/flowauth/smartApproveConfig'],
  ['流程分类', '/base/category'], ['区域数据', '/base/area'],
  ['日历维护', '/base/calendarManage/maintain'], ['日历分配', '/base/calendarManage/assign'],
  ['日历类型', '/base/calendarManage/type'], ['外部接口', '/flow/externalApi'],
  ['外部系统', '/flow/externalSystem'], ['外部数据库', '/flow/externalDatabase'],
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { height: 900, width: 1440 } });
const results = [];

for (const [name, path] of targets) {
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !t.includes('route component is invalid') && !t.includes('net::ERR')) {
      errs.push(t.slice(0, 160));
    }
  });
  p.on('pageerror', (e) => errs.push(`[pageerror] ${e.message.slice(0, 160)}`));
  let status = 'no-button';
  try {
    await p.goto(BASE + path, { timeout: 45_000, waitUntil: 'domcontentloaded' });
    await p.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
    await sleep(6000);
    const btn = p.locator('button').filter({ hasText: /新\s*建|新\s*增|添\s*加|导\s*入/ }).first();
    if ((await btn.count()) === 0) {
      status = 'no-button';
    } else {
      await btn.click({ timeout: 5000 });
      await sleep(1500);
      const dialog = p.locator('.ant-modal, [role="dialog"], .ant-drawer').first();
      status = (await dialog.isVisible().catch(() => false)) ? 'ok' : 'no-dialog';
      await p.screenshot({ path: `${OUT}/${path.replaceAll('/', '_')}.png` }).catch(() => {});
      await p.keyboard.press('Escape');
    }
  } catch (e) {
    status = `error: ${String(e).slice(0, 80)}`;
  }
  results.push({ name, path, status, errors: [...new Set(errs)].slice(0, 3) });
  console.log(`${status.padEnd(12)} ${path} (${name}) ${errs.length ? 'ERR=' + errs[0].slice(0, 60) : ''}`);
  await p.close();
}
writeFileSync('upgrade-logs/interact-strict-result.json', JSON.stringify(results, null, 2), 'utf8');
const bad = results.filter((r) => r.status !== 'ok' || r.errors.length);
console.log(`\n总计 ${results.length}, 异常 ${bad.length}`);
await browser.close();
