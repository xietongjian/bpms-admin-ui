<template>
  <Page auto-content-height>
    <BasicTable >
      <template #toolbar-actions>
        <RadioGroup v-model:value="procInstDataType" button-style="solid" @change="handleChangeProcInstType">
          <RadioButton value="running">
            运行中实例
          </RadioButton>
          <RadioButton value="history">
            全部实例
          </RadioButton>
        </RadioGroup>
      </template>
      <template #action="{row}">
        <TableAction :actions="getTableActions(row)" :dropdown-actions="getTableDownActions(row)"/>
      </template>
      <template #processInstanceId="{row}">
        <a @click="doCopyContent(row.processInstanceId)"><CopyOutlined /></a>
        {{ row.processInstanceId }}
      </template>

      <template #businessKey="{row}">
        <a v-if="!!row.businessKey" @click="doCopyContent(row.businessKey)"><CopyOutlined /></a>
        {{ row.businessKey || '' }}
      </template>

      <template #startedUserName="{row}">
        <EmpInfo :no="row.startedUserId" :name="row.startedUserName" />
      </template>

      <template #formName="{row}">
        <Tooltip title="查看流程图">
          <TypographyLink @click="handlePreview(row)" class="mr-2">
            <PartitionOutlined  />
          </TypographyLink>
        </Tooltip>
        <TypographyLink @click="handleViewForm(row)">
          {{ row.formName }}
        </TypographyLink>
      </template>

      <template #processStatusName="{row}">
        <Badge v-if="row.suspensionState === 2">
          <template #count>
            <Tooltip title="已挂起">
              <PauseCircleFilled style="color: #f5222d" />
            </Tooltip>
          </template>
          <ProcessStatus :value="row.processStatus" :text="row.processStatusName" />
        </Badge>
        <ProcessStatus v-else :value="row.processStatus" :text="row.processStatusName" />
      </template>
    </BasicTable>

    <ApproveHistoryModal ref="approveHistoryModalRef" />
    <FlowPropertiesModal ref="flowPropertiesModalRef" />
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <ProcessNodeSelectionModal ref="processNodeSelectionModalRef" @success="handleReload"/>
    <ProcessVersionSelectionModal ref="processVersionSelectionModalRef" @success="handleReload" />
    <ProcessVariablesModal ref="processVariablesModalRef" @success="handleReload" />
    <ProcessFormPreviewDrawer ref="processFormPreviewDrawerRef" />
    <EditProcessTitleModal ref="editProcessTitleModalRef" @success="handleReload" />
  </Page>
</template>

<script lang="ts" setup>
  import { createVNode, ref } from 'vue';
  import { PerEnum } from '#/enums/perEnum';
  import type {Recordable} from '@vben/types';
