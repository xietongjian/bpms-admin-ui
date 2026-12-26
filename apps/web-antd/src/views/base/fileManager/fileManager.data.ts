import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

export const columns: VxeGridProps['columns'] = [
  { type: 'checkbox', width: 40 },
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  { field: 'dataType', title: '数据类型', width: 120, align: 'left' },
  { field: 'fileName', title: '文件名称', minWidth: 220, align: 'left' },
  { field: 'fileType', title: '文件类型', width: 200, align: 'left' },
  { field: 'filePath', title: '文件路径', minWidth: 220, align: 'left' },
  { field: 'fileKey', title: '文件键', minWidth: 200, align: 'left' },
  { field: 'dataId', title: '业务单据', width: 200, align: 'left' },
  { field: 'fileSize', title: '文件大小', width: 100, align: 'left' },
  { field: 'uploadName', title: '上传用户', width: 120, align: 'left' },
  { field: 'uploadTime', title: '上传时间', width: 170, align: 'left' },
  {
    field: 'status',
    title: '文件状态',
    width: 100,
    align: 'center',
    slots: { default: 'fileStatus' },
  },
  { field: 'appSn', title: '所属应用', width: 120, align: 'left' },
  { field: 'orderNo', title: '排序号', width: 80, align: 'center' },
  {
    slots: { default: 'action' },
    field: 'action',
    fixed: 'right',
    title: '操作',
    width: 180,
  },
];

export const searchFormSchema: VbenFormProps['schema'] = [
  {
    component: 'Input',
    fieldName: 'keyword',
    label: '关键字',
    componentProps: {
      placeholder: '请输入关键字',
      allowClear: true,
    },
  },
  {
    component: 'Select',
    fieldName: 'dataType',
    label: '数据类型',
    componentProps: {
      placeholder: '请选择数据类型',
      allowClear: true,
      options: [
        { label: '表单', value: 'form' },
        { label: '审批意见', value: 'comment' },
      ],
    },
  },
  {
    component: 'Input',
    fieldName: 'dataId',
    label: '业务单据',
    componentProps: {
      placeholder: '请输入业务单据',
      allowClear: true,
    },
  },
  {
    component: 'ApiSelect',
    fieldName: 'appSn',
    label: '应用',
    componentProps: {
      placeholder: '请选择应用',
      allowClear: true,
      api: () => import('#/api/base/app').then((m) => m.getAll()),
      resultField: '',
      labelField: 'name',
      valueField: 'sn',
    },
  },
  {
    component: 'Select',
    fieldName: 'status',
    label: '状态',
    componentProps: {
      placeholder: '请选择状态',
      allowClear: true,
      options: [
        { label: '正常', value: 1 },
        { label: '删除', value: 0 },
      ],
    },
  },
  {
    component: 'RangePicker',
    fieldName: 'uploadTime',
    label: '上传时间',
    componentProps: {
      placeholder: ['开始时间', '结束时间'],
      allowClear: true,
      style: { width: '100%' },
      format: 'YYYY-MM-DD HH:mm:ss',
      valueFormat: 'YYYY-MM-DD HH:mm:ss',
      showTime: { format: 'HH:mm:ss' },
    },
  },
];
