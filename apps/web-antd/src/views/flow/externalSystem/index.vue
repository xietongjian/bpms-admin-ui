<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteExternalSystemById,
  pagerExternalSystem,
  saveOrUpdateExternalSystem,
} from '#/api/flow/externalSystem';
import { PerEnum } from '#/enums/perEnum';

import {
  externalSystemColumns,
  externalSystemFormSchema,
  searchFormSchema,
} from './externalSystem.data';

const PerPrefix = 'externalSystem:';

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 60 },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2',
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  columns: externalSystemColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await pagerExternalSystem({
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

const [BasicTable, { reload }] = useVbenVxeGrid({ formOptions, gridOptions });

const [Form, formApi] = useVbenForm({
  commonConfig: { labelWidth: 100 },
  schema: externalSystemFormSchema,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

const [Modal, modalApi] = useVbenModal({
  showCancelButton: true,
  showConfirmButton: true,
  confirmText: '确定',
  onOpenChange: async (isOpen) => {
    if (isOpen) {
      const data = modalApi.getData() as
        | undefined
        | { isUpdate: boolean; record: any };
      await formApi.resetForm();
      await formApi.setValues(data?.record || {});
    }
  },
  onConfirm: async () => {
    const { valid } = await formApi.validate();
    if (!valid) return;
    const values = await formApi.getValues();
    modalApi.setState({ confirmLoading: true });
    try {
      const { success, msg } = await saveOrUpdateExternalSystem(values);
      if (success) {
        message.success(msg);
        modalApi.close();
        await reload();
      } else {
        message.error(msg);
      }
    } finally {
      modalApi.setState({ confirmLoading: false });
    }
  },
});

function handleCreate() {
  modalApi.setData({ isUpdate: false, record: {} });
  modalApi.setState({ title: '新增外部系统' });
  modalApi.open();
}

function handleEdit(record: any) {
  modalApi.setData({ isUpdate: true, record });
  modalApi.setState({ title: '编辑外部系统' });
  modalApi.open();
}

async function handleDelete(record: any) {
  await deleteExternalSystemById(record.id);
  await reload();
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="外部系统列表" @create="handleCreate">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
        >
          新增
        </Button>
      </template>
      <template #action="{ row }">
        <div @click.stop>
          <VbenTableAction
            :actions="[
              {
                auth: PerPrefix + PerEnum.UPDATE,
                tooltip: '修改',
                icon: 'clarity:note-edit-line',
                onClick: () => handleEdit(row),
              },
              {
                auth: PerPrefix + PerEnum.DELETE,
                tooltip: '删除',
                icon: 'ant-design:delete-outlined',
                danger: true,
                popConfirm: {
                  title: '是否确认删除',
                  okText: '删除',
                  confirm: () => handleDelete(row),
                },
              },
            ]"
          />
        </div>
      </template>
    </BasicTable>
    <Modal>
      <Form />
    </Modal>
  </Page>
</template>
