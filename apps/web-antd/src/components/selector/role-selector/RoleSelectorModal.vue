<script lang="ts" setup>
import { computed, nextTick, reactive, ref, unref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { useUserStore } from '@vben/stores';

import { Input, Table, Tabs, Tag, Tree } from 'ant-design-vue';

import { getCompanies } from '#/api/org/company';
import { getMatrixRoleList, getRoleListByPage } from '#/api/org/role';

import { getRoleColumns } from './selector.data';

defineOptions({ name: 'RoleSelectorModal' });

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '选择角色' },
  selectorProps: {
    type: Object as () => Record<string, any>,
    default: () => ({}),
  },
});
const emit = defineEmits(['change', 'confirm', 'update:open']);

const TabPane = Tabs.TabPane;
const { Search } = Input;
const userStore = useUserStore();

const roleColumns = computed(() => getRoleColumns((k: string) => k));
const multiSelect = ref(false);
const personalTableLoading = ref(false);
const companyRoleTableLoading = ref(false);
const deptRoleTableLoading = ref(false);
const treeData = ref<any[]>([]);
const expandedKeys = ref<string[]>([]);
const selectedTreeKeys = ref<string[]>([]);
const tableData = ref<any[]>([]);
const companyRoleData = ref<any[]>([]);
const deptRoleData = ref<any[]>([]);
const searchTxt = ref('');
const currentNode = ref<Record<string, any>>({});

const queryParam = ref({ pageSize: 15, pageNum: 1 });
const pagination = ref({
  pageSize: 15,
  current: 1,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ['15', '30', '50', '100'],
  onChange(page: number, pageSize: number) {
    queryParam.value.pageSize = pageSize;
    queryParam.value.pageNum = page;
    void fetchPageList({ keyword: unref(searchTxt) });
  },
  onShowSizeChange(current: number, pageSize: number) {
    queryParam.value.pageSize = pageSize;
    queryParam.value.pageNum = current;
    void fetchPageList({ keyword: unref(searchTxt) });
  },
});

const state = reactive({
  selectedList: [] as any[],
  selectedRowKeys: [] as any[],
});

const [BasicModal, modalApi] = useVbenModal({
  class: 'w-[850px] max-w-[94vw]',
  title: '选择角色',
  onConfirm() {
    emit('change', state.selectedList);
    emit('confirm', state.selectedList);
    emit('update:open', false);
    modalApi.close();
  },
  onCancel() {
    emit('update:open', false);
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      emit('update:open', false);
    }
  },
});

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      modalApi.setState({ title: props.title || '选择角色' });
      multiSelect.value = !!props.selectorProps?.multiple;
      state.selectedList = JSON.parse(
        JSON.stringify(props.selectorProps?.selectedList || []),
      );
      state.selectedRowKeys = state.selectedList.map((item: any) => item.id);
      modalApi.open();
      void init();
    } else {
      modalApi.close();
    }
  },
);

async function init() {
  modalApi.setState({ loading: true });
  try {
    await fetchTree();
    if (!currentNode.value?.id) {
      const loginUser: Record<string, any> = (userStore.userInfo as any) || {};
      const companyId = loginUser.companyId ?? loginUser.company?.id;
      if (companyId) {
        const findNode = (nodes: any[]): any => {
          for (const node of nodes || []) {
            if (String(node.id) === String(companyId)) return node;
            const child = Array.isArray(node.children)
              ? findNode(node.children)
              : null;
            if (child) return child;
          }
          return null;
        };
        currentNode.value = findNode(treeData.value) || {
          id: companyId,
          sourceType: '1',
          shortName: loginUser.companyName || loginUser.companyShortName || '',
        };
        expandedKeys.value = [String(companyId)];
        selectedTreeKeys.value = [String(companyId)];
      } else if (loginUser.departmentId) {
        currentNode.value = { id: loginUser.departmentId, sourceType: '2' };
      }
    }
    await fetchPageList({});
  } finally {
    modalApi.setState({ loading: false });
  }
}

