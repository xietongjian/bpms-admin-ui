<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { useVbenModal } from '@vben/common-ui';

import { message, Upload } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { saveOrUpdateSystemInfo } from '#/api/base/systemInfo';

import { formSchema } from './systemInfo.data';

const emit = defineEmits(['success', 'register']);

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const values = (modalApi.getData() || {}) as Recordable<any>;
    await formApi.reset();
    // Upload 的绑定属性名是 fileList（见 adapter/form.ts 的 modelPropNameMap），
    // 表单挂载后再赋值时，适配组件内部的 fileList 只在 setup 初始化一次，
    // 故这里由字段插槽直接把表单值作为 :file-list 传给 antdv Upload。
    await formApi.setValues({
      ...values,
      imgUpload: values.imgUrl
        ? [
            {
              uid: '-1',
              name: 'icon',
              status: 'done',
              url: values.imgUrl,
              thumbUrl: values.imgUrl,
            },
          ]
        : [],
    });
    modalApi.setState({ loading: false, confirmLoading: false });
  },
  onConfirm() {
    handleSubmit();
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {},
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: formSchema,
  wrapperClass: 'grid-cols-1',
});

async function handleSubmit() {
  try {
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.setState({ loading: true, confirmLoading: true });
    const values = await formApi.getValues();
    values.imgUrl =
      values.imgUpload && values.imgUpload.length > 0
        ? values.imgUpload[0].response || values.imgUpload[0].url
        : '';
    const { success, msg } = await saveOrUpdateSystemInfo(values);
    if (success) {
      message.success(msg);
      modalApi.close();
      emit('success');
    }
  } finally {
    modalApi.setState({ loading: false, confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal>
    <BasicForm>
      <template #imgUpload="{ componentProps, modelValue }">
        <Upload v-bind="componentProps" :file-list="modelValue || []">
          <span>请选择图片</span>
        </Upload>
      </template>
    </BasicForm>
  </BasicModal>
</template>
