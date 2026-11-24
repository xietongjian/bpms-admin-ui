<script lang="ts" setup>
import { nextTick, onMounted, ref, unref } from 'vue';

import { useUserStore } from '@vben/stores';

const props = defineProps({
  frameSrc: {
    type: String,
    default: '/static/file-viewer/dist/index.html',
  },
  fileName: {
    type: String,
    default: '',
  },
  filePath: {
    type: String,
    default: '',
  },
  fileType: {
    type: String,
    default: '',
  },
});

const userStore = useUserStore();
const frameRef = ref();
const isLoaded = ref(false);

function handleLoadSuccess() {
  setTimeout(() => {
    const iframeContentWindow = frameRef.value?.contentWindow as any;
    if (!iframeContentWindow) return;

    const userInfo: any = userStore.userInfo ?? {};
    const waterWord = `${userInfo.realName ?? ''}-${userInfo.mobile ?? ''}`;
    try {
      iframeContentWindow.updateFileType?.('pdf');
      iframeContentWindow.updateWaterWord?.(waterWord);
      iframeContentWindow.updateParentHost?.(window.location.host);
      iframeContentWindow.updateFileSource?.(props.filePath);
    } catch (error) {
      console.warn('Failed to update iframe content:', error);
    }
  }, 500);
}

function init() {
  nextTick(() => {
    const iframe = unref(frameRef);
    if (!iframe) return;
    iframe.addEventListener(
      'load',
      () => {
        handleLoadSuccess();
        isLoaded.value = true;
      },
      { once: true },
    );
  });
}

function handlePrint() {
  setTimeout(() => {
    const iframeContentWindow = frameRef.value?.contentWindow as any;
    if (!iframeContentWindow) return;
    try {
      iframeContentWindow.doPrint?.();
    } catch (error) {
      console.warn('Failed to print file:', error);
    }
  }, 100);
}

onMounted(() => {
  if (isLoaded.value) {
    handleLoadSuccess();
  } else {
    init();
    handleLoadSuccess();
  }
});

defineExpose({ handlePrint });
</script>
<template>
  <div class="h-full w-full">
    <iframe ref="frameRef" class="h-full w-full" :src="frameSrc"></iframe>
  </div>
</template>
