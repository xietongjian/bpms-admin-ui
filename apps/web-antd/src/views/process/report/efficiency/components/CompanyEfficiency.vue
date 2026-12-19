<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { DeptMonthlyStatsItem, EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getDeptMonthlyStats } from '#/api/flow/efficiency';

  import { useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'CompanyEfficiency' });

  const props = defineProps<{
    dateRange: EfficiencyRangeParams;
  }>();

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts } = useEcharts(chartRef);
  const { isDark, theme } = useProcessReportTheme();

  const monthlyStats = ref<DeptMonthlyStatsItem[]>([]);

  const hasValidData = computed(() => monthlyStats.value.length > 0);
  const displayedStats = computed(() => monthlyStats.value.slice(0, 10));

  const chartData = computed(() => {
    const categories: string[] = [];
    const launchProcessCount: number[] = [];
    const completedProcessCount: number[] = [];
    const launchTaskCount: number[] = [];
    const completedTaskCount: number[] = [];
    const processCompletionRate: number[] = [];
    const taskCompletionRate: number[] = [];

    displayedStats.value.forEach((item) => {
      categories.push(item.month);
      launchProcessCount.push(item.launchProcessCount || 0);
      completedProcessCount.push(item.completedProcessCount || 0);
      launchTaskCount.push(item.launchTaskCount || 0);
      completedTaskCount.push(item.completedTaskCount || 0);
      processCompletionRate.push(item.processCompletionRate ? Number((item.processCompletionRate * 100).toFixed(1)) : 0);
      taskCompletionRate.push(item.taskCompletionRate ? Number((item.taskCompletionRate * 100).toFixed(1)) : 0);
    });

    return {
      categories,
      launchProcessCount,
      completedProcessCount,
      launchTaskCount,
      completedTaskCount,
      processCompletionRate,
      taskCompletionRate,
    };
  });

  async function fetchData() {
    try {
      const result = await getDeptMonthlyStats(props.dateRange);
      monthlyStats.value = result || [];
    } catch (error) {
      console.error('获取公司效率数据失败:', error);
      monthlyStats.value = [];
    }
  }

  async function initChart() {
    if (!hasValidData.value) return;

    const {
      categories,
      launchProcessCount,
      completedProcessCount,
      launchTaskCount,
      completedTaskCount,
      processCompletionRate,
      taskCompletionRate,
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
        data: ['发起流程数', '已办结流程数', '发起任务数', '已办结任务数', '办结率', '办结率'],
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
        top: '70px',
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
            fontSize: 10,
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
          name: '比率',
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
      series: [
        {
          name: '发起流程数',
          type: 'bar',
          barWidth: '12%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.primary },
              { offset: 1, color: theme.value.primarySoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          data: launchProcessCount,
        },
        {
          name: '已办结流程数',
          type: 'bar',
          barWidth: '12%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.success },
              { offset: 1, color: theme.value.successSoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          data: completedProcessCount,
        },
        {
          name: '发起任务数',
          type: 'bar',
          barWidth: '12%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.accent },
              { offset: 1, color: theme.value.accentSoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          data: launchTaskCount,
        },
        {
          name: '已办结任务数',
          type: 'bar',
          barWidth: '12%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.magenta },
              { offset: 1, color: theme.value.magentaSoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          data: completedTaskCount,
        },
        {
          name: '流程办结率',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            color: theme.value.warning,
            width: 2,
          },
          itemStyle: {
            color: theme.value.warning,
            borderColor: theme.value.cardBg,
            borderWidth: 2,
          },
          data: processCompletionRate,
        },
        {
          name: '任务办结率',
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
          data: taskCompletionRate,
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
  <div class="company-efficiency">
    <EchartsUI v-show="hasValidData" ref="chartRef" class="chart-content" />
    <div v-show="!hasValidData" class="no-data">暂无数据</div>
  </div>
</template>

<style scoped lang="less">
  .company-efficiency {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .chart-content {
    flex: 1;
    width: 100%;
    min-height: 0;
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
