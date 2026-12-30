<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteMotivateInfo,
  getMotivateInfoPage,
} from '#/api/base/motivateInfo';
import { PerEnum } from '#/enums/perEnum';

import { columns, searchFormSchema } from './motivate.data';
import MotivateModal from './MotivateModal.vue';

const PerPrefix = 'MotivateInfo:';

const motivateModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
};

const gridOptions: VxeGridProps = {
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getMotivateInfoPage({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: { ...formValues },
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function handleAdd() {
  motivateModalRef.value.setData({ isUpdate: false });
  motivateModalRef.value.open();
  motivateModalRef.value.setState({
    title: '新增',
  });
}

function handleEdit(record: any) {
  motivateModalRef.value.setData({ record, isUpdate: true });
  motivateModalRef.value.open();
  motivateModalRef.value.setState({
    title: '修改',
  });
}

async function handleDelete(record: Recordable<any>) {
  if (!record?.id) {
    message.error('记录ID缺失，无法删除');
    return;
  }
  try {
    const result = await deleteMotivateInfo({ id: record.id });
    const { success, msg } = result || {};
    if (success === false) {
      message.error(msg || '删除失败');
    } else {
      message.success(msg || '删除成功！');
      await tableApi.reload();
    }
  } catch (error: any) {
    message.error(error?.message || '删除失败');
  }
}

function createActions(row: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '修改',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, row),
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: '是否确认删除',
        confirm: handleDelete.bind(null, row),
        placement: 'left',
        okText: '删除',
      },
    },
  ];
}

function handleSuccess() {
  tableApi.reload();
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="激励信息管理">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleAdd"
        >
          新增
        </Button>
      </template>

      <template #action="{ row }">
        <VbenTableAction align="center" :actions="createActions(row)" />
      </template>
    </BasicTable>
    <MotivateModal ref="motivateModalRef" @on-success="handleSuccess" />
  </Page>
</template>
