<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import { Button, message as createMessage, Modal, Space } from 'ant-design-vue';

import {
  downloadNodeAttachmentFile,
  getNodeAttachmentPreviewUrl,
} from '#/api/bpm/nodeAttachment';
import { downloadByData } from '#/utils/file/download';

defineOptions({ name: 'NodeAttachmentPreviewModal' });

const props = defineProps({
  open: { type: Boolean, default: false },
  fileId: { type: String, default: '' },
  fileName: { type: String, default: '' },
  title: { type: String, default: '' },
});
const emit = defineEmits(['update:open']);

const loading = ref(false);
const downloading = ref(false);
const previewUrl = ref('');
const errorMessage = ref('');
const loadedFileName = ref('');

const modalTitle = computed(() => props.title || '附件预览');
const displayFileName = computed(
  () => props.fileName || loadedFileName.value || '附件',
);

async function loadPreview() {
  if (!props.open || !props.fileId) return;
  loading.value = true;
  errorMessage.value = '';
  previewUrl.value = '';
  try {
    const res: any = await getNodeAttachmentPreviewUrl(props.fileId);
    previewUrl.value = res?.url || '';
    loadedFileName.value = res?.fileName || '';
    if (!previewUrl.value) {
      errorMessage.value = '未获取到预览地址';
    }
  } catch (error: any) {
    console.error(error);
    errorMessage.value = error?.message || '获取预览地址失败';
  } finally {
    loading.value = false;
  }
}

function handleClose() {
  previewUrl.value = '';
  errorMessage.value = '';
  emit('update:open', false);
}

function openNewWindow() {
  if (previewUrl.value) {
    window.open(previewUrl.value, '_blank', 'noopener,noreferrer');
  }
}

async function handleDownload() {
  if (!props.fileId) return;
  try {
    downloading.value = true;
    const res: any = await downloadNodeAttachmentFile(props.fileId);
    const blob = res?.data;
    if (blob instanceof Blob) {
      downloadByData(blob, displayFileName.value);
    } else {
      createMessage.warning('下载失败，未获取到文件流');
    }
  } catch (error: any) {
    console.error(error);
    createMessage.error(error?.message || '下载失败');
  } finally {
    downloading.value = false;
  }
}

watch(
  () => [props.open, props.fileId],
  () => {
    if (props.open) loadPreview();
  },
);
</script>

<template>
  <Modal
    :open="open"
    :title="modalTitle"
    :footer="null"
    width="86vw"
    :destroy-on-close="true"
    wrap-class-name="node-attachment-preview-modal"
    @cancel="handleClose"
  >
    <div
      class="preview-toolbar mb-[8px] flex items-center justify-between gap-[12px]"
    >
      <span
        class="preview-file-name min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold text-[#1d2129]"
        :title="displayFileName"
        >{{ displayFileName }}</span>
      <Space size="small">
        <Button size="small" :disabled="!previewUrl" @click="openNewWindow">
          新窗口打开
        </Button>
        <Button size="small" :loading="downloading" @click="handleDownload">
          下载
        </Button>
        <Button size="small" type="primary" @click="handleClose">关闭</Button>
      </Space>
    </div>
    <div
      class="preview-tip mb-[10px] rounded-[6px] bg-[#f7f8fa] p-[6px_10px] text-[12px] text-[#86909c]"
    >
      在线预览使用 OSS 文件预览服务；若无法预览，请点击下载查看。
    </div>
    <div
      class="preview-body relative h-[68vh] overflow-hidden rounded-[8px] border border-[#eef0f4] bg-[#f7f8fa]"
      v-loading="loading"
    >
      <iframe
        v-if="previewUrl"
        :src="previewUrl"
        class="preview-frame h-full w-full bg-white"
        frameborder="0"
        allowfullscreen
      ></iframe>
      <div
        v-else-if="!loading"
        class="preview-empty flex h-full flex-col items-center justify-center p-[24px] text-center"
      >
        <ExclamationCircleOutlined
          class="preview-empty-icon text-[32px] text-[#fa8c16]"
        />
        <div
          class="preview-empty-title mt-[12px] text-[15px] font-semibold text-[#1d2129]"
        >
          暂无法在线预览该文件
        </div>
        <div
          class="preview-empty-desc mb-[14px] mt-[6px] text-[12px] text-[#86909c]"
        >
          {{ errorMessage || '文件可能已失效或不支持在线预览，请下载查看' }}
        </div>
        <Button
          size="small"
          type="primary"
          :loading="downloading"
          @click="handleDownload"
        >
          下载文件
        </Button>
      </div>
    </div>
  </Modal>
</template>
