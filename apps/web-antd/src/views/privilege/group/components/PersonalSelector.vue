<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';

import {
  ManOutlined,
  QuestionCircleOutlined,
  UserOutlined,
  WomanOutlined,
} from '@ant-design/icons-vue';
import { Avatar, Badge, Table, TreeSelect } from 'ant-design-vue';

import { getOrgTree } from '#/api/org/dept';
import { getByCodes } from '#/api/org/personal';
import { getPersonalPagerModel } from '#/api/privilege/dataAcl';
import { forEach } from '#/utils/helper/treeHelper';
import { EmpInfo } from '#/views/components/EmpInfo';

import { userSelectorColumns } from './setDataAcl.data';

const props = defineProps({
  selectedKeys: {
    type: Array,
    default: () => [],
  },
});
const emit = defineEmits(['change']);
const loading = ref(false);
const keyword = ref('');
const deptId = ref();
const personalList = ref([]);
const deptTreeData = ref<any[]>([]);
const defaultExpandKeys = ref<any[]>([]);
const selectedRowKeys = ref<string[]>([]);
const selectedRows = ref<any[]>([]);
const pagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  pageSizeOptions: ['20', '50', '100'],
});
const rowSelection: any = {
  selectedRowKeys,
  onChange: onSelectChange,
  onSelect,
  onSelectAll,
};

watch(
  () => props.selectedKeys,
  (val) => {
    selectedRowKeys.value = val as string[];
  },
  { immediate: true },
);

onMounted(() => {
  loadData();
  getOrgTreeData();
  initSelectedRows();
});

// 初始化已选人员：编辑场景下根据预选工号反查完整人员信息，避免再次选择时丢失已选数据
function initSelectedRows() {
  const keys = (props.selectedKeys || []) as string[];
  if (keys.length === 0) return;
  getByCodes(keys).then((res: any) => {
    selectedRows.value = (res || []).map((item: any) => ({
      ...item,
      code: item.code ?? item.id ?? item.username,
      name: item.name ?? item.realName,
      id: item.id ?? item.code ?? item.username,
    }));
  });
}

function loadData() {
  loading.value = true;
  getPersonalPagerModel({
    keyword: keyword.value,
    deptId: deptId.value,
    pageNum: pagination.current,
    pageSize: pagination.pageSize,
  })
    .then((res: any) => {
      personalList.value = res.rows;
      pagination.total = res.total;
    })
    .finally(() => {
      loading.value = false;
    });
}

async function getOrgTreeData() {
  const res = await getOrgTree();
  const expandKeys: any[] = [];
  forEach(res, (item: any) => {
    item.disabled = item.sourceType === '1';
    if (item.sourceType === '1') {
      expandKeys.push(item.id);
    }
  });
  defaultExpandKeys.value = expandKeys;
  deptTreeData.value = res;
}

function onSelectChange(_selectedRowKeys: any, _selectRows: any) {
  selectedRowKeys.value = _selectedRowKeys;
}

function onSelect(record: any, selected: boolean) {
  if (selected) {
    selectedRows.value.push(record);
  }
  if (!selected) {
    const delIndex = selectedRows.value.findIndex((val: any) => {
      return val.id === record.id;
    });
    selectedRows.value.splice(delIndex, 1);
  }
  emit('change', selectedRowKeys.value, selectedRows.value);
}

function onSelectAll(selected: boolean, _selectRows: any, changeRows: any) {
  if (selected) {
    selectedRows.value = [...selectedRows.value, ...changeRows];
  }
  if (!selected) {
    let _selectedRows = JSON.parse(JSON.stringify(selectedRows.value));
    const delIndex: any[] = [];
    _selectedRows.forEach((item: any, index: number) => {
      changeRows.forEach((val: any) => {
        if (item.id === val.id) {
          delIndex.push(index);
        }
      });
    });
    _selectedRows = _selectedRows.filter((item: any) => {
      return item !== undefined;
    });
    selectedRows.value = _selectedRows;
  }
  emit('change', selectedRowKeys.value, selectedRows.value);
}

function handleChange(page: any) {
  pagination.current = page.current;
  pagination.pageSize = page.pageSize;
  loadData();
}

function handleSearch() {
  pagination.current = 1;
  loadData();
}
</script>

<template>
  <div class="personal-selector h-[440px]">
    <div class="mb-2">
      <TreeSelect
        v-model:value="deptId"
        show-search
        style="width: 280px"
        :dropdown-style="{ maxHeight: '400px', overflow: 'auto' }"
        placeholder="请选择部门搜索"
        allow-clear
        :tree-default-expanded-keys="defaultExpandKeys"
        :tree-data="deptTreeData"
        tree-node-filter-prop="name"
        @change="handleSearch"
      />
      <a-input-search
        v-model:value="keyword"
        placeholder="请输入名称/工号"
        enter-button="搜索"
        style="width: 320px; margin-left: 12px"
        allow-clear
        @clear="handleSearch"
        @search="handleSearch"
      />
    </div>
    <Table
      size="small"
      bordered
      :loading="loading"
      :data-source="personalList"
      :columns="userSelectorColumns as any"
      row-key="code"
      :scroll="{ y: 360 }"
      :row-selection="rowSelection"
      :pagination="pagination"
      @change="handleChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'name'">
          <EmpInfo :no="record.code" :name="record.name">
            <Badge>
              <template #count>
                <WomanOutlined
                  v-if="record.sex === 2"
                  style="font-size: 12px; color: #f5222d"
                  title="女"
                />
                <ManOutlined
                  v-else-if="record.sex === 1"
                  style="font-size: 12px; color: #1890ff"
                  title="男"
                />
                <QuestionCircleOutlined
                  v-else
                  style="font-size: 12px; color: #808080"
                  title="保密"
                />
              </template>
              <Avatar :src="record.headImg">
                <template #icon>
                  <UserOutlined />
                </template>
              </Avatar>
            </Badge>
            {{ record.name }}
          </EmpInfo>
        </template>
      </template>
    </Table>
  </div>
</template>
