<template>
  <BasicModal class="w-[1100px]" title="报表设计">
    <BasicForm />
    <Tabs v-model:activeKey="activeTab" class="mt-3">
      <TabPane key="join" tab="关联表">
        <Spin :spinning="columnsLoading">
          <JoinConfig ref="joinConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
        </Spin>
      </TabPane>
      <TabPane key="column" tab="查询列">
        <Spin :spinning="columnsLoading">
          <ColumnConfig ref="columnConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
        </Spin>
      </TabPane>
      <TabPane key="where" tab="查询条件">
        <Spin :spinning="columnsLoading">
          <WhereConfig ref="whereConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
        </Spin>
      </TabPane>
      <TabPane key="staticWhere" tab="固定条件">
        <Spin :spinning="columnsLoading">
          <StaticWhereConfig ref="staticWhereConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
        </Spin>
      </TabPane>
      <TabPane key="order" tab="排序规则">
        <Spin :spinning="columnsLoading">
          <OrderConfig ref="orderConfigRef" :table-map="selectedTableMap" @change="syncConfigToForm" />
        </Spin>
      </TabPane>
    </Tabs>
  </BasicModal>
</template>

<script lang="ts" setup>
import { ref, shallowRef } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message, Spin, Tabs, TabPane } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  getAllMainTables,
  getColumnsByTableName,
  getFormInfoSqlById,
  saveFormInfoSql,
} from '#/api/report/formReportDesigner';
import JoinConfig from './components/JoinConfig.vue';
import ColumnConfig from './components/ColumnConfig.vue';
import WhereConfig from './components/WhereConfig.vue';
import StaticWhereConfig from './components/StaticWhereConfig.vue';
import OrderConfig from './components/OrderConfig.vue';
import { type TableMeta } from './components/commonConfig.data';

const emit = defineEmits<{ success: [] }>();

const currentId = ref<string>();
const currentAlias = ref<string>();
const columnMeta = ref<Record<string, string>>({});
const activeTab = ref('join');
const columnsLoading = ref(false);
const tableOptions = ref<any[]>([]);
const selectedTableMap = ref<Record<string, TableMeta>>({});
const allTables = ref<any[]>([]);
const joinConfigRef = shallowRef<any>();
const columnConfigRef = shallowRef<any>();
const whereConfigRef = shallowRef<any>();
const staticWhereConfigRef = shallowRef<any>();
const orderConfigRef = shallowRef<any>();

function genAlias() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let value = '';
  for (let i = 0; i < 8; i++) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return `alias_${value}`;
}

const [BasicForm, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 100 },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      hide: true,
      fieldName: 'id',
      label: 'ID',
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '报表名称',
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: { placeholder: '可选，例如 xzl' },
      fieldName: 'categoryCode',
      label: '分类编码',
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        onChange: (value: string) => handleMainTableChange(value),
        placeholder: '请选择主表',
        showSearch: true,
      },
      fieldName: 'mainTable',
      label: '主表',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: { allowClear: true, mode: 'multiple', placeholder: '请选择列' },
      fieldName: 'columns',
      label: '查询列',
    },
    {
      component: 'InputNumber',
      componentProps: { class: 'w-full', min: 0 },
      defaultValue: 0,
      fieldName: 'orderNo',
      label: '排序',
    },
  ],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onConfirm: () => handleSubmit(),
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as
      | undefined
      | { id?: string; isUpdate?: boolean; record?: Record<string, any> };
    await formApi.resetForm();
    currentId.value = data?.id;
    currentAlias.value = undefined;
    columnMeta.value = {};
    await loadTableOptions();

    if (data?.id) {
      const detail = await getFormInfoSqlById({ id: data.id }).catch(() => null);
      if (detail) {
        await fillForm(detail);
      }
    }
    modalApi.setState({ title: data?.isUpdate ? '编辑报表' : '新增报表' });
  },
});

async function loadTableOptions() {
  const tables = (await getAllMainTables().catch(() => [])) || [];
  allTables.value = tables;
  tableOptions.value = tables.map((table: any) => ({
    label: table.tableComment || table.tableName,
    value: table.tableName,
  }));
  await formApi.updateSchema([
    {
      componentProps: {
        allowClear: true,
        onChange: (value: string) => handleMainTableChange(value),
        options: tableOptions.value,
        placeholder: '请选择主表',
        showSearch: true,
      },
      fieldName: 'mainTable',
    },
  ]);
}

// 主表变更：加载表元数据并分发给各配置组件
async function handleMainTableChange(tableName: string) {
  if (!tableName) return;
  columnsLoading.value = true;
  try {
    const columns = (await getColumnsByTableName(tableName).catch(() => [])) || [];
    const alias = currentAlias.value || genAlias();
    currentAlias.value = alias;
    // 主表 + 原有 join 表
    const map: Record<string, TableMeta> = {
      [tableName]: {
        tableName,
        tableComment: allTables.value.find((t: any) => t.tableName === tableName)?.tableComment,
        tableAlias: alias,
        columns: columns.map((c: any) => ({
          columnName: c.columnName,
          columnComment: c.columnComment,
        })),
      },
    };
    // 加载已配置的关联表元数据
    for (const table of currentTables.value.filter((t) => t && !t.isMainTable)) {
      const joinColumns =
        (await getColumnsByTableName(table.tableName).catch(() => [])) || [];
      map[table.tableName] = {
        tableName: table.tableName,
        tableAlias: table.tableNameAlias,
        columns: joinColumns.map((c: any) => ({
          columnName: c.columnName,
          columnComment: c.columnComment,
        })),
      };
    }
    selectedTableMap.value = map;
    columnMeta.value = Object.fromEntries(
      columns.map((c: any) => [c.columnName, c.columnComment || c.columnName]),
    );
    await formApi.updateSchema([
      {
        componentProps: {
          allowClear: true,
          mode: 'multiple',
          options: columns.map((c: any) => ({
            label: `${c.columnComment}(${c.columnName})`,
            value: c.columnName,
          })),
          placeholder: '请选择列',
        },
        fieldName: 'columns',
      },
    ]);
    for (const ref of [
      joinConfigRef,
      columnConfigRef,
      whereConfigRef,
      staticWhereConfigRef,
      orderConfigRef,
    ]) {
      ref.value?.loadBaseData(map);
    }
  } finally {
    columnsLoading.value = false;
  }
}

