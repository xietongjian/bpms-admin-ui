<script lang="ts" setup>
import type { ExternalApiType } from '../externalApi.data';

import { computed, h, ref, watch } from 'vue';

import { QuestionCircleOutlined } from '@ant-design/icons-vue';
import {
  Button,
  Checkbox,
  Input,
  message,
  Select,
  Table,
  TabPane,
  Tabs,
  Tooltip,
} from 'ant-design-vue';

import {
  PARAM_NAME_PATTERN,
  PARAM_TYPE_OPTIONS,
  SIMPLE_PARAM_TYPE_OPTIONS,
  USE_BODY_TYPES,
  USE_HEADER_TYPES,
  USE_PATH_TYPES,
  USE_QUERY_TYPES,
} from '../externalApi.data';

interface ParamRow {
  id?: number | string;
  apiId?: number | string;
  fieldName?: string;
  fieldLabel?: string;
  fieldValue?: string;
  fieldType?: string;
  empty?: boolean;
  prefix?: string;
  type?: string;
  __rowKey?: string;
}

const props = defineProps<{
  data: Record<string, any>;
  apiType?: ExternalApiType;
  removeEffect?: (item: ParamRow) => Promise<boolean>;
}>();

const emit = defineEmits<{ change: [data: Record<string, any>] }>();

const activeTab = ref<number>(0);
const allowEdit = computed(() => props.apiType !== 'SQL');
const formData = computed(() => props.data);

const tabs = computed(() => {
  const type = props.apiType;
  const list: {
    key: number;
    title: string;
    field: string;
    kind: 'full' | 'output' | 'simple';
  }[] = [];
  if (type && USE_BODY_TYPES.includes(type)) {
    list.push({
      key: 0,
      title: type === 'WS' ? '输入参数' : 'Body 参数',
      field: 'inputStructureArray',
      kind: 'full',
    });
  }
  if (type && USE_PATH_TYPES.includes(type)) {
    list.push({
      key: 1,
      title: 'Path 参数',
      field: 'pathStructureArray',
      kind: 'simple',
    });
  }
  if (type && USE_QUERY_TYPES.includes(type)) {
    list.push({
      key: 2,
      title: type === 'SQL' ? 'Where 参数' : 'Query 参数',
      field: 'queryStructureArray',
      kind: 'simple',
    });
  }
  if (type && USE_HEADER_TYPES.includes(type)) {
    list.push({
      key: 3,
      title: '请求头',
      field: 'headerStructureArray',
      kind: 'simple',
    });
  }
  const outputVisible =
    type === 'SQL'
      ? !!props.data.outStructureArray?.length
      : !!props.data.saveResponseParameters;
  if (outputVisible) {
    list.push({
      key: 4,
      title: '输出参数',
      field: 'outStructureArray',
      kind: 'output',
    });
  }
  return list;
});

const currentTab = computed(() =>
  tabs.value.find((item) => item.key === activeTab.value),
);
const currentRows = computed<ParamRow[]>(() => {
  const rows = (props.data[currentTab.value?.field || ''] as ParamRow[]) || [];
  rows.forEach((row, index) => {
    if (!row.__rowKey) row.__rowKey = `${row.id ?? 'new'}-${index}`;
  });
  return rows;
});

watch(
  () => tabs.value.map((item) => item.key),
  (keys) => {
    if (!keys.includes(activeTab.value)) {
      activeTab.value = keys[0] ?? 0;
    }
  },
  { immediate: true },
);

