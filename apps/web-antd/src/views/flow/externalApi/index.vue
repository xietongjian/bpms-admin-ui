<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { deleteExternalApi, pagerExternalApi } from '#/api/flow/externalApi';
import { PerEnum } from '#/enums/perEnum';

import ApiInfoDrawer from './ApiInfoDrawer.vue';
import {
  columns,
  EXTERNAL_API_STATUS_MAP,
  searchFormSchema,
} from './externalApi.data';

defineOptions({ name: 'FlowExternalApi' });

const drawerRef = ref<InstanceType<typeof ApiInfoDrawer>>();
const perPrefix = 'externalapi:';

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 60 },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2',
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) =>
        await pagerExternalApi({
          ...formValues,
          pageNum: page.currentPage,
          pageSize: page.pageSize,
        }),
    },
  },
};

const [BasicTable, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

const reloadGrid = () => gridApi.reload();

function createActions(row: Record<string, any>) {
  return [
    {
      auth: [perPrefix + PerEnum.UPDATE],
      tooltip: '编辑',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, row),
    },
    {
      auth: [perPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: '是否确认删除',
        confirm: handleDelete.bind(null, row),
        okText: '删除',
      },
    },
  ];
}

function getStatus(row: Record<string, any>) {
  return row.status === undefined
    ? undefined
    : EXTERNAL_API_STATUS_MAP[row.status];
}

function handleCreate() {
  drawerRef.value?.setData({ isUpdate: false, record: null });
  drawerRef.value?.open();
}

function handleEdit(record: Record<string, any>) {
  drawerRef.value?.setData({ isUpdate: true, record });
  drawerRef.value?.open();
}

async function handleDelete(record: Record<string, any>) {
  const { success, msg } = await deleteExternalApi(record.id);
  if (success) {
    message.success(msg || '删除成功');
    await reloadGrid();
  } else {
    message.error(msg || '删除失败');
  }
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="外部接口管理">
      <template #toolbar-tools>
        <Button
          v-access:code="perPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
        >
          新增
        </Button>
      </template>
      <template #status="{ row }">
        <Tag v-if="getStatus(row)" :color="getStatus(row)?.color">
          {{ getStatus(row)?.text }}
        </Tag>
      </template>
      <template #action="{ row }">
        <div @click.stop>
          <VbenTableAction align="center" :actions="createActions(row)" />
        </div>
      </template>
    </BasicTable>
    <ApiInfoDrawer ref="drawerRef" @success="reloadGrid" />
  </Page>
</template>
