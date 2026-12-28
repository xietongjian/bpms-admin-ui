<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

import { Table } from 'ant-design-vue';

import { getApps } from '#/api/privilege/dataAcl';

import { appSelectorColumns } from './setDataAcl.data';

const props = defineProps({
  selectedKeys: {
    type: Array,
    default: () => [],
  },
});
const emit = defineEmits(['change']);
const appList = ref([]);
const selectedRowKeys = ref<string[]>([]);
const selectData = ref<any[]>([]);
const rowSelection: any = {
  selectedRowKeys,
  onChange: selectChange,
};

watch(
  () => props.selectedKeys,
  (val) => {
    selectedRowKeys.value = val as string[];
  },
  { immediate: true },
);

onMounted(() => {
  getApps().then((res) => {
    appList.value = res;
  });
});

function selectChange(_selectedRowKeys: any, selectedRows: any) {
  selectedRowKeys.value = _selectedRowKeys;
  if (selectedRows) {
    selectData.value = selectedRows;
  }
  emit('change', _selectedRowKeys, selectedRows);
}
</script>

<template>
  <div class="app-selector h-[440px]">
    <Table
      size="small"
      bordered
      :data-source="appList"
      :columns="appSelectorColumns as any"
      row-key="sn"
      :scroll="{ y: 360 }"
      :row-selection="rowSelection"
      :pagination="false"
    />
  </div>
</template>
