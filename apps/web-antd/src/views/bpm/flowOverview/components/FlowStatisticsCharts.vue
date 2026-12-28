<template>
  <div class="mb-4 grid grid-cols-2 gap-4 max-[1200px]:grid-cols-1">
    <div
      class="rounded-lg border border-[#e5e8ef] bg-white px-4 py-3.5 dark:border-[#3d3d3d] dark:bg-[#1d1d1d]"
    >
      <div class="text-sm font-semibold text-[#1d2129] dark:text-[#e5e6eb]">
        流程状态分布
      </div>
      <div ref="statusChartRef" class="mt-2 h-[250px] max-[768px]:h-[230px]"></div>
    </div>
    <div
      class="rounded-lg border border-[#e5e8ef] bg-white px-4 py-3.5 dark:border-[#3d3d3d] dark:bg-[#1d1d1d]"
    >
      <div class="text-sm font-semibold text-[#1d2129] dark:text-[#e5e6eb]">
        体系流程分布
      </div>
      <div ref="systemChartRef" class="mt-2 h-[250px] max-[768px]:h-[230px]"></div>
    </div>
    <div
      class="rounded-lg border border-[#e5e8ef] bg-white px-4 py-3.5 dark:border-[#3d3d3d] dark:bg-[#1d1d1d]"
    >
      <div class="text-sm font-semibold text-[#1d2129] dark:text-[#e5e6eb]">
        责任部门流程分布
      </div>
      <div ref="deptChartRef" class="mt-2 h-[250px] max-[768px]:h-[230px]"></div>
    </div>
    <div
      class="rounded-lg border border-[#e5e8ef] bg-white px-4 py-3.5 dark:border-[#3d3d3d] dark:bg-[#1d1d1d]"
    >
      <div class="text-sm font-semibold text-[#1d2129] dark:text-[#e5e6eb]">
        近 12 个月发布趋势
      </div>
      <div ref="trendChartRef" class="mt-2 h-[250px] max-[768px]:h-[230px]"></div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref, watch } from 'vue';
  import { usePreferences } from '@vben/preferences';
  import type { Ref } from 'vue';
  import { useECharts } from '#/hooks/web/useECharts';
  import type { FlowOverviewData } from '#/api/bpm/flowOverview';

  defineOptions({ name: 'FlowStatisticsCharts' });
  const props = defineProps<{
    overview: FlowOverviewData;
  }>();

  const { isDark } = usePreferences();

  const statusChartRef = ref<HTMLDivElement | null>(null) as Ref<HTMLDivElement>;
  const systemChartRef = ref<HTMLDivElement | null>(null) as Ref<HTMLDivElement>;
  const deptChartRef = ref<HTMLDivElement | null>(null) as Ref<HTMLDivElement>;
  const trendChartRef = ref<HTMLDivElement | null>(null) as Ref<HTMLDivElement>;

  const { setOptions: setStatusOptions } = useECharts(statusChartRef);
  const { setOptions: setSystemOptions } = useECharts(systemChartRef);
  const { setOptions: setDeptOptions } = useECharts(deptChartRef);
  const { setOptions: setTrendOptions } = useECharts(trendChartRef);

  /** 亮 / 暗主题下的图表配色 */
  const colors = computed(() =>
    isDark.value
      ? {
          axis: '#9aa3b2',
          axisLine: '#3d3d3d',
          title: '#e5e6eb',
          sub: '#86909c',
          legend: '#9aa3b2',
          pieBorder: '#1d1d1d',
          barBg: '#3d3d3d',
          splitLine: '#2e2e2e',
        }
      : {
          axis: '#4e5969',
          axisLine: '#e5e8ef',
          title: '#1d2129',
          sub: '#86909c',
          legend: '#4e5969',
          pieBorder: '#ffffff',
          barBg: '#b8dcff',
          splitLine: '#eef0f4',
        },
  );

  const axisLabelStyle = computed(() => ({
    color: colors.value.axis,
    fontSize: 11,
  }));
  const splitLineStyle = computed(() => ({
    lineStyle: {
      color: colors.value.splitLine,
      type: 'dashed' as const,
    },
  }));

  function updateCharts() {
    const data = props.overview;
    if (!data) return;
    const stats = data.statistics;

    const statusData = [
      { name: '已发布', value: stats.publishedCount },
      { name: '审批中', value: stats.reviewingCount },
      { name: '已驳回', value: stats.rejectedCount },
      { name: '草稿', value: stats.draftCount },
    ];
    const statusCountMap: Record<string, number> = {};
    statusData.forEach((item) => {
      statusCountMap[item.name] = item.value;
    });
    setStatusOptions({
      color: ['#00b42a', '#0096f5', '#f53f3f', '#ff9a2e'],
      tooltip: { trigger: 'item', formatter: '{b}：{c} 条（{d}%）' },
      title: {
        text: String(stats.businessFlowCount),
        subtext: '流程总数',
        left: 'center',
        top: '33%',
        textStyle: {
          fontSize: 24,
          fontWeight: 700,
          color: colors.value.title,
        },
        subtextStyle: {
          fontSize: 11,
          color: colors.value.sub,
        },
        itemGap: 2,
      },
      legend: {
        bottom: 0,
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: colors.value.legend, fontSize: 12 },
        formatter: (name: string) => `${name} ${statusCountMap[name] ?? 0}`,
      },
      series: [
        {
          type: 'pie',
          radius: ['58%', '74%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: false,
          label: { show: false },
          labelLine: { show: false },
          itemStyle: {
            borderColor: colors.value.pieBorder,
            borderWidth: 2,
          },
          data: statusData,
        },
      ],
    });

    const systems = [...(data.systems || [])]
      .sort((a, b) => b.businessFlowCount - a.businessFlowCount)
      .slice(0, 8)
      .reverse();
    setSystemOptions({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: {
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: colors.value.legend, fontSize: 12 },
      },
      grid: { left: 12, right: 20, top: 16, bottom: 30, containLabel: true },
      xAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: axisLabelStyle.value,
        splitLine: splitLineStyle.value,
      },
      yAxis: {
        type: 'category',
        data: systems.map((item) => item.name),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: colors.value.axis,
          fontSize: 11,
          width: 96,
          overflow: 'truncate',
        },
      },
      series: [
        {
          name: '流程总数',
          type: 'bar',
          barMaxWidth: 12,
          barGap: '20%',
          itemStyle: { color: colors.value.barBg, borderRadius: [0, 4, 4, 0] },
          data: systems.map((item) => item.businessFlowCount),
        },
        {
          name: '已发布',
          type: 'bar',
          barMaxWidth: 12,
          itemStyle: { color: '#0096f5', borderRadius: [0, 4, 4, 0] },
          data: systems.map((item) => item.publishedCount),
        },
      ],
    });

    const depts = [...(data.departmentStatistics || [])]
      .sort((a, b) => b.totalCount - a.totalCount)
      .slice(0, 8)
      .reverse();
    setDeptOptions({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: {
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: colors.value.legend, fontSize: 12 },
      },
      grid: { left: 12, right: 20, top: 16, bottom: 30, containLabel: true },
      xAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: axisLabelStyle.value,
        splitLine: splitLineStyle.value,
      },
      yAxis: {
        type: 'category',
        data: depts.map((item) => item.deptName || '未设置部门'),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: colors.value.axis,
          fontSize: 11,
          width: 96,
          overflow: 'truncate',
        },
      },
      series: [
        {
          name: '流程总数',
          type: 'bar',
          barMaxWidth: 12,
          barGap: '20%',
          itemStyle: { color: colors.value.barBg, borderRadius: [0, 4, 4, 0] },
          data: depts.map((item) => item.totalCount),
        },
        {
          name: '已发布',
          type: 'bar',
          barMaxWidth: 12,
          itemStyle: { color: '#0096f5', borderRadius: [0, 4, 4, 0] },
          data: depts.map((item) => item.publishedCount),
        },
      ],
    });

    const trend = data.publishTrend || [];
    setTrendOptions({
      tooltip: { trigger: 'axis' },
      grid: { left: 12, right: 20, top: 20, bottom: 24, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: trend.map((item) => item.month),
        axisLine: { lineStyle: { color: colors.value.axisLine } },
        axisTick: { show: false },
        axisLabel: { ...axisLabelStyle.value, rotate: 35 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: axisLabelStyle.value,
        splitLine: splitLineStyle.value,
      },
      series: [
        {
          name: '发布版本数',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          lineStyle: { color: '#0096f5', width: 2 },
          itemStyle: { color: '#0096f5' },
          areaStyle: {
            color: isDark.value ? 'rgba(77, 184, 255, 0.15)' : 'rgba(0, 150, 245, 0.12)',
          },
          data: trend.map((item) => item.count),
        },
      ],
    });
  }

  onMounted(() => {
    updateCharts();
  });

  watch(
    () => props.overview,
    () => {
      updateCharts();
    },
    { deep: true },
  );

  watch(isDark, () => {
    updateCharts();
  });
</script>
