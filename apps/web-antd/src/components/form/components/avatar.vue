<script setup lang="ts">
import { useVModel } from '@vueuse/core';
import { Upload } from 'ant-design-vue';

// import { uploadFile } from '#/api/sys/file-info';
import { Icon } from '#/components/icon';

defineOptions({
  inheritAttrs: false,
});
const props = defineProps({
  value: {
    type: String,
    default: '',
  },
});
const emits = defineEmits(['update:value']);
const mValue = useVModel(props, 'value', emits, {
  defaultValue: props.value,
  passive: true,
});
const customRequest = (e: any) => {
  /* uploadFile({
    file: e.file,
  }).then((data: any) => {
    mValue.value = data.fullUrl;
  });*/
};
const handleRemove = (e: Event) => {
  e.stopPropagation();
  mValue.value = '';
};
</script>
<template>
  <Upload
    :custom-request="customRequest"
    :show-upload-list="false"
    list-type="picture-card"
  >
    <div
      v-if="mValue"
      class="m-avatar-wrap relative h-[102px] [&_.m-avatar-icon-delete]:absolute [&_.m-avatar-icon-delete]:top-0 [&_.m-avatar-icon-delete]:right-0 [&_.m-avatar-icon-delete]:cursor-pointer"
    >
      <Icon
        class="m-avatar-icon-delete"
        icon="ant-design:delete-outlined"
        @click="handleRemove"
      />
      <img :src="value" width="100%" />
    </div>
    <Icon v-else icon="ant-design:plus-outlined" />
  </Upload>
</template>
