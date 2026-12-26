<template>
  <BasicModal
    class="form-report-designer-container"
    :footer="false"
    :fullscreen="true"
    :closable="false"
    :draggable="false"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <template #title>
      <div class="flex w-full items-center justify-between">
        <span class="font-bold">{{ modalTitle }}</span>
        <Space>
          <Button type="primary" :loading="previewLoading" @click="handlePreview">预览</Button>
          <Button type="primary" :loading="saveLoading" @click="handleSave">保存</Button>
          <Button @click="handleClose">关闭</Button>
        </Space>
      </div>
    </template>
    <div class="flex h-full flex-col gap-2 overflow-auto pt-2">
      <BasicForm />
      <Tabs v-if="hasMainTable" v-model:activeKey="activeTab" class="mt-1">
        <TabPane v-if="hasJoinTables" key="join" tab="关联表" force-render>
          <Spin :spinning="columnsLoading">
            <JoinConfig ref="joinConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
          </Spin>
        </TabPane>
        <TabPane key="column" tab="查询列" force-render>
          <Spin :spinning="columnsLoading">
            <ColumnConfig ref="columnConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
          </Spin>
        </TabPane>
        <TabPane key="where" tab="查询条件" force-render>
          <Spin :spinning="columnsLoading">
            <WhereConfig ref="whereConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
          </Spin>
        </TabPane>
        <TabPane key="staticWhere" tab="固定条件" force-render>
          <Spin :spinning="columnsLoading">
            <StaticWhereConfig
              ref="staticWhereConfigRef"
              :table-map="selectedTableMap"
              @change="syncConfigToForm"
            />
          </Spin>
        </TabPane>
        <TabPane key="order" tab="排序规则" force-render>
          <Spin :spinning="columnsLoading">
            <OrderConfig ref="orderConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
          </Spin>
        </TabPane>
      </Tabs>
    </div>
    <FormReportPreviewDrawer ref="previewDrawerRef" />
  </BasicModal>
</template>

<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { nextTick, ref, shallowRef } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Button, message, Space, Spin, Tabs, TabPane } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { getFlowCategoryTreeData } from '#/api/base/category';
import {
  getAllMainTables,
  getColumnsByTableName,
  getFormInfoSqlById,
  saveFormInfoSql,
} from '#/api/report/formReportDesigner';

import type { TableMeta } from './components/commonConfig.data';

import ColumnConfig from './components/ColumnConfig.vue';
import JoinConfig from './components/JoinConfig.vue';
import OrderConfig from './components/OrderConfig.vue';
import StaticWhereConfig from './components/StaticWhereConfig.vue';
import WhereConfig from './components/WhereConfig.vue';
import FormReportPreviewDrawer from './FormReportPreviewDrawer.vue';

defineOptions({ name: 'FormReportDesignerModal' });

const emit = defineEmits<{ success: [] }>();

const ORDER_NO_DEFAULT = 100;
const ORDER_NO_MIN = -999_999_999;
const ORDER_NO_MAX = 999_999_999;

const modalTitle = ref('新增报表配置');
const activeTab = ref('column');
const columnsLoading = ref(false);
const saveLoading = ref(false);
const previewLoading = ref(false);
const hasMainTable = ref(false);
const hasJoinTables = ref(false);
const selectedTableMap = ref<Record<string, TableMeta>>({});
const allMainTables = ref<any[]>([]);
const tableColumnsCache = ref<Record<string, any[]>>({});
const formInfoSql = ref<Record<string, any>>({});
const currentId = ref<string>();
const suppressValuesChange = ref(false);

const joinConfigRef = shallowRef<any>();
const columnConfigRef = shallowRef<any>();
const whereConfigRef = shallowRef<any>();
const staticWhereConfigRef = shallowRef<any>();
const orderConfigRef = shallowRef<any>();
const previewDrawerRef = shallowRef<any>();

function genAlias() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let value = '';
  for (let i = 0; i < 8; i++) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return `alias_${value}`;
}

