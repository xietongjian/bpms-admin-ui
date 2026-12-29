<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { RightOutlined } from '@ant-design/icons-vue';
import { Button, Checkbox, Input, Select, Space, Tag } from 'ant-design-vue';

import { getBusinessFlowOptions } from '#/api/bpm/businessflow';

import {
  FLOW_STATUS_OPTIONS,
  flowStatusColor,
  flowStatusText,
  PROCESS_LEVEL_OPTIONS,
  PROCESS_TYPE_OPTIONS,
  processLevelLabel,
  processTypeLabel,
} from '../businessFlowDisplay';

defineOptions({ name: 'BusinessFlowSelectorModal' });

const props = withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    value?: string[];
    excludeIds?: string[];
    disabledIds?: string[];
    multiple?: boolean;
  }>(),
  {
    title: '选择业务流程',
    value: () => [],
    excludeIds: () => [],
    disabledIds: () => [],
    multiple: true,
  },
);
const emit = defineEmits(['update:open', 'update:value', 'confirm']);

const loading = ref(false);
const allFlows = ref<any[]>([]);
const selectedIds = ref<string[]>([]);
const activeFrameworkId = ref<string | undefined>(undefined);
const treeKeyword = ref('');
const keyword = ref('');
const statusFilter = ref<number | undefined>(undefined);
const typeFilter = ref<string | undefined>(undefined);
const levelFilter = ref<string | undefined>(undefined);
const onlySelected = ref(false);
const collapsedSystems = reactive<Record<string, boolean>>({});
const page = ref(1);
const pageSize = 80;

const activeFlows = computed(() => {
  const excluded = new Set(props.excludeIds.filter(Boolean));
  return allFlows.value.filter((item) => item?.id && !excluded.has(item.id));
});

const treeGroups = computed(() => {
  const systemKeyword = treeKeyword.value.trim().toLowerCase();
  const systemMap = new Map<
    string,
    {
      name: string;
      frameworks: Array<{
        frameworkId: string;
        frameworkName: string;
        flows: any[];
      }>;
    }
  >();
  activeFlows.value.forEach((flow) => {
    const systemName = flow.processSystemName || '未归属体系';
    const frameworkId = flow.frameworkId || '__none_framework__';
    const frameworkName = flow.frameworkName || '未归属架构';
    if (
      systemKeyword &&
      !`${systemName} ${frameworkName}`.toLowerCase().includes(systemKeyword)
    ) {
      return;
    }
    let system = systemMap.get(systemName);
    if (!system) {
      system = { name: systemName, frameworks: [] };
      systemMap.set(systemName, system);
    }
    let fw = system.frameworks.find((item) => item.frameworkId === frameworkId);
    if (!fw) {
      fw = { frameworkId, frameworkName, flows: [] };
      system.frameworks.push(fw);
    }
    fw.flows.push(flow);
  });
  return [...systemMap.values()];
});

const filteredFlows = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  return activeFlows.value.filter((flow) => {
    if (activeFrameworkId.value && flow.frameworkId !== activeFrameworkId.value)
      return false;
    if (
      statusFilter.value !== undefined &&
      Number(flow.status) !== Number(statusFilter.value)
    ) {
      return false;
    }
    if (typeFilter.value && flow.processType !== typeFilter.value) return false;
    if (levelFilter.value && flow.processLevel !== levelFilter.value)
      return false;
    if (onlySelected.value && !selectedIds.value.includes(flow.id))
      return false;
    if (!text) return true;
    const haystack = [
      flow.name,
      flow.code,
      flow.ownerName,
      flow.deptName,
      flow.frameworkName,
      flow.processSystemName,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(text);
  });
});

const pageCount = computed(() =>
  Math.max(1, Math.ceil(filteredFlows.value.length / pageSize)),
);
const pagedFlows = computed(() =>
  filteredFlows.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);
const selectableFiltered = computed(() =>
  filteredFlows.value.filter((flow) => !isDisabled(flow)),
);
const allFilteredSelected = computed(
  () =>
    selectableFiltered.value.length > 0 &&
    selectableFiltered.value.every((flow) =>
      selectedIds.value.includes(flow.id),
    ),
);
const someFilteredSelected = computed(() =>
  selectableFiltered.value.some((flow) => selectedIds.value.includes(flow.id)),
);

const selectedFlows = computed(() =>
  selectedIds.value
    .map((id) => activeFlows.value.find((flow) => flow.id === id))
    .filter((item): item is any => !!item),
);

function isDisabled(flow: any) {
  return props.disabledIds.includes(flow?.id);
}

function disabledTip(flow: any) {
  if (isDisabled(flow)) {
    return '该流程已在另一侧关系中选中，不能重复选择';
  }
  return '';
}

function toggleSystem(name: string) {
  collapsedSystems[name] = !collapsedSystems[name];
}

