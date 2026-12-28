<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, Input, InputNumber, message, Modal, Select } from 'ant-design-vue';

import {
  deleteBusinessCategory,
  getBusinessCategoryTree,
  saveBusinessCategory,
  type BusinessCategoryItem,
  type BusinessCategoryNode,
} from '#/api/bpm/businessCategory';

import CategoryTree from './CategoryTree.vue';

defineOptions({ name: 'BusinessCategoryManageModal' });

interface CategoryTreeItem {
  id: string;
  name: string;
  count?: number;
  fullTitle?: string;
  children?: CategoryTreeItem[];
}

const CN_LEVELS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

const emit = defineEmits<{
  changed: [void];
}>();

const loading = ref(false);
const saving = ref(false);
const rawTree = ref<BusinessCategoryNode[]>([]);
const expandedIds = ref<string[]>([]);
const selectedId = ref('');
const form = reactive<BusinessCategoryItem>({
  id: undefined,
  parentId: undefined,
  name: '',
  sortNo: 0,
});

const validChildren = (node: BusinessCategoryNode) =>
  (Array.isArray(node.children) ? node.children : []).filter(
    (child) => child && child.id && child.id !== '__uncategorized__',
  );

const treeNodes = computed<CategoryTreeItem[]>(() => {
  const build = (nodes: BusinessCategoryNode[], parentPath = ''): CategoryTreeItem[] =>
    (Array.isArray(nodes) ? nodes : [])
      .filter((item) => item && item.id && item.id !== '__uncategorized__')
      .map((item) => {
        const fullTitle = parentPath ? `${parentPath} / ${item.name}` : item.name;
        const children = build(validChildren(item), fullTitle);
        return {
          id: item.id,
          name: item.name,
          fullTitle,
          children: children.length ? children : undefined,
        } as CategoryTreeItem;
      });
  return build(rawTree.value);
});

const parentOptions = computed(() => {
  const excluded = new Set<string>();
  if (form.id) {
    excluded.add(form.id);
    collectDescendantIds(rawTree.value, form.id, excluded);
  }
  const options: Array<{ label: string; value: string }> = [];
  const walk = (nodes: BusinessCategoryNode[], depth = 0) => {
    (Array.isArray(nodes) ? nodes : []).forEach((node) => {
      if (!node || !node.id || node.id === '__uncategorized__') return;
      if (!excluded.has(node.id)) {
        options.push({
          label: `${'　'.repeat(depth)}${node.name}`,
          value: node.id,
        });
      }
      walk(validChildren(node), depth + 1);
    });
  };
  walk(rawTree.value);
  return options;
});

const formDepth = computed(() => {
  if (!form.parentId) return 0;
  const parentDepth = getNodeDepth(rawTree.value, form.parentId);
  return parentDepth >= 0 ? parentDepth + 1 : 0;
});

const formTitle = computed(() => {
  const depth = formDepth.value;
  if (depth === 0) {
    return form.id ? '编辑业务域' : '新增业务域';
  }
  const level = CN_LEVELS[depth] || String(depth + 1);
  return `${form.id ? '编辑' : '新增'}${level}级分类`;
});

const formTypeTag = computed(() => {
  const depth = formDepth.value;
  if (depth === 0) return '一级业务域';
  const level = CN_LEVELS[depth] || String(depth + 1);
  return `${level}级分类`;
});

const canAddChild = computed(() => Boolean(form.id) && form.id !== '__uncategorized__');

function collectDescendantIds(nodes: BusinessCategoryNode[], id: string, result: Set<string>) {
  (Array.isArray(nodes) ? nodes : []).forEach((node) => {
    if (!node || !node.id) return;
    if (node.id === id) {
      collectAllIds(node.children || [], result);
      return;
    }
    collectDescendantIds(node.children || [], id, result);
  });
}

