<script lang="ts" setup>
import {
  computed,
  nextTick,
  reactive,
  ref,
  unref,
  watch,
} from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { CloseCircleOutlined } from '@ant-design/icons-vue';
import { useElementSize } from '@vueuse/core';
import { Input, Table, Tag, Tree } from 'ant-design-vue';

import { getOrgTree } from '#/api/org/dept';
import { getPersonalPageList } from '#/api/org/personal';

import { columns } from './selector.data';

const emit = defineEmits(['change']);

const { Search } = Input;

const tableHeight = ref(250);

// 保存被选中的行的id列表
const selectedRowKeyList = ref([]);
// 保存被选中的行的完整数据
const selectedRowsList = ref([]);

const selectorContainerRef = ref();

const { width, height } = useElementSize(selectorContainerRef);
watch(height, () => {
  tableHeight.value = height.value - 150;
});

const [BasicModal, modalApi] = useVbenModal({
  title: '选择人员',
  draggable: true,
  contentClass: 'flex flex-col min-h-[200px] h-full',
  onCancel() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const { selectedList, multiple } =
        modalApi.getData<Record<string, any>>() || {};
      if (selectedList) {
        // debugger;
        selectedRowsList.value = JSON.parse(JSON.stringify(selectedList));
        selectedRowsList.value.forEach((item) => {
          item.code = item.value;
          item.name = item.label;
        });
        selectedRowKeyList.value = selectedRowsList.value
          .map((item: any) => item.code)
          .filter((item: any) => !!item);
      } else {
        selectedRowsList.value = [];
        selectedRowKeyList.value = [];
      }

      // debugger;
      multiSelect.value = multiple;

      await fetchTreeData();
      fetchPageList({ keyword: '' });
      // await initData(values);
      // baseFormApi.setValues(values);
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
  onConfirm() {
    // await baseFormApi.submitForm();
    handleSubmit();
  },
});

const multiSelect = ref<boolean>(false);
const personalTableLoading = ref<boolean>(false);
const treeData = ref<any[]>([]);
const tableData = ref([]);
const searchTxt = ref('');
// 左侧组织树搜索关键字
const treeSearchValue = ref('');
const currentNode = ref({});
// const userStore = useUserStore();
const treeRef = ref<any>(null);

// 组织树搜索：保留命中节点及其父级路径（对齐旧项目 BasicTree 的 search 行为）
function filterNodes(nodes: any[], keyword: string): any[] {
  const lower = keyword.toLowerCase();
  const walk = (list: any[]): any[] => {
    const result: any[] = [];
    for (const node of list) {
      const title = String(node.title ?? node.shortName ?? node.name ?? '');
      const children = Array.isArray(node.children) ? walk(node.children) : [];
      if (title.toLowerCase().includes(lower) || children.length > 0) {
        result.push({ ...node, children });
      }
    }
    return result;
  };
  return walk(nodes);
}

const displayTree = computed(() => {
  const keyword = treeSearchValue.value.trim();
  return keyword ? filterNodes(treeData.value, keyword) : treeData.value;
});

const rowSelection = computed(() => {
  return {
    preserveSelectedRowKeys: true,
    type: multiSelect.value ? 'checkbox' : 'radio',
    selectedRowKeys: selectedRowKeyList,
    onChange: onSelectChange,
  };
});

function getTree() {
  const tree = unref(treeRef);
  if (!tree) {
    throw new Error('tree is null!');
  }
  return tree;
}

const queryParam = ref({
  pageSize: 15,
  pageNum: 1,
});

const changePage = (page, pageSize) => {
  queryParam.value.pageSize = pageSize;
  queryParam.value.pageNum = page;
  fetchPageList({ keyword: unref(searchTxt) });
};

const showSizeChange = (current, pageSize) => {
  queryParam.value.pageSize = pageSize;
  queryParam.value.pageNum = current;
  fetchPageList({ keyword: unref(searchTxt) });
};

const customRow = (record) => {
  return {
    onClick: () => {
      rowClick(record);
    },
  };
};

const pagination = ref({
  pageSize: 15,
  current: 1,
  total: 0,
  showSizeChanger: true, // 显示可改变每页数量
  pageSizeOptions: ['15', '30', '50', '100'], // 每页数量选项
  onChange: changePage,
  onShowSizeChange: showSizeChange,
});

const state = reactive({
  selectedList: [],
  selectedRowKeys: [],
});

