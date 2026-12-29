import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { getAll } from '#/api/base/app';

export const searchFormSchema: VbenFormProps['schema'] = [
  {
    component: 'Input',
    fieldName: 'keyword',
    label: '流程名称',
    componentProps: {
      placeholder: '请输入流程名称',
      allowClear: true,
    },
  },
  {
    component: 'ApiSelect',
    fieldName: 'appSn',
    label: '系统',
    componentProps: {
      placeholder: '请选择系统',
      allowClear: true,
      api: getAll,
      labelField: 'name',
      valueField: 'sn',
    },
  },
  {
    component: 'FlowModelSelector',
    fieldName: 'modelKey',
    label: '流程模板',
    componentProps: {
      placeholder: '请选择流程模板',
      multiple: false,
      allowClear: true,
    },
  },
  {
    component: 'RangePicker',
    fieldName: 'dateRange',
    label: '日期范围',
    componentProps: {
      format: 'YYYY-MM-DD',
      valueFormat: 'YYYY-MM-DD',
      placeholder: ['开始日期', '结束日期'],
      allowClear: true,
    },
  },
];

export const columns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  { field: 'processName', title: '流程名称', width: 200, align: 'left' },
  { field: 'modelKey', title: '流程KEY', width: 200, align: 'left' },
  {
    field: 'nodeName',
    title: '节点名称',
    width: 200,
    align: 'left',
    slots: { default: 'nodeName' },
  },
  {
    field: 'requestInfo',
    title: '请求信息',
    minWidth: 200,
    align: 'left',
    slots: { default: 'requestInfo' },
  },
  {
    field: 'errorInfo',
    title: '错误信息',
    minWidth: 220,
    align: 'left',
    slots: { default: 'errorInfo' },
  },
  { field: 'appSn', title: '流程实例ID', width: 200, align: 'center' },
  { field: 'createTime', title: '创建时间', width: 150, align: 'center' },
  {
    slots: { default: 'action' },
    field: 'action',
    fixed: 'right',
    title: '操作',
    width: 150,
  },
];

export const errorLogSchema = [
  { label: '流程名称', key: 'processName' },
  { label: '流程KEY', key: 'modelKey' },
  { label: '节点名称', key: 'nodeName' },
  { label: '请求信息', key: 'requestInfo' },
  { label: '错误信息', key: 'errorInfo' },
  { label: '流程实例ID', key: 'appSn' },
  { label: '创建时间', key: 'createTime' },
];
