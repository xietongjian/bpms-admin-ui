import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';
import { OrderNoDefaultEnum, RemarkDefaultEnum } from '#/enums/commonEnum';

export const searchFormSchema: FormSchema[] = [
  {
    component: 'Input',
    fieldName: 'keyword',
    label: '关键字',
    componentProps: { placeholder: '请输入关键字', allowClear: true },
  },
];

export const externalSystemColumns: VxeTableGridOptions['columns'] = [
  { type: 'seq', width: 60, align: 'center' },
  { field: 'name', title: '名称', align: 'left', minWidth: 150 },
  { field: 'code', title: '编码', align: 'left', minWidth: 150 },
  { field: 'url', title: '跳转地址', align: 'left', minWidth: 150 },
  { field: 'params', title: '参数', align: 'left', minWidth: 120 },
  { field: 'description', title: '描述', align: 'left', minWidth: 150 },
  { field: 'createTime', title: '创建时间', width: 180, align: 'center' },
  {
    field: 'action',
    slots: { default: 'action' },
    fixed: 'right',
    title: '操作',
    width: 140,
  },
];

export const externalSystemFormSchema: FormSchema[] = [
  {
    component: 'Input',
    hide: true,
    fieldName: 'id',
    label: 'ID',
  },
  {
    component: 'Input',
    fieldName: 'name',
    label: '名称',
    colProps: { span: 24 },
    rules: z
      .string()
      .trim()
      .min(1, '名称不能为空！')
      .max(255, '名称长度不能大于255！'),
  },
  {
    component: 'Input',
    fieldName: 'code',
    label: '编码',
    colProps: { span: 24 },
    rules: z
      .string()
      .trim()
      .min(1, '编码不能为空！')
      .max(64, '编码长度不能大于64！'),
  },
  {
    component: 'Input',
    fieldName: 'url',
    label: '跳转地址',
    colProps: { span: 24 },
  },
  {
    component: 'Input',
    fieldName: 'params',
    label: '参数',
    colProps: { span: 24 },
  },
  {
    component: 'InputNumber',
    fieldName: 'orderNo',
    label: '排序号',
    help: '数值越小越靠前！',
    defaultValue: OrderNoDefaultEnum.VALUE,
    componentProps: {
      min: OrderNoDefaultEnum.MIN,
      max: OrderNoDefaultEnum.MAX,
      style: { width: '100%' },
    },
  },
  {
    component: 'Textarea',
    fieldName: 'description',
    label: '分类描述',
    colProps: { span: 24 },
    componentProps: {
      autoSize: {
        minRows: RemarkDefaultEnum.MIN_ROWS,
        maxRows: RemarkDefaultEnum.MAX_ROWS,
      },
      placeholder: '请输入描述',
    },
    rules: z.string().max(200, '字符长度不能大于200！').nullable().optional(),
  },
];
