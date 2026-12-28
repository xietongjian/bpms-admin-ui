<template>
  <div
    ref="rootRef"
    class="business-dict-selector app-selector-trigger"
    :class="{ 'is-multiple': multiple, 'is-disabled': disabled }"
  >
    <Select
      :value="triggerValue"
      :mode="multiple ? 'multiple' : undefined"
      :options="triggerOptions"
      :open="false"
      :size="size"
      :disabled="disabled"
      :allow-clear="!disabled && hasSelection"
      :max-tag-count="multiple ? 3 : undefined"
      :placeholder="resolvedPlaceholder"
      style="width: 100%"
      @click="handleTriggerClick"
      @change="handleTriggerChange"
      @mousedown.stop
    >
      <template #suffixIcon>
        <SearchOutlined style="color: #666" />
      </template>
    </Select>

    <BusinessDictSelectorModal
      :open="modalOpen"
      :dict-type="dictType"
      :title="resolvedTitle"
      :multiple="multiple"
      :value-mode="valueMode"
      :model-value="resolvedModalValue"
      :options="options"
      :loading="loading"
      :error="error"
      @update:open="handleModalOpenChange"
      @confirm="handleModalConfirm"
      @reload="loadOptions(true)"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue';
  import { Select } from 'ant-design-vue';
  import { SearchOutlined } from '@ant-design/icons-vue';
  import BusinessDictSelectorModal from './BusinessDictSelectorModal.vue';
  import {
    getBusinessDictOptionValue,
    getBusinessDictTypeLabel,
    normalizeBusinessDictOptions,
    type BusinessDictOption,
    type BusinessDictSelectorSize,
    type BusinessDictValueMode,
  } from './businessDict';
  import { getBusinessDictOptions } from '#/api/bpm/businessDict';

  defineOptions({ name: 'BusinessDictSelector' });

  const props = withDefaults(
    defineProps<{
      value?: string | string[];
      dictType: string;
      multiple?: boolean;
      valueMode?: BusinessDictValueMode;
      selectedItem?: Record<string, any> | null;
      selectedItems?: Array<Record<string, any>>;
      placeholder?: string;
      title?: string;
      disabled?: boolean;
      size?: BusinessDictSelectorSize;
    }>(),
    {
      value: '',
      multiple: false,
      valueMode: 'id',
      selectedItem: null,
      selectedItems: () => [],
      placeholder: '',
      title: '',
      disabled: false,
      size: 'middle',
    },
  );

  const emit = defineEmits<{
    (e: 'update:value', value: string | string[]): void;
    (e: 'change', value: BusinessDictOption | BusinessDictOption[] | null): void;
  }>();

  const optionCache = new Map<string, BusinessDictOption[]>();

  const options = ref<BusinessDictOption[]>([]);
  const loading = ref(false);
  const error = ref('');
  const modalOpen = ref(false);
  const rootRef = ref<HTMLElement | null>(null);
  let requestSeq = 0;

  const normalizedDictType = computed(() => String(props.dictType || '').trim());
  const typeLabel = computed(() => getBusinessDictTypeLabel(normalizedDictType.value));

  const resolvedPlaceholder = computed(() => props.placeholder || `请选择${typeLabel.value}`);
  const resolvedTitle = computed(() => props.title || `选择${typeLabel.value}`);

  const rawSingleValue = computed(() => {
    if (Array.isArray(props.value)) return String(props.value[0] || '');
    return props.value === undefined || props.value === null ? '' : String(props.value);
  });

  const rawMultipleValues = computed(() => {
    if (Array.isArray(props.value)) {
      return Array.from(new Set(props.value.map(String).filter(Boolean)));
    }
    if (props.value === undefined || props.value === null || props.value === '') return [];
    return [String(props.value)];
  });

  function normalizeHint(hint: any): BusinessDictOption | null {
    if (!hint) return null;
    const id = hint.id === undefined || hint.id === null ? '' : String(hint.id);
    const code = hint.code === undefined || hint.code === null ? '' : String(hint.code).trim();
    const name =
      hint.name === undefined || hint.name === null
        ? String(hint.label || '').trim()
        : String(hint.name).trim();
    if (!id && !code && !name) return null;
    const categoryName = String(hint.categoryName || hint.category || '').trim();
    return {
      ...hint,
      key: id || `${code}::${name}`,
      id,
      code,
      name,
      label: code ? `${code} ${name}` : name,
      dictType: String(hint.dictType || normalizedDictType.value || ''),
      categoryId: String(hint.categoryId || '').trim(),
      categoryName,
      category: categoryName,
    };
  }

  function createFallbackOption(value: string, hint?: any): BusinessDictOption | null {
    const text = String(value || '').trim();
    if (!text) return null;
    const normalizedHint = normalizeHint(hint);
    if (normalizedHint) return normalizedHint;
    return {
      key: text,
      id: props.valueMode === 'id' ? text : '',
      code: '',
      name: text,
      label: text,
      dictType: normalizedDictType.value,
      category: '',
      categoryId: '',
      categoryName: '',
    };
  }

  function matchesOptionValue(item: BusinessDictOption, raw: string) {
    if (props.valueMode === 'name') return item.name === raw;
    return item.id === raw || (!item.id && item.name === raw);
  }

  const singleSelectedItem = computed<BusinessDictOption | null>(() => {
    const raw = rawSingleValue.value;
    if (raw) {
      const found = options.value.find((item) => matchesOptionValue(item, raw));
      if (found) return found;
      const hint = normalizeHint(props.selectedItem);
      if (hint && (!options.value.length || hint.code || hint.id === raw)) {
        return hint;
      }
      if (props.valueMode === 'name') {
        return createFallbackOption(raw);
      }
      return null;
    }

    const hint = normalizeHint(props.selectedItem);
    if (!hint) return null;
    if (hint.id) {
      const found = options.value.find((item) => item.id === hint.id);
      if (found) return found;
      if (hint.name) return hint;
    }
    if (hint.code) {
      const found = options.value.find((item) => item.code === hint.code);
      if (found) return found;
      if (hint.name) return hint;
    }
    if (hint.name) {
      return options.value.find((item) => item.name === hint.name) || null;
    }
    return null;
  });

  const hasSelection = computed(() =>
    props.multiple
      ? rawMultipleValues.value.length > 0
      : !!rawSingleValue.value || !!singleSelectedItem.value,
  );

  const multiSelectedEntries = computed(() => {
    const hints = Array.isArray(props.selectedItems) ? props.selectedItems : [];
    return rawMultipleValues.value
      .map((raw) => {
        const found = options.value.find((item) => matchesOptionValue(item, raw));
        if (found) return { raw, item: found };
        const hint = hints.find((item: any) => {
          if (!item) return false;
          return props.valueMode === 'name'
            ? String(item.name || item.label || '') === raw
            : String(item.id || '') === raw || String(item.name || '') === raw;
        });
        const fallback = createFallbackOption(raw, hint);
        return fallback ? { raw, item: fallback } : null;
      })
      .filter((entry): entry is { raw: string; item: BusinessDictOption } => !!entry);
  });

  const singleDisplayLabel = computed(() => {
    const item = singleSelectedItem.value;
    if (item) return item.label || item.name;
    if (props.valueMode === 'name') return rawSingleValue.value;
    return '';
  });

  const triggerValue = computed(() => {
    if (props.multiple) return rawMultipleValues.value;
    return singleDisplayLabel.value || undefined;
  });

  const triggerOptions = computed(() => {
    if (props.multiple) {
      return multiSelectedEntries.value.map(({ raw, item }) => ({
        value: raw,
        label: item.label || item.name || raw,
      }));
    }
    if (singleDisplayLabel.value) {
      return [{ value: singleDisplayLabel.value, label: singleDisplayLabel.value }];
    }
    return [];
  });

  const resolvedModalValue = computed(() => {
    if (props.multiple) return rawMultipleValues.value;
    const item = singleSelectedItem.value;
    if (item) return getBusinessDictOptionValue(item, props.valueMode);
    return rawSingleValue.value;
  });

  function extractRows(res: any) {
    const data = res?.data ?? res;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.rows)) return data.rows;
    if (Array.isArray(data?.list)) return data.list;
    if (Array.isArray(data?.records)) return data.records;
    return [];
  }

  async function loadOptions(force = false) {
    const dictType = normalizedDictType.value;
    if (!dictType) {
      options.value = [];
      return;
    }
    if (!force && optionCache.has(dictType)) {
      options.value = optionCache.get(dictType) || [];
      error.value = '';
      return;
    }
    const seq = ++requestSeq;
    loading.value = true;
    error.value = '';
    try {
      const res: any = await getBusinessDictOptions(dictType, { limit: 500 });
      if (seq !== requestSeq) return;
      const normalized = normalizeBusinessDictOptions(extractRows(res), dictType);
      optionCache.set(dictType, normalized);
      options.value = normalized;
    } catch (e) {
      if (seq !== requestSeq) return;
      console.error('加载业务字典选项失败', e);
      const cached = optionCache.get(dictType);
      if (cached?.length) {
        options.value = cached;
      } else {
        options.value = [];
        error.value = '业务字典加载失败，请稍后重试';
      }
    } finally {
      if (seq === requestSeq) {
        loading.value = false;
      }
    }
  }

  function blurTrigger() {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    rootRef.value?.querySelector('input')?.blur();
  }

  function handleModalOpenChange(open: boolean) {
    modalOpen.value = open;
    if (!open) nextTick(blurTrigger);
  }

  function openModal() {
    if (props.disabled) return;
    blurTrigger();
    modalOpen.value = true;
    loadOptions(true);
  }

  function clearSelection() {
    if (props.multiple) {
      emit('update:value', []);
      emit('change', []);
      return;
    }
    emit('update:value', '');
    emit('change', null);
  }

  function handleTriggerClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (
      target?.closest('.ant-select-clear') ||
      target?.closest('.ant-select-selection-item-remove')
    ) {
      return;
    }
    openModal();
  }

  function handleTriggerChange(value: any) {
    if (props.multiple) {
      const keys = (Array.isArray(value) ? value : []).map(String).filter(Boolean);
      const entryMap = new Map(multiSelectedEntries.value.map((entry) => [entry.raw, entry.item]));
      const items = keys
        .map((key) => entryMap.get(key) || createFallbackOption(key))
        .filter((item): item is BusinessDictOption => !!item);
      emit('update:value', keys);
      emit('change', items);
      return;
    }
    if (value === undefined || value === null || value === '') {
      clearSelection();
    }
  }

  function handleModalConfirm(payload: BusinessDictOption | BusinessDictOption[] | null) {
    modalOpen.value = false;
    nextTick(blurTrigger);
    if (props.multiple) {
      const items = (Array.isArray(payload) ? payload : []).filter(
        (item): item is BusinessDictOption => !!item,
      );
      emit(
        'update:value',
        items.map((item) => getBusinessDictOptionValue(item, props.valueMode)),
      );
      emit('change', items);
      return;
    }
    const item = Array.isArray(payload) ? payload[0] : payload;
    if (!item) {
      clearSelection();
      return;
    }
    emit('update:value', getBusinessDictOptionValue(item, props.valueMode));
    emit('change', item);
  }

  watch(
    () => props.dictType,
    (dictType) => {
      const type = String(dictType || '').trim();
      options.value = type ? optionCache.get(type) || [] : [];
      error.value = '';
      if (type) {
        loadOptions(false);
      }
    },
  );

  onMounted(() => {
    loadOptions(false);
  });
</script>

<style lang="less" scoped>
  .business-dict-selector {
    width: 100%;
  }

  .business-dict-selector :deep(.ant-select-selector) {
    cursor: pointer;
  }

  .business-dict-selector.is-multiple :deep(.ant-select-selector) {
    height: auto !important;
    min-height: 28px !important;
    padding-top: 1px !important;
    padding-bottom: 1px !important;
  }

  .business-dict-selector.is-multiple :deep(.ant-select-selection-item) {
    line-height: 20px !important;
  }
</style>
