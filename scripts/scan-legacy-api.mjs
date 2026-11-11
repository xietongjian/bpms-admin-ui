import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync(
  'git ls-files "apps/web-antd/src/**/*.vue" "apps/web-antd/src/**/*.ts"',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter(Boolean);

const PATTERNS = [
  'useModalInner',
  'setModalProps',
  'closeModal',
  'changeLoading',
  'useTable(',
  'registerTable',
  'openModal(',
  'openDrawer(',
  'setDrawerProps',
  'useDrawer(',
  'customRender',
  'PageWrapper',
  'useMessage(',
  'useGo(',
  'useTabs(',
];

for (const file of files) {
  if (file.includes('/demo/')) continue;
  let s;
  try {
    s = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const stripped = s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

  const hits = [];
  const lines = stripped.split('\n');
  lines.forEach((line, index) => {
    for (const pattern of PATTERNS) {
      if (line.includes(pattern)) {
        hits.push(`${index + 1}: ${line.trim().slice(0, 100)}`);
        break;
      }
    }
  });

  if (hits.length > 0) {
    console.log(`\n== ${file.replace('apps/web-antd/src/', '')} ==`);
    for (const hit of hits.slice(0, 6)) console.log('  ' + hit);
  }
}
