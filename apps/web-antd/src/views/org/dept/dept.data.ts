import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';
import { getCompanies } from '#/api/org/company';
import { checkEntityExist } from '#/api/org/dept';
import {
  FormValidPatternEnum,
  OrderNoDefaultEnum,
  RemarkDefaultEnum,
} from '#/enums/commonEnum';

export const columns: VxeGridProps['columns'] = [
  {
    title: '名称',
    field: 'name',
    align: 'left',
    minWidth: 200,
    resizable: true,
    treeNode: true,
  },
  {
    title: '编码',
    field: 'code',
    width: 120,
    align: 'left',
    resizable: true,
  },
  {
    title: '状态',
    field: 'status',
    width: 80,
    align: 'center',
    slots: { default: 'status' },
  },
  {
    title: '部门领导',
    field: 'leaderName',
    width: 100,
    align: 'center',
    slots: { default: 'leaderName' },
  },
  {
    title: '分管领导',
    field: 'superiorName',
    width: 100,
    align: 'center',
    slots: { default: 'superiorName' },
  },
  {
    title: '所属公司',
    field: 'companyName',
    width: 120,
    align: 'left',
    resizable: true,
  },
  {
    title: '创建时间',
    field: 'createTime',
    width: 180,
  },
  {
    title: '排序号',
    field: 'orderNo',
    width: 100,
    align: 'right',
  },
  {
    title: '操作',
    width: 120,
    align: 'center',
    slots: { default: 'action' },
    fixed: 'right',
  },
];

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '请输入名称/标识',
      allowClear: true,
    },
    labelWidth: 60,
  },
];

export const deptFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'pid',
    label: 'pid',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'name',
    label: '名称',
    component: 'Input',
    rules: z
      .string({ required_error: '名称不能为空！' })
      .min(1, { message: '名称不能为空！' })
      .max(100, { message: '字符长度不能大于100！' }),
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'code',
    label: '编码',
    component: 'Input',
    dependencies: {
      rules(values) {
        const { id, code } = values;
        return z
          .string({ required_error: '编码不能为空！' })
          .min(1, { message: '编码不能为空！' })
          .max(100, { message: '字符长度不能大于100！' })
          .regex(new RegExp(FormValidPatternEnum.CODE), '请输入英文或数字')
          .refine(
            async () => {
              let result = false;
              try {
                result = await checkEntityExist({
                  id,
                  field: 'code',
                  fieldValue: code || '',
                  fieldName: '系统标识',
                });
              } catch (error) {
                console.error(error);
              }
              return result;
            },
            {
              message: '系统标识已存在',
            },
          );
      },
      triggerFields: ['id', 'code'],
    },
    formItemClass: 'col-span-1 items-baseline',
  },
  {
    fieldName: 'leaderPersonal',
    label: '部门领导',
    component: 'PersonalSelector',
    componentProps: {
      multiple: false,
    },
    formItemClass: 'col-start-1 col-span-1 items-baseline',
  },
  {
    fieldName: 'superiorPersonal',
    label: '分管领导',
    component: 'PersonalSelector',
    componentProps: {
      multiple: false,
    },
  },
  {
    fieldName: 'companyId',
    label: '所属公司',
    component: 'ApiTreeSelect',
    componentProps: {
      api: getCompanies,
      // childrenField: 'children',
      treeDataSimpleMode: { id: 'value', pId: 'pid', rootPId: null },
      labelField: 'cname',
      valueField: 'id',
      allowClear: true,
      getPopupContainer: () => document.body,
    },
    rules: 'selectRequired',
    formItemClass: 'col-span-2 items-baseline',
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
    formItemClass: 'col-span-1 items-baseline',
  },
  {
    fieldName: 'status',
    label: '状态',
    component: 'Switch',
    defaultValue: 1,
    componentProps: {
      checkedValue: 1,
      unCheckedValue: 0,
      checkedChildren: '启用',
      unCheckedChildren: '禁用',
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '备注',
    fieldName: 'note',
    component: 'Textarea',
    componentProps: {
      autoSize: {
        minRows: RemarkDefaultEnum.MIN_ROWS,
        maxRows: RemarkDefaultEnum.MAX_ROWS,
      },
    },
    rules: z.string().max(500, '字符长度不能大于500！').nullish().optional(),
    formItemClass: 'col-span-2 items-baseline',
  },
];
