<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { saveOrUpdateMotivateInfo } from '#/api/base/motivateInfo';

import { formSchema } from './motivate.data';

const emit = defineEmits<{
  onSuccess: [];
}>();

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  cancelText: '取消',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = (modalApi.getData() as Record<string, any>) || {};
    formApi.resetForm();
    if (data.isUpdate && data.record) {
      formApi.setValues({ ...data.record });
    } else {
      formApi.setValues({ type: 1 });
    }
    modalApi.setState({ loading: false, confirmLoading: false });
  },
  onConfirm: async () => {
    try {
      modalApi.setState({ loading: true, confirmLoading: true });
      const { valid } = await formApi.validate();
      if (!valid) return;
      const values = await formApi.getValues();
      const { success, msg } = await saveOrUpdateMotivateInfo(values);
      if (success) {
        message.success(msg || '保存成功');
        modalApi.close();
        emit('onSuccess');
      } else {
        message.error(msg || '保存失败');
      }
    } catch (error: any) {
      message.error(error?.message || '保存失败');
    } finally {
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: formSchema,
  wrapperClass: 'grid-cols-1',
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[600px]">
    <BasicForm />
  </BasicModal>
</template>
