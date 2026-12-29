<script setup lang="ts">
import { ref, watch } from 'vue';

import { Button, Input, Modal, Space, Tag, Tree } from 'ant-design-vue';

import {
  getInstitutionClassification,
  getInstitutionOptions,
} from '#/api/institution/institution';

defineOptions({ name: 'InstitutionPickerModal' });

const props = defineProps({
  open: { type: Boolean, default: false },
  modelValue: { type: String, default: '' },
  selectedItem: { type: Object as () => any, default: null },
});
const emit = defineEmits(['update:open', 'select']);

const keyword = ref('');
const categoryId = ref('');
const categoryTree = ref<any[]>([]);
const treeSelectedKeys = ref<any[]>([]);
const treeLoading = ref(false);
const options = ref<any[]>([]);
const loading = ref(false);
const tempSelected = ref<any>(null);
let requestSeq = 0;

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    keyword.value = '';
    categoryId.value = '';
    treeSelectedKeys.value = [];
    tempSelected.value = props.selectedItem ? { ...props.selectedItem } : null;
    loadCategoryTree();
    await loadOptions();
  },
);

async function loadCategoryTree() {
  if (categoryTree.value.length > 0) return;
  treeLoading.value = true;
  try {
    categoryTree.value = (await getInstitutionClassification()) || [];
  } catch (error) {
    console.error(error);
    categoryTree.value = [];
  } finally {
    treeLoading.value = false;
  }
}

async function loadOptions() {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const list = await getInstitutionOptions(keyword.value, categoryId.value);
    if (seq !== requestSeq) return;
    options.value = list;
  } catch (error) {
    if (seq !== requestSeq) return;
    console.error(error);
    options.value = [];
  } finally {
    if (seq === requestSeq) {
      loading.value = false;
    }
  }
}

function selectCategory(id: string) {
  categoryId.value = id;
  treeSelectedKeys.value = id ? [id] : [];
  loadOptions();
}

function handleTreeSelect(keys: any[]) {
  const selected = keys?.[0] ? String(keys[0]) : '';
  selectCategory(selected);
}

function handleSearch() {
  loadOptions();
}

function handleKeywordChange(event: any) {
  if (!event?.target?.value) {
    loadOptions();
  }
}

function confirmSelect() {
  if (!tempSelected.value) return;
  emit('select', tempSelected.value);
  emit('update:open', false);
}

function handleCancel() {
  emit('update:open', false);
}
</script>

<template>
  <Modal
    :open="open"
    title="选择制度"
    :width="760"
    :destroy-on-close="true"
    :footer="null"
    :z-index="3100"
    wrap-class-name="institution-picker-modal"
    @cancel="handleCancel"
  >
    <div class="picker-body flex h-[430px] min-h-[430px] gap-3.5">
      <div
        class="picker-tree-pane flex w-[190px] shrink-0 flex-col border-r border-border pr-3"
      >
        <div
          class="picker-pane-title mb-2 text-xs font-medium text-muted-foreground"
        >
          制度分类
        </div>
        <div
          class="picker-all-item mb-1 cursor-pointer rounded px-2 py-1.5 text-[13px] transition-colors hover:bg-primary/10 hover:text-primary"
          :class="
            !categoryId
              ? 'is-active bg-primary/10 font-medium text-primary'
              : 'text-foreground/80'
          "
          @click="selectCategory('')"
        >
          全部制度
        </div>
        <div
          class="picker-tree-wrap min-h-0 flex-1 overflow-y-auto [&_.ant-tree]:bg-transparent [&_.ant-tree]:text-[13px] [&_.ant-tree-node-content-wrapper]:min-h-[28px] [&_.ant-tree-node-content-wrapper]:leading-[28px]"
        >
          <Tree
            v-if="categoryTree.length"
            :tree-data="categoryTree"
            :field-names="{ title: 'name', key: 'id', children: 'children' }"
            :selected-keys="treeSelectedKeys"
            :default-expand-all="true"
            block-node
            @select="handleTreeSelect"
          />
          <div
            v-else-if="!treeLoading"
            class="picker-tree-empty py-5 text-center text-xs text-muted-foreground"
          >
            暂无制度分类
          </div>
        </div>
      </div>

      <div class="picker-list-pane flex min-w-0 flex-1 flex-col">
        <div class="picker-search-row flex gap-2">
          <Input
            v-model:value="keyword"
            allow-clear
            placeholder="搜索制度名称或编号"
            @press-enter="handleSearch"
            @change="handleKeywordChange"
          />
          <Button type="primary" @click="handleSearch">查询</Button>
        </div>
        <div
          class="picker-list-meta flex items-center justify-between pb-2 pt-2.5 text-xs text-muted-foreground"
        >
          <span>仅展示生效中的制度</span>
          <span>共 {{ options.length }} 条</span>
        </div>
        <div
          v-loading="loading"
          class="picker-list min-h-0 flex-1 overflow-y-auto pr-0.5"
        >
          <div
            v-if="!loading && !options.length"
            class="picker-empty py-[70px] text-center text-[13px] text-muted-foreground"
          >
            未找到符合条件的生效制度
          </div>
          <div
            v-for="item in options"
            :key="item.id"
            class="picker-item mb-2 flex cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/10"
            :class="{
              'is-selected border-primary bg-primary/10':
                tempSelected?.id === item.id,
            }"
            @click="tempSelected = item"
            @dblclick="confirmSelect"
          >
            <span
              class="picker-radio relative h-4 w-4 shrink-0 rounded-full border border-border bg-card after:absolute after:left-[5px] after:top-0.5 after:h-2 after:w-1 after:rotate-45 after:content-['']"
              :class="
                tempSelected?.id === item.id
                  ? 'is-checked border-primary bg-primary after:border-b-2 after:border-r-2 after:border-white'
                  : ''
              "
            ></span>
            <div class="picker-item-main min-w-0 flex-1">
              <div
                class="picker-item-name truncate text-[13px] font-medium leading-5 text-foreground"
                :title="item.name"
              >
                {{ item.name }}
              </div>
              <div
                class="picker-item-sub mt-0.5 flex flex-wrap gap-2.5 text-xs leading-[18px] text-muted-foreground"
              >
                <span v-if="item.code">{{ item.code }}</span>
                <span v-if="item.currentVersionName">版本 {{ item.currentVersionName }}</span>
                <span v-if="item.effectiveDate">生效 {{ item.effectiveDate }}</span>
              </div>
            </div>
            <Tag color="green" class="picker-status-tag !m-0 shrink-0">
              生效中
            </Tag>
          </div>
        </div>
      </div>
    </div>

    <div
      class="picker-footer mt-3.5 flex items-center justify-between gap-3 border-t border-border pt-3"
    >
      <div
        class="picker-selected-text min-w-0 flex-1 text-[13px] leading-5 text-foreground/80"
      >
        <template v-if="tempSelected">
          已选择：<span
            class="picker-selected-name font-medium text-foreground"
          >
            {{ tempSelected.code ? `${tempSelected.code} ` : ''
            }}{{ tempSelected.name }}
          </span>
          <template v-if="tempSelected.currentVersionName">
            （{{ tempSelected.currentVersionName }}）
          </template>
        </template>
        <span v-else class="picker-selected-placeholder text-muted-foreground">请选择一个制度</span>
      </div>
      <Space>
        <Button @click="handleCancel">取消</Button>
        <Button type="primary" :disabled="!tempSelected" @click="confirmSelect">
          确定选择
        </Button>
      </Space>
    </div>
  </Modal>
</template>
