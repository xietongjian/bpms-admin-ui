import type { VbenFormSchema } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '@vben/common-ui';

export const columns: VxeGridProps['columns'] = [
  {
    align: 'left',
    field: 'modelName',
    minWidth: 220,
    title: '模板名称',
  },
  {
    align: 'left',
    field: 'persons',
    minWidth: 240,
    slots: { default: 'persons' },
    title: '已配置人员',
  },
  {
    align: 'left',
    field: 'groups',
    minWidth: 200,
    slots: { default: 'groups' },
    title: '已配置组织',
  },
  {
    field: 'action',
    fixed: 'right',
    slots: { default: 'action' },
    title: '操作',
    width: 120,
  },
];

export const searchFormSchema: VbenFormSchema[] = [
  {
    component: 'Input',
    componentProps: {
      allowClear: true,
      placeholder: '请输入模板名称',
    },
    fieldName: 'keyword',
    label: '关键字',
    labelWidth: 60,
  },
];

export const formSchema: VbenFormSchema[] = [
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      placeholder: '请选择流程模板',
      showSearch: true,
    },
    fieldName: 'modelKey',
    label: '流程模板',
    rules: z.string().min(1, '请选择流程模板'),
  },
  {
    component: 'PersonalSelector',
    componentProps: {
      multiple: true,
      placeholder: '请选择人员（可多选）',
    },
    fieldName: 'userNo',
    label: '人员',
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      mode: 'multiple',
      placeholder: '请选择权限组（可多选）',
    },
    fieldName: 'groupSn',
    label: '权限组',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      max: 10,
      min: 1,
      precision: 0,
    },
    defaultValue: 8,
    fieldName: 'similarity',
    helpMessage: '数值越大，匹配要求越严格（1-10）',
    label: '相似度',
    rules: z.number().min(1, '相似度不能小于1').max(10, '相似度不能大于10'),
  },
];
