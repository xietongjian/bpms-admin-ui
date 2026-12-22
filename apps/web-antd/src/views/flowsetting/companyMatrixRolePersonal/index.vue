<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';
import type { ExcelData } from '#/components/excel/typing';

import { nextTick, onMounted, ref, unref } from 'vue';

import { useAccess } from '@vben/access';
import { Page } from '@vben/common-ui';

import { CloseOutlined, ImportOutlined } from '@ant-design/icons-vue';
import {
  Button,
  message,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
} from 'ant-design-vue';
import ExcelJS from 'exceljs';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteMatrixPersonalById,
  getCompanyMatrixList,
  getMatrixPersonal,
  saveOrUpdateRoleScope,
} from '#/api/flowsetting/rolePersonal';
import { getMatrixRoleList } from '#/api/org/role';
import ImpExcel from '#/components/excel/ImpExcel.vue';
import PersonalSelectorModal from '#/components/selector/personal-selector/PersonalSelectorModal.vue';
import { PerEnum } from '#/enums/perEnum';
import { downloadBlob } from '#/utils/file/download';
import { treeToList } from '#/utils/helper/treeHelper';
import { EmpInfo } from '#/views/components/EmpInfo';
import ExportMatrixRoleExcelModal from '#/views/flowsetting/components/ExportMatrixRoleExcelModal.vue';

import { baseColumns, searchFormSchema } from './companyMatrix.data';

const { hasAccessByCodes } = useAccess();
const PerPrefix = 'CompanyMatrixRolePersonal:';

