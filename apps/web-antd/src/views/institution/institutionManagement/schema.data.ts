import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '@vben/common-ui';

import { LevelNoDefaultEnum, OrderNoDefaultEnum } from '#/enums/commonEnum';

export const InstitutionColumns: VxeGridProps['columns'] = [
  {
    title: '制度编号',
    field: 'code',
    align: 'left',
    width: 100,
    resizable: true,
  },
  {
    title: '名称',
    field: 'name',
    align: 'left',
    minWidth: 160,
    width: 160,
    resizable: true,
  },
  {
    title: '级别',
    field: 'level',
    align: 'center',
    width: 56,
  },
  {
    title: '当前版本',
    field: 'currentVersionName',
    align: 'center',
    width: 80,
    slots: { default: 'currentVersionName' },
  },
  {
    title: '状态',
    field: 'status',
    align: 'center',
    width: 112,
    slots: { default: 'status' },
  },
  {
    title: '生效 / 失效日期',
    field: 'effective',
    align: 'left',
    width: 150,
    slots: { default: 'effective' },
  },
  {
    title: '权限范围',
    field: 'privilegeRange',
    width: 90,
    slots: { default: 'privilegeRange' },
  },
  {
    title: '制度文件',
    field: 'files',
    align: 'left',
    width: 190,
    slots: { default: 'files' },
  },
  {
    title: '关联范围',
    field: 'relations',
    align: 'center',
    width: 120,
    slots: { default: 'relations' },
  },
  {
    width: 160,
    align: 'left',
    title: '操作',
    field: 'action',
    slots: { default: 'action' },
    fixed: 'right',
  },
];

export const InstitutionSearchForm: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '名称/编号',
    },
    labelWidth: 60,
  },
  {
    fieldName: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      placeholder: '全部状态',
      allowClear: true,
      options: [
        { label: '草稿', value: 0 },
        { label: '生效中', value: 1 },
        { label: '已废止', value: 2 },
      ],
    },
    labelWidth: 50,
  },
  {
    fieldName: 'categoryId',
    label: '',
    component: 'Input',
    dependencies: {
      show: () => false,
      triggerFields: [''],
    },
  },
];

export const InstitutionModalForm: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    dependencies: {
      show: () => false,
      triggerFields: [''],
    },
  },
  {
    fieldName: 'categoryId',
    label: 'categoryId',
    component: 'Input',
    dependencies: {
      show: () => false,
      triggerFields: [''],
    },
  },
  {
    fieldName: 'name',
    label: '名称',
    component: 'Input',
    rules: z
      .string({
        required_error: '名称不能为空',
      })
      .trim()
      .min(1, '名称不能为空')
      .max(100, '字符长度不能大于100！'),
  },
  {
    fieldName: 'level',
    label: '级别',
    component: 'InputNumber',
    defaultValue: LevelNoDefaultEnum.VALUE,
    componentProps: {
      min: LevelNoDefaultEnum.MIN,
      max: LevelNoDefaultEnum.MAX,
    },
    rules: 'required',
  },
  {
    fieldName: 'orderNo',
    label: '排序号',
    help: '数值越小越靠前！',
    component: 'InputNumber',
    defaultValue: OrderNoDefaultEnum.VALUE,
    componentProps: {
      min: OrderNoDefaultEnum.MIN,
      max: OrderNoDefaultEnum.MAX,
    },
  },
  {
    fieldName: 'filePath',
    // slot: 'UploadFile',
    label: '制度文件',
    component: 'Upload',
    // rules: [{ required: true, trigger: 'change', message: '请选择上传文件' }],
  },
  {
    fieldName: 'privilegeRange',
    component: 'RadioGroup',
    label: '权限范围',
    rules: 'selectRequired',
    componentProps: {
      options: [
        {
          label: '公开',
          value: '1',
        },
        {
          label: '设置范围',
          value: '2',
        },
      ],
    },
  },
  {
    fieldName: 'deptRangeData',
    label: '部门',
    component: 'OrgSelector',
    componentProps: {
      multiple: true,
      selectType: '2',
      placeholder: '请选择可见部门',
    },
    dependencies: {
      show: ({ values }) => values?.privilegeRange === '2',
      triggerFields: ['deptRangeData'],
    },
    // componentProps: {
    //   treeNodeFilterProp: 'name',
    //   getPopupContainer: () => document.body,
    // },
    // required: true,
    rules: 'selectRequired',
  },
  {
    fieldName: 'positionRangeData',
    label: '岗位',
    component: 'PositionSelector',
    componentProps: {
      title: '选择岗位',
      multiple: true,
    },
    // componentProps: {
    //   treeNodeFilterProp: 'name',
    //   getPopupContainer: () => document.body,
    // },
    dependencies: {
      show: ({ values }) => values?.privilegeRange === '2',
      triggerFields: ['positionRangeData'],
    },
    rules: 'selectRequired',
  },
];
