<template>
  <Page auto-content-height>
    <Grid table-title="表单报表设计">
      <template #toolbar-tools>
        <Button type="primary" @click="handleCreate">新增</Button>
      </template>
      <template #tableJson="{ row }">
        <Space wrap>
          <Tag v-for="(table, index) in parseTables(row.tableJson)" :key="index" :color="table.isMainTable ? 'green' : 'default'">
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
        <TableAction :actions="createActions(row)" />
      </template>
    </Grid>
    <FormReportDesignerModal ref="designerModalRef" @success="handleSuccess" />
    <FormReportPreviewModal ref="previewModalRef" />
  </Page>
</template>

<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import type { VbenFormProps } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Space, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getReportDesignerPagerModel,
  updateReportStatus,
} from '#/api/report/formReportDesigner';
import { TableAction } from '#/components/table-action';

import FormReportDesignerModal from './FormReportDesignerModal.vue';
import FormReportPreviewModal from './FormReportPreviewModal.vue';

const designerModalRef = ref<any>();
const previewModalRef = ref<any>();

const formOptions: VbenFormProps = {
  actionLayout: 'inline',
  actionPosition: 'left',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  commonConfig: { labelWidth: 60 },
  resetButtonOptions: { show: false },
  schema: [
    {
      component: 'Input',
      componentProps: { allowClear: true, placeholder: '请输入报表名称' },
      fieldName: 'keyword',
      label: '关键字',
    },
  ],
  showCollapseButton: false,
  submitOnEnter: true,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
};

const gridOptions: VxeGridProps = {
  border: false,
  columnConfig: { resizable: true },
  columns: [
    { type: 'seq', title: '序号', width: 60, align: 'center' },
    { field: 'name', title: '报表名称', minWidth: 220, align: 'left' },
    { field: 'tableJson', title: '数据表', minWidth: 220, slots: { default: 'tableJson' } },
    { field: 'status', title: '状态', width: 90, slots: { default: 'status' } },
    { field: 'orderNo', title: '排序', width: 80, align: 'right' },
    { field: 'creator', title: '创建人', width: 110, align: 'left' },
    { field: 'createTime', title: '创建时间', width: 170, align: 'center' },
    { field: 'action', title: '操作', width: 170, fixed: 'right', slots: { default: 'action' } },
  ],
  height: 'auto',
  keepSource: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getReportDesignerPagerModel({
          ...(formValues || {}),
          pageNum: page.currentPage,
          pageSize: page.pageSize,
        });
      },
    },
  },
  stripe: true,
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

function parseTables(tableJson: string) {
  try {
    return JSON.parse(tableJson || '[]');
  } catch {
    return [];
  }
}

function createActions(row: Recordable<any>) {
  return [
    { icon: 'clarity:note-edit-line', onClick: () => handleEdit(row), tooltip: '编辑' },
    { icon: 'ant-design:eye-outlined', onClick: () => handlePreview(row), tooltip: '预览' },
    {
      icon: row.status === 1 ? 'ant-design:pause-circle-outlined' : 'ant-design:play-circle-outlined',
      onClick: () => handleToggleStatus(row),
      tooltip: row.status === 1 ? '停用' : '启用',
    },
    {
      color: 'error',
      icon: 'ant-design:delete-outlined',
      popConfirm: {
        confirm: () => handleDelete(row),
        title: '是否确认删除该报表？',
      },
      tooltip: '删除',
    },
  ];
}

function handleCreate() {
  designerModalRef.value.setData({ isUpdate: false });
  designerModalRef.value.open();
}

function handleEdit(row: Recordable<any>) {
  designerModalRef.value.setData({ id: row.id, isUpdate: true, record: row });
  designerModalRef.value.open();
}

function handlePreview(row: Recordable<any>) {
  previewModalRef.value.setData({ record: row });
  previewModalRef.value.open();
}

async function handleToggleStatus(row: Recordable<any>) {
  await updateReportStatus({ id: row.id, status: row.status === 1 ? 0 : 1 });
  gridApi.reload();
}

async function handleDelete(row: Recordable<any>) {
  await updateReportStatus({ id: row.id, delFlag: 0 });
  gridApi.reload();
}

function handleSuccess() {
  gridApi.reload();
}
</script>
