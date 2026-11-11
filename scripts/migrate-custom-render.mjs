import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const DRY = process.argv.includes('--dry');

const files = execSync(
  'git ls-files "apps/web-antd/src/**/*.ts" "apps/web-antd/src/**/*.vue"',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter((f) => f && !f.includes('/demo/'));

let changedFiles = 0;
let changedColumns = 0;

for (const file of files) {
  let source;
  try {
    source = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (!source.includes('customRender')) continue;

  // 去掉注释后再判断，避免处理注释里的 customRender
  const strippedComments = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  if (!strippedComments.includes('customRender')) continue;

  let output = '';
  let index = 0;
  let count = 0;
  while (true) {
    const start = source.indexOf('customRender:', index);
    if (start === -1) {
      output += source.slice(index);
      break;
    }
    // 跳过注释中的出现
    const lineStart = source.lastIndexOf('\n', start) + 1;
    const linePrefix = source.slice(lineStart, start);
    const currentLine = source.slice(lineStart, source.indexOf('\n', start));
    if (
      linePrefix.includes('slots') ||
      /customRender:\s*['\x22]/.test(currentLine) ||
      linePrefix.trim().startsWith('//') ||
      linePrefix.trim().startsWith('*')
    ) {
      output += source.slice(index, start + 'customRender:'.length);
      index = start + 'customRender:'.length;
      continue;
    }

    // 找到函数体结束位置
    const arrowIndex = source.indexOf('=>', start);
    const braceStart = source.indexOf('{', arrowIndex === -1 ? start : arrowIndex);
    if (braceStart === -1) {
      output += source.slice(index, start + 'customRender:'.length);
      index = start + 'customRender:'.length;
      continue;
    }
    let depth = 0;
    let i = braceStart;
    for (; i < source.length; i++) {
      if (source[i] === '{') depth++;
      else if (source[i] === '}') {
        depth--;
        if (depth === 0) break;
      }
    }
    if (depth !== 0) {
      output += source.slice(index, start + 'customRender:'.length);
      index = start + 'customRender:'.length;
      continue;
    }
    const fnText = source.slice(start + 'customRender:'.length, i + 1).trim();
    // 紧随其后的逗号
    let after = i + 1;
    while (source[after] === ' ' || source[after] === '\n') after++;
    if (source[after] === ',') after++;

    const indentMatch = source.slice(lineStart, start).match(/^\s*/);
    const indent = indentMatch ? indentMatch[0] : '    ';

    output += source.slice(index, lineStart);
    output += `${indent}cellRender: { name: 'CellCustom' },\n`;
    output += `${indent}params: {\n${indent}  render: ${fnText},\n${indent}},\n`;
    index = after;
    count++;
  }

  if (count > 0) {
    changedFiles++;
    changedColumns += count;
    if (!DRY) writeFileSync(file, output, 'utf8');
    console.log(`${file.replace('apps/web-antd/src/', '')} -> ${count}`);
  }
}

console.log(`files: ${changedFiles}, columns: ${changedColumns}`);
