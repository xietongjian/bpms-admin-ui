import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '@vben/common-ui';

import { getCompanies } from '#/api/org/company';
import { getJobGradeTree } from '#/api/org/jobGrade';
import { checkEntityExist } from '#/api/org/personal';
import { getPositionInfoTree } from '#/api/org/positionInfo';
import { FormValidPatternEnum, RemarkDefaultEnum } from '#/enums/commonEnum';
import { NationalityTypeOptions } from '#/enums/ethnicEnum';

export const columns: VxeGridProps['columns'] = [
  {
    title: '名称',
    field: 'name',
    width: 120,
    align: 'left',
    slots: { default: 'name' },
  },
  {
    title: '工号',
    field: 'code',
    width: 100,
    align: 'left',
    resizable: true,
  },
  {
    title: '状态',
    field: 'status',
    width: 60,
    slots: { default: 'status' },
  },
  {
    title: '手机',
    field: 'mobile',
    width: 120,
    align: 'left',
    resizable: true,
  },
  {
    title: '邮箱',
    field: 'email',
    width: 120,
    align: 'left',
    resizable: true,
  },
  {
    title: '部门',
    field: 'deptName',
    minWidth: 120,
    align: 'left',
    resizable: true,
  },
  {
    title: '公司',
    field: 'companyName',
    minWidth: 120,
    align: 'left',
    resizable: true,
  },
  {
    title: '上级领导',
    field: 'leaderName',
    width: 100,
    align: 'center',
    slots: { default: 'leaderName' },
  },
  {
    title: '角色',
    field: 'roles',
    minWidth: 120,
    align: 'left',
    slots: { default: 'roles' },
  },
  {
    title: '离职日期',
    field: 'leaveDate',
    width: 100,
  },
  {
    title: '创建时间',
    field: 'createTime',
    width: 130,
  },
  {
    title: '创建人',
    field: 'creator',
    width: 130,
  },
  {
    title: '修改时间',
    field: 'updateTime',
    width: 130,
  },
  {
    title: '修改人',
    field: 'updator',
    width: 130,
  },
  {
    field: 'action',
    fixed: 'right',
    slots: { default: 'action' },
    title: '操作',
    width: 180,
  },
];

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '请输入姓名/工号/手机/邮箱',
      allowClear: true,
    },
    labelWidth: 60,
  },
];

