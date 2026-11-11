import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const REF = 'D:/workspace/xtj/bpm/app-ui/app-ui-admin/src/views';
const NEW = 'D:/workspace/xtj/bpms-admin-ui/apps/web-antd/src/views';

function walk(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      out.push(...walk(full, base));
    } else if (/\.(vue|tsx?)$/.test(entry)) {
      out.push(relative(base, full).replaceAll('\\', '/'));
    }
  }
  return out;
}

const refFiles = new Set(walk(REF));
const newFiles = new Set(walk(NEW));

const missing = [...refFiles].filter((f) => !newFiles.has(f));
const missingByDir = new Map();

for (const file of missing) {
  const dir = file.split('/').slice(0, 2).join('/');
  missingByDir.set(dir, (missingByDir.get(dir) || 0) + 1);
}

console.log('缺失文件总数:', missing.length);
for (const [dir, count] of [...missingByDir.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)) {
  console.log(`${String(count).padStart(3)}  ${dir}`);
}

console.log('\n重点目录明细（<=15 个文件的目录）：');
for (const [dir, count] of [...missingByDir.entries()].sort((a, b) => b[1] - a[1])) {
  if (count > 15) continue;
  console.log(`\n== ${dir} (${count}) ==`);
  for (const file of missing.filter((f) => f.startsWith(dir + '/')).slice(0, 20)) {
    console.log('  ' + file);
  }
}
