<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Button, message, Popconfirm, Space } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  delGroupUsers,
  getUserGroupVoListByPager,
} from '#/api/privilege/group';
import { PerEnum } from '#/enums/perEnum';

import {
  groupUserListColumns,
  searchGroupAccountListFormSchema,
} from './group.data';
import SetAccountModal from './SetAccountModal.vue';

const PerPrefix = 'Group:';
const isUpdate = ref(true);
const currentGroup = ref<any>(null);
const setAccountModalRef = ref();
const selectedRows = ref<any[]>([]);

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  showConfirmButton: false,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const data = modalApi.getData<Record<string, any>>() || {};
      isUpdate.value = data.isUpdate ?? true;
      currentGroup.value = data.record;

      if (data.record) {
        modalApi.setState({
          title: `查看【${data.record.name}(${data.record.sn})】已分配的用户`,
        });
      }
      // delay reload to ensure grid is mounted inside modal
      setTimeout(() => {
        tableApi.query();
      }, 100);
    }
  },
  onConfirm() {
    // handleSubmit();
  },
});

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
  schema: searchGroupAccountListFormSchema,
};

const gridOptions: VxeGridProps = {
  columns: [
    { type: 'checkbox', width: 40 },
    ...groupUserListColumns,
    {
      title: '操作',
      field: 'action',
      width: 100,
      fixed: 'right',
      slots: { default: 'action' },
    },
  ],
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columnConfig: { resizable: true },
  showOverflow: false,
  height: 450,
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        selectedRows.value = [];
        tableApi.grid?.clearCheckboxRow?.();
        if (!currentGroup.value?.id) {
          return { rows: [], total: 0 };
        }
        return getUserGroupVoListByPager({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: { ...formValues, groupId: currentGroup.value.id },
        });
      },
    },
  },
};

const gridEvents: VxeGridListeners = {
  checkboxChange: ({ records }) => {
    selectedRows.value = records || [];
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
  gridEvents,
});

const batchDeleteBtnDisabled = computed(() => selectedRows.value.length <= 0);

function reloadTable() {
  tableApi.query();
}

function handleAddUser() {
  setAccountModalRef.value.setData({
    record: currentGroup.value,
    isUpdate: false,
  });
  setAccountModalRef.value.setState({
    width: 1200,
    confirmDisabled: true,
  });
  setAccountModalRef.value.open();
}

function handleDelete(record: any) {
  delGroupUsers({ groupId: record.groupId, idList: [record.id] }).then(() => {
    selectedRows.value = selectedRows.value.filter(
      (item) => item.id !== record.id,
    );
    reloadTable();
  });
}

async function handleBatchDeleteUser() {
  const rows = selectedRows.value;
  if (rows.length > 0) {
    const idList = rows.map((item: any) => item.id);
    await delGroupUsers({ groupId: currentGroup.value.id, idList });
    selectedRows.value = [];
    tableApi.grid?.clearCheckboxRow?.();
    reloadTable();
  } else {
    message.warning('请选择要移除的用户');
  }
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[900px]">
    <BasicTable class="m-0">
      <template v-if="isUpdate" #toolbar>
        <Space>
          <Popconfirm
            :disabled="batchDeleteBtnDisabled"
            title="确定要批量移除已选用户吗？"
            @confirm="handleBatchDeleteUser"
          >
            <Button
              v-access:code="PerPrefix + PerEnum.DELETE"
              :disabled="batchDeleteBtnDisabled"
              danger
            >
              批量移除
            </Button>
          </Popconfirm>
          <Button
            v-access:code="PerPrefix + PerEnum.ADD"
            type="primary"
            @click="handleAddUser"
          >
            添加
          </Button>
        </Space>
      </template>
      <template #action="{ row }">
        <template v-if="isUpdate">
          <VbenTableAction
            :actions="[
              {
                auth: `Group:${PerEnum.DELETE}`,
                tooltip: '移除',
                icon: 'ant-design:delete-outlined',
                danger: true,
                popConfirm: {
                  title: '是否确认移除',
                  confirm: handleDelete.bind(null, row),
                  placement: 'left',
                },
              },
            ]"
          />
        </template>
      </template>
    </BasicTable>
    <SetAccountModal ref="setAccountModalRef" @success="reloadTable" />
  </BasicModal>
</template>
