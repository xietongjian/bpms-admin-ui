import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { getProcessStatusEnums } from '#/api/flowoperation/processInst';
import {
  getApps,
  queryApplyedAppList,
  queryApplyedModelInfoList,
} from '#/api/process/process';

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'formName',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '请输入名称/编码',
      allowClear: true,
    },
    labelWidth: 60,
  },
  {
    fieldName: 'dateRange',
    label: '时间范围',
    component: 'RangePicker',
    labelWidth: 80,
  },
  {
    fieldName: 'appSn',
    label: '系统',
    component: 'ApiSelect',
    labelWidth: 60,
    componentProps: {
      api: getApps,
      labelField: 'name',
      valueField: 'sn',
      placeholder: '请选择系统',
      allowClear: true,
    },
  },
];
export const haveDownTableColumns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  {
    title: '状态',
    width: 80,
    align: 'left',
    field: 'processStatus',
    slots: { default: 'processStatus' },
  },
  {
    title: '流程标题',
    field: 'formName',
    align: 'left',
    minWidth: 300,
    slots: { default: 'formName' },
  },
  {
    title: '任务名称',
    width: 100,
    field: 'name',
    align: 'left',
  },
  {
    title: '提交人',
    width: 85,
    field: 'startPersonName',
    align: 'left',
    slots: { default: 'startPersonName' },
  },
  {
    title: '当前待办人',
    width: 180,
    field: 'currentApprovers',
    align: 'left',
    resizable: true,
    slots: { default: 'currentApprovers' },
  },
  {
    title: '审批时间',
    width: 150,
    field: 'endTime',
  },
  {
    title: '审批耗时',
    width: 150,
    field: 'taskDurationStr',
  },
  {
    title: '流程耗时',
    width: 150,
    field: 'processInstanceDurationStr',
    align: 'left',
  },
  {
    title: '所属系统',
    width: 150,
    field: 'appName',
    align: 'left',
  },
];

// ============ 台账模式（全部已办）============

export const ledgerSearchFormSchema: FormSchema[] = [
  {
    fieldName: 'formName',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '请输入名称/编码',
      allowClear: true,
    },
    labelWidth: 80,
  },
  {
    fieldName: 'dateRange',
    label: '时间范围',
    component: 'RangePicker',
    labelWidth: 80,
  },
  {
    fieldName: 'appSns',
    label: '系统',
    component: 'ApiSelect',
    labelWidth: 80,
    componentProps: {
      api: queryApplyedAppList,
      labelField: 'name',
      valueField: 'sn',
      mode: 'multiple',
      placeholder: '请选择系统',
      maxTagCount: 'responsive',
    },
  },
  {
    fieldName: 'processStatusList',
    label: '状态',
    component: 'ApiSelect',
    labelWidth: 80,
    componentProps: {
      api: getProcessStatusEnums,
      labelField: 'value',
      valueField: 'label',
      mode: 'multiple',
      maxTagCount: 'responsive',
    },
  },
  {
    fieldName: 'userObj',
    label: '提交人',
    component: 'PersonalSelector',
    componentProps: {
      labelField: 'name',
      valueField: 'userNo',
    },
    labelWidth: 80,
  },
  {
    fieldName: 'modelKeyList',
    label: '流程模板',
    component: 'ApiSelect',
    labelWidth: 80,
    componentProps: {
      api: queryApplyedModelInfoList,
      labelField: 'name',
      valueField: 'modelKey',
      mode: 'multiple',
      placeholder: '请选择流程模板',
      maxTagCount: 'responsive',
    },
  },
];

export const haveDownLedgerTableColumns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  {
    title: '状态',
    width: 80,
    align: 'left',
    field: 'processStatusName',
    slots: { default: 'processStatus' },
  },
  {
    title: '流程标题',
    field: 'formName',
    align: 'left',
    minWidth: 300,
    slots: { default: 'formName' },
  },
  {
    title: '提交人',
    width: 85,
    field: 'startPersonName',
    align: 'left',
    slots: { default: 'startPersonName' },
  },
  {
    title: '提交时间',
    width: 150,
    field: 'processStartTime',
    align: 'center',
  },
  {
    title: '结束时间',
    width: 150,
    field: 'processEndTime',
    align: 'center',
  },
  {
    title: '流程耗时',
    width: 150,
    field: 'processInstanceDurationStr',
    align: 'left',
  },
  {
    title: '所属系统',
    width: 150,
    field: 'appName',
    align: 'left',
  },
];
