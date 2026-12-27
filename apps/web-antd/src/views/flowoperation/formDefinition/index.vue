<script lang="ts" setup>
import type { ActionItem, VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { reactive, ref, watch } from 'vue';

import { ColPage } from '@vben/common-ui';

import { Segmented, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  pageList as bizPageList,
  getBizFormInfoDefPagerModel,
} from '#/api/form/bizForm';
import { getFormInfoDefPagerModel, pageList } from '#/api/form/customForm';
import FormPreviewModal from '#/views/components/form/formMaking/FormPreviewModal.vue';
import FlowCategoryTree from '#/views/components/leftTree/FlowCategoryTree.vue';
import { BpmnPreviewModal } from '#/views/components/preview';

import FormInfoDefDesignerModal from './FormInfoDefDesignerModal.vue';
import {
  getStatusColor,
  getStatusName,
  columns as mainColumns,
  searchFormSchema,
  subColumns,
} from './modelInfo.data';

const formInfoType = ref<string>('customDef');

const typeOptions = [
  { label: '自定义表单', value: 'customDef' },
  { label: '业务表单', value: 'bizDef' },
];

const flowCategoryTreeRef = ref();
const bpmnPreviewModalRef = ref();
const formInfoDefDesignerModalRef = ref();
const formPreviewModalRef = ref();

const currentCategory = ref<Record<string, any>>({});

const expandData = reactive<Recordable<any>>({});
const loading = reactive<Recordable<any>>({});

// 主表格操作按钮
function buildMainActions(row: Record<string, any>): ActionItem[] {
  return [
    {
      tooltip: '流程图预览',
      icon: 'ant-design:partition-outlined',
      onClick: () => handleBpmnPreview(row),
    },
  ];
}

// 子表格操作按钮
function buildSubActions(
  subRecord: Record<string, any>,
  _parentRow: Record<string, any>,
): ActionItem[] {
  return [
    {
      tooltip: '编辑表单',
      icon: 'ant-design:edit-outlined',
      onClick: () => handleEditForm(subRecord),
    },
    {
      tooltip: '表单预览',
      icon: 'ant-design:eye-outlined',
      onClick: () => handleSubFormPreview(subRecord),
    },
  ];
}

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 80 },
  schema: searchFormSchema,
};

// 加载子表数据
const loadSubData = async (
  row: Recordable<any>,
  currentPage: number,
  pageSize: number,
) => {
  loading[row.id] = true;
  try {
    const params = {
      query: { pageNum: currentPage, pageSize },
      entity: { code: row.modelKey },
    };
    const res =
      formInfoType.value === 'customDef'
        ? await getFormInfoDefPagerModel(params)
        : await getBizFormInfoDefPagerModel(params);
    expandData[row.id] = {
      list: res?.rows || res?.data || [],
      currentPage,
      pageSize,
      total: res?.total || 0,
      loaded: true,
    };
  } catch (error) {
    console.error(error);
  } finally {
    loading[row.id] = false;
  }
};

// 子表分页切换
const handlePageChange = (
  row: Recordable<any>,
  currentPage: number,
  pageSize: number,
) => {
  loadSubData(row, currentPage, pageSize);
};

function createSubGridEvents(row: Recordable<any>): VxeGridListeners {
  return {
    pageChange: ({ currentPage, pageSize }) => {
      handlePageChange(row, currentPage, pageSize);
    },
  };
}

