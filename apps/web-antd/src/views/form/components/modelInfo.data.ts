import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import pinyin from 'js-pinyin';

import { z } from '#/adapter/form';
import { getAll } from '#/api/base/app';
import { getFlowCategoryTreeData } from '#/api/base/category';
import { getAll as getAuthPoints } from '#/api/form/authPoint';
import { checkEntityExist } from '#/api/form/bizForm';
import { getAppliedRange } from '#/api/form/form';
import { FormValidPatternEnum, OrderNoDefaultEnum } from '#/enums/commonEnum';

export const columns: VxeGridProps['columns'] = [
  {
    title: '名称',
    field: 'name',
    align: 'left',
  },
  {
    title: 'KEY',
    field: 'modelKey',
    width: 100,
    align: 'left',
  },
  {
    title: '分类名称',
    field: 'categoryName',
    width: 100,
    align: 'left',
  },
  {
    title: '系统',
    field: 'appName',
    width: 100,
    align: 'left',
  },
  {
    title: '应用范围',
    field: 'appliedRangeName',
    width: 100,
    align: 'left',
  },
  {
    title: '状态',
    field: 'statusName',
    width: 70,
    align: 'center',
    formatter: ({ row }) => row.statusName || '-',
  },
  {
    title: '更新时间',
    field: 'updateTime',
    width: 120,
    align: 'left',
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
    fieldName: 'appSn',
    label: '系统',
    component: 'Select',
    labelWidth: 60,
  },
];

