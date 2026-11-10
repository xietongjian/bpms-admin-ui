import { readFileSync, writeFileSync } from 'node:fs';

const LOG = process.argv[2] || 'upgrade-logs/typecheck-r14.log';
const DRY = process.argv.includes('--dry');

const text = readFileSync(LOG, 'utf8');
const lines = text.split(/\r?\n/);

const byFile = new Map();

for (const line of lines) {
  const m = line.match(
    /^(src\/[^(]+)\((\d+),(\d+)\): error (TS6133|TS6192|TS6198): (.*)$/,
  );
  if (!m) continue;
  const [, file, lineNo, col, code, msg] = m;
  const nameMatch = msg.match(/'([^']+)' is declared but its value is never read/);
  const entry = byFile.get(file) || [];
  entry.push({ code, col: Number(col), line: Number(lineNo), name: nameMatch?.[1] });
  byFile.set(file, entry);
}

let filesChanged = 0;
let removedNames = 0;
let removedBlocks = 0;

for (const [rel, diags] of byFile) {
  const abs = `apps/web-antd/${rel}`;
  let content;
  try {
    content = readFileSync(abs, 'utf8');
  } catch {
    continue;
  }
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const arr = content.split(/\r?\n/);

  const blocks = [];
  for (let i = 0; i < arr.length; i++) {
    if (/^\s*import\b/.test(arr[i])) {
      let end = i;
      const isComplete = (s) =>
        /from\s+['"][^'"]+['"]\s*;?\s*(\/\/.*)?$/.test(s) ||
        /^\s*import\s+['"][^'"]+['"]\s*;?\s*$/.test(s);
      let guard = 0;
      while (end < arr.length && !isComplete(arr[end]) && guard < 40) {
        end++;
        guard++;
      }
      if (end < arr.length && isComplete(arr[end])) {
        blocks.push({ end, start: i });
        i = end;
      }
    }
  }

  const findBlock = (ln) => blocks.find((b) => ln >= b.start && ln <= b.end);

  const sorted = [...diags].sort((a, b) => b.line - a.line || b.col - a.col);

  for (const d of sorted) {
    const ln = d.line - 1;
    if (ln < 0 || ln >= arr.length) continue;
    const block = findBlock(ln);
    if (!block) continue;

    if (d.code === 'TS6133' && d.name) {
      const lineText = arr[ln];
      // 仅处理导入语句行或纯说明符行，避免误删函数/变量声明
      const looksLikeSpecifierOnly = /^\s*[\w$,\s{}*]+$/.test(lineText);
      if (!/^\s*import\b/.test(lineText) && !looksLikeSpecifierOnly) continue;
      const idPattern = new RegExp(
        `\\b${d.name.replaceAll(/[$]/g, '\\$&')}\\b`,
      );
      if (!idPattern.test(lineText)) continue;

      const isDefaultOrNamespace =
        /^\s*import\s+(type\s+)?[\w$]+\s+from\s+['"]/.test(lineText) ||
        /^\s*import\s+\*\s+as\s+[\w$]+\s+from\s+['"]/.test(lineText);

      if (isDefaultOrNamespace) {
        arr.splice(ln, 1);
        removedBlocks++;
        continue;
      }

      if (!lineText.includes('{')) {
        continue;
      }

      let newLine = lineText.replace(idPattern, '');
      newLine = newLine
        .replace(/,\s*,/g, ',')
        .replace(/,\s*}/g, ' }')
        .replace(/\{\s*,/g, '{ ');
      if (
        /^\s*\{\s*\}\s*$/.test(newLine) ||
        /^\s*,\s*$/.test(newLine) ||
        newLine.trim() === ''
      ) {
        arr.splice(ln, 1);
      } else {
        arr[ln] = newLine;
      }
      removedNames++;
    } else if (d.code === 'TS6192' || d.code === 'TS6198') {
      arr.splice(block.start, block.end - block.start + 1);
      removedBlocks++;
    }
  }

  const out = arr.join(eol);
  if (out !== content) {
    filesChanged++;
    if (!DRY) writeFileSync(abs, out, 'utf8');
  }
}

console.log(
  `files changed: ${filesChanged}, removed names: ${removedNames}, removed blocks: ${removedBlocks}`,
);
