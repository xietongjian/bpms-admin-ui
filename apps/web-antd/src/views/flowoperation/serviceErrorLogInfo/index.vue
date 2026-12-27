<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Popover } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { getPageList, tryAgain } from '#/api/flowoperation/serviceErrorLog';
import { JsonPreview } from '#/components/CodeEditor';
import { BpmnPreviewModal } from '#/views/components/preview';

import ErrorInfoModal from './ErrorInfoModal.vue';
import { columns, searchFormSchema } from './serviceErrorLog.data';

defineOptions({ name: 'ServiceErrorLogInfo' });

const errorInfoModalRef = ref();
const bpmnPreviewModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 100 },
  schema: searchFormSchema,
  wrapperClass: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  actionLayout: 'inline',
  actionPosition: 'left',
  collapsedRows: 1,
  resetButtonOptions: { show: true },
};

const gridOptions: VxeGridProps = {
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: true,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const entity: Recordable<any> = { ...formValues };
        const modelKey = entity.modelKey;
        if (Array.isArray(modelKey) && modelKey.length > 0) {
          entity.modelKey =
            modelKey[0]?.modelKey || modelKey[0]?.key || modelKey[0];
        }
        if (Array.isArray(entity.dateRange) && entity.dateRange.length === 2) {
          entity.startTime = `${entity.dateRange[0]} 00:00:00`;
          entity.endTime = `${entity.dateRange[1]} 23:59:59`;
        }
        delete entity.dateRange;
        return await getPageList({
          query: { pageNum: page.currentPage, pageSize: page.pageSize },
          entity,
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function handleView(record: Recordable<any>) {
  errorInfoModalRef.value.setData(record);
  errorInfoModalRef.value.open();
}

async function handleTry(record: Recordable<any>) {
  const { success, msg } = await tryAgain({ id: record.id });
  if (success === false) {
    message.error(msg || '重新执行失败');
  } else {
    message.success(msg || '重新执行成功');
    await tableApi.reload();
  }
}

function handleProcess(record: Recordable<any>) {
  if (!record.processInstanceId) {
    message.error('流程Id不存在');
    return;
  }
  if (!record.modelKey) {
    message.error('modelKey不存在');
    return;
  }
  bpmnPreviewModalRef.value.setData({
    modelKey: record.modelKey,
    procInstId: record.processInstanceId,
  });
  bpmnPreviewModalRef.value.open();
  bpmnPreviewModalRef.value.setState({
    title: `预览-${record.processName}`,
    centered: true,
    showOkButton: false,
    cancelText: '关闭',
  });
}

function createActions(row: Recordable<any>) {
  return [
    {
      icon: 'ant-design:redo-outlined',
      tooltip: '重新执行',
      danger: true,
      popConfirm: {
        title: '是否确认重新执行',
        confirm: handleTry.bind(null, row),
        okButtonProps: { danger: true },
      },
    },
    {
      icon: 'ant-design:bulb-outlined',
      tooltip: '查看详情',
      onClick: handleView.bind(null, row),
    },
    {
      icon: 'ant-design:partition-outlined',
      tooltip: '流程图预览',
      onClick: handleProcess.bind(null, row),
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="错误日志">
      <template #nodeName="{ row }">
        <Popover
          trigger="hover"
          placement="top"
          :overlay-style="{ maxWidth: '500px' }"
        >
          <div class="truncate">{{ row.nodeName }}</div>
          <template #content>
            <div>{{ row.nodeName }}</div>
          </template>
        </Popover>
      </template>

      <template #requestInfo="{ row }">
        <Popover
          trigger="hover"
          placement="top"
          :overlay-style="{ width: '500px' }"
        >
          <div class="truncate">{{ row.requestInfo }}</div>
          <template #content>
            <JsonPreview
              v-if="row.requestInfoJson"
              :data="row.requestInfoJson"
            />
            <div v-else>{{ row.requestInfo }}</div>
          </template>
        </Popover>
      </template>

      <template #errorInfo="{ row }">
        <Popover
          trigger="hover"
          placement="top"
          :overlay-style="{ width: '500px' }"
        >
          <div class="truncate">{{ row.errorInfo }}</div>
          <template #content>
            <JsonPreview v-if="row.errorInfoJson" :data="row.errorInfoJson" />
            <div v-else>{{ row.errorInfo }}</div>
          </template>
        </Popover>
      </template>

      <template #action="{ row }">
        <VbenTableAction align="center" :actions="createActions(row)" />
      </template>
    </BasicTable>
    <ErrorInfoModal ref="errorInfoModalRef" />
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
  </Page>
</template>
