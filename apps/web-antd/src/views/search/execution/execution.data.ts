import type { VbenFormSchema as FormSchema } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

/** 流程实例状态 */
export const processStatusMap: Record<
  string,
  { color: string; label: string }
> = {
  BH: { color: 'red', label: '驳回' },
  BJ: { color: 'yellow', label: '审批完成' },
  JQ: { color: 'green', label: '加签' },
  SPZ: { color: 'green', label: '审批中' },
  ZB: { color: 'green', label: '转办' },
  ZC: { color: 'processing', label: '挂起' },
  ZZ: { color: 'red', label: '终止' },
};

/** 流程类型 */
export const processCategoryMap: Record<
  string,
  { color: string; label: string }
> = {
  0: { color: 'green', label: '自定义' },
  1: { color: 'yellow', label: '业务' },
};

export const columns: VxeGridProps['columns'] = [
  { align: 'left', field: 'name', title: '名称', width: 120 },
  { align: 'left', field: 'proDefName', title: '流程定义名称', width: 140 },
  { align: 'left', field: 'appSn', title: '应用标识', width: 100 },
  { align: 'left', field: 'appName', title: '应用名称', width: 120 },
  { align: 'left', field: 'approver', title: '当前审批人', width: 110 },
  { align: 'left', field: 'status', title: '流程状态', width: 100 },
  {
    align: 'left',
    field: 'processStatus',
    slots: { default: 'processStatus' },
    title: '流程实例状态',
    width: 130,
  },
  {
    align: 'left',
    field: 'processCategory',
    slots: { default: 'processCategory' },
    title: '流程分类',
    width: 110,
  },
  { align: 'left', field: 'defKey', title: '流程定义KEY', width: 140 },
  { align: 'left', field: 'startTime', title: '流程开始时间', width: 170 },
  { align: 'left', field: 'endTime', title: '流程结束时间', width: 170 },
];

export const searchFormSchema: FormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: '名称',
    labelWidth: 60,
  },
  {
    component: 'PersonalSelector',
    componentProps: {
      multiple: false,
      placeholder: '请选择人员',
    },
    fieldName: 'approver',
    label: '当前审批人',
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
    fieldName: 'appSn',
    label: '应用标识',
    labelWidth: 60,
  },
  {
    component: 'Input',
    fieldName: 'appName',
    label: '应用名称',
    labelWidth: 60,
  },
];
