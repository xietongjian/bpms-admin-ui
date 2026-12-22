<script lang="ts" setup>
import type { TreeProps } from 'ant-design-vue';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Input, Tag, Tree } from 'ant-design-vue';

import { getCompaniesListData } from '#/api/org/company';
import { getOrgTree } from '#/api/org/dept';

interface OrgItem {
  id: string;
  name?: string;
  shortName?: string;
  fullName?: string;
  fullDeptName?: string;
  fullCompanyName?: string;
  code?: string;
  pid?: string;
  sourceType?: string;
  companyId?: string;
  companyName?: string;
  leaderCode?: string;
  leaderName?: string;
  key?: string;
  disabled?: boolean;
}

type OrgNode = OrgItem & { children?: OrgNode[]; title?: string };

const emit = defineEmits<{
  change: [items: OrgItem[]];
}>();

const fieldNames: TreeProps['fieldNames'] = {
  children: 'children',
  key: 'id',
  title: 'title',
};

const treeData = ref<OrgNode[]>([]);
const selectedList = ref<OrgItem[]>([]);
const selectedKeys = ref<(number | string)[]>([]);
const expandedKeys = ref<(number | string)[]>([]);
const searchValue = ref('');
const multiSelect = ref(false);

const modalTitle = ref('选择组织');

const displayTree = computed(() => {
  const keyword = searchValue.value.trim();
  if (!keyword) {
    return treeData.value;
  }
  return filterNodes(treeData.value, keyword);
});

function filterNodes(nodes: OrgNode[], keyword: string): OrgNode[] {
  const lower = keyword.toLowerCase();
  const result: OrgNode[] = [];
  for (const node of nodes) {
    const title = String(node.title ?? node.name ?? '');
    const matched = title.toLowerCase().includes(lower);
    const children = Array.isArray(node.children)
      ? filterNodes(node.children, keyword)
      : [];
    if (matched) {
      result.push({ ...node });
    } else if (children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

function collectKeys(nodes: OrgNode[], keys: (number | string)[] = []) {
  for (const node of nodes) {
    keys.push(node.id);
    if (Array.isArray(node.children)) {
      collectKeys(node.children, keys);
    }
  }
  return keys;
}

function toOrgItem(node: OrgNode): OrgItem {
  return {
    code: node.code,
    companyId: node.companyId,
    companyName: node.companyName,
    disabled: node.disabled,
    fullCompanyName: node.fullCompanyName,
    fullDeptName: node.fullDeptName,
    fullName: node.fullName,
    id: node.id,
    key: node.key ?? node.id,
    leaderCode: node.leaderCode,
    leaderName: node.leaderName,
    name: node.name,
    pid: node.pid,
    shortName: node.shortName,
    sourceType: node.sourceType,
  };
}

function onCheck(
  checked: Parameters<NonNullable<TreeProps['onCheck']>>[0],
  info: Parameters<NonNullable<TreeProps['onCheck']>>[1],
) {
  const keys = Array.isArray(checked) ? checked : checked.checked;
  selectedKeys.value = keys;
  if (keys.length === 0) {
    selectedList.value = [];
    return;
  }
  const nodes = (info.checkedNodes ?? []) as OrgNode[];
  selectedList.value = nodes.map((node) => toOrgItem(node));
}

function onSelect(
  keys: (number | string)[],
  info: Parameters<NonNullable<TreeProps['onSelect']>>[1],
) {
  selectedKeys.value = keys;
  const nodes = (info.selectedNodes ?? []) as OrgNode[];
  selectedList.value = nodes.map((node) => toOrgItem(node));
}

function onExpand(keys: (number | string)[]) {
  expandedKeys.value = keys;
}

function removeSelectedItem(item: OrgItem) {
  selectedList.value = selectedList.value.filter((it) => it.id !== item.id);
  selectedKeys.value = selectedKeys.value.filter((key) => key !== item.id);
}

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  title: '选择组织',
  onCancel() {
    modalApi.close();
  },
  onConfirm() {
    handleSubmit();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      await initData();
    }
  },
});

async function initData() {
  const data = (modalApi.getData() ?? {}) as Record<string, any>;
  multiSelect.value = Boolean(data.multiple);
  modalTitle.value = data.title || '选择组织';

  const values: OrgItem[] = Array.isArray(data.values) ? data.values : [];
  selectedList.value = values.map((item) => ({ ...item }));
  selectedKeys.value = values.map((item) => item.id ?? item.key ?? item.code);

  const selectType = String(data.selectType ?? data.type ?? '');
  const isCompany = ['1', 'company'].includes(selectType);

  const res: OrgNode[] = isCompany
    ? await getCompaniesListData()
    : await getOrgTree();

  const disableCompany = !isCompany && ['2', 'dept'].includes(selectType);

  if (disableCompany) {
    walk(res, (node) => {
      node.disabled = node.sourceType === '1';
    });
  }

  treeData.value = res;
  const roots = res.map((node: OrgNode) => node.id);
  expandedKeys.value = roots;
}

function walk(nodes: OrgNode[], fn: (node: OrgNode) => void) {
  for (const node of nodes) {
    fn(node);
    if (Array.isArray(node.children)) {
      walk(node.children, fn);
    }
  }
}

function handleSubmit() {
  emit(
    'change',
    selectedList.value.map((item) => ({ ...item })),
  );
  modalApi.close();
}

// OrgSelector 通过 ref 调用 setData/setState/open，与项目内其他选择器弹窗保持一致
defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[800px]" :title="modalTitle">
    <div class="mb-3 flex flex-wrap items-center gap-1">
      <template v-if="selectedList.length > 0">
        <Tag
          v-for="item in selectedList"
          :key="item.id"
          closable
          color="processing"
          @close="removeSelectedItem(item)"
        >
          {{ item.fullDeptName || item.shortName || item.name }}
        </Tag>
      </template>
      <span v-else class="text-sm text-gray-400">请选择组织</span>
    </div>
    <div class="mb-2">
      <Input
        v-model:value="searchValue"
        allow-clear
        placeholder="请输入关键字"
      />
    </div>
    <div class="h-[340px] overflow-y-auto">
      <Tree
        :checked-keys="selectedKeys"
        :checkable="multiSelect"
        :check-strictly="true"
        :expanded-keys="expandedKeys"
        :field-names="fieldNames"
        :selectable="!multiSelect"
        :selected-keys="selectedKeys"
        :tree-data="displayTree"
        @check="onCheck"
        @expand="onExpand"
        @select="onSelect"
      />
    </div>
  </BasicModal>
</template>
