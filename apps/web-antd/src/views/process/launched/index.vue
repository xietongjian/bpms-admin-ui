<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { DownOutlined, PartitionOutlined } from '@ant-design/icons-vue';
import { useWindowFocus } from '@vueuse/core';
import {
  Button,
  Dropdown,
  Menu,
  MenuItem,
  message,
  Tooltip,
  TypographyLink,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  exportMyProcessinstancesFormDataList,
  exportMyProcessinstancesList,
  findMyProcessinstancesPagerModel,
} from '#/api/process/process';
import { timeDurationFormatter } from '#/utils';
import { downloadBlob } from '#/utils/file/download';
// import { useRequest } from '@vben/hooks';
import { ProcessStatus } from '#/views/components/common';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';

import CurrentApproverContainer from '../components/CurrentApproverContainer.vue';
import { launchedTableColumns, searchFormSchema } from './data';

/* const [registerBpmnPreviewModal, { openModal: openBpmnPreviewModal, setModalProps: setBpmnPreviewProps }] = useModal();
 const [
   registerExportFormExcelModal,
   {
     closeModal: closeExportFormExcelModal,
     openModal: openExportFormExcelModal,
     setModalProps: setExportFormExcelModalProps,
   },
 ] = useModal();

 const [
   registerProcessFormModal,
   { openModal: openProcessFormModal, setModalProps: setProcessFormModalProps },
 ] = useModal();*/

const bpmnPreviewModalRef = ref();
const processFormPreviewDrawerRef = ref();
const exportLoading = ref(false);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  actionWrapperClass: 'pl-2',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: true,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columns: launchedTableColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await findMyProcessinstancesPagerModel({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

async function handleExport({ key }: any) {
  try {
    const values = (await tableApi.formApi.getValues()) as Recordable<any>;
    const params = {
      ...values,
      pageNum: tableApi.gridApi?.getCurrentPage?.() || 1,
      pageSize: tableApi.gridApi?.getPageSize?.() || 20,
    };
    exportLoading.value = true;
    const date = dayjs().format('YYYYMMDDHHmmss');
    if (key === 'exportList') {
      const res = await exportMyProcessinstancesList(params);
      downloadBlob(res, `我发起的-导出列表-${date}.xlsx`);
    } else if (key === 'exportForm') {
      const res = await exportMyProcessinstancesFormDataList(params);
      downloadBlob(res, `我发起的-导出表单数据-${date}.xlsx`);
    }
  } catch (error) {
    console.error(error);
    message.error('导出失败');
  } finally {
    exportLoading.value = false;
  }
}

function handleViewForm(record: Recordable<any>) {
  // 对齐原项目：三方业务表单直接跳转外部页面
  if (record.taskType === 'three') {
    window.open(record.pcUrl || record.businessUrl);
    return;
  }
  processFormPreviewDrawerRef.value
    .setData({
      ...record,
      procInstId: record.processInstanceId,
      modelKey: record.processDefinitionKey,
      viewType: 'launched',
      viewFormTitle: record.formName,
    })
    .open();
}

function handleBpmnPreview(modelKey: string, procInstId: string) {
  const validProcInstId = !procInstId || procInstId === '0' ? '' : procInstId;
  bpmnPreviewModalRef.value.setData({ modelKey, procInstId: validProcInstId });
  bpmnPreviewModalRef.value.open();
}

// 对齐原项目：窗口聚焦自动刷新
const focused = useWindowFocus();
watch(focused, (isFocused) => {
  if (isFocused) tableApi.reload();
});
</script>
<template>
  <Page auto-content-height>
    <BasicTable table-title="我发起的">
      <template #toolbar-tools>
        <Dropdown>
          <Button type="primary" :loading="exportLoading">
            导出<DownOutlined />
          </Button>
          <template #overlay>
            <Menu @click="handleExport">
              <MenuItem key="exportList" :disabled="exportLoading">
                导出列表
              </MenuItem>
              <MenuItem key="exportForm" :disabled="exportLoading">
                导出表单数据
              </MenuItem>
            </Menu>
          </template>
        </Dropdown>
      </template>
      <template #formName="{ row }">
        <Tooltip placement="top" title="流程图预览">
          <TypographyLink
            @click="
              handleBpmnPreview(row.processDefinitionKey, row.processInstanceId)
            "
          >
            <PartitionOutlined class="mr-2" />
          </TypographyLink>
        </Tooltip>
        <TypographyLink @click="handleViewForm(row)">
          {{ row.formName }}
        </TypographyLink>
      </template>
      <template #processStatus="{ row }">
        <ProcessStatus
          :status="row.processStatus"
          :status-name="row.processStatusName"
        />
      </template>
      <template #currentAssignees="{ row }">
        <CurrentApproverContainer :current-approvers="row.currentAssignees" />
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.field === 'duration'">
          {{ timeDurationFormatter(record.duration) }}
        </template>
      </template>
    </BasicTable>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <!--    <ProcessFormModal
          @register="registerProcessFormModal"
          @visible-change="handleProcessFormVisibleChange"
        />-->
    <ProcessFormPreviewDrawer ref="processFormPreviewDrawerRef" />
  </Page>
</template>
<style lang="scss">
//@import '../index.scss';
</style>