const gridOptions: VxeGridProps = {
  columns: mainColumns,
  height: 'auto',
  expandConfig: {
    trigger: 'row',
    lazy: true,
    loadMethod: ({ row }: any) => {
      return loadSubData(row, 1, 10);
    },
  },
  proxyConfig: {
    ajax: {
      query: async ({ page }: any, formValues: any) => {
        const params = {
          query: { pageNum: page.currentPage, pageSize: page.pageSize },
          entity: {
            ...formValues,
            modelType: 0,
            categoryCode: currentCategory.value?.code || '',
          },
        };

        return formInfoType.value === 'customDef'
          ? await pageList(params)
          : await bizPageList(params);
      },
    },
  },
  toolbarConfig: {
    refresh: true,
  },
  rowConfig: {
    keyField: 'id',
  },
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

const subGridOptions: VxeGridProps = {
  columns: subColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  border: false,
  keepSource: true,
  autoResize: false,
  stripe: true,
  round: false,
  proxyConfig: {
    enabled: false,
  },
};

const createSubGridOptions = (row: Recordable<any>) => {
  return {
    columns: subColumns,
    columnConfig: { resizable: true },
    maxHeight: 350,
    loading: loading[row.id],
    data: expandData[row.id]?.list || [],
    toolbarConfig: { enabled: false },
    pagerConfig: {
      currentPage: expandData[row.id]?.currentPage || 1,
      pageSize: expandData[row.id]?.pageSize || 10,
      total: expandData[row.id]?.total || 0,
      align: 'center',
    },
  };
};

const [SubBasicTable, subTableApi] = useVbenVxeGrid({
  gridOptions: subGridOptions,
});

const gridRef = ref(gridApi);

function clearExpandState() {
  Object.keys(expandData).forEach((key) =>
    Reflect.deleteProperty(expandData, key),
  );
  Object.keys(loading).forEach((key) => Reflect.deleteProperty(loading, key));
}

// 切换形式类型时清除数据并重新加载
watch(formInfoType, () => {
  clearExpandState();
  gridApi.reload();
});

function handleCategorySelect(node: Record<string, any>) {
  currentCategory.value = node;
  clearExpandState();
  gridApi.reload();
}

// 流程图预览
function handleBpmnPreview(record: Record<string, any>) {
  bpmnPreviewModalRef.value.setData({ modelKey: record.modelKey });
  bpmnPreviewModalRef.value.open();
  bpmnPreviewModalRef.value.setState({ title: `流程预览 - ${record.name}` });
}

// 编辑表单（子表格）
function handleEditForm(subRecord: Record<string, any>) {
  formInfoDefDesignerModalRef.value.setData({
    id: subRecord.id,
    modelKey: subRecord.modelKey || subRecord.code,
    name: subRecord.name,
    version: subRecord.version,
    formStatus: subRecord.formStatus,
    categoryCode: subRecord.categoryCode || currentCategory.value?.code,
  });
  formInfoDefDesignerModalRef.value.open();
  formInfoDefDesignerModalRef.value.setState({
    title: `编辑表单 - ${subRecord.name}`,
  });
}

// 表单预览（子表格 - 使用子记录的 formJson）
function handleSubFormPreview(subRecord: Record<string, any>) {
  const formJson = JSON.parse(subRecord.formJson);
  formPreviewModalRef.value.setData({ formJson });
  formPreviewModalRef.value.open();
  formPreviewModalRef.value.setState({ title: `预览 - ${subRecord.name}` });
}
</script>

<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="15"
    :split-handle="true"
    :split-line="true"
    :resizable="true"
    :left-collapsible="true"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <div class="h-full bg-card">
        <FlowCategoryTree
          ref="flowCategoryTreeRef"
          @select="handleCategorySelect"
        />
      </div>
    </template>
    <Grid ref="gridRef">
      <template #toolbar-actions>
        <Segmented v-model:value="formInfoType" :options="typeOptions" />
      </template>
      <template #name="{ row }">
        {{ row.name }}
      </template>
      <template #statusName="{ row }">
        <Tag :color="getStatusColor(row.status ?? row.formStatus)">
          {{ row.statusName || getStatusName(row.status ?? row.formStatus) }}
        </Tag>
      </template>
      <template #action="{ row }">
        <div @click.stop>
          <VbenTableAction align="center" :actions="buildMainActions(row)" />
        </div>
      </template>
      <template #expandContent="{ row }">
        <SubBasicTable
          :grid-options="createSubGridOptions(row)"
          :grid-events="createSubGridEvents(row)"
        >
          <template #statusName="{ row: subRow }">
            <Tag :color="getStatusColor(subRow.formStatus)">
              {{ getStatusName(subRow.formStatus) }}
            </Tag>
          </template>
          <template #action="{ row: subRow }">
            <VbenTableAction
              align="center"
              :actions="buildSubActions(subRow, row)"
            />
          </template>
        </SubBasicTable>
      </template>
    </Grid>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <FormInfoDefDesignerModal
      ref="formInfoDefDesignerModalRef"
      :form-info-type="formInfoType"
    />
    <FormPreviewModal ref="formPreviewModalRef" />
  </ColPage>
</template>