function buildTableOptions(tables: any[]) {
  return tables.map((table: any) => ({
    label: `${table.tableComment || table.tableName}（${table.tableName}）`,
    value: table.tableName,
  }));
}

const [BasicForm, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 100 },
  handleValuesChange: (values, fieldsChanged) => {
    if (suppressValuesChange.value) return;
    if (fieldsChanged.includes('mainTableName') || fieldsChanged.includes('joinTables')) {
      void handleExecute(values);
    }
  },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'id',
      hide: true,
      label: 'ID',
    },
    {
      component: 'Input',
      componentProps: { maxlength: 200, placeholder: '请输入报表名称' },
      fieldName: 'name',
      label: '报表名称',
      rules: z.string().min(1, '请输入报表名称').max(200, '名称长度不能超过200'),
    },
    {
      component: 'ApiTreeSelect',
      componentProps: {
        api: getFlowCategoryTreeData,
        childrenField: 'children',
        labelField: 'label',
        placeholder: '请选择所属分类',
        treeNodeFilterProp: 'label',
        valueField: 'value',
      },
      fieldName: 'categoryCode',
      label: '所属分类',
      rules: 'selectRequired',
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        max: ORDER_NO_MAX,
        min: ORDER_NO_MIN,
        placeholder: '请输入排序号',
      },
      defaultValue: ORDER_NO_DEFAULT,
      fieldName: 'orderNo',
      help: '值越小越靠前',
      label: '排序号',
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        optionFilterProp: 'label',
        options: [],
        placeholder: '请选择主表',
        showSearch: true,
      },
      fieldName: 'mainTableName',
      label: '主表',
      rules: 'selectRequired',
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        mode: 'multiple',
        optionFilterProp: 'label',
        options: [],
        placeholder: '请选择关联表',
        showSearch: true,
      },
      defaultValue: [],
      fieldName: 'joinTables',
      label: '关联表',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
});

const [BasicModal, modalApi] = useVbenModal({
  closeOnClickModal: false,
  closeOnPressEscape: false,
  fullscreenButton: false,
  closable: false,
  draggable: false,
  footer: false,
  fullscreen: true,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    suppressValuesChange.value = true;
    try {
      await formApi.resetForm();
      currentId.value = undefined;
      formInfoSql.value = {};
      selectedTableMap.value = {};
      tableColumnsCache.value = {};
      hasMainTable.value = false;
      hasJoinTables.value = false;
      activeTab.value = 'column';
      await loadTableOptions();
      const data = modalApi.getData() as
        | undefined
        | { id?: string; isUpdate?: boolean; record?: Recordable<any> };
      const record = data?.record || {};
      const id = data?.id || record.id;
      currentId.value = id;
      modalTitle.value = id ? '编辑报表配置' : '新增报表配置';
      modalApi.setState({ title: modalTitle.value });
      if (id) {
        const detail = await getFormInfoSqlById({ id }).catch(() => null);
        if (detail) {
          await fillForm(detail);
        }
      } else {
        await formApi.setValues({
          categoryCode: record.categoryCode || '',
          id: undefined,
          joinTables: [],
          mainTableName: undefined,
          name: '',
          orderNo: ORDER_NO_DEFAULT,
        });
      }
    } finally {
      suppressValuesChange.value = false;
    }
    await modalApi.setState({ loading: false });
  },
});

async function loadTableOptions() {
  const tables = (await getAllMainTables().catch(() => [])) || [];
  allMainTables.value = tables;
  const options = buildTableOptions(tables);
  await formApi.updateSchema([
    {
      fieldName: 'mainTableName',
      componentProps: {
        options,
      },
    },
    {
      fieldName: 'joinTables',
      componentProps: {
        options,
      },
    },
  ]);
}

async function genColumnList(tableNames: string[]) {
  for (const tableName of tableNames) {
    if (!tableName || tableColumnsCache.value[tableName]) continue;
    const columns = (await getColumnsByTableName(tableName).catch(() => [])) || [];
    tableColumnsCache.value[tableName] = columns;
  }
}

