import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '@vben/common-ui';

import { checkEntityExist } from '#/api/privilege/account';
import { FormValidPatternEnum } from '#/enums/commonEnum';

/**
 * 性别列表
 */
const SixList = [
  { label: '男', value: 1 },
  { label: '女', value: 0 },
];

/**
 * 用户类型
 */
const UserTypeList = [
  { label: '普通用户', value: 0 },
  { label: '管理员', value: 1 },
];

export const columns: VxeGridProps['columns'] = [
  {
    title: '头像',
    field: 'image',
    width: 80,
    align: 'center',
    slots: { default: 'image' },
  },
  {
    title: '用户类型',
    field: 'type',
    width: 120,
    align: 'center',
    slots: { default: 'type' },
  },
  {
    title: '用户名',
    field: 'username',
    minWidth: 120,
    align: 'left',
  },
  {
    title: '姓名',
    field: 'realName',
    width: 120,
    align: 'left',
  },
  {
    title: '工号',
    field: 'userNo',
    width: 120,
    align: 'left',
  },
  {
    title: '手机',
    field: 'mobile',
    width: 120,
    align: 'left',
  },
  {
    title: '邮箱',
    field: 'email',
    width: 120,
    align: 'left',
  },
  {
    title: '性别',
    field: 'sex',
    width: 60,
    slots: { default: 'sex' },
  },
  {
    title: '状态',
    field: 'status',
    width: 80,
    align: 'center',
    slots: { default: 'status' },
  },
  {
    title: '所属组',
    field: 'groups',
    align: 'left',
    minWidth: 150,
    slots: { default: 'groups' },
  },
  {
    field: 'action',
    fixed: 'right',
    slots: { default: 'action' },
    title: '操作',
    width: 150,
  },
];

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '请输入账号名/姓名/手机',
      allowClear: true,
    },
    labelWidth: 60,
  },
];

