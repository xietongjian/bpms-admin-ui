<template>
  <Page auto-content-height>
    <BasicTable table-title="我发起的">
      <template #toolbar-tools>
        <!--        <Button @click="handleExport" type="primary">导出</Button>-->
      </template>
      <template #formName="{ row }">
        <Tooltip placement="top" title="流程图预览">
          <TypographyLink
            @click="
              handleBpmnPreview(row.processDefinitionKey, row.processInstanceId)
            "
          >
            <PartitionOutlined class="mr-2" />
          </TypographyLink>
        </Tooltip>
        <TypographyLink @click="handleViewForm(row)">
          {{ row.formName }}
        </TypographyLink>
      </template>
      <template #processStatus="{ row }">
        <ProcessStatus
          :status="row.processStatus"
          :statusName="row.processStatusName"
        />
      </template>
      <template #currentAssignees="{ row }">
        <template
          v-if="row.currentAssignees && row.currentAssignees.length > 0"
        >
          <template v-if="row.currentAssignees.length > 2">
            <Space>
              <template v-for="item in row.currentAssignees.slice(0, 2)">
                <EmpInfo
                  v-if="item.type === 'user'"
                  :no="item.code"
                  :name="item.name"
                />
                <Popover v-else :title="'角色信息'">
                  <template #content>
                    <div>名称：{{ item.name }}</div>
                    <div>标识：{{ item.code }}</div>
                  </template>
                  {{ item.name }}
                </Popover>
              </template>
              <Popover>
                <template #content>
                  <template
                    v-for="item in row.currentAssignees.slice(
                      2,
                      row.currentAssignees.length,
                    )"
                  >
                    <EmpInfo
                      v-if="item.type === 'user'"
                      :no="item.code"
                      :name="item.name"
                    />
                  </template>
                </template>
                <Badge
                  :count="row.currentAssignees.length - 2"
                  :number-style="{ backgroundColor: '#52c41a' }"
                />
              </Popover>
            </Space>
          </template>
          <template v-else>
            <Space>
              <template v-for="item in row.currentAssignees">
                <EmpInfo
                  v-if="item.type === 'user'"
                  :no="item.code"
                  :name="item.name"
                />
                <Popover v-else :title="'角色信息'">
                  <template #content>
                    <div>名称：{{ item.name }}</div>
                    <div>标识：{{ item.code }}</div>
                  </template>
                  {{ item.name }}
                </Popover>
              </template>
            </Space>
          </template>
        </template>
        <template v-else> - </template>
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'duration'">
          {{ timeDurationFormatter(record.duration) }}
        </template>
      </template>
    </BasicTable>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <!--    <ProcessFormModal
          @register="registerProcessFormModal"
          @visible-change="handleProcessFormVisibleChange"
        />-->
    <ProcessFormPreviewDrawer ref="processFormPreviewDrawerRef" />

    <ExportFormExcelModal ref="exportFormExcelModalRef" @success="handleExportSuccess" />
  </Page>
</template>
<script lang="ts" setup>
import { ref, h } from 'vue';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import type { VxeGridProps } from '#/adapter/vxe-table';
import type { VbenFormProps } from '@vben/common-ui';
import { Page } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import {
  Space,
  Button,
  Badge,
  Popover,
  Tooltip,
  TypographyLink,
  message,
} from 'ant-design-vue';
import { DownloadOutlined, PartitionOutlined } from '@ant-design/icons-vue';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';

import { launchedTableColumns, searchFormSchema } from './data';
import {
  findMyProcessinstancesPagerModel,
  getApps,
} from '#/api/process/process';
import { EmpInfo } from '#/views/components/EmpInfo';
import { timeDurationFormatter } from '#/utils';
// import { useRequest } from '@vben/hooks';
// import {downloadBlob, downloadByOnlineUrl} from "@/utils/file/download";
// import {exportExcel} from "#/api/report/nodeCount";
// import ExportFormExcelModal from "./ExportFormExcelModal.vue";
import ExportFormExcelModal from './ExportFormExcelModal.vue';
import { ProcessStatus } from '#/views/components/common';

/* const [registerBpmnPreviewModal, { openModal: openBpmnPreviewModal, setModalProps: setBpmnPreviewProps }] = useModal();
 const [
   registerExportFormExcelModal,
   {
     closeModal: closeExportFormExcelModal,
     openModal: openExportFormExcelModal,
     setModalProps: setExportFormExcelModalProps,
   },
 ] = useModal();

 const [
   registerProcessFormModal,
   { openModal: openProcessFormModal, setModalProps: setProcessFormModalProps },
 ] = useModal();*/

const bpmnPreviewModalRef = ref(),
  processFormPreviewDrawerRef = ref(),
  exportFormExcelModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  fieldMappingTime: [['dateRange', ['startTime', 'endTime'], 'YYYY-MM-DD']],
  wrapperClass: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  actionWrapperClass: 'pl-2',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: true,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columns: launchedTableColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await findMyProcessinstancesPagerModel({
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

/*useRequest(()=>{
    reload();
    return Promise.resolve({});
  }, {
    refreshOnWindowFocus: true,
  });*/

/*  getApps().then(res=>{
    const {updateSchema} = getForm();
    updateSchema({
      field: 'appSn',
      componentProps: { options: res },
    });
  });*/

function handleExport() {
  exportFormExcelModalRef.value?.setState({
    confirmText: '导出数据',
    width: 900,
  });
  exportFormExcelModalRef.value?.open();
}

function handleExportSuccess({ selectedRows }: { selectedRows: any[] }) {
  // TODO 后端暂未提供按模板导出我发起的流程数据接口，先提示已选数据量
  message.info(`已选择 ${selectedRows?.length ?? 0} 条数据，导出接口待后端提供`);
}

function handleViewForm(record: Recordable<any>) {
  processFormPreviewDrawerRef.value
    .setData({
      ...record,
      procInstId: record.processInstanceId,
      modelKey: record.processDefinitionKey,
      viewFormTitle: record.formName,
    })
    .open();
}

function handleBpmnPreview(modelKey: string, procInstId: string) {
  bpmnPreviewModalRef.value.setData({ modelKey, procInstId });
  bpmnPreviewModalRef.value.open();
}
</script>
<style lang="scss">
//@import '../index.scss';
</style>