function getColumns() {
  const kind = currentTab.value?.kind || 'full';
  const cols: any[] = [
    {
      title: '参数名',
      dataIndex: 'fieldName',
      width: 180,
      customRender: ({ record }: { record: ParamRow }) =>
        h(Input, {
          value: record.fieldName,
          disabled: !allowEdit.value,
          placeholder: '字母开头，字母或数字',
          'onUpdate:value': (value: string) => {
            record.fieldName = value;
            emit('change', props.data);
          },
        }),
    },
  ];
  if (kind !== 'output') {
    cols.push(
      {
        title: '类型',
        dataIndex: 'fieldType',
        width: 130,
        customRender: ({ record }: { record: ParamRow }) =>
          h(Select as any, {
            value: record.fieldType || 'STRING',
            disabled: !allowEdit.value,
            options:
              kind === 'full' ? PARAM_TYPE_OPTIONS : SIMPLE_PARAM_TYPE_OPTIONS,
            'onUpdate:value': (value: string) => {
              record.fieldType = value;
              emit('change', props.data);
            },
          }),
      },
      {
        title: '必填',
        dataIndex: 'empty',
        width: 60,
        align: 'center',
        customRender: ({ record }: { record: ParamRow }) =>
          h(Checkbox, {
            checked: record.empty !== false,
            disabled: !allowEdit.value,
            'onUpdate:checked': (value: boolean) => {
              record.empty = value;
              emit('change', props.data);
            },
          }),
      },
    );
  }
  cols.push({
    title: '描述名称',
    dataIndex: 'fieldLabel',
    customRender: ({ record }: { record: ParamRow }) =>
      h(Input, {
        value: record.fieldLabel,
        disabled: !allowEdit.value,
        'onUpdate:value': (value: string) => {
          record.fieldLabel = value;
          emit('change', props.data);
        },
      }),
  });
  if (kind !== 'output') {
    cols.push({
      title: '默认值',
      dataIndex: 'fieldValue',
      customRender: ({ record }: { record: ParamRow }) =>
        h(Input, {
          value: record.fieldValue,
          disabled: !allowEdit.value,
          'onUpdate:value': (value: string) => {
            record.fieldValue = value;
            emit('change', props.data);
          },
        }),
    });
  }
  if (allowEdit.value) {
    cols.push({
      title: '操作',
      key: 'action',
      width: 70,
      align: 'center',
      customRender: ({ index }: { index: number }) =>
        h(
          Button,
          {
            type: 'link',
            danger: true,
            size: 'small',
            onClick: () => removeRow(index),
          },
          () => '删除',
        ),
    });
  }
  return cols;
}

function addRow() {
  const field = currentTab.value?.field;
  if (!field) return;
  if (!Array.isArray(formData.value[field])) {
    formData.value[field] = [];
  }
  const typeMap: Record<number, string> = {
    0: 'INPUT',
    1: 'PATH',
    2: 'QUERY',
    3: 'HEADER',
    4: 'OUTPUT',
  };
  formData.value[field].push({
    fieldName: '',
    fieldType: 'STRING',
    empty: true,
    fieldLabel: '',
    fieldValue: '',
    type: typeMap[currentTab.value?.key ?? 0] || 'INPUT',
  });
  emit('change', formData.value);
}

async function removeRow(index: number) {
  const field = currentTab.value?.field;
  if (!field || !Array.isArray(formData.value[field])) return;
  const item = formData.value[field][index];
  if (item?.id && props.removeEffect) {
    const ok = await props.removeEffect(item);
    if (!ok) return;
  }
  formData.value[field].splice(index, 1);
  emit('change', formData.value);
}

async function validate() {
  for (const tab of tabs.value) {
    const rows: ParamRow[] = props.data[tab.field] || [];
    const names = new Set<string>();
    for (const row of rows) {
      const name = (row.fieldName || '').trim();
      if (!name) {
        activeTab.value = tab.key;
        message.error(`${tab.title}存在未填写的参数名`);
        throw new Error('参数名不能为空');
      }
      if (!PARAM_NAME_PATTERN.test(name)) {
        activeTab.value = tab.key;
        message.error('属性名只能由字母作为开头，并且只能由字母或数字组成');
        throw new Error('参数名格式不正确');
      }
      if (names.has(name)) {
        activeTab.value = tab.key;
        message.error(`${tab.title}参数名「${name}」重复`);
        throw new Error('参数名重复');
      }
      names.add(name);
      if (
        tab.kind !== 'output' &&
        props.apiType !== 'SQL' &&
        !row.fieldLabel?.trim()
      ) {
        activeTab.value = tab.key;
        message.error(`${tab.title}参数「${name}」的描述名称不能为空`);
        throw new Error('描述名称不能为空');
      }
    }
  }
  return true;
}

defineExpose({
  validate,
  setActiveTab: (key: number) => (activeTab.value = key),
});
</script>

<template>
  <div class="api-input-structures border-t pt-3">
    <Tabs v-model:active-key="activeTab" size="small">
      <TabPane v-for="tab in tabs" :key="tab.key" :tab="tab.title">
        <div v-if="tab.kind === 'output'" class="mb-3 flex items-center gap-2">
          <Tooltip
            title="统一前缀表示返回参数所在的对象名称，例如前缀为 data, 参数名为 code，则实际执行中会读取返回的数据中的 data 对象中的 code 属性。"
          >
            <QuestionCircleOutlined class="cursor-help text-muted-foreground" />
          </Tooltip>
          <span class="w-[72px] text-right">统一前缀</span>
          <Input
            v-model:value="formData.outStructurePrefix"
            class="max-w-[300px]"
          />
        </div>
        <div v-if="allowEdit" class="mb-2 flex justify-end">
          <Button size="small" type="primary" @click="addRow">新增参数</Button>
        </div>
        <Table
          size="small"
          :columns="getColumns()"
          :data-source="currentRows"
          :pagination="false"
          row-key="__rowKey"
          bordered
        />
      </TabPane>
    </Tabs>
  </div>
</template>
