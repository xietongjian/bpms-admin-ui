<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, message, Popover, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteByIds,
  getNoticeTitleListByPage,
} from '#/api/portal/cms/noticeTitle';
import { PerEnum } from '#/enums/perEnum';

import { columns, searchFormSchema } from './noticeTitle.data';
import NoticeTitleModal from './NoticeTitleModal.vue';

const PerPrefix = 'NoticeTitle:';
const noticeTitleModalRef = ref();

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
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getNoticeTitleListByPage({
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

function createActions(record: Recordable<any>) {
  return [
    {
      tooltip: '修改',
      auth: [PerPrefix + PerEnum.UPDATE],
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: '是否确认删除',
        placement: 'left',
        confirm: handleDelete.bind(null, record),
      },
    },
  ];
}

/* const [registerTable, { reload }] = useTable({
    title: '列表',
    api: getNoticeTitleListByPage,
    columns,
    formConfig: {
      labelWidth: 120,
      schemas: searchFormSchema,
      showAdvancedButton: false,
      showResetButton: false,
      autoSubmitOnEnter: true,
    },
    canColDrag: true,
    useSearchForm: true,
    bordered: false,
    showIndexColumn: false,
    actionColumn: {
      width: 100,
      title: '操作',
      field: 'action',
      fixed: 'right',
    },
  });*/

function handleCreate() {
  noticeTitleModalRef.value.setData({});
  noticeTitleModalRef.value.open();
  noticeTitleModalRef.value.setState({
    title: '新建',
  });
}

function handleEdit(record: Recordable<any>) {
  noticeTitleModalRef.value.setData(record);
  noticeTitleModalRef.value.open();
  noticeTitleModalRef.value.setState({
    title: '编辑',
  });
}

async function handleDelete(record: Recordable<any>) {
  const { success, msg } = await deleteByIds([record.id]);
  if (success) {
    message.success(msg);
    tableApi.reload();
  }
}

function handleSuccess() {
  tableApi.reload();
}
</script>
<template>
  <Page auto-content-height>
    <BasicTable table-title="公文套头管理">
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
        <VbenTableAction :actions="createActions(row)" />
      </template>
      <template #status="{ row }">
        <Tag :color="row.status ? 'green' : 'red'">
{{
          row.status ? '启用' : '停用'
        }}
</Tag>
      </template>
      <template #title="{ row }">
        <Popover placement="right">
          <template #content>
            <div
              class="title-svg-render h-[100px] w-[570px] text-center [&_svg]:w-full [&_svg]:overflow-visible [&_svg]:text-center [&_svg_text]:w-full [&_svg_text]:text-[20px]"
            >
              <p v-html="row.titleSvg"></p>
            </div>
          </template>
          {{ row.title }}
        </Popover>
      </template>
      <!--
      <template #createdByRender="{ record }">
        <EmpInfo :no="record.createdByNo" :name="record.createdBy" />
      </template>
      <template #updatedByRender="{ record }">
        <EmpInfo :no="record.updatedByNo" :name="record.updatedBy" />
      </template>-->
    </BasicTable>
    <NoticeTitleModal ref="noticeTitleModalRef" @success="handleSuccess" />
  </Page>
</template>
