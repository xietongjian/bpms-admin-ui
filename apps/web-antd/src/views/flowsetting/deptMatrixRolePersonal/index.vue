<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { nextTick, onMounted, ref, unref } from 'vue';

import { useAccess } from '@vben/access';
import { ColPage } from '@vben/common-ui';

import { CloseOutlined, SisternodeOutlined } from '@ant-design/icons-vue';
import { message, Popconfirm, Space, Tag, Tooltip } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  bachSaveOrUpdateRoleScope,
  deleteMatrixPersonalById,
  getDeptMatrixList,
  getMatrixPersonal,
  saveOrUpdateRoleScope,
} from '#/api/flowsetting/rolePersonal';
import { getMatrixRoleList } from '#/api/org/role';
import PersonalSelectorModal from '#/components/selector/personal-selector/PersonalSelectorModal.vue';
import { PerEnum } from '#/enums/perEnum';
import { findNode, forEach } from '#/utils/helper/treeHelper';
import { EmpInfo } from '#/views/components/EmpInfo';
import CompanyTree from '#/views/components/leftTree/CompanyTree.vue';

import { searchFormSchema } from './deptMatrix.data';

const { hasAccessByCodes } = useAccess();
const PerPrefix = 'DeptMatrixRolePersonal:';

const personalSelectorModalRef = ref();
const currentRole = ref<Recordable<any>>({});
const currentRow = ref<Recordable<any>>({});
const currentNode = ref<Recordable<any>>({});

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  actionWrapperClass: 'pl-2 !justify-end',
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps<any> = {
  showHeaderOverflow: true,
  showOverflow: false,
  columns: [],
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: true,
  stripe: false,
  pagerConfig: { enabled: false },
  mouseConfig: { selected: true },
  rowConfig: { keyField: 'id', isHover: true },
  treeConfig: {
    parentField: 'pid',
    rowField: 'id',
    transform: true,
  },
  proxyConfig: {
    autoLoad: false,
    ajax: {
      query: async (_params, formValues) => {
        if (!currentNode.value?.id) {
          message.warn('请选择公司！');
          return [];
        }
        return await getDeptMatrixList({
          ...formValues,
          companyId: currentNode.value.id,
        });
      },
      querySuccess: async () => {
        await loadMatrixColumn();
        await expandFirstLevel();
      },
    },
  },
};

const gridEvents: VxeGridListeners = {
  cellClick: ({ row, column, $event }) => {
    if (
      column.field === 'name' ||
      $event?.target?.closest('.delete-btn') ||
      $event?.target?.closest('.ant-popconfirm') ||
      $event?.target?.closest('.personal-item') ||
      $event?.target?.closest('.sync-children-btn')
    ) {
      return;
    }
    if (!hasAccessByCodes([PerPrefix + PerEnum.UPDATE])) {
      message.warn('无操作权限，请联系管理员！');
      return;
    }

    const role = column.params;
    if (!role?.id) {
      return;
    }
    const personals = row[role.id];
    currentRole.value = role;
    currentRow.value = row;
    personalSelectorModalRef.value.setData({
      multiple: true,
      selectedList:
        personals && personals.length > 0
          ? personals.map((item: any) => ({
              value: item.personalCode,
              label: item.personalName,
              code: item.personalCode,
              name: item.personalName,
            }))
          : [],
    });
    personalSelectorModalRef.value.setState({
      title: `设置部门【${row.name}】->角色【${role.name}】下的人员`,
      width: 850,
    });
    personalSelectorModalRef.value.open();
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
  gridEvents,
});

onMounted(() => {
  nextTick(async () => {
    await loadMatrixColumn();
  });
});

