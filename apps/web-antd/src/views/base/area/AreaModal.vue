<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { saveOrUpdate } from '#/api/base/area';

import { formSchema } from './area.data';

const emit = defineEmits(['success']);

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange: async (isOpen: boolean) => {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>();
      await formApi.reset();
      await formApi.setValues(values || {});
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
  onConfirm() {
    handleSubmit();
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      // class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: formSchema,
  wrapperClass: 'grid-cols-1',
});

async function handleSubmit() {
  modalApi.setState({ loading: true, confirmLoading: true });
  try {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    const { success, msg } = await saveOrUpdate(values);
    if (success) {
      message.success(msg);
      modalApi.close();
      emit('success');
    } else {
      message.error(msg);
    }
  } catch (error) {
    console.error(error);
    message.error(error.message);
  } finally {
    modalApi.setState({ loading: false, confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal>
    <BasicForm />
  </BasicModal>
</template>