export const modelInfoSettingFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'version',
    label: 'version',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'formType',
    label: 'formType',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'basicTitle',
    hideLabel: true,
    component: 'Input',
    formItemClass: 'col-span-2 m-0 p-0',
  },
  {
    fieldName: 'showName',
    label: '名称/编号',
    component: 'Input',
    formItemClass: 'col-span-2',
    dependencies: {
      show(values) {
        return values.formType === 0;
      },
      triggerFields: ['formType'],
    },
  },
  {
    fieldName: 'name',
    label: '流程名称',
    rules: 'required',
    component: 'Input',
    dependencies: {
      show(values) {
        return values.formType !== 0;
      },
      triggerFields: ['formType'],
    },
  },
  {
    fieldName: 'modelKey',
    label: '流程编码',
    rules: 'required',
    component: 'Input',
    dependencies: {
      show(values) {
        return values.formType !== 0;
      },
      disabled(values) {
        return !!values.id;
      },
      trigger(values, form) {
        if (!values.id && values.name) {
          // 将空格及特殊字符替换替换
          let value = values.name
            ? values.name.replaceAll(
                /[^_|^\d|^[a-zA-Z]|^[\u4E00-\u9FA5\]]/g,
                '_',
              )
            : '';
          // 是否统一为小写
          // value = value.toLowerCase();
          value = pinyin.getCamelChars(value);
          void form.setFieldValue('modelKey', value);
        }
      },
      triggerFields: ['modelKey'],
      rules(values) {
        const { modelId } = values;
        return z
          .string({
            required_error: '标识不能为空',
          })
          .min(1, '标识不能为空')
          .max(60, '字符长度不能大于60！')
          .regex(
            /^[a-zA-Z_]{1,}[0-9a-zA-Z_]{0,}$/,
            '请输入英文或数字且以英文或下划线开头！',
          )
          .refine(
            async () => {
              let result = false;
              try {
                result = await checkEntityExist({
                  id: modelId,
                  field: 'modelKey',
                  fieldValue: '',
                  fieldName: '流程标识',
                });
                /**
                 * id: params.id,
                 * field: params.field,
                 * fieldValue: value,
                 * fieldName: params.fieldName,
                 */
              } catch (error) {
                console.error(error);
              }
              return result;
            },
            {
              message: '标识已存在',
            },
          );
      },
    },
  },
  {
    fieldName: 'appSn',
    label: '所属系统',
    rules: 'selectRequired',
    component: 'ApiSelect',
    componentProps: {
      api: getAll,
      class: 'w-full',
      placeholder: '请选择系统',
      allowClear: true,
      fieldNames: {
        value: 'sn',
        label: 'name',
      },
    },
    dependencies: {
      show(values) {
        return values.formType !== 0;
      },
      disabled(values) {
        return values.version > 0;
      },
      triggerFields: ['formType', 'version'],
    },
    wrapperClass: 'w-full',
  },
  {
    fieldName: 'categoryCode',
    label: '所属分类',
    rules: 'selectRequired',
    component: 'ApiTreeSelect',
    componentProps: {
      class: 'w-full',
      labelField: 'label',
      valueField: 'value',
      childrenField: 'children',
      api: getFlowCategoryTreeData,
    },
    wrapperClass: 'w-full',
  },
  {
    fieldName: 'flowOwnerNo',
    label: '流程Owner',
    component: 'PersonalSelector',
    rules: 'selectRequired',
    componentProps: {
      class: 'w-full',
      multiple: false,
      placeholder: '请选择人员',
      onChange: (_data) => {},
    },
    wrapperClass: 'w-full',
  },
  {
    fieldName: 'ownDeptId',
    label: '归属部门',
    component: 'OrgSelector',
    rules: 'selectRequired',
    componentProps: {
      class: 'w-full',
      multiple: false,
      selectOnModal: true,
      closeOnSelect: true,
      selectType: '2',
      placeholder: '请选择流程归属部门',
    },
    wrapperClass: 'w-full',
  },
  {
    fieldName: 'processDockingNo',
    label: '流程BP',
    help: '流程对接人',
    component: 'PersonalSelector',
    rules: 'selectRequired',
    componentProps: {
      class: 'w-full',
      labelInValue: true,
      multiple: false,
      placeholder: '请选择人员',
    },
    wrapperClass: 'w-full',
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
    wrapperClass: 'w-full',
  },
  {
    fieldName: 'modelIcon',
    label: '图标',
    component: 'SysIconSelector',
    componentProps: {
      mode: 'svg',
    },
  },
  {
    fieldName: 'privilegeTitle',
    hideLabel: true,
    component: 'Input',
    formItemClass: 'col-span-2 m-0 p-0',
  },

  {
    fieldName: 'appliedRange',
    label: '使用范围',
    component: 'ApiSelect',
    componentProps: {
      class: 'w-full',
      api: getAppliedRange,
      getPopupContainer: () => document.body,
    },
    rules: 'selectRequired',
  },

  {
    fieldName: 'applyCompanies',
    label: '适用组织',
    component: 'OrgSelector',
    rules: 'selectRequired',
    formItemClass: 'col-span-2',
    componentProps: {
      type: 'org',
      labelInValue: true,
      multiple: true,
      selectOnModal: true,
      selectType: '3',
      placeholder: '请选择适用组织',
    },
  },
  {
    fieldName: 'authPointList',
    label: '授权功能',
    component: 'CheckboxGroup',
    rules: 'selectRequired',
    formItemClass: 'col-span-2',
    componentProps: {
      class: 'w-full',
      api: getAuthPoints,
      labelField: 'name',
      valueField: 'code',
      getPopupContainer: () => document.body,
    },
  },

  {
    fieldName: 'superuser',
    label: '授权管理人员',
    component: 'PersonalSelector',
    formItemClass: 'col-span-2',
    componentProps: {
      class: 'w-full',
      multiple: true,
      placeholder: '请选择人员',
    },
  },
  {
    fieldName: 'skipSet',
    label: '跳过方式',
    help: '相同节点是否跳过',
    component: 'RadioGroup',
    defaultValue: 1,
    formItemClass: 'col-span-2',
    componentProps: {
      // api: getSkipSet,
      class: 'w-full',
    },
  },
  {
    fieldName: 'backFlag',
    label: '驳回跳转方式',
    help: '驳回自动回原节点',
    component: 'RadioGroup',
    defaultValue: 0,
    formItemClass: 'col-span-2',
    componentProps: {
      options: [
        {
          label: '自动回原节点',
          value: 1,
        },
        {
          label: '不回原节点',
          value: 0,
        },
      ],
    },
  },
  {
    fieldName: 'showStatus',
    label: '适用平台',
    help: '该流程表单适用的平台',
    component: 'CheckboxGroup',
    defaultValue: [],
    formItemClass: 'col-span-2',
    componentProps: {
      options: [
        {
          label: 'PC',
          value: 'pc',
        },
        {
          label: 'Pad',
          value: 'ipad',
        },
        {
          label: '手机',
          value: 'mobile',
        },
      ],
    },
  },
];

