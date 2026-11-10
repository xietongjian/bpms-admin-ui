import type { VxeGridProps } from '#/adapter/vxe-table';

export const reportSqlColumns: VxeGridProps['columns'] = [
  {
    align: 'left',
    field: 'name',
    minWidth: 120,
    showOverflow: 'tooltip',
    title: '报表名称',
  },
  {
    field: 'action',
    fixed: 'right',
    slots: { default: 'action' },
    title: '操作',
    width: 90,
  },
];
