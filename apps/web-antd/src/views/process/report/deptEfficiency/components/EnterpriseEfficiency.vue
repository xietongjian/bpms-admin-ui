<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

// oxlint-disable-next-line import/no-duplicates, import/consistent-type-specifier-style
import type {
  EfficiencyRangeParams,
  SubDeptMetricsItem,
} from '#/api/flow/efficiency';

import { computed, ref, watch } from 'vue';

import { echarts, EchartsUI, useEcharts } from '@vben/plugins/echarts';

// oxlint-disable-next-line import/no-duplicates
import { getDeptEfficiencyMetrics } from '#/api/flow/efficiency';

import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

defineOptions({ name: 'DeptEnterpriseEfficiency' });

const props = defineProps<{
  dateRange: EfficiencyRangeParams;
  deptId: string;
  filterDeptIds?: string[];
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts, resize } = useEcharts(chartRef);
const { isDark, theme } = useProcessReportTheme();

const apiData = ref<SubDeptMetricsItem[]>([]);
const companyAvgDuration = ref<number>(0);
let requestId = 0;

const filteredData = computed(() => {
  const filterDeptIds = props.filterDeptIds || [];
  if (filterDeptIds.length === 0) {
    return apiData.value;
  }
  return apiData.value.filter((item) => filterDeptIds.includes(item.subDeptId));
});

const hasValidData = computed(() => {
  return filteredData.value.length > 0;
});

const chartData = computed(() => {
  const categories: string[] = [];
  const efficiencyIndex: number[] = [];
  const currentMonthAvgDuration: number[] = [];
  const rejectRate: number[] = [];

  filteredData.value.forEach((item) => {
    categories.push(item.subDeptName);
    efficiencyIndex.push(item.efficiencyIndex || 0);
    currentMonthAvgDuration.push(item.currentMonthAvgDuration || 0);
    rejectRate.push(item.rejectRate || 0);
  });

  return { categories, efficiencyIndex, currentMonthAvgDuration, rejectRate };
});

async function fetchData() {
  if (!props.deptId) return;
  const currentRequestId = ++requestId;
  apiData.value = [];
  companyAvgDuration.value = 0;
  try {
    const result = await getDeptEfficiencyMetrics({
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
    console.error('获取效率数据失败:', error);
  }
}

async function initChart() {
  if (!hasValidData.value) return;

  const { categories, efficiencyIndex, currentMonthAvgDuration, rejectRate } =
    chartData.value;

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
      data: ['流程效率指数', '流程平均时长', '流程驳回率'],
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
      bottom: '3%',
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
          fontSize: 8,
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
        name: '效率指数',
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
        name: '时长/驳回率',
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
        name: '流程效率指数',
        type: 'bar',
        barWidth: '30%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: theme.value.primary },
            { offset: 1, color: theme.value.primarySoft },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: efficiencyIndex,
      },
      {
        name: '流程平均时长',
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
        data: currentMonthAvgDuration,
      },
      {
        name: '流程驳回率',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'triangle',
        symbolSize: 6,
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
        data: rejectRate,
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
</script>

<template>
  <div class="dept-enterprise-efficiency flex h-full w-full flex-col">
    <template v-if="hasValidData">
      <EchartsUI ref="chartRef" class="chart-content min-h-0 w-full flex-1" />
      <div
        class="chart-footer mt-[8px] flex shrink-0 flex-wrap justify-start gap-[12px] border-t border-border pt-[8px] dark:border-border"
      >
        <div
          class="footer-item flex items-center gap-[6px] rounded-[4px] border border-[#91d5ff] bg-[#e6f7ff] p-[4px_10px] dark:border-[#177ddc66] dark:bg-primary/15"
        >
          <span class="label text-[11px] text-muted-foreground">公司节点平均</span>
          <span class="value text-[13px] font-medium text-primary">{{ companyAvgDuration.toFixed(1) }}h</span>
        </div>
      </div>
    </template>
    <template v-else>
      <div
        class="no-data flex flex-1 items-center justify-center text-[14px] text-muted-foreground"
      >
        暂无数据
      </div>
    </template>
  </div>
</template>
