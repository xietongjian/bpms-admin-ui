<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteFormComponentInfoById,
  getFormComponentInfoPage,
} from '#/api/ai/formComponentInfo';

import { columns, searchFormSchema } from './formComponentInfo.data';
import FormComponentInfoModal from './FormComponentInfoModal.vue';

const modalRef = ref<any>();

const formOptions: VbenFormProps = {
  actionLayout: 'inline',
  actionPosition: 'left',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  commonConfig: {
    labelWidth: 60,
  },
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
  showCollapseButton: false,
  submitOnEnter: true,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
};

const gridOptions: VxeGridProps = {
  border: false,
  columnConfig: { resizable: true },
  columns,
  height: 'auto',
  keepSource: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getFormComponentInfoPage({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },
  },
  stripe: true,
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

function createActions(record: Recordable<any>) {
  return [
    {
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, record),
      tooltip: '编辑',
    },
    {
      color: 'error',
      icon: 'ant-design:delete-outlined',
      popConfirm: {
        confirm: handleDelete.bind(null, record),
        title: '是否确认删除',
      },
      tooltip: '删除',
    },
  ];
}

function handleCreate() {
  modalRef.value.setData({ isUpdate: false });
  modalRef.value.open();
}

function handleEdit(record: Recordable<any>) {
  modalRef.value.setData({ isUpdate: true, record });
  modalRef.value.open();
}

async function handleDelete(record: Recordable<any>) {
  const { msg, success } = await deleteFormComponentInfoById(record.id);
  if (success) {
    gridApi.reload();
  } else {
    message.error(msg);
  }
}

function handleSuccess() {
  gridApi.reload();
}
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="表单组件类型">
      <template #toolbar-tools>
        <Button type="primary" @click="handleCreate"> 新增 </Button>
      </template>
      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
    </Grid>
    <FormComponentInfoModal ref="modalRef" @success="handleSuccess" />
  </Page>
</template>
