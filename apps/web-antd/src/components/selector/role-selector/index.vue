<script lang="ts" setup>
import { onMounted, ref, unref, useAttrs, watch } from 'vue';

import { CloseCircleOutlined, SearchOutlined } from '@ant-design/icons-vue';
import { Form, Select } from 'ant-design-vue';

import RoleSelectorModal from './RoleSelectorModal.vue';
import { selectorContainerProps } from './props';

defineOptions({ name: 'RoleSelector' });
const props = defineProps(selectorContainerProps);
const emit = defineEmits(['change']);

const attrs = useAttrs();
const formItemContext = Form.useInjectFormItemContext();
const selectorListRef = ref<any[]>([]);
const selectMode = ref<string>('');
const modalOpen = ref(false);
const modalTitle = ref('选择角色');
const modalSelectorProps = ref<Record<string, any>>({});

onMounted(() => {
  selectMode.value = props.multiple ? 'multiple' : '';
});

watch(
  () => props.value,
  (value = []) => {
    value &&
      value.forEach((item) => {
        item.label = item.name;
        item.key = item.id;
      });
    selectorListRef.value = value;
  },
  { immediate: true },
);

function handleChange(items: any[]) {
  (items || []).forEach((item) => {
    item.value = item.id;
    item.label = item.name;
    item.key = item.id;
    item.title = item.name;
  });
  selectorListRef.value = items || [];
  emit('change', selectorListRef.value);
  formItemContext?.onFieldChange?.();
}

function clearSelectedList(e: Event) {
  e.stopPropagation();
  selectorListRef.value = [];
  emit('change', selectorListRef.value);
  formItemContext?.onFieldChange?.();
}

function changeSelectItem(items: any[]) {
  const result = (items || []).map((item) => ({
    id: item.id,
    name: item.label,
    ...item,
  }));
  selectorListRef.value = result;
  emit('change', result);
  formItemContext?.onFieldChange?.();
}

function openSelectorModal() {
  const active = document.activeElement;
  if (active instanceof HTMLElement) active.blur();
  if (unref(attrs).disabled) return;

  modalSelectorProps.value = {
    ...props,
    selectedList: selectorListRef.value,
  };
  modalTitle.value = props.title || '选择角色';
  modalOpen.value = true;
}
</script>

<template>
  <div class="app-selector-trigger role-selector">
    <Select
      :value="selectorListRef"
      v-bind="attrs"
      style="width: 100%"
      :open="false"
      :mode="selectMode"
      :allow-clear="true"
      :label-in-value="true"
      max-tag-placeholder=""
      :show-arrow="true"
      @change="changeSelectItem"
      @click="openSelectorModal"
    >
      <template #clearIcon>
        <CloseCircleOutlined @click="clearSelectedList" />
      </template>
      <template #suffixIcon>
        <SearchOutlined style="color: #666" />
      </template>
      <template v-for="item in Object.keys($slots)" #[item]="data">
        <slot :name="item" v-bind="data"></slot>
      </template>
    </Select>

    <RoleSelectorModal
      v-model:open="modalOpen"
      :title="modalTitle"
      :selector-props="modalSelectorProps"
      @change="handleChange"
    />
  </div>
</template>
