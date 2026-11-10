import { readFileSync, writeFileSync } from 'node:fs';

const files = [
  'apps/web-antd/src/views/base/calendarManage/maintain/index.vue',
  'apps/web-antd/src/views/flow/externalAi/externalAiDesc/index.vue',
  'apps/web-antd/src/views/flow/externalAi/externalAiNode/index.vue',
  'apps/web-antd/src/views/flow/externalAi/externalAiType/index.vue',
  'apps/web-antd/src/views/flow/externalDatabase/index.vue',
  'apps/web-antd/src/views/flow/externalSystem/index.vue',
];

for (const file of files) {
  let s = readFileSync(file, 'utf8');
  if (/import[^\n]*VbenTableAction/.test(s)) {
    console.log('skip', file);
    continue;
  }
  const lines = s.split('\n');
  let insertAt = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\b/.test(lines[i])) {
      // 找到 import 语句结束行
      let end = i;
      while (end < lines.length && !/from\s+['"][^'"]+['"]\s*;?\s*$/.test(lines[end])) end++;
      insertAt = end;
      i = end;
    }
  }
  if (insertAt === -1) {
    console.log('no import found', file);
    continue;
  }
  lines.splice(insertAt + 1, 0, "import { VbenTableAction } from '#/adapter/vxe-table';");
  writeFileSync(file, lines.join('\n'), 'utf8');
  console.log('patched', file);
}
