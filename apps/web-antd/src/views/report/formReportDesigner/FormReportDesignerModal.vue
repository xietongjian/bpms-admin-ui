<template>
  <BasicModal class="w-[860px]" title="报表设计">
    <BasicForm />
  </BasicModal>
</template>

<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  getAllMainTables,
  getColumnsByTableName,
  getFormInfoSqlById,
  saveFormInfoSql,
} from '#/api/report/formReportDesigner';

const emit = defineEmits<{ success: [] }>();

const currentId = ref<string>();
const currentAlias = ref<string>();
const columnMeta = ref<Record<string, string>>({});

function genAlias() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let value = '';
  for (let i = 0; i < 8; i++) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return `alias_${value}`;
}

const [BasicForm, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 100 },
  layout: 'horizontal',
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
      label: '报表名称',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: { placeholder: '可选，例如 xzl' },
      fieldName: 'categoryCode',
      label: '分类编码',
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        onChange: (value: string) => loadColumnOptions(value),
        placeholder: '请选择主表',
        showSearch: true,
      },
      fieldName: 'mainTable',
      label: '主表',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: { allowClear: true, mode: 'multiple', placeholder: '请选择列' },
      fieldName: 'columns',
      label: '查询列',
    },
    {
      component: 'InputNumber',
      componentProps: { class: 'w-full', min: 0 },
      defaultValue: 0,
      fieldName: 'orderNo',
      label: '排序',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: '高级：WHERE 条件 JSON，默认 []', rows: 3 },
      defaultValue: '[]',
      fieldName: 'whereJson',
      label: 'WHERE条件',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: '高级：ORDER BY 排序 JSON，默认 []', rows: 3 },
      defaultValue: '[]',
      fieldName: 'orderJson',
      label: '排序条件',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel: () => modalApi.close(),
  onConfirm: () => handleSubmit(),
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as
      | undefined
      | { id?: string; isUpdate?: boolean; record?: Record<string, any> };
    await formApi.resetForm();
    currentId.value = data?.id;
    currentAlias.value = undefined;
    columnMeta.value = {};
    await loadTableOptions();

    if (data?.id) {
      const detail = await getFormInfoSqlById({ id: data.id }).catch(() => null);
      if (detail) {
        await fillForm(detail);
      }
    }
    modalApi.setState({ title: data?.isUpdate ? '编辑报表' : '新增报表' });
  },
});

async function loadTableOptions() {
  const tables = await getAllMainTables().catch(() => []);
  await formApi.updateSchema([
    {
      componentProps: {
        allowClear: true,
        onChange: (value: string) => loadColumnOptions(value),
        options: (tables || []).map((table: any) => ({
          label: table.tableComment || table.tableName,
          value: table.tableName,
        })),
        placeholder: '请选择主表',
        showSearch: true,
      },
      fieldName: 'mainTable',
    },
  ]);
}

async function loadColumnOptions(mainTable: string, selected: string[] = []) {
  if (!mainTable) {
    return;
  }
  const columns = await getColumnsByTableName(mainTable).catch(() => []);
  const meta: Record<string, string> = {};
  (columns || []).forEach((column: any) => {
    meta[column.columnName] = column.columnComment || column.columnName;
  });
  columnMeta.value = { ...columnMeta.value, ...meta };
  await formApi.updateSchema([
    {
      componentProps: {
        allowClear: true,
        mode: 'multiple',
        options: (columns || []).map((column: any) => ({
          label: `${column.columnComment}(${column.columnName})`,
          value: column.columnName,
        })),
        placeholder: '请选择列',
      },
      fieldName: 'columns',
    },
  ]);
  await formApi.setValues({ columns: selected });
}

async function fillForm(detail: Record<string, any>) {
  let mainTable = '';
  let selectedColumns: string[] = [];
  try {
    const tables = JSON.parse(detail.tableJson || '[]');
    const main = tables.find((item: any) => item.isMainTable) || tables[0];
    mainTable = main?.tableName || '';
    currentAlias.value = main?.tableNameAlias || undefined;
    // 保留原有明细表的 join 描述，避免编辑时丢失
    currentTables.value = tables;
  } catch {
    /* ignore */
  }
  try {
    const columns = JSON.parse(detail.columnJson || '[]');
    selectedColumns = columns.map((item: any) => item.dataIndex);
    const meta: Record<string, string> = {};
    columns.forEach((item: any) => {
      if (item.dataIndex) {
        meta[item.dataIndex] = item.title || item.dataIndex;
      }
    });
    columnMeta.value = meta;
  } catch {
    /* ignore */
  }

  await formApi.setValues({
    categoryCode: detail.categoryCode || '',
    columns: selectedColumns,
    id: detail.id,
    mainTable,
    name: detail.name,
    orderJson: detail.orderJson || '[]',
    orderNo: detail.orderNo ?? 0,
    whereJson: detail.whereJson || '[]',
  });
  await loadColumnOptions(mainTable, selectedColumns);
}

const currentTables = ref<any[]>([]);

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  const values = (await formApi.getValues()) as Record<string, any>;
  if (!values.mainTable) {
    message.warning('请选择主表');
    return;
  }

  const alias = currentAlias.value || genAlias();
  const selectedColumns: string[] = values.columns || [];

  // 主表信息 + 原有 join 表信息
  const tables = (currentTables.value || []).filter(
    (item) => item && item.tableName !== values.mainTable,
  );
  const tableJson = JSON.stringify([
    {
      isMainTable: true,
      tableName: values.mainTable,
      tableNameAlias: alias,
      tableNameJoin: '',
      tableNameJoinField: '',
    },
    ...tables.map((item) => ({ ...item, isMainTable: false })),
  ]);

  const columnJson = JSON.stringify(
    selectedColumns.map((columnName, index) => ({
      align: 'left',
      dataIndex: columnName,
      orderNo: index + 1,
      resizable: true,
      tableNameAlias: alias,
      title: columnMeta.value[columnName] || columnName,
      width: 151,
    })),
  );

  modalApi.setState({ confirmLoading: true });
  try {
    const result = await saveFormInfoSql({
      categoryCode: values.categoryCode || '',
      columnJson,
      id: currentId.value,
      name: values.name,
      orderJson: values.orderJson || '[]',
      orderNo: values.orderNo ?? 0,
      status: 1,
      tableJson,
      whereJson: values.whereJson || '[]',
    });
    if (result?.success === false) {
      message.error(result?.msg || '保存失败');
      return;
    }
    message.success('保存成功');
    modalApi.close();
    emit('success');
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
