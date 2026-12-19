<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getDeptEfficiencyMetrics, type SubDeptMetricsItem } from '#/api/flow/efficiency';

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
    if (!filterDeptIds.length) {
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
      const result = await getDeptEfficiencyMetrics({ deptId: props.deptId, ...props.dateRange });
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

    const { categories, efficiencyIndex, currentMonthAvgDuration, rejectRate } = chartData.value;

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
  <div class="dept-enterprise-efficiency">
    <template v-if="hasValidData">
      <EchartsUI ref="chartRef" class="chart-content" />
      <div class="chart-footer">
        <div class="footer-item highlight">
          <span class="label">公司节点平均</span>
          <span class="value">{{ companyAvgDuration.toFixed(1) }}h</span>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="no-data">暂无数据</div>
    </template>
  </div>
</template>

<style scoped lang="less">
  .dept-enterprise-efficiency {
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
    flex-shrink: 0;
    display: flex;
    justify-content: flex-start;
    flex-wrap: wrap;
    gap: 12px;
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

      &.highlight {
        background: #e6f7ff;
        padding: 4px 10px;
        border-radius: 4px;
        border: 1px solid #91d5ff;

        .value {
          color: #1890ff;
        }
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
