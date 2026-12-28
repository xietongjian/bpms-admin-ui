import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';

export const columns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  { field: 'phrase', title: '短语内容', minWidth: 300, align: 'left' },
  { field: 'author', title: '短语作者', width: 180, align: 'center' },
  { field: 'createTime', title: '创建时间', width: 180, align: 'center' },
  {
    slots: { default: 'action' },
    field: 'action',
    fixed: 'right',
    title: '操作',
    width: 120,
  },
];

export const searchFormSchema: VbenFormProps['schema'] = [
  {
    component: 'Input',
    fieldName: 'phrase',
    label: '短语内容',
    componentProps: {
      placeholder: '请输入短语内容',
      allowClear: true,
    },
  },
];

export const formSchema: VbenFormProps['schema'] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'phrase',
    label: '短语内容',
    component: 'Textarea',
    rules: z.string().trim().min(1, '请输入短语内容'),
    componentProps: {
      placeholder: '请输入短语内容',
      autoSize: { minRows: 3, maxRows: 4 },
    },
  },
  {
    fieldName: 'type',
    label: '是否有作者',
    component: 'RadioGroup',
    defaultValue: 1,
    rules: z.number({ error: '请选择是否有作者' }),
    componentProps: {
      options: [
        { label: '有作者', value: 2 },
        { label: '无作者', value: 1 },
      ],
    },
  },
  {
    fieldName: 'author',
    label: '作者',
    component: 'Input',
    componentProps: {
      placeholder: '请输入作者',
    },
    dependencies: {
      show: ({ values }) => values?.type === 2,
      rules: ({ values }) =>
        values?.type === 2
          ? z.string().trim().min(1, '请输入作者')
          : z.string().optional(),
      triggerFields: ['type'],
    },
  },
];
