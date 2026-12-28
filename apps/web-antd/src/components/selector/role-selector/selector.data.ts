import type { BasicColumn } from 'ant-design-vue/es/table';

type TranslateFn = (key: string) => string;

export function getRoleColumns(_t: TranslateFn): BasicColumn[] {
  return [
    {
      title: '名称',
      dataIndex: 'name',
      align: 'left',
    },
    {
      title: '编码',
      dataIndex: 'sn',
      align: 'left',
    },
  ];
}