function findRowById(rows: any[], id: string): any {
  for (const row of rows || []) {
    if (row.id === id) {
      return row;
    }
    if (Array.isArray(row.children)) {
      const found = findRowById(row.children, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

async function expandFirstLevel() {
  const rows = tableApi.grid.getTableData()?.fullData || [];
  for (const row of rows) {
    await tableApi.grid.setRowExpand(row, true);
  }
}

// 人员选择后回调
async function handleSettingPersonalSuccess(selectedPersonal: any[]) {
  const personals = selectedPersonal.map((item) => item.code);
  const data = {
    orgId: unref(currentRow).id,
    orgType: 2,
    roleVo: {
      roleId: unref(currentRole).id,
      personalCodes: personals,
    },
  };
  tableApi.setLoading(true);
  try {
    const { success, msg } = await saveOrUpdateRoleScope(data);
    if (success) {
      message.success(msg);
      await reloadRolePersonal(unref(currentRole).id, unref(currentRow).id);
    }
  } finally {
    tableApi.setLoading(false);
  }
}

async function reloadRolePersonal(roleId: string, orgId: string) {
  const res = await getMatrixPersonal({ orgId, roleId, orgType: 2 });
  await nextTick();
  const row = findRowById(tableApi.grid.getTableData()?.fullData || [], orgId);
  if (row) {
    Object.assign(row, { [roleId]: res });
    await tableApi.grid.reloadRow(row);
  }
}

// 加载矩阵列
async function loadMatrixColumn() {
  const res = await getMatrixRoleList({ roleType: 2 });
  if (!res) {
    return;
  }
  const columns: any[] = res.map((item) => ({
    params: item,
    title: item.name,
    field: `customColumn_${item.id}`,
    helpMessage: `${item.name}【${item.sn}】`,
    minWidth: 180,
    width: 180,
    align: 'left',
    slots: { default: 'customColumn' },
  }));
  columns.unshift({
    title: '部门名称',
    field: 'name',
    align: 'left',
    minWidth: 300,
    width: 300,
    resizable: true,
    fixed: 'left',
    treeNode: true,
    slots: { default: 'name' },
  });
  await tableApi.grid.loadColumn(columns);
}

async function handleDeletePersonal(id: string, roleId: string, orgId: string) {
  tableApi.setLoading(true);
  try {
    const { success, msg } = await deleteMatrixPersonalById({ id });
    if (success) {
      message.success(msg);
      await reloadRolePersonal(roleId, orgId);
    } else {
      message.error(msg);
    }
  } finally {
    tableApi.setLoading(false);
  }
}

/**
 * 同步部门矩阵角色的人员信息到当前所有子部门
 */
async function handleSyncChildren(roleId: string, orgId: string) {
  tableApi.setLoading(true);
  try {
    const { success, msg } = await bachSaveOrUpdateRoleScope({ roleId, orgId });
    if (success) {
      const node = findNode(
        tableApi.grid.getTableData()?.fullData || [],
        (item: any) => item.id === orgId,
      );
      if (node?.children) {
        const tasks: Promise<void>[] = [];
        forEach(node.children, (item: any) => {
          tasks.push(reloadRolePersonal(roleId, item.id));
        });
        await Promise.all(tasks);
      }
      message.success(msg);
    } else {
      message.error(msg);
    }
  } finally {
    tableApi.setLoading(false);
  }
}

async function handleSelect(node: any) {
  currentNode.value = node;
  if (!node) {
    tableApi.grid.loadData([]);
    return;
  }
  tableApi.reload({ companyId: node.id });
}
</script>

<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="15"
    :split-handle="true"
    :split-line="true"
    :resizable="true"
    :left-collapsible="true"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <CompanyTree class="h-full" @select="handleSelect" />
    </template>

    <BasicTable
      table-title="部门矩阵角色列表"
      table-title-help="点击单元格给角色设置人员"
      class="matrix-list !pt-0 !pl-0 !pr-0 !pb-0 !h-full [&_.personal-items]:relative [&_.personal-items]:h-full [&_.personal-items]:overflow-hidden [&_.personal-items]:indent-[2px] [&_.personal-items]:cursor-pointer [&_.personal-items_.ant-space]:!gap-[2px_6px] [&_.personal-items_.ant-space-align-center]:flex-wrap [&_.personal-items_.ant-space-item]:z-[1] [&_.personal-items_.ant-space-item]:my-[2px] [&_.personal-items_.empty]:text-center [&_.vxe-body--row_td:nth-child(n+2)]:relative [&_.vxe-body--row_td:nth-child(n+2)]:!p-0 [&_.vxe-body--row_td:nth-child(n+2):hover_.personal-items_.empty]:text-foreground/80 [&_.vxe-body--row_td:nth-child(n+2):hover_.options]:block [&_.vxe-body--row_td:nth-child(n+2):hover::after]:absolute [&_.vxe-body--row_td:nth-child(n+2):hover::after]:inset-0 [&_.vxe-body--row_td:nth-child(n+2):hover::after]:cursor-pointer [&_.vxe-body--row_td:nth-child(n+2):hover::after]:bg-[#646464]/10 [&_.vxe-body--row_td:nth-child(n+2):hover::after]:content-['']"
    >
      <template #name="{ row }">
        <Tooltip placement="top" :mouse-enter-delay="0.3">
          <template #title> {{ row.name }} -【{{ row.code }}】 </template>
          {{ row.name }} -【{{ row.code }}】
        </Tooltip>
      </template>

      <template #customColumn="{ row, column }">
        <div
          class="personal-items group"
          :roleid="column.params?.id"
          :rolename="column.params?.name"
        >
          <Space
            v-if="row[column.params?.id] && row[column.params?.id].length > 0"
          >
            <Tag
              v-for="item in row[column.params?.id]"
              :key="item.rspId || item.personalCode"
              :personalname="item.personalName"
              :personalcode="item.personalCode"
              class="personal-item"
              color="processing"
            >
              <EmpInfo :no="item.personalCode" :name="item.personalName">
                {{ item.personalName }}
              </EmpInfo>
              <Popconfirm
                v-access:code="PerPrefix + PerEnum.DELETE"
                title="确定要删除吗？"
                :ok-button-props="{ danger: true }"
                @confirm="
                  handleDeletePersonal(item.rspId, column.params?.id, row.id)
                "
              >
                <CloseOutlined class="delete-btn text-red-600" title="移除" />
              </Popconfirm>
            </Tag>
            <Tooltip
              v-if="row.children && row.children.length > 0"
              title="同步到所有子部门"
            >
              <Popconfirm
                title="确定要将人员同步到所有子部门吗？"
                :ok-button-props="{ danger: true }"
                @confirm="handleSyncChildren(column.params?.id, row.id)"
              >
                <span
                  class="options sync-children-btn absolute right-0 top-0 hidden text-red-500"
                >
                  <SisternodeOutlined />
                </span>
              </Popconfirm>
            </Tooltip>
          </Space>
          <div v-else class="empty !text-gray-500/90">设置人员</div>
        </div>
      </template>
    </BasicTable>

    <PersonalSelectorModal
      ref="personalSelectorModalRef"
      @change="handleSettingPersonalSuccess"
    />
  </ColPage>
</template>
