<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Empty } from 'ant-design-vue';

import { getCommentInfosByProcessInstanceId } from '#/api/flowable/bpmn/modelInfo';
import ApproveHistoryList from '#/views/components/process/ApproveHistoryList.vue';

const historyList = ref<any[]>([]);
const approvalHistoryLoading = ref(false);
const record = ref<Record<string, any>>({});

async function loadData() {
  const { processInstanceId } = record.value;
  if (!processInstanceId) return;
  approvalHistoryLoading.value = true;
  try {
    historyList.value =
      (await getCommentInfosByProcessInstanceId({
        procInstId: processInstanceId,
      })) || [];
  } finally {
    approvalHistoryLoading.value = false;
  }
}

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  showConfirmButton: false,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>() || {};
      record.value = values.record || values;
      loadData();
      modalApi.setState({ loading: false, confirmLoading: false });
    } else {
      historyList.value = [];
    }
  },
});

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[1000px]">
    <div class="px-1.5">
      <ApproveHistoryList
        :history-list="historyList"
        :loading="approvalHistoryLoading"
        :show-del="true"
        :show-edit="true"
        @reload="loadData"
      />
      <Empty
        v-if="
          !approvalHistoryLoading && (!historyList || historyList.length === 0)
        "
      />
    </div>
  </BasicModal>
</template>
