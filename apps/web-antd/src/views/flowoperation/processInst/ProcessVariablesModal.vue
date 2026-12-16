<script setup lang="ts">
import { nextTick, ref, shallowRef } from 'vue';
import { useVbenModal } from '@vben/common-ui';

import {
  compensateProcessInstanceVariables,
  getProcessInstanceVariables,
} from '#/api/flowoperation/processInst';
import JsonVariablesEditor from '#/components/JsonVariables/JsonVariablesEditor.vue';

defineOptions({ name: 'ProcessVariablesModal' });

const presetVariables = ref<any[]>([]);
const processInstanceId = ref<string>('');
const variablesEditor = shallowRef<any>();

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  draggable: true,
  title: '变量补偿',
  onCancel() {
    modalApi.close();
  },
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const values = modalApi.getData() || {};
    const record = values.record || values;
    if (!record?.processInstanceId) return;

    modalApi.setState({ loading: true, confirmLoading: true });
    try {
      const response = await getProcessInstanceVariables(record.processInstanceId);
      processInstanceId.value = record.processInstanceId;
      presetVariables.value = response || [];
      await nextTick();
      variablesEditor.value?.updateValues(presetVariables.value, true);
    } catch (e) {
      console.error(e);
    } finally {
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
  onConfirm: () => handleSubmit(),
});

async function handleSubmit() {
  try {
    const error = variablesEditor.value?.validate();
    if (error) return;

    modalApi.setState({ confirmLoading: true });
    const requestBody: Record<string, any> = {};
    for (const item of presetVariables.value) {
      requestBody[item.name] = item.value;
    }
    await compensateProcessInstanceVariables(processInstanceId.value, requestBody);
    modalApi.close();
  } catch (e) {
    console.error(e);
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[1000px]">
    <JsonVariablesEditor ref="variablesEditor" v-model:value="presetVariables" />
  </BasicModal>
</template>
