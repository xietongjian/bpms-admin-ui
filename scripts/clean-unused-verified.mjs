import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = 'apps/web-antd/src/';

/** 由 vue-tsc TS6133 确认未被使用的导入，按文件精确移除 */
const JOBS = [
  {
    file: 'components/selector/flow-model-selector/selector.data.ts',
    names: ['h', 'VxeGridProps'],
  },
  { file: 'components/selector/org-selector/selector.data.ts', names: ['h', 'Tag'] },
  { file: 'components/selector/personal-selector/selector.data.ts', names: ['h'] },
  { file: 'views/base/apiInfo/apiInfo.data.ts', names: ['h', 'Tag'] },
  { file: 'views/base/apiInfo/components/ApiDocContainer.vue', names: ['h'] },
  { file: 'views/base/apiTesting/apiInfo.data.ts', names: ['h', 'Tag'] },
  {
    file: 'views/bpm/businessFlowModelinfo/businessFlowModelinfo.data.ts',
    names: ['h', 'Tag'],
  },
  { file: 'views/flowable/bpmn/modelInfo/modelInfo.data.ts', names: ['h', 'Tag'] },
  { file: 'views/flowable/cmmn/modelInfo/modelInfo.data.ts', names: ['h', 'Tag'] },
  { file: 'views/flowoperation/processModel/modelInfo.data.ts', names: ['h', 'Tag'] },
  { file: 'views/form/components/modelInfo.data.ts', names: ['h', 'Tag'] },
];

function removeName(source, name) {
  let out = source;
  // 处理 import { a, b } from '...'
  out = out.replace(
    /import\s+(type\s+)?\{([^}]*)\}\s+from\s+(['"][^'"]+['"]);?/g,
    (full, typePrefix, inner, from) => {
      const parts = inner
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const kept = parts.filter((part) => {
        const alias = part.split(/\s+as\s+/)[0].trim();
        return alias !== name;
      });
      if (kept.length === parts.length) return full;
      if (kept.length === 0) return '';
      return `import ${typePrefix ?? ''}{ ${kept.join(', ')} } from ${from};`;
    },
  );
  return out;
}

for (const job of JOBS) {
  const path = ROOT + job.file;
  let source = readFileSync(path, 'utf8');
  const before = source;
  for (const name of job.names) {
    source = removeName(source, name);
  }
  if (source !== before) {
    writeFileSync(path, source, 'utf8');
    console.log('cleaned:', job.file);
  } else {
    console.log('unchanged:', job.file);
  }
}
