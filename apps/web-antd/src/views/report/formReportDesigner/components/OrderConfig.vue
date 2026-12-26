<script lang="ts" setup>
import { ref, watch } from 'vue';
import { Button, Cascader, Select, message } from 'ant-design-vue';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

import type { TableMeta } from './commonConfig.data';

import {
  buildFieldCascaderOptions,
  getTableNameByAlias,
  orderConfigColumns,
  orderTypeList,
} from './commonConfig.data';

defineOptions({ name: 'OrderConfig' });

const emit = defineEmits(['change', 'update:variables']);

const props = defineProps({
  variables: { type: String, default: '' },
  tableMap: { type: Object as () => Record<string, TableMeta>, default: () => ({}) },
});

const tableColumnsMap = ref<Record<string, TableMeta>>({});
const fieldOptions = ref<any[]>([]);

const [BasicGrid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: orderConfigColumns,
    height: 300,
    border: false,
    pagerConfig: { enabled: false },
    toolbarConfig: { enabled: false },
    rowConfig: { isHover: true },
    editConfig: { trigger: 'click', mode: 'cell', showStatus: true },
  },
  gridEvents: {
    editClosed: handleDataChange,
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

function loadData(record: any) {
  gridApi.grid.loadData([]);
  if (!record?.orderJson) return;
  try {
    const orders = JSON.parse(record.orderJson) as any[];
    const rows = (orders || []).map((item) => {
      const tableName = getTableNameByAlias(item.tableNameAlias, tableColumnsMap.value) || '';
      return {
        ...item,
        matchColumn: [tableName, item.field],
        orderType: item.order,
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
  gridApi.grid.insertAt({ orderType: 'asc' }, -1);
  handleDataChange();
}

function handleRemove(row: any) {
  gridApi.grid.remove(row);
  handleDataChange();
}

async function genViewOrderJson() {
  const rows = gridApi.grid.getData();
  const invalid = rows.find((r: any) => !r.matchColumn || !r.matchColumn[1]);
  if (invalid) {
    message.warning('请选择排序字段');
    throw new Error('validation failed');
  }
  const result = rows.map((item: any) => {
    const fields = String(item.matchColumn[1]).split('.');
    return {
      field: item.matchColumn[1],
      order: item.orderType,
      tableNameAlias: fields[0],
    };
  });
  return JSON.stringify(result);
}

defineExpose({ genViewOrderJson, loadBaseData, loadData, resetJoinConfig });
</script>

<template>
  <div>
    <div class="mb-2 font-bold">默认排序规则</div>
    <BasicGrid>
      <template #matchColumn="{ row }">
        <Cascader
          v-model:value="row.matchColumn"
          :options="fieldOptions"
          :show-search="{ filter: (input, path: any[]) => path.some((p) => String(p.label).includes(input)) }"
          placeholder="请选择排序字段"
          @change="handleDataChange"
        />
      </template>
      <template #orderType="{ row }">
        <Select
          v-model:value="row.orderType"
          :options="orderTypeList"
          placeholder="请选择排序方式"
          @change="handleDataChange"
        />
      </template>
      <template #action="{ row }">
        <Button danger size="small" @click="handleRemove(row)">删除</Button>
      </template>
    </BasicGrid>
    <Button type="dashed" block class="mt-2" @click="handleAddRow">添加默认排序</Button>
  </div>
</template>