async function fetchTree() {
  try {
    const res = await getCompanies();
    treeData.value = mapTree(res || []);
    if (treeData.value.length < 10) {
      await nextTick();
      expandedKeys.value = treeData.value.map((n: any) => String(n.id));
    }
  } catch {
    treeData.value = [];
  }
}

function mapTree(nodes: any[]): any[] {
  return (nodes || []).map((node) => ({
    key: String(node.id),
    title: node.shortName || node.name || node.id,
    ...node,
    children: node.children ? mapTree(node.children) : undefined,
  }));
}

async function fetchPageList(params: Record<string, any>) {
  try {
    if (!currentNode.value?.id) {
      tableData.value = [];
      pagination.value.current = 1;
      pagination.value.total = 0;
      return;
    }
    personalTableLoading.value = true;
    const searchInfo = {
      roleType: 0,
      pageSize: queryParam.value.pageSize,
      pageNum: queryParam.value.pageNum,
      ...params,
      companyId: currentNode.value.id,
    };
    const res: any = await getRoleListByPage(searchInfo);
    const rows = res?.rows || res?.data?.rows || [];
    tableData.value = rows.map((item: any) => ({
      ...item,
      id: `${currentNode.value.id}_${item.id}`,
      name: `${currentNode.value.shortName || ''}-${item.name}`,
    }));
    pagination.value.current = queryParam.value.pageNum;
    pagination.value.pageSize = queryParam.value.pageSize;
    pagination.value.total = res?.total ?? res?.data?.total ?? 0;
  } catch {
    pagination.value.total = 0;
    pagination.value.current = 1;
    tableData.value = [];
  } finally {
    personalTableLoading.value = false;
  }
}

function doSearchFilter(value: string) {
  queryParam.value.pageNum = 1;
  void fetchPageList({ keyword: value, pageNum: 1 });
}

function removeSelectedItem(id: any) {
  state.selectedRowKeys = state.selectedRowKeys.filter((key) => key !== id);
  state.selectedList = state.selectedList.filter((item) => item.id !== id);
}

function onSelectChange(selectedKeys: any[], selectedRecords: any[]) {
  const list = selectedRecords.map((item) => ({
    id: item.id,
    code: item.id,
    name: item.name,
  }));
  const temp = [...state.selectedList, ...list];
  state.selectedRowKeys = selectedKeys;
  state.selectedList = selectedKeys
    .map((key) => temp.find((item) => item.id === key))
    .filter(Boolean) as any[];
}

function rowClick(record: any) {
  if (multiSelect.value) {
    const idx = state.selectedRowKeys.indexOf(record.id);
    if (idx === -1) {
      state.selectedRowKeys.push(record.id);
      state.selectedList.push(record);
    } else {
      state.selectedRowKeys.splice(idx, 1);
      state.selectedList.splice(idx, 1);
    }
  } else {
    state.selectedRowKeys = [record.id];
    state.selectedList = [record];
  }
}

function handleSelect(keys: any[], info: any) {
  selectedTreeKeys.value = keys.map(String);
  if (info?.node) {
    currentNode.value = info.node;
  } else if (keys.length > 0) {
    const findNode = (nodes: any[]): any => {
      for (const node of nodes || []) {
        if (String(node.key) === String(keys[0])) return node;
        const child = Array.isArray(node.children)
          ? findNode(node.children)
          : null;
        if (child) return child;
      }
      return null;
    };
    currentNode.value = findNode(treeData.value) || {};
  } else {
    currentNode.value = {};
  }
  queryParam.value.pageNum = 1;
  pagination.value.current = 1;
  void fetchPageList({});
}

