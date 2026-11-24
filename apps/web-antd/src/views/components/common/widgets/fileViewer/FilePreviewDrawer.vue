<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { ArrowsAltOutlined, ShrinkOutlined } from '@ant-design/icons-vue';

import { downloadFile } from '#/api/sys/download';
import { downloadByOnlineUrl } from '#/utils/file/download';

import FilePreviewContainer from './FilePreviewContainer.vue';

const filePath = ref('');
const fileName = ref('');
const fileType = ref('');
const maximizedWindow = ref(false);
const filePreviewContainerRef = ref();

const [BasicDrawer, drawerApi] = useVbenDrawer({
  showConfirmButton: false,
  closeOnClickModal: true,
  destroyOnClose: true,
  zIndex: 1200,
  cancelText: '关闭',
  onCancel() {
    drawerApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = drawerApi.getData() as Record<string, any> | undefined;
    if (!data) return;
    filePath.value = data.filePath ?? '';
    fileName.value = data.fileName ?? '';
    fileType.value = data.fileType ?? '';
    maximizedWindow.value = false;
  },
});

function handleChangeWindow() {
  drawerApi.setState({ width: maximizedWindow.value ? '60%' : '100%' } as any);
  maximizedWindow.value = !maximizedWindow.value;
}

function doDownload() {
  if (['BMP', 'GIF', 'JPEG', 'JPG', 'PNG'].includes(fileType.value)) {
    downloadByOnlineUrl(filePath.value, fileName.value);
  } else {
    downloadFile({ path: filePath.value, name: fileName.value });
  }
}

function doPrint() {
  if (['BMP', 'GIF', 'JPEG', 'JPG', 'PNG'].includes(fileType.value)) {
    downloadByOnlineUrl(filePath.value, fileName.value);
  } else {
    filePreviewContainerRef.value?.handlePrint();
  }
}

defineExpose(drawerApi);
</script>
<template>
  <BasicDrawer
    class="file-viewer-container"
    :show-confirm-button="false"
    cancel-text="关闭"
    width="60%"
    destroy-on-close
  >
    <template #title>
      <div class="flex items-center justify-between">
        <div>预览：{{ fileName }}</div>
        <div class="space-x-4">
          <a class="cursor-pointer" @click="doPrint">打印</a>
          <a class="cursor-pointer" @click="doDownload">下载</a>
          <a
            class="cursor-pointer"
            :title="maximizedWindow ? '还原' : '最大化'"
            @click="handleChangeWindow"
          >
            <ShrinkOutlined v-if="maximizedWindow" />
            <ArrowsAltOutlined v-else />
          </a>
        </div>
      </div>
    </template>
    <FilePreviewContainer
      ref="filePreviewContainerRef"
      :file-name="fileName"
      :file-path="filePath"
      :file-type="fileType"
    />
  </BasicDrawer>
</template>
