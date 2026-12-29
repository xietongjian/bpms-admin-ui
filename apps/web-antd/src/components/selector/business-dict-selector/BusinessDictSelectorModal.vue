<script setup lang="ts">
import type { BusinessDictOption, BusinessDictValueMode } from './businessDict';

import { computed, ref, watch } from 'vue';

import { ReloadOutlined, RightOutlined } from '@ant-design/icons-vue';
import { Button, Input, Modal, Space, Tag } from 'ant-design-vue';

import {
  getBusinessDictOptionValue,
  getBusinessDictTypeLabel,
} from './businessDict';

defineOptions({ name: 'BusinessDictSelectorModal' });

const props = withDefaults(
  defineProps<{
    open: boolean;
    dictType: string;
    title?: string;
    multiple?: boolean;
    valueMode?: BusinessDictValueMode;
    modelValue?: string | string[];
    options?: BusinessDictOption[];
    loading?: boolean;
    error?: string;
  }>(),
  {
    title: '',
    multiple: false,
    valueMode: 'id',
    modelValue: '',
    options: () => [],
    loading: false,
    error: '',
  },
);

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'confirm', value: BusinessDictOption | BusinessDictOption[] | null): void;
  (e: 'reload'): void;
}>();

const keyword = ref('');
const categoryFilter = ref('');
const expandedCategoryPaths = ref<string[]>([]);
const tempSelectedKeys = ref<string[]>([]);

const typeLabel = computed(() => getBusinessDictTypeLabel(props.dictType));
const modalTitle = computed(() => props.title || `选择${typeLabel.value}`);

const normalizedOptions = computed(() => {
  const list = Array.isArray(props.options) ? props.options : [];
  const seen = new Map<string, BusinessDictOption>();
  list.forEach((item: any) => {
    if (!item) return;
    const option: BusinessDictOption = {
      ...item,
      key: String(
        item.key || item.id || `${item.code || ''}::${item.name || ''}`,
      ),
      id: String(item.id || ''),
      code: String(item.code || ''),
      name: String(item.name || ''),
      label: String(item.label || item.name || ''),
      dictType: String(item.dictType || props.dictType || ''),
      categoryId: String(item.categoryId || ''),
      categoryName: String(item.categoryName || item.category || '').trim(),
      category: String(item.categoryName || item.category || '').trim(),
    };
    if (option.name) seen.set(option.key, option);
  });
  return [...seen.values()];
});

interface CategoryNode {
  path: string;
  name: string;
  count: number;
  children: CategoryNode[];
}

const DOMAIN_ORDER = [
  '战略与治理域',
  '客户与市场域',
  '产品与研发域',
  '供应链与制造域',
  '财务与资金域',
  '人力与行政域',
  '风险与合规域',
  '数据与IT域',
];

const categories = computed<CategoryNode[]>(() => {
  const roots = new Map<string, CategoryNode>();
  const nodeMap = new Map<string, CategoryNode>();
  normalizedOptions.value.forEach((item) => {
    const rawPath = String(item.category || '').trim() || '未分类';
    const segments = rawPath
      .split('/')
      .map((segment) => segment.trim())
      .filter(Boolean);
    if (segments.length === 0) segments.push('未分类');
    let parent: CategoryNode | null = null;
    let path = '';
    segments.forEach((segment) => {
      path = path ? `${path} / ${segment}` : segment;
      let node = nodeMap.get(path);
      if (!node) {
        node = { path, name: segment, count: 0, children: [] };
        nodeMap.set(path, node);
        if (parent) {
          parent.children.push(node);
        } else {
          roots.set(path, node);
        }
      }
      node.count += 1;
      parent = node;
    });
  });
  const orderWeight = (name: string) => {
    const index = DOMAIN_ORDER.indexOf(name);
    return index === -1 ? DOMAIN_ORDER.length : index;
  };
  const sortNodes = (nodes: CategoryNode[], isRoot = false): CategoryNode[] =>
    nodes
      .toSorted((a, b) =>
        isRoot
          ? orderWeight(a.name) - orderWeight(b.name) ||
            a.name.localeCompare(b.name, 'zh-Hans-CN')
          : a.name.localeCompare(b.name, 'zh-Hans-CN'),
      )
      .map((node) => ({
        ...node,
        children: sortNodes(node.children, false),
      }));
  return sortNodes([...roots.values()], true);
});

