<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getFishedCompletedStats, type FishedCompletedStatsItem } from '#/api/flow/efficiency';

  import { useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'ProcessEfficiencyTop10' });

  const props = withDefaults(
    defineProps<{
      dateRange: EfficiencyRangeParams;
      deptOptions?: { label: string; value: string }[];
      selectedDeptIds?: string[];
    }>(),
    {
      selectedDeptIds: () => [],
      deptOptions: () => [],
    },
  );

  const emit = defineEmits<{
    (e: 'dept-options-change', options: { label: string; value: string }[]): void;
  }>();

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts } = useEcharts(chartRef);
  const { isDark, theme } = useProcessReportTheme();

  const apiData = ref<FishedCompletedStatsItem[]>([]);

  const deptOptions = computed(() =>
    apiData.value.map((item) => ({
      label: item.topDeptName,
      value: item.topDeptId,
    })),
  );

  const deptLabelMap = computed(() => new Map(props.deptOptions.map((item) => [item.value, item.label])));

  const filteredData = computed(() => {
    if (!props.selectedDeptIds.length) {
      return apiData.value;
    }
    return props.selectedDeptIds.map((deptId) => {
      const matched = apiData.value.find((item) => item.topDeptId === deptId);
      if (matched) return matched;
      return {
        topDeptId: deptId,
        topDeptName: deptLabelMap.value.get(deptId) || deptId,
        completedProcessCount: 0,
        avgNodesPerProcess: 0,
        avgProcessDurationHours: 0,
        avgTaskDurationHours: 0,
      };
    });
  });

  const displayedData = computed(() =>
    filteredData.value
      .slice()
      .sort((a, b) => b.completedProcessCount - a.completedProcessCount)
      .slice(0, 10),
  );

  const hasValidData = computed(() => displayedData.value.length > 0);

  const chartData = computed(() => {
    const categories: string[] = [];
    const finishCount: number[] = [];
    const avgNodes: number[] = [];
    const avgProcessTime: number[] = [];
    const avgNodeTime: number[] = [];

    displayedData.value.forEach((item) => {
      categories.push(item.topDeptName);
      finishCount.push(item.completedProcessCount);
      avgNodes.push(Number(item.avgNodesPerProcess.toFixed(2)));
      avgProcessTime.push(Number(item.avgProcessDurationHours.toFixed(2)));
      avgNodeTime.push(Number(item.avgTaskDurationHours.toFixed(2)));
    });

    return { categories, finishCount, avgNodes, avgProcessTime, avgNodeTime };
  });

  const summaryData = computed(() => {
    if (displayedData.value.length === 0) {
      return { avgProcessTime: '0', avgNodeTime: '0' };
    }
    const totalAvgProcessTime = displayedData.value.reduce((sum, item) => sum + item.avgProcessDurationHours, 0);
    const totalAvgNodeTime = displayedData.value.reduce((sum, item) => sum + item.avgTaskDurationHours, 0);
    const avgProcessTime = (totalAvgProcessTime / displayedData.value.length).toFixed(2);
    const avgNodeTime = (totalAvgNodeTime / displayedData.value.length).toFixed(2);
    return { avgProcessTime, avgNodeTime };
  });

  async function fetchData() {
    try {
      const result = await getFishedCompletedStats(props.dateRange);
      apiData.value = result || [];
      emit('dept-options-change', deptOptions.value);
    } catch (error) {
      console.error('获取流程效率TOP10数据失败:', error);
    }
  }

  async function initChart() {
    if (!hasValidData.value) return;

    const { categories, finishCount, avgNodes, avgProcessTime, avgNodeTime } = chartData.value;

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
          const idx = params[0].dataIndex;
          let result = `<div style="padding: 5px; min-width: 180px;">`;
          result += `<div style="font-weight: bold; margin-bottom: 8px; color: #1890ff;">${categories[idx]}</div>`;
          params.forEach((item: any) => {
            const unit = item.seriesName.includes('时长') ? 'h' : item.seriesName.includes('节点') ? '个' : '';
            result += `<div style="display: flex; justify-content: space-between; margin: 4px 0;">`;
            result += `<span>${item.marker}${item.seriesName}</span>`;
            result += `<span style="color: #333; font-weight: bold;">${item.value}${unit}</span>`;
            result += `</div>`;
          });
          result += `</div>`;
          return result;
        },
      },
      legend: {
        data: ['已办结流程数', '平均节点数', '流程平均时长', '节点平均时长'],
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
          name: '数量/节点',
          min: 0,
          nameTextStyle: {
            color: theme.value.textSecondary,
            fontSize: 9,
          },
          axisLine: {
            show: true,
            lineStyle: {
              color: theme.value.border,
            },
          },
          axisLabel: {
            color: theme.value.textSecondary,
            fontSize: 9,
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
          name: '时长(h)',
          min: 0,
          nameTextStyle: {
            color: theme.value.textSecondary,
            fontSize: 9,
          },
          axisLine: {
            show: true,
            lineStyle: {
              color: theme.value.border,
            },
          },
          axisLabel: {
            color: theme.value.textSecondary,
            fontSize: 9,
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
        },
      ],
      series: [
        {
          name: '已办结流程数',
          type: 'bar',
          barWidth: '20%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.primary },
              { offset: 1, color: theme.value.primarySoft },
            ]),
            borderRadius: [3, 3, 0, 0],
          },
          data: finishCount,
        },
        {
          name: '平均节点数',
          type: 'line',
          yAxisIndex: 0,
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: {
            color: theme.value.success,
            width: 2,
          },
          itemStyle: {
            color: theme.value.success,
            borderColor: theme.value.cardBg,
            borderWidth: 1,
          },
          data: avgNodes,
        },
        {
          name: '流程平均时长',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'diamond',
          symbolSize: 4,
          lineStyle: {
            color: theme.value.danger,
            width: 2,
          },
          itemStyle: {
            color: theme.value.danger,
          },
          data: avgProcessTime,
        },
        {
          name: '节点平均时长',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'triangle',
          symbolSize: 4,
          lineStyle: {
            color: theme.value.warning,
            width: 2,
          },
          itemStyle: {
            color: theme.value.warning,
          },
          data: avgNodeTime,
        },
      ],
    });
  }

  watch(isDark, async () => {
    await initChart();
  });

  watch(
    chartData,
    async () => {
      await initChart();
    },
    { deep: true },
  );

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
  <div class="process-efficiency-top10">
    <template v-if="hasValidData">
      <EchartsUI ref="chartRef" class="chart-content" />
      <div class="chart-footer">
        <div class="footer-item">
          <span class="label">流程平均时长</span>
          <span class="value">{{ summaryData.avgProcessTime }}h</span>
        </div>
        <div class="footer-item">
          <span class="label">节点平均时长</span>
          <span class="value">{{ summaryData.avgNodeTime }}h</span>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="no-data">暂无数据</div>
    </template>
  </div>
</template>

<style scoped lang="less">
  .process-efficiency-top10 {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .chart-content {
    flex: 1;
    width: 100%;
    min-height: 180px;
  }

  .chart-footer {
    display: flex;
    justify-content: flex-start;
    gap: 18px;
    padding-top: 12px;
    border-top: 1px solid #f0f0f0;
    margin-top: 8px;

    .footer-item {
      display: flex;
      align-items: center;
      gap: 5px;

      .label {
        font-size: 12px;
        color: #999;
      }

      .value {
        font-size: 14px;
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
