import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '@vben/common-ui';

/**
 * 组件类型枚举：与后端 FormComponentType 枚举 name 保持一致
 */
export const componentTypeOptions = [
  { label: '输入框', value: 'INPUT' },
  { label: '多行文本', value: 'TEXTAREA' },
  { label: '数字输入', value: 'NUMBER' },
];

function getTypeLabel(type?: string) {
  return (
    componentTypeOptions.find((opt) => opt.value === type)?.label || type || '-'
  );
}

export const columns: VxeGridProps['columns'] = [
  {
    align: 'center',
    field: 'type',
    formatter: ({ cellValue }) => getTypeLabel(cellValue),
    title: '组件类型',
    width: 120,
  },
  {
    align: 'left',
    field: 'json',
    minWidth: 280,
    showOverflow: 'tooltip',
    title: '组件JSON配置',
  },
  {
    align: 'left',
    field: 'description',
    minWidth: 180,
    showOverflow: 'tooltip',
    title: '描述',
  },
  {
    align: 'right',
    field: 'orderNo',
    title: '排序',
    width: 80,
  },
  {
    align: 'left',
    field: 'createTime',
    title: '创建时间',
    width: 170,
  },
  {
    align: 'left',
    field: 'updateTime',
    title: '更新时间',
    width: 170,
  },
  {
    field: 'action',
    fixed: 'right',
    slots: { default: 'action' },
    title: '操作',
    width: 120,
  },
];

export const searchFormSchema: FormSchema[] = [
  {
    component: 'Input',
    componentProps: {
      allowClear: true,
      placeholder: '请输入关键字',
    },
    fieldName: 'keyword',
    label: '关键字',
    labelWidth: 60,
  },
];

export const formSchema: FormSchema[] = [
  {
    component: 'Input',
    dependencies: {
      show: false,
      triggerFields: ['id'],
    },
    fieldName: 'id',
    label: 'ID',
  },
  {
    component: 'Select',
    componentProps: {
      options: componentTypeOptions,
      placeholder: '请选择组件类型',
    },
    fieldName: 'type',
    label: '组件类型',
    rules: z.string().min(1, '请选择组件类型'),
  },
  {
    component: 'Textarea',
    componentProps: {
      placeholder: '请输入组件JSON配置',
      rows: 12,
    },
    fieldName: 'json',
    label: '组件JSON配置',
    rules: z.string().trim().min(1, '请输入组件JSON配置'),
  },
  {
    component: 'Textarea',
    componentProps: {
      placeholder: '请输入描述',
      rows: 3,
    },
    fieldName: 'description',
    label: '描述',
    rules: z.string().max(500, '字符长度不能大于500！').optional(),
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 0,
    },
    defaultValue: 0,
    fieldName: 'orderNo',
    label: '排序',
  },
];