interface VisibleCategoryRow {
  path: string;
  name: string;
  count: number;
  depth: number;
  hasChildren: boolean;
}

function collectExpandablePaths(nodes: CategoryNode[]): string[] {
  const result: string[] = [];
  const walk = (list: CategoryNode[]) => {
    list.forEach((node) => {
      if (node.children.length > 0) {
        result.push(node.path);
        walk(node.children);
      }
    });
  };
  walk(nodes);
  return result;
}

const visibleCategories = computed<VisibleCategoryRow[]>(() => {
  const rows: VisibleCategoryRow[] = [];
  const walk = (nodes: CategoryNode[], depth: number) => {
    nodes.forEach((node) => {
      const hasChildren = node.children.length > 0;
      rows.push({
        path: node.path,
        name: node.name,
        count: node.count,
        depth,
        hasChildren,
      });
      if (hasChildren && isCategoryExpanded(node.path)) {
        walk(node.children, depth + 1);
      }
    });
  };
  walk(categories.value, 0);
  return rows;
});

function matchesCategory(category: string, filter: string) {
  if (!filter) return true;
  if (category === filter) return true;
  return category.startsWith(`${filter} / `);
}

const filteredOptions = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  return normalizedOptions.value.filter((item) => {
    const category = item.category || '未分类';
    if (!matchesCategory(category, categoryFilter.value)) return false;
    if (!text) return true;
    return [
      item.name,
      item.code,
      item.category,
      item.ownerDeptName,
      item.ownerUserName,
      item.remark,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(text);
  });
});

const tempSelectedItems = computed(() =>
  tempSelectedKeys.value
    .map((key) => normalizedOptions.value.find((item) => item.key === key))
    .filter((item): item is BusinessDictOption => !!item),
);

const selectedSummaryText = computed(() =>
  tempSelectedItems.value
    .map((item) => item.label || item.name)
    .filter(Boolean)
    .join('、'),
);

function normalizeModelValues(value?: string | string[]) {
  if (props.multiple) {
    if (Array.isArray(value)) return value.map(String).filter(Boolean);
    if (value === undefined || value === null || value === '') return [];
    return [String(value)];
  }
  if (value === undefined || value === null || value === '') return [];
  return [String(value)];
}

function findOptionByValue(raw: string) {
  return normalizedOptions.value.find((item) =>
    props.valueMode === 'name'
      ? item.name === raw
      : item.id === raw || (!item.id && item.name === raw),
  );
}

function initTempSelection() {
  const raws = normalizeModelValues(props.modelValue);
  tempSelectedKeys.value = raws
    .map((raw) => findOptionByValue(raw)?.key)
    .filter((key): key is string => !!key);
}

watch(
  () => [props.open, props.modelValue, props.options.length] as const,
  ([open]) => {
    if (!open) return;
    keyword.value = '';
    categoryFilter.value = '';
    initTempSelection();
  },
  { immediate: true },
);

watch(
  categories,
  (list) => {
    if (expandedCategoryPaths.value.length === 0) {
      expandedCategoryPaths.value = collectExpandablePaths(list);
    }
  },
  { immediate: true },
);

function isCategoryExpanded(path: string) {
  return expandedCategoryPaths.value.includes(path);
}

function toggleCategoryExpand(path: string) {
  expandedCategoryPaths.value = isCategoryExpanded(path)
    ? expandedCategoryPaths.value.filter((item) => item !== path)
    : [...expandedCategoryPaths.value, path];
}

