import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

// 操作类型与旧项目 privilege.option.operationType 一致
export const operationTypeOptions = [
  { value: 'ADD', label: '新增', color: 'blue' },
  { value: 'UPDATE', label: '更新', color: 'orange' },
  { value: 'DELETE', label: '删除', color: 'red' },
  { value: 'QUERY', label: '查询', color: 'green' },
  { value: 'IMPORT', label: '导入', color: 'cyan' },
  { value: 'EXPORT', label: '导出', color: 'purple' },
];

export const columns: VxeGridProps['columns'] = [
  {
    type: 'checkbox',
    width: 40,
  },
  {
    title: '工号',
    field: 'operationUsername',
    width: 100,
    align: 'left',
  },
  {
    title: '姓名',
    field: 'operationPerson',
    width: 100,
    align: 'left',
  },
  {
    title: 'IP',
    field: 'ip',
    width: 120,
    align: 'left',
  },
  {
    title: '类型',
    field: 'operationType',
    width: 100,
    align: 'left',
    slots: { default: 'operationType' },
  },
  {
    title: '内容',
    field: 'operationContent',
    minWidth: 180,
    align: 'left',
    showOverflow: true,
  },
  {
    title: '参数',
    field: 'operationParams',
    minWidth: 220,
    align: 'left',
    slots: { default: 'operationParams' },
  },
  {
    title: '时间',
    field: 'operationTime',
    width: 160,
    align: 'left',
    slots: { default: 'operationTime' },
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
    fieldName: 'keyword',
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
];

export const formSchema: FormSchema[] = [
  {
    fieldName: 'ip',
    label: '访问ip',
    component: 'Input',
  },
  {
    fieldName: 'operationId',
    label: '操作人id',
    component: 'Input',
  },
  {
    fieldName: 'operationUsername',
    label: '操作人的姓名',
    component: 'Input',
    /* rules: [
      {
        whitespace: true,
        message: '操作人的姓名不能为空！',
      },
      {
        max: 32,
        message: '字符长度不能大于32！',
      },
    ],*/
  },
  {
    fieldName: 'operationPerson',
    label: '操作人姓名',
    component: 'Input',
  },
  {
    fieldName: 'operationContent',
    label: '操作内容',
    component: 'Input',
  },
  {
    fieldName: 'operationTime',
    label: '操作时间',
    component: 'DatePicker',
  },
];
