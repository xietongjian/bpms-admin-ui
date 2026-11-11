import type {VbenFormSchema as FormSchema} from '@vben/common-ui';
import type {VxeGridProps} from '#/adapter/vxe-table';
import {h} from 'vue'
import {Tag, Tree, Table, Input, Checkbox, Radio} from 'ant-design-vue';


export const columns = [
  {
    title: '名称',
    dataIndex: 'name',
    align: 'left',
  },
  {
    title: '标识',
    dataIndex: 'modelKey',
    width: 120,
    align: 'left',
  },
  {
    title: '发布状态',
    dataIndex: 'statusName',
    width: 80,
    align: 'center',
    formatter: ({ row }) => row.statusName || '-',
  },
  {
    title: '系统',
    dataIndex: 'appName',
    width: 120,
    align: 'left',
  },
  {
    title: '预览',
    dataIndex: 'opt',
    width: 80,
    align: 'center',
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