// 与旧项目 getPersonalFormSchema 一致：抽屉顶部基础表单
export const personalFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'name',
    label: '姓名',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    rules: z
      .string({ required_error: '姓名不能为空' })
      .trim()
      .min(1, '名称不能为空')
      .max(20, '字符长度不能大于20'),
  },
  {
    fieldName: 'code',
    label: '工号',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    componentProps: {
      class: 'w-full',
    },
    dependencies: {
      rules(values) {
        const { id, code } = values;
        return z
          .string({
            required_error: '工号不能为空',
          })
          .min(1, '工号不能为空')
          .max(100, '最多输入100个字符')
          .regex(new RegExp(FormValidPatternEnum.CODE), '请输入英文或数字')
          .refine(
            async () => {
              let result = false;
              try {
                result = await checkEntityExist({
                  id,
                  field: 'code',
                  fieldValue: code || '',
                  fieldName: '人员工号',
                });
              } catch (error) {
                console.error(error);
              }
              return result;
            },
            {
              message: '工号已存在',
            },
          );
      },
      triggerFields: ['code'],
    },
  },
  {
    fieldName: 'headImg',
    label: '',
    component: 'Input',
    hideLabel: true,
    wrapperClass:
      'absolute [&_.ant-upload-wrapper]:flex [&_.ant-upload-wrapper]:justify-center',
    formItemClass: 'col-span-1 [&_>div]:relative [&_>div]:overflow-visible ',
  },
  {
    fieldName: 'sex',
    label: '性别',
    component: 'RadioGroup',
    defaultValue: 1,
    componentProps: {
      options: [
        { label: '男', value: 1 },
        { label: '女', value: 2 },
        { label: '保密', value: -1 },
      ],
    },
    formItemClass: 'col-span-4 items-baseline',
  },
  {
    fieldName: 'companyId',
    label: '所属公司',
    component: 'ApiTreeSelect',
    componentProps: {
      class: 'w-full',
      api: getCompanies,
      childrenField: 'children',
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
    fieldName: 'deptIdSelector',
    label: '所属部门',
    component: 'OrgSelector',
    defaultValue: '',
    componentProps: {
      multiple: false,
      selectType: '2',
      allowClear: true,
      placeholder: '请选择部门',
    },
    rules: z.string({ required_error: '请选择部门' }).min(1, '请选择部门'),
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'jobGradeCode',
    label: '职级',
    component: 'ApiTreeSelect',
    componentProps: {
      class: 'w-full',
      api: getJobGradeTree,
      childrenField: 'children',
      treeDataSimpleMode: { id: 'value', pId: 'pid', rootPId: null },
      labelField: 'title',
      valueField: 'id',
      allowClear: true,
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'positionCode',
    label: '岗位',
    component: 'ApiTreeSelect',
    componentProps: {
      class: 'w-full',
      api: getPositionInfoTree,
      childrenField: 'children',
      treeDataSimpleMode: { id: 'value', pId: 'pid', rootPId: null },
      labelField: 'title',
      valueField: 'id',
      allowClear: true,
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '手机',
    fieldName: 'mobile',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    rules: z
      .string({
        required_error: '手机号不能为空',
        invalid_type_error: '格式不正确',
      })
      .max(11, '字符长度不能大于11')
      .regex(/^(1[0-9])\d{9}$/, '请输入正确的手机号'),
  },
  {
    label: '邮箱',
    fieldName: 'email',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    rules: z
      .string({ invalid_type_error: '格式不正确' })
      .max(256, '字符长度不能大于256')
      .regex(
        /^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/,
        '请输入正确的邮箱地址',
      )
      .nullish()
      .optional()
      .or(z.literal('')),
  },
  {
    fieldName: 'status',
    label: '在职状态',
    component: 'RadioGroup',
    defaultValue: 1,
    formItemClass: 'col-span-4 items-baseline',
    componentProps: {
      options: [
        { label: '在职', value: 1 },
        { label: '离职', value: 0 },
      ],
    },
  },
  {
    fieldName: 'deptArr',
    label: '兼职部门',
    component: 'OrgSelector',
    componentProps: {
      multiple: true,
      selectType: '2',
      allowClear: true,
      placeholder: '请选择兼职部门',
    },
    formItemClass: 'col-span-4 items-baseline',
  },
  {
    fieldName: 'hidePhone',
    label: '手机隐藏',
    component: 'RadioGroup',
    defaultValue: 0,
    componentProps: {
      options: [
        { label: '显示', value: 0 },
        { label: '隐藏', value: 1 },
      ],
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'hideEmail',
    label: '邮箱隐藏',
    component: 'RadioGroup',
    defaultValue: 0,
    componentProps: {
      options: [
        { label: '显示', value: 0 },
        { label: '隐藏', value: 1 },
      ],
    },
    formItemClass: 'col-span-2 items-baseline',
  },
];

// Tab1 个人信息（旧项目 getPersonalExtendFormSchema）
export const personalExtendFormSchema: FormSchema[] = [
  {
    fieldName: 'nickName',
    label: '昵称',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'age',
    label: '年龄',
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 0,
      max: 200,
      step: 1,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'nation',
    label: '民族',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      showSearch: true,
      options: NationalityTypeOptions,
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'nativePlace',
    label: '籍贯',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'homePhone',
    label: '家庭电话',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    rules: z
      .string()
      .regex(/^((1[0-9]\d{9})|((\d{3,4}-)?\d{7,8}))$/, '请输入正确的电话号码')
      .nullish()
      .optional()
      .or(z.literal('')),
  },
  {
    fieldName: 'officePhone',
    label: '办公电话',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    rules: z
      .string()
      .regex(/^((1[0-9]\d{9})|((\d{3,4}-)?\d{7,8}))$/, '请输入正确的电话号码')
      .nullish()
      .optional()
      .or(z.literal('')),
  },
  {
    fieldName: 'birthdayDate',
    label: '出生日期',
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      valueFormat: 'YYYY-MM-DD',
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    fieldName: 'serviceDate',
    label: '入职日期',
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      valueFormat: 'YYYY-MM-DD',
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '地址',
    fieldName: 'address',
    component: 'Textarea',
    formItemClass: 'col-span-5 items-baseline',
    componentProps: {
      autoSize: {
        minRows: RemarkDefaultEnum.MIN_ROWS,
        maxRows: RemarkDefaultEnum.MAX_ROWS,
      },
    },
    rules: z.string().max(500, '字符长度不能大于500！').nullish().optional(),
  },
];

// Tab2 身份信息（旧项目 getPersonalIdentityFormSchema）
export const personalIdentityFormSchema: FormSchema[] = [
  {
    label: '证件类型',
    fieldName: 'certificateType',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [],
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '证件号码',
    fieldName: 'certificateNumber',
    component: 'Input',
    formItemClass: 'col-span-3 items-baseline',
    dependencies: {
      triggerFields: ['certificateType'],
      rules(values) {
        return z
          .string()
          .refine((value) => !value || !!values.certificateType, {
            message: '请先选择证件类型',
          })
          .nullish()
          .optional()
          .or(z.literal(''));
      },
    },
  },
  {
    label: '政治面貌',
    fieldName: 'politicalStatus',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [],
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '文化程度',
    fieldName: 'degreeEducation',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [],
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-3 items-baseline',
  },
  {
    label: '通信地址',
    fieldName: 'mailAddress',
    component: 'Textarea',
    formItemClass: 'col-span-5 items-baseline',
    componentProps: {
      autoSize: {
        minRows: RemarkDefaultEnum.MIN_ROWS,
        maxRows: RemarkDefaultEnum.MAX_ROWS,
      },
    },
    rules: z.string().max(400, '字符长度不能大于400！').nullish().optional(),
  },
];

// Tab3 学历信息（旧项目 getPersonalEducationFormSchema）
export const personalEducationFormSchema: FormSchema[] = [
  {
    label: '毕业院校',
    fieldName: 'almaMater',
    component: 'Input',
    formItemClass: 'col-span-5 items-baseline',
  },
  {
    label: '学制',
    fieldName: 'educationalSystem',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [],
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '学历',
    fieldName: 'qualification',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [],
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-2 items-baseline',
  },
  {
    label: '学位',
    fieldName: 'degree',
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [],
      getPopupContainer: () => document.body,
    },
    formItemClass: 'col-span-1 items-baseline',
  },
];

// Tab4 紧急联系人（旧项目 getPersonalEmergencyFormSchema）
export const personalEmergencyFormSchema: FormSchema[] = [
  {
    label: '紧急联系人',
    fieldName: 'emergencyContact',
    component: 'Input',
    formItemClass: 'col-span-3 items-baseline',
  },
  {
    label: '紧急联系电话',
    fieldName: 'emergencyPhone',
    component: 'Input',
    formItemClass: 'col-span-2 items-baseline',
    rules: z
      .string()
      .regex(/^((1[0-9]\d{9})|((\d{3,4}-)?\d{7,8}))$/, '请输入正确的电话号码')
      .nullish()
      .optional()
      .or(z.literal('')),
  },
  {
    label: '紧急联系地址',
    fieldName: 'emergencyAddress',
    component: 'Textarea',
    formItemClass: 'col-span-5 items-baseline',
    componentProps: {
      autoSize: {
        minRows: RemarkDefaultEnum.MIN_ROWS,
        maxRows: RemarkDefaultEnum.MAX_ROWS,
      },
    },
    rules: z.string().max(400, '字符长度不能大于400！').nullish().optional(),
  },
];
