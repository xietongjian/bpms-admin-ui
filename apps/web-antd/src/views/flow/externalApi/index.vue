<script lang="ts" setup>
import type { VxeGridProps } from '#/adapter/vxe-table';
import type { VbenFormProps } from '@vben/common-ui';

import { ref } from 'vue';

import { Page, useVbenForm, useVbenModal } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteExternalApi,
  getApiById,
  getExternalApiCategoryList,
  pagerExternalApi,
  saveOrUpdateExternalApi,
} from '#/api/flow/externalApi';
import { getAllExternalSystem } from '#/api/flow/externalSystem';
import { TableAction } from '#/components/table-action';

const API_TYPES = [
  { label: 'REST 接口', value: 'REST' },
  { label: '数据库', value: 'DB' },
  { label: 'Dubbo 服务', value: 'DUBBO' },
  { label: '消息队列', value: 'MQ' },
  { label: 'WebService', value: 'WS' },
  { label: 'SpringCloud', value: 'SC' },
];

/** 各协议 apiStructure 默认结构 */
const TYPE_TEMPLATES: Record<string, Record<string, any>> = {
  DB: { method: 'POST', sql: '', url: '' },
  DUBBO: { interfaceName: '', methodName: '', params: [] },
  MQ: { method: 'POST', queue: '', url: '' },
  REST: { method: 'GET', url: '' },
  SC: {
    groupName: 'DEFAULT',
    method: 'POST',
    namespaceId: '',
    serverAddr: '',
    serviceId: '',
    url: '',
  },
  WS: { method: 'POST', namespace: '', url: '' },
};

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 110 },
  schema: [
    {
      component: 'Input',
      dependencies: { show: false, triggerFields: ['id'] },
      fieldName: 'id',
      label: 'ID',
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '接口名称',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        onChange: (value: string) => applyTypeTemplate(value),
        options: API_TYPES,
        placeholder: '请选择协议类型',
      },
      defaultValue: 'REST',
      fieldName: 'type',
      label: '协议类型',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: { allowClear: true, options: [], placeholder: '请选择所属系统', showSearch: true },
      fieldName: 'systemId',
      label: '所属系统',
    },
    {
      component: 'Select',
      componentProps: { allowClear: true, options: [], placeholder: '请选择分类', showSearch: true },
      fieldName: 'categoryId',
      label: '接口分类',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: 'JSON，例如 {"url":"","method":"GET"}', rows: 4 },
      defaultValue: '{}',
      fieldName: 'apiStructure',
      label: '接口结构',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: 'JSON 数组，例如 [{"name":"token","value":""}]', rows: 2 },
      defaultValue: '[]',
      fieldName: 'headerStructure',
      label: '请求头',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: 'JSON 数组，描述入参', rows: 2 },
      defaultValue: '[]',
      fieldName: 'inputStructure',
      label: '入参结构',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: 'JSON 数组，描述出参', rows: 2 },
      defaultValue: '[]',
      fieldName: 'outStructure',
      label: '出参结构',
    },
    {
      component: 'Input',
      componentProps: { placeholder: '可选，保存返回值的变量名' },
      fieldName: 'variableName',
      label: '结果变量',
    },
    { component: 'Switch', fieldName: 'isToken', label: '需要令牌' },
    { component: 'Switch', fieldName: 'ignoreException', label: '忽略异常' },
    {
      component: 'Textarea',
      componentProps: { rows: 2 },
      fieldName: 'description',
      label: '描述',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2 gap-x-4',
});

const [Modal, modalApi] = useVbenModal({
  draggable: true,
  onCancel: () => modalApi.close(),
  onConfirm: () => handleSubmit(),
  onOpenChange: async (isOpen) => {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as
      | undefined
      | { isUpdate?: boolean; record?: Record<string, any> };
    await formApi.resetForm();
    await loadOptions();
    if (!data?.record?.id) {
      await formApi.setValues({
        apiStructure: JSON.stringify(TYPE_TEMPLATES.REST),
        type: 'REST',
      });
    }
    if (data?.record?.id) {
      const detail =
        (await getApiById(data.record.id).catch(() => null)) || data.record;
      await formApi.setValues({
        ...detail,
        apiStructure: detail.apiStructure || '{}',
        headerStructure: detail.headerStructure || '[]',
        inputStructure: detail.inputStructure || '[]',
        outStructure: detail.outStructure || '[]',
      });
    }
    modalApi.setState({ title: data?.isUpdate ? '编辑外部接口' : '新增外部接口' });
  },
});