const personalSelectorModalRef = ref();
const exportMatrixRoleExcelModalRef = ref();
const currentRole = ref<Recordable<any>>({});
const currentRow = ref<Recordable<any>>({});
const exportLoading = ref(false);
const matrixRoles = ref<any[]>([]);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 90,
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
  columns: baseColumns,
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
    ajax: {
      query: async (_params, formValues) =>
        getCompanyMatrixList(formValues || {}),
      querySuccess: async () => {
        await loadMatrixColumn();
        await expandFirstLevel();
        await handleScrollTag();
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
      $event?.target?.closest('.personal-item')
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
      title: `设置公司【${row.name}】->角色【${role.name}】下的人员`,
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
    orgType: 1,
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
  const res = await getMatrixPersonal({ orgId, roleId, orgType: 1 });
  await nextTick();
  const row = findRowById(tableApi.grid.getTableData()?.fullData || [], orgId);
  if (row) {
    Object.assign(row, { [roleId]: res });
    await tableApi.grid.reloadRow(row);
  }
}

// 加载矩阵列
async function loadMatrixColumn() {
  const res = await getMatrixRoleList({ roleType: 1 });
  if (!res) {
    return;
  }
  matrixRoles.value = res;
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
    title: '公司名称',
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

function handleOpenExportModal() {
  if (matrixRoles.value.length > 0) {
    exportMatrixRoleExcelModalRef.value.setData({
      roles: matrixRoles.value,
      fileName: '公司矩阵角色',
    });
    exportMatrixRoleExcelModalRef.value.setState({
      title: '导出数据',
      okText: '下载模板',
    });
    exportMatrixRoleExcelModalRef.value.open();
  } else {
    message.warn('无矩阵角色数据！');
  }
}

/**
 * 导入数据（按导出模板表头解析：公司ID / 公司名称 / 角色名_(sn)）
 */
async function loadDataSuccess(excelDataList: ExcelData[]) {
  const dataList = excelDataList[0];
  const { header, results } = dataList;
  if (!results) {
    return;
  }
  const saveDataList: any[] = [];
  for (let i = 0; i < results.length; i++) {
    const item = results[i];
    const orgId = item['公司ID'];
    for (let j = 0; j < header.length; j++) {
      const head = header[j];
      if (head !== '公司ID' && head !== '公司名称') {
        const roleSn = head.match(/(?<=_\()\S+(?=\))/gi);
        if (roleSn) {
          try {
            const roleId = matrixRoles.value.find(
              (itm) => itm.sn === roleSn[0],
            )?.id;
            if (!roleId) {
              return;
            }
            const personalListStr = item[head];
            if (personalListStr) {
              const saveData = {
                orgType: 1,
                orgId,
                roleVo: { roleId, personalCodes: [] as string[] },
              };
              for (const personal of String(personalListStr).split(';')) {
                const per = personal.split(':');
                if (per[0]?.trim()) {
                  saveData.roleVo.personalCodes.push(per[0].trim());
                }
              }
              saveDataList.push(saveData);
            }
          } catch {
            return;
          }
        }
      }
    }
  }
  if (saveDataList.length === 0) {
    message.error('未找到角色数据！');
    return;
  }

  tableApi.setLoading(true);
  try {
    for (const saveData of saveDataList) {
      const { success } = await saveOrUpdateRoleScope(saveData);
      if (success) {
        await reloadRolePersonal(saveData.roleVo.roleId, saveData.orgId);
      }
    }
    message.success('导入成功！');
  } finally {
    tableApi.setLoading(false);
  }
}

// 横向查找角色列并高亮表头
async function handleScrollTag() {
  const values = await tableApi.formApi.getValues();
  if (!values?.roleKeyword) {
    return;
  }
  const columns = tableApi.grid.getColumns();
  const col = columns.find((item) =>
    String(item.title || '').includes(values.roleKeyword),
  );
  if (!col) {
    return;
  }
  col.headerClassName = 'word-light';
  await tableApi.grid.scrollToColumn(col);
  setTimeout(() => {
    col.headerClassName = '';
  }, 500);
}

/**
 * 组装并下载模板 Excel
 */
async function defaultHeader(params: { selectedRows: any[] }) {
  const { selectedRows } = params;
  const companies = tableApi.grid.getTableData()?.fullData || [];
  const companiesList = treeToList(companies);
  const header = [
    '公司ID',
    '公司名称',
    ...selectedRows.map((role) => `${role.name}_(${role.sn})`),
  ];
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Sheet1');
  sheet.addRow(header);
  companiesList.forEach((item: any) => {
    const row = [item.id, item.name];
    selectedRows.forEach((role) => {
      const personals = item[role.id];
      row.push(
        personals && personals.length > 0
          ? personals
              .map((it: any) => `${it.personalCode}:${it.personalName}`)
              .join('; ')
          : '',
      );
    });
    sheet.addRow(row);
  });
  sheet.columns.forEach((column) => {
    column.width = 24;
  });
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(new Blob([buffer as BlobPart]), '公司矩阵角色.xlsx');
  message.success('导出成功！');
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable
      table-title="公司矩阵角色列表"
      table-title-help="点击单元格给角色设置人员"
      class="matrix-list"
    >
      <template #toolbar-tools>
        <Button
          :loading="exportLoading"
          type="link"
          @click="handleOpenExportModal"
        >
          导出模板
        </Button>
        <ImpExcel date-format="xlsx" @success="loadDataSuccess">
          <Button>
            <template #icon>
              <ImportOutlined />
            </template>
            导入Excel
          </Button>
        </ImpExcel>
      </template>

      <template #name="{ row }">
        <Tooltip placement="top" :mouse-enter-delay="0.3">
          <template #title> {{ row.name }} -【{{ row.code }}】 </template>
          {{ row.name }} -【{{ row.code }}】
        </Tooltip>
      </template>

      <template #customColumn="{ row, column }">
        <div
          class="personal-items"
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
          </Space>
          <div v-else class="empty !text-gray-500/90">设置人员</div>
        </div>
      </template>
    </BasicTable>

    <PersonalSelectorModal
      ref="personalSelectorModalRef"
      @change="handleSettingPersonalSuccess"
    />
    <ExportMatrixRoleExcelModal
      ref="exportMatrixRoleExcelModalRef"
      @success="defaultHeader"
    />
  </Page>
</template>

<style lang="scss">
.word-light {
  font-weight: bold !important;
  color: red !important;
  transition:
    transform 0.5s,
    background-color 0.5s !important;
}

.matrix-list {
  .personal-items {
    position: relative;
    height: 100%;
    overflow: hidden;
    text-indent: 2px;
    cursor: pointer;

    .ant-space {
      gap: 2px 6px !important;
    }

    .ant-space-align-center {
      flex-flow: wrap;

      .ant-space-item {
        z-index: 1;
        margin: 2px 0;
      }
    }

    .empty {
      color: transparent;
      text-align: center;
    }
  }

  .vxe-body--column.col--custom-column,
  .vxe-body--row td:nth-child(n + 2) {
    padding: 0 !important;
  }

  .vxe-body--row td:nth-child(n + 2) {
    position: relative;

    &:hover {
      .personal-items .empty {
        color: #666;
      }

      &::after {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        cursor: pointer;
        content: '';
        background: rgb(100 100 100 / 10%);
      }
    }
  }
}
</style>