export const copyModelInfoFormSchema: FormSchema[] = [
  {
    fieldName: 'fromModelKey',
    label: '来源ModelKey',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'newModelName',
    label: '新表单名称',
    component: 'Input',
    rules: z
      .string({
        required_error: '名称不能为空',
      })
      .trim()
      .min(1, '名称不能为空')
      .max(60, '字符长度不能大于60！'),
  },
  {
    fieldName: 'newCategoryCode',
    label: '新分类',
    rules: 'selectRequired',
    component: 'ApiTreeSelect',
    componentProps: {
      class: 'w-full',
      labelField: 'label',
      valueField: 'value',
      childrenField: 'children',
      api: getFlowCategoryTreeData,
    },
  },
];

export const copyBizModelInfoFormSchema: FormSchema[] = [
  {
    fieldName: 'fromModelKey',
    label: '来源ModelKey',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'newModelName',
    label: '新表单名称',
    component: 'Input',
    rules: z
      .string({
        required_error: '名称不能为空',
      })
      .trim()
      .min(1, '名称不能为空')
      .max(60, '字符长度不能大于60！'),
  },
  {
    fieldName: 'newModelKey',
    label: '新表单Key',
    component: 'Input',
    dependencies: {
      rules(values) {
        const { id, newModelKey } = values;
        return z
          .string({ required_error: '编码不能为空！' })
          .min(1, { message: '编码不能为空！' })
          .max(100, { message: '字符长度不能大于100！' })
          .regex(new RegExp(FormValidPatternEnum.SN), '请输入英文或数字')
          .refine(
            async () => {
              let result = false;
              try {
                result = await checkEntityExist({
                  id,
                  field: 'newModelKey',
                  fieldValue: newModelKey || '',
                  fieldName: '新表单Key',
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
      triggerFields: ['newModelKey'],
    },
  },
  {
    fieldName: 'newCategoryCode',
    label: '新分类',
    rules: 'selectRequired',
    component: 'ApiTreeSelect',
    componentProps: {
      class: 'w-full',
      labelField: 'label',
      valueField: 'value',
      childrenField: 'children',
      api: getFlowCategoryTreeData,
    },
  },
];

export const vxeFlowVariableTableColumns: VxeGridProps['columns'] = [
  {
    title: '序号',
    type: 'seq',
    fixed: 'left',
    width: '50',
    align: 'center',
  },
  {
    title: '变量名称',
    width: 200,
    field: 'value',
    align: 'left',
    editRender: {
      name: 'input',
      placeholder: '请点击输入',
      attrs: {
        style: 'padding-left: 4px;padding-right: 4px;',
      },
    },
  },
  {
    title: '变量标识',
    field: 'key',
    align: 'left',
    editRender: {
      name: 'input',
      placeholder: '请点击输入',
      attrs: {
        style: 'padding-left: 4px;padding-right: 4px;',
      },
    },
  },
  /*  {
    title: '变量类型',
    field: 'variableType',
    align: 'center',
  },*/
  {
    title: '内置变量',
    field: 'innerVariable',
    align: 'center',
    slots: { default: 'innerVariableRender' },
  },
  {
    width: 160,
    title: '操作',
    align: 'center',
    slots: { default: 'action' },
  },
];

export const uploadVariableFileFormSchema: FormSchema[] = [
  {
    fieldName: 'filePath',
    label: '变量配置文件',
    component: 'Input',
  },
];
