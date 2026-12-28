<template>
  <div ref="rootRef" class="system-selector app-selector-trigger">
    <Select
      :value="displayLabel || undefined"
      style="width: 100%"
      :open="false"
      :allow-clear="!disabled && hasSelection"
      :disabled="disabled"
      :placeholder="placeholder"
      @click="handleTriggerClick"
      @change="handleSelectChange"
      @mousedown.stop
    >
      <template #suffixIcon>
        <SearchOutlined style="color: #666" />
      </template>
    </Select>
    <SystemPickerModal
      :open="modalOpen"
      :title="title"
      :model-value="value"
      :selected-item="selectedItem"
      :options="options"
      :loading="loading"
      :error="error"
      @update:open="handleModalOpenChange"
      @confirm="handleConfirm"
      @reload="loadOptions(true)"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, onMounted, ref } from 'vue';
  import { Select } from 'ant-design-vue';
  import { SearchOutlined } from '@ant-design/icons-vue';
  import SystemPickerModal from './SystemPickerModal.vue';
  import { getAllExternalSystem } from '#/api/flow/externalSystem';

  defineOptions({ name: 'SystemSelector' });

  interface SystemOption {
    value: string;
    label: string;
    code: string;
    name: string;
  }

  let systemCache: SystemOption[] | null = null;
  let systemPending: Promise<SystemOption[]> | null = null;

  async function fetchSystemOptions(force = false): Promise<SystemOption[]> {
    if (force) {
      systemCache = null;
    }
    if (systemCache) return systemCache;
    if (systemPending) return systemPending;
    systemPending = (async () => {
      try {
        const res: any = await getAllExternalSystem();
        const data = res?.data ?? res;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.rows)
            ? data.rows
            : Array.isArray(data?.list)
              ? data.list
              : [];
        const options = list
          .filter((item: any) => item && (item.id || item.code || item.name))
          .map((item: any) => {
            const name = String(item.name || item.label || item.id || '');
            const code = String(item.code || '');
            return {
              value: String(item.id ?? item.code ?? item.name),
              label: `${code ? `${code} ` : ''}${name}`,
              code,
              name,
            };
          });
        systemCache = options;
        return options;
      } catch (e) {
        console.error('load system options failed', e);
        return [];
      } finally {
        systemPending = null;
      }
    })();
    return systemPending;
  }

  const props = withDefaults(
    defineProps<{
      value?: string;
      selectedItem?: Record<string, any> | null;
      placeholder?: string;
      title?: string;
      disabled?: boolean;
    }>(),
    {
      value: '',
      selectedItem: null,
      placeholder: '请选择系统',
      title: '选择系统/应用',
      disabled: false,
    },
  );
  const emit = defineEmits(['update:value', 'change', 'select']);

  const loading = ref(false);
  const error = ref('');
  const options = ref<SystemOption[]>([]);
  const modalOpen = ref(false);
  const rootRef = ref<HTMLElement | null>(null);
  let requestSeq = 0;

  const displayLabel = computed(() => {
    const hint = props.selectedItem;
    if (hint && (hint.name || hint.code)) {
      const label = `${hint.code ? `${hint.code} ` : ''}${hint.name || hint.code}`;
      if (label) return label.trim();
    }
    if (props.value) {
      const found = options.value.find((item) => item.value === props.value);
      if (found) return found.label;
      return props.value;
    }
    return '';
  });

  const hasSelection = computed(
    () =>
      !!props.value ||
      !!(props.selectedItem && (props.selectedItem.name || props.selectedItem.code)),
  );

  function blurTrigger() {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    rootRef.value?.querySelector('input')?.blur();
  }

  async function loadOptions(force = false) {
    if (!force && systemCache) {
      options.value = systemCache;
      error.value = '';
      return;
    }
    const seq = ++requestSeq;
    loading.value = true;
    error.value = '';
    try {
      const rows = await fetchSystemOptions(force);
      if (seq !== requestSeq) return;
      options.value = rows;
      if (!rows.length && force) {
        error.value = '系统列表加载失败，请稍后重试';
      }
    } catch (e) {
      if (seq !== requestSeq) return;
      console.error('load system options failed', e);
      if (!options.value.length) {
        error.value = '系统列表加载失败，请稍后重试';
      }
    } finally {
      if (seq === requestSeq) {
        loading.value = false;
      }
    }
  }

  function handleTriggerClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (
      props.disabled ||
      target?.closest('.ant-select-clear') ||
      target?.closest('.ant-select-selection-item-remove')
    ) {
      return;
    }
    blurTrigger();
    modalOpen.value = true;
    loadOptions(false);
  }

  function handleModalOpenChange(open: boolean) {
    modalOpen.value = open;
    if (!open) nextTick(blurTrigger);
  }

  function clearSelection() {
    emit('update:value', '');
    emit('change', null);
    emit('select', null);
  }

  function handleSelectChange(value: any) {
    if (value === undefined || value === null || value === '') {
      clearSelection();
    }
  }

  function handleConfirm(item: SystemOption | null) {
    modalOpen.value = false;
    nextTick(blurTrigger);
    if (!item) {
      clearSelection();
      return;
    }
    const payload = {
      id: item.value,
      code: item.code,
      name: item.name,
      label: item.label,
    };
    emit('update:value', item.value);
    emit('change', payload);
    emit('select', payload);
  }

  onMounted(() => {
    if (systemCache) {
      options.value = systemCache;
    } else {
      loadOptions(false);
    }
  });
</script>

<style lang="less" scoped>
  .system-selector {
    width: 100%;
  }
</style>
