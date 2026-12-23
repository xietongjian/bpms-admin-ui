<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { useWindowSize } from '@vueuse/core';

import ReportDataPreviewContainer from './components/ReportDataPreviewContainer.vue';

defineOptions({ name: 'FormReportPreviewDrawer' });

const { height } = useWindowSize();
const reportInfo = ref<null | Recordable<any>>(null);
const title = computed(() =>
  reportInfo.value?.name ? `报表预览 - ${reportInfo.value.name}` : '报表预览',
);
const tableHeight = computed(() => `${Math.max(height.value - 260, 320)}px`);

const [BasicDrawer, drawerApi] = useVbenDrawer({
  footer: false,
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      reportInfo.value = null;
      return;
    }
    const data = drawerApi.getData() as
      | undefined
      | { record?: Recordable<any> };
    reportInfo.value = data?.record ?? null;
  },
});

defineExpose(drawerApi);
</script>

<template>
  <BasicDrawer class="w-[70%]" :title="title" destroy-on-close>
    <ReportDataPreviewContainer
      :height="tableHeight"
      :report-info="reportInfo"
    />
  </BasicDrawer>
</template>