function collectAllIds(nodes: BusinessCategoryNode[], result: Set<string>) {
  (Array.isArray(nodes) ? nodes : []).forEach((node) => {
    if (!node || !node.id) return;
    result.add(node.id);
    collectAllIds(node.children || [], result);
  });
}

function collectExpandableIds(nodes: BusinessCategoryNode[]): string[] {
  const result: string[] = [];
  const walk = (list: BusinessCategoryNode[]) => {
    (Array.isArray(list) ? list : []).forEach((node) => {
      if (!node || !node.id || node.id === '__uncategorized__') return;
      const children = validChildren(node);
      if (children.length) {
        result.push(node.id);
        walk(children);
      }
    });
  };
  walk(nodes);
  return result;
}

function findRawNode(nodes: BusinessCategoryNode[], id: string): BusinessCategoryNode | null {
  for (const node of nodes || []) {
    if (!node) continue;
    if (node.id === id) return node;
    const found = findRawNode(node.children || [], id);
    if (found) return found;
  }
  return null;
}

function getNodeDepth(nodes: BusinessCategoryNode[], id: string, depth = 0): number {
  for (const node of nodes || []) {
    if (!node || !node.id) continue;
    if (node.id === id) return depth;
    const found = getNodeDepth(node.children || [], id, depth + 1);
    if (found >= 0) return found;
  }
  return -1;
}

function toggleExpand(id: string) {
  expandedIds.value = expandedIds.value.includes(id)
    ? expandedIds.value.filter((item) => item !== id)
    : [...expandedIds.value, id];
}

function expandAncestors(id: string) {
  const ancestors: string[] = [];
  let current = findRawNode(rawTree.value, id);
  while (current?.parentId) {
    ancestors.push(current.parentId);
    current = findRawNode(rawTree.value, current.parentId);
  }
  if (ancestors.length) {
    expandedIds.value = Array.from(new Set([...expandedIds.value, ...ancestors]));
  }
}

function fillForm(id: string) {
  const source = id ? findRawNode(rawTree.value, id) : null;
  selectedId.value = source?.id || '';
  form.id = source?.id;
  form.parentId = source?.parentId || undefined;
  form.name = source?.name || '';
  form.sortNo = source?.sortNo ?? 0;
  if (source?.id) {
    expandAncestors(source.id);
  }
}

async function loadTree(preferId?: string) {
  loading.value = true;
  try {
    const res: any = await getBusinessCategoryTree();
    const data = res?.data ?? res;
    rawTree.value = Array.isArray(data) ? data : [];
    const targetId = preferId || selectedId.value || treeNodes.value[0]?.id || '';
    if (targetId && findRawNode(rawTree.value, targetId)) {
      fillForm(targetId);
    } else if (!form.id) {
      fillForm('');
    }
    if (!expandedIds.value.length) {
      expandedIds.value = collectExpandableIds(rawTree.value);
    }
  } catch (e) {
    console.error(e);
    message.error('加载分类失败');
  } finally {
    loading.value = false;
  }
}

function startCreate(parentId?: string) {
  form.id = undefined;
  form.parentId = parentId;
  form.name = '';
  form.sortNo = 0;
  selectedId.value = parentId || '';
}

function addChild() {
  if (!form.id) return;
  const parentId = form.id;
  if (!expandedIds.value.includes(parentId)) {
    expandedIds.value = [...expandedIds.value, parentId];
  }
  startCreate(parentId);
  nextTick(() => {
    const input = document.querySelector<HTMLInputElement>('.category-manage-form input');
    input?.focus();
  });
}

function handleSelect(id: string) {
  if (id) fillForm(id);
}

async function handleSave() {
  if (!form.name?.trim()) {
    message.warning('请输入分类名称');
    return;
  }
  saving.value = true;
  try {
    const res: any = await saveBusinessCategory({
      id: form.id,
      parentId: form.parentId || undefined,
      name: form.name.trim(),
      sortNo: Number(form.sortNo ?? 0),
    });
    const data = res?.data ?? res;
    message.success('保存成功');
    await loadTree(data?.id);
    emit('changed');
  } catch (e) {
    console.error(e);
  } finally {
    saving.value = false;
  }
}

