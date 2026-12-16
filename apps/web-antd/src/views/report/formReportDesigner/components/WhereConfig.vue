<script lang="ts" setup>
import { ref } from 'vue';
import { Button, Cascader, Select, message } from 'ant-design-vue';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

import {
  buildFieldCascaderOptions,
  componentTypeList,
  fieldTypeList,
  getFieldComment,
  getTableNameByAlias,
  matchTypeList,
  whereConfigColumns,
  type TableMeta,
} from './commonConfig.data';

defineOptions({ name: 'WhereConfig' });

const emit = defineEmits(['change', 'update:variables']);

const props = defineProps({
  variables: { type: String, default: '' },
  tableMap: { type: Object as () => Record<string, TableMeta>, default: () => ({}) },
});

const tableColumnsMap = ref<Record<string, TableMeta>>({});
const fieldOptions = ref<any[]>([]);

const [BasicGrid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: whereConfigColumns,
    height: 300,
    border: false,
    pagerConfig: { enabled: false },
    toolbarConfig: { enabled: false },
    rowConfig: { isHover: true },
  },
});

function handleDataChange() {
  const rows = gridApi.grid.getData();
  emit('update:variables', JSON.stringify(rows));
  emit('change');
}

function loadBaseData(data: Record<string, TableMeta>) {
  tableColumnsMap.value = data || {};
  fieldOptions.value = buildFieldCascaderOptions(tableColumnsMap.value);
}

function handleFieldChange(row: any) {
  const field = row.matchColumn?.[1];
  if (!field) return;
  row.matchColumnLabel = getFieldComment(field, tableColumnsMap.value) || field;
  row.component = /time|date|datetime/i.test(field) ? 'ADatePicker' : 'AInput';
  handleDataChange();
}

function handleTypeChange(row: any) {
  row.matchType = row.type === 'search' ? '=' : 'in';
  handleDataChange();
}

function loadData(record: any) {
  gridApi.grid.loadData([]);
  if (!record?.whereJson) return;
  try {
    const wheres = (JSON.parse(record.whereJson) as any[]).filter((i) => i.type !== 'hidden');
    const rows = wheres.map((item) => {
      const tableName = getTableNameByAlias(item.tableNameAlias, tableColumnsMap.value) || '';
      return {
        ...item,
        matchColumn: [tableName, `${item.tableNameAlias}.${item.dataIndex}`],
        matchColumnLabel: item.label,
        matchType: item.operator,
      };
    });
    gridApi.grid.loadData(rows);
  } catch (e) {
    console.error(e);
  }
}

function resetJoinConfig(joinConfig: any[]) {
  gridApi.grid.loadData(joinConfig || []);
}

function handleAddRow() {
  gridApi.grid.insertAt({ matchType: '=', type: 'search', component: 'AInput' }, -1);
  handleDataChange();
}

function handleRemove(row: any) {
  gridApi.grid.remove(row);
  handleDataChange();
}

async function genViewWhereJson() {
  const rows = gridApi.grid.getData();
  const invalid = rows.find((r: any) => !r.matchColumn?.[1]);
  if (invalid) {
    message.warning('请选择查询字段');
    throw new Error('validation failed');
  }
  const result = rows.map((item: any) => {
    const fields = String(item.matchColumn[1]).split('.');
    return {
      field: fields[1],
      label: item.matchColumnLabel,
      operator: item.matchType,
      type: item.type,
      component: item.component || 'AInput',
      labelWidth: 80,
      placeholder: `请输入${item.matchColumnLabel}`,
      dataIndex: fields[1],
      tableNameAlias: fields[0],
    };
  });
  return JSON.stringify(result);
}

defineExpose({ genViewWhereJson, loadBaseData, loadData, resetJoinConfig });
</script>

<template>
  <div>
    <div class="mb-2 font-bold">查询条件配置</div>
    <BasicGrid>
      <template #matchColumn="{ row }">
        <Cascader
          v-model:value="row.matchColumn"
          :options="fieldOptions"
          :show-search="{ filter: (input, path: any[]) => path.some((p) => String(p.label).includes(input)) }"
          placeholder="请选择字段"
          @change="handleFieldChange(row)"
        />
      </template>
      <template #type="{ row }">
        <Select v-model:value="row.type" :options="fieldTypeList" placeholder="请选择" @change="handleTypeChange(row)" />
      </template>
      <template #component="{ row }">
        <Select v-model:value="row.component" :options="componentTypeList" placeholder="请选择" @change="handleDataChange" />
      </template>
      <template #matchType="{ row }">
        <Select v-model:value="row.matchType" :options="matchTypeList" placeholder="请选择" @change="handleDataChange" />
      </template>
      <template #action="{ row }">
        <Button danger size="small" @click="handleRemove(row)">删除</Button>
      </template>
    </BasicGrid>
    <Button type="dashed" block class="mt-2" @click="handleAddRow">添加查询条件</Button>
  </div>
</template>
