<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { PartitionOutlined } from '@ant-design/icons-vue';
import { useWindowFocus } from '@vueuse/core';
import { Tooltip, TypographyLink } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAppingTasksPagerModel } from '#/api/process/process';
import { timeDurationFormatter } from '#/utils';
import { ProcessStatus } from '#/views/components/common';
import { EmpInfo } from '#/views/components/EmpInfo';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';
import ProcessFormLaunchModal from '#/views/process/actions/LaunchModal.vue';

import { searchFormSchema, todoTableColumns } from './data';

const router = useRouter();
const bpmnPreviewModalRef = ref();
const processFormPreviewDrawerRef = shallowRef();
const processFormLaunchModalRef = ref();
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
  columns: todoTableColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getAppingTasksPagerModel({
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

function handleLaunchSuccess() {
  router.push('/process/launched');
}

function handleViewForm(record: Recordable<any>) {
  // 三方业务表单直接跳转外部页面
  if (record.taskType === 'three') {
    window.open(record.pcUrl || record.businessUrl);
    return;
  }

  // 对齐原项目：驳回/撤回的流程若处于流程起点，弹出发起流程弹窗重新提交
  if (record.name === '提交人' && [1, 2, 4].includes(record.appliedRange)) {
    processFormLaunchModalRef.value.setData({
      modelKey: record.processDefinitionKey,
      businessKey: record.businessKey || '',
      procInstId: record.processInstanceId || '',
      taskId: record.taskId || '',
      viewType: 'launch',
    });
    processFormLaunchModalRef.value.setState({ title: '重新提交' });
    processFormLaunchModalRef.value.open();
    return;
  }

  processFormPreviewDrawerRef.value
    .setData({
      ...record,
      procInstId: record.processInstanceId,
      modelKey: record.processDefinitionKey,
      showOperation: true,
      viewFormTitle: record.formName,
    })
    .open();
}

function handleBpmnPreview(modelKey, procInstId) {
  // 原项目：参数为空时后端传过来的是 '0'
  const validProcInstId = !procInstId || procInstId === '0' ? '' : procInstId;
  bpmnPreviewModalRef.value.setData({ modelKey, procInstId: validProcInstId });
  bpmnPreviewModalRef.value.open();
}

function handleReload() {
  tableApi.reload();
}

const focused = useWindowFocus();
watch(focused, (isFocused) => {
  if (isFocused) handleReload();
});
</script>
<template>
  <Page auto-content-height>
    <BasicTable table-title="我的待办">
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

      <template #duration="{ row }">
        {{ timeDurationFormatter(row.duration) }}
      </template>
    </BasicTable>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <ProcessFormPreviewDrawer
      ref="processFormPreviewDrawerRef"
      @reload="handleReload"
    />
    <ProcessFormLaunchModal
      ref="processFormLaunchModalRef"
      @success="handleLaunchSuccess"
    />
  </Page>
</template>
