<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { Cascader } from 'ant-design-vue';

import {
  getBusinessCategoryTree,
  type BusinessCategoryNode,
} from '#/api/bpm/businessCategory';

defineOptions({ name: 'BusinessCategorySelector' });

interface CategoryOption {
  id: string;
  name: string;
  children?: CategoryOption[];
}

const props = withDefaults(
  defineProps<{
    value?: string;
    placeholder?: string;
    title?: string;
    disabled?: boolean;
    allowClear?: boolean;
  }>(),
  {
    value: '',
    placeholder: '请选择业务分类（按层级选择）',
    title: '选择业务分类',
    disabled: false,
    allowClear: true,
  },
);

const emit = defineEmits<{
  (e: 'update:value', value: string): void;
  (e: 'change', value: { id: string; name: string; path: string } | null): void;
}>();

const fieldNames = { label: 'name', value: 'id', children: 'children' };
const treeData = ref<BusinessCategoryNode[]>([]);
const loading = ref(false);

const showSearchConfig = {
  filter: (inputValue: string, path: any[]) => {
    const text = String(inputValue || '')
      .trim()
      .toLowerCase();
    if (!text) return true;
    return (path || []).some((option: any) => {
      const label = String(option?.name ?? option?.label ?? '').toLowerCase();
      return label.includes(text);
    });
  },
};

const toOptions = (nodes: BusinessCategoryNode[]): CategoryOption[] =>
  (Array.isArray(nodes) ? nodes : [])
    .filter((item) => item && item.id && item.id !== '__uncategorized__')
    .map((item) => {
      const children = toOptions(item.children || []);
      return children.length
        ? { id: String(item.id), name: item.name, children }
        : { id: String(item.id), name: item.name };
    });

const options = computed<CategoryOption[]>(() => toOptions(treeData.value));

function findPath(nodes: BusinessCategoryNode[], id: string, path: string[] = []): string[] {
  for (const node of nodes || []) {
    const current = [...path, String(node.id)];
    if (String(node.id) === id) return current;
    const found = findPath(node.children || [], id, current);
    if (found.length) return found;
  }
  return [];
}

function findNodePath(
  nodes: BusinessCategoryNode[],
  id: string,
  names: string[] = [],
): string[] | null {
  for (const node of nodes || []) {
    const current = [...names, node.name];
    if (String(node.id) === id) return current;
    const found = findNodePath(node.children || [], id, current);
    if (found) return found;
  }
  return null;
}

const selectedPath = computed(() => {
  if (!props.value || props.value === '__uncategorized__') return [];
  return findPath(treeData.value, String(props.value));
});

async function loadTree() {
  loading.value = true;
  try {
    const res: any = await getBusinessCategoryTree();
    const data = res?.data ?? res;
    treeData.value = Array.isArray(data) ? data : [];
  } catch (e) {
    console.error(e);
    treeData.value = [];
  } finally {
    loading.value = false;
  }
}

function handleChange(value: any) {
  const ids = Array.isArray(value) ? value.map(String).filter(Boolean) : [];
  const id = ids.length ? ids[ids.length - 1] : '';
  emit('update:value', id);
  if (!id) {
    emit('change', null);
    return;
  }
  const pathNames = findNodePath(treeData.value, id);
  const node = pathNames
    ? { id, name: pathNames[pathNames.length - 1], path: pathNames.join(' / ') }
    : null;
  emit('change', node);
}

onMounted(() => {
  loadTree();
});
</script>

<template>
  <Cascader
    class="business-category-selector w-full text-xs"
    :value="selectedPath"
    :options="options"
    :field-names="fieldNames"
    :placeholder="placeholder"
    :disabled="disabled"
    :allow-clear="allowClear"
    :show-search="showSearchConfig"
    :change-on-select="true"
    @change="handleChange"
  />
</template>
