import { readdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { execSync } from 'node:child_process';

const files = execSync(
  'git ls-files "apps/web-antd/src/**/*.vue" "apps/web-antd/src/**/*.ts"',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter(Boolean);

function collectUsedSlots(sources) {
  const used = new Set();
  for (const src of sources) {
    for (const m of src.matchAll(/<template\s+#([\w$-]+)/g)) used.add(m[1]);
    for (const m of src.matchAll(/<template\s+v-slot:([\w$-]+)/g))
      used.add(m[1]);
    for (const m of src.matchAll(/#([\w$-]+)\s*=\s*"\{/g)) used.add(m[1]);
  }
  return used;
}

for (const file of files) {
  let s;
  try {
    s = readFileSync(file, 'utf8');
  } catch {
    continue;
  }

  const stripped = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const declared = new Set();
  for (const m of stripped.matchAll(/slots:\s*\{([^}]*)\}/g)) {
    for (const p of m[1].matchAll(/(?:default|[\w$]+)\s*:\s*['"]([\w$-]+)['"]/g)) {
      declared.add(p[1]);
    }
  }
  if (declared.size === 0) continue;

  let sources = [s];
  if (file.endsWith('.ts')) {
    const dir = dirname(file);
    sources = [];
    for (const entry of readdirSync(dir)) {
      if (!entry.endsWith('.vue')) continue;
      try {
        sources.push(readFileSync(`${dir}/${entry}`, 'utf8'));
      } catch {
        /* ignore */
      }
    }
  }

  const used = collectUsedSlots(sources);
  const missing = [...declared].filter((name) => !used.has(name));
  if (missing.length > 0) {
    console.log(
      `${file.replace('apps/web-antd/src/', '')} -> 缺插槽: ${missing.join(', ')}`,
    );
  }
}
