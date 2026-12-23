import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

export const baseColumns: VxeGridProps['columns'] = [
  { field: 'name', title: '名称', minWidth: 300, align: 'left' },
  {
    field: 'tableJson',
    title: '数据表',
    minWidth: 300,
    align: 'left',
    slots: { default: 'tableJson' },
  },
  {
    field: 'status',
    title: '状态',
    width: 80,
    align: 'center',
    slots: { default: 'status' },
  },
  { field: 'orderNo', title: '排序', width: 80, align: 'right' },
  { field: 'creator', title: '创建人', width: 120, align: 'left' },
  { field: 'createTime', title: '创建时间', width: 150, align: 'left' },
  { field: 'updateTime', title: '修改时间', width: 180, align: 'left' },
  { field: 'updator', title: '修改人', width: 120, align: 'left' },
  {
    field: 'action',
    fixed: 'right',
    title: '操作',
    width: 160,
    slots: { default: 'action' },
  },
];

export const searchFormSchema: VbenFormProps['schema'] = [
  {
    component: 'Input',
    fieldName: 'keyword',
    label: '关键字',
    componentProps: {
      placeholder: '请输入名称',
      allowClear: true,
    },
  },
  {
    component: 'Input',
    fieldName: 'categoryCode',
    label: '分类编码',
    hide: true,
  },
];
