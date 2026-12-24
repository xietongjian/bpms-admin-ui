<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { saveOrUpdate } from '#/api/base/dictionary';

import { dictionaryFormSchema } from './dictionary.data';

const emit = defineEmits(['success', 'register']);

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
    // await formApi.submitForm();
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
  schema: dictionaryFormSchema,
  wrapperClass: 'grid-cols-1',
});

async function handleSubmit() {
  try {
    modalApi.setState({ loading: true, confirmLoading: true });

    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    const { success, msg } = await saveOrUpdate(values);
    if (success) {
      modalApi.close();
      emit('success');
      message.success(msg);
    } else {
      message.error(msg);
    }
  } catch (error) {
    console.error(error);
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
