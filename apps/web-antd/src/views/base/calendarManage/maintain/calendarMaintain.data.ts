import type { VbenFormProps, VbenFormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';

export type CalendarDayType = '0' | '1' | '2';

export const dayTypeOptions: Array<{
  color: string;
  label: string;
  value: CalendarDayType;
}> = [
  { label: '工作日', value: '0', color: '#1677ff' },
  { label: '周末', value: '1', color: '#8c8c8c' },
  { label: '节假日', value: '2', color: '#f5222d' },
];

export const calendarColumns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  { field: 'name', title: '日历名称', minWidth: 180, align: 'left' },
  { field: 'typeName', title: '所属类型', width: 150, align: 'left' },
  { field: 'year', title: '年份', width: 100, align: 'center' },
  { field: 'sort', title: '排序', width: 90, align: 'center' },
  {
    field: 'status',
    title: '状态',
    width: 100,
    align: 'center',
    slots: { default: 'status' },
  },
  {
    field: 'orgNames',
    title: '使用部门',
    minWidth: 200,
    align: 'left',
    slots: { default: 'orgNames' },
  },
  { field: 'remark', title: '备注', minWidth: 180, align: 'left' },
  { field: 'updateTime', title: '更新时间', width: 180, align: 'center' },
  {
    slots: { default: 'action' },
    field: 'action',
    fixed: 'right',
    title: '操作',
    width: 200,
  },
];

export const searchFormSchema: VbenFormProps['schema'] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: '日历名称',
    componentProps: { placeholder: '请输入日历名称', allowClear: true },
  },
  {
    component: 'Input',
    fieldName: 'year',
    label: '年份',
    componentProps: { placeholder: '请输入年份', allowClear: true },
  },
];

export const calendarFormSchema: VbenFormSchema[] = [
  { component: 'Input', fieldName: 'id', label: 'ID', hide: true },
  { component: 'Input', fieldName: 'typeId', label: '类型ID', hide: true },
  {
    component: 'Input',
    fieldName: 'typeName',
    label: '所属类型',
    componentProps: { disabled: true },
  },
  {
    component: 'Input',
    fieldName: 'name',
    label: '日历名称',
    rules: z
      .string()
      .min(1, '请输入日历名称')
      .max(64, '名称长度不超过64个字符'),
    componentProps: { placeholder: '请输入日历名称' },
  },
  {
    component: 'InputNumber',
    fieldName: 'year',
    label: '年份',
    defaultValue: new Date().getFullYear(),
    rules: 'required',
    componentProps: { min: 2000, max: 2100, style: { width: '100%' } },
  },
  {
    component: 'InputNumber',
    fieldName: 'sort',
    label: '排序',
    defaultValue: 1,
    componentProps: { min: 0, max: 9999, style: { width: '100%' } },
  },
  {
    component: 'Switch',
    fieldName: 'status',
    label: '状态',
    defaultValue: 1,
    componentProps: {
      checkedValue: 1,
      unCheckedValue: 2,
      checkedChildren: '启用',
      unCheckedChildren: '停用',
    },
  },
  {
    component: 'Textarea',
    fieldName: 'remark',
    label: '备注',
    componentProps: { rows: 4, placeholder: '请输入备注' },
  },
];