async function loadOptions() {
  const [systems, categories] = await Promise.all([
    getAllExternalSystem().catch(() => []),
    getExternalApiCategoryList().catch(() => []),
  ]);
  await formApi.updateSchema([
    {
      componentProps: {
        allowClear: true,
        options: (systems || []).map((item: any) => ({
          label: item.name,
          value: item.id,
        })),
        placeholder: '请选择所属系统',
        showSearch: true,
      },
      fieldName: 'systemId',
    },
    {
      componentProps: {
        allowClear: true,
        options: (categories || []).map((item: any) => ({
          label: item.name,
          value: item.id,
        })),
        placeholder: '请选择分类',
        showSearch: true,
      },
      fieldName: 'categoryId',
    },
  ]);
}

async function applyTypeTemplate(type: string) {
  const values = (await formApi.getValues()) as Record<string, any>;
  const current = values.apiStructure;
  if (current && current !== '{}' && current.trim() !== '') {
    return;
  }
  await formApi.setValues({
    apiStructure: JSON.stringify(TYPE_TEMPLATES[type] || {}),
  });
}

function parseJson(value: string, label: string) {
  try {
    return JSON.parse(value || '[]');
  } catch {
    message.error(`${label} 不是合法的 JSON`);
    throw new Error(`${label} invalid`);
  }
}

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  const values = (await formApi.getValues()) as Record<string, any>;
  modalApi.setState({ confirmLoading: true });
  try {
    const payload = {
      ...values,
      apiStructure: typeof values.apiStructure === 'string'
        ? JSON.stringify(parseJson(values.apiStructure, '接口结构'))
        : JSON.stringify(values.apiStructure || {}),
      headerStructure: JSON.stringify(parseJson(values.headerStructure, '请求头')),
      inputStructure: JSON.stringify(parseJson(values.inputStructure, '入参结构')),
      outStructure: JSON.stringify(parseJson(values.outStructure, '出参结构')),
      status: values.status ?? 1,
    };
    const res = await saveOrUpdateExternalApi(payload);
    if (res?.success === false) {
      message.error(res?.msg || '保存失败');
      return;
    }
    message.success(res?.msg || '保存成功');
    modalApi.close();
    reloadGrid();
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 60 },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2',
  schema: [
    {
      component: 'Input',
      fieldName: 'keyword',
      label: '关键字',
      componentProps: { placeholder: '请输入关键字', allowClear: true },
    },
    {
      component: 'Select',
      fieldName: 'type',
      label: '协议类型',
      componentProps: { allowClear: true, options: API_TYPES, placeholder: '全部' },
    },
  ],
};

const gridOptions: VxeGridProps = {
  columns: [
    { type: 'seq', width: 60, align: 'center' },
    { field: 'name', title: '接口名称', align: 'left', minWidth: 150 },
    { field: 'type', title: '接口类型', align: 'center', width: 100 },
    { field: 'categoryName', title: '分类', align: 'left', width: 120 },
    {
      field: 'apiStructure',
      title: '接口地址',
      align: 'left',
      minWidth: 220,
      formatter: ({ cellValue }) => {
        try {
          return JSON.parse(cellValue || '{}').url || '-';
        } catch {
          return '-';
        }
      },
    },
    {
      field: 'method',
      title: '请求方式',
      align: 'center',
      width: 100,
      formatter: ({ row }) => {
        try {
          return JSON.parse(row.apiStructure || '{}').method || '-';
        } catch {
          return '-';
        }
      },
    },
    { field: 'description', title: '描述', align: 'left', minWidth: 150 },
    { field: 'createTime', title: '创建时间', width: 180, align: 'center' },
    {
      field: 'action',
      fixed: 'right',
      slots: { default: 'action' },
      title: '操作',
      width: 140,
    },
  ],
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) =>
        await pagerExternalApi({
          ...formValues,
          pageNum: page.currentPage,
          pageSize: page.pageSize,
        }),
    },
  },
};

const [BasicTable, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

const reloadGrid = () => gridApi.reload();

function handleCreate() {
  modalApi.setData({ isUpdate: false, record: null });
  modalApi.open();
}

function handleEdit(record: any) {
  modalApi.setData({ isUpdate: true, record });
  modalApi.open();
}

async function handleDelete(record: any) {
  await deleteExternalApi(record.id);
  await reloadGrid();
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="外部接口管理" @create="handleCreate">
      <template #toolbar-tools>
        <Button type="primary" @click="handleCreate">新增</Button>
      </template>
      <template #action="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              icon: 'clarity:note-edit-line',
              onClick: () => handleEdit(row),
            },
            {
              label: '删除',
              icon: 'ant-design:delete-outlined',
              color: 'error',
              popConfirm: {
                title: '是否确认删除',
                confirm: () => handleDelete(row),
              },
            },
          ]"
        />
      </template>
    </BasicTable>
    <Modal>
      <Form />
    </Modal>
  </Page>
</template>
