<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useVbenModal } from '@vben/common-ui';
import type { Recordable } from '@vben/types';
import { useVbenForm } from '#/adapter/form';

import { updateProcessNameByProcInstId } from '#/api/form/customForm';
import { message } from 'ant-design-vue';
import { processNameEditFormSchema } from './processInst.data';

defineOptions({ name: 'ProcessNameEditModal' });

const emit = defineEmits(['success']);

const [BasicForm, formApi] = useVbenForm({
  commonConfig: { labelWidth: 100 },
  showDefaultActions: false,
  schema: processNameEditFormSchema,
});

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = modalApi.getData() || {};
    const record = data.record || data;
    modalApi.setState({
      title: `修改流程名称 - ${record.formName || ''}`,
    });
    formApi.resetForm();
    await nextTick();
    await formApi.setValues({
      procInstId: record.processInstanceId || '',
      oldProcessName: record.formName || '',
      formName: record.formName || '',
    });
  },
  onConfirm: async () => {
    try {
      const values = (await formApi.validateAndSubmitForm()) as Recordable<any>;
      if (!values) return;
      modalApi.setState({ confirmLoading: true });
      const { success, msg } = await updateProcessNameByProcInstId(values);
      if (success) {
        message.success(msg);
        modalApi.close();
        emit('success');
      } else {
        message.error(msg);
      }
    } catch (e) {
      console.error(e);
    } finally {
      modalApi.setState({ confirmLoading: false });
    }
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[500px]">
    <BasicForm />
  </BasicModal>
</template>
