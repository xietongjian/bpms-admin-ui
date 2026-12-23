<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { CopyOutlined } from '@ant-design/icons-vue';
import { useClipboard } from '@vueuse/core';
import { Button, message, Modal, Tag, Tooltip } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { deleteByIds, getLoginLogListByPage } from '#/api/privilege/loginLog';
import { PerEnum } from '#/enums/perEnum';
import { formatToDateTime } from '#/utils/dateUtil';

import {
  columns,
  operationTypeOptions,
  searchFormSchema,
} from './loginLog.data';
import LoginLogDetailModal from './LoginLogDetailModal.vue';
import LoginLogModal from './LoginLogModal.vue';

const [modal, contextHolder] = Modal.useModal();
const { copy } = useClipboard({ legacy: true });

const loginLogModalRef = ref();
const detailModalRef = ref();
const PerPrefix = 'LoginLog:';

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  // 大屏一行显示3个，中屏一行显示2个，小屏一行显示1个
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: false,
  },
  fieldMappingTime: [
    ['dateRange', ['startTimeStr', 'endTimeStr'], 'YYYY-MM-DD'],
  ],
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'ip',
  },
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return getLoginLogListByPage({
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

async function handleDelete(record: Recordable<any>) {
  const { success, msg } = await deleteByIds([record.id]);
  if (success) {
    message.success(msg);
    tableApi.reload();
  } else {
    message.error(msg);
  }
}

function handleDeleteAll() {
  const selectedRows = tableApi.grid.getCheckboxRecords();
  if (selectedRows && selectedRows.length <= 0) {
    message.warn('请选择行！');
    return;
  }
  modal.confirm({
    iconType: 'warning',
    title: '提示',
    content: '确定要删除所选行吗？',
    okButtonProps: {
      danger: true,
    },
    onOk: async () => {
      const ids = selectedRows.map((item) => item.id);
      const { success, msg } = await deleteByIds(ids);
      if (success) {
        message.success(msg);
        tableApi.reload();
      } else {
        message.error(msg);
      }
    },
  });
}

function handleDetail(record: Recordable<any>) {
  detailModalRef.value.setData({ record });
  detailModalRef.value.setState({ title: '详情' });
  detailModalRef.value.open();
}

async function handleCopyParams(text: string) {
  if (!text) return;
  await copy(text);
  message.success('已复制');
}

function createActions(row: Recordable<any>): any[] {
  return [
    {
      tooltip: '详情',
      icon: 'ant-design:eye-outlined',
      onClick: handleDetail.bind(null, row),
    },
    {
      tooltip: '删除',
      auth: [PerPrefix + PerEnum.DELETE],
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: '是否确认删除',
        confirm: handleDelete.bind(null, row),
      },
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="登录日志列表">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.DELETE"
          type="primary"
          danger
          @click="handleDeleteAll"
        >
          删除
        </Button>
      </template>
      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
      <template #operationType="{ row }">
        <Tag
          v-if="
            operationTypeOptions.find(
              (item) => item.value === row.operationType,
            )
          "
          :color="
            operationTypeOptions.find(
              (item) => item.value === row.operationType,
            )?.color
          "
        >
          {{
            operationTypeOptions.find(
              (item) => item.value === row.operationType,
            )?.label
          }}
        </Tag>
        <span v-else>{{ row.operationType || '-' }}</span>
      </template>
      <template #operationParams="{ row }">
        <div v-if="row.operationParams" class="flex items-center gap-1">
          <span class="min-w-0 truncate" :title="row.operationParams">
            {{ row.operationParams }}
          </span>
          <Tooltip title="复制">
            <CopyOutlined
              class="shrink-0 cursor-pointer text-primary"
              @click="handleCopyParams(row.operationParams)"
            />
          </Tooltip>
        </div>
        <span v-else>-</span>
      </template>
      <template #operationTime="{ row }">
        {{ formatToDateTime(row.operationTime) }}
      </template>
    </BasicTable>
    <LoginLogModal ref="loginLogModalRef" />
    <LoginLogDetailModal ref="detailModalRef" />
    <contextHolder />
  </Page>
</template>
