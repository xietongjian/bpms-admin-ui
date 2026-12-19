<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getDeptEfficiencySharding, type DeptEfficiencyItem } from '#/api/flow/efficiency';

  import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'DeptEfficiency' });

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

  const apiData = ref<DeptEfficiencyItem[]>([]);
  const overallAvg = ref(0);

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
        avgDuration: 0,
        nodeCount: 0,
      };
    });
  });

  const displayedData = computed(() => filteredData.value.slice(0, 10));
  const hasValidData = computed(() => displayedData.value.length > 0);

  const deptOptions = computed(() =>
    apiData.value.map((item) => ({
      label: item.topDeptName,
      value: item.topDeptId,
    })),
  );

  const chartData = computed(() => {
    const categories: string[] = [];
    const avgDurations: number[] = [];
    const nodeCounts: number[] = [];
    const companyAvgs: number[] = [];

    displayedData.value.forEach((item) => {
      categories.push(item.topDeptName);
      avgDurations.push(item.avgDuration ?? 0);
      nodeCounts.push(item.nodeCount ?? 0);
      companyAvgs.push(overallAvg.value);
    });

    return { categories, avgDurations, nodeCounts, companyAvgs };
  });

  async function fetchData() {
    try {
      const result = await getDeptEfficiencySharding(props.dateRange);
      apiData.value = result?.deptStats || [];
      overallAvg.value = result?.overallAvg || 0;
      emit('dept-options-change', deptOptions.value);
    } catch (error) {
      console.error('获取部门效率数据失败:', error);
      apiData.value = [];
      overallAvg.value = 0;
      emit('dept-options-change', []);
    }
  }

  async function initChart() {
    if (!hasValidData.value) return;

    const { categories, avgDurations, nodeCounts, companyAvgs } = chartData.value;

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
        data: ['平均耗时(小时)', '节点数', '公司平均耗时'],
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
          name: '平均耗时(小时)',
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
          name: '节点数',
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
          name: '平均耗时(小时)',
          type: 'bar',
          barWidth: '35%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.primary },
              { offset: 1, color: theme.value.primarySoft },
            ]),
            borderRadius: [4, 4, 0, 0],
          },
          data: avgDurations,
        },
        {
          name: '节点数',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 8,
          lineStyle: {
            color: theme.value.success,
            width: 2,
          },
          itemStyle: {
            color: theme.value.success,
            borderColor: theme.value.cardBg,
            borderWidth: 2,
          },
          data: nodeCounts,
        },
        {
          name: '公司平均耗时',
          type: 'line',
          smooth: true,
          symbol: 'diamond',
          symbolSize: 6,
          lineStyle: {
            color: theme.value.warning,
            width: 2,
            type: 'dashed',
          },
          itemStyle: {
            color: theme.value.warning,
          },
          areaStyle: {
            color: toAlpha(theme.value.warning, 0.06),
          },
          data: companyAvgs,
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
  <div class="dept-efficiency">
    <EchartsUI v-show="hasValidData" ref="chartRef" class="chart-content" />
    <div v-show="!hasValidData" class="no-data">暂无数据</div>
  </div>
</template>

<style scoped lang="less">
  .dept-efficiency {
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
