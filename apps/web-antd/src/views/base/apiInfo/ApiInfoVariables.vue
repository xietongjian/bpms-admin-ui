<script lang="ts" setup>
import { nextTick, onMounted, reactive, ref, watch } from 'vue';

import { Button, message, Switch } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';

import { vxeFlowVariableTableColumns } from './apiInfo.data';

const props = defineProps({
  variables: {
    type: Array<any>,
    default: '',
  },
  type: {
    type: String,
    default: 'query',
  },
});

const emit = defineEmits(['rowCountChange']);

const tableRef = ref<any>();

const gridOptions = reactive<any>({
  id: `VxeTable-${Date.now()}`,
  maxHeight: 500,
  size: 'small',
  keepSource: true,
  border: false,
  showOverflow: false,
  showFooter: false,
  stripe: true,
  loading: false,
  // editConfig: { trigger: 'click', mode: 'cell', showStatus: true },
  columns: vxeFlowVariableTableColumns,
  toolbarConfig: {
    enabled: false,
  },
  pagerConfig: {
    enabled: false,
  },
  formConfig: {
    enabled: false,
    items: [],
  },
  editConfig: {
    trigger: 'click',
    mode: 'row',
    drag: true,
  },
  footerCellConfig: {
    height: 0,
    padding: false,
  },
  footerHeight: 0,
  footerTableData: [],
  customConfig: {
    enabled: true,
    slots: { footer: 'footerOption' },
  },
  validConfig: {
    autoPos: true,
    showMessage: true,
  },
  editRules: {
    label: [{ required: true, message: '请输入字段名' }],
    field: [
      { required: true, message: '请输入字段标识' },
      { pattern: String.raw`^[a-zA-Z_$][a-zA-Z\d_$]*$`, message: '格式不正确' },
      {
        validator({ cellValue }) {
          const { fullData } = tableApi.grid?.getTableData() ?? {
            fullData: [],
          };
          // 判断是否有重复的key
          const keyMap = {};
          for (const item of fullData) {
            if (!item.field) {
              return new Error('存在重复的字段标识');
            }
            if (keyMap[item.field]) {
              message.error({
                content: '存在重复的字段标识',
                style: { marginTop: '40px' },
              });
              return new Error('存在重复的变量标识');
            }
            keyMap[item.field] = true;
          }
        },
      },
    ],
  },
});

const [BasicTable, tableApi] = useVbenVxeGrid({ gridOptions });

onMounted(async () => {
  await nextTick();
  loadData();
});

async function loadData() {
  tableApi.grid.remove();
  // tableRef.value?.remove();
  if (!props.variables) {
    return;
  }
  const variablesData = props.variables;
  gridOptions.loading = true;
  if (variablesData) {
    variablesData.forEach((item) => {
      tableApi.grid?.insertAt(item, -1);
    });
  }
  gridOptions.loading = false;
}

function handleAddRow() {
  const emptyRow = {
    field: undefined,
    label: undefined,
    required: props.type === 'path',
    helpMessage: undefined,
    defaultValue: undefined,
  };
  tableApi.grid?.insertAt(emptyRow, -1);
}

const createActions = (record) => {
  const actions: any[] = [
    {
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        placement: 'left',
        title: '是否确认删除',
        confirm: () => {
          return tableApi.grid?.remove(record);
        },
      },
    },
  ];
  return actions;
};
watch(
  () => props.variables,
  (newVal, oldVal) => {
    loadData();
  },
);

async function handleSubmit() {
  gridOptions.loading = true;

  const errMap = await tableApi.grid.validate();
  if (errMap) {
    gridOptions.loading = false;
  } else {
    const { fullData } = tableApi.grid?.getTableData() ?? { fullData: [] };
    // 判断是否有重复的key
    const keyMap = {};
    for (const item of fullData) {
      if (keyMap[item.field]) {
        message.error({
          content: '存在重复的变量标识',
          style: { marginTop: '40px' },
        });
        gridOptions.loading = false;

        throw new Error('存在重复的变量标识');
      }
      keyMap[item.field] = true;
    }
    const resultData = fullData.map((item) => {
      return {
        field: item.field,
        label: item.label,
        required: item.required,
        helpMessage: item.helpMessage,
        defaultValue: item.defaultValue,
      };
    });
    gridOptions.loading = false;
    return resultData;
  }
}

defineExpose({
  handleSubmit,
});
</script>
<template>
  <div class="w-full h-auto flex flex-col">
    <BasicTable ref="tableRef" class="flex-1">
      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
      <template #requiredOpen="{ row }">
        <Switch v-model:checked="row.required" />
      </template>
    </BasicTable>

    <div class="w-[500px] m-auto mt-2">
      <Button
        :loading="gridOptions.loading"
        type="dashed"
        class="w-full"
        @click="handleAddRow"
      >
        添加变量
      </Button>
    </div>
  </div>
</template>
