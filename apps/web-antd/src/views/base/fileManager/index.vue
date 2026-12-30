<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { createVNode, nextTick, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import { Button, message, Modal, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  batchDeleteFileByIdList,
  deleteFileById,
  getFlowFileList,
} from '#/api/base/fileManager';
import { downloadFile } from '#/api/sys/download';
import { PerEnum } from '#/enums/perEnum';
import { COS_PREVIEW_SUPPORTED_FORMATS } from '#/utils';
import FilePreviewDrawer from '#/views/components/common/widgets/fileViewer/FilePreviewDrawer.vue';

import { columns, searchFormSchema } from './fileManager.data';

const PerPrefix = 'FileManager:';

// 选中的 key
const selectedRowKeys = ref<string[]>([]);
const selectedRows = ref<Recordable<any>[]>([]);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 90,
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
  checkboxConfig: {
    highlight: true,
  },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        // 重新查询时清空跨页/跨筛选残留的勾选项，避免误删
        selectedRowKeys.value = [];
        selectedRows.value = [];
        nextTick(() => tableApi.grid?.clearCheckboxRow?.());
        const { uploadTime, ...restParams } = formValues || {};
        const entity: Recordable<any> = { ...restParams };
        if (Array.isArray(uploadTime) && uploadTime.length === 2) {
          entity.startTime = uploadTime[0];
          entity.endTime = uploadTime[1];
        }
        return await getFlowFileList({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity,
        });
      },
    },
  },
};

const gridEvents: VxeGridListeners = {
  checkboxChange: ({ records }) => {
    const list = (records || []).filter(
      (item: any) => item?.id !== undefined && item?.id !== null,
    );
    selectedRows.value = list;
    selectedRowKeys.value = list.map((item: any) => item.id);
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
  gridEvents,
});
const filePreviewDrawerRef = ref();

function handlePreview(record: Recordable<any>) {
  const fileName = record.fileName;
  const filePath = record.filePath;
  const fileType = fileName?.split('.').pop()?.toUpperCase() || '';
  if (!COS_PREVIEW_SUPPORTED_FORMATS.includes(fileType)) {
    message.warning(`不支持预览 ${fileType} 格式的文件`);
    return;
  }
  filePreviewDrawerRef.value?.setData({
    fileName,
    filePath,
    fileType,
    width: '50%',
  });
  filePreviewDrawerRef.value?.open();
}

function handleDownload(record: Recordable<any>) {
  downloadFile({
    path: record.filePath,
    name: record.fileName,
  });
}

async function handleDelete(record: Recordable<any>) {
  if (!record?.id) {
    message.error('文件ID缺失，无法删除');
    return;
  }
  try {
    const result = await deleteFileById({ id: record.id });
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

function handleBatchDelete() {
  const ids = selectedRowKeys.value;
  if (ids.length === 0) {
    message.warning('请选择删除项');
    return;
  }
  Modal.confirm({
    title: '警告！',
    icon: createVNode(ExclamationCircleOutlined),
    content: '确定要删除选中项吗？',
    okText: '确定',
    cancelText: '取消',
    okButtonProps: {
      danger: true,
    },
    onOk() {
      return batchDeleteFileByIdList(ids).then((res: any) => {
        const { success, msg } = res || {};
        if (success === false) {
          message.error(msg);
        } else {
          message.success(msg || '删除成功！');
          selectedRowKeys.value = [];
          selectedRows.value = [];
          tableApi.grid?.clearCheckboxRow?.();
          tableApi.reload();
        }
      });
    },
  });
}

function formatFileSize(size: number): string {
  if (!size) return '-';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function createActions(row: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.QUERY],
      text: '预览',
      icon: 'ant-design:eye-outlined',
      onClick: handlePreview.bind(null, row),
    },
    {
      auth: [PerPrefix + PerEnum.QUERY],
      text: '下载',
      icon: 'ant-design:cloud-download-outlined',
      onClick: handleDownload.bind(null, row),
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      text: '删除',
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
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="文件管理列表">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.DELETE"
          danger
          @click="handleBatchDelete"
        >
          批量删除
        </Button>
      </template>

      <template #fileSize="{ row }">
        {{ formatFileSize(row.fileSize) }}
      </template>

      <template #fileStatus="{ row }">
        <Tag v-if="row.status === 1" color="green"> 正常 </Tag>
        <Tag v-else color="red">删除</Tag>
      </template>

      <template #action="{ row }">
        <VbenTableAction align="center" :actions="createActions(row)" />
      </template>
    </BasicTable>

    <FilePreviewDrawer ref="filePreviewDrawerRef" />
  </Page>
</template>
