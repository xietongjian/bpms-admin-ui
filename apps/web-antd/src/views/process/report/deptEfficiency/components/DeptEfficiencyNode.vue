<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getDeptEfficiencyNode, type SubDeptEfficiencyItem } from '#/api/flow/efficiency';

  import { toAlpha, useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'DeptEfficiencyNode' });

  const props = defineProps<{
    dateRange: EfficiencyRangeParams;
    deptId: string;
    filterDeptIds?: string[];
  }>();

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts, resize } = useEcharts(chartRef);
  const { isDark, theme } = useProcessReportTheme();

  const apiData = ref<SubDeptEfficiencyItem[]>([]);
  const companyAvgDuration = ref(0);
  let requestId = 0;

  const filteredData = computed(() => {
    const filterDeptIds = props.filterDeptIds || [];
    if (!filterDeptIds.length) {
      return apiData.value;
    }
    return apiData.value.filter((item) => filterDeptIds.includes(item.subDeptId));
  });

  const hasValidData = computed(() => filteredData.value.length > 0);

  function msToHours(ms: number | null | undefined): number {
    if (ms == null) return 0;
    return Number((ms / (1000 * 60 * 60)).toFixed(2));
  }

  const chartData = computed(() => {
    const categories: string[] = [];
    const nodeCount: number[] = [];
    const avgHandleTime: number[] = [];

    filteredData.value.forEach((item) => {
      categories.push(item.subDeptName);
      nodeCount.push(item.nodeCount ?? 0);
      avgHandleTime.push(msToHours(item.avgDuration));
    });

    return { categories, nodeCount, avgHandleTime };
  });

  async function fetchData() {
    if (!props.deptId) return;
    const currentRequestId = ++requestId;
    apiData.value = [];
    companyAvgDuration.value = 0;

    try {
      const result = await getDeptEfficiencyNode({ deptId: props.deptId, ...props.dateRange });
      if (currentRequestId !== requestId) return;

      apiData.value = result?.subDeptStats || [];
      companyAvgDuration.value = result?.companyAvgDuration || 0;
    } catch (error) {
      if (currentRequestId !== requestId) return;
      apiData.value = [];
      companyAvgDuration.value = 0;
      console.error('fetch dept efficiency node failed:', error);
    }
  }

  async function initChart() {
    if (!hasValidData.value) return;

    const { categories, nodeCount, avgHandleTime } = chartData.value;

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
        data: ['办理节点数', '节点平均时长'],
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
          name: '节点数',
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
          name: '时长(小时)',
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
          name: '办理节点数',
          type: 'bar',
          barWidth: '35%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.primary },
              { offset: 1, color: theme.value.primarySoft },
            ]),
            borderRadius: [4, 4, 0, 0],
          },
          data: nodeCount,
        },
        {
          name: '节点平均时长',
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
          data: avgHandleTime,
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
  <div class="dept-efficiency-node">
    <EchartsUI v-show="hasValidData" ref="chartRef" class="chart-content" />
    <div v-show="hasValidData" class="chart-footer">
      <div class="footer-item">
        <span class="dot orange"></span>
        <span class="label">公司平均耗时</span>
        <span class="value">{{ msToHours(companyAvgDuration) }}h</span>
      </div>
    </div>
    <div v-show="!hasValidData" class="no-data">暂无数据</div>
  </div>
</template>

<style scoped lang="less">
  .dept-efficiency-node {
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

  .chart-footer {
    flex-shrink: 0;
    display: flex;
    justify-content: flex-start;
    gap: 16px;
    padding-top: 8px;
    border-top: 1px solid #f0f0f0;
    margin-top: 8px;
  }

  .footer-item {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;

    &.orange {
      background: #faad14;
    }
  }

  .label {
    font-size: 12px;
    color: #999;
  }

  .value {
    font-size: 14px;
    color: #333;
    font-weight: 500;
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