function selectCategory(category: string) {
  categoryFilter.value = category;
}

function handleSearchEnter() {
  // 搜索为本地实时过滤，回车保持当前结果即可
}

function isItemSelected(item: BusinessDictOption) {
  return tempSelectedKeys.value.includes(item.key);
}

function toggleItem(item: BusinessDictOption) {
  if (!props.multiple) {
    tempSelectedKeys.value = [item.key];
    return;
  }
  const index = tempSelectedKeys.value.indexOf(item.key);
  tempSelectedKeys.value =
    index === -1
      ? [...tempSelectedKeys.value, item.key]
      : tempSelectedKeys.value.filter((key) => key !== item.key);
}

function handleItemDblClick(item: BusinessDictOption) {
  if (props.multiple) return;
  tempSelectedKeys.value = [item.key];
  confirmSelect();
}

function clearTempSelection() {
  tempSelectedKeys.value = [];
}

function confirmSelect() {
  if (props.multiple) {
    emit('confirm', tempSelectedItems.value);
    emit('update:open', false);
    return;
  }
  const item = tempSelectedItems.value[0];
  if (!item) return;
  emit('confirm', item);
  emit('update:open', false);
}

function handleCancel() {
  emit('update:open', false);
}

function reload() {
  emit('reload');
}

function itemSummary(item: BusinessDictOption) {
  if (props.dictType === 'form') {
    return item.formKey
      ? `表单标识 ${item.formKey}`
      : item.formUsageScene || '';
  }
  if (props.dictType === 'deliverable') {
    const map: Record<string, string> = {
      document: '文档',
      data: '数据',
      system: '系统输出',
      other: '其他',
    };
    if (item.deliverableType) {
      return `类型 ${map[item.deliverableType] || item.deliverableType}`;
    }
    return item.archiveRequired ? '需归档' : '';
  }
  if (props.dictType === 'kpi') {
    return item.kpiTargetValue ? `目标 ${item.kpiTargetValue}` : '';
  }
  return '';
}

defineExpose({
  getSelectedValues() {
    return tempSelectedItems.value.map((item) =>
      getBusinessDictOptionValue(item, props.valueMode),
    );
  },
});
</script>

