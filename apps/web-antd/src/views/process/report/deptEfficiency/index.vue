<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-3 overflow-y-auto p-3">
      <div class="flex flex-wrap items-center gap-3">
        <DatePicker.RangePicker
          v-model:value="dateRange"
          :picker="'month'"
          style="width: 240px"
        />
        <Select
          v-model:value="orgId"
          :options="deptOptions"
          allow-clear
          placeholder="选择部门（可选）"
          show-search
          style="width: 220px"
          :filter-option="filterDept"
        />
        <Button type="primary" @click="loadAll">查询</Button>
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
        <Card title="部门完成量 TOP10">
          <EchartsUI ref="completedChartRef" height="320px" width="100%" />
        </Card>
        <Card title="流程完成率 TOP10">
          <EchartsUI ref="rateChartRef" height="320px" width="100%" />
        </Card>
      </div>

      <Card title="节点时效监控（需选择部门）">
        <EchartsUI ref="nodeChartRef" height="300px" width="100%" />
      </Card>

      <Card title="月度发起/完成趋势">
        <EchartsUI ref="monthlyChartRef" height="300px" width="100%" />
      </Card>
    </div>
  </Page>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import type { EchartsUIType } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  Select,
  Statistic,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { getOrgTree } from '#/api/org/dept';
import {
  getCurrentMonthEfficiencyData,
  getDeptEfficiencyNode,
  getDeptEfficiencySharding,
  getDeptMonthlyStats,
  getDeptProcessStats,
  getFishedCompletedStats,
  getTopProcDefByCompletionRate,
} from '#/api/flow/efficiency';

defineOptions({ name: 'DeptEfficiency' });

const dateRange = ref<any>([dayjs().startOf('month'), dayjs().endOf('month')]);
const orgId = ref<string>();
const deptOptions = ref<{ label: string; value: string }[]>([]);
const overview = ref<Record<string, any>>({});

const deptChartRef = ref<EchartsUIType>();
const qualityChartRef = ref<EchartsUIType>();
const completedChartRef = ref<EchartsUIType>();
const rateChartRef = ref<EchartsUIType>();
const nodeChartRef = ref<EchartsUIType>();
const monthlyChartRef = ref<EchartsUIType>();

const deptChart = useEcharts(deptChartRef);
const qualityChart = useEcharts(qualityChartRef);
const completedChart = useEcharts(completedChartRef);
const rateChart = useEcharts(rateChartRef);
const nodeChart = useEcharts(nodeChartRef);
const monthlyChart = useEcharts(monthlyChartRef);

const efficiencyIndexPercent = computed(() => {
  const value = overview.value?.efficiencyIndex;
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Number((value <= 1 ? value * 100 : value).toFixed(1));
});

function round(value?: number) {
  return Number.isFinite(value) ? Number(Number(value).toFixed(1)) : 0;
}

function filterDept(input: string, option: any) {
  return String(option?.label ?? '').includes(input);
}

function buildParams() {
  const [start, end] = dateRange.value || [];
  const startTime = (start || dayjs().startOf('month')).format('YYYY-MM-DD HH:mm:ss');
  const endTime = (end || dayjs().endOf('month')).format('YYYY-MM-DD HH:mm:ss');
  return {
    orgId: orgId.value,
    startOfMonth: startTime,
    startOfNextMonth: endTime,
  };
}

async function loadDeptOptions() {
  try {
    const tree: any[] = (await getOrgTree()) || [];
    const list: { label: string; value: string }[] = [];
    const walk = (nodes: any[]) => {
      for (const node of nodes) {
        if (node.sourceType !== '1') {
          list.push({ label: node.title || node.name || node.shortName, value: node.id });
        }
        if (Array.isArray(node.children)) {
          walk(node.children);
        }
      }
    };
    walk(tree);
    deptOptions.value = list;
  } catch {
    deptOptions.value = [];
  }
}

async function loadAll() {
  const params = buildParams();
  const [efficiency, deptStats, quality, completed, rate, monthly, node] =
    await Promise.all([
      getCurrentMonthEfficiencyData(params as any).catch(() => null),
      getDeptEfficiencySharding(params as any).catch(() => null),
      getDeptProcessStats(params as any).catch(() => null),
      getFishedCompletedStats(params as any).catch(() => []),
      getTopProcDefByCompletionRate(params as any).catch(() => []),
      getDeptMonthlyStats(params as any).catch(() => []),
      params.orgId
        ? getDeptEfficiencyNode(params as any).catch(() => null)
        : Promise.resolve(null),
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
      { data: monthlyList.map((item) => item.launchProcessCount ?? 0), name: '发起流程数', type: 'line' },
      { data: monthlyList.map((item) => item.completedProcessCount ?? 0), name: '完成流程数', type: 'line' },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: { data: monthlyList.map((item) => item.month), type: 'category' },
    yAxis: { type: 'value' },
  });

  const nodeList: any[] = (node as any)?.subDeptStats || [];
  await nodeChart.renderEcharts(
    barOption(
      nodeList.map((item) => item.subDeptName || '-'),
      nodeList.map((item) => round(item.avgDuration)),
      '平均耗时(小时)',
    ),
  );
  if (!params.orgId) {
    message.info('选择部门后可查看节点时效监控');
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
    xAxis: { axisLabel: { interval: 0, rotate: 25 }, data: names, type: 'category' },
    yAxis: { type: 'value' },
  };
}

onMounted(async () => {
  await loadDeptOptions();
  await loadAll();
});
</script>
