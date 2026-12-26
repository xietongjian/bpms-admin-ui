import type { VxeGridProps } from '#/adapter/vxe-table';
import type { VbenFormProps } from '@vben/common-ui';
import { z } from '#/adapter/form';

export const calendarTypeColumns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  { field: 'name', title: '名称', minWidth: 160, align: 'left' },
  { field: 'type', title: '编码', width: 160, align: 'left' },
  { field: 'sort', title: '排序', width: 100, align: 'center' },
  { field: 'remark', title: '备注', minWidth: 200, align: 'left' },
  {
    field: 'createTime',
    title: '创建时间',
    width: 180,
    align: 'center',
  },
  {
    field: 'updateTime',
    title: '更新时间',
    width: 180,
    align: 'center',
  },
  {
    slots: { default: 'action' },
    field: 'action',
    fixed: 'right',
    title: '操作',
    width: 'auto',
  },
];

export const searchFormSchema: VbenFormProps['schema'] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: '名称',
    componentProps: {
      placeholder: '请输入名称',
      allowClear: true,
    },
  },
  {
    component: 'Input',
    fieldName: 'type',
    label: '编码',
    componentProps: {
      placeholder: '请输入编码',
      allowClear: true,
    },
  },
];

export const calendarTypeFormSchema = [
  {
    component: 'Input',
    fieldName: 'id',
    label: 'id',
    hide: true,
  },
  {
    component: 'Input',
    fieldName: 'type',
    label: '编码',
    rules: z.string().min(1, '请输入编码').max(50, '编码长度不超过50个字符'),
    componentProps: {
      placeholder: '请输入编码',
    },
  },
  {
    component: 'Input',
    fieldName: 'name',
    label: '名称',
    rules: z.string().min(1, '请输入名称').max(50, '名称长度不超过50个字符'),
    componentProps: {
      placeholder: '请输入名称',
    },
  },
  {
    component: 'InputNumber',
    fieldName: 'sort',
    label: '排序',
    defaultValue: 1,
    rules: z.number().min(1, '排序最小为1').max(9999, '排序最大为9999'),
    componentProps: {
      placeholder: '请输入排序号',
      min: 1,
      max: 9999,
      style: { width: '100%' },
    },
  },
  {
    component: 'Textarea',
    fieldName: 'remark',
    label: '备注',
    componentProps: {
      placeholder: '请输入备注',
      rows: 4,
    },
  },
];

export const remarkFormSchema = [
  {
    component: 'Input',
    fieldName: 'id',
    label: 'id',
    hide: true,
  },
  {
    component: 'Textarea',
    fieldName: 'remark',
    label: '备注',
    rules: z.string().min(1, '请输入备注'),
    componentProps: {
      placeholder: '请输入备注',
      rows: 5,
    },
  },
];
