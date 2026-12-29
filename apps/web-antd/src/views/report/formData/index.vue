<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  exportExcelByCode,
  getCustomColumnsByFormCode,
  getPagerModelCustomData,
} from '#/api/report/formCount';
import { useLoading } from '#/hooks/useLoading';
import { downloadBlob } from '#/utils/file/download';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';
import LaunchModal from '#/views/process/actions/LaunchModal.vue';

import { baseColumns, searchFormSchema } from './formCount.data';

const route = useRoute();

const bpmnPreviewModalRef = ref<any>();
const processFormPreviewDrawerRef = ref<any>();
const launchModalRef = ref<any>();

const formCode = ref('');

const [openFullLoading, closeFullLoading] = useLoading({ tip: '下载中...' });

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
  columns: baseColumns,
  height: 'auto',
  keepSource: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getPagerModelCustomData({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: {
            ...formValues,
            code: formCode.value,
          },
        });
      },
    },
  },
  round: false,
  stripe: true,
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

function createActions(record: Recordable<any>) {
  return [
    {
      icon: 'ant-design:pic-right-outlined',
      onClick: handleViewForm.bind(null, record),
      tooltip: '查看表单',
    },
    {
      icon: 'ant-design:partition-outlined',
      onClick: handlePreview.bind(null, record),
      tooltip: '流程图预览',
    },
  ];
}

function handleViewForm(record: Recordable<any>) {
  record.procInstId = record.proc_inst_id;
  record.businessKey = record.code;
  record.modelKey = record.model_key;
  record.viewFormTitle = record.title;
  processFormPreviewDrawerRef.value.setData(record).open();
}

function handlePreview(record: Recordable<any>) {
  bpmnPreviewModalRef.value.setData({
    modelKey: record.model_key,
    procInstId: record.proc_inst_id,
  });
  bpmnPreviewModalRef.value.open();
}

function handleLaunch() {
  if (!formCode.value) {
    message.warning('表单标识不能为空！');
    return;
  }
  launchModalRef.value.setData({
    modelKey: formCode.value,
    viewType: 'launch',
  });
  launchModalRef.value.open();
}

async function handleExport() {
  openFullLoading();
  try {
    const values = (await gridApi.formApi.getValues()) as Recordable<any>;
    values.code = formCode.value;
    const res = await exportExcelByCode(values);
    downloadBlob(res, '流程表单统计.xlsx');
  } finally {
    setTimeout(() => {
      closeFullLoading();
    }, 500);
  }
}

function handleSuccess() {
  gridApi.reload();
}

async function loadColumns() {
  if (!formCode.value) {
    return;
  }
  openFullLoading();
  try {
    const res = await getCustomColumnsByFormCode({ formCode: formCode.value });
    const columns = (res || []).map((item: any) => {
      return {
        align: 'left',
        field: item.column_name,
        minWidth: 200,
        resizable: true,
        title: item.column_comment,
        width: 200,
      };
    });
    columns.push({
      field: 'action',
      fixed: 'right',
      slots: { default: 'action' },
      title: '操作',
      width: 120,
    });
    await gridApi.grid.reloadColumn(columns);
  } finally {
    closeFullLoading();
  }
  gridApi.reload();
}

onMounted(() => {
  const path = route.path;
  formCode.value = path.slice(path.lastIndexOf('/') + 1);
  loadColumns();
});
</script>

<template>
  <Page auto-content-height>
    <Grid>
      <template #toolbar-tools>
        <Button type="primary" @click="handleLaunch"> 发起表单 </Button>
        <Button @click="handleExport"> 导出Excel </Button>
      </template>

      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
    </Grid>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <ProcessFormPreviewDrawer ref="processFormPreviewDrawerRef" />
    <LaunchModal ref="launchModalRef" @success="handleSuccess" />
  </Page>
</template>