async function fetchTreeData() {
  const data = await getOrgTree();
  treeData.value = data;
  await nextTick();
  // 加载后展开节层级
  if (data.length < 10) {
    // getTree()?.filterByLevel(1);
  }
}

async function fetchPageList(params) {
  try {
    let org = {};
    if (unref(currentNode)) {
      if (unref(currentNode) && unref(currentNode).sourceType === '1') {
        // 组织类型代表公司
        org = { companyId: unref(currentNode).id };
      } else if (unref(currentNode) && unref(currentNode).sourceType === '2') {
        // 组织类型代表部门
        org = { deptId: unref(currentNode).id };
      }
    }
    personalTableLoading.value = true;
    const searchInfo = {
      query: {
        pageSize: unref(queryParam).pageSize,
        pageNum: unref(queryParam).pageNum,
      },
      entity: {
        ...params,
        ...org,
      },
    };
    const { rows, total } = await getPersonalPageList(searchInfo);
    tableData.value = rows;
    unref(pagination).current = unref(queryParam).pageNum;
    unref(pagination).pageSize = unref(queryParam).pageSize;
    unref(pagination).total = total;
  } catch {
    unref(pagination).total = 0;
    unref(pagination).current = 1;
    tableData.value = [];
  } finally {
    personalTableLoading.value = false;
  }
}

/*
const [registerModal, {setModalProps, closeModal, changeLoading}] = useModalInner(
    (data) => {
      const {selectorProps} = data;

      multiSelect.value = selectorProps.multiple;
      changeLoading(true);
      // 加载已选中项
      let selectedList = JSON.parse(JSON.stringify(selectorProps.selectedList));
      let selectedRowKeys = selectorProps.selectedList?.map((item) => item.code);

      // 初始化加载
      if (!selectedRowKeys || selectedRowKeys.length <= 0) {
        // 如果没有数据时默认展开当前登录人所在的部门
        let loginUser = userStore.getUserInfo || {};
        // 用户所有的公司：loginUser.companyId
        // 用户所在的部门：loginUser.departmentId
        let defaultExpandNodes = [];
        loginUser.companyId && defaultExpandNodes.push(loginUser.companyId);
        loginUser.departmentId && defaultExpandNodes.push(loginUser.departmentId);
        unref(treeRef)?.setExpandedKeys(defaultExpandNodes);
        if (loginUser.departmentId) {
          unref(treeRef)?.setSelectedKeys([loginUser.departmentId]);
          currentNode.value = {id: loginUser.departmentId, sourceType: '2'};
        }
      }

      try {
        fetch();
        fetchPageList({});
      } finally {
        changeLoading(false);
      }

      Object.assign(state, {
        selectedRowKeys,
        selectedList,
      });
      setModalProps({
        wrapClassName: 'selector-content',
      });
    },
);
*/

// const getTitle = computed(() => '选择人员');

function doSearchFilter(e) {
  queryParam.value.pageNum = 1;
  fetchPageList({ keyword: e, pageNum: 1 });
}

const removeSelectedItem = (code) => {
  selectedRowKeyList.value = selectedRowKeyList.value.filter(
    (tag) => tag !== code,
  );

  const idx = selectedRowsList.value.findIndex((item) => item.code === code);

  selectedRowsList.value.splice(idx, 1);
};

function handleRemoveAll() {
  selectedRowsList.value = [];
  selectedRowKeyList.value = [];
}

// 选择多选框选中行
function onSelectChange(
  selectedKeys: Array<object>,
  selectedRecords: Array<object>,
) {
  selectedRowsList.value = selectedRecords;
  selectedRowKeyList.value = selectedKeys;
  return;
  // , ...state.selectedRowKeys
  // FIXME 这里有个问题：点击行的时候可以进行分页选择，当点击复选框后会把其他页选中的都清掉
  const selectedRowKeys = [...selectedKeys];
  const selectedList = selectedRecords.map((item) => {
    return { id: item.id, code: item.code, name: item.name };
  });
  const temp = [...state.selectedList, ...selectedList];
  const result = selectedKeys.map((item) => {
    const arr = temp.filter((itm) => {
      return itm.code === item;
    });
    return arr[0];
  });

  selectedRowKeyList.value = selectedRowKeys;

  Object.assign(state, {
    selectedRowKeys,
    selectedList: [...result],
  });
}

