import type { VbenFormSchema as FormSchema } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { processStatusMap } from '../execution/execution.data';

export { processStatusMap };

export const columns: VxeGridProps['columns'] = [
  { align: 'left', field: 'taskName', title: '任务名称', width: 120 },
  { align: 'left', field: 'assignee', title: '任务办理人', width: 120 },
  { align: 'left', field: 'procInstName', title: '流程实例名称', width: 140 },
  { align: 'left', field: 'owner', title: '任务所有人', width: 110 },
  { align: 'left', field: 'appName', title: '应用名称', width: 120 },
  { align: 'left', field: 'approver', title: '当前审批人', width: 110 },
  { align: 'left', field: 'description', title: '任务描述', width: 140 },
  { align: 'left', field: 'procInstDuration', title: '流程时长', width: 110 },
  {
    align: 'left',
    field: 'processStatus',
    slots: { default: 'processStatus' },
    title: '流程状态',
    width: 120,
  },
  { align: 'left', field: 'taskStatus', title: '任务状态', width: 100 },
  { align: 'left', field: 'proDefKey', title: '流程定义KEY', width: 140 },
  { align: 'left', field: 'startTime', title: '任务开始时间', width: 170 },
  { align: 'left', field: 'endTime', title: '任务结束时间', width: 170 },
];

export const searchFormSchema: FormSchema[] = [
  {
    component: 'Input',
    fieldName: 'taskName',
    label: '任务名称',
    labelWidth: 70,
  },
  {
    component: 'PersonalSelector',
    componentProps: {
      multiple: false,
      placeholder: '请选择人员',
    },
    fieldName: 'assignee',
    label: '任务办理人',
    labelWidth: 80,
  },
  {
    component: 'Input',
    fieldName: 'proDefKey',
    label: '流程定义KEY',
    labelWidth: 90,
  },
  {
    component: 'Input',
    fieldName: 'procInstId',
    label: '流程实例ID',
    labelWidth: 90,
  },
  {
    component: 'Input',
    fieldName: 'appName',
    label: '应用名称',
    labelWidth: 60,
  },
  {
    component: 'Input',
    fieldName: 'procInstName',
    label: '流程实例名称',
    labelWidth: 90,
  },
];
