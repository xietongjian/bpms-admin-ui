<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { getSysConfigBySn, saveOrUpdate } from '#/api/base/systemConfig';
import { CodeEditor, MODE } from '#/components/CodeEditor';

defineOptions({ name: 'CodeEditorModal' });

const emit = defineEmits<{ success: [] }>();

const configValue = ref('');
const currentId = ref('');

const [BasicModal, modalApi] = useVbenModal({
  title: '自定义表单公共样式配置',
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = modalApi.getData<Record<string, any>>() || {};
    const record = data.record || {};
    configValue.value = '';
    currentId.value = record.id || '';
    try {
      modalApi.setState({ loading: true });
      const res = await getSysConfigBySn({ sn: record.configSn });
      currentId.value = res?.id || currentId.value;
      configValue.value = res?.configValue || '';
    } finally {
      modalApi.setState({ loading: false });
    }
  },
  onConfirm: async () => {
    try {
      modalApi.setState({ confirmLoading: true });
      const { success, msg } = await saveOrUpdate({
        id: currentId.value,
        configValue: configValue.value,
      });
      if (success) {
        message.success(msg);
        modalApi.close();
        emit('success');
      } else {
        message.error(msg);
      }
    } finally {
      modalApi.setState({ confirmLoading: false });
    }
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[1200px]">
    <CodeEditor v-model="configValue" :mode="MODE.CSS" height="600px" />
  </BasicModal>
</template>
