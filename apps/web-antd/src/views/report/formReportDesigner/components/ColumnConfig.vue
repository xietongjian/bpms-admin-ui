<script lang="ts" setup>
import { ref, watch } from 'vue';
import { Button, Input, InputNumber, Select, message } from 'ant-design-vue';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

import type { TableMeta } from './commonConfig.data';

import {
  buildFieldCascaderOptions,
  columnConfigColumns,
  getColumnComment,
} from './commonConfig.data';

defineOptions({ name: 'ColumnConfig' });

const emit = defineEmits(['change', 'update:variables']);

const props = defineProps({
  variables: { type: String, default: '' },
  tableMap: { type: Object as () => Record<string, TableMeta>, default: () => ({}) },
});

const tableColumnsMap = ref<Record<string, TableMeta>>({});
const fieldOptions = ref<any[]>([]);

const alignOptions = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' },
];

const [BasicGrid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: columnConfigColumns,
    height: 300,
    border: false,
    pagerConfig: { enabled: false },
    toolbarConfig: { enabled: false },
    rowConfig: { isHover: true, drag: true },
  },
});

function handleDataChange() {
  const rows = gridApi.grid.getData();
  emit('update:variables', JSON.stringify(rows));
  emit('change');
}

function applyTableMap(data: Record<string, TableMeta>) {
  tableColumnsMap.value = data || {};
  fieldOptions.value = buildFieldCascaderOptions(tableColumnsMap.value);
}

function loadBaseData(data: Record<string, TableMeta>) {
  applyTableMap(data);
}

watch(
  () => props.tableMap,
  (data) => applyTableMap(data || {}),
  { immediate: true, deep: true },
);

function handleFieldChange(row: any) {
  const field = row.dataIndexField?.[1];
  if (field) {
    row.dataIndex = String(field).split('.')[1] || field;
    row.tableNameAlias = String(field).split('.')[0];
    row.title = getColumnComment(field, tableColumnsMap.value) || row.dataIndex;
  }
  handleDataChange();
}

function loadData(record: any) {
  gridApi.grid.loadData([]);
  if (!record?.columnJson) return;
  try {
    const columns = JSON.parse(record.columnJson) as any[];
    const rows = (columns || []).map((col, index) => {
      const tableName = Object.entries(tableColumnsMap.value).find(
        ([, t]) => t.tableAlias === col.tableNameAlias,
      )?.[0];
      return {
        dataIndexField: [tableName, `${col.tableNameAlias}.${col.dataIndex}`],
        dataIndex: col.dataIndex,
        tableNameAlias: col.tableNameAlias,
        title: col.title,
        width: col.width || 151,
        align: col.align || 'left',
        dataFormatterSetting: col.dataFormatterSetting,
        orderNo: index + 1,
      };
    });
    gridApi.grid.loadData(rows);
  } catch (error) {
    console.error(error);
  }
}

function resetJoinConfig(joinConfig: any[]) {
  gridApi.grid.loadData(joinConfig || []);
}

function handleAddRow() {
  gridApi.grid.insertAt({ align: 'left', width: 151 }, -1);
  handleDataChange();
}

function handleRemove(row: any) {
  gridApi.grid.remove(row);
  handleDataChange();
}

async function genViewColumnsJson() {
  const rows = gridApi.grid.getData();
  const invalid = rows.find((r: any) => !r.dataIndex);
  if (invalid) {
    message.warning('请选择查询列');
    throw new Error('validation failed');
  }
  const result = rows.map((item: any, index: number) => ({
    align: item.align || 'left',
    dataIndex: item.dataIndex,
    orderNo: index + 1,
    resizable: true,
    tableNameAlias: item.tableNameAlias,
    title: item.title || item.dataIndex,
    width: Number(item.width) || 151,
    dataFormatterSetting: item.dataFormatterSetting,
  }));
  return JSON.stringify(result);
}

defineExpose({ genViewColumnsJson, loadBaseData, loadData, resetJoinConfig });
</script>

<template>
  <div>
    <div class="mb-2 font-bold">查询列配置</div>
    <BasicGrid>
      <template #dataIndex="{ row }">
        <Cascader
          v-model:value="row.dataIndexField"
          :options="fieldOptions"
          placeholder="请选择列"
          @change="handleFieldChange(row)"
        />
      </template>
      <template #title="{ row }">
        <Input v-model:value="row.title" placeholder="列标题" @change="handleDataChange" />
      </template>
      <template #width="{ row }">
        <InputNumber v-model:value="row.width" :min="60" size="small" @change="handleDataChange" />
      </template>
      <template #align="{ row }">
        <Select v-model:value="row.align" :options="alignOptions" size="small" @change="handleDataChange" />
      </template>
      <template #action="{ row }">
        <Button danger size="small" @click="handleRemove(row)">删除</Button>
      </template>
    </BasicGrid>
    <Button type="dashed" block class="mt-2" @click="handleAddRow">添加查询列</Button>
  </div>
</template>
