<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-3 overflow-y-auto p-3">
      <div class="flex items-center justify-between">
        <span class="text-base font-medium">流程效率</span>
        <Segmented v-model:value="range" :options="rangeOptions" @change="loadAll" />
      </div>

      <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card><Statistic :value="efficiencyIndexPercent" suffix="%" title="效率指数" /></Card>
        <Card><Statistic :value="round(overview.averageDuration)" suffix="小时" title="平均耗时" /></Card>
        <Card><Statistic :value="overview.approvedCount ?? 0" title="审批通过数" /></Card>
        <Card><Statistic :value="round(overview.rejectionRate)" suffix="%" title="驳回率" /></Card>
      </div>

      <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <Card title="部门流程效率（平均耗时/小时）">
          <EchartsUI ref="deptChartRef" height="320px" width="100%" />
        </Card>
        <Card title="部门流程质量（驳回数）">
          <EchartsUI ref="qualityChartRef" height="320px" width="100%" />
        </Card>
        <Card title="流程完成量 TOP10">
          <EchartsUI ref="completedChartRef" height="320px" width="100%" />
        </Card>
        <Card title="流程完成率 TOP10">
          <EchartsUI ref="rateChartRef" height="320px" width="100%" />
        </Card>
      </div>

      <Card title="部门月度发起/完成趋势">
        <EchartsUI ref="monthlyChartRef" height="320px" width="100%" />
      </Card>
    </div>
  </Page>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import type { EchartsUIType } from '@vben/plugins/echarts';

import { Card, Segmented, Statistic, message } from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  getCurrentMonthEfficiencyData,
  getDeptEfficiencySharding,
  getDeptMonthlyStats,
  getDeptProcessStats,
  getFishedCompletedStats,
  getTopProcDefByCompletionRate,
} from '#/api/flow/efficiency';

defineOptions({ name: 'EfficiencyDashboard' });

const range = ref<'month' | 'year'>('month');
const rangeOptions = [
  { label: '本月', value: 'month' },
  { label: '本年', value: 'year' },
];

const overview = ref<Record<string, any>>({});

/** 效率指数后端可能返回 0-1 的小数，统一转百分比 */
const efficiencyIndexPercent = computed(() => {
  const value = overview.value?.efficiencyIndex;
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Number((value <= 1 ? value * 100 : value).toFixed(1));
});

const deptChartRef = ref<EchartsUIType>();
const qualityChartRef = ref<EchartsUIType>();
const completedChartRef = ref<EchartsUIType>();
const rateChartRef = ref<EchartsUIType>();
const monthlyChartRef = ref<EchartsUIType>();

const deptChart = useEcharts(deptChartRef);
const qualityChart = useEcharts(qualityChartRef);
const completedChart = useEcharts(completedChartRef);
const rateChart = useEcharts(rateChartRef);
const monthlyChart = useEcharts(monthlyChartRef);

function round(value?: number) {
  return Number.isFinite(value) ? Number(Number(value).toFixed(1)) : 0;
}

function buildRange() {
  const now = dayjs();
  const start = range.value === 'month' ? now.startOf('month') : now.startOf('year');
  const end = range.value === 'month' ? now.endOf('month') : now.endOf('year');
  return {
    startOfMonth: start.format('YYYY-MM-DD HH:mm:ss'),
    startOfNextMonth: end.format('YYYY-MM-DD HH:mm:ss'),
  };
}

async function loadAll() {
  const params = buildRange();
  const [efficiency, deptStats, quality, completed, rate, monthly] =
    await Promise.all([
      getCurrentMonthEfficiencyData(params).catch(() => null),
      getDeptEfficiencySharding(params).catch(() => null),
      getDeptProcessStats(params).catch(() => null),
      getFishedCompletedStats(params).catch(() => []),
      getTopProcDefByCompletionRate(params).catch(() => []),
      getDeptMonthlyStats(params).catch(() => []),
    ]);

  overview.value = efficiency || {};

  const deptList: any[] = (deptStats as any)?.deptStats || [];
  await deptChart.renderEcharts(
    barOption(
      deptList.map((item) => item.topDeptName || '-'),
      deptList.map((item) => round(item.avgDuration)),
      '平均耗时(小时)',
    ),
  );

  const qualityList: any[] = (quality as any)?.deptStats || [];
  await qualityChart.renderEcharts(
    barOption(
      qualityList.map((item) => item.topDeptName || '-'),
      qualityList.map((item) => item.rejectCount ?? 0),
      '驳回数',
    ),
  );

  const completedList: any[] = (completed as any[]) || [];
  await completedChart.renderEcharts(
    barOption(
      completedList.map((item) => item.topDeptName || '-'),
      completedList.map((item) => item.completedProcessCount ?? 0),
      '完成流程数',
    ),
  );

  const rateList: any[] = (rate as any[]) || [];
  await rateChart.renderEcharts(
    barOption(
      rateList.map((item) => item.processDefinitionName || '-'),
      rateList.map((item) => round(item.completionRate)),
      '完成率(%)',
    ),
  );

  const monthlyList: any[] = (monthly as any[]) || [];
  await monthlyChart.renderEcharts({
    grid: { bottom: 30, containLabel: true, left: 20, right: 20, top: 40 },
    legend: { data: ['发起流程数', '完成流程数'] },
    series: [
      {
        data: monthlyList.map((item) => item.launchProcessCount ?? 0),
        name: '发起流程数',
        type: 'line',
      },
      {
        data: monthlyList.map((item) => item.completedProcessCount ?? 0),
        name: '完成流程数',
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: { data: monthlyList.map((item) => item.month), type: 'category' },
    yAxis: { type: 'value' },
  });

  if (!efficiency) {
    message.warning('效率数据加载失败，请稍后重试');
  }
}

function barOption(names: string[], values: number[], seriesName: string) {
  return {
    grid: { bottom: 40, containLabel: true, left: 20, right: 20, top: 30 },
    series: [
      {
        barMaxWidth: 28,
        data: values,
        itemStyle: { borderRadius: [4, 4, 0, 0] },
        name: seriesName,
        type: 'bar',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: { interval: 0, rotate: 25 },
      data: names,
      type: 'category',
    },
    yAxis: { type: 'value' },
  };
}

onMounted(loadAll);
</script>