function selectFramework(frameworkId?: string) {
  activeFrameworkId.value = frameworkId;
}

function toggleFlow(flow: any) {
  if (!flow?.id || isDisabled(flow)) return;
  if (!props.multiple) {
    selectedIds.value = [flow.id];
    return;
  }
  const idx = selectedIds.value.indexOf(flow.id);
  if (idx === -1) {
    selectedIds.value.push(flow.id);
  } else {
    selectedIds.value.splice(idx, 1);
  }
}
function handleItemDblClick(flow: any) {
  if (!props.multiple && !isDisabled(flow) && flow?.id) {
    selectedIds.value = [flow.id];
    handleConfirm();
  }
}

function handleToggleAll() {
  const ids = selectableFiltered.value.map((flow) => flow.id);
  if (allFilteredSelected.value) {
    selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id));
  } else {
    const set = new Set(selectedIds.value);
    ids.forEach((id) => set.add(id));
    selectedIds.value = [...set];
  }
}

function removeSelected(id: string) {
  selectedIds.value = selectedIds.value.filter((item) => item !== id);
}

function clearSelected() {
  selectedIds.value = [];
}

function handleCancel() {
  emit('update:open', false);
}

function handleConfirm() {
  emit('update:value', [...selectedIds.value]);
  emit('confirm', [...selectedIds.value]);
  emit('update:open', false);
}

