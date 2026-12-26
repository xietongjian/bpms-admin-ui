<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { deleteByIds, getAppListByPage } from '#/api/base/app';
import { PerEnum } from '#/enums/perEnum';
import { listColumns, searchFormSchema } from '#/views/base/app/app.data';

import AppModal from './app-modal.vue';
import AppSecretKeyModal from './app-secret-key-modal.vue';
import CallbackConfigModal from './CallbackConfigModal.vue';

const PerPrefix = 'App:';

const appModalRef = ref();
const appSecretKeyModalRef = ref();
const callbackConfigModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columns: listColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getAppListByPage({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function handleAdd() {
  appModalRef.value.setData({});
  appModalRef.value.open();
  appModalRef.value.setState({
    title: '新建',
  });
}

function handleEdit(record: any) {
  appModalRef.value.setData(record);
  appModalRef.value.open();
  appModalRef.value.setState({
    title: '修改',
  });
}

function handleViewSecretKey(record: any) {
  appSecretKeyModalRef.value.setData(record);
  appSecretKeyModalRef.value.open();
  appSecretKeyModalRef.value.setState({
    title: `修改【${record.name}】的密钥`,
  });
}

function handleEditCallbackConfig(record: any) {
  callbackConfigModalRef.value.setData({ record, isUpdate: true });
  callbackConfigModalRef.value.open();
  callbackConfigModalRef.value.setState({
    title: `配置应用【${record.name}】的回调地址`,
  });
}

async function handleDelete(record: any) {
  try {
    const result = await deleteByIds([record.id]);
    const { success, msg } = result;
    if (success) {
      message.success(msg);
      await tableApi.reload();
    } else {
      message.error(msg);
    }
  } catch (error) {
    message.error(error.message);
  }
}
function createActions(row: Recordable<any>) {
  return [
    {
      key: 'preview',
      // text: '查看密钥',
      auth: [PerPrefix + PerEnum.QUERY],
      tooltip: '查看密钥',
      icon: 'ant-design:key-outlined',
      onClick: handleViewSecretKey.bind(null, row),
    },
    {
      key: 'callback',
      auth: [PerPrefix + PerEnum.QUERY],
      tooltip: '配置回调',
      icon: 'ant-design:api-outlined',
      onClick: handleEditCallbackConfig.bind(null, row),
    },
    {
      key: 'edit',
      tooltip: '编辑',
      icon: 'clarity:note-edit-line',
      auth: [PerPrefix + PerEnum.UPDATE],
      onClick: handleEdit.bind(null, row),
    },
    {
      key: 'delete',
      icon: 'ant-design:delete-outlined',
      danger: true,
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      popConfirm: {
        title: '确定删除吗？',
        confirm: handleDelete.bind(null, row),
        okText: '确定',
        cancelText: '取消',
      },
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="应用列表">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleAdd"
        >
          新建
        </Button>
      </template>

      <template #image="{ row }">
        <IconifyIcon
          :icon="row.image || 'ant-design:ellipsis-outlined'"
          class="size-8 m-auto"
        />
        <!--        <Image :src="row.image" height="30" width="30"/>-->
      </template>

      <template #status="{ row }">
        <Tag v-if="row.status === 1" color="green">启用</Tag>
        <Tag v-else color="red">禁用</Tag>
      </template>

      <template #platformEnabled="{ row }">
        <Tag v-if="row.platformEnabled === 1" color="green">开启</Tag>
        <Tag v-else>关闭</Tag>
      </template>

      <template #action="{ row }">
        <VbenTableAction align="center" :actions="createActions(row)" />
      </template>
    </BasicTable>
    <AppModal ref="appModalRef" @on-success="tableApi.reload()" />
    <AppSecretKeyModal
      ref="appSecretKeyModalRef"
      @on-success="tableApi.reload()"
    />
    <CallbackConfigModal
      ref="callbackConfigModalRef"
      @success="tableApi.reload()"
    />
  </Page>
</template>
