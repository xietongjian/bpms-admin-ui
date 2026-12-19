<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getTopProcDefByCompletionRate, type TopProcDefItem } from '#/api/flow/efficiency';

  import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'ProcessVolume' });

  const props = defineProps<{
    dateRange: EfficiencyRangeParams;
  }>();

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts } = useEcharts(chartRef);
  const { isDark, theme } = useProcessReportTheme();

  const sortOrder = ref<'asc' | 'desc'>('desc');
  const apiData = ref<TopProcDefItem[]>([]);

  const hasValidData = computed(() => {
    return apiData.value.length > 0;
  });

  const sortedData = computed(() => {
    const data = [...apiData.value];
    if (sortOrder.value === 'asc') {
      return data.sort((a, b) => a.completedCount - b.completedCount);
    }
    return data.sort((a, b) => b.completedCount - a.completedCount);
  });

  const displayedData = computed(() => sortedData.value.slice(0, 10));

  const totalCount = computed(() => apiData.value.reduce((sum, item) => sum + item.completedCount, 0));

  const maxCompletionRate = computed(() => {
    if (displayedData.value.length === 0) return 100;
    const max = Math.max(...displayedData.value.map((item) => item.completionRate));
    return Math.ceil(max / 10) * 10;
  });

  function toggleSort() {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
    updateChart();
  }

  defineExpose({
    toggleSort,
    sortOrder,
  });

  async function fetchData() {
    try {
      const result = await getTopProcDefByCompletionRate(props.dateRange);
      apiData.value = result || [];
    } catch (error) {
      console.error('fetch process volume failed:', error);
    }
  }

  async function updateChart() {
    if (!hasValidData.value) return;

    const data = displayedData.value;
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
          return `<div style="padding: 5px;">
            <div style="font-weight: bold; margin-bottom: 5px;">${barData.name}</div>
            <div>已办结数量: <span style="color: ${theme.value.primary}; font-weight: bold;">${item.completedCount}</span></div>
            <div>发起数量: <span style="color: ${theme.value.success}; font-weight: bold;">${item.startedCount}</span></div>
            <div>办结率: <span style="color: ${theme.value.warning}; font-weight: bold;">${item.completionRate.toFixed(1)}%</span></div>
          </div>`;
        },
      },
      legend: {
        data: ['已办结流程数', '办结率'],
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
          data: data.map((d) => d.processDefinitionName),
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
          name: '办结率(%)',
          min: 0,
          max: maxCompletionRate.value,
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
          data: data.map((d) => d.completedCount),
        },
        {
          name: '办结率',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          lineStyle: {
            color: theme.value.orange,
            width: 2,
          },
          itemStyle: {
            color: theme.value.orange,
            borderColor: theme.value.cardBg,
            borderWidth: 1,
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: toAlpha(theme.value.orange, 0.2) },
              { offset: 1, color: toAlpha(theme.value.orange, 0.02) },
            ]),
          },
          data: data.map((d) => d.completionRate),
        },
      ],
    });
  }

  watch(isDark, async () => {
    await updateChart();
  });

  watch(
    () => props.dateRange,
    async () => {
      await fetchData();
      await updateChart();
    },
    { deep: true, immediate: true },
  );
</script>

<template>
  <div class="process-volume">
    <template v-if="hasValidData">
      <EchartsUI ref="chartRef" class="chart-content" />
      <div class="chart-footer">
        <div class="footer-item">
          <span class="label">流程总数</span>
          <span class="value">{{ totalCount.toLocaleString() }}</span>
        </div>
        <div class="footer-item">
          <span class="label">流程类型</span>
          <span class="value">{{ apiData.length }}</span>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="no-data">暂无数据</div>
    </template>
  </div>
</template>

<style scoped lang="less">
  .process-volume {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .chart-content {
    flex: 1;
    width: 100%;
    min-height: 0;
  }

  .chart-footer {
    display: flex;
    justify-content: flex-start;
    gap: 25px;
    padding-top: 12px;
    border-top: 1px solid var(--report-divider);
    margin-top: 12px;

    .footer-item {
      display: flex;
      align-items: center;
      gap: 6px;

      .label {
        font-size: 12px;
        color: var(--report-text-muted);
      }

      .value {
        font-size: 14px;
        color: var(--report-text-primary);
        font-weight: 500;
      }
    }
  }

  .no-data {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--report-text-muted);
    font-size: 14px;
  }
</style>
