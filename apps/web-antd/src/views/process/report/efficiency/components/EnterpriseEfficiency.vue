<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type {
  EfficiencyRangeParams,
  FishedCompletedStatsItem,
} from '#/api/flow/efficiency';

import { computed, ref, watch } from 'vue';

import { echarts, EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { getFishedCompletedStats } from '#/api/flow/efficiency';

import { useProcessReportTheme } from '../../shared/reportTheme';

defineOptions({ name: 'EnterpriseEfficiency' });

const props = defineProps<{
  dateRange: EfficiencyRangeParams;
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
const { isDark, theme } = useProcessReportTheme();

const stats = ref<FishedCompletedStatsItem[]>([]);

const hasValidData = computed(() => stats.value.length > 0);

const chartData = computed(() => {
  const categories: string[] = [];
  const completedProcessCount: number[] = [];
  const avgProcessDurationHours: number[] = [];
  const avgNodesPerProcess: number[] = [];

  stats.value.forEach((item) => {
    categories.push(item.topDeptName);
    completedProcessCount.push(item.completedProcessCount || 0);
    avgProcessDurationHours.push(item.avgProcessDurationHours || 0);
    avgNodesPerProcess.push(item.avgNodesPerProcess || 0);
  });

  return {
    categories,
    completedProcessCount,
    avgProcessDurationHours,
    avgNodesPerProcess,
  };
});

async function fetchData() {
  try {
    const result = await getFishedCompletedStats(props.dateRange);
    stats.value = result || [];
  } catch (error) {
    console.error('获取企业效率数据失败:', error);
    stats.value = [];
  }
}

async function initChart() {
  if (!hasValidData.value) return;

  const {
    categories,
    completedProcessCount,
    avgProcessDurationHours,
    avgNodesPerProcess,
  } = chartData.value;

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
      data: ['已完成流程数', '平均流程时长(小时)', '平均节点数'],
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
      bottom: '5px',
      top: '50px',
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
          fontSize: 11,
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
        name: '数量',
        min: 0,
        nameTextStyle: {
          color: theme.value.textSecondary,
          fontSize: 11,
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
        name: '时长/节点',
        min: 0,
        nameTextStyle: {
          color: theme.value.textSecondary,
          fontSize: 11,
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
        name: '已完成流程数',
        type: 'bar',
        barWidth: '35%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: theme.value.primary },
            { offset: 1, color: theme.value.primarySoft },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: completedProcessCount,
      },
      {
        name: '平均流程时长(小时)',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: {
          color: theme.value.orange,
          width: 2,
        },
        itemStyle: {
          color: theme.value.orange,
          borderColor: theme.value.cardBg,
          borderWidth: 2,
        },
        data: avgProcessDurationHours,
      },
      {
        name: '平均节点数',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'diamond',
        symbolSize: 6,
        lineStyle: {
          color: theme.value.cyan,
          width: 2,
        },
        itemStyle: {
          color: theme.value.cyan,
          borderColor: theme.value.cardBg,
          borderWidth: 2,
        },
        data: avgNodesPerProcess,
      },
    ],
  });
}

watch(isDark, async () => {
  await initChart();
});

watch(
  () => props.dateRange,
  async () => {
    await fetchData();
    await initChart();
  },
  { deep: true, immediate: true },
);
</script>

<template>
  <div class="enterprise-efficiency flex h-full min-h-0 w-full flex-col">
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