/** 组装当前主表 + 关联表的元数据（带别名） */
async function getSelectedTableMap(tableNames: string[]) {
  const uniqueTables = [...new Set(tableNames.filter(Boolean))];
  await genColumnList(uniqueTables);

  // 优先复用已有 tableJson 中的别名，其次复用当前已选表中的别名
  const aliasMap = new Map<string, string[]>();
  try {
    const configs = formInfoSql.value.tableJson
      ? JSON.parse(formInfoSql.value.tableJson)
      : [];
    for (const cfg of configs || []) {
      if (!cfg?.tableName) continue;
      if (!aliasMap.has(cfg.tableName)) aliasMap.set(cfg.tableName, []);
      const aliases = aliasMap.get(cfg.tableName);
      aliases?.push(cfg.tableNameAlias || genAlias());
    }
  } catch {
    /* ignore */
  }

  const usedIndex = new Map<string, number>();
  const map: Record<string, TableMeta> = {};
  for (const tableName of uniqueTables) {
    const columns = tableColumnsCache.value[tableName] || [];
    const base = allMainTables.value.find((item) => item.tableName === tableName);
    const existingAlias = selectedTableMap.value[tableName]?.tableAlias;
    const aliasList = aliasMap.get(tableName) || [];
    const index = usedIndex.get(tableName) || 0;
    let alias: string | undefined;
    if (existingAlias) {
      alias = existingAlias;
    } else if (index < aliasList.length) {
      alias = aliasList[index];
      usedIndex.set(tableName, index + 1);
    } else {
      alias = genAlias();
    }
    map[tableName] = {
      columns: columns.map((c: any) => ({
        columnName: c.columnName,
        columnComment: c.columnComment || c.columnName,
      })),
      tableAlias: alias,
      tableComment: base?.tableComment || tableName,
      tableName,
    };
  }
  return map;
}

function getConfigRefs() {
  return [
    joinConfigRef,
    columnConfigRef,
    whereConfigRef,
    staticWhereConfigRef,
    orderConfigRef,
  ];
}

/** 主表/关联表变化后：加载表元数据并刷新各配置组件 */
async function handleExecute(values?: Record<string, any>) {
  const formValues = values || (await formApi.getValues());
  const mainTableName: string = formValues?.mainTableName || '';
  const joinTables: string[] = Array.isArray(formValues?.joinTables)
    ? formValues.joinTables
    : [];
  hasMainTable.value = !!mainTableName;
  hasJoinTables.value = joinTables.length > 0;
  if (hasMainTable.value && activeTab.value === 'join' && !hasJoinTables.value) {
    activeTab.value = 'column';
  }
  if (!mainTableName) {
    selectedTableMap.value = {};
    return;
  }

  columnsLoading.value = true;
  try {
    const selectedTables = [mainTableName, ...joinTables];
    const map = await getSelectedTableMap(selectedTables);
    selectedTableMap.value = map;
    await nextTick();
    for (const configRef of getConfigRefs()) {
      configRef.value?.loadBaseData?.(map);
    }
    if (joinConfigRef.value) {
      if (joinTables.length > 0) {
        joinConfigRef.value.resetJoinConfig?.(
          joinTables.map((tableName) => ({
            equal: '=',
            joinType: 'LEFT JOIN',
            leftTableField: undefined,
            rightTableField: undefined,
            rightTableName: tableName,
          })),
        );
      } else {
        joinConfigRef.value.resetJoinConfig?.([]);
      }
    }
  } finally {
    columnsLoading.value = false;
  }
}

/** 任一配置组件变化时同步到表单（提交时统一获取） */
function syncConfigToForm() {
  // 配置数据在保存/预览时从各组件统一获取
}

function loadConfigData(detail: Record<string, any>) {
  columnConfigRef.value?.loadData?.(detail);
  joinConfigRef.value?.loadData?.(detail);
  whereConfigRef.value?.loadData?.(detail);
  staticWhereConfigRef.value?.loadData?.(detail);
  orderConfigRef.value?.loadData?.(detail);
}

