<script setup lang="ts">
import { nextTick, ref, shallowRef } from 'vue';
import { useVbenModal } from '@vben/common-ui';

import JsonVariablesEditor from './JsonVariablesEditor.vue';

defineOptions({ name: 'JsonVariableModal' });

const emit = defineEmits(['change']);

const variables = ref<any[]>([]);
const variableEditor = shallowRef<any>();

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  title: '参数设置',
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = modalApi.getData() || {};

    const newVariables = [];
    for (const key in data.variable || {}) {
      newVariables.push({ name: key, value: data.variable[key] });
    }
    variables.value = newVariables;
    await nextTick();
    variableEditor.value?.updateValues(variables.value, false);
  },
  onConfirm: () => {
    const error = variableEditor.value?.validate();
    if (error) return;
    const value = variables.value.reduce((obj: Record<string, any>, currentValue: any) => {
      obj[currentValue.name] = currentValue.value;
      return obj;
    }, {});
    emit('change', value);
    modalApi.close();
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[1000px]">
    <JsonVariablesEditor ref="variableEditor" v-model:value="variables" />
  </BasicModal>
</template>
