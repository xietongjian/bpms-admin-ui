import type { FormSchema } from '#/adapter/form';
import type { VxeGridProps } from '#/adapter/vxe-table';

export const JOB_STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
];

export const JOB_LOG_STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '执行中', value: 'RUNNING' },
  { label: '成功', value: 'SUCCESS' },
  { label: '失败', value: 'FAIL' },
  { label: '跳过', value: 'SKIPPED' },
];

export const JOB_LOG_STATUS_TEXT: Record<string, string> = {
  RUNNING: '执行中',
  SUCCESS: '成功',
  FAIL: '失败',
  SKIPPED: '跳过',
};

export const JOB_LOG_STATUS_COLOR: Record<string, string> = {
  RUNNING: 'processing',
  SUCCESS: 'green',
  FAIL: 'red',
  SKIPPED: 'default',
};

export const JOB_TRIGGER_TYPE_TEXT: Record<string, string> = {
  CRON: '定时触发',
  MANUAL: '手动触发',
};

export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '关键字',
    component: 'Input',
    componentProps: {
      placeholder: '任务名称 / 任务编码',
      allowClear: true,
    },
    formItemClass: 'w-[240px]',
  },
  {
    fieldName: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      placeholder: '任务状态',
      allowClear: true,
      options: JOB_STATUS_OPTIONS,
    },
    formItemClass: 'w-[150px]',
  },
];

export const listColumns: VxeGridProps['columns'] = [
  {
    title: '任务名称',
    field: 'jobName',
    width: 200,
    fixed: 'left',
    slots: { default: 'jobName' },
  },
  {
    title: '任务编码',
    field: 'jobCode',
    width: 190,
    slots: { default: 'jobCode' },
  },
  {
    title: 'Cron 表达式',
    field: 'cronExpression',
    width: 180,
    slots: { default: 'cronExpression' },
  },
  {
    title: '状态',
    field: 'status',
    width: 90,
    slots: { default: 'status' },
  },
  {
    title: '最近执行',
    field: 'lastRunTime',
    width: 200,
    slots: { default: 'lastRunTime' },
  },
  {
    title: '下次执行',
    field: 'nextRunTime',
    width: 170,
    slots: { default: 'nextRunTime' },
  },
  {
    title: '任务说明',
    field: 'description',
    width: 260,
    showOverflow: 'tooltip',
  },
  {
    title: '操作',
    width: 210,
    fixed: 'right',
    slots: { default: 'action' },
  },
];

export const logColumns: VxeGridProps['columns'] = [
  {
    title: '开始时间',
    field: 'startTime',
    width: 170,
    slots: { default: 'startTime' },
  },
  {
    title: '触发方式',
    field: 'triggerType',
    width: 110,
    slots: { default: 'triggerType' },
  },
  {
    title: '状态',
    field: 'status',
    width: 100,
    slots: { default: 'status' },
  },
  {
    title: '耗时',
    field: 'durationMs',
    width: 100,
    slots: { default: 'durationMs' },
  },
  {
    title: '执行实例',
    field: 'instanceId',
    width: 190,
    slots: { default: 'instanceId' },
  },
  {
    title: '执行信息',
    field: 'message',
    width: 280,
    slots: { default: 'message' },
  },
];