import type {VbenFormProps} from '@vben/common-ui';
import type {VxeGridProps} from '#/adapter/vxe-table';

  import {useVbenVxeGrid} from '#/adapter/vxe-table';
  import {Page} from '@vben/common-ui';
  import { TableAction } from '#/components/table-action';
  import type { ActionItem } from '#/components/table-action';

  import {
    addMDeptVariables,
    changeProcInstActive,
    executeProcessInstance,
    findProcessinstancesPagerModel,
  } from '#/api/flowoperation/processInst';
  import EditProcessTitleModal from './ProcessNameEditModal.vue';
  import ProcessNodeSelectionModal from '#/views/flowoperation/processTask/components/ProcessNodeSelectionModal.vue';
  import ProcessVersionSelectionModal from '#/views/flowoperation/processInst/ProcessVersionSelectionModal.vue';
  import {BpmnPreviewModal, ProcessFormPreviewDrawer } from '#/views/components/preview';
  import { useClipboard } from '@vueuse/core';

  import { columns, searchFormSchema } from './processInst.data';
  import ApproveHistoryModal from './ApproveHistoryModal.vue';
  import ProcessStatus from '#/views/components/process/ProcessStatus.vue';
  import FlowPropertiesModal from './FlowPropertiesModal.vue';
  import { EmpInfo } from '#/views/components/EmpInfo';
  import {
    CopyOutlined,
    ExclamationCircleOutlined,
    PartitionOutlined,
    PauseCircleFilled,
  } from '@ant-design/icons-vue';
  import {Modal, TypographyLink, Tooltip, Badge, message, Button, RadioButton, RadioGroup} from 'ant-design-vue';
  import { backToStep, restartProcessInstance, stopProcess } from '#/api/flowoperation/processTask';
  import ProcessVariablesModal from '#/views/flowoperation/processInst/ProcessVariablesModal.vue';

  const approveHistoryModalRef = ref(),
      flowPropertiesModalRef = ref(),
      bpmnPreviewModalRef = ref(),
      processNodeSelectionModalRef = ref(),
      processVersionSelectionModalRef = ref(),
      processFormPreviewDrawerRef = ref(),
      processVariablesModalRef = ref(),
      editProcessTitleModalRef = ref();

  const { copy } = useClipboard({ legacy: true });

  defineOptions({ name: 'ProcessInst' });
  const PerPrefix = 'ProcessInst:';

  const procInstDataType = ref('running');

 /* const [registerTable, { getForm, reload }] = useTable({
    size: 'small',
    api: findProcessinstancesPagerModel,
    columns,
    formConfig: {
      labelWidth: 90,
      schemas: searchFormSchema,
      showAdvancedButton: true,
      showResetButton: true,
      autoAdvancedLine: 1,
      alwaysShowLines: 1,
      autoSubmitOnEnter: true,
      fieldMapToTime: [['dateRange', ['startTime', 'endTime'], 'YYYY-MM-DD']],
    },
    beforeFetch: (values) => {
      if (values.companyId && values.companyId.length > 0) {
        values.companyId = values.companyId[0].id;
      }
      if (values.deptId && values.deptId.length > 0) {
        values.deptId = values.deptId[0].id;
      }
      if (values.startedUserIds && values.startedUserIds.length > 0) {
        values.startedUserIds = values.startedUserIds.map((item) => item.code).join(',');
      }
      if (values.processDefinitionKey && values.processDefinitionKey.length > 0) {
        values.processDefinitionKey = values.processDefinitionKey[0].modelKey;
      }
      values['procInstDataType'] = procInstDataType.value;
      return values;
    },
    canColDrag: true,
    useSearchForm: true,
    bordered: true,
    showIndexColumn: true,
    actionColumn: {
      width: 180,
      title: '操作',
      dataIndex: 'action',
    },
  });
  */

  const formOptions: VbenFormProps = {
    showCollapseButton: true,
    collapsed: true,
    submitOnEnter: true,
    commonConfig: {
      labelWidth: 80,
    },
    collapsedRows: 1,
    resetButtonOptions: {
      show: true,
    },
    schema: searchFormSchema,
    fieldMappingTime: [['dateRange', ['startTime', 'endTime'], 'YYYY-MM-DD']],
    wrapperClass: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  };

  const gridOptions: VxeGridProps = {
    columns,
    columnConfig: {resizable: true},
    height: 'auto',
    border: false,
    keepSource: true,
    autoResize: false,
    stripe: true,
    round: false,
    radioConfig: {
      highlight: true,
      labelField: 'name',
      trigger: 'row',
    },
    proxyConfig: {
      ajax: {
        query: async ({page}, formValues) => {
          formValues.startedUserIds = (formValues.startedUserIds && formValues.startedUserIds.map(item => item.value)[0]);

          const { updateSchema } = tableApi.formApi;
          updateSchema([
            {
              fieldName: 'processStatus',
              dependencies: {
                disabled(values) {
                  return procInstDataType.value === 'running';
                },
                triggerFields: ['processStatus'],
              },
            },
          ]);
          return await findProcessinstancesPagerModel({
            query: {
              pageNum: page.currentPage,
              pageSize: page.pageSize,
            },
            entity: {...formValues, procInstDataType: procInstDataType.value},
          });
        },
      },
    },
  };

  const [BasicTable, tableApi] = useVbenVxeGrid({formOptions, gridOptions});

  function handleChangeProcInstType(e: Event) {
    tableApi.reload();
  }

  function handleViewForm(record: Recordable<any>) {
    record.allowsOperation = true;
    processFormPreviewDrawerRef.value.setData({
      ...record,
      procInstId: record.processInstanceId,
      modelKey: record.processDefinitionKey,
      viewFormTitle: record.formName,
    }).open();
  }

  function handleViewApproveHistory(record: Recordable<any>) {
    approveHistoryModalRef.value.setData(record);
    approveHistoryModalRef.value.open();
    approveHistoryModalRef.value.setState({
      title: `查看流程【${record.formName}】的审批记录`,
    });
  }

  // 查看
  function handleViewFlowProperties(record: Recordable<any>) {
    flowPropertiesModalRef.value.setData(record);
    flowPropertiesModalRef.value.open();
    flowPropertiesModalRef.value.setState({
      title: `查看流程【${record.formName}】的变量`,
    });
  }

  // 终止
  function handleStop(record: Recordable<any>) {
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
        const {success, msg} = await stopProcess({
          taskId: '',
          processInstanceId: record.processInstanceId
        });
        if (success) {
          message.success(msg, 0.5,() => tableApi.reload());
        } else {
          message.error(msg);
        }
      },
    });
  }

  // 挂起/激活实例
  function handleChangePState(record: Recordable<any>) {
    const stateName = record.suspensionState === 1 ? '挂起' : '激活';
    Modal.confirm({
      title: '警告！',
      icon: createVNode(ExclamationCircleOutlined),
      content: `确定要${stateName}【${record.formName}】流程吗？`,
      okText: '确定',
      cancelText: '取消',
      okButtonProps: { danger: true },
      async onOk() {
        try {
          const {success, msg} = await changeProcInstActive({
            procInstId: record.processInstanceId,
            suspensionState: record.suspensionState,
          });
          if (success) {
            message.success(msg, 0.5, () =>tableApi.reload());
          } else {
            message.error(msg);
          }
        } catch (e) {
          console.error(e);
          message.error(stateName + '流程失败！');
        }
      }
    });
  }

  // 执行实例
  function execute(record: Recordable<any>) {
    Modal.confirm({
      title: '警告！',
      icon: createVNode(ExclamationCircleOutlined),
      content: `确定要执行【${record.formName}】流程吗？`,
      okText: '确定',
      cancelText: '取消',
      okButtonProps: { danger: true },
      async onOk() {
        try {
          const {success, msg} = await executeProcessInstance(record.processInstanceId);
          if (success) {
            message.success(msg, 0.5, () => tableApi.reload());
          } else {
            message.error(msg);
          }
        } catch (e) {
          console.error(e);
        }
      },
    });
  }

  // 预览流程图
  function handlePreview(record: Recordable<any>) {
    bpmnPreviewModalRef.value.setData({
      modelKey: record.modelKey,
      procInstId: record.processInstanceId,
    });
    bpmnPreviewModalRef.value.open();
  }

  // 干预
  function handleIntervention(record: Recordable<any>) {
    processNodeSelectionModalRef.value.setData({
      title: '流程干预',
      helpMessage: '请选择绿色的已流转过节点，双击元素取消选中',
      multi: false,
      record,
      formSchema: [
        {
          fieldName: 'message',
          required: true,
          ifShow: true,
        },
      ],
      request: (activityId, form) =>
          backToStep({
            distFlowElementId: activityId,
            processInstanceId: record.processInstanceId,
            ...form,
          }),
    });
    processNodeSelectionModalRef.value.setState({});
    processNodeSelectionModalRef.value.open();
  }

  // 复活
  function handleRevival(record: Recordable<any>) {
    processNodeSelectionModalRef.value.setData({
      title: '流程复活',
      helpMessage: '请选择复活到哪个任务节点，双击元素取消选中',
      multi: true,
      record,
      request: (activityIds) => restartProcessInstance(record.processInstanceId, activityIds),
    });
    processNodeSelectionModalRef.value.open();
  }

  // 版本切换
  function handleChangeVersion(record: Recordable<any>) {
    processVersionSelectionModalRef.value.setData(record);
    processVersionSelectionModalRef.value.open();
  }

  // 变量补偿
  function handleChangeVariable(record: Recordable<any>) {
    processVariablesModalRef.value.setData(record);
    processVariablesModalRef.value.open();
  }

  // 修改流程名称
  function handleUpdateProcessName(record: Recordable<any>) {
    editProcessTitleModalRef.value.setData({ record });
    editProcessTitleModalRef.value.open();
  }

  // 同步部门矩阵
  async function handleSyncMatrix(record: Recordable<any>) {
    try {
      const res = await addMDeptVariables(record.processInstanceId);
      if (res?.success) {
        message.success('同步部门矩阵成功');
      } else {
        message.error(res?.msg || '同步失败');
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function doCopyContent(content) {
    await copy(content);
    message.success('已拷贝到剪切板！');
  }

  async function handleReload() {
    tableApi.reload();
  }

  function getTableActions(record: Recordable<any>) {
    return [
      {
        tooltip: '查看表单',
        icon: 'ant-design:pic-right-outlined',
        onClick: () => handleViewForm(record),
      },
      {
        icon: 'ant-design:partition-outlined',
        tooltip: '流程图预览',
        onClick: () => handlePreview(record),
      },
      {
        tooltip: '审批记录',
        icon: 'ant-design:history-outlined',
        onClick: () => handleViewApproveHistory(record),
      },
      {
        tooltip: '审批变量',
        icon: 'ant-design:profile-outlined',
        onClick: () => handleViewFlowProperties(record),
      },
    ];
  }
  function getTableDownActions(record: Recordable<any>) {
    let actions: ActionItem[] = [
      {
        auth: ['ProcessInst:' + PerEnum.UPDATE],
        icon: 'ant-design:stop-twotone',
        text: '终止',
        danger: true,
        ifShow: record.processStatus !== 'end' && record.processStatus !== 'zz',
        onClick: () => handleStop(record),
      },
      {
        auth: ['ProcessInst:' + PerEnum.UPDATE],
        ifShow: record.suspensionState !== null,
        icon:
          record.suspensionState === 1
            ? 'ant-design:pause-circle-filled'
            : 'ant-design:play-circle-filled',
        text: record.suspensionState === 1 ? '挂起' : '激活',
        danger: true,
        onClick: () => handleChangePState(record),
      },
      {
        auth: ['ProcessInst:' + PerEnum.UPDATE],
        icon: 'ant-design:edit-outlined',
        text: '修改流程名称',
        onClick: () => handleUpdateProcessName(record),
      },
    ];

    if (procInstDataType.value === 'running') {
      const runningActions: ActionItem[] = [
        {
          auth: [PerPrefix + PerEnum.UPDATE],
          icon: 'clarity:fast-forward-line',
          text: '执行',
          danger: true,
          onClick: () => execute(record),
        },
        {
          auth: [PerPrefix + PerEnum.UPDATE],
          icon: 'ant-design:rollback-outlined',
          text: '干预',
          danger: true,
          onClick: () => handleIntervention(record),
        },
        {
          auth: [PerPrefix + PerEnum.UPDATE],
          icon: 'ant-design:branches-outlined',
          text: '切换版本',
          danger: true,
          onClick: () => handleChangeVersion(record),
        },
        {
          auth: [PerPrefix + PerEnum.UPDATE],
          icon: 'clarity:code-outline-badged',
          text: '变量补偿',
          danger: true,
          onClick: () => handleChangeVariable(record),
        },
        {
          auth: [PerPrefix + PerEnum.UPDATE],
          icon: 'ant-design:sync-outlined',
          text: '同步部门矩阵',
          danger: true,
          onClick: () => handleSyncMatrix(record),
        }
      ];
      actions = actions.concat(runningActions);
    }

    if (record.endTime) {
      actions.push({
        auth: [PerPrefix + PerEnum.UPDATE],
        icon: 'ant-design:medicine-box-outlined',
        text: '复活',
        danger: true,
        onClick: () => handleRevival(record),
      });
    }
    return actions;
  }
</script>