export const accountFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'type',
    label: '用户类型',
    component: 'RadioGroup',
    defaultValue: 0,
    formItemClass: 'col-span-4',
    componentProps: {
      options: UserTypeList,
    },
  },
  {
    // fieldName: 'headImg',
    label: '头像',
    hideLabel: true,
    // component: 'Upload',
    component: 'Input',
    fieldName: 'headImgSlot',
    componentProps: {
      name: 'avatar',
      listType: 'picture-card',
      class: 'avatar-uploader',
      accept: '',
      maxCount: 1,
    },
    formItemClass: 'col-span-1',
    wrapperClass: 'absolute justify-center',
    // slot: 'headImg',
  },
  {
    fieldName: 'realNameSelector',
    label: '关联人员',
    component: 'PersonalSelector',
    formItemClass: 'col-span-2',
    componentProps: {
      placeholder: '请选择人员',
      multiple: false,
      type: 'personal',
      closeOnSelect: false,
      selectOnModal: true,
    },
    dependencies: {
      triggerFields: ['realNameSelector'],
      trigger(values, form) {
        const currentPersonal = values.realNameSelector?.[0];
        if (!currentPersonal) return;
        const code = currentPersonal.code ?? currentPersonal.value;
        const name = currentPersonal.name ?? currentPersonal.label;
        if (!values.id) {
          void form.setFieldValue('username', code, false);
          if (currentPersonal.sex !== undefined) {
            void form.setFieldValue('sex', currentPersonal.sex, false);
          }
          if (currentPersonal.mobile !== undefined) {
            void form.setFieldValue('mobile', currentPersonal.mobile, false);
          }
          if (currentPersonal.email !== undefined) {
            void form.setFieldValue('email', currentPersonal.email, false);
          }
        }
        void form.setFieldValue('userNo', code, false);
        void form.setFieldValue('realName', name, false);
      },
    },
  },
  {
    fieldName: 'userNo',
    label: '工号',
    component: 'Input',
    formItemClass: 'col-span-2',
    // required: true,
    // rules: "required",
    dependencies: {
      rules(values) {
        return z
          .string({
            required_error: '工号不能为空！',
          })
          .min(1, '工号不能为空！')
          .max(30, '字符长度不能大于30！')
          .regex(
            new RegExp(FormValidPatternEnum.CODE),
            '请输入英文或数字且以英文或下划线开头！',
          )
          .refine(
            async () => {
              let result = false;
              try {
                result = await checkEntityExist({
                  id: values.id,
                  field: 'userNo',
                  fieldValue: values.userNo || '',
                  fieldName: '工号',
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
    fieldName: 'username',
    label: '用户名',
    component: 'Input',
    rules: 'required',
    formItemClass: 'col-span-2 col-start-1 items-baseline',
    dependencies: {
      rules(values) {
        return z
          .string({
            required_error: '用户名不能为空！',
          })
          .min(1, '用户名不能为空！')
          .max(30, '字符长度不能大于30！')
          .regex(/^[0-9a-zA-Z_-]{1,}$/, '请输入英文或数字！')
          .refine(
            async () => {
              let result = false;
              try {
                result = await checkEntityExist({
                  id: values.id,
                  field: 'username',
                  fieldValue: values.username || '',
                  fieldName: '用户名',
                });
              } catch (error) {
                console.error(error);
              }
              return result;
            },
            {
              message: '用户名已存在',
            },
          );
      },
      triggerFields: ['username'],
    },
  },
  {
    fieldName: 'realName',
    label: '姓名',
    component: 'Input',
    formItemClass: 'col-span-1',
    hide: true,
  },
  {
    fieldName: 'sex',
    label: '性别',
    component: 'RadioGroup',
    defaultValue: 1,
    componentProps: {
      options: SixList,
    },
    formItemClass: 'col-span-4',
  },
  {
    label: '手机',
    fieldName: 'mobile',
    component: 'Input',
    formItemClass: 'col-span-2',
    dependencies: {
      rules(values) {
        return z
          .string({
            required_error: '手机不能为空！',
          })
          .min(1, '手机不能为空！')
          .max(32, '字符长度不能大于32！')
          .regex(
            new RegExp(FormValidPatternEnum.MOBILE),
            '请输入正确的手机号！',
          )
          .refine(
            async (v) => {
              if (!v) return true;
              let result = false;
              try {
                result = await checkEntityExist({
                  id: values.id,
                  field: 'mobile',
                  fieldValue: values.mobile || '',
                  fieldName: '手机号',
                });
              } catch (error) {
                console.error(error);
              }
              return result;
            },
            { message: '手机号已存在' },
          );
      },
      triggerFields: ['mobile'],
    },
  },
  {
    label: '邮箱',
    fieldName: 'email',
    component: 'Input',
    formItemClass: 'col-span-3',
    dependencies: {
      rules(values) {
        return z
          .string()
          .regex(
            new RegExp(FormValidPatternEnum.EMAIL),
            '请输入正确的邮箱地址！',
          )
          .max(256, '字符长度不能大于256！')
          .refine(
            async (v) => {
              if (!v) return true;
              let result = false;
              try {
                result = await checkEntityExist({
                  id: values.id,
                  field: 'email',
                  fieldValue: values.email || '',
                  fieldName: '邮箱',
                });
              } catch (error) {
                console.error(error);
              }
              return result;
            },
            { message: '邮箱已存在' },
          );
      },
      triggerFields: ['email'],
    },
  },
];

export const passwordFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'passwordNew',
    label: '密码',
    component: 'InputPassword',
    componentProps: {
      placeholder: '密码',
    },
    rules: z
      .string({
        required_error: '密码不能为空！',
      })
      .min(6, '长度必需在6-32之间！')
      .max(32, '长度必需在6-32之间！')
      .regex(/[^\u4E00-\u9FA5]+/, '密码不能输入汉字！'),
  },
  {
    fieldName: 'confirmPassword',
    label: '确认密码',
    component: 'InputPassword',
    dependencies: {
      rules(values) {
        const { passwordNew } = values;
        return z
          .string({
            required_error: '确认密码不能为空',
          })
          .min(1, '长度必需在6-32之间！')
          .max(32, '长度必需在6-32之间！')
          .refine((value) => value === passwordNew, {
            message: '两次输入的密码不一致！',
          });
      },
      triggerFields: ['confirmPassword', 'passwordNew'],
    },
  },
];

export const setGroupFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    label: '选择组',
    fieldName: 'groups',
    component: 'Select',
    labelWidth: 50,
    componentProps: {
      placeholder: '请选择用户组',
      class: 'w-full',
    },
  },
];
