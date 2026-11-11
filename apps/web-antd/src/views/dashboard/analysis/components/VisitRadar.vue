<template>
  <Card title="转化率" :loading="loading">
    <EchartsUI ref="chartRef" :height="height" :width="width" />
  </Card>
</template>
<script lang="ts" setup>
  import { ref, watch } from 'vue';
  
  import { Card } from 'ant-design-vue';
  import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import type { EchartsUIType } from '@vben/plugins/echarts';

  // import { useECharts } from '@/hooks/web/useECharts';

  const props = defineProps({
    loading: Boolean,
    width: {
      type: String as PropType<string>,
      default: '100%',
    },
    height: {
      type: String as PropType<string>,
      default: '300px',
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
          data: ['访问', '购买'],
        },
        tooltip: {},
        radar: {
          radius: '60%',
          splitNumber: 8,
          indicator: [
            {
              name: '电脑',
            },
            {
              name: '充电器',
            },
            {
              name: '耳机',
            },
            {
              name: '手机',
            },
            {
              name: 'Ipad',
            },
            {
              name: '耳机',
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
                name: '访问',
                itemStyle: {
                  color: '#b6a2de',
                },
              },
              {
                value: [70, 75, 70, 76, 20, 85],
                name: '购买',
                itemStyle: {
                  color: '#5ab1ef',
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
