import { readFileSync, writeFileSync } from 'node:fs';

const files = [
  'apps/web-antd/src/views/dashboard/analysis/components/VisitAnalysis.vue',
  'apps/web-antd/src/views/dashboard/analysis/components/VisitAnalysisBar.vue',
  'apps/web-antd/src/views/dashboard/analysis/components/SalesProductPie.vue',
  'apps/web-antd/src/views/dashboard/analysis/components/VisitRadar.vue',
  'apps/web-antd/src/views/dashboard/analysis/components/VisitSource.vue',
  'apps/web-antd/src/views/bpm/bpmHome/components/SaleRadar.vue',
];

for (const file of files) {
  let s = readFileSync(file, 'utf8');
  const before = s;

  s = s.replace(
    /<div ref="chartRef" :style="\{ (?:height, width|width, height) \}"><\/div>/g,
    '<EchartsUI ref="chartRef" :height="height" :width="width" />',
  );
  s = s.replace(
    'const chartRef = ref<HTMLDivElement | null>(null);',
    'const chartRef = ref<EchartsUIType>();',
  );
  s = s.replace(
    'const { setOptions } = useEcharts(chartRef as Ref<HTMLDivElement>);',
    'const { renderEcharts } = useEcharts(chartRef);',
  );
  s = s.replace(/\bsetOptions\(/g, 'renderEcharts(');
  s = s.replace("import type { Ref } from 'vue';\n", '');
  s = s.replace("import type { Ref } from 'vue';\r\n", '');

  if (!s.includes('EchartsUIType')) {
    s = s.replace(
      "import { EchartsUI, useEcharts } from '@vben/plugins/echarts';",
      "import { EchartsUI, useEcharts } from '@vben/plugins/echarts';\nimport type { EchartsUIType } from '@vben/plugins/echarts';",
    );
  }

  if (s !== before) {
    writeFileSync(file, s, 'utf8');
    console.log('patched', file);
  } else {
    console.log('unchanged', file);
  }
}