// 行点击
function rowClick(record: any) {
  const selectedRowKeys = JSON.parse(JSON.stringify(selectedRowKeyList.value));
  const selectedList = JSON.parse(JSON.stringify(selectedRowsList.value));

  const code = record.code;
  if (multiSelect.value) {
    if (selectedRowKeys.length > 0) {
      const haveKeyIdx = selectedRowKeys.indexOf(code);
      if (haveKeyIdx == -1) {
        selectedRowKeys.push(code);
        selectedList.push(record);
      } else {
        selectedRowKeys.splice(haveKeyIdx, 1);
        const idx = selectedList.findIndex((item) => item.code === code);
        if (idx !== -1) {
          selectedList.splice(haveKeyIdx, 1);
        }
      }
    } else {
      selectedRowKeys.push(code);
      selectedList.push(record);
    }
    selectedRowsList.value = selectedList;
    selectedRowKeyList.value = selectedRowKeys;
  } else {
    selectedRowsList.value = [record];
    selectedRowKeyList.value = [code];
  }
}

function handleSubmit() {
  emit('change', selectedRowsList.value);
  modalApi.close();
}

function genPersonalData(record) {
  return {
    label: record.name,
    key: record.code,
    sex: record.sex,
    mobile: record.mobile,
  };
}

// 选择树
function handleSelect(keys, e) {
  if (e.selectedNodes && e.selectedNodes.length > 0) {
    currentNode.value = e.selectedNodes[0];
  } else {
    currentNode.value = {};
  }
  queryParam.value.pageNum = 1;
  unref(pagination).current = 1;
  fetchPageList({});
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="h-[80%] w-[850px]">
    <div class="selected-box group mb-3 flex min-h-[34px] items-center justify-between gap-2 rounded border border-dashed border-[#ccc] px-1 py-1 dark:border-[#4a4a4a]">
      <div class="flex max-h-[62px] min-w-0 flex-1 flex-wrap gap-1 overflow-y-auto">
        <template
          v-if="selectedRowsList && selectedRowsList.length > 0"
          v-for="(item, index) in selectedRowsList"
          :key="index"
        >
          <Tag
            color="processing"
            closable
            @close="removeSelectedItem(item?.code)"
          >
            {{ item?.name }}
          </Tag>
        </template>
        <span class="empty border-0 border-transparent text-sm text-secondary-foreground/40" v-else> 请选择人员 </span>
      </div>
      <span
        v-if="selectedRowsList && selectedRowsList.length > 0"
        class="flex shrink-0 items-center pr-1"
        @click="handleRemoveAll"
      >
        <a class="invisible cursor-pointer p-1 group-hover:visible" title="清空"><CloseCircleOutlined class="text-red-500" /></a>
      </span>
    </div>

    <div ref="selectorContainerRef" class="flex h-0 flex-1 gap-2 p-0">
      <div class="border flex h-full w-[30%] flex-col">
        <div class="h-8 border-b pl-2 leading-8">组织</div>
        <div class="border-b p-2">
          <Input
            v-model:value="treeSearchValue"
            allow-clear
            placeholder="请输入组织名称"
          />
        </div>
        <div class="flex-1 overflow-y-auto p-1">
          <Tree
            class=""
            :click-row-to-expand="false"
            :tree-data="displayTree"
            @select="handleSelect"
            ref="treeRef"
          />
        </div>
      </div>
      <div class="flex h-full w-[70%] flex-col">
        <div class="h-10">
          <Search
            class="w-full"
            v-model:value="searchTxt"
            placeholder="请输入姓名/工号/手机/邮箱"
            @search="doSearchFilter"
            @press-enter="doSearchFilter"
            :allow-clear="true"
          />
        </div>

        <div ref="tableContainerRef" class="bg-card flex-1 border">
          <Table
            :bordered="false"
            size="small"
            :row-class-name="
              (record, index) => (index % 2 === 1 ? 'table-striped' : null)
            "
            class="ant-table-striped"
            :row-selection="rowSelection"
            :columns="columns"
            :data-source="tableData"
            :pagination="pagination"
            :resizable="true"
            :scroll="{ y: tableHeight }"
            :loading="personalTableLoading"
            row-key="code"
            :custom-row="customRow"
          />
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<style scoped lang="scss">
@use '../index.scss';

[data-vxe-ui-theme='light'] .ant-table-striped :deep(.table-striped) td {
  background-color: #fafafa;
}

[data-vxe-ui-theme='dark'] .ant-table-striped :deep(.table-striped) td {
  background-color: rgb(29 29 29);
}
</style>
