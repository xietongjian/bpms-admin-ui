import {FormValidPatternEnum} from "#/enums/commonEnum";
import { z } from '#/adapter/form';
import type {VbenFormSchema as FormSchema} from '@vben/common-ui';

import pinyin from 'js-pinyin';
import { checkEntityExist } from '#/api/form/bizForm';

export const formBaseInfoFormSchema: FormSchema[] = [
  {
    fieldName: 'id',
    label: '',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'formName',
    label: '',
    component: 'Input',
    hideLabel: true,
    hideRequiredMark: true,
    formItemClass: 'pb-0 [&_div_p]:z-10 [&_div_p]:border [&_div_p]:rounded [&_div_p]:border-destructive [&_div_p]:px-2 [&_div_p]:bg-card [&_div_p]:bottom-[-33px] [&_div_p]:leading-8',
    componentProps: (values) => {
      return {
        placeholder: '流程名称',
        autoComplete: 'off',
        allowClear: false,
        onChange: (e) => {
          console.log(values);
          if (typeof e !== 'string' && !values.id) {
            // 汉字转英文
            let value = e.target.value;
            // 将空格及特殊字符替换替换
            value = value.replace(/[^_|^\d|^\[a-zA-Z\]|^\[\u4e00-\u9fa5\]]/g, '_');
            // 是否统一为小写
            // value = value.toLowerCase();
            values.formKey = pinyin.getCamelChars(value);
          }
        },
      };
    },
    rules: z
        .string({
          required_error: '名称不能为空',
        })
        .trim()
        .min(1, "名称不能为空")
        .max(64, "字符长度不能大于64！")
  },
  {
    fieldName: 'formKey',
    label: '',
    component: 'Input',
    componentProps: {
      placeholder: '标识(自动填充，可修改)',
      autoComplete: 'off',
      allowClear: false,
    },
    hide: true,
  },
];
