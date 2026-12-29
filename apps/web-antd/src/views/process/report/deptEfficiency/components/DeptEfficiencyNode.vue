<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

// oxlint-disable-next-line import/no-duplicates, import/consistent-type-specifier-style
import type {
  EfficiencyRangeParams,
  SubDeptEfficiencyItem,
} from '#/api/flow/efficiency';

import { computed, ref, watch } from 'vue';

import { echarts, EchartsUI, useEcharts } from '@vben/plugins/echarts';

// oxlint-disable-next-line import/no-duplicates
import { getDeptEfficiencyNode } from '#/api/flow/efficiency';

import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

defineOptions({ name: 'DeptEfficiencyNode' });

const props = defineProps<{
  dateRange: EfficiencyRangeParams;
  deptId: string;
  filterDeptIds?: string[];
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts, resize } = useEcharts(chartRef);
const { isDark, theme } = useProcessReportTheme();

const apiData = ref<SubDeptEfficiencyItem[]>([]);
const companyAvgDuration = ref(0);
let requestId = 0;

const filteredData = computed(() => {
  const filterDeptIds = props.filterDeptIds || [];
  if (filterDeptIds.length === 0) {
    return apiData.value;
  }
  return apiData.value.filter((item) => filterDeptIds.includes(item.subDeptId));
});

const hasValidData = computed(() => filteredData.value.length > 0);

function msToHours(ms: null | number | undefined): number {
  if (ms === null || ms === undefined) return 0;
  return Number((ms / (1000 * 60 * 60)).toFixed(2));
}

const chartData = computed(() => {
  const categories: string[] = [];
  const nodeCount: number[] = [];
  const avgHandleTime: number[] = [];

  filteredData.value.forEach((item) => {
    categories.push(item.subDeptName);
    nodeCount.push(item.nodeCount ?? 0);
    avgHandleTime.push(msToHours(item.avgDuration));
  });

  return { categories, nodeCount, avgHandleTime };
});

async function fetchData() {
  if (!props.deptId) return;
  const currentRequestId = ++requestId;
  apiData.value = [];
  companyAvgDuration.value = 0;

  try {
    const result = await getDeptEfficiencyNode({
      deptId: props.deptId,
      ...props.dateRange,
    });
    if (currentRequestId !== requestId) return;

    apiData.value = result?.subDeptStats || [];
    companyAvgDuration.value = result?.companyAvgDuration || 0;
  } catch (error) {
    if (currentRequestId !== requestId) return;
    apiData.value = [];
    companyAvgDuration.value = 0;
    console.error('fetch dept efficiency node failed:', error);
  }
}

async function initChart() {
  if (!hasValidData.value) return;

  const { categories, nodeCount, avgHandleTime } = chartData.value;

  await renderEcharts({
    tooltip: {
      trigger: 'axis',
      appendToBody: true,
      confine: false,
      axisPointer: {
        type: 'cross',
        crossStyle: {
          color: theme.value.textMuted,
        },
      },
      backgroundColor: theme.value.tooltipBg,
      borderColor: theme.value.border,
      borderWidth: 1,
      textStyle: {
        color: theme.value.textPrimary,
      },
      extraCssText: 'z-index: 9999;',
    },
    legend: {
      data: ['办理节点数', '节点平均时长'],
      textStyle: {
        color: theme.value.textSecondary,
        fontSize: 11,
      },
      top: 0,
      itemGap: 12,
      itemWidth: 16,
      itemHeight: 10,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10px',
      top: '68px',
      containLabel: true,
    },
    xAxis: [
      {
        type: 'category',
        data: categories,
        axisPointer: {
          type: 'shadow',
        },
        axisLine: {
          lineStyle: {
            color: theme.value.border,
          },
        },
        axisLabel: {
          color: theme.value.textSecondary,
          fontSize: 9,
          interval: 0,
          rotate: 30,
        },
        axisTick: {
          lineStyle: {
            color: theme.value.border,
          },
        },
      },
    ],
    yAxis: [
      {
        type: 'value',
        name: '节点数',
        min: 0,
        nameTextStyle: {
          color: theme.value.textSecondary,
          fontSize: 10,
        },
        axisLine: {
          show: true,
          lineStyle: {
            color: theme.value.border,
          },
        },
        axisLabel: {
          color: theme.value.textSecondary,
        },
        splitLine: {
          lineStyle: {
            color: theme.value.splitLine,
            type: 'dashed',
          },
        },
      },
      {
        type: 'value',
        name: '时长(小时)',
        min: 0,
        nameTextStyle: {
          color: theme.value.textSecondary,
          fontSize: 10,
        },
        axisLine: {
          show: true,
          lineStyle: {
            color: theme.value.border,
          },
        },
        axisLabel: {
          color: theme.value.textSecondary,
        },
        splitLine: {
          show: false,
        },
      },
    ],
    series: [
      {
        name: '办理节点数',
        type: 'bar',
        barWidth: '35%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: theme.value.primary },
            { offset: 1, color: theme.value.primarySoft },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: nodeCount,
      },
      {
        name: '节点平均时长',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: {
          color: theme.value.warning,
          width: 2,
        },
        itemStyle: {
          color: theme.value.warning,
          borderColor: theme.value.cardBg,
          borderWidth: 2,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: toAlpha(theme.value.warning, 0.2) },
            { offset: 1, color: toAlpha(theme.value.warning, 0.02) },
          ]),
        },
        data: avgHandleTime,
      },
    ],
  });

  setTimeout(() => {
    resize();
  }, 200);
}

watch(
  () => [props.deptId, props.dateRange] as const,
  async () => {
    await fetchData();
    await initChart();
  },
  { deep: true, immediate: true },
);

watch(isDark, async () => {
  await initChart();
});

watch(
  () => props.filterDeptIds,
  async () => {
    await initChart();
  },
  { deep: true },
);

watch(
  hasValidData,
  async (value) => {
    if (!value) return;
    await initChart();
  },
  { flush: 'post' },
);
</script>

<template>
  <div class="dept-efficiency-node flex h-full min-h-0 w-full flex-col">
    <EchartsUI
      v-show="hasValidData"
      ref="chartRef"
      class="chart-content min-h-0 w-full flex-1"
    />
    <div
      v-show="hasValidData"
      class="chart-footer mt-[8px] flex shrink-0 justify-start gap-[16px] border-t border-border pt-[8px] dark:border-border"
    >
      <div class="footer-item flex items-center gap-[6px]">
        <span class="dot h-[8px] w-[8px] rounded-full bg-warning"></span>
        <span class="label text-[12px] text-muted-foreground">公司平均耗时</span>
        <span
          class="value text-[14px] font-medium text-foreground dark:text-[#e5e5e5]"
          >{{ msToHours(companyAvgDuration) }}h</span>
      </div>
    </div>
    <div
      v-show="!hasValidData"
      class="no-data flex flex-1 items-center justify-center text-[14px] text-muted-foreground"
    >
      暂无数据
    </div>
  </div>
</template>
