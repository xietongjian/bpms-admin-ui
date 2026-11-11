import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const DRY = process.argv.includes('--dry');

const files = execSync(
  'git ls-files "apps/web-antd/src/**/*.vue" "apps/web-antd/src/**/*.ts"',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter(Boolean);

let removed = 0;
let changedFiles = 0;

for (const file of files) {
  if (file.includes('/types/') || file.endsWith('.d.ts')) continue;
  let original;
  try {
    original = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (!/^\s*import\b/m.test(original)) continue;

  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const lines = original.split(/\r?\n/);

  // 收集 import 块
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\b/.test(lines[i])) {
      let end = i;
      const isComplete = (s) =>
        /from\s+['"][^'"]+['"]\s*;?\s*(\/\/.*)?$/.test(s) ||
        /^\s*import\s+['"][^'"]+['"]\s*;?\s*$/.test(s);
      let guard = 0;
      while (end < lines.length && !isComplete(lines[end]) && guard < 40) {
        end++;
        guard++;
      }
      if (end < lines.length && isComplete(lines[end])) {
        blocks.push({ end, start: i });
        i = end;
      }
    }
  }

  // 依次处理，从后往前
  for (const block of [...blocks].reverse()) {
    const blockText = lines.slice(block.start, block.end + 1).join('\n');
    const m = blockText.match(/^(\s*)import\s+(type\s+)?(.+?)\s+from\s+['"]([^'"]+)['"]/s);
    if (!m) continue;
    const [, indent, typePrefix, clause, source] = m;

    // 只处理命名导入（含花括号）
    const braces = clause.match(/\{([\s\S]*)\}/);
    if (!braces) continue;
    const prefix = clause.slice(0, braces.index).trim().replace(/,$/, '').trim();
    const specifiers = braces[1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const parts = s.split(/\s+as\s+/);
        return { alias: (parts[1] || parts[0]).trim(), raw: s };
      });

    // 统计文件其余部分使用次数（兼容 $ 开头的标识符）
    const remainder = lines.filter((_, idx) => idx < block.start || idx > block.end).join('\n');
    const kept = specifiers.filter((spec) => {
      const escaped = spec.alias.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`);
      return re.test(remainder);
    });
    if (kept.length === specifiers.length) continue;

    removed += specifiers.length - kept.length;
    if (kept.length === 0 && !prefix) {
      lines.splice(block.start, block.end - block.start + 1);
    } else {
      const newClause =
        (prefix ? prefix + ', ' : '') +
        '{ ' +
        kept.map((k) => k.raw).join(', ') +
        ' }';
      const newLine = `${indent}import ${typePrefix ?? ''}${newClause} from '${source}';`;
      lines.splice(block.start, block.end - block.start + 1, newLine);
    }
  }

  const out = lines.join(eol);
  if (out !== original) {
    changedFiles++;
    if (!DRY) writeFileSync(file, out, 'utf8');
  }
}

console.log(`changed files: ${changedFiles}, removed specifiers: ${removed}`);
