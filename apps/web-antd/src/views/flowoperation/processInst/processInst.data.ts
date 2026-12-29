import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';
import { getAll } from '#/api/base/app';
import { getProcessStatusEnums } from '#/api/flowoperation/processInst';

export const columns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 60, align: 'center' },
  {
    title: '流程标题',
    field: 'formName',
    align: 'left',
    minWidth: 300,
    resizable: true,
    slots: { default: 'formName' },
  },
  {
    title: '流程实例ID',
    field: 'processInstanceId',
    align: 'left',
    width: 200,
    resizable: true,
  },
  {
    title: '流程模板',
    field: 'processDefinitionName',
    align: 'left',
    width: 200,
    resizable: true,
    slots: { default: 'processDefinitionName' },
  },
  {
    title: '业务单号',
    field: 'businessKey',
    align: 'left',
    width: 200,
    resizable: true,
  },
  {
    title: '状态',
    field: 'processStatusName',
    width: 100,
    align: 'center',
    slots: { default: 'processStatusName' },
  },
  {
    title: '提交单位',
    field: 'startedUserComName',
    align: 'left',
    width: 200,
    resizable: true,
  },
  {
    title: '提交部门',
    field: 'startedUserDeptName',
    align: 'left',
    width: 100,
    resizable: true,
  },
  {
    title: '提交人',
    field: 'startedUserName',
    width: 100,
    align: 'center',
  },
  {
    title: '提交时间',
    field: 'startTime',
    width: 180,
    align: 'left',
    sortable: true,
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
      placeholder: '请输入名称/标识',
      allowClear: true,
    },
  },
  {
    fieldName: 'businessKey',
    label: '业务单号',
    component: 'Input',
    componentProps: {
      placeholder: '请输入业务表单编号',
      allowClear: true,
    },
  },
  {
    fieldName: 'processInstanceId',
    label: '流程实例ID',
    component: 'Input',
    componentProps: {
      placeholder: '请输入流程实例ID',
      allowClear: true,
    },
  },
  {
    fieldName: 'appSn',
    label: '系统',
    component: 'ApiSelect',
    componentProps: {
      class: 'w-full',
      api: getAll,
      fieldNames: {
        value: 'sn',
        label: 'name',
      },
      placeholder: '请选择系统',
      allowClear: true,
    },
  },
  {
    fieldName: 'processDefinitionKey',
    label: '流程模板',
    component: 'ModelInfoSelector',
    componentProps: {
      allowClear: true,
      placeholder: '请选择流程模板',
      multiple: false,
      title: '选择流程模板',
    },
  },
  {
    fieldName: 'companyId',
    label: '提交单位',
    component: 'OrgSelector',
    componentProps: {
      allowClear: true,
      placeholder: '请选择提交单位',
      selectType: '1',
    },
  },
  {
    fieldName: 'deptId',
    label: '提交部门',
    component: 'OrgSelector',
    componentProps: {
      allowClear: true,
      placeholder: '请选择提交部门',
      selectType: '2',
    },
  },
  {
    fieldName: 'startedUserIds',
    label: '提交人',
    component: 'PersonalSelector',
    componentProps: {
      allowClear: true,
      placeholder: '请选择提交人',
      multiple: false,
    },
  },
  {
    fieldName: 'dateRange',
    label: '时间范围',
    component: 'RangePicker',
    componentProps: {
      placeholder: ['开始时间', '结束时间'],
      allowClear: true,
      format: 'YYYY-MM-DD',
      showTime: false,
    },
  },
  {
    fieldName: 'processStatus',
    label: '状态',
    component: 'ApiSelect',
    componentProps: {
      api: getProcessStatusEnums,
      labelField: 'value',
      valueField: 'label',
    },
    dependencies: {
      disabled() {
        return true;
      },
      triggerFields: ['processStatus'],
    },
  },
];

export const processNodeSelectionFormSchema: FormSchema[] = [
  {
    fieldName: 'activityIds',
    label: '选择节点',
    component: 'Select',
    componentProps: {
      placeholder: '请选择任务节点',
      options: [],
    },
    rules: 'selectRequired',
  },
  {
    fieldName: 'message',
    hide: true,
    label: '干预信息',
    component: 'Textarea',
    rules: z.string().max(4000, '字符长度不能大于4000！').nullable().optional(),
    componentProps: {
      placeholder: '请输入干预信息',
      autoSize: {
        minRows: 2,
        maxRows: 10,
      },
    },
  },
];

export const processVersionSelectionFormSchema: FormSchema[] = [
  {
    fieldName: 'version',
    label: '版本',
    component: 'Select',
    componentProps: {
      placeholder: '请选择流程版本',
      options: [],
    },
    rules: 'selectRequired',
  },
  {
    fieldName: 'params',
    label: '参数',
    // vben5 使用 `<template #params>`（插槽名即 fieldName）承载自定义内容，
    // 参数 Key 非空 / 不重复的校验在 ProcessVersionSelectionModal 中完成。
  },
];

// 修改流程名称（对应旧项目 processNameEditFormSchema）
export const processNameEditFormSchema: FormSchema[] = [
  {
    fieldName: 'procInstId',
    label: 'ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'oldProcessName',
    label: '原流程名称',
    component: 'Input',
    componentProps: {
      readonly: true,
    },
  },
  {
    fieldName: 'formName',
    label: '新流程名称',
    component: 'Input',
    componentProps: {
      placeholder: '请输入新流程名称',
    },
    rules: z.string().min(1, '请输入新流程名称').max(500, '最多500个字符'),
  },
];
