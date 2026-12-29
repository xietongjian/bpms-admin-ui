import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import { markRaw } from 'vue';

import { z } from '#/adapter/form';
import Esign from '#/views/components/common/widgets/esign/index.vue';

export interface ListItem {
  key: string;
  title: string;
  description: string;
  extra?: string;
  avatar?: string;
  color?: string;
}

// tab的list
export const settingList = [
  {
    key: '1',
    name: '基本设置',
    component: 'BaseSetting',
  },
  {
    key: '2',
    name: '安全设置',
    component: 'SecureSetting',
  },
  /*  {
    key: '3',
    name: '账号绑定',
    component: 'AccountBind',
  },
  {
    key: '4',
    name: '新消息通知',
    component: 'MsgNotify',
  },*/
];

// 基础设置 form（按原项目逻辑：只读展示登录用户信息 + 手写签名即时保存）
export function createBaseSetSchemas(
  onSignatureChange: (value: string) => void,
): FormSchema[] {
  return [
    {
      fieldName: 'realName',
      component: 'Input',
      label: '姓名',
      componentProps: { disabled: true },
    },
    {
      fieldName: 'userNo',
      component: 'Input',
      label: '工号',
      componentProps: { disabled: true },
    },
    {
      fieldName: 'tel',
      component: 'Input',
      label: '联系电话',
      componentProps: { disabled: true },
    },
    {
      fieldName: 'email',
      component: 'Input',
      label: '邮箱',
      componentProps: { disabled: true },
    },
    {
      fieldName: 'companyName',
      component: 'Input',
      label: '所属公司',
      componentProps: { disabled: true },
    },
    {
      fieldName: 'deptName',
      component: 'Input',
      label: '所属部门',
      componentProps: { disabled: true },
    },
    {
      fieldName: 'signatureImg',
      label: '手写签名',
      component: markRaw(Esign),
      componentProps: {
        onChange: onSignatureChange,
      },
      help: '点击编辑签名，保存后立即生效',
      formItemClass: 'col-span-2',
    },
  ];
}

// 安全设置 list
export const secureSettingList: ListItem[] = [
  {
    key: '1',
    title: '账户密码',
    description: '当前密码强度：：强',
    extra: '修改',
  },
  /* {
    key: '2',
    title: '密保手机',
    description: '已绑定手机：：138****8293',
    extra: '修改',
  },
  {
    key: '3',
    title: '密保问题',
    description: '未设置密保问题，密保问题可有效保护账户安全',
    extra: '修改',
  },
  {
    key: '4',
    title: '备用邮箱',
    description: '已绑定邮箱：：ant***sign.com',
    extra: '修改',
  },
  {
    key: '5',
    title: 'MFA 设备',
    description: '未绑定 MFA 设备，绑定后，可以进行二次确认',
    extra: '修改',
  },*/
];

// 账号绑定 list
export const accountBindList: ListItem[] = [
  {
    key: '1',
    title: '绑定淘宝',
    description: '当前未绑定淘宝账号',
    extra: '绑定',
    avatar: 'ri:taobao-fill',
    color: '#ff4000',
  },
  {
    key: '2',
    title: '绑定支付宝',
    description: '当前未绑定支付宝账号',
    extra: '绑定',
    avatar: 'fa-brands:alipay',
    color: '#2eabff',
  },
  {
    key: '3',
    title: '绑定钉钉',
    description: '当前未绑定钉钉账号',
    extra: '绑定',
    avatar: 'ri:dingding-fill',
    color: '#2eabff',
  },
];

// 新消息通知 list
export const msgNotifyList: ListItem[] = [
  {
    key: '1',
    title: '账户密码',
    description: '其他用户的消息将以站内信的形式通知',
  },
  {
    key: '2',
    title: '系统消息',
    description: '系统消息将以站内信的形式通知',
  },
  {
    key: '3',
    title: '待办任务',
    description: '待办任务将以站内信的形式通知',
  },
];

export const passwordFormSchema: FormSchema[] = [
  {
    fieldName: 'oldPassword',
    label: '当前密码',
    component: 'StrengthMeter',
    componentProps: {
      placeholder: '当前密码',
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
    fieldName: 'passwordNew',
    label: '新密码',
    component: 'StrengthMeter',
    componentProps: {
      placeholder: '新密码',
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
