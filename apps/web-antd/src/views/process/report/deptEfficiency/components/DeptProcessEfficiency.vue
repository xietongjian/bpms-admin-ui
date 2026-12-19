<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';

  import type { EchartsUIType } from '@vben/plugins/echarts';
  import { EchartsUI, echarts, useEcharts } from '@vben/plugins/echarts';

  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';
  import { getDeptProcessEfficiency, type DeptProcessEfficiencyItem } from '#/api/flow/efficiency';

  import { useProcessReportTheme } from '../../shared/reportTheme';

  defineOptions({ name: 'DeptProcessEfficiency' });

  const props = defineProps<{
    dateRange: EfficiencyRangeParams;
    deptId: string;
    filterDeptIds?: string[];
  }>();

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts, resize } = useEcharts(chartRef);
  const { isDark, theme } = useProcessReportTheme();

  const apiData = ref<DeptProcessEfficiencyItem[]>([]);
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

  const chartData = computed(() => {
    const categories: string[] = [];
    const launchProcessCount: number[] = [];
    const completedProcessCount: number[] = [];
    const launchTaskCount: number[] = [];
    const completedTaskCount: number[] = [];
    const processCompletionRate: number[] = [];
    const taskCompletionRate: number[] = [];

    filteredData.value.forEach((item) => {
      categories.push(item.deptName);
      launchProcessCount.push(item.totalProc);
      completedProcessCount.push(item.finishedProc);
      launchTaskCount.push(item.totalTask);
      completedTaskCount.push(item.finishedTask);
      processCompletionRate.push(item.procFinishRate ? Number(item.procFinishRate.toFixed(1)) : 0);
      taskCompletionRate.push(item.taskFinishRate ? Number(item.taskFinishRate.toFixed(1)) : 0);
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
    if (!props.deptId) return;
    const currentRequestId = ++requestId;
    apiData.value = [];
    try {
      const result = await getDeptProcessEfficiency({ deptId: props.deptId, ...props.dateRange });
      if (currentRequestId !== requestId) return;
      apiData.value = result?.deptStats || [];
    } catch (error) {
      if (currentRequestId !== requestId) return;
      apiData.value = [];
      console.error('获取部门流程效率数据失败:', error);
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
          type: 'shadow',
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
          const data = chartData.value;
          let result = `<div style="padding: 8px; min-width: 180px;">`;
          result += `<div style="font-weight: bold; margin-bottom: 8px; color: #1890ff;">${categories[idx]}</div>`;

          result += `<div style="padding: 6px 0; border-bottom: 1px dashed #e8e8e8;">`;
          result += `<div style="color: #52c41a; font-weight: 500;">📊 流程</div>`;
          result += `<div style="display: flex; justify-content: space-between; margin: 2px 0; padding-left: 8px;">`;
          result += `<span>发起: ${data.launchProcessCount[idx]}</span>`;
          result += `<span>办结: ${data.completedProcessCount[idx]}</span>`;
          result += `</div>`;
          result += `<div style="text-align: center; color: #faad14; font-weight: bold;">办结率: ${data.processCompletionRate[idx]}%</div>`;
          result += `</div>`;

          result += `<div style="padding-top: 6px;">`;
          result += `<div style="color: #eb2f96; font-weight: 500;">📋 任务</div>`;
          result += `<div style="display: flex; justify-content: space-between; margin: 2px 0; padding-left: 8px;">`;
          result += `<span>发起: ${data.launchTaskCount[idx]}</span>`;
          result += `<span>办结: ${data.completedTaskCount[idx]}</span>`;
          result += `</div>`;
          result += `<div style="text-align: center; color: #13c2c2; font-weight: bold;">办结率: ${data.taskCompletionRate[idx]}%</div>`;
          result += `</div>`;
          result += `</div>`;
          return result;
        },
      },
      legend: {
        data: ['发起流程', '办结流程', '发起任务', '办结任务'],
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
        right: '3%',
        bottom: '10px',
        top: '76px',
        containLabel: true,
      },
      xAxis: [
        {
          type: 'category',
          data: categories,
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
      ],
      series: [
        {
          name: '发起流程',
          type: 'bar',
          barWidth: '18%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.primary },
              { offset: 1, color: theme.value.primarySoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          label: {
            show: true,
            position: 'top',
            fontSize: 8,
            color: theme.value.primary,
            formatter: (params: any) => {
              return processCompletionRate[params.dataIndex] + '%';
            },
          },
          data: launchProcessCount,
        },
        {
          name: '办结流程',
          type: 'bar',
          barWidth: '18%',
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
          name: '发起任务',
          type: 'bar',
          barWidth: '18%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.accent },
              { offset: 1, color: theme.value.accentSoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          label: {
            show: true,
            position: 'top',
            fontSize: 8,
            color: theme.value.accent,
            formatter: (params: any) => {
              return taskCompletionRate[params.dataIndex] + '%';
            },
          },
          data: launchTaskCount,
        },
        {
          name: '办结任务',
          type: 'bar',
          barWidth: '18%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: theme.value.magenta },
              { offset: 1, color: theme.value.magentaSoft },
            ]),
            borderRadius: [2, 2, 0, 0],
          },
          data: completedTaskCount,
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
  <div class="dept-process-efficiency">
    <template v-if="hasValidData">
      <EchartsUI ref="chartRef" class="chart-content" />
    </template>
    <template v-else>
      <div class="no-data">暂无数据</div>
    </template>
  </div>
</template>

<style scoped lang="less">
  .dept-process-efficiency {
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
