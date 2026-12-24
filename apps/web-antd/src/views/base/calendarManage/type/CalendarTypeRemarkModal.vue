<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { updateCalendarTypeRemark } from '#/api/base/calendarManage/calendarType.api';

import { remarkFormSchema } from './calendarType.data';

const emit = defineEmits<{
  onSuccess: [];
}>();

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange: async (isOpen: boolean) => {
    if (isOpen) {
      const values = (modalApi.getData() || {}) as Record<string, any>;
      await formApi.reset();
      await formApi.setValues({ id: values.id, remark: values.remark });
      modalApi.setState({ loading: false, confirmLoading: false });
    }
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
  schema: remarkFormSchema,
  wrapperClass: 'grid-cols-1',
});

async function handleSubmit() {
  modalApi.setState({ loading: true, confirmLoading: true });
  const { valid } = await formApi.validate();
  if (valid) {
    try {
      const values = await formApi.getValues();
      const { msg, success } = await updateCalendarTypeRemark(values);
      if (success) {
        message.success(msg);
        modalApi.close();
        emit('onSuccess');
      } else {
        message.error(msg);
      }
    } catch (error: any) {
      message.error(error?.message || '保存失败');
    } finally {
      modalApi.setState({ loading: false, confirmLoading: false });
    }
    return;
  }
  modalApi.setState({ loading: false, confirmLoading: false });
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[600px]">
    <BasicForm />
  </BasicModal>
</template>
