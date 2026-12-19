<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getTop10DeptProcessSummary, type Top10DeptProcessItem } from '#/api/flow/efficiency';

  import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'DeptProcessEfficiencyTop10' });

  const props = defineProps<{
    dateRange: EfficiencyRangeParams;
    deptId: string;
    filterDeptIds?: string[];
  }>();

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts, resize } = useEcharts(chartRef);
  const { isDark, theme } = useProcessReportTheme();

  const apiData = ref<Top10DeptProcessItem[]>([]);
  let requestId = 0;

  const filteredData = computed(() => {
    const filterDeptIds = props.filterDeptIds || [];
    if (!filterDeptIds.length) {
      return apiData.value;
    }
    return apiData.value.filter((item) => filterDeptIds.includes(item.deptId));
  });

  const hasValidData = computed(() => {
    return normalizedData.value.length > 0;
  });

  const normalizedData = computed(() =>
    filteredData.value
      .filter((item) => item.deptName)
      .map((item) => {
        const finishedProcCount = Number(item.finishedProcCount || 0);
        const hasFinishedProc = finishedProcCount > 0;

        return {
          ...item,
          finishedProcCount,
          avgNodeCountPerProc: hasFinishedProc ? Number(item.avgNodeCountPerProc || 0) : 0,
          avgProcDurationHours: hasFinishedProc ? Number(item.avgProcDurationHours || 0) : 0,
          avgNodeDurationHours: hasFinishedProc ? Number(item.avgNodeDurationHours || 0) : 0,
        };
      }),
  );

  const chartData = computed(() => {
    const categories: string[] = [];
    const finishCount: number[] = [];
    const avgNodes: number[] = [];
    const avgProcessTime: number[] = [];
    const avgNodeTime: number[] = [];

    normalizedData.value
      .slice()
      .sort((a, b) => b.finishedProcCount - a.finishedProcCount)
      .forEach((item) => {
        categories.push(item.deptName);
        finishCount.push(item.finishedProcCount);
        avgNodes.push(Number(item.avgNodeCountPerProc.toFixed(2)));
        avgProcessTime.push(Number(item.avgProcDurationHours.toFixed(2)));
        avgNodeTime.push(Number(item.avgNodeDurationHours.toFixed(2)));
      });

    return { categories, finishCount, avgNodes, avgProcessTime, avgNodeTime };
  });

  async function fetchData() {
    if (!props.deptId) return;
    const currentRequestId = ++requestId;
    apiData.value = [];
    try {
      const result = await getTop10DeptProcessSummary({ deptId: props.deptId, ...props.dateRange });
      if (currentRequestId !== requestId) return;
      apiData.value = result?.top10DeptStats || [];
    } catch (error) {
      if (currentRequestId !== requestId) return;
      apiData.value = [];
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
          let result = `<div style="padding: 5px; min-width: 160px;">`;
          result += `<div style="font-weight: bold; margin-bottom: 6px; color: #1890ff;">${categories[idx]}</div>`;
          params.forEach((item: any) => {
            const unit = item.seriesName.includes('时长') ? 'h' : item.seriesName.includes('节点') ? '个' : '';
            result += `<div style="display: flex; justify-content: space-between; margin: 3px 0;">`;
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
        bottom: '10px',
        top: '76px',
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
            borderRadius: [4, 4, 0, 0],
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
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: toAlpha(theme.value.warning, 0.15) },
              { offset: 1, color: toAlpha(theme.value.warning, 0.02) },
            ]),
          },
          data: avgNodeTime,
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
  <div class="dept-process-efficiency-top10">
    <template v-if="hasValidData">
      <EchartsUI ref="chartRef" class="chart-content" />
    </template>
    <template v-else>
      <div class="no-data">暂无数据</div>
    </template>
  </div>
</template>

<style scoped lang="less">
  .dept-process-efficiency-top10 {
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

  .no-data {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
    font-size: 14px;
  }
</style>
