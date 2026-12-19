import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import { h } from 'vue';

import { Tag } from 'ant-design-vue';

const SexObj: Record<string, string> = {
  '1': '男',
  '2': '女',
  '-1': '保密',
};

export const columns = [
  {
    title: '姓名',
    dataIndex: 'name',
    width: 80,
    align: 'left',
  },
  {
    title: '工号',
    dataIndex: 'code',
    width: 150,
    align: 'left',
    customRender: ({ record }: { record: Record<string, any> }) => {
      if (!!record.bizCode) {
        return `${record.code}（${record.bizCode}）`;
      }
      return record.code;
    },
  },
  {
    title: '性别',
    dataIndex: 'sex',
    width: 55,
    align: 'center',
    customRender: ({ record }: { record: Record<string, any> }) => {
      const status = record.sex;
      let color = '#808080';
      if (~~status === 1) {
        color = '#10aeff';
      } else if (~~status === 2) {
        color = '#FF7C99';
      }
      return h(Tag, { color }, () => SexObj[status] ?? '保密');
    },
  },
  {
    title: '公司',
    dataIndex: 'companyName',
    width: 120,
    align: 'left',
  },
  {
    title: '部门',
    dataIndex: 'deptName',
    width: 120,
    align: 'left',
  },
];

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    labelWidth: 60,
    componentProps: {},
  },
];
