<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { UserOutlined } from '@ant-design/icons-vue';
import { Avatar, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { getAccountPageList } from '#/api/privilege/account';
import {
  addGroupUsers,
  getUserGroupByGroupIdAndUserIdList,
} from '#/api/privilege/group';
import { PerEnum } from '#/enums/perEnum';
import OrgTree from '#/views/components/leftTree/OrgTree.vue';

import { accountListColumns, searchUserFormSchema } from './group.data';

const emit = defineEmits(['success']);

const loading = ref(false);
const currentGroup = ref<any>(null);
const currentNode = ref<any>(null);
const selectedRows = ref<any[]>([]);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2',
  actionWrapperClass: 'pl-2 !justify-end',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: false,
  },
  schema: searchUserFormSchema,
};

const gridOptions: VxeGridProps<any> = {
  columns: [
    { type: 'checkbox', width: 40 },
    ...accountListColumns,
    {
      title: '操作',
      field: 'action',
      width: 100,
      fixed: 'right',
      slots: { default: 'action' },
    },
  ],
  border: true,
  showOverflow: true,
  height: 420,
  rowConfig: { keyField: 'id', isHover: true },
  checkboxConfig: {
    highlight: true,
    checkMethod: ({ row }: { row: any }) => !row.added && !row.disabled,
  },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        selectedRows.value = [];
        modalApi.setState({ confirmDisabled: true });
        if (!currentGroup.value?.id) {
          return { rows: [], total: 0 };
        }
        const entity: any = { ...formValues };
        if (currentNode.value) {
          if (currentNode.value.sourceType === '1') {
            entity.companyId = currentNode.value.id;
          } else {
            entity.departmentId = currentNode.value.id;
          }
        }
        const res = await getAccountPageList({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity,
        });
        const rows = res?.rows || [];
        const userIdList = rows.map((item: any) => item.id);
        let addedUsers: any[] = [];
        if (userIdList.length > 0) {
          try {
            addedUsers =
              (await getUserGroupByGroupIdAndUserIdList({
                groupId: currentGroup.value.id,
                userIdList,
              })) || [];
          } catch {
            addedUsers = [];
          }
        }
        const addedIds = new Set(addedUsers.map((item: any) => item.userId));
        rows.forEach((item: any) => {
          item.added = addedIds.has(item.id);
          item.disabled = item.added;
        });
        return { rows, total: res?.total ?? rows.length };
      },
    },
  },
};

const gridEvents: VxeGridListeners = {
  checkboxChange: ({ records }) => {
    const rows = (records || []).filter(
      (item: any) => !item.added && !item.disabled,
    );
    selectedRows.value = rows;
    modalApi.setState({ confirmDisabled: rows.length <= 0 });
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
  gridEvents,
});

const [BasicModal, modalApi] = useVbenModal({
  title: '添加人员',
  confirmText: '批量保存',
  onCancel() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const data = modalApi.getData<Record<string, any>>() || {};
      currentGroup.value = data.record || null;
      currentNode.value = null;
      if (currentGroup.value) {
        modalApi.setState({
          title: `给组【${currentGroup.value.name}(${currentGroup.value.sn})】添加用户`,
          confirmDisabled: true,
        });
      }
      setTimeout(() => {
        tableApi.query();
      }, 100);
    }
  },
  onConfirm() {
    handleSubmit();
  },
  confirmLoading: loading,
});

function handleSelect(node: any) {
  currentNode.value = node;
  tableApi.query();
}

async function handleAddOne(record: any) {
  if (record.added || !currentGroup.value) {
    return;
  }
  loading.value = true;
  try {
    const { success, msg } = await addGroupUsers({
      groupId: currentGroup.value.id,
      users: [{ id: record.id, userNo: record.userNo }],
    });
    if (success) {
      message.success(msg);
      await tableApi.query();
      tableApi.grid?.clearCheckboxRow?.();
      emit('success');
    } else {
      message.error(msg);
    }
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  const rows = selectedRows.value.filter(
    (item: any) => !item.added && !item.disabled,
  );
  if (rows.length === 0) {
    message.warning('请选择要添加的用户');
    return;
  }
  loading.value = true;
  try {
    const users = rows.map((item: any) => ({
      id: item.id,
      userNo: item.userNo,
    }));
    const { success, msg } = await addGroupUsers({
      groupId: currentGroup.value.id,
      users,
    });
    if (success) {
      message.success(msg);
      await tableApi.query();
      tableApi.grid?.clearCheckboxRow?.();
      emit('success');
    } else {
      message.error(msg);
    }
  } finally {
    loading.value = false;
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[1200px]">
    <div class="set-account-wrapper">
      <div class="set-account-left">
        <OrgTree class="h-full" @select="handleSelect" />
      </div>
      <div class="set-account-right">
        <BasicTable>
          <template #toolbar></template>
          <template #image="{ row }">
            <Avatar :src="row.image">
              <template #icon>
                <UserOutlined />
              </template>
            </Avatar>
          </template>
          <template #type="{ row }">
            <Tag v-if="~~row.type === 1" color="#10AEFF">管理员</Tag>
            <Tag v-else>普通用户</Tag>
          </template>
          <template #action="{ row }">
            <VbenTableAction
              :actions="[
                {
                  auth: `Group:${PerEnum.ADD}`,
                  tooltip: row.added ? '已添加' : '选择',
                  icon: 'ant-design:plus-outlined',
                  disabled: row.added,
                  onClick: handleAddOne.bind(null, row),
                },
              ]"
            />
          </template>
        </BasicTable>
      </div>
    </div>
  </BasicModal>
</template>

<style scoped>
.set-account-wrapper {
  display: flex;
  height: 550px;
}

.set-account-left {
  flex-shrink: 0;
  width: 220px;
  padding: 0 8px 8px;
  overflow: auto;
  border-right: 1px solid #e8e8e8;
}

.set-account-right {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding: 0 8px 8px;
  overflow: hidden;
}
</style>
