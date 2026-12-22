<script lang="ts" setup>
import { ref, watch, watchEffect } from 'vue';

import {
  CloseCircleOutlined,
  CloseOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons-vue';
import { Select, Tag } from 'ant-design-vue';

import { EmpInfo } from '#/views/components/EmpInfo';

import PersonalSelectorModal from './PersonalSelectorModal.vue';

interface Props {
  /**
   * 是否多选
   */
  multiple?: boolean;
  /**
   * 选择数据类型
   * personal 只选择人员
   * mix 混合，可选择人员，也可选择组织
   */
  type?: 'mix' | 'personal';
  /**
   * 选中时关闭弹窗，只有单选，是否弹窗选择为true时才生效
   */
  closeOnSelect?: boolean;
  /**
   * 是否弹窗选择人员
   */
  selectOnModal?: boolean;
  /**
   * 弹窗标题
   */
  modalTitle?: string;
  placeholder?: string;
  change?: Function;
}

const props = withDefaults(defineProps<Props>(), {
  multiple: false,
  type: 'personal',
  closeOnSelect: false,
  selectOnModal: false,
  modalTitle: '选择人员',
  placeholder: '请选择人员',
  change: undefined,
});
const emit = defineEmits<{
  change: [object];
}>();
/**
 * [{
 *         value: '001', label: '张三', type: 'personal',
 *       },{
 *         value: '002', label: '李四', type: 'personal',
 *       }]
 */
const modelValue = defineModel({ default: [], type: Array });
const currentSelect = ref<any[]>();

const personalSelectorModalRef = ref();
const selectMode = ref<string>('multiple');

watch(
  () => modelValue.value,
  (v) => {
    emit('change', v);
    if (typeof props.change === 'function') {
      props.change(v);
    }
  },
);
watchEffect(() => {
  currentSelect.value = modelValue.value;
});

function handleChange(items: any[]) {
  const selectedItems = JSON.parse(JSON.stringify(items));
  const result = selectedItems.map((item) => {
    return {
      label: item.name || item.label,
      value: item.code || item.value,
      key: item.code,
      id: item.id,
      code: item.code,
      companyId: item.companyId,
      companyName: item.companyName,
      deptId: item.deptId,
      deptName: item.deptName,
      disabled: item.disabled,
      leaderCode: item.leaderCode,
      leaderName: item.leaderName,
      name: item.name,
    };
  });
  modelValue.value = result;
  currentSelect.value = result;
  // emit('change', result);
}

function clearSelectedList(e) {
  e.stopPropagation();
  modelValue.value = [];
  emit('change', []);
}

// 选择弹窗
function openSelectorModal() {
  personalSelectorModalRef.value.setData({
    ...props,
    selectedList: currentSelect.value,
  });
  personalSelectorModalRef.value.setState({
    title: props.modalTitle,
  });
  personalSelectorModalRef.value.open();
}
</script>
<template>
  <div class="w-full">
    <Select
      v-bind="$attrs"
      :value="modelValue"
      :open="false"
      :mode="selectMode"
      :allow-clear="true"
      :placeholder="placeholder"
      :label-in-value="true"
      max-tag-placeholder=""
      @click="openSelectorModal"
      :show-arrow="true"
      class="w-full [&_.ant-select-selection-overflow]:gap-1"
    >
      <template #tagRender="{ value: val, label, closable, onClose }">
        <EmpInfo :no="val" :name="label">
          <Tag
            class="personal-multiple-tag"
            color="processing"
            :closable="closable"
            style="margin-right: 3px; font-size: 14px; line-height: 20px"
            @close="onClose"
          >
            <template #icon>
              <UserOutlined />
            </template>
            <template #closeIcon>
              <CloseOutlined class="!cursor-pointer text-destructive" />
            </template>
            <span style="">{{ label }}</span>
          </Tag>
        </EmpInfo>
      </template>
      <template #clearIcon>
        <CloseCircleOutlined @click="clearSelectedList" />
      </template>
      <template #suffixIcon>
        <SearchOutlined class="text-muted-foreground" />
      </template>
    </Select>

    <PersonalSelectorModal
      ref="personalSelectorModalRef"
      @change="handleChange"
    />
  </div>
</template>
