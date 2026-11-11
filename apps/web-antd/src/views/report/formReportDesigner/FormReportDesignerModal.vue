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
      componentProps: { placeholder: '高级：WHERE 条件 JSON，可留空', rows: 3 },
      fieldName: 'whereJson',
      label: 'WHERE条件',
    },
    {
      component: 'Textarea',
      componentProps: { placeholder: '高级：ORDER BY 排序 JSON，可留空', rows: 3 },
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
    mainTable = tables.find((item: any) => item.isMainTable)?.tableName || tables[0]?.tableName || '';
  } catch {
    /* ignore */
  }
  try {
    const columns = JSON.parse(detail.columnJson || '[]');
    selectedColumns = columns.map((item: any) => item.columnName || item.field || item);
  } catch {
    /* ignore */
  }

  await formApi.setValues({
    columns: selectedColumns,
    id: detail.id,
    mainTable,
    name: detail.name,
    orderJson: detail.orderJson || '',
    orderNo: detail.orderNo ?? 0,
    whereJson: detail.whereJson || '',
  });
  await loadColumnOptions(mainTable, selectedColumns);
}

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

  const tableJson = JSON.stringify([
    { isMainTable: true, tableName: values.mainTable },
  ]);
  const columnJson = JSON.stringify(
    (values.columns || []).map((columnName: string) => ({ columnName })),
  );

  modalApi.setState({ confirmLoading: true });
  try {
    const result = await saveFormInfoSql({
      columnJson,
      id: currentId.value,
      name: values.name,
      orderJson: values.orderJson || '[]',
      orderNo: values.orderNo ?? 0,
      status: 1,
      tableJson,
      whereJson: values.whereJson || '[]',
    });
    if (result?.success !== false) {
      message.success('保存成功');
      modalApi.close();
      emit('success');
    } else {
      message.error(result?.msg || '保存失败');
    }
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
