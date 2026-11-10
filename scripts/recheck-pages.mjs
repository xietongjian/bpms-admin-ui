import { mkdirSync, writeFileSync } from 'node:fs';

import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:5666';
const OUT = 'upgrade-logs/pages2';
mkdirSync(OUT, { recursive: true });

const targets = [
  ['流程报表统计', '/report/processInstanceCount'],
  ['我的已办', '/process/haveDown'],
  ['集成企业微信', '/sys/integration'],
  ['通用角色人员', '/flowsetting/rolePersonal'],
  ['系统配置', '/base/systemConfig/customConfig'],
  ['职级分类', '/org/jobGradeType'],
  ['接口管理', '/base/apiInfo'],
  ['流程魔方', '/form/biz/modelInfo'],
  ['公告分类', '/portal/cms/noticeCategory'],
  ['表单字段类型', '/base/formFieldType'],
  ['业务建模', '/bpm/businessFlow'],
  ['制度管理', '/institution/institutionManagement'],
  ['表单统计', '/report/formCount'],
  ['代码生成', '/demo/coding'],
  ['日历维护', '/base/calendarManage/maintain'],
];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({
  storageState: 'upgrade-logs/storage-state.json',
  viewport: { height: 900, width: 1440 },
});

const results = [];
for (const [name, path] of targets) {
  const page = await context.newPage();
  const errs = [];
  page.on('console', (m) => {
    if (
      m.type() === 'error' &&
      !m.text().includes('route component is invalid')
    ) {
      errs.push(m.text().slice(0, 200));
    }
  });
  page.on('pageerror', (e) =>
    errs.push(`[pageerror] ${e.message}`.slice(0, 200)),
  );
  let status = 'ok';
  let textLength = 0;
  try {
    await page.goto(BASE + path, {
      timeout: 45_000,
      waitUntil: 'domcontentloaded',
    });
    await page
      .waitForLoadState('networkidle', { timeout: 20_000 })
      .catch(() => {});
    await page.waitForTimeout(1500);
    const text = await page
      .locator('#app')
      .innerText()
      .catch(() => '');
    textLength = text.trim().length;
    if (textLength < 60) status = 'blank';
  } catch (e) {
    status = `nav-error: ${String(e).slice(0, 60)}`;
  }
  const safe = path.replaceAll('/', '_');
  const shot = `${OUT}/${safe}.png`;
  await page.screenshot({ path: shot }).catch(() => {});
  results.push({
    errors: errs.slice(0, 4),
    name,
    path,
    shot,
    status,
    textLength,
  });
  console.log(
    `${status === 'ok' ? 'OK  ' : 'FAIL'} ${path} text=${textLength} errors=${errs.length}`,
  );
  await page.close();
}

writeFileSync(
  'upgrade-logs/page-recheck.json',
  JSON.stringify(results, null, 2),
  'utf8',
);
await browser.close();
