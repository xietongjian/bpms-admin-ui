import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync(
  'git ls-files "apps/web-antd/src/**/*.vue"',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter((f) => f && existsSync(f));

const GLOBAL_TAGS = new Set([
  'Component',
  'KeepAlive',
  'RouterLink',
  'RouterView',
  'Suspense',
  'Teleport',
  'Transition',
  'TransitionGroup',
]);

const results = [];

for (const file of files) {
  const s = readFileSync(file, 'utf8');
  const templateMatch = s.match(/<template>([\s\S]*)<\/template>/);
  if (!templateMatch) continue;
  const template = templateMatch[1].replace(/<!--[\s\S]*?-->/g, '');

  const tags = new Set();
  for (const m of template.matchAll(/<([A-Z][\w]*)[\s/>]/g)) {
    const tag = m[1];
    if (!GLOBAL_TAGS.has(tag)) tags.add(tag);
  }
  if (tags.size === 0) continue;

  const scriptMatch = s.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  const script = scriptMatch ? scriptMatch[1] : '';

  const missing = [...tags].filter((tag) => {
    const re = new RegExp(`\\b${tag}\\b`);
    return !re.test(script);
  });

  if (missing.length > 0) {
    results.push({ file, missing: missing.join(',') });
  }
}

for (const r of results) {
  console.log(r.file.replace('apps/web-antd/src/', '') + ' -> ' + r.missing);
}
console.log('total files with suspicious tags:', results.length);