<template>
  <Modal
    :open="open"
    :title="modalTitle"
    :width="780"
    :destroy-on-close="true"
    :footer="null"
    :z-index="3100"
    wrap-class-name="business-dict-picker-modal"
    @cancel="handleCancel"
  >
    <div class="bdp-body flex h-[440px] min-h-[440px] gap-3.5">
      <aside
        class="bdp-category-pane flex w-[178px] shrink-0 flex-col border-r border-border pr-3 dark:border-border"
      >
        <div
          class="bdp-pane-title mb-2 text-xs font-medium text-muted-foreground"
        >
          业务分类
        </div>
        <button
          type="button"
          class="bdp-category-item mb-1 flex w-full cursor-pointer items-center justify-between gap-1.5 rounded border-0 bg-transparent px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-primary/10 dark:hover:bg-primary/15"
          :class="
            !categoryFilter
              ? 'is-active bg-primary/10 font-medium text-primary dark:bg-primary/15 dark:text-primary'
              : 'text-foreground/80 hover:text-primary dark:text-muted-foreground dark:hover:text-primary'
          "
          @click="selectCategory('')"
        >
          <span class="bdp-category-name min-w-0 truncate">全部</span>
          <span
            class="bdp-category-count shrink-0 text-[11px]"
            :class="
              !categoryFilter
                ? 'text-primary dark:text-primary'
                : 'text-muted-foreground'
            "
          >
            {{ options.length }}
          </span>
        </button>
        <div class="bdp-category-list min-h-0 flex-1 overflow-y-auto">
          <template v-for="row in visibleCategories" :key="row.path">
            <div
              class="bdp-category-row flex items-center gap-0.5"
              :class="{ 'is-root': row.depth === 0 }"
              :style="{ paddingLeft: `${row.depth * 14}px` }"
            >
              <button
                v-if="row.hasChildren"
                type="button"
                class="bdp-category-toggle inline-flex h-[26px] w-[18px] shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-[10px] text-muted-foreground transition-colors hover:text-primary dark:text-[#9aa3b2] dark:hover:text-primary"
                :aria-expanded="isCategoryExpanded(row.path)"
                :title="isCategoryExpanded(row.path) ? '收起' : '展开'"
                @click="toggleCategoryExpand(row.path)"
              >
                <RightOutlined
                  class="transition-transform"
                  :class="{
                    'is-expanded rotate-90': isCategoryExpanded(row.path),
                  }"
                />
              </button>
              <span
                v-else
                class="bdp-category-toggle-placeholder w-[18px] shrink-0"
              ></span>
              <button
                type="button"
                class="bdp-category-item mb-1 flex w-full cursor-pointer items-center justify-between gap-1.5 rounded border-0 bg-transparent px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-primary/10 dark:hover:bg-primary/15"
                :class="
                  categoryFilter === row.path
                    ? 'is-active bg-primary/10 font-medium text-primary dark:bg-primary/15 dark:text-primary'
                    : 'text-foreground/80 hover:text-primary dark:text-muted-foreground dark:hover:text-primary'
                "
                :title="row.path"
                @click="selectCategory(row.path)"
              >
                <span class="bdp-category-name min-w-0 truncate">{{
                  row.name
                }}</span>
                <span
                  class="bdp-category-count shrink-0 text-[11px]"
                  :class="
                    categoryFilter === row.path
                      ? 'text-primary dark:text-primary'
                      : 'text-muted-foreground'
                  "
                >
                  {{ row.count }}
                </span>
              </button>
            </div>
          </template>
          <div
            v-if="!loading && !categories.length"
            class="bdp-category-empty py-5 text-center text-xs text-muted-foreground"
          >
            暂无分类
          </div>
        </div>
      </aside>

      <section class="bdp-list-pane flex min-w-0 flex-1 flex-col">
        <div class="bdp-search-row flex gap-2">
          <Input
            v-model:value="keyword"
            allow-clear
            :placeholder="`搜索${typeLabel}名称 / 编码 / 分类 / 责任人`"
            @press-enter="handleSearchEnter"
          />
          <Button :loading="loading" title="刷新业务字典" @click="reload">
            <template #icon><ReloadOutlined /></template>
          </Button>
        </div>

        <div
          class="bdp-list-meta flex items-center justify-between pb-2 pt-2.5 text-xs text-muted-foreground"
        >
          <span>{{ typeLabel }} · 共 {{ filteredOptions.length }} 条</span>
          <span>
            {{ multiple ? `已选 ${tempSelectedKeys.length} 项` : '单选' }}
          </span>
        </div>

        <div
          class="bdp-list min-h-0 flex-1 overflow-y-auto pr-0.5"
          :class="{ 'is-loading opacity-75': loading }"
        >
          <div
            v-if="error"
            class="bdp-state is-error flex flex-col items-center gap-2.5 py-[70px] text-center text-[13px] text-destructive"
          >
            <div>{{ error }}</div>
            <Button size="small" @click="reload">重新加载</Button>
          </div>
          <div
            v-else-if="loading && !options.length"
            class="bdp-state flex flex-col items-center gap-2.5 py-[70px] text-center text-[13px] text-muted-foreground"
          >
            正在加载{{ typeLabel }}...
          </div>
          <div
            v-else-if="!filteredOptions.length"
            class="bdp-state flex flex-col items-center gap-2.5 py-[70px] text-center text-[13px] text-muted-foreground"
          >
            {{
              keyword || categoryFilter
                ? '未找到符合条件的字典项'
                : `暂无${typeLabel}数据`
            }}
          </div>
          <template v-else>
            <div
              v-for="item in filteredOptions"
              :key="item.key"
              class="bdp-item mb-2 flex cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/10 dark:border-border dark:bg-card dark:hover:border-[#2b6f9c] dark:hover:bg-primary/15"
              :class="{
                'is-selected border-primary bg-primary/10 dark:border-primary dark:bg-primary/15':
                  isItemSelected(item),
              }"
              @click="toggleItem(item)"
              @dblclick="handleItemDblClick(item)"
            >
              <span
                class="bdp-check relative h-4 w-4 shrink-0 rounded-full border border-border bg-card dark:border-muted-foreground/50 dark:bg-card after:absolute after:left-[5px] after:top-0.5 after:h-2 after:w-1 after:rotate-45 after:content-['']"
                :class="[
                  multiple ? 'is-multiple !rounded-[3px]' : '',
                  isItemSelected(item)
                    ? 'is-checked border-primary bg-primary after:absolute after:left-[5px] after:top-0.5 after:h-2 after:w-1 after:rotate-45 after:border-b-2 after:border-r-2 after:border-white  dark:border-primary dark:bg-[#4db8ff]'
                    : '',
                ]"
              ></span>
              <div class="bdp-item-main min-w-0 flex-1">
                <div class="bdp-item-title-row flex min-w-0 items-center gap-2">
                  <span
                    class="bdp-item-name min-w-0 truncate text-[13px] font-medium leading-5 text-foreground dark:text-foreground"
                    :title="item.name"
                    >{{ item.name }}</span>
                  <Tag
                    v-if="item.code"
                    class="bdp-item-code !m-0 shrink-0 !text-[11px] !leading-[18px] !text-foreground/80 dark:!border-border dark:!bg-card dark:!text-muted-foreground"
                  >
                    {{ item.code }}
                  </Tag>
                </div>
                <div
                  class="bdp-item-meta mt-[3px] flex flex-wrap gap-2 text-xs leading-[18px] text-muted-foreground"
                >
                  <span
                    class="bdp-item-category text-foreground/80 dark:text-muted-foreground"
                    >{{ item.category || '未分类' }}</span>
                  <span v-if="item.ownerDeptName">{{
                    item.ownerDeptName
                  }}</span>
                  <span v-if="item.ownerUserName">{{
                    item.ownerUserName
                  }}</span>
                  <span v-if="itemSummary(item)" class="bdp-item-summary">
                    {{ itemSummary(item) }}
                  </span>
                </div>
              </div>
            </div>
          </template>
        </div>

        <div
          class="bdp-footer mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 dark:border-border"
        >
          <div
            class="bdp-selected-summary min-w-0 flex-1 text-[13px] leading-5 text-foreground/80"
          >
            <template v-if="tempSelectedItems.length">
              <span class="bdp-selected-label shrink-0">已选择：</span>
              <span
                class="bdp-selected-text font-medium text-foreground dark:text-foreground"
                :title="selectedSummaryText"
              >
                {{ selectedSummaryText }}
              </span>
            </template>
            <span v-else class="bdp-selected-empty text-muted-foreground">
              {{ multiple ? '暂未选择' : `请选择一个${typeLabel}` }}
            </span>
          </div>
          <Space :size="8">
            <Button
              v-if="tempSelectedKeys.length"
              size="small"
              @click="clearTempSelection"
            >
              清空
            </Button>
            <Button size="small" @click="handleCancel">取消</Button>
            <Button
              size="small"
              type="primary"
              :disabled="!multiple && !tempSelectedKeys.length"
              @click="confirmSelect"
            >
              {{
                multiple
                  ? `确定选择${tempSelectedKeys.length ? `（${tempSelectedKeys.length}）` : ''}`
                  : '确定选择'
              }}
            </Button>
          </Space>
        </div>
      </section>
    </div>
  </Modal>
</template>
