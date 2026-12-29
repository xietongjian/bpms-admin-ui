<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import {
  Button,
  Empty,
  Input,
  InputNumber,
  Popconfirm,
  Radio,
  RadioGroup,
} from 'ant-design-vue';

import JsonVariableModal from './JsonVariableModal.vue';

defineOptions({ name: 'JsonVariablesEditor' });

const props = withDefaults(defineProps<Props>(), {
  value: () => [],
  disabledKeys: () => [],
  config: () => ({ key: 'name', value: 'value' }),
});

const emit = defineEmits(['update:value', 'change']);

interface Props {
  value?: Record<string, any>[];
  disabledKeys?: string[];
  config?: { key: string; value: string };
}

const presetVariables = ref<any[]>([]);
const appendVariables = ref<any[]>([]);
const validateMsg = ref<string>('');
const jsonVariableModalRef = shallowRef<any>();
const activeVariableRow = ref<any>({});

function updateValues(values: any[] = [], disabledEditKey = false) {
  const { key, value: valueKey } = props.config;
  presetVariables.value = values.map((item) => {
    const name = item[key];
    const value = item[valueKey];
    const disabledKey = disabledEditKey || props.disabledKeys?.includes(name);
    if (typeof value === 'number') {
      return { disabledKey, name, value, type: 'number', editDirectly: true };
    }
    if (typeof value === 'boolean') {
      return { disabledKey, name, value, type: 'boolean', editDirectly: true };
    }
    if (typeof value === 'object' && value !== null) {
      return { disabledKey, name, value, type: 'object', editDirectly: false };
    }
    return { disabledKey, name, value, type: 'string', editDirectly: true };
  });
  appendVariables.value = [];
}

function toJsonString(value = {}) {
  return JSON.stringify(value);
}

function handleAppend() {
  appendVariables.value.push({ name: '', value: '' });
}

function handleRemove(idx: number) {
  appendVariables.value.splice(idx, 1);
  validate();
}

function handleEditVariable(row: any) {
  activeVariableRow.value = row;
  jsonVariableModalRef.value?.setData({ variable: row.value });
  jsonVariableModalRef.value?.open();
}

function handleUpdate(value: any) {
  activeVariableRow.value.value = value;
  emitData();
}

function emitData() {
  const keys = [...presetVariables.value, ...appendVariables.value];
  const values = keys.map((item) => ({
    [props.config.key]: item.name,
    [props.config.value]: item.value,
  }));
  emit('change', values);
  emit('update:value', values);
}

let validateTimer: null | ReturnType<typeof setTimeout> = null;
function doValidate() {
  validateMsg.value = '';
  const keysSet = new Set<string>();
  const keys = [...presetVariables.value, ...appendVariables.value];
  for (const item of keys) {
    if (!item.name) {
      validateMsg.value = '参数名不能为空';
      return;
    }
    if (keysSet.has(item.name)) {
      validateMsg.value = `参数名【${item.name}】重复`;
      return;
    }
    keysSet.add(item.name);
  }
  emitData();
}
function validate() {
  if (validateTimer) clearTimeout(validateTimer);
  validateTimer = setTimeout(doValidate, 100);
}

onMounted(() => updateValues(props.value));

defineExpose({ updateValues, validate });
</script>

<template>
  <div
    class="params-grid-table grid items-center gap-x-[12px] gap-y-[8px] [grid-template-columns:repeat(var(--column-num),minmax(0,1fr))] [&_.params-grid-header]:pb-[8px] [&_.params-grid-header]:font-semibold [&_.params-grid-header]:border-b [&_.params-grid-header]:border-[hsl(var(--border))] [&_.params-grid-item]:min-w-0 [&_.params-grid-empty]:col-[1_/-1] [&_.params-grid-empty]:py-[24px] [&_.params-grid-empty]:text-center [&_.params-grid-footer]:col-[1_/-1] [&_.params-grid-footer]:mt-[8px] [&_.params-grid-error-msg]:col-[1_/-1] [&_.params-grid-error-msg]:text-[12px] [&_.params-grid-error-msg]:text-destructive"
    style="

--column-num: 3"
  >
    <div class="params-grid-item params-grid-header">参数名</div>
    <div class="params-grid-item params-grid-header">参数值</div>
    <div class="params-grid-item params-grid-header"><i></i></div>

    <template v-for="(p, idx) in presetVariables" :key="idx">
      <div class="params-grid-item">
        <Input :value="p.name" :readonly="p.disabledKey" />
      </div>
      <div class="params-grid-item">
        <Input
          v-if="p.type === 'string'"
          v-model:value="p.value"
          @input="emitData"
        />
        <InputNumber
          v-if="p.type === 'number'"
          v-model:value="p.value"
          @input="emitData"
        />
        <RadioGroup
          v-if="p.type === 'boolean'"
          v-model:value="p.value"
          @change="emitData"
        >
          <Radio :value="true">True</Radio>
          <Radio :value="false">False</Radio>
        </RadioGroup>
        <Input
          v-if="p.type === 'object'"
          :value="toJsonString(p.value)"
          readonly
        />
      </div>
      <div class="params-grid-item">
        <Button
          v-show="!p.editDirectly"
          type="link"
          size="small"
          @click="handleEditVariable(p)"
        >
          编辑
        </Button>
      </div>
    </template>

    <template v-for="(p, idx) in appendVariables" :key="idx">
      <div class="params-grid-item">
        <Input v-model:value="p.name" @input="validate" />
      </div>
      <div class="params-grid-item">
        <Input v-model:value="p.value" @input="emitData" />
      </div>
      <div class="params-grid-item">
        <Popconfirm
          title="确认删除？"
          :ok-button-props="{ danger: true }"
          @confirm="handleRemove(idx)"
        >
          <Button type="link" size="small" danger>删除</Button>
        </Popconfirm>
      </div>
    </template>

    <div
      v-show="!appendVariables.length && !presetVariables.length"
      class="params-grid-empty"
    >
      <Empty description="暂无参数" />
    </div>
    <div class="params-grid-footer">
      <Button type="primary" block @click="handleAppend">新增参数</Button>
    </div>
    <div v-show="validateMsg" class="params-grid-error-msg">
      <span>{{ validateMsg }}</span>
    </div>

    <JsonVariableModal ref="jsonVariableModalRef" @change="handleUpdate" />
  </div>
</template>
