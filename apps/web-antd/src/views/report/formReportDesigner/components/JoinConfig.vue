<script lang="ts" setup>
import { ref, watch } from 'vue';
import { Button, Cascader, Select, message } from 'ant-design-vue';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

import type { TableMeta } from './commonConfig.data';

import {
  buildFieldCascaderOptions,
  getTableNameByAlias,
  joinConfigColumns,
  joinTypeList,
} from './commonConfig.data';

defineOptions({ name: 'JoinConfig' });

const emit = defineEmits(['change', 'update:variables']);

const props = defineProps({
  variables: { type: String, default: '' },
  tableMap: { type: Object as () => Record<string, TableMeta>, default: () => ({}) },
});

const tableColumnsMap = ref<Record<string, TableMeta>>({});
const fieldOptions = ref<any[]>([]);
const tableOptions = ref<any[]>([]);

const [BasicGrid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: joinConfigColumns,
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

function applyTableMap(data: Record<string, TableMeta>) {
  tableColumnsMap.value = data || {};
  fieldOptions.value = buildFieldCascaderOptions(tableColumnsMap.value);
  tableOptions.value = Object.entries(tableColumnsMap.value).map(([name, table]) => ({
    label: table.tableComment || name,
    value: name,
  }));
}

function loadBaseData(data: Record<string, TableMeta>) {
  applyTableMap(data);
}

watch(
  () => props.tableMap,
  (data) => applyTableMap(data || {}),
  { immediate: true, deep: true },
);

function loadData(record: any) {
  gridApi.grid.loadData([]);
  if (!record?.tableJson) return;
  try {
    const tables = JSON.parse(record.tableJson) as any[];
    const joins = (tables || []).filter((item) => !item.isMainTable);
    const rows = joins.map((item) => {
      const fields = String(item.tableNameJoinField || '').split(' = ');
      const leftField = fields[0] || '';
      const rightField = fields[1] || '';
      return {
        joinType: item.tableNameJoin,
        rightTableName: item.tableName,
        leftTableField: [getTableNameByAlias(leftField.split('.')[0] || '', tableColumnsMap.value), leftField],
        equal: '=',
        rightTableField: [getTableNameByAlias(rightField.split('.')[0] || '', tableColumnsMap.value), rightField],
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
  gridApi.grid.insertAt(
    { joinType: 'LEFT JOIN', rightTableName: undefined, leftTableField: undefined, equal: '=', rightTableField: undefined },
    -1,
  );
  handleDataChange();
}

function handleRemove(row: any) {
  gridApi.grid.remove(row);
  handleDataChange();
}

async function genViewJoinsJson() {
  const rows = gridApi.grid.getData();
  const invalid = rows.find(
    (r: any) => !r.rightTableName || !r.leftTableField?.[1] || !r.rightTableField?.[1],
  );
  if (invalid) {
    message.warning('请完整填写关联配置');
    throw new Error('validation failed');
  }
  return rows.map((item: any) => {
    const rightTable = tableColumnsMap.value[item.rightTableName];
    return {
      tableName: item.rightTableName,
      isMainTable: false,
      tableNameJoin: item.joinType,
      tableNameAlias: rightTable?.tableAlias || '',
      tableNameJoinField: `${item.leftTableField[1]} = ${item.rightTableField[1]}`,
    };
  });
}

defineExpose({ genViewJoinsJson, loadBaseData, loadData, resetJoinConfig });
</script>

<template>
  <div>
    <div class="mb-2 font-bold">关联表配置</div>
    <BasicGrid>
      <template #joinType="{ row }">
        <Select v-model:value="row.joinType" :options="joinTypeList" placeholder="请选择" @change="handleDataChange" />
      </template>
      <template #rightTableName="{ row }">
        <Select v-model:value="row.rightTableName" :options="tableOptions" placeholder="请选择关联表" @change="handleDataChange" />
      </template>
      <template #leftTableField="{ row }">
        <Cascader v-model:value="row.leftTableField" :options="fieldOptions" placeholder="请选择左表字段" @change="handleDataChange" />
      </template>
      <template #rightTableField="{ row }">
        <Cascader v-model:value="row.rightTableField" :options="fieldOptions" placeholder="请选择右表字段" @change="handleDataChange" />
      </template>
      <template #action="{ row }">
        <Button danger size="small" @click="handleRemove(row)">删除</Button>
      </template>
    </BasicGrid>
    <Button type="dashed" block class="mt-2" @click="handleAddRow">添加关联表</Button>
  </div>
</template>
