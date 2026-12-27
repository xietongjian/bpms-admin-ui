<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Button, Empty, Input, Table, Tag } from 'ant-design-vue';

import {
  getMockExecuteDmnInputVariables,
  mockExecuteDmn,
} from '#/api/flowable/dmn/modelInfo';
import { CodeEditor, MODE } from '#/components/CodeEditor';

const modelKey = ref('');
const inputVariables = ref<Recordable<any>[]>([]);
const resultJson = ref('');
const hasResult = ref(false);
const loading = ref(false);
const executing = ref(false);

const columns = [
  { title: '别名', dataIndex: 'label', key: 'label', width: 160 },
  { title: '变量名', dataIndex: 'name', key: 'name', width: 180 },
  { title: '类型', dataIndex: 'type', key: 'type', width: 120 },
  { title: '输入', dataIndex: 'value', key: 'value' },
];

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  showCancelButton: false,
  confirmText: '关闭',
  onConfirm() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as Record<string, any> | undefined;
    const record = data?.record || {};
    modelKey.value = record.modelKey || '';
    inputVariables.value = [];
    resultJson.value = '';
    hasResult.value = false;
    modalApi.setState({ loading: true, confirmLoading: false });
    loading.value = true;
    try {
      const res = await getMockExecuteDmnInputVariables({
        modelKey: modelKey.value,
      });
      inputVariables.value = (res || []).map((item: Recordable<any>) => ({
        label: item.label,
        name: item.name,
        type: item.type,
        value: '',
      }));
    } finally {
      loading.value = false;
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
});

async function handleExecute() {
  executing.value = true;
  try {
    const inputVariableVos = inputVariables.value.map((item) => ({
      label: item.label,
      name: item.name,
      type: item.type,
      value: item.value,
    }));
    const res = await mockExecuteDmn({
      modelKey: modelKey.value,
      inputVariableVos,
    });
    resultJson.value =
      typeof res === 'string' ? res : JSON.stringify(res, null, 2);
    hasResult.value = true;
  } finally {
    executing.value = false;
  }
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[900px]">
    <div class="dmn-mock-execute-container" v-loading="loading">
      <Table
        :columns="columns"
        :data-source="inputVariables"
        :pagination="false"
        row-key="name"
        size="small"
        bordered
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'value'">
            <Input
              v-model:value="record.value"
              placeholder="请输入变量值"
              allow-clear
            />
          </template>
          <template v-else-if="column.key === 'type'">
            <Tag color="blue">{{ record.type }}</Tag>
          </template>
        </template>
      </Table>

      <div class="mt-4 text-right">
        <Button type="primary" :loading="executing" @click="handleExecute">
          执行
        </Button>
      </div>

      <div class="mt-4">
        <h3 class="mt-0">执行结果</h3>
        <div v-if="hasResult" class="dmn-mock-execute-result">
          <CodeEditor
            readonly
            auto-format
            v-model:value="resultJson"
            :mode="MODE.JSON"
          />
        </div>
        <Empty v-else description="暂无输出" />
      </div>
    </div>
  </BasicModal>
</template>
<style lang="scss" scoped>
.dmn-mock-execute-container {
  min-height: 200px;
}

.dmn-mock-execute-result {
  height: 300px;
}
</style>
