<template>
  <Page auto-content-height>
    <Grid table-title="智能审批配置">
      <template #toolbar-tools>
        <Button type="primary" @click="handleCreate"> 新增 </Button>
      </template>

      <template #persons="{ row }">
        <Space wrap>
          <Tag
            v-for="person in (row.persons || []).slice(0, 3)"
            :key="person.id || person.code"
          >
            {{ person.name }}
          </Tag>
          <Popover v-if="(row.persons || []).length > 3" placement="left">
            <template #content>
              <div class="max-h-[300px] w-[500px] overflow-y-auto">
                <Space wrap>
                  <Tag
                    v-for="person in row.persons"
                    :key="person.id || person.code"
                  >
                    {{ person.name }}
                  </Tag>
                </Space>
              </div>
            </template>
            <Tag color="warning">+{{ row.persons.length - 3 }}</Tag>
          </Popover>
          <span v-if="!(row.persons || []).length">-</span>
        </Space>
      </template>

      <template #groups="{ row }">
        <Space wrap>
          <Tag v-for="group in (row.groups || []).slice(0, 3)" :key="group.id">
            {{ group.name }}
          </Tag>
          <Popover v-if="(row.groups || []).length > 3" placement="left">
            <template #content>
              <div class="max-h-[300px] w-[500px] overflow-y-auto">
                <Space wrap>
                  <Tag v-for="group in row.groups" :key="group.id">
                    {{ group.name }}
                  </Tag>
                </Space>
              </div>
            </template>
            <Tag color="warning">+{{ row.groups.length - 3 }}</Tag>
          </Popover>
          <span v-if="!(row.groups || []).length">-</span>
        </Space>
      </template>

      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
    </Grid>
    <SmartApproveConfigModal ref="modalRef" @success="handleSuccess" />
  </Page>
</template>

<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import type { VbenFormProps } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Popover, Space, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deletePersonModelApplyByModelKey,
  getPersonModelApplyPage,
} from '#/api/flow/personModelApply';

import SmartApproveConfigModal from './SmartApproveConfigModal.vue';
import { columns, searchFormSchema } from './smartApproveConfig.data';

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
        return await getPersonModelApplyPage({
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

function createActions(row: Recordable<any>) {
  return [
    {
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, row),
      tooltip: '编辑',
    },
    {
      color: 'error',
      icon: 'ant-design:delete-outlined',
      popConfirm: {
        confirm: handleDelete.bind(null, row),
        title: '是否确认删除该模板的全部智能审批配置？',
      },
      tooltip: '删除',
    },
  ];
}

function handleCreate() {
  modalRef.value.setData({ isUpdate: false, record: {} });
  modalRef.value.open();
}

function handleEdit(row: Recordable<any>) {
  modalRef.value.setData({ isUpdate: true, record: row });
  modalRef.value.open();
}

async function handleDelete(row: Recordable<any>) {
  await deletePersonModelApplyByModelKey(row.modelKey);
  gridApi.reload();
}

function handleSuccess() {
  gridApi.reload();
}
</script>