// 任一配置组件变化时同步到表单（触发点，实际数据在提交时从各组件获取）
function syncConfigToForm() {
  // 配置组件已通过 v-model 维护自身数据，提交时统一获取
}

async function collectConfigJson() {
  let whereJson = '[]';
  let orderJson = '[]';
  try {
    const [where, hidden, order] = await Promise.all([
      whereConfigRef.value?.genViewWhereJson(),
      staticWhereConfigRef.value?.genViewWhereJson(),
      orderConfigRef.value?.genViewOrderJson(),
    ]);
    const joinWhere = JSON.parse(where || '[]');
    const staticWhere = JSON.parse(hidden || '[]');
    whereJson = JSON.stringify([...joinWhere, ...staticWhere]);
    orderJson = order || '[]';
  } catch (e) {
    console.error(e);
    throw e;
  }
  return { whereJson, orderJson };
}

async function fillForm(detail: Record<string, any>) {
  let mainTable = '';
  let selectedColumns: string[] = [];
  try {
    const tables = JSON.parse(detail.tableJson || '[]');
    const main = tables.find((item: any) => item.isMainTable) || tables[0];
    mainTable = main?.tableName || '';
    currentAlias.value = main?.tableNameAlias || undefined;
    // 保留原有明细表的 join 描述，避免编辑时丢失
    currentTables.value = tables;
  } catch {
    /* ignore */
  }
  try {
    const columns = JSON.parse(detail.columnJson || '[]');
    selectedColumns = columns.map((item: any) => item.dataIndex);
    const meta: Record<string, string> = {};
    columns.forEach((item: any) => {
      if (item.dataIndex) {
        meta[item.dataIndex] = item.title || item.dataIndex;
      }
    });
    columnMeta.value = meta;
  } catch {
    /* ignore */
  }

  await formApi.setValues({
    categoryCode: detail.categoryCode || '',
    columns: selectedColumns,
    id: detail.id,
    mainTable,
    name: detail.name,
    orderNo: detail.orderNo ?? 0,
  });
  await handleMainTableChange(mainTable);
  // 回填各配置组件
  for (const ref of [
    joinConfigRef,
    columnConfigRef,
    whereConfigRef,
    staticWhereConfigRef,
    orderConfigRef,
  ]) {
    ref.value?.loadData(detail);
  }
}

const currentTables = ref<any[]>([]);

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  const values = (await formApi.getValues()) as Record<string, any>;
  if (!values.mainTable) {
    message.warning('请选择主表');
    return;
  }

  const alias = currentAlias.value || genAlias();
  const selectedColumns: string[] = values.columns || [];

  // 从各配置组件收集 JSON
  const { whereJson, orderJson } = await collectConfigJson();

  // 关联表配置（由 JoinConfig 组件生成）
  let joinTables: any[] = [];
  try {
    joinTables = (await joinConfigRef.value?.genViewJoinsJson()) || [];
  } catch (e) {
    console.error(e);
    message.error('关联表配置校验失败');
    return;
  }

  // 主表信息 + 关联表
  const tableJson = JSON.stringify([
    {
      isMainTable: true,
      tableName: values.mainTable,
      tableNameAlias: alias,
      tableNameJoin: '',
      tableNameJoinField: '',
    },
    ...joinTables.map((item) => ({ ...item, isMainTable: false })),
  ]);

  // 列配置：优先用 ColumnConfig 组件（若配置了），否则回退到表单多选
  let columnJson: string;
  try {
    const configColumnJson = await columnConfigRef.value?.genViewColumnsJson();
    columnJson =
      configColumnJson && JSON.parse(configColumnJson).length > 0
        ? configColumnJson
        : JSON.stringify(
            selectedColumns.map((columnName, index) => ({
              align: 'left',
              dataIndex: columnName,
              orderNo: index + 1,
              resizable: true,
              tableNameAlias: alias,
              title: columnMeta.value[columnName] || columnName,
              width: 151,
            })),
          );
  } catch (e) {
    console.error(e);
    message.error('查询列配置校验失败');
    return;
  }

  modalApi.setState({ confirmLoading: true });
  try {
    const result = await saveFormInfoSql({
      categoryCode: values.categoryCode || '',
      columnJson,
      id: currentId.value,
      name: values.name,
      orderJson,
      orderNo: values.orderNo ?? 0,
      status: 1,
      tableJson,
      whereJson,
    });
    if (result?.success === false) {
      message.error(result?.msg || '保存失败');
      return;
    }
    message.success('保存成功');
    modalApi.close();
    emit('success');
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
