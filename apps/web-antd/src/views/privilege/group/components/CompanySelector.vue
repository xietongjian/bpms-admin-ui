<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

import { Table } from 'ant-design-vue';

import { getCompanyTree } from '#/api/privilege/dataAcl';

import { companySelectorColumns } from './setDataAcl.data';

const props = defineProps({
  selectedKeys: {
    type: Array,
    default: () => [],
  },
});
const emit = defineEmits(['change']);
const companyList = ref([]);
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
  getCompanyTree().then((res) => {
    companyList.value = res;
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
  <div class="company-selector h-[460px]">
    <Table
      size="small"
      bordered
      :data-source="companyList"
      :columns="companySelectorColumns as any"
      row-key="id"
      :scroll="{ y: 420 }"
      :row-selection="rowSelection"
      :pagination="false"
    />
  </div>
</template>
