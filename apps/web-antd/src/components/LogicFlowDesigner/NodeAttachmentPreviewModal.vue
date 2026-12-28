<template>
  <Modal
    :open="open"
    :title="modalTitle"
    :footer="null"
    width="86vw"
    :destroyOnClose="true"
    wrapClassName="node-attachment-preview-modal"
    @cancel="handleClose"
  >
    <div class="preview-toolbar">
      <span class="preview-file-name" :title="displayFileName">{{ displayFileName }}</span>
      <Space size="small">
        <Button size="small" :disabled="!previewUrl" @click="openNewWindow">新窗口打开</Button>
        <Button size="small" :loading="downloading" @click="handleDownload">下载</Button>
        <Button size="small" type="primary" @click="handleClose">关闭</Button>
      </Space>
    </div>
    <div class="preview-tip">
      在线预览使用 OSS 文件预览服务；若无法预览，请点击下载查看。
    </div>
    <div class="preview-body" v-loading="loading">
      <iframe
        v-if="previewUrl"
        :src="previewUrl"
        class="preview-frame"
        frameborder="0"
        allowfullscreen
      ></iframe>
      <div v-else-if="!loading" class="preview-empty">
        <ExclamationCircleOutlined class="preview-empty-icon" />
        <div class="preview-empty-title">暂无法在线预览该文件</div>
        <div class="preview-empty-desc">{{
          errorMessage || '文件可能已失效或不支持在线预览，请下载查看'
        }}</div>
        <Button size="small" type="primary" :loading="downloading" @click="handleDownload">
          下载文件
        </Button>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { Button, Modal, Space } from 'ant-design-vue';
  import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
  import {
    downloadNodeAttachmentFile,
    getNodeAttachmentPreviewUrl,
  } from '#/api/bpm/nodeAttachment';
  import { downloadByData } from '#/utils/file/download';
  import { message as createMessage } from 'ant-design-vue';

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
  const displayFileName = computed(() => props.fileName || loadedFileName.value || '附件');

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
    } catch (e: any) {
      console.error(e);
      errorMessage.value = e?.message || '获取预览地址失败';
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
    } catch (e: any) {
      console.error(e);
      createMessage.error(e?.message || '下载失败');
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

<style scoped lang="less">
  .preview-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
  }

  .preview-file-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 600;
    color: #1d2129;
  }

  .preview-tip {
    margin-bottom: 10px;
    padding: 6px 10px;
    font-size: 12px;
    color: #86909c;
    background: #f7f8fa;
    border-radius: 6px;
  }

  .preview-body {
    position: relative;
    height: 68vh;
    background: #f7f8fa;
    border: 1px solid #eef0f4;
    border-radius: 8px;
    overflow: hidden;
  }

  .preview-frame {
    width: 100%;
    height: 100%;
    background: #fff;
  }

  .preview-empty {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px;
    text-align: center;
  }

  .preview-empty-icon {
    font-size: 32px;
    color: #fa8c16;
  }

  .preview-empty-title {
    margin-top: 12px;
    font-size: 15px;
    font-weight: 600;
    color: #1d2129;
  }

  .preview-empty-desc {
    margin: 6px 0 14px;
    font-size: 12px;
    color: #86909c;
  }
</style>