function handleTabsChange(activeKey: any) {
  if (activeKey === 'companyRole') {
    companyRoleTableLoading.value = true;
    getMatrixRoleList({ roleType: 1 })
      .then((res) => {
        companyRoleData.value = Array.isArray(res) ? res : [];
      })
      .catch(() => {
        companyRoleData.value = [];
      })
      .finally(() => {
        companyRoleTableLoading.value = false;
      });
  } else if (activeKey === 'deptRole') {
    deptRoleTableLoading.value = true;
    getMatrixRoleList({ roleType: 2 })
      .then((res) => {
        deptRoleData.value = Array.isArray(res) ? res : [];
      })
      .catch(() => {
        deptRoleData.value = [];
      })
      .finally(() => {
        deptRoleTableLoading.value = false;
      });
  }
}
</script>

<template>
  <BasicModal :title="title || '选择角色'">
    <div
      class="selected-items max-h-[62px] min-h-[34px] overflow-y-auto rounded border border-dashed border-border px-1 pt-1 dark:border-[#4a4a4a] [&_.ant-tag]:mb-1"
    >
      <template v-if="state.selectedList.length > 0">
        <Tag
          v-for="item in state.selectedList"
          :key="item.id"
          color="processing"
          closable
          @close="removeSelectedItem(item.id)"
        >
          {{ item.name }}
        </Tag>
      </template>
      <div v-else class="ant-select-selection-placeholder">请选择角色</div>
    </div>
    <div class="px-2 pb-2">
      <Tabs @change="handleTabsChange">
        <TabPane key="1" tab="基础角色">
          <div class="flex gap-2">
            <div class="w-1/4 overflow-hidden border border-border">
              <div class="border-b border-border px-2 py-1 text-xs">
                组织架构
              </div>
              <Tree
                :tree-data="treeData"
                :expanded-keys="expandedKeys"
                :selected-keys="selectedTreeKeys"
                :block-node="true"
                class="max-h-[300px] overflow-auto p-1"
                @expand="(keys: any) => (expandedKeys = keys)"
                @select="handleSelect"
              />
            </div>
            <div class="w-3/4">
              <Search
                v-model:value="searchTxt"
                placeholder="请输入角色名称"
                allow-clear
                @search="doSearchFilter"
                @press-enter="doSearchFilter"
              />
              <Table
                size="small"
                class="mt-2 ant-table-striped"
                :row-class-name="
                  (_record: any, index: number) =>
                    index % 2 === 1 ? 'table-striped' : undefined
                "
                :row-selection="{
                  type: multiSelect ? 'checkbox' : 'radio',
                  selectedRowKeys: state.selectedRowKeys,
                  onChange: onSelectChange,
                }"
                :columns="roleColumns"
                :data-source="tableData"
                :pagination="pagination"
                :scroll="{ y: 230 }"
                :loading="personalTableLoading"
                row-key="id"
                @row-click="rowClick"
              />
            </div>
          </div>
        </TabPane>
        <TabPane key="companyRole" tab="公司矩阵角色">
          <Table
            size="small"
            class="mt-2 ant-table-striped"
            :row-selection="{
              type: multiSelect ? 'checkbox' : 'radio',
              selectedRowKeys: state.selectedRowKeys,
              onChange: onSelectChange,
            }"
            :columns="roleColumns"
            :data-source="companyRoleData"
            :pagination="false"
            :scroll="{ y: 260 }"
            :loading="companyRoleTableLoading"
            row-key="id"
            @row-click="rowClick"
          />
        </TabPane>
        <TabPane key="deptRole" tab="部门矩阵角色">
          <Table
            size="small"
            class="mt-2 ant-table-striped"
            :row-selection="{
              type: multiSelect ? 'checkbox' : 'radio',
              selectedRowKeys: state.selectedRowKeys,
              onChange: onSelectChange,
            }"
            :columns="roleColumns"
            :data-source="deptRoleData"
            :pagination="false"
            :scroll="{ y: 260 }"
            :loading="deptRoleTableLoading"
            row-key="id"
            @row-click="rowClick"
          />
        </TabPane>
      </Tabs>
    </div>
  </BasicModal>
</template>
