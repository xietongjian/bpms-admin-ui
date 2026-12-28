<script lang="ts" setup>
import type { CSSProperties } from 'vue';

import { computed, nextTick, onMounted, ref, unref } from 'vue';

import { useWindowSize } from '@vueuse/core';
import { Spin } from 'ant-design-vue';

import { getViewportOffset } from '#/utils/domUtils';

const props = defineProps({
  frameSrc: {
    type: String,
    default: '',
  },
});
// import { useWindowSizeFn } from '@vben/hooks';

// import { propTypes } from '#/utils/propTypes';
// import { useDesign } from '@/hooks/web/useDesign';

const loading = ref(false);
const topRef = ref(50);
const heightRef = ref(window.innerHeight);
const frameRef = ref<HTMLFrameElement | null>(null);
// const { prefixCls } = useDesign('iframe-page');
useWindowSize(calcHeight, 200, { immediate: true });

const reloadFrame = (src) => {
  const iframe = unref(frameRef);
  return iframe;
};
const getWrapStyle = computed((): CSSProperties => {
  return {
    height: `${unref(heightRef)}px`,
  };
});

function calcHeight() {
  const iframe = unref(frameRef);
  if (!iframe) {
    return;
  }
  let { top } = getViewportOffset(iframe);
  top += 15;
  topRef.value = top;
  heightRef.value = window.innerHeight - top;
  const clientHeight = document.documentElement.clientHeight - top;
  iframe.style.height = `${clientHeight}px`;
}

function hideLoading() {
  loading.value = false;
  calcHeight();
}

function init() {
  nextTick(() => {
    const iframe = unref(frameRef);
    if (!iframe) return;

    const _frame = iframe as any;
    if (_frame.attachEvent) {
      _frame.attachEvent('onload', () => {
        hideLoading();
      });
    } else {
      iframe.addEventListener('load', () => {
        hideLoading();
      });
    }
  });
}
onMounted(() => {
  loading.value = true;
  init();
});

/* export default defineComponent({
    name: 'IFrame',
    components: { Spin },
    props: {
      frameSrc: propTypes.string.def(''),
    },
    setup() {


      return {
        getWrapStyle,
        loading,
        frameRef,
        reloadFrame,
        calcHeight,
        prefixCls,
      };
    },
  });*/
</script>
<template>
  <div class="h-full w-full" :style="getWrapStyle">
    <Spin
      wrapper-class-name="custom-spin-container [&_.ant-spin-container]:!h-full [&_.ant-spin-container]:!w-full"
      :spinning="loading"
      size="large"
      :style="getWrapStyle"
    >
      <iframe
        id="customTaskFormIframe"
        :src="frameSrc"
        class="box-border h-full w-full border-0 bg-card"
        ref="frameRef"
      ></iframe>
    </Spin>
  </div>
</template>
