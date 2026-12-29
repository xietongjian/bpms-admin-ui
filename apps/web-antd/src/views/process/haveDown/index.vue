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
  Segmented,
  Space,
  Tooltip,
  TypographyLink,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  exportApprovedTaskInstVoFormDataList,
  exportApprovedTaskInstVoList,
  getApplyedTasksPagerModel,
} from '#/api/process/process';
import { timeDurationFormatter } from '#/utils';
import { downloadBlob } from '#/utils/file/download';
import { ProcessStatus } from '#/views/components/common';
import { EmpInfo } from '#/views/components/EmpInfo';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';

import CurrentApproverContainer from '../components/CurrentApproverContainer.vue';
import {
  haveDownLedgerTableColumns,
  haveDownTableColumns,
  ledgerSearchFormSchema,
  searchFormSchema,
} from './data';

const bpmnPreviewModalRef = ref();
const processFormPreviewDrawerRef = ref();
// 对齐原项目：'haveDownList' 我的已办 / 'haveDownLedger' 已办台账
const haveDownDataType = ref('haveDownList');
const exportLoading = ref(false);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4',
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
  columns: haveDownTableColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getApplyedTasksPagerModel({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: { ...formValues, haveDownDataType: haveDownDataType.value },
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

// 切换 我的已办 / 已办台账
function handleDataTypeChange(value: boolean | number | string) {
  const isLedger = value === 'haveDownLedger';
  tableApi.gridApi?.setCurrentPage?.(1);
  tableApi.setGridOptions({
    columns: isLedger ? haveDownLedgerTableColumns : haveDownTableColumns,
  });
  // 台账模式有独立的搜索字段（系统多选/状态多选/提交人/流程模板）
  tableApi.formApi.updateSchema(
    isLedger ? ledgerSearchFormSchema : searchFormSchema,
  );
  tableApi.query();
}

// 导出台账
async function handleExport(key: string) {
  try {
    const values = (await tableApi.formApi.getValues()) as Recordable<any>;
    exportLoading.value = true;
    const date = dayjs().format('YYYYMMDDHHmmss');
    if (key === 'exportList') {
      const res = await exportApprovedTaskInstVoList(values);
      downloadBlob(res, `已办台账-导出列表-${date}.xlsx`);
    } else if (key === 'exportForm') {
      const res = await exportApprovedTaskInstVoFormDataList(values);
      downloadBlob(res, `已办台账-导出表单数据-${date}.xlsx`);
    }
  } catch (error) {
    console.error(error);
    message.error('导出失败');
  } finally {
    exportLoading.value = false;
  }
}

function handleBpmnPreview(modelKey: string, procInstId: string) {
  const validProcInstId = !procInstId || procInstId === '0' ? '' : procInstId;
  bpmnPreviewModalRef.value.setData({ modelKey, procInstId: validProcInstId });
  bpmnPreviewModalRef.value.open();
}

function handleViewForm(record: Recordable<any>) {
  // 对齐原项目：三方业务表单直接跳转外部页面
  if (record.taskType === 'three') {
    window.open(record.pcUrl || record.businessUrl);
    return;
  }
  const procInstId = record.processInstanceId || record.procInstId;
  const modelKey = record.processDefinitionKey || record.modelKey;
  processFormPreviewDrawerRef.value
    .setData({
      ...record,
      procInstId,
      modelKey,
      viewFormTitle: record.formName,
    })
    .open();
}

// 对齐原项目：列表模式窗口聚焦自动刷新，台账模式不自动刷新
const focused = useWindowFocus();
watch(focused, (isFocused) => {
  if (isFocused && haveDownDataType.value !== 'haveDownLedger') {
    tableApi.reload();
  }
});
</script>
<template>
  <Page auto-content-height>
    <BasicTable
      :table-title="
        haveDownDataType === 'haveDownLedger' ? '已办台账' : '我的已办'
      "
    >
      <template #toolbar-actions>
        <Space>
          <Segmented
            v-model:value="haveDownDataType"
            :options="[
              { value: 'haveDownList', label: '我的已办' },
              { value: 'haveDownLedger', label: '已办台账' },
            ]"
            @change="handleDataTypeChange"
          />
        </Space>
      </template>
      <template #toolbar-tools>
        <Dropdown v-if="haveDownDataType === 'haveDownLedger'">
          <Button type="primary" :loading="exportLoading">
            导出<DownOutlined />
          </Button>
          <template #overlay>
            <Menu>
              <MenuItem
                key="exportList"
                :disabled="exportLoading"
                @click="handleExport('exportList')"
              >
                导出列表
              </MenuItem>
              <MenuItem
                key="exportForm"
                :disabled="exportLoading"
                @click="handleExport('exportForm')"
              >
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
      <template #startPersonName="{ row }">
        <EmpInfo :no="row.startPersonCode" :name="row.startPersonName" />
      </template>
      <template #currentApprovers="{ row }">
        <CurrentApproverContainer :current-approvers="row.currentApprovers" />
      </template>
      <template #duration="{ row }">
        {{ timeDurationFormatter(row.duration) }}
      </template>
    </BasicTable>

    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <ProcessFormPreviewDrawer ref="processFormPreviewDrawerRef" />
  </Page>
</template>
