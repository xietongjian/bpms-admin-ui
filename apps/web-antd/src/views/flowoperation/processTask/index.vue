<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { createVNode, ref, unref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import {
  CopyOutlined,
  ExclamationCircleOutlined,
  PartitionOutlined,
} from '@ant-design/icons-vue';
import { useClipboard, useWindowFocus } from '@vueuse/core';
import {
  Button,
  message,
  Modal,
  Segmented,
  Space,
  Tooltip,
  TypographyLink,
} from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  completeBackStage,
  getPagerModelTasks,
  stopProcess,
  updateAssignee,
} from '#/api/flowoperation/processTask';
import PersonalSelectorModal from '#/components/selector/personal-selector/PersonalSelectorModal.vue';
import { PerEnum } from '#/enums/perEnum';
import { EmpInfo } from '#/views/components/EmpInfo';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';
import ProcessStatus from '#/views/components/process/ProcessStatus.vue';

import ApproveHistoryModal from '../processInst/ApproveHistoryModal.vue';
import FlowPropertiesModal from '../processInst/FlowPropertiesModal.vue';
import { columns, searchFormSchema } from './processTask.data';

defineOptions({ name: 'ProcessTask' });

const { copy } = useClipboard({ legacy: true });

const PerPrefix = 'ProcessTask:';
const currentTask = ref();
// 'running' 运行中实例 / 'history' 全部实例
const procTaskDataType = ref('running');
const approveHistoryModalRef = ref();
const bpmnPreviewModalRef = ref();
const flowPropertiesModalRef = ref();
const personalSelectorModalRef = ref();
const processFormPreviewDrawerRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: true,
  collapsed: true,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 90,
  },
  // fieldMappingTime: [['pickerVal', ['startTime', 'endTime'], 'YYYY-MM-DD']],
  fieldMappingTime: [['dateRange', ['startTime', 'endTime'], 'YYYY-MM-DD']],
  collapsedRows: 1,
  resetButtonOptions: {
    show: true,
  },
  schema: searchFormSchema,
  wrapperClass: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page, sort }, formValues) => {
        if (formValues.userCode && formValues.userCode.length > 0) {
          formValues.userCode = formValues.userCode[0].key;
        }
        const params: Recordable<any> = {
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
          procTaskDataType: procTaskDataType.value,
        };
        if (sort?.field && sort?.order) {
          params.field = sort.field;
          params.order = sort.order;
        }
        return await getPagerModelTasks(params);
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

// 窗口聚焦时自动刷新（对应旧项目 useRequest 的 refreshOnWindowFocus）
const windowFocused = useWindowFocus();
watch(windowFocused, (focused) => {
  if (focused) {
    tableApi.query();
  }
});

// 切换 运行中实例 / 全部实例
async function handleReload(value: string) {
  // 「审批人为空」仅在运行中实例模式下显示
  await tableApi.formApi.updateSchema([
    {
      fieldName: 'assigneeIsNull',
      dependencies: {
        show: value === 'running',
        triggerFields: [],
      },
    },
  ]);
  tableApi.query();
}

// 人员选择后回调
async function handleSettingPersonalSuccess(selectedPersonal: Array<any>) {
  if (!selectedPersonal || selectedPersonal.length === 0) {
    message.warning('请选择变更人员！');
    return;
  }
  const person = selectedPersonal[0];
  const userId = person?.code ?? person?.value ?? person?.userNo;
  const taskId = unref(currentTask)?.taskId;
  if (!userId || !taskId) {
    message.error('人员或任务ID缺失，无法变更审批人');
    return;
  }
  try {
    const { success, msg } = await updateAssignee({ userId, taskId });
    if (success) {
      message.success(msg, 2);
      await tableApi.reload();
    } else {
      message.error(msg, 2);
    }
  } catch (error: any) {
    message.error(error?.message || '变更审批人失败');
  }
}

async function handleExe(record: Recordable<any>) {
  const taskId = record?.taskId;
  const processInstanceId = record?.processInstanceId ?? record?.procInstId;
  if (!taskId || !processInstanceId) {
    message.error('任务ID或流程实例ID为空，无法执行');
    return;
  }
  try {
    const { success, msg } = await completeBackStage({
      taskId,
      processInstanceId,
    });
    if (success) {
      message.success(msg, 0.5, () => tableApi.reload());
    } else {
      message.error(msg);
    }
  } catch (error: any) {
    message.error(error?.message || '执行失败');
  }
}

function handleStop(record: Recordable<any>) {
  const taskId = record?.taskId;
  const processInstanceId = record?.processInstanceId ?? record?.procInstId;
  if (!taskId || !processInstanceId) {
    message.error('任务ID或流程实例ID为空，无法终止流程');
    return;
  }
  Modal.confirm({
    title: '警告！',
    icon: createVNode(ExclamationCircleOutlined),
    content: `确定要终止【${record.formName}】流程吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: {
      danger: true,
    },
    async onOk() {
      try {
        const { success, msg } = await stopProcess({
          taskId,
          processInstanceId,
        });
        if (success) {
          message.success(msg, 0.5, () => tableApi.reload());
        } else {
          message.error(msg);
        }
      } catch (error: any) {
        message.error(error?.message || '终止流程失败');
      }
    },
  });
}

function handleViewApproveHistory(record: Recordable<any>) {
  approveHistoryModalRef.value.setData(record);
  approveHistoryModalRef.value.open();
  approveHistoryModalRef.value.setState({
    title: `查看流程【${record.formName}】的审批记录`,
  });
}

function handleViewForm(record: Recordable<any>) {
  // 三方系统任务：直接跳转业务系统地址
  if (record.taskType === 'three') {
    window.open(record.businessUrl);
    return;
  }
  // 流程已结束/已终止的实例不允许操作
  record.allowsOperation = !['end', 'zz'].includes(record.processStatus);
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

function handleViewFlowProperties(record: Recordable<any>) {
  flowPropertiesModalRef.value.setData(record);
  flowPropertiesModalRef.value.open();
  flowPropertiesModalRef.value.setState({
    title: `查看流程【${record.formName}】的变量`,
  });
}

function handlePreview(record: Recordable<any>) {
  bpmnPreviewModalRef.value.setData({
    modelKey: record.modelKey,
    procInstId: record.processInstanceId,
  });
  bpmnPreviewModalRef.value.open();
}
function handleChangeAssignee(record: Recordable<any>) {
  currentTask.value = record;
  // 对齐旧项目 selectorProps：单选、清空已选，避免上次选择残留
  personalSelectorModalRef.value.setData({
    multiple: false,
    selectedList: [],
  });
  personalSelectorModalRef.value.setState({
    title: `变更任务【${record.formName} - ${record.name || '未知节点名'}】的当前审批人`,
  });
  personalSelectorModalRef.value.open();
}

function createActions(row: Recordable<any>) {
  return [
    {
      tooltip: '查看表单',
      icon: 'ant-design:pic-right-outlined',
      onClick: handleViewForm.bind(null, row),
    },
    {
      icon: 'ant-design:partition-outlined',
      tooltip: '流程图预览',
      onClick: handlePreview.bind(null, row),
    },
    {
      // 全部实例模式下，审批记录放在主操作
      ifShow: procTaskDataType.value !== 'running',
      tooltip: '审批记录',
      icon: 'ant-design:history-outlined',
      onClick: handleViewApproveHistory.bind(null, row),
    },
    {
      // 运行中实例模式下才可执行
      ifShow: procTaskDataType.value === 'running',
      auth: [PerPrefix + PerEnum.UPDATE],
      icon: 'ant-design:play-circle-filled',
      tooltip: '执行',
      popConfirm: {
        title: '确认执行吗?',
        placement: 'left',
        confirm: handleExe.bind(null, row),
      },
    },
  ];
}

function createDropDownActions(row: Recordable<any>) {
  return [
    {
      // 运行中实例模式下，审批记录放在下拉菜单
      ifShow: procTaskDataType.value === 'running',
      icon: 'ant-design:history-outlined',
      tooltip: '审批记录',
      onClick: handleViewApproveHistory.bind(null, row),
    },
    {
      icon: 'ant-design:profile-outlined',
      tooltip: '审批变量',
      onClick: handleViewFlowProperties.bind(null, row),
    },
    {
      ifShow: procTaskDataType.value === 'running',
      auth: [PerPrefix + PerEnum.UPDATE],
      icon: 'ant-design:stop-twotone',
      tooltip: '终止',
      danger: true,
      onClick: handleStop.bind(null, row),
    },
  ];
}

function handleSuccess() {
  tableApi.reload();
}

function doCopyContent(content: string) {
  copy(content);
  message.success('已拷贝到剪切板！');
}
</script>
<template>
  <Page auto-content-height>
    <BasicTable>
      <template #toolbar-actions>
        <Segmented
          v-model:value="procTaskDataType"
          :options="[
            { value: 'running', label: '运行中实例' },
            { value: 'history', label: '全部实例' },
          ]"
          @change="handleReload"
        />
      </template>
      <template #action="{ row }">
        <VbenTableAction
          :actions="createActions(row)"
          :dropdown-actions="createDropDownActions(row)"
        />
      </template>

      <template #formName="{ row }">
        <Tooltip title="查看流程图">
          <TypographyLink @click="handlePreview(row)" class="mr-2">
            <PartitionOutlined />
          </TypographyLink>
        </Tooltip>
        <Tooltip placement="topLeft" :mouse-enter-delay="0.3">
          <template #title>{{ row.formName }}</template>
          <TypographyLink @click="handleViewForm(row)">
            {{ row.formName }}
          </TypographyLink>
        </Tooltip>
      </template>

      <template #assigneeName="{ row }">
        <div
          :class="procTaskDataType === 'running' ? 'text-right' : 'text-center'"
        >
          <Space>
            <EmpInfo :no="row.assignee" :name="row.assigneeName" />
            <Button
              v-if="procTaskDataType === 'running'"
              v-access:code="PerPrefix + PerEnum.UPDATE"
              size="small"
              danger
              @click="handleChangeAssignee(row)"
            >
              变更
            </Button>
          </Space>
        </div>
      </template>

      <template #taskId="{ row }">
        <a @click="doCopyContent(row.taskId)"><CopyOutlined /></a>
        {{ row.taskId }}
      </template>

      <template #businessKey="{ row }">
        <a v-if="!!row.businessKey" @click="doCopyContent(row.businessKey)"><CopyOutlined /></a>
        {{ row.businessKey || '' }}
      </template>

      <template #processInstanceId="{ row }">
        <a @click="doCopyContent(row.processInstanceId)"><CopyOutlined /></a>
        {{ row.processInstanceId }}
      </template>

      <template #startPersonName="{ row }">
        <EmpInfo :no="row.startPersonCode" :name="row.startPersonName" />
      </template>

      <template #processStatusName="{ row }">
        <ProcessStatus
          :value="row.processStatus"
          :text="row.processStatusName"
        />
      </template>

      <template #processDefinitionKey="{ row }">
        <Tooltip
          placement="topLeft"
          :mouse-enter-delay="0.3"
          :title="`${row.processDefinitionName || ''} - ${row.processDefinitionKey}`"
        >
          {{ row.processDefinitionName || row.processDefinitionKey || '-' }}
        </Tooltip>
      </template>
    </BasicTable>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" @success="handleSuccess" />
    <PersonalSelectorModal
      ref="personalSelectorModalRef"
      @change="handleSettingPersonalSuccess"
    />
    <FlowPropertiesModal ref="flowPropertiesModalRef" />
    <ApproveHistoryModal ref="approveHistoryModalRef" />
    <ProcessFormPreviewDrawer
      ref="processFormPreviewDrawerRef"
      @reload="handleSuccess"
    />
  </Page>
</template>
