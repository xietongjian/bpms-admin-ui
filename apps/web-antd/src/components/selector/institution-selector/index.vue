<template>
  <div ref="rootRef" class="institution-selector app-selector-trigger">
    <Select
      :value="displayLabel || undefined"
      style="width: 100%"
      :open="false"
      :allow-clear="!disabled && !!displayLabel"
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
    <InstitutionPickerModal
      :open="modalOpen"
      :model-value="value"
      :selected-item="selectedItemData"
      @update:open="handleModalOpenChange"
      @select="handleSelect"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, ref, watch } from 'vue';
  import { Select } from 'ant-design-vue';
  import { SearchOutlined } from '@ant-design/icons-vue';
  import InstitutionPickerModal from './InstitutionPickerModal.vue';

  defineOptions({ name: 'InstitutionSelector' });

  const props = withDefaults(
    defineProps<{
      value?: string;
      selectedItem?: Record<string, any> | null;
      placeholder?: string;
      disabled?: boolean;
    }>(),
    {
      value: '',
      selectedItem: null,
      placeholder: '请选择制度',
      disabled: false,
    },
  );
  const emit = defineEmits(['update:value', 'change', 'select']);

  const modalOpen = ref(false);
  const rootRef = ref<HTMLElement | null>(null);
  const selectedItemData = ref<Record<string, any> | null>(props.selectedItem || null);

  const displayLabel = computed(() => {
    const item = selectedItemData.value;
    if (item?.name) {
      return `${item.code ? `${item.code} ` : ''}${item.name}`;
    }
    return props.value || '';
  });

  watch(
    () => props.selectedItem,
    (item) => {
      selectedItemData.value = item ? { ...item } : null;
    },
    { immediate: true, deep: true },
  );

  watch(
    () => props.value,
    (value) => {
      if (!value) {
        selectedItemData.value = null;
      }
    },
  );

  function blurTrigger() {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    rootRef.value?.querySelector('input')?.blur();
  }

  function handleModalOpenChange(open: boolean) {
    modalOpen.value = open;
    if (!open) nextTick(blurTrigger);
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
  }

  function handleSelect(item: any) {
    if (!item) return;
    selectedItemData.value = { ...item };
    emit('update:value', String(item.id || ''));
    emit('change', { ...item });
    emit('select', { ...item });
    nextTick(blurTrigger);
  }

  function clearSelection() {
    selectedItemData.value = null;
    emit('update:value', '');
    emit('change', null);
    emit('select', null);
  }

  function handleSelectChange(value: any) {
    if (value === undefined || value === null || value === '') {
      clearSelection();
    }
  }
</script>

<style lang="less" scoped>
  .institution-selector {
    width: 100%;
  }
</style>