function handleDelete() {
  if (!form.id) return;
  Modal.confirm({
    title: '删除分类',
    content: `确定删除分类「${form.name}」吗？`,
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        await deleteBusinessCategory(form.id as string);
        message.success('删除成功');
        selectedId.value = '';
        await loadTree('');
        emit('changed');
      } catch (e) {
        console.error(e);
      }
    },
  });
}

const [BasicModal, modalApi] = useVbenModal({
  class: 'w-[820px]',
  title: '管理业务分类',
  showConfirmButton: false,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    selectedId.value = '';
    expandedIds.value = [];
    startCreate();
    void loadTree();
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal>
    <div class="flex min-h-[420px] gap-4 pt-1">
      <aside
        class="flex w-[300px] shrink-0 flex-col overflow-hidden rounded-[10px] border border-border bg-muted/30"
      >
        <div class="flex items-center justify-between gap-2 p-3">
          <div>
            <div class="text-sm font-semibold text-foreground">分类目录</div>
            <div class="text-xs text-muted-foreground">业务域 / 多级分类</div>
          </div>
          <Button type="primary" size="small" @click="startCreate()">
            <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
            新增业务域
          </Button>
        </div>
        <div class="min-h-0 flex-1 overflow-auto px-3 pb-2">
          <CategoryTree
            v-if="treeNodes.length"
            :nodes="treeNodes"
            :active-key="selectedId"
            :expanded-keys="expandedIds"
            :show-count="false"
            variant="modal"
            @select="handleSelect"
            @toggle="toggleExpand"
          />
          <div v-else-if="!loading" class="flex flex-col items-center gap-1 py-10 text-sm text-muted-foreground">
            <span>暂无分类</span>
            <span class="text-xs">点击右上角“新增业务域”开始创建</span>
          </div>
        </div>
        <div class="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          支持多级分类，可按需继续添加下级分类
        </div>
      </aside>

      <section class="category-manage-form flex min-w-0 flex-1 flex-col gap-4">
        <div class="flex items-center gap-2">
          <div class="text-base font-semibold text-foreground">{{ formTitle }}</div>
          <span class="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">
            {{ formTypeTag }}
          </span>
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-[13px] text-foreground">
            分类名称 <span class="text-red-500">*</span>
          </label>
          <Input v-model:value="form.name" :maxlength="128" placeholder="请输入分类名称" />
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-[13px] text-foreground">上级分类</label>
          <Select
            v-model:value="form.parentId"
            allow-clear
            :options="parentOptions"
            placeholder="不选则为一级分类（业务域）"
            class="w-full"
          />
          <div class="text-xs text-muted-foreground">可选择任意层级作为上级，支持四级及更多层级</div>
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-[13px] text-foreground">排序号</label>
          <InputNumber
            v-model:value="form.sortNo"
            :min="0"
            :max="99999"
            :precision="0"
            class="w-full"
          />
          <div class="text-xs text-muted-foreground">数字越小越靠前，同级分类按排序号展示</div>
        </div>

        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Button type="primary" :loading="saving" @click="handleSave">保存</Button>
            <Button v-if="canAddChild" :disabled="saving" @click="addChild">添加下级分类</Button>
          </div>
          <Button
            v-if="form.id && form.id !== '__uncategorized__'"
            danger
            :disabled="saving"
            @click="handleDelete"
          >
            删除
          </Button>
        </div>

        <div class="flex items-start gap-1.5 rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">
          <IconifyIcon icon="ant-design:info-circle-outlined" class="mt-0.5 shrink-0" />
          <span>删除分类前需先清空下级分类；分类下存在字典项时不可删除。</span>
        </div>
      </section>
    </div>
  </BasicModal>
</template>
