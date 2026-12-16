<template>
  <Page auto-content-height>
    <BasicTable table-title="我发起的">
      <template #toolbar-tools>
        <Dropdown>
          <Button type="primary" :loading="exportLoading">
            导出<DownOutlined />
          </Button>
          <template #overlay>
            <Menu @click="handleExport">
              <MenuItem key="exportList" :disabled="exportLoading">导出列表</MenuItem>
              <MenuItem key="exportForm" :disabled="exportLoading">导出表单数据</MenuItem>
            </Menu>
          </template>
        </Dropdown>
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
        <template v-if="column.field === 'duration'">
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
  </Page>
</template>
<script lang="ts" setup>
import { ref } from 'vue';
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
  Dropdown,
  Menu,
  MenuItem,
  message,
} from 'ant-design-vue';
import { DownOutlined, PartitionOutlined } from '@ant-design/icons-vue';
import dayjs from 'dayjs';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';

import { launchedTableColumns, searchFormSchema } from './data';
import {
  findMyProcessinstancesPagerModel,
  exportMyProcessinstancesList,
  exportMyProcessinstancesFormDataList,
} from '#/api/process/process';
import { EmpInfo } from '#/views/components/EmpInfo';
import { timeDurationFormatter } from '#/utils';
import { downloadBlob } from '#/utils/file/download';
// import { useRequest } from '@vben/hooks';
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
  processFormPreviewDrawerRef = ref();
const exportLoading = ref(false);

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

async function handleExport({ key }: any) {
  try {
    const values = (await tableApi.formApi.getValues()) as Recordable<any>;
    exportLoading.value = true;
    const date = dayjs().format('YYYYMMDDHHmmss');
    if (key === 'exportList') {
      const res = await exportMyProcessinstancesList(values);
      downloadBlob(res, `我发起的-导出列表-${date}.xlsx`);
    } else if (key === 'exportForm') {
      const res = await exportMyProcessinstancesFormDataList(values);
      downloadBlob(res, `我发起的-导出表单数据-${date}.xlsx`);
    }
  } catch (e) {
    console.error(e);
    message.error('导出失败');
  } finally {
    exportLoading.value = false;
  }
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
