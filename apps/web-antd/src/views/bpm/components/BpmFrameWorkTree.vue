<script setup lang="ts">
import type { PropType } from 'vue';

import { computed, h, onMounted, ref } from 'vue';

import { usePreferences } from '@vben/preferences';

import {
  ApartmentOutlined,
  NodeExpandOutlined,
  RetweetOutlined,
} from '@ant-design/icons-vue';
import { DirectoryTree, InputSearch, Menu } from 'ant-design-vue';

import {
  getChildrenBpmnFlow,
  getChildrenTreeNodes,
  getOneTwoLeftTreeNodes,
} from '#/api/bpm/businessflow';
// import { createTheme, NConfigProvider, NTree, treeDark } from 'naive-ui';
// import TreeHeader from '@/components/Tree/src/components/TreeHeader.vue';
import { findNode, getAllParentKeys } from '#/utils/helper/treeHelper';
import { isArray } from '#/utils/is';

defineOptions({ name: 'BpmFrameWorkTree' });

const prop = defineProps({
  draggable: {
    type: Boolean as PropType<boolean>,
    default: false,
  },
  maxLevel: {
    type: Number as PropType<number>,
    default: 2,
  },
  type: {
    type: String as PropType<string>,
    default: '2',
  },
  allowDrop: {
    type: Function as PropType<Function>,
    default: undefined,
  },
  searchable: {
    type: Boolean as PropType<boolean>,
    default: false,
  },
});
const emit = defineEmits([
  'select',
  'dblclick',
  'contextmenu',
  'bind',
  'unbind',
  'dragstart',
  'drop',
]);
const slot = defineSlots<{
  actions(props: { node: any }): any;
}>();
const { isDark } = usePreferences();
const MenuItem = Menu.Item;

const treeTheme = computed(() => {
  // return isDark.value ? createTheme([treeDark]) : undefined;
  return undefined;
});

const treeData = ref<any[]>([]);
const searchKeyword = ref('');
const treeLoading = ref<boolean>(false);

