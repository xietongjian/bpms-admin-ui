<template>
  <Card title="成交占比" :loading="loading">
    <EchartsUI ref="chartRef" :height="height" :width="width" />
  </Card>
</template>
<script lang="ts" setup>
  import { ref, watch } from 'vue';
    import { Card } from 'ant-design-vue';
  // import { useECharts } from '@/hooks/web/useECharts';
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
        tooltip: {
          trigger: 'item',
        },

        series: [
          {
            name: '访问来源',
            type: 'pie',
            radius: '80%',
            center: ['50%', '50%'],
            color: ['#5ab1ef', '#b6a2de', '#67e0e3', '#2ec7c9'],
            data: [
              { value: 500, name: '电子产品' },
              { value: 310, name: '服装' },
              { value: 274, name: '化妆品' },
              { value: 400, name: '家居' },
            ].sort(function (a, b) {
              return a.value - b.value;
            }),
            roseType: 'radius',
            animationType: 'scale',
            animationEasing: 'exponentialInOut',
            animationDelay: function () {
              return Math.random() * 400;
            },
          },
        ],
      });
    },
    { immediate: true },
  );
</script>
