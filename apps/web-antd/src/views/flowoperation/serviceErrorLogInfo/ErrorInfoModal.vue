<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Descriptions } from 'ant-design-vue';

import { JsonPreview } from '#/components/CodeEditor';

import { errorLogSchema } from './serviceErrorLog.data';

const record = ref<Record<string, any>>({});

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  title: '查看详情',
  cancelText: '关闭',
  showConfirmButton: false,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      record.value = (modalApi.getData() as Record<string, any>) || {};
    }
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[900px]">
    <Descriptions size="middle" :bordered="true" :column="1">
      <Descriptions.Item
        v-for="item in errorLogSchema"
        :key="item.key"
        :label="item.label"
        :label-style="{ minWidth: '100px' }"
      >
        <template
          v-if="
            (item.key === 'requestInfo' || item.key === 'errorInfo') &&
            record[`${item.key}Json`]
          "
        >
          <JsonPreview :data="record[`${item.key}Json`]" />
        </template>
        <template v-else>
          {{ record[item.key] }}
        </template>
      </Descriptions.Item>
    </Descriptions>
  </BasicModal>
</template>
