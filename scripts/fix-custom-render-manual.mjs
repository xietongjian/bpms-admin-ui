import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = 'apps/web-antd/src/';

/** 每个文件：将 customRender 代码块替换为指定的新属性文本 */
const JOBS = [
  {
    file: 'views/base/apiInfo/apiInfo.data.ts',
    replacement: `    formatter: ({ cellValue }) => cellValue || '-',`,
  },
  {
    file: 'views/base/apiInfo/components/ApiDocContainer.vue',
    replacement: `    formatter: ({ cellValue }) => (cellValue === true ? '是' : '否'),`,
  },
  {
    file: 'views/base/apiTesting/apiInfo.data.ts',
    replacement: `    formatter: ({ row }) => (~~row.status === 1 ? 'GET' : 'POST'),`,
  },
  {
    file: 'views/bpm/businessFlowModelinfo/businessFlowModelinfo.data.ts',
    replacement: `    formatter: ({ cellValue }) =>
      ({ 2: '待发布', 3: '已发布', 4: '停用' })[~~cellValue] || '草稿',`,
    all: true,
  },
  {
    file: 'views/flowable/bpmn/modelInfo/modelInfo.data.ts',
    replacement: `    formatter: ({ row }) => row.statusName || '-',`,
  },
  {
    file: 'views/flowable/cmmn/modelInfo/modelInfo.data.ts',
    replacement: `    formatter: ({ row }) => row.statusName || '-',`,
  },
  {
    file: 'views/flowoperation/processModel/modelInfo.data.ts',
    replacement: `    formatter: ({ row }) => row.statusName || '-',`,
  },
  {
    file: 'views/form/components/modelInfo.data.ts',
    replacement: `    formatter: ({ row }) => row.statusName || '-',`,
  },
  {
    file: 'views/privilege/group/components/setDataAcl.data.ts',
    replacement: `    formatter: ({ row }) => (~~row.sourceType === 1 ? '公司' : '部门'),`,
  },
  {
    file: 'views/org/role/role.data.ts',
    replacement: `    formatter: ({ row }) => \`${'${row.name}'} - [${'${row.code}'}]\`,`,
    skipFirst: true, // 第一处是 slots: { customRender: 'action' }，另有处理
  },
];

function replaceBlock(source, indent, replacement) {
  const start = source.indexOf('customRender:');
  if (start === -1) return null;
  const lineStart = source.lastIndexOf('\n', start) + 1;
  const arrow = source.indexOf('=>', start);
  const braceStart = source.indexOf('{', arrow === -1 ? start : arrow);
  let depth = 0;
  let i = braceStart;
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  let end = i + 1;
  while (source[end] === ' ' || source[end] === '\n' || source[end] === '\r')
    end++;
  if (source[end] === ',') end++;
  const before = source.slice(0, lineStart);
  const after = source.slice(end);
  return before + replacement + '\n' + after;
}

for (const job of JOBS) {
  const path = ROOT + job.file;
  let source = readFileSync(path, 'utf8');

  if (job.skipFirst) {
    // 先把 slots: { customRender: 'action' } 修正为 slots: { default: 'action' }
    source = source.replace(
      /slots:\s*\{\s*customRender:\s*'([\w-]+)'\s*\}/g,
      "slots: { default: '$1' }",
    );
  }

  const indentMatch = source.match(/\n(\s*)customRender:/);
  const indent = indentMatch ? indentMatch[1] : '    ';

  let result = source;
  let count = 0;
  while (result.includes('customRender:')) {
    const next = replaceBlock(result, indent, job.replacement);
    if (!next) break;
    result = next;
    count++;
    if (!job.all) break;
  }
  if (count === 0) {
    console.log('skip (no customRender):', job.file);
    continue;
  }
  writeFileSync(path, result, 'utf8');
  console.log('patched:', job.file, 'count=' + count);
}