async function loadData() {
  loading.value = true;
  try {
    const res = await getBusinessFlowOptions();
    const data = res?.data ?? res;
    let rows: any[] = [];
    if (Array.isArray(data)) rows = data;
    else if (Array.isArray(data?.rows)) rows = data.rows;
    allFlows.value = rows
      .filter((item) => item?.id && Number(item?.status) !== 4)
      .map((item) => ({
        ...item,
        processSystemName: item.processSystemName || item.systemName,
      }));
  } catch (error) {
    console.error(error);
    allFlows.value = [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => [props.open, props.value],
  ([open]) => {
    if (open) {
      selectedIds.value = Array.isArray(props.value) ? [...props.value] : [];
      keyword.value = '';
      statusFilter.value = undefined;
      typeFilter.value = undefined;
      levelFilter.value = undefined;
      onlySelected.value = false;
      activeFrameworkId.value = undefined;
      treeKeyword.value = '';
      page.value = 1;
      loadData();
    }
  },
  { immediate: true },
);

watch(
  [
    keyword,
    statusFilter,
    typeFilter,
    levelFilter,
    onlySelected,
    activeFrameworkId,
  ],
  () => {
    page.value = 1;
  },
);

watch(filteredFlows, () => {
  if (page.value > pageCount.value) page.value = pageCount.value;
  if (page.value < 1) page.value = 1;
});

const [BasicModal, modalApi] = useVbenModal({
  onCancel() {
    handleCancel();
  },
  onOpenChange(isOpen) {
    if (isOpen) loadData();
  },
});

watch(
  () => props.open,
  (open) => {
    if (open) modalApi.open();
    else modalApi.close();
  },
  { immediate: true },
);
</script>

<template>
  <BasicModal
    class="business-flow-selector-modal"
    :footer="false"
    :title="title"
  >
    <div
      class="bfs-layout flex gap-[12px] h-[68vh] min-h-[480px] max-h-[720px] max-[900px]:flex-col max-[900px]:h-auto"
    >
      <aside
        class="bfs-tree-pane shrink-0 flex flex-col border overflow-hidden w-[240px] border-border rounded-[8px] bg-card max-[900px]:w-full max-[900px]:max-h-[180px]"
      >
        <Input
          v-model:value="treeKeyword"
          size="small"
          allow-clear
          placeholder="搜索体系 / 架构"
          class="bfs-tree-search w-auto m-[10px_10px_6px]"
        />
        <div
          class="bfs-tree-list flex-1 overflow-y-auto min-h-0 px-[6px] pb-[10px]"
        >
          <button
            type="button"
            class="bfs-tree-item flex items-center border-none bg-transparent text-left cursor-pointer box-border hover:bg-primary/10 hover:text-primary [&.is-active]:bg-primary/10 [&.is-active]:text-primary w-full gap-[4px] min-h-[28px] px-[8px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
            :class="{ 'is-active': !activeFrameworkId }"
            @click="selectFramework(undefined)"
          >
            <span>全部流程</span>
            <span
              class="bfs-tree-count shrink-0 [.bfs-tree-item.is-active_&]:text-primary text-muted-foreground text-[11px]"
              >{{ activeFlows.length }}</span>
          </button>
          <div
            v-for="system in treeGroups"
            :key="system.name"
            class="bfs-tree-system"
          >
            <button
              type="button"
              class="bfs-tree-item bfs-tree-system-title font-medium flex items-center w-full border-none bg-transparent text-left cursor-pointer box-border hover:bg-primary/10 hover:text-primary [&.is-active]:bg-primary/10 [&.is-active]:text-primary gap-[4px] min-h-[28px] px-[8px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
              @click="toggleSystem(system.name)"
            >
              <RightOutlined
                class="bfs-tree-arrow [&.is-open]:rotate-[90deg] transition-transform duration-150 text-[10px] text-muted-foreground"
                :class="{ 'is-open': !collapsedSystems[system.name] }"
              />
              <span
                class="bfs-tree-label flex-1 overflow-hidden text-ellipsis whitespace-nowrap min-w-0"
                :title="system.name"
                >{{ system.name }}</span>
              <span
                class="bfs-tree-count shrink-0 [.bfs-tree-item.is-active_&]:text-primary text-muted-foreground text-[11px]"
                >{{
                  system.frameworks.reduce(
                    (sum, fw) => sum + fw.flows.length,
                    0,
                  )
                }}</span>
            </button>
            <div
              v-show="!collapsedSystems[system.name]"
              class="bfs-tree-children pl-[12px]"
            >
              <button
                v-for="fw in system.frameworks"
                :key="`${system.name}-${fw.frameworkId}`"
                type="button"
                class="bfs-tree-item bfs-tree-fw flex items-center w-full border-none bg-transparent text-left cursor-pointer box-border hover:bg-primary/10 hover:text-primary [&.is-active]:bg-primary/10 [&.is-active]:text-primary gap-[4px] min-h-[28px] px-[8px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px] leading-[18px] pl-[16px]"
                :class="{ 'is-active': activeFrameworkId === fw.frameworkId }"
                @click="selectFramework(fw.frameworkId)"
              >
                <span
                  class="bfs-tree-label min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap"
                  :title="fw.frameworkName"
                  >{{ fw.frameworkName }}</span>
                <span
                  class="bfs-tree-count shrink-0 [.bfs-tree-item.is-active_&]:text-primary text-muted-foreground text-[11px]"
                  >{{ fw.flows.length }}</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <section
        class="bfs-main flex-1 flex flex-col border overflow-hidden min-w-0 bg-card border-border rounded-[8px]"
      >
        <div
          class="bfs-toolbar flex flex-wrap items-center border-b gap-[8px] p-[10px] border-border"
        >
          <Input
            v-model:value="keyword"
            allow-clear
            placeholder="搜索流程名称 / 编号 / 负责人"
            class="bfs-keyword w-[240px]"
          />
          <Select
            v-model:value="statusFilter"
            allow-clear
            placeholder="状态"
            :options="FLOW_STATUS_OPTIONS"
            class="bfs-select w-[112px]"
          />
          <Select
            v-model:value="typeFilter"
            allow-clear
            placeholder="流程类型"
            :options="PROCESS_TYPE_OPTIONS"
            class="bfs-select w-[112px]"
          />
          <Select
            v-model:value="levelFilter"
            allow-clear
            placeholder="流程分级"
            :options="PROCESS_LEVEL_OPTIONS"
            class="bfs-select w-[112px]"
          />
          <Checkbox v-if="multiple" v-model:checked="onlySelected">
            仅看已选
          </Checkbox>
        </div>

        <div
          class="bfs-list-head flex items-center justify-between border-b gap-[10px] px-[12px] py-[7px] border-border bg-card text-[12px]"
        >
          <Checkbox
            v-if="multiple"
            :checked="allFilteredSelected"
            :indeterminate="someFilteredSelected && !allFilteredSelected"
            :disabled="!selectableFiltered.length"
            @change="handleToggleAll"
          >
            全选当前结果
          </Checkbox>
          <span
            v-else
            class="bfs-list-head-tip text-muted-foreground text-[11px]"
            >点击流程选中，双击可直接确认</span>
          <span class="bfs-list-head-tip text-muted-foreground text-[11px]">
            共 {{ filteredFlows.length }} 条可匹配流程，已选
            {{ selectedIds.length }} 个
          </span>
        </div>

        <div
          v-loading="loading"
          class="bfs-list flex-1 overflow-y-auto min-h-0 p-[6px_8px] max-[900px]:min-h-[360px]"
        >
          <div
            v-if="!loading && filteredFlows.length === 0"
            class="bfs-empty text-center px-[12px] py-[40px] text-muted-foreground text-[12px]"
          >
            没有匹配的业务流程
          </div>
          <div
            v-for="flow in pagedFlows"
            :key="flow.id"
            class="bfs-item flex items-start border cursor-pointer hover:bg-primary/5 [&.is-selected]:border-[#b3dcff] [&.is-selected]:bg-primary/10 [&.is-disabled]:opacity-[0.55] [&.is-disabled]:cursor-not-allowed border-transparent transition-all duration-150 gap-[8px] p-[8px] rounded-[6px]"
            :class="{
              'is-selected': selectedIds.includes(flow.id),
              'is-disabled': isDisabled(flow),
            }"
            :title="disabledTip(flow)"
            @click="toggleFlow(flow)"
            @dblclick="handleItemDblClick(flow)"
          >
            <Checkbox
              :checked="selectedIds.includes(flow.id)"
              :disabled="isDisabled(flow)"
              @click.stop
              @change="toggleFlow(flow)"
            />
            <div class="bfs-item-main flex-1 min-w-0">
              <div
                class="bfs-item-title-row flex items-center flex-wrap gap-[5px]"
              >
                <span
                  class="bfs-item-code shrink-0 px-[4px] rounded-[3px] bg-muted/40 text-foreground/80 text-[11px] leading-[18px]"
                  >{{ flow.code || '未编号' }}</span>
                <span
                  class="bfs-item-name overflow-hidden font-medium text-ellipsis whitespace-nowrap min-w-0 text-foreground text-[13px] leading-[20px]"
                  :title="flow.name"
                  >{{ flow.name }}</span>
                <Tag
                  :color="flowStatusColor(flow.status)"
                  class="bfs-tag shrink-0 m-0 text-[10px] leading-[16px]"
                >
                  {{ flowStatusText(flow.status) }}
                </Tag>
                <Tag
                  v-if="flow.processType"
                  color="blue"
                  class="bfs-tag m-0 shrink-0 text-[10px] leading-[16px]"
                >
                  {{ processTypeLabel(flow.processType) }}
                </Tag>
                <Tag
                  v-if="flow.processLevel"
                  color="cyan"
                  class="bfs-tag m-0 shrink-0 text-[10px] leading-[16px]"
                >
                  {{ processLevelLabel(flow.processLevel) }}
                </Tag>
              </div>
              <div
                class="bfs-item-meta flex flex-wrap gap-[3px] mt-[3px] text-muted-foreground text-[11px] leading-[17px]"
              >
                <span>{{ flow.processSystemName || '未归属体系' }}</span>
                <span>/</span>
                <span>{{ flow.frameworkName || '未归属架构' }}</span>
                <span v-if="flow.ownerName">
                  · 负责人：{{ flow.ownerName }}</span>
                <span v-if="flow.deptName"> · {{ flow.deptName }}</span>
              </div>
            </div>
          </div>
        </div>
        <div
          v-if="filteredFlows.length > pageSize"
          class="bfs-pager flex items-center justify-center shrink-0 border-t gap-[10px] px-[10px] py-[6px] border-border text-muted-foreground text-[11px]"
        >
          <Button size="small" :disabled="page <= 1" @click="page -= 1">
            上一页
          </Button>
          <span>第 {{ page }} / {{ pageCount }} 页</span>
          <Button size="small" :disabled="page >= pageCount" @click="page += 1">
            下一页
          </Button>
        </div>

        <div
          class="bfs-selected shrink-0 flex items-start overflow-y-auto border-t gap-[6px] max-h-[100px] px-[12px] py-[8px] border-border bg-card text-[12px]"
        >
          <span
            class="bfs-selected-label shrink-0 text-muted-foreground leading-[22px]"
            >已选流程：</span>
          <div
            v-if="selectedFlows.length"
            class="bfs-selected-tags flex flex-wrap gap-[5px]"
          >
            <Tag
              v-for="item in selectedFlows"
              :key="item.id"
              color="blue"
              class="bfs-selected-tag m-0 text-[11px]"
            >
              {{ item.code ? `${item.code} ` : '' }}{{ item.name }}
              <span
                class="bfs-selected-remove cursor-pointer hover:text-destructive ml-[4px] text-muted-foreground"
                @click.stop="removeSelected(item.id)"
                >×</span>
            </Tag>
          </div>
          <span
            v-else
            class="bfs-selected-empty text-muted-foreground leading-[22px]"
            >暂未选择</span>
        </div>

        <div
          class="bfs-footer shrink-0 flex items-center justify-between border-t bg-card gap-[10px] px-[12px] py-[8px] border-border"
        >
          <span class="bfs-footer-tip text-muted-foreground text-[12px]">
            {{
              multiple
                ? `已选 ${selectedIds.length} 个流程`
                : selectedIds.length
                  ? '已选 1 个流程'
                  : '暂未选择流程'
            }}
          </span>
          <Space :size="8">
            <Button
              size="small"
              :disabled="!selectedIds.length"
              @click="clearSelected"
            >
              清空
            </Button>
            <Button size="small" @click="handleCancel">取消</Button>
            <Button size="small" type="primary" @click="handleConfirm">
              确定选择
            </Button>
          </Space>
        </div>
      </section>
    </div>
  </BasicModal>
</template>
