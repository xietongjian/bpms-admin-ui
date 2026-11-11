import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync(
  'git ls-files "apps/web-antd/src/**/*.vue" "apps/web-antd/src/**/*.ts"',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter(Boolean);

const adapter = readFileSync(
  'apps/web-antd/src/adapter/form.ts',
  'utf8',
);
const componentIndex = readFileSync(
  'apps/web-antd/src/adapter/component/index.ts',
  'utf8',
);

const known = new Set();
for (const m of componentIndex.matchAll(/^\s{2,6}([A-Z][\w]+)\s*:/gm)) {
  known.add(m[1]);
}

const used = new Map();
for (const file of files) {
  if (file.includes('/adapter/') || file.includes('/demo/')) continue;
  let s;
  try {
    s = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  for (const m of s.matchAll(/component:\s*'([\w$]+)'/g)) {
    const name = m[1];
    if (!used.has(name)) used.set(name, new Set());
    used.get(name).add(file.replace('apps/web-antd/src/', ''));
  }
}

for (const [name, places] of [...used.entries()].sort()) {
  if (!known.has(name)) {
    console.log(
      `未注册组件: ${name}  (${[...places].slice(0, 3).join(', ')}${places.size > 3 ? '...' : ''})`,
    );
  }
}

console.log('adapter components:', known.size, 'used:', used.size);
