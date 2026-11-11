<template>
  <Card title="销售统计" :loading="loading">
    <EchartsUI ref="chartRef" :height="height" :width="width" />
  </Card>
</template>
<script lang="ts" setup>
import type { PropType, Ref } from 'vue';
import { ref, watch } from 'vue';

  import { Card } from 'ant-design-vue';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import type { EchartsUIType } from '@vben/plugins/echarts';

  const props = defineProps({
    loading: Boolean,
    width: {
      type: String as PropType<string>,
      default: '100%',
    },
    height: {
      type: String as PropType<string>,
      default: '400px',
    },
  });

  const chartRef = ref<EchartsUIType>();
  const { renderEcharts } = useEcharts(chartRef);
  watch(
    () => props.loading,
    () => {
      if (props.loading) {
        return;
      }
      renderEcharts({
        legend: {
          bottom: 0,
          data: ['Visits', 'Sales'],
        },
        tooltip: {},
        radar: {
          radius: '60%',
          splitNumber: 8,
          indicator: [
            {
              name: '2017',
            },
            {
              name: '2017',
            },
            {
              name: '2018',
            },
            {
              name: '2019',
            },
            {
              name: '2020',
            },
            {
              name: '2021',
            },
          ],
        },
        series: [
          {
            type: 'radar',
            symbolSize: 0,
            areaStyle: {
              shadowBlur: 0,
              shadowColor: 'rgba(0,0,0,.2)',
              shadowOffsetX: 0,
              shadowOffsetY: 10,
              opacity: 1,
            },
            data: [
              {
                value: [90, 50, 86, 40, 50, 20],
                name: 'Visits',
                itemStyle: {
                  color: '#b6a2de',
                },
              },
              {
                value: [70, 75, 70, 76, 20, 85],
                name: 'Sales',
                itemStyle: {
                  color: '#67e0e3',
                },
              },
            ],
          },
        ],
      });
    },
    { immediate: true },
  );
</script>