async function fillForm(detail: Record<string, any>) {
  formInfoSql.value = detail;
  let mainTableName = '';
  const joinTables: string[] = [];
  try {
    const tables = JSON.parse(detail.tableJson || '[]') as any[];
    for (const item of tables) {
      if (item?.isMainTable) {
        mainTableName = item.tableName;
      } else if (item?.tableName) {
        joinTables.push(item.tableName);
      }
    }
  } catch {
    /* ignore */
  }
  await formApi.setValues({
    categoryCode: detail.categoryCode || '',
    id: detail.id,
    joinTables,
    mainTableName,
    name: detail.name || '',
    orderNo: detail.orderNo ?? ORDER_NO_DEFAULT,
  });
  hasMainTable.value = !!mainTableName;
  hasJoinTables.value = joinTables.length > 0;
  activeTab.value = joinTables.length > 0 ? 'join' : 'column';
  if (mainTableName) {
    await handleExecute({
      joinTables,
      mainTableName,
    });
    await nextTick();
    loadConfigData(detail);
  }
}

async function genSaveData(values: Record<string, any>) {
  const mainTableName: string = values.mainTableName || '';
  const mainTableColumns = selectedTableMap.value[mainTableName];
  if (!mainTableColumns) {
    throw new Error('请先选择主表');
  }

  const joinTables = (await joinConfigRef.value?.genViewJoinsJson()) || [];
  const whereJson = (await whereConfigRef.value?.genViewWhereJson()) || '[]';
  const staticWhereJson =
    (await staticWhereConfigRef.value?.genViewWhereJson()) || '[]';
  const columnJson = (await columnConfigRef.value?.genViewColumnsJson()) || '[]';
  const orderJson = (await orderConfigRef.value?.genViewOrderJson()) || '[]';

  if (!columnJson || JSON.parse(columnJson).length === 0) {
    throw new Error('请至少配置一列查询列');
  }

  const tableJsonArr = [
    {
      isMainTable: true,
      tableName: mainTableName,
      tableNameAlias: mainTableColumns.tableAlias,
      tableNameJoin: '',
      tableNameJoinField: '',
    },
    ...joinTables.map((item: any) => ({ ...item, isMainTable: false })),
  ];

  const whereJsonArr = [
    ...JSON.parse(whereJson || '[]'),
    ...JSON.parse(staticWhereJson || '[]'),
  ];

  return {
    categoryCode: values.categoryCode,
    columnJson,
    id: values.id || currentId.value,
    name: values.name,
    orderJson,
    orderNo: values.orderNo ?? ORDER_NO_DEFAULT,
    tableJson: JSON.stringify(tableJsonArr),
    whereJson: JSON.stringify(whereJsonArr),
  };
}

async function handlePreview() {
  const { valid } = await formApi.validate();
  if (!valid) return;
  previewLoading.value = true;
  try {
    const values = (await formApi.getValues()) as Record<string, any>;
    const params = await genSaveData(values);
    previewDrawerRef.value?.setData?.({
      record: { ...params, id: '' },
    });
    previewDrawerRef.value?.open?.();
  } catch (error: any) {
    console.error(error);
    if (error?.message) {
      message.error(error.message);
    }
  } finally {
    previewLoading.value = false;
  }
}

async function handleSave() {
  const { valid } = await formApi.validate();
  if (!valid) return;
  saveLoading.value = true;
  try {
    const values = (await formApi.getValues()) as Record<string, any>;
    const params = await genSaveData(values);
    const res = await saveFormInfoSql(params);
    if (res && res.success !== false) {
      message.success(res.msg || '保存成功');
      const savedId = res.data?.id;
      if (!values.id && savedId) {
        currentId.value = savedId;
        formInfoSql.value = { ...formInfoSql.value, ...params, id: savedId };
        await formApi.setFieldValue('id', savedId);
      }
      emit('success');
    } else {
      message.error(res?.msg || '保存失败');
    }
  } catch (error: any) {
    console.error(error);
    if (error?.message) {
      message.error(error.message);
    } else {
      message.error('保存失败');
    }
  } finally {
    saveLoading.value = false;
  }
}

function handleClose() {
  modalApi.close();
}

defineExpose(modalApi);
</script>
