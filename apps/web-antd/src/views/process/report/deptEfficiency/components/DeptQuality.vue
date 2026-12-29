<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type {
  DeptProcessAnalysisItem,
  EfficiencyRangeParams,
} from '#/api/flow/efficiency';

import { computed, ref, watch } from 'vue';

import { echarts, EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { getDeptProcessAnalysis } from '#/api/flow/efficiency';

import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

defineOptions({ name: 'DeptQuality' });

const props = defineProps<{
  dateRange: EfficiencyRangeParams;
  deptId: string;
  filterDeptIds?: string[];
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts, resize } = useEcharts(chartRef);
const { isDark, theme } = useProcessReportTheme();

const apiData = ref<DeptProcessAnalysisItem[]>([]);
let requestId = 0;

const filteredData = computed(() => {
  const filterDeptIds = props.filterDeptIds || [];
  if (filterDeptIds.length === 0) {
    return apiData.value;
  }
  return apiData.value.filter((item) => filterDeptIds.includes(item.topDeptId));
});

const hasValidData = computed(() => filteredData.value.length > 0);

const chartData = computed(() => {
  const categories: string[] = [];
  const processCount: number[] = [];
  const rejectCount: number[] = [];

  filteredData.value.forEach((item) => {
    categories.push(item.topDeptName);
    processCount.push(item.procCount ?? 0);
    rejectCount.push(item.rejectCount ?? 0);
  });

  return { categories, processCount, rejectCount };
});

async function fetchData() {
  if (!props.deptId) return;
  const currentRequestId = ++requestId;
  apiData.value = [];

  try {
    const result = await getDeptProcessAnalysis({
      deptId: props.deptId,
      ...props.dateRange,
    });
    if (currentRequestId !== requestId) return;
    apiData.value = result?.deptStats || [];
  } catch (error) {
    if (currentRequestId !== requestId) return;
    apiData.value = [];
    console.error('fetch dept quality failed:', error);
  }
}

async function initChart() {
  if (!hasValidData.value) return;

  const { categories, processCount, rejectCount } = chartData.value;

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
      data: ['发起流程数', '驳回数'],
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
        name: '流程数',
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
        name: '驳回数',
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
        name: '发起流程数',
        type: 'bar',
        barWidth: '35%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: theme.value.accent },
            { offset: 1, color: theme.value.accentSoft },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: processCount,
      },
      {
        name: '驳回数',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: {
          color: theme.value.danger,
          width: 2,
        },
        itemStyle: {
          color: theme.value.danger,
          borderColor: theme.value.cardBg,
          borderWidth: 2,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: toAlpha(theme.value.danger, 0.2) },
            { offset: 1, color: toAlpha(theme.value.danger, 0.02) },
          ]),
        },
        data: rejectCount,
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
  <div class="dept-quality flex h-full min-h-0 w-full flex-col">
    <EchartsUI
      v-show="hasValidData"
      ref="chartRef"
      class="chart-content min-h-0 w-full flex-1"
    />
    <div
      v-show="!hasValidData"
      class="no-data flex flex-1 items-center justify-center text-[14px] text-muted-foreground"
    >
      暂无数据
    </div>
  </div>
</template>
