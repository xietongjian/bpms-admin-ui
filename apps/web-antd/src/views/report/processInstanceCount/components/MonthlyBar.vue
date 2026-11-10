<script setup lang="ts">
/**
 * @desc MonthlyBar
 * @author DragonTeam <https://www.bpmport.com>
 * @since 2024/10/11 15:47
 */
import type { Ref } from 'vue';
import { nextTick, ref, watch } from 'vue';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import type { EchartsUIType } from '@vben/plugins/echarts';
import {
  getInstanceCountsForOneMonth,
  getTaskCountsForOneMonth,
} from '#/api/report/processInstanceCount';
import OneDayLine from '#/views/report/processInstanceCount/components/OneDayLine.vue';

defineOptions({ name: 'MonthlyBar' });

const props = defineProps({
  requester: {
    type: String as PropType<string>,
    required: true,
  },
  params: {
    type: Object as PropType<any>,
    default: () => ({}),
  },
  showBack: {
    type: Boolean as PropType<boolean>,
    default: false,
  },
});

const emit = defineEmits(['click']);

const month = ref('');
const activeDay = ref('');
const showDaysChart = ref(false);
const chartLoading = ref(true);
const chartRef = ref<EchartsUIType>();
const { renderEcharts, getChartInstance } = useEcharts(chartRef);

const baseOptions = {
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow',
      label: {
        show: true,
        backgroundColor: '#333',
      },
    },
  },
  legend: {
    textStyle: { color: '#ccc' },
  },
  yAxis: {
    splitLine: { show: false },
    axisLine: {
      lineStyle: { color: '#ccc' },
    },
  },
};

async function fetchData() {
  try {
    const { formName = '', modelKey = '', date: presetDate } = props.params;
    const date = (month.value = presetDate?.slice(0, 10));

    if (date) {
      showDaysChart.value = false;

      const requestMethod =
        props.requester === 'task'
          ? getTaskCountsForOneMonth
          : getInstanceCountsForOneMonth;

      const data = await requestMethod({ formName, modelKey, date });

      await nextTick();
      await renderEcharts({
        ...baseOptions,
        xAxis: {
          name: '日期',
          data: data.map((d) => d.date),
          axisLine: {
            lineStyle: {
              color: '#ccc',
            },
          },
        },
        series: [
          {
            name: '总量',
            type: 'bar',
            barWidth: 10,
            itemStyle: {
              borderRadius: 5,
              color: {
                colorStops: [
                  { color: '#14c8d4', offset: 0 },
                  { color: '#43eec6', offset: 1 },
                ],
                type: 'linear',
                x: 0,
                x2: 0,
                y: 0,
                y2: 1,
              },
            },
            data: data.map((d) => d.count),
          },
        ],
      });

      getChartInstance()?.on('dblclick', (params) => {
        showDaysChart.value = true;
        activeDay.value = params.name;
      });
    }
  } catch (e) {
    console.error(e);
  } finally {
    chartLoading.value = false;
  }
}

function handleBack() {
  emit('click');
}

watch(() => props.params, fetchData, { immediate: true, deep: true });
</script>

<template>
  <div
    class="report-chart w-full h-full absolute left-0 top-0"
    v-loading="chartLoading"
  >
    <div
      class="report-chart-back absolute left-0 top-0 z-10 p-2 rounded-br-lg bg-slate-500/50 text-white flex"
    >
      <div v-if="showBack" class="mr-4 cursor-pointer" @click="handleBack">
        返回
      </div>
      <div>{{ month }}</div>
    </div>
    <EchartsUI
      ref="chartRef"
      class="w-full h-full"
      height="100%"
      width="100%"
    />

    <OneDayLine
      v-if="showDaysChart"
      :requester="requester"
      :params="{ ...params, date: activeDay }"
      class="z-100"
      show-back
      @click="showDaysChart = false"
    />
  </div>
</template>
