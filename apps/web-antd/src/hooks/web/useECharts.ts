import type { EChartsOption } from 'echarts';
import type { Ref } from 'vue';

import { nextTick, onBeforeUnmount, ref, unref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { echarts } from '@vben/plugins/echarts';
import { useDebounceFn, useResizeObserver } from '@vueuse/core';

/**
 * 基于 vben5 `@vben/plugins/echarts` 与 `usePreferences` 的 ECharts 适配hook，
 * 兼容旧项目的 setOptions(options) 调用方式，并自动响应暗黑模式与容器尺寸变化。
 */
export function useECharts(
  elRef: Ref<HTMLDivElement | null>,
  theme: 'dark' | 'light' | 'default' = 'default',
) {
  const { isDark } = usePreferences();
  let chartInstance: echarts.ECharts | null = null;
  const cacheOptions = ref<EChartsOption>({});

  const getDarkMode = () => (theme === 'default' ? isDark.value : theme === 'dark');

  function resize() {
    chartInstance?.resize({
      animation: { duration: 300, easing: 'quadraticIn' },
    });
  }
  const resizeFn = useDebounceFn(resize, 200);

  function initCharts() {
    const el = unref(elRef);
    if (!el) return;
    chartInstance = echarts.init(el, getDarkMode() ? 'dark' : null);
  }

  function destroyCharts() {
    chartInstance?.dispose();
    chartInstance = null;
  }

  function setOptions(options: EChartsOption, clear = true): Promise<void> {
    cacheOptions.value = options;
    return new Promise((resolve) => {
      void nextTick(() => {
        const el = unref(elRef);
        if (!el || el.offsetHeight === 0) {
          setTimeout(() => {
            void setOptions(options, clear).then(resolve);
          }, 30);
          return;
        }
        if (chartInstance && chartInstance.getDom() !== el) {
          destroyCharts();
        }
        if (!chartInstance) initCharts();
        if (!chartInstance) {
          resolve();
          return;
        }
        if (clear) chartInstance.clear();
        chartInstance.setOption({
          backgroundColor: 'transparent',
          ...options,
        });
        resolve();
      });
    });
  }

  useResizeObserver(elRef, resizeFn);
  watch(isDark, () => {
    if (chartInstance) {
      destroyCharts();
      initCharts();
      void setOptions(cacheOptions.value);
    }
  });
  onBeforeUnmount(() => destroyCharts());

  return { setOptions, resize, destroyCharts };
}
