<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { useAntdDesignTokens } from '@vben/hooks';
import { i18n, localeDirection } from '@vben/locales';
import { preferences, usePreferences } from '@vben/preferences';

import { App, ConfigProvider, theme } from 'ant-design-vue';

import { downloadFile, downloadFileBatch } from '#/api/sys/download';
import { antdLocale } from '#/locales';
import FilePreviewDrawer from '#/views/components/common/widgets/fileViewer/FilePreviewDrawer.vue';

declare global {
  interface Window {
    fileDownload?: (fileName: string, filePath: string) => void;
    fileDownloadBatch?: (fileInfoList: any[]) => Promise<boolean>;
    filePreviewDrawer?: (fileName: string, filePath: string) => void;
  }
}

defineOptions({ name: 'App' });

const { isDark } = usePreferences();
const { tokens } = useAntdDesignTokens();
const direction = computed(() => localeDirection(i18n.global.locale.value));
const filePreviewDrawerRef = ref();

// 对齐原项目挂载的全局附件预览/下载桥接，供流程表单自定义脚本调用
onMounted(() => {
  window.filePreviewDrawer = (fileName, filePath) => {
    filePreviewDrawerRef.value?.setData({ fileName, filePath, fileType: '' });
    filePreviewDrawerRef.value?.open();
  };
  window.fileDownload = (fileName, filePath) => {
    void downloadFile({ name: fileName, path: filePath });
  };
  window.fileDownloadBatch = (fileInfoList) => downloadFileBatch(fileInfoList);
});

const tokenTheme = computed(() => {
  const algorithm = isDark.value
    ? [theme.darkAlgorithm]
    : [theme.defaultAlgorithm];

  // antd 紧凑模式算法
  if (preferences.app.compact) {
    algorithm.push(theme.compactAlgorithm);
  }

  return {
    algorithm,
    token: tokens,
  };
});
</script>

<template>
  <ConfigProvider
    :direction="direction"
    :locale="antdLocale"
    :theme="tokenTheme"
  >
    <App>
      <RouterView />
      <FilePreviewDrawer ref="filePreviewDrawerRef" />
    </App>
  </ConfigProvider>
</template>
