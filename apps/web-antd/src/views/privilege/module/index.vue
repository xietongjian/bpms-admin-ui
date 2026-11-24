<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { nextTick, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, message, Space, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteByIds, getModules } from '#/api/privilege/module';
import { TableAction } from '#/components/table-action';
import { PerEnum } from '#/enums/perEnum';
import {
  listColumns,
  searchFormSchema,
} from '#/views/privilege/module/module.data';

import ModuleDrawer from './module-drawer.vue';
import PValueSettingModal from './PValueSettingModal.vue';

const PerPrefix = 'Module:';
const moduleDrawerRef = ref();
const pValueSettingModalRef = ref();

const currentRow = ref();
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
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  columns: listColumns,
  columnConfig: { resizable: true },
  showOverflow: false,
  height: 'auto',
  keepSource: true,
  border: false,
  pagerConfig: {
    enabled: false,
  },
  rowConfig: {
    keyField: 'id',
  },
  treeConfig: {
    parentField: 'pid',
    rowField: 'id',
  },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const resp = await getModules({
          ...formValues,
        });
        return resp;
      },
      // 默认请求接口后展开全部 不需要可以删除这段
      querySuccess: () => {
        nextTick(() => {
          expandAll();
        });
      },
    },
  },
};

const [BasicTable, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

function expandAll() {
  gridApi.grid?.setAllTreeExpand(true);
}

function handleAdd() {
  moduleDrawerRef.value.setData({});
  moduleDrawerRef.value.open();
  moduleDrawerRef.value.setState({
    title: '新建',
  });
}

function handleEdit(record: Recordable<any>) {
  moduleDrawerRef.value.setData(record);
  moduleDrawerRef.value.open();
  moduleDrawerRef.value.setState({
    title: '修改',
  });
}

function handlePValueSuccess(pvs) {
  currentRow.value.pvs = pvs;
}

async function handleSuccess() {
  const expandRecords = gridApi.grid.getTreeExpandRecords();
  const { scrollLeft, scrollTop } = gridApi.grid.getScroll();
  await gridApi.reload();
  if (expandRecords) {
    await gridApi.grid.setTreeExpand(expandRecords, true);
    await gridApi.grid.scrollTo(scrollLeft, scrollTop);
  }
}

async function handleDelete(record: Recordable<any>) {
  try {
    if (record.children && record.children.length > 0) {
      message.warning('有子节点，不能删除！');
      return;
    }
    const result = await deleteByIds([record.id]);
    const { success, msg } = result;
    if (success) {
      message.success(msg);
      await handleSuccess();
    } else {
      message.error(msg);
    }
  } catch (error) {
    message.error(error);
  }
}

function handleCreateChild(record: Recordable<any>) {
  const title = `新增【${record.name}】的子菜单`;
  record = {
    pid: record.id,
    status: 1,
    showStatus: 1,
  };
  moduleDrawerRef.value.setData(record);
  moduleDrawerRef.value.setState({
    title,
  });
  moduleDrawerRef.value.open();
}

function handleEditPValue(record: Recordable<any>) {
  currentRow.value = record;
  pValueSettingModalRef.value.setData(record);
  pValueSettingModalRef.value.open();
}

function createActions(record: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.ADD],
      tooltip: '添加子菜单',
      icon: 'ant-design:plus-outlined',
      onClick: handleCreateChild.bind(null, record),
      ifShow: record.component === 'LAYOUT',
    },
    {
      auth: [PerPrefix + PerEnum.AUTH],
      tooltip: '设置权限值',
      icon: 'ant-design:setting-outlined',
      onClick: handleEditPValue.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '修改',
      icon: 'ant-design:form-outlined',
      onClick: handleEdit.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      onClick: () => {},
      popConfirm: {
        placement: 'left',
        title: '是否确认删除',
        confirm: handleDelete.bind(null, record),
      },
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="菜单列表">
      <template #toolbar-tools>
        <Space>
          <Button
            v-access:code="PerPrefix + PerEnum.ADD"
            type="primary"
            @click="handleAdd"
          >
            新建
          </Button>
        </Space>
      </template>

      <template #action="{ row }">
        <TableAction :actions="createActions(row)" />
      </template>

      <template #name="{ row }">
        <div class="flex flex-row items-center gap-1">
          <IconifyIcon
            :icon="row.image || 'ant-design:ellipsis-outlined'"
            class="size-5"
            height="20"
            width="20"
          />
          <span>{{ row.name }}</span>
        </div>
      </template>
      <template #pvs="{ row }">
        <div class="max-h-50 overflow-y-auto flex flex-wrap gap-x-0 gap-y-2">
          <Tag v-for="item in row.pvs" :key="item.id" color="green">
            {{ item.name }}
          </Tag>
        </div>
      </template>

      <template #status="{ row }">
        <Tag v-if="row.status === 1" color="green">启用</Tag>
        <Tag v-else color="red">禁用</Tag>
      </template>

      <template #componentType="{ row }">
        <Tag v-if="row.component === 'LAYOUT'" color="blue">目录</Tag>
        <Tag v-else color="green">菜单</Tag>
      </template>

      <template #showStatus="{ row }">
        <Tag v-if="row.showStatus === 1" color="green">开启</Tag>
        <Tag v-else>关闭</Tag>
      </template>
    </BasicTable>
    <ModuleDrawer ref="moduleDrawerRef" @success="handleSuccess" />
    <PValueSettingModal
      ref="pValueSettingModalRef"
      @success="handlePValueSuccess"
    />
  </Page>
</template>
