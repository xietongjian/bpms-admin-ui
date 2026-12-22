<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Image,
  message,
  Space,
  Tag,
  TypographyLink,
} from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { deleteByIds, getGroupListByPage } from '#/api/privilege/group';
import { PerEnum } from '#/enums/perEnum';

import AiApproveConfigModal from '../account/AiApproveConfigModal.vue';
import GroupModal from './group-modal.vue';
import { columns, searchFormSchema } from './group.data';
import GroupAccountListModal from './GroupAccountListModal.vue';
import SetAclModal from './SetAclModal.vue';
// import SetAppModal from './SetAppModal.vue';
import SetDataAclModal from './SetDataAclModal.vue';

const PerPrefix = 'Group:';
const aiApproveModalRef = ref();
const groupAccountListModalRef = ref();
const groupModalRef = ref();
const setAclModalRef = ref();
const setDataAclModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps<any> = {
  columns,
  columnConfig: { resizable: true },
  showOverflow: false,
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return getGroupListByPage({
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

function handleAdd() {
  groupModalRef.value.setData({});
  groupModalRef.value.open();
  groupModalRef.value.setState({
    title: '新建',
  });
}

function handleEdit(record: any) {
  groupModalRef.value.setData(record);
  groupModalRef.value.open();
  groupModalRef.value.setState({
    title: '修改',
  });
}

function handleAcl(record: Recordable<any>) {
  setAclModalRef.value.setData(record);
  setAclModalRef.value.open();
  setAclModalRef.value.setState({
    title: `给组【${record.name}(${record.sn})】设置权限`,
  });
}

async function handleDelete(record: any) {
  try {
    const result = await deleteByIds([record.id]);
    const { success, msg } = result;
    if (success) {
      message.success(msg);
      await tableApi.reload();
    } else {
      message.error(msg);
    }
  } catch (error) {
    message.error(error);
  }
}
function handleSetDataAcl(record: Recordable<any>) {
  setDataAclModalRef.value.setData(record);
  setDataAclModalRef.value.open();
  setDataAclModalRef.value.setState({
    title: `给组【${record.name}(${record.sn})】设置数据权限`,
  });
}

// 旧项目已注释掉「分配应用」功能
// function handleSetApp(record: Recordable<any>) {
//   setAppModalRef.value.setData(record);
//   setAppModalRef.value.open();
//   setAppModalRef.value.setState({
//     title: `给组【${record.name}(${record.sn})】分配应用`,
//     width: 600,
//     showOkBtn: false,
//     cancelText: '关闭',
//   });
// }

function handleAiApprove(record: Recordable<any>) {
  aiApproveModalRef.value.setData({ type: 'group', idValue: record.sn });
  aiApproveModalRef.value.open();
}

function handleAddUser(record: Recordable<any>) {
  groupAccountListModalRef.value.setData({ record, isUpdate: true });
  groupAccountListModalRef.value.open();
  groupAccountListModalRef.value.setState({
    title: `查看【${record.name}(${record.sn})】已分配的用户`,
  });
}
function createActions(record: Recordable<any>): any[] {
  return [
    {
      auth: [PerPrefix + PerEnum.AUTH],
      tooltip: '分配权限',
      icon: 'ant-design:safety-certificate-outlined',
      onClick: handleAcl.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.AUTH],
      tooltip: '分配用户',
      icon: 'ant-design:usergroup-add',
      onClick: handleAddUser.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.AUTH],
      tooltip: '分配数据权限',
      icon: 'ant-design:database-outlined',
      onClick: handleSetDataAcl.bind(null, record),
    },
    // 旧项目已注释掉「分配应用」功能
    // {
    //   auth: [PerPrefix + PerEnum.AUTH],
    //   tooltip: '分配应用',
    //   icon: 'ant-design:appstore-add-outlined',
    //   onClick: handleSetApp.bind(null, record),
    // },
    {
      tooltip: '智能审批配置',
      icon: 'ant-design:robot-outlined',
      onClick: handleAiApprove.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '修改',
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
        confirm: handleDelete.bind(null, record),
        placement: 'left',
      },
    },
  ];
}

function handleViewUsers(record: Recordable<any>) {
  groupAccountListModalRef.value.setData({ record, isUpdate: false });
  groupAccountListModalRef.value.open();
  groupAccountListModalRef.value.setState({
    title: `查看【${record.name}(${record.sn})】已分配的用户`,
  });
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="用户组管理">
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
        <VbenTableAction :actions="createActions(row)" />
      </template>

      <template #image="{ row }">
        <Image
          :src="row.image"
          class="w-[20px] h-[20px]"
          :height="40"
          :width="40"
        />
      </template>

      <template #users="{ row }">
        <TypographyLink href="javascript:void(0)" @click="handleViewUsers(row)">
          查看用户
        </TypographyLink>
      </template>

      <template #status="{ row }">
        <Tag v-if="row.status === 1" color="green">启用</Tag>
        <Tag v-else color="red">禁用</Tag>
      </template>
    </BasicTable>
    <GroupModal ref="groupModalRef" @on-success="tableApi.reload()" />
    <!--    <SetAccountModal ref="setAccountModalRef" @success="handleSetAccountSuccess" />-->
    <SetAclModal ref="setAclModalRef" />
    <!-- 旧项目已注释掉「分配应用」功能 -->
    <!-- <SetAppModal ref="setAppModalRef" /> -->
    <SetDataAclModal ref="setDataAclModalRef" />
    <GroupAccountListModal ref="groupAccountListModalRef" />
    <AiApproveConfigModal
      ref="aiApproveModalRef"
      @success="tableApi.reload()"
    />
  </Page>
</template>
