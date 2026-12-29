<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

// oxlint-disable-next-line import/no-duplicates, import/consistent-type-specifier-style
import type {
  EfficiencyRangeParams,
  Top20DeptStatsItem,
} from '#/api/flow/efficiency';

import { computed, ref, watch } from 'vue';

import { echarts, EchartsUI, useEcharts } from '@vben/plugins/echarts';

// oxlint-disable-next-line import/no-duplicates
import { getTop20ProcessCategories } from '#/api/flow/efficiency';

import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

defineOptions({ name: 'DeptProcessVolume' });

const props = defineProps<{
  dateRange: EfficiencyRangeParams;
  deptId: string;
  filterDeptIds?: string[];
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts, resize } = useEcharts(chartRef);
const { isDark, theme } = useProcessReportTheme();

const sortOrder = ref<'asc' | 'desc'>('desc');
const apiData = ref<Top20DeptStatsItem[]>([]);
let requestId = 0;

const filteredData = computed(() => {
  const filterDeptIds = props.filterDeptIds || [];
  if (filterDeptIds.length === 0) {
    return apiData.value;
  }
  return apiData.value.filter((item) => filterDeptIds.includes(item.deptId));
});

const hasValidData = computed(() => {
  return filteredData.value.length > 0;
});

const displayTotalFinished = computed(() => {
  return filteredData.value.reduce(
    (sum, item) => sum + (item.finishedCount || 0),
    0,
  );
});

const sortedData = computed(() => {
  const data = [...filteredData.value];
  if (sortOrder.value === 'asc') {
    return data.toSorted((a, b) => a.finishedCount - b.finishedCount);
  }
  return data.toSorted((a, b) => b.finishedCount - a.finishedCount);
});

function toggleSort() {
  sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
  updateChart();
}

async function fetchData() {
  if (!props.deptId) return;
  const currentRequestId = ++requestId;
  apiData.value = [];
  try {
    const result = await getTop20ProcessCategories({
      deptId: props.deptId,
      ...props.dateRange,
    });
    if (currentRequestId !== requestId) return;
    apiData.value = result?.top20DeptStats || [];
  } catch (error) {
    if (currentRequestId !== requestId) return;
    apiData.value = [];
    console.error('fetch process volume failed:', error);
  }
}

async function updateChart() {
  if (!hasValidData.value) return;

  const data = sortedData.value;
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
      formatter: (params: any) => {
        const barData = params[0];
        const item = data[barData.dataIndex];
        if (!item) return '';
        const percentage =
          displayTotalFinished.value > 0
            ? ((item.finishedCount / displayTotalFinished.value) * 100).toFixed(
                1,
              )
            : '0';
        return `<div style="padding: 5px;">
            <div style="font-weight: bold; margin-bottom: 5px;">${barData.name}</div>
            <div>已办结数量: <span style="color: #1890ff; font-weight: bold;">${item.finishedCount}</span></div>
            <div>占比: <span style="color: #52c41a; font-weight: bold;">${percentage}%</span></div>
          </div>`;
      },
    },
    legend: {
      data: ['已办结流程数', '占比'],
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
        data: data.map((d) => d.deptName),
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
          rotate: 30,
          interval: 0,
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
        name: '已办结数量',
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
        name: '百分比',
        min: 0,
        max: 100,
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
          formatter: '{value}%',
        },
        splitLine: {
          show: false,
        },
      },
    ],
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100,
        zoomLock: false,
      },
    ],
    series: [
      {
        name: '已办结流程数',
        type: 'bar',
        barWidth: '45%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: theme.value.primary },
            { offset: 1, color: theme.value.primarySoft },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: data.map((d) => d.finishedCount),
      },
      {
        name: '占比',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: {
          color: theme.value.warning,
          width: 2,
        },
        itemStyle: {
          color: theme.value.warning,
          borderColor: theme.value.cardBg,
          borderWidth: 1,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: toAlpha(theme.value.warning, 0.15) },
            { offset: 1, color: toAlpha(theme.value.warning, 0.02) },
          ]),
        },
        data: data.map((d) =>
          displayTotalFinished.value > 0
            ? Number(
                ((d.finishedCount / displayTotalFinished.value) * 100).toFixed(
                  1,
                ),
              )
            : 0,
        ),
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
    await updateChart();
  },
  { deep: true, immediate: true },
);
watch(isDark, async () => {
  await updateChart();
});

watch(
  () => props.filterDeptIds,
  async () => {
    await updateChart();
  },
  { deep: true },
);
</script>

<template>
  <div class="dept-process-volume flex h-full w-full flex-col">
    <template v-if="hasValidData">
      <div class="chart-header mb-[6px] flex shrink-0 items-center justify-end">
        <div
          class="sort-btn flex cursor-pointer items-center rounded-[4px] border border-border bg-muted/40 px-[10px] py-[3px] transition-all duration-300 hover:border-primary hover:text-primary dark:border-[#434343] dark:bg-card"
          @click="toggleSort"
        >
          <span class="sort-icon mr-[3px] text-[11px] font-bold text-primary">{{
            sortOrder === 'desc' ? '↓' : '↑'
          }}</span>
          <span
            class="sort-text text-[11px] text-foreground/80 dark:text-[#a6a6a6]"
            >{{ sortOrder === 'desc' ? '降序' : '升序' }}</span>
        </div>
      </div>
      <EchartsUI ref="chartRef" class="chart-content min-h-0 w-full flex-1" />
      <div
        class="chart-footer mt-[8px] flex shrink-0 justify-start gap-[20px] border-t border-border pt-[8px] dark:border-border"
      >
        <div class="footer-item flex items-center gap-[6px]">
          <span class="label text-[11px] text-muted-foreground">办结总数</span>
          <span
            class="value text-[13px] font-medium text-foreground dark:text-[#e5e5e5]"
            >{{ displayTotalFinished.toLocaleString() }}</span>
        </div>
        <div class="footer-item flex items-center gap-[6px]">
          <span class="label text-[11px] text-muted-foreground">部门数</span>
          <span
            class="value text-[13px] font-medium text-foreground dark:text-[#e5e5e5]"
            >{{ filteredData.length }}</span>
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