function filterTreeData(nodes: any[], keyword: string): any[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return nodes;
  const result: any[] = [];
  for (const node of nodes || []) {
    const searchText = [
      node.name,
      node.label,
      node.extra?.code,
      node.extra?.ownerName,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    const matched = searchText.includes(kw);
    const children = node.children
      ? filterTreeData(node.children, keyword)
      : [];
    if (matched) {
      result.push({ ...node, children: node.children || undefined });
    } else if (children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

const displayTreeData = computed(() =>
  filterTreeData(treeData.value, searchKeyword.value),
);
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);

function expandAll(expandAll: boolean) {
  expandedKeys.value = expandAll
    ? getAllParentKeys(treeData.value)
    : ([] as string[]);
}

// 节点事件配置
let lastClickTimer: any = null;
const clearClickTimer = () => {
  clearTimeout(lastClickTimer);
  lastClickTimer = null;
};

function handleClick(selectedKeys, e) {
  // selectedKeys, e:{selected: bool, selectedNodes, node, event}
  clearClickTimer();
  lastClickTimer = setTimeout(() => {
    clearClickTimer();
    emit('select', e.node);
  }, 200);
}

function handleMoreMenuClick() {}
const nodeProps = ({ option }) => {
  return {
    onClick() {
      clearClickTimer();
      lastClickTimer = setTimeout(() => {
        clearClickTimer();
        emit('select', option);
      }, 200);
    },
    onDblclick() {
      if (lastClickTimer) {
        clearClickTimer();
      }
      emit('dblclick', option);
      emit('select', option);
      // 1. 如果是子节点，则不处理
      if (option.isLeaf) {
        return;
      }
      // 2. children 不是 array 且不为叶子节点的时候，加载子节点数据并展开
      if (!option.isLeaf && !isArray(option.children)) {
        asyncLoadData(option).then(() => expandedKeys.value.push(option.id));
        return;
      }
      // 未展开时直接展开
      const idx = expandedKeys.value.indexOf(option.id);
      if (idx === -1) {
        expandedKeys.value.push(option.id);
      } else {
        expandedKeys.value.splice(idx, 1);
      }
    },
    onContextmenu() {
      emit('contextmenu', option);
    },
  };
};

// 渲染节点前置图标
function renderIcon({ option }) {
  const type = option.extra.type;
  if (type === '1') {
    return h(ApartmentOutlined, { style: { color: '#d4b106' } });
  }
  if (type === '2') {
    return h(ApartmentOutlined, { style: { color: '#1890ff' } });
  }
  if (type === '3') {
    return h(RetweetOutlined, {
      style: { color: option.extra.status ? '#1890ff' : '#d4b106' },
    });
  }
  if (type === '4') {
    return h(NodeExpandOutlined, { style: { color: '#1890ff' } });
  }
}

// 渲染操作按钮
function renderActions({ option }) {
  return slot.actions({ node: option });
}

// 初始数据加载
async function fetch() {
  try {
    treeLoading.value = true;
    const res = await getOneTwoLeftTreeNodes();
    treeData.value = res;
    expandedKeys.value = getAllParentKeys(res);
  } catch (error) {
    console.error(error);
  } finally {
    treeLoading.value = false;
  }
}

// 异步数据加载
function asyncLoadData(treeNode) {
  return new Promise((resolve) => {
    const id = treeNode.id;
    const type = treeNode.extra.type * 1;
    // 1. 查询流程建模的绑定流程
    if (type === 3 && prop.maxLevel > 3) {
      getChildrenBpmnFlow(id)
        .then((children) => {
          if (children?.length) {
            children.forEach((i) => (i.isLeaf = true));
            treeNode.dataRef.isLeaf = false;
            treeNode.dataRef.children = children;
          } else {
            treeNode.dataRef.children = [];
            treeNode.dataRef.isLeaf = true;
          }
          resolve();
        })
        .catch(() => resolve());
      return;
    }
    // 2. 查询下级子节点及业务流程
    if (type < 3) {
      getChildrenTreeNodes(prop.type, id)
        .then((res = []) => {
          const children = res.filter((i) => {
            const level = i.extra.type * 1;
            if (i.extra.isLeaf === 'true') {
              i.isLeaf = true;
              return level <= prop.maxLevel;
            }
            if (prop.maxLevel === 3) {
              i.isLeaf = level === 3;
              return level <= prop.maxLevel;
            }
            i.isLeaf = level === 4;
            return level <= prop.maxLevel;
          });
          if (children.length > 0) {
            // children.forEach((i) => (i.isLeaf = i.extra.isLeaf === 'true'));
            treeNode.dataRef.isLeaf = false;
            treeNode.dataRef.children = children;
          } else {
            treeNode.dataRef.children = [];
            treeNode.dataRef.isLeaf = true;
          }
          resolve();
        })
        .catch(() => resolve());
      return;
    }
    // 3. 其他情况下，默认是子节点
    treeNode.dataRef.children = [];
    treeNode.dataRef.isLeaf = true;
    resolve();
  });
}

// 查找指定节点对象
function findTreeNode(finder) {
  return findNode(treeData.value, finder);
}

// 更新指定节点子数据
async function handleReload(node) {
  const id = node.id;
  const type = node.extra.type * 1;
  // 大于指定level直接退出
  if (type > prop.maxLevel) return;
  try {
    if (type === 3) {
      const children = await getChildrenBpmnFlow(id);
      if (children?.length) {
        children.forEach((i) => (i.isLeaf = true));
        node.children = children;
      }
      const target = findTreeNode((n) => n.id === node.id);
      target.children = children;
      target.isLeaf = !children?.length;
      return;
    }
    if (type < 3) {
      const res = await getChildrenTreeNodes(prop.type, id);
      const children = res.filter((i) => {
        const level = i.extra.type * 1;
        if (i.extra.isLeaf === 'true') {
          i.isLeaf = true;
          return level <= prop.maxLevel;
        }
        if (prop.maxLevel === 3) {
          i.isLeaf = level === 3;
          return level <= prop.maxLevel;
        }
        i.isLeaf = level === 4;
        return level <= prop.maxLevel;
      });
      const target = findNode(treeData.value, (n) => n.id === node.id);
      target.children = children;
      target.isLeaf = !children?.length;
    }
  } catch (error) {
    console.error(error);
  }
}

// 更新指定数据
function handleUpdate(node, data = {}) {
  for (const dataKey in data) {
    node[dataKey] = data[dataKey];
  }
}

// 删除指定数据
function handleDelete(node) {
  if (!node || !node.parentId) return;
  const parent = findNode(treeData.value, (n) => n.id === node.parentId);
  if (parent && parent.children) {
    parent.children = parent.children.filter((n) => n.id !== node.id);
  }
  if (parent.children.length === 0) {
    parent.isLeaf = true;
  }
}

function handleOpen(node) {
  if (
    node.isLeaf ||
    (Array.isArray(node.chidren) && node.children.length === 0)
  ) {
    return;
  }
  if (!node.children) {
    return handleReload(node);
  }
  const idx = expandedKeys.value.indexOf(node.id);
  if (idx === -1) {
    expandedKeys.value.push(node.id);
  }
}

function handleSelect(node, toggle = false) {
  if (toggle) {
    selectedKeys.value = selectedKeys.value.includes(node.id) ? [] : [node.id];
    return;
  }
  selectedKeys.value = [node.id];
}

onMounted(() => fetch());

defineExpose({
  fetch,
  findTreeNode,
  handleSelect,
  handleReload,
  handleOpen,
  handleUpdate,
  handleDelete,
});
</script>

<template>
  <div class="bg-card h-full" v-loading="treeLoading">
    <div class="h-full n-naive-framework-tree flex flex-col">
      <div class="p-2 border-b border-border flex items-center justify-between">
        <div class="flex-1 text-md font-bold text-foreground">
          流程体系/架构
        </div>
        <div class="">
          <slot name="header"></slot>
        </div>
      </div>
      <div v-if="searchable" class="px-2 pt-2">
        <InputSearch
          v-model:value="searchKeyword"
          allow-clear
          size="small"
          placeholder="搜索"
          class="w-full"
        />
      </div>
      <div
        class="overflow-y-auto flex-1 h-10"
        :spinning="treeLoading"
        tip="加载中..."
      >
        <DirectoryTree
          block-node
          :show-icon="false"
          v-model:expanded-keys="expandedKeys"
          :selected-keys="selectedKeys"
          :tree-data="displayTreeData"
          @select="handleClick"
          :load-data="asyncLoadData"
          :draggable="draggable"
          :render-prefix="renderIcon"
          :render-suffix="renderActions"
          :allow-drop="allowDrop"
          block-line
          key-field="id"
          label-field="name"
          @dragstart="$emit('dragstart', $event)"
          @drop="$emit('drop', $event)"
        >
          <template #icon>
            <!--            {{record.extra.type}}-->
          </template>
          <template #title="record">
            <div class="flex items-start group relative leading-7 gap-1">
              <span class="w-4">
                <ApartmentOutlined class="text-primary" />
              </span>
              <span class="flex-1 !break-all" :title="record.name">
                {{ record.name }}
              </span>
              <div
                class="flex items-center leading-7 justify-between gap-2 invisible group-hover:visible h-full inline-block"
              >
                <slot name="actions" :node="record"></slot>
              </div>
            </div>
          </template>
          <!--          <template #empty>
            <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" class="!mt-4"/>
          </template>-->
        </DirectoryTree>
      </div>
    </div>
  </div>
</template>
