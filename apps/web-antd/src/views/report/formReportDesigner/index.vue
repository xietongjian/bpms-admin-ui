<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { ColPage } from '@vben/common-ui';

import { Button, message, Space, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteReportById,
  getReportDesignerPagerModel,
  updateReportStatus,
} from '#/api/report/formReportDesigner';
import { PerEnum } from '#/enums/perEnum';
import FlowCategoryTree from '#/views/components/leftTree/FlowCategoryTree.vue';

import { baseColumns, searchFormSchema } from './formReport.data';
import FormReportDesignerModal from './FormReportDesignerModal.vue';
import FormReportPreviewDrawer from './FormReportPreviewDrawer.vue';

defineOptions({ name: 'FormReportDesigner' });

const PerPrefix = 'FormReport:';
const designerModalRef = ref();
const previewDrawerRef = ref();
const currentCategory = ref<Recordable<any>>({});

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 60 },
  resetButtonOptions: { show: false },
  schema: searchFormSchema,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2',
  actionLayout: 'inline',
  actionPosition: 'left',
};

const gridOptions: VxeGridProps = {
  columns: baseColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: true,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getReportDesignerPagerModel({
          query: { pageNum: page.currentPage, pageSize: page.pageSize },
          entity: {
            ...formValues,
            categoryCode:
              currentCategory.value?.code ?? formValues?.categoryCode ?? '',
          },
        });
      },
    },
  },
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

function parseTables(tableJson: string) {
  try {
    return JSON.parse(tableJson || '[]');
  } catch {
    return [];
  }
}

function handleCategorySelect(node: Recordable<any>) {
  currentCategory.value = node || {};
  gridApi.query();
}

function handleCreate() {
  designerModalRef.value.setData({
    record: { categoryCode: currentCategory.value?.code || '' },
    isUpdate: false,
  });
  designerModalRef.value.open();
  designerModalRef.value.setState({ title: '新增报表配置' });
}

function handleEdit(row: Recordable<any>) {
  designerModalRef.value.setData({ id: row.id, record: row, isUpdate: true });
  designerModalRef.value.open();
  designerModalRef.value.setState({ title: '编辑报表配置' });
}

function handlePreview(row: Recordable<any>) {
  previewDrawerRef.value.setData({ record: row });
  previewDrawerRef.value.open();
}

async function handleUpdateStatus(row: Recordable<any>) {
  const nextStatus = row.status === 1 ? 0 : 1;
  const { success, msg } = await updateReportStatus({
    id: row.id,
    status: nextStatus,
  });
  if (success === false) {
    message.error(msg || '操作失败');
  } else {
    message.success(msg || '操作成功');
    await gridApi.reload();
  }
}

async function handleDelete(row: Recordable<any>) {
  const { success, msg } = await deleteReportById({ id: row.id });
  if (success === false) {
    message.error(msg || '删除失败');
  } else {
    message.success(msg || '删除成功');
    await gridApi.reload();
  }
}

function createActions(row: Recordable<any>) {
  return [
    {
      icon: 'clarity:note-edit-line',
      tooltip: '编辑',
      onClick: () => handleEdit(row),
    },
    {
      icon: 'ant-design:ordered-list-outlined',
      tooltip: '查看数据',
      onClick: () => handlePreview(row),
    },
    {
      icon:
        row.status === 1
          ? 'ant-design:stop-outline'
          : 'ant-design:play-circle-outline',
      danger: row.status === 1,
      tooltip: row.status === 1 ? '停用' : '启用',
      popConfirm: {
        title: `确定要${row.status === 1 ? '停用' : '启用'}吗？`,
        confirm: () => handleUpdateStatus(row),
      },
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      danger: true,
      icon: 'ant-design:delete-outlined',
      tooltip: '删除',
      popConfirm: {
        title: '是否确认删除该报表？',
        confirm: () => handleDelete(row),
      },
    },
  ];
}

function handleSuccess() {
  gridApi.reload();
}
</script>

<template>
  <ColPage
    :left-max-width="40"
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
        <FlowCategoryTree @select="handleCategorySelect" />
      </div>
    </template>
    <Grid table-title="表单报表设计">
      <template #toolbar-tools>
        <Button type="primary" @click="handleCreate">新增</Button>
      </template>
      <template #tableJson="{ row }">
        <Space wrap>
          <Tag
            v-for="(table, index) in parseTables(row.tableJson)"
            :key="index"
            :color="table.isMainTable ? 'green' : 'default'"
          >
            {{ table.tableName }}
          </Tag>
        </Space>
      </template>
      <template #status="{ row }">
        <Tag :color="row.status === 1 ? 'green' : 'red'">
          {{ row.status === 1 ? '启用' : '停用' }}
        </Tag>
      </template>
      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
    </Grid>
    <FormReportDesignerModal ref="designerModalRef" @success="handleSuccess" />
    <FormReportPreviewDrawer ref="previewDrawerRef" />
  </ColPage>
</template>
