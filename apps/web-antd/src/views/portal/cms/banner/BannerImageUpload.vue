<script lang="ts" setup>
import type { UploadFile, UploadProps } from 'ant-design-vue';

import { ref, watch } from 'vue';

import { PlusOutlined } from '@ant-design/icons-vue';
import { message, Modal, Upload } from 'ant-design-vue';

import { uploadFile } from '#/api/core/upload';

defineOptions({ name: 'BannerImageUpload' });

const props = defineProps({
  value: { default: undefined, type: [String, Array] as any },
  accept: { default: '.png,.jpg,.jpeg', type: String },
  listType: { default: 'picture-card', type: String },
  maxNumber: { default: 1, type: Number },
  maxSize: { default: 2, type: Number },
  multiple: { default: false, type: Boolean },
  disabled: { default: false, type: Boolean },
  helpText: { default: '', type: String },
});
const emit = defineEmits(['update:value', 'change']);

const fileList = ref<UploadProps['fileList']>([]);
const previewOpen = ref(false);
const previewImageUrl = ref('');
const previewTitle = ref('');
const isInnerOperate = ref(false);
const isFirstRender = ref(true);

watch(
  () => props.value,
  (v) => {
    if (isInnerOperate.value) {
      isInnerOperate.value = false;
      return;
    }
    const value: string[] = [];
    if (v) {
      const list = Array.isArray(v) ? v : [v];
      list.forEach((item) => {
        if (typeof item === 'string' && item) {
          value.push(item);
        }
      });
      fileList.value = value.map((item, i) => ({
        uid: `${-i}`,
        name: item.slice(item.lastIndexOf('/') + 1),
        status: 'done',
        url: item,
      })) as UploadProps['fileList'];
    } else {
      fileList.value = [];
    }
    if (!isFirstRender.value) {
      const result = resolveValue(value);
      emit('update:value', result);
      emit('change', result);
    }
    isFirstRender.value = false;
  },
  { immediate: true, deep: true },
);

function resolveValue(value: string[]) {
  if (value.length === 0) return undefined;
  return props.multiple ? value : value[0];
}

function getValue() {
  return (fileList.value || [])
    .filter((item) => item?.status === 'done')
    .map((item: any) => {
      const response = item?.response;
      const responseUrl =
        typeof response === 'string'
          ? response
          : (response?.data ?? response?.url);
      return item?.url || item?.preview || responseUrl;
    })
    .filter(Boolean);
}

function emitValue() {
  const value = getValue();
  const result = resolveValue(value);
  isInnerOperate.value = true;
  emit('update:value', result);
  emit('change', result);
}

const beforeUpload = (file: File) => {
  const isLt = file.size / 1024 / 1024 > props.maxSize;
  if (isLt) {
    message.error(`文件大小不能超过 ${props.maxSize}M`);
    return Upload.LIST_IGNORE;
  }
  return true;
};

async function customRequest(info: any) {
  try {
    await uploadFile({
      file: info.file as File,
      onSuccess: (data) => {
        info.onSuccess?.(data);
        const responseUrl =
          typeof data === 'string' ? data : (data?.data ?? data?.url);
        const target = (fileList.value || []).find(
          (item) => item?.uid === info.file.uid,
        );
        if (target && responseUrl) {
          target.url = responseUrl;
          target.response = data;
        }
        emitValue();
      },
      onError: (error) => info.onError?.(error),
      onProgress: (progress) => info.onProgress?.(progress),
    });
  } catch (error) {
    info.onError?.(error as Error);
  }
}

function getBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.addEventListener('load', () => resolve(reader.result as string));
    reader.addEventListener('error', reject);
  });
}

async function handlePreview(file: UploadFile) {
  if (!file.url && !file.preview && file.originFileObj) {
    file.preview = await getBase64(file.originFileObj);
  }
  previewImageUrl.value = file.url || file.preview || '';
  previewOpen.value = true;
  previewTitle.value =
    file.name ||
    previewImageUrl.value.slice(previewImageUrl.value.lastIndexOf('/') + 1);
}

function handleRemove() {
  emitValue();
}

function handleCancel() {
  previewOpen.value = false;
  previewTitle.value = '';
}
</script>
<template>
  <div>
    <Upload
      v-bind="$attrs"
      v-model:file-list="fileList"
      :list-type="listType"
      :accept="accept"
      :multiple="multiple"
      :max-count="maxNumber"
      :before-upload="beforeUpload"
      :custom-request="customRequest"
      :disabled="disabled"
      @preview="handlePreview"
      @remove="handleRemove"
    >
      <div v-if="fileList && fileList.length < maxNumber">
        <PlusOutlined />
        <div class="mt-2">上传</div>
      </div>
    </Upload>
    <Modal
      :open="previewOpen"
      :title="previewTitle"
      :footer="null"
      @cancel="handleCancel"
    >
      <img alt="" class="w-full" :src="previewImageUrl" />
    </Modal>
    <div v-if="helpText" class="mt-1 text-xs text-secondary-foreground/60">
      {{ helpText }}
    </div>
  </div>
</template>
<style lang="less">
.banner-img-view {
  width: 400px !important;
  height: 200px !important;
  overflow: hidden;

  .ant-upload-list-item-container,
  .ant-upload-select-picture-card {
    width: 100% !important;
    height: 200px !important;
  }
}

.ant-upload-select-picture-card i {
  color: #999;
  font-size: 32px;
}

.ant-upload-select-picture-card .ant-upload-text {
  margin-top: 8px;
  color: #666;
  pointer-events: none;
}
</style>
