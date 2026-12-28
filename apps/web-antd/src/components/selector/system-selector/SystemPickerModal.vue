<template>
  <Modal
    :open="open"
    :title="title"
    :width="640"
    :destroy-on-close="true"
    :footer="null"
    :z-index="3100"
    wrap-class-name="system-picker-modal"
    @cancel="handleCancel"
  >
    <div class="sp-body flex h-[400px] min-h-[400px] flex-col">
      <div class="sp-search-row flex gap-2">
        <Input
          v-model:value="keyword"
          allow-clear
          placeholder="搜索系统名称或编码"
          @press-enter="handleSearchEnter"
        />
        <Button :loading="loading" title="刷新系统列表" @click="reload">
          <template #icon><ReloadOutlined /></template>
        </Button>
      </div>

      <div class="sp-list-meta flex items-center justify-between pb-2 pt-2.5 text-xs text-[#86909c]">
        <span>系统/应用 · 共 {{ filteredOptions.length }} 条</span>
        <span>单选</span>
      </div>

      <div class="sp-list min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div
          v-if="error"
          class="sp-state is-error flex flex-col items-center gap-2.5 py-[70px] text-center text-[13px] text-[#f53f3f]"
        >
          <div>{{ error }}</div>
          <Button size="small" @click="reload">重新加载</Button>
        </div>
        <div
          v-else-if="loading && !normalizedOptions.length"
          class="sp-state flex flex-col items-center gap-2.5 py-[70px] text-center text-[13px] text-[#86909c]"
        >
          正在加载系统列表...
        </div>
        <div
          v-else-if="!filteredOptions.length"
          class="sp-state flex flex-col items-center gap-2.5 py-[70px] text-center text-[13px] text-[#86909c]"
        >
          {{ keyword.trim() ? '未找到符合条件的系统' : '暂无系统数据' }}
        </div>
        <template v-else>
          <div
            v-for="item in filteredOptions"
            :key="item.value"
            class="sp-item mb-2 flex cursor-pointer items-center gap-2.5 rounded-md border border-[#e5e6eb] bg-transparent px-3 py-2.5 transition-colors hover:border-[#7cc7ff] hover:bg-[#f2f9ff] dark:border-[#2e2e2e] dark:bg-[#1d1d1d] dark:hover:border-[#2b6f9c] dark:hover:bg-[#132f45]"
            :class="{
              'is-selected border-[#0096f5] bg-[#e6f4ff] dark:border-[#4db8ff] dark:bg-[#132f45]':
                tempSelectedKey === item.value,
            }"
            @click="selectItem(item)"
            @dblclick="handleItemDblClick(item)"
          >
            <span
              class="sp-check relative h-4 w-4 shrink-0 rounded-full border border-[#c9cdd4] bg-white dark:border-[#4e5969] dark:bg-[#141414] after:absolute after:left-[5px] after:top-0.5 after:h-2 after:w-1 after:rotate-45 after:content-['']"
              :class="
                tempSelectedKey === item.value
                  ? 'is-checked border-[#0096f5] bg-[#0096f5] after:border-b-2 after:border-r-2 after:border-white dark:border-[#4db8ff] dark:bg-[#4db8ff]'
                  : ''
              "
            ></span>
            <div class="sp-item-main min-w-0 flex-1">
              <div class="sp-item-title-row flex min-w-0 items-center gap-2">
                <span
                  class="sp-item-name min-w-0 truncate text-[13px] font-medium leading-5 text-[#1d2129] dark:text-[#e5e6eb]"
                  :title="item.name"
                >{{ item.name }}</span>
                <Tag
                  v-if="item.code"
                  class="sp-item-code !m-0 shrink-0 !text-[11px] !leading-[18px] !text-[#4e5969] dark:!border-[#3d3d3d] dark:!bg-[#141414] dark:!text-[#c9cdd4]"
                >{{ item.code }}</Tag>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="sp-footer mt-3 flex items-center justify-between gap-3 border-t border-[#eef0f4] pt-3 dark:border-[#2e2e2e]">
        <div class="sp-selected-summary min-w-0 flex-1 text-[13px] leading-5 text-[#4e5969]">
          <template v-if="tempSelectedItem">
            <span class="sp-selected-label shrink-0">已选择：</span>
            <span
              class="sp-selected-text font-medium text-[#1d2129] dark:text-[#e5e6eb]"
              :title="tempSelectedItem.label"
            >
              {{ tempSelectedItem.label }}
            </span>
          </template>
          <span v-else class="sp-selected-empty text-[#86909c]">请选择一个系统</span>
        </div>
        <Space :size="8">
          <Button v-if="tempSelectedKey" size="small" @click="clearTempSelection"> 清空 </Button>
          <Button size="small" @click="handleCancel">取消</Button>
          <Button size="small" type="primary" :disabled="!tempSelectedKey" @click="confirmSelect">
            确定选择
          </Button>
        </Space>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { Button, Input, Modal, Space, Tag } from 'ant-design-vue';
  import { ReloadOutlined } from '@ant-design/icons-vue';

  defineOptions({ name: 'SystemPickerModal' });

  interface SystemPickerOption {
    value: string;
    label: string;
    code: string;
    name: string;
  }

  const props = withDefaults(
    defineProps<{
      open: boolean;
      title?: string;
      modelValue?: string;
      selectedItem?: Record<string, any> | null;
      options?: SystemPickerOption[];
      loading?: boolean;
      error?: string;
    }>(),
    {
      title: '选择系统/应用',
      modelValue: '',
      selectedItem: null,
      options: () => [],
      loading: false,
      error: '',
    },
  );

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
    (e: 'confirm', value: SystemPickerOption | null): void;
    (e: 'reload'): void;
  }>();

  const keyword = ref('');
  const tempSelectedKey = ref('');

  const normalizedOptions = computed(() =>
    (Array.isArray(props.options) ? props.options : [])
      .filter((item) => item && item.value)
      .map((item) => ({
        value: String(item.value),
        label: String(item.label || item.name || item.value),
        code: String(item.code || ''),
        name: String(item.name || item.label || item.value),
      })),
  );

  const filteredOptions = computed(() => {
    const text = keyword.value.trim().toLowerCase();
    if (!text) return normalizedOptions.value;
    return normalizedOptions.value.filter((item) =>
      `${item.name} ${item.code} ${item.label}`.toLowerCase().includes(text),
    );
  });

  const tempSelectedItem = computed(
    () => normalizedOptions.value.find((item) => item.value === tempSelectedKey.value) || null,
  );

  function resolveInitialKey() {
    const value = String(props.modelValue || '').trim();
    if (value && normalizedOptions.value.some((item) => item.value === value)) {
      return value;
    }
    const hint = props.selectedItem;
    if (!hint) return value;
    const hintId = String(hint.id || '').trim();
    if (hintId) {
      const byId = normalizedOptions.value.find((item) => item.value === hintId);
      if (byId) return byId.value;
    }
    const hintCode = String(hint.code || '').trim();
    if (hintCode) {
      const byCode = normalizedOptions.value.find((item) => item.code === hintCode);
      if (byCode) return byCode.value;
    }
    const hintName = String(hint.name || '').trim();
    if (hintName) {
      const byName = normalizedOptions.value.find((item) => item.name === hintName);
      if (byName) return byName.value;
    }
    return value;
  }

  watch(
    () => [props.open, props.modelValue, props.options.length] as const,
    ([open]) => {
      if (!open) return;
      keyword.value = '';
      tempSelectedKey.value = resolveInitialKey();
    },
    { immediate: true },
  );

  function selectItem(item: SystemPickerOption) {
    tempSelectedKey.value = item.value;
  }

  function clearTempSelection() {
    tempSelectedKey.value = '';
  }

  function handleItemDblClick(item: SystemPickerOption) {
    tempSelectedKey.value = item.value;
    confirmSelect();
  }

  function confirmSelect() {
    if (!tempSelectedItem.value) return;
    emit('confirm', tempSelectedItem.value);
    emit('update:open', false);
  }

  function handleCancel() {
    emit('update:open', false);
  }

  function handleSearchEnter() {
    // 本地实时过滤
  }

  function reload() {
    emit('reload');
  }
</script>
