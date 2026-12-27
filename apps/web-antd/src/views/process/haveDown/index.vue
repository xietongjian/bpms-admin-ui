<template>
  <Page auto-content-height>
    <BasicTable :table-title="haveDownDataType === 'haveDownLedger' ? '已办台账' : '我的已办'">
      <template #toolbar-actions>
        <Space>
          <Segmented
            v-model:value="haveDownDataType"
            :options="[
              { value: 'haveDownTask', label: '我的已办' },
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
              <MenuItem key="exportList" :disabled="exportLoading" @click="handleExport('exportList')">导出列表</MenuItem>
              <MenuItem key="exportForm" :disabled="exportLoading" @click="handleExport('exportForm')">导出表单数据</MenuItem>
            </Menu>
          </template>
        </Dropdown>
      </template>
      <template #formName="{ row }">
        <Tooltip placement="top" title="流程图预览">
          <TypographyLink @click="handleBpmnPreview(row.processDefinitionKey, row.processInstanceId)">
            <PartitionOutlined class="mr-2"/>
          </TypographyLink>
        </Tooltip>
        <TypographyLink @click="handleViewForm(row)">
          {{row.formName}}
        </TypographyLink>
      </template>
      <template #processStatus="{row}">
        <ProcessStatus
            :status="row.processStatus"
            :statusName="row.processStatusName"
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
<script lang="ts" setup>
import {ref} from 'vue';
import dayjs from 'dayjs';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import type {VxeGridProps} from '#/adapter/vxe-table';
import type {VbenFormProps} from '@vben/common-ui';
import type {Recordable} from '@vben/types';

import {Page} from '@vben/common-ui';
import {TypographyLink, Tooltip, Segmented, Dropdown, Menu, MenuItem, Button, Space, message} from 'ant-design-vue';
import {PartitionOutlined, DownOutlined} from '@ant-design/icons-vue';
import {BpmnPreviewModal, ProcessFormPreviewDrawer} from '#/views/components/preview';
import {
  haveDownTableColumns,
  searchFormSchema,
  haveDownLedgerTableColumns,
  ledgerSearchFormSchema,
} from './data';
import {
  getApplyedTasksPagerModel,
  exportApprovedTaskInstVoList,
  exportApprovedTaskInstVoFormDataList,
} from "#/api/process/process";
import {EmpInfo} from '#/views/components/EmpInfo';
import {ProcessStatus} from "#/views/components/common";
import {timeDurationFormatter} from "#/utils";
import {downloadBlob} from "#/utils/file/download";
import CurrentApproverContainer from '../components/CurrentApproverContainer.vue';

const bpmnPreviewModalRef = ref(),
    processFormPreviewDrawerRef = ref();
// 'haveDownTask' 我的已办 / 'haveDownLedger' 已办台账
const haveDownDataType = ref('haveDownTask');
const exportLoading = ref(false);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  fieldMappingTime: [['dateRange', ['startTime', 'endTime'], 'YYYY-MM-DD']],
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
  columnConfig: {resizable: true},
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({page}, formValues) => {
        return await getApplyedTasksPagerModel({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: { ...(formValues || {}), haveDownDataType: haveDownDataType.value },
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({formOptions, gridOptions});

// 切换 我的已办 / 已办台账
function handleDataTypeChange(value: string | number | boolean) {
  const isLedger = value === 'haveDownLedger';
  tableApi.setGridOptions({
    columns: isLedger ? haveDownLedgerTableColumns : haveDownTableColumns,
  });
  // 台账模式有独立的搜索字段（系统多选/状态多选/提交人/流程模板）
  tableApi.formApi.updateSchema(isLedger ? ledgerSearchFormSchema : searchFormSchema);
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
  } catch (e) {
    console.error(e);
    message.error('导出失败');
  } finally {
    exportLoading.value = false;
  }
}

function handleBpmnPreview(modelKey: string, procInstId: string) {
  bpmnPreviewModalRef.value.setData({modelKey, procInstId});
  bpmnPreviewModalRef.value.open();
}

  function handleViewForm(record: Recordable<any>) {
    processFormPreviewDrawerRef.value.setData({
      ...record,
      procInstId: record.processInstanceId,
      modelKey: record.processDefinitionKey,
      viewFormTitle: record.formName,
    }).open();
  }

</script>
