<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getTop20ProcessCategories, type Top20DeptStatsItem } from '#/api/flow/efficiency';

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
    if (!filterDeptIds.length) {
      return apiData.value;
    }
    return apiData.value.filter((item) => filterDeptIds.includes(item.deptId));
  });

  const hasValidData = computed(() => {
    return filteredData.value.length > 0;
  });

  const displayTotalFinished = computed(() => {
    return filteredData.value.reduce((sum, item) => sum + (item.finishedCount || 0), 0);
  });

  const sortedData = computed(() => {
    const data = [...filteredData.value];
    if (sortOrder.value === 'asc') {
      return data.sort((a, b) => a.finishedCount - b.finishedCount);
    }
    return data.sort((a, b) => b.finishedCount - a.finishedCount);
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
      const result = await getTop20ProcessCategories({ deptId: props.deptId, ...props.dateRange });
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
          const item = data[barData.dataIndex]!;
          const percentage =
            displayTotalFinished.value > 0
              ? ((item.finishedCount / displayTotalFinished.value) * 100).toFixed(1)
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
              ? Number(((d.finishedCount / displayTotalFinished.value) * 100).toFixed(1))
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
  <div class="dept-process-volume">
    <template v-if="hasValidData">
      <div class="chart-header">
        <div class="sort-btn" @click="toggleSort">
          <span class="sort-icon">{{ sortOrder === 'desc' ? '↓' : '↑' }}</span>
          <span class="sort-text">{{ sortOrder === 'desc' ? '降序' : '升序' }}</span>
        </div>
      </div>
      <EchartsUI ref="chartRef" class="chart-content" />
      <div class="chart-footer">
        <div class="footer-item">
          <span class="label">办结总数</span>
          <span class="value">{{ displayTotalFinished.toLocaleString() }}</span>
        </div>
        <div class="footer-item">
          <span class="label">部门数</span>
          <span class="value">{{ filteredData.length }}</span>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="no-data">暂无数据</div>
    </template>
  </div>
</template>

<style scoped lang="less">
  .dept-process-volume {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .chart-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    margin-bottom: 6px;

    .sort-btn {
      display: flex;
      align-items: center;
      padding: 3px 10px;
      background: #fafafa;
      border: 1px solid #e8e8e8;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover {
        border-color: #1890ff;
        color: #1890ff;
      }

      .sort-icon {
        color: #1890ff;
        font-size: 11px;
        margin-right: 3px;
        font-weight: bold;
      }

      .sort-text {
        color: #666;
        font-size: 11px;
      }
    }
  }

  .chart-content {
    flex: 1;
    width: 100%;
    min-height: 0;
  }

  .chart-footer {
    flex-shrink: 0;
    display: flex;
    justify-content: flex-start;
    gap: 20px;
    padding-top: 8px;
    border-top: 1px solid #f0f0f0;
    margin-top: 8px;

    .footer-item {
      display: flex;
      align-items: center;
      gap: 6px;

      .label {
        font-size: 11px;
        color: #999;
      }

      .value {
        font-size: 13px;
        color: #333;
        font-weight: 500;
      }
    }
  }

  .no-data {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
    font-size: 14px;
  }
</style>
