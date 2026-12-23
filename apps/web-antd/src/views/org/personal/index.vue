<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';
import type { ExcelData } from '#/components/excel/typing';

import { ref, unref } from 'vue';

import { ColPage } from '@vben/common-ui';

import {
  ImportOutlined,
  ManOutlined,
  UserOutlined,
  WomanOutlined,
} from '@ant-design/icons-vue';
import {
  Avatar,
  Badge,
  Button,
  Divider,
  Image,
  message,
  Modal,
  Popover,
  Tag,
} from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  allocationRoles,
  deleteByIds,
  deletePersonalRole,
  downloadPersonalExcelTemplate,
  getPersonalPageList,
  importPersonalExcelByData,
  resetPassword,
  setLeaderCode,
  syncAllPersonal,
  syncPersonalById,
  syncPersonalsByDeptId,
} from '#/api/org/personal';
// import { PopConfirmButton } from '@/components/Button';
import ImpExcel from '#/components/excel/ImpExcel.vue';
import PersonalSelectorModal from '#/components/selector/personal-selector/PersonalSelectorModal.vue';
import { PerEnum } from '#/enums/perEnum';
import { useLoading } from '#/hooks/useLoading';
import { EmpInfo } from '#/views/components/EmpInfo';
import OrgTree from '#/views/components/leftTree/OrgTree.vue';

import { columns, searchFormSchema } from './personal.data';
import PersonalDrawer from './PersonalDrawer.vue';
import ResetPasswordModal from './ResetPasswordModal.vue';

const PerPrefix = 'Personal:';

const personalDrawerRef = ref();
const personalSelectorModalRef = ref();
const resetPasswordModalRef = ref();

// const [registerModal, { openModal: openEditModal, setModalProps: setEditModalProps }] =
//   useModal();
// 人员选择弹窗
/* const [
    registerPersonalModal,
    { openModal: openPersonalSelector, setModalProps: setPersonalModalProps },
  ] = useModal();*/

const [openFullLoading, closeFullLoading] = useLoading({
  tip: '下载中...',
});
const currentPersonal = ref<Recordable<any>>({});
const deleteRoleLoading = ref<object>({});
const previewImage = ref<string>('');
const previewImageVisible = ref<boolean>(false);
const currentNode = ref<Recordable<any>>({});

/* const [registerTable, { reload, setLoading }] = useTable({
    title: '列表',
    api: getPersonalPageList,
    columns,
    formConfig: {
      labelWidth: 120,
      schemas: searchFormSchema,
      showAdvancedButton: false,
      showResetButton: false,
      autoSubmitOnEnter: true,
    },
    searchInfo: {
      showRoles: true,
    },
    size: 'small',
    useSearchForm: true,
    showIndexColumn: false,
    bordered: true,
    actionColumn: {
      width: 150,
      title: '操作',
      dataIndex: 'action',
    },
    beforeFetch: (params) => {
      let searchInfo = {};
      if (currentNode.value?.sourceType === '1') {
        searchInfo = { companyId: unref(currentNode).id };
      } else if (currentNode.value?.sourceType === '2') {
        searchInfo = { deptId: unref(currentNode).id };
      }
      return { ...params, ...searchInfo };
    },
  });*/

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

const gridOptions: VxeGridProps<any> = {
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
        if (currentNode.value?.sourceType === '1') {
          formValues.companyId = unref(currentNode).id;
        } else if (currentNode.value?.sourceType === '2') {
          formValues.deptId = unref(currentNode).id;
        }
        return await getPersonalPageList({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
          showRoles: true,
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function handleCreate() {
  let record = {};
  if (unref(currentNode)) {
    if (unref(currentNode).sourceType === '1') {
      record = { companyId: unref(currentNode).id };
    } else if (unref(currentNode).sourceType === '2') {
      record = {
        companyId: unref(currentNode).companyId,
        deptId: unref(currentNode).id,
      };
    }
  }
  personalDrawerRef.value.setData(record);
  personalDrawerRef.value.setState({
    title: `新增人员`,
  });
  personalDrawerRef.value.open();
}

function handleSyncAll() {
  tableApi.setLoading(true);
  syncAllPersonal()
    .then((res) => {
      tableApi.setLoading(false);
      const { success, msg } = res.data;
      if (success) {
        message.success(msg);
        tableApi.reload();
      } else {
        message.error(msg);
      }
    })
    .catch(() => {
      tableApi.setLoading(false);
    });
}

function confirmSyncAll() {
  Modal.confirm({
    title: '提示',
    content: '同步需要花费一定的时间，确定要同步吗？',
    okText: '确认',
    cancelText: '取消',
    onOk: () => handleSyncAll(),
  });
}

function confirmSyncDept() {
  Modal.confirm({
    title: '提示',
    content: '同步需要花费一定的时间，确定要同步吗？',
    okText: '确认',
    cancelText: '取消',
    onOk: () => handleSyncDeptAllPersonal(),
  });
}

async function handleSyncDeptAllPersonal() {
  const node = unref(currentNode);
  if (!node) {
    message.warning('请选择部门！');
    return;
  }
  if (node.sourceType !== '2') {
    message.warning('请选择部门！');
    return;
  }
  try {
    tableApi.setLoading(true);
    const { success, msg } = await syncPersonalsByDeptId({ deptId: node.id });
    if (success) {
      tableApi.reload();
      message.success(msg);
    } else {
      message.error(msg);
    }
  } catch (error) {
    console.error(error);
  } finally {
    tableApi.setLoading(false);
  }
}

function handleEdit(record: Recordable<any>) {
  personalDrawerRef.value.setData(record);
  personalDrawerRef.value.setState({
    title: `修改人员`,
  });
  personalDrawerRef.value.open();
}

async function handleResetPassword(record: Recordable<any>) {
  const { data, msg, success } = await resetPassword(record.code);
  if (success) {
    resetPasswordModalRef.value.setData({ newPassword: data });
    resetPasswordModalRef.value.open();
  } else {
    message.error(msg);
  }
}

function handleSettingLeader(record: Recordable<any>) {
  currentPersonal.value = record;
  let selectedList = [];
  if (record.leaderCode && record.leaderName) {
    selectedList.push({
      id: record.id,
      code: record.leaderCode,
      name: record.leaderName,
    });
  }

  personalSelectorModalRef.value.setData({
    multiple: false,
    selectedList,
  });
  personalSelectorModalRef.value.setState({
    title: `给【${record.name}(${record.code})】设置领导`,
    width: 850,
  });
  personalSelectorModalRef.value.open();
}

async function handleExportTemplate() {
  if (unref(currentNode).sourceType !== '1') {
    message.warn('请选择公司！');
    return;
  }
  const params = { companyId: unref(currentNode).id, sourceType: 'PERSONAL' };
  openFullLoading();
  downloadPersonalExcelTemplate({ ...params, taskFinishFlag: false }).finally(
    () => {
      setTimeout(() => {
        closeFullLoading();
      }, 1500);
    },
  );
}

/**
 * 导入数据
 * @param excelDataList
 */
async function loadDataSuccess(excelDataList: ExcelData[]) {
  const dataList = excelDataList[0];
  const { header, results } = dataList;
  // 验证Excel数据的正确性
  if (results) {
    const saveDataList = [] as any;
    for (let i = 0; i < results.length; i++) {
      let item = results[i];
      let companyId = item['公司id'];
      let deptId = item['部门id'];
      let companyName = item['公司名称'];
      let deptName = item['部门名称'];
      let name = item['姓名'];
      let code = item['工号'];
      let mobile = item['手机号'];
      let positionName = item['岗位名称'];
      let jobGradeName = item['职级名称'];
      //
      if (companyId && deptId && name && code && mobile) {
        saveDataList.push({
          companyId,
          deptId,
          companyName,
          deptName,
          name,
          code,
          mobile,
          positionName,
          jobGradeName,
        });
      }
    }
    if (saveDataList.length === 0) {
      message.warn('未找到可导入的数据！');
      return;
    }

    // 开始调用批量插入接口
    if (saveDataList && saveDataList.length > 0) {
      tableApi.setLoading(true);
      try {
        const result = await importPersonalExcelByData(saveDataList);
        if (result.success) {
          tableApi.reload();
          message.success(result.msg);
        } else {
          message.error(result.msg);
        }
      } catch (error) {
        console.error('导入数据接口异常！', error);
      } finally {
        tableApi.setLoading(false);
      }
    }
  }
}

async function handleSettingRoleSuccess(selectedRoles: any) {
  const roles = selectedRoles.map((item: any) => {
    return { id: item.id };
  });
  await allocationRoles({
    personalId: unref(currentPersonal).id,
    roles,
  });
  reloadTable();
}

function handleSettingLeaderSuccess(selectedPersonals: any) {
  if (selectedPersonals && selectedPersonals.length > 0) {
    tableApi.setLoading(true);
    setTimeout(() => {
      setLeaderCode({
        leaderCode: selectedPersonals[0].code,
        id: unref(currentPersonal).id,
      })
        .then(() => {
          reloadTable();
        })
        .finally(() => {
          tableApi.setLoading(false);
        });
    }, 200);
  }
}

function handleDelete(record: Recordable<any>) {
  deleteByIds([record.id]).then((res) => {
    tableApi.reload();
  });
}

async function handleSync(record: Recordable<any>) {
  try {
    tableApi.setLoading(true);
    const { success, msg } = await syncPersonalById({ id: record.id });
    tableApi.setLoading(false);
    if (success) {
      message.success(msg);
      tableApi.reload();
    } else {
      message.error(msg);
    }
  } catch (error) {
    console.error('同步用户信息时出错:', error);
  } finally {
    tableApi.setLoading(false);
  }
}

function handleSuccess() {
  setTimeout(() => {
    tableApi.reload();
  }, 200);
}

function previewImageHandle(headImg) {
  if (headImg) {
    previewImage.value = headImg;
    previewImageVisible.value = true;
  }
}

function previewImageVisibleChange(visible, prevVisible) {
  previewImageVisible.value = visible;
}

async function confirmDeleteRole(personalId: string, roleId: string) {
  deleteRoleLoading.value[personalId] = true;
  try {
    const { success, msg } = await deletePersonalRole({ personalId, roleId });
    if (success) {
      message.success(msg);
      reloadTable();
    } else {
      message.error(msg);
    }
  } catch (error) {
    console.error('删除角色时出错:', error);
    message.error('删除角色时发生错误，请稍后重试');
  } finally {
    deleteRoleLoading.value[personalId] = false;
  }
}

function reloadTable() {
  tableApi.reload();
}

function handleSelect(node: any) {
  currentNode.value = node;
  reloadTable();
}

function createActions(row: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '修改',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, row),
    },
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      danger: true,
      icon: 'mdi:password-reset',
      popConfirm: {
        confirm: handleResetPassword.bind(null, row),
        title: '是否确认重置该人员密码？',
      },
      tooltip: '重置密码',
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: '是否确认删除',
        confirm: handleDelete.bind(null, row),
      },
    },
  ];
}

// 与旧项目 TableAction 的 dropDownActions 一致：设置领导、同步收进「更多」下拉
function createDropdownActions(row: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      text: '设置领导',
      icon: 'ant-design:setting-outlined',
      onClick: handleSettingLeader.bind(null, row),
    },
    {
      auth: [PerPrefix + PerEnum.SYNC],
      text: '同步',
      icon: 'ant-design:cloud-sync-outlined',
      popConfirm: {
        title: '是否同步用户信息？',
        confirm: handleSync.bind(null, row),
      },
    },
  ];
}
</script>
<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="15"
    :split-handle="false"
    :split-line="false"
    :resizable="true"
    :left-collapsible="false"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <div class="h-full bg-card">
        <OrgTree class="h-full" @select="handleSelect" />
      </div>
    </template>
    <BasicTable class="w-full" table-title="人员管理">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="link"
          @click="handleExportTemplate"
        >
          导出模板
        </Button>
        <ImpExcel
          v-access:code="PerPrefix + PerEnum.ADD"
          date-format="YYYY-MM-DD"
          @success="loadDataSuccess"
        >
          <Button>
            <template #icon>
              <ImportOutlined />
            </template>
            导入Excel
          </Button>
        </ImpExcel>
        <Button
          v-access:code="PerPrefix + PerEnum.SYNC"
          type="primary"
          @click="confirmSyncAll"
        >
          全量同步
        </Button>
        <Button
          v-access:code="PerPrefix + PerEnum.SYNC"
          type="primary"
          :disabled="!currentNode || currentNode.sourceType !== '2'"
          @click="confirmSyncDept"
        >
          同步部门人员
        </Button>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
        >
          新增
        </Button>
      </template>

      <template #status="{ row }">
        <Tag v-if="row.status === 1" color="green">在职</Tag>
        <Tag v-else color="red">离职</Tag>
      </template>
      <template #action="{ row }">
        <VbenTableAction
          :actions="createActions(row)"
          :dropdown-actions="createDropdownActions(row)"
        />
      </template>

      <template #name="{ row }">
        <EmpInfo :no="row.code" :name="row.name">
          <Badge>
            <template #count>
              <WomanOutlined
                v-if="row.sex === 2"
                style="font-size: 12px; color: #f5222d"
              />
              <ManOutlined v-else style="font-size: 12px; color: #1890ff" />
            </template>
            <Avatar :src="row.headImg" @click="previewImageHandle(row.headImg)">
              <template #icon>
                <UserOutlined />
              </template>
            </Avatar>
          </Badge>
          {{ row.name }}
        </EmpInfo>
      </template>

      <template #roles="{ row }">
        <div v-if="row.roles && row.roles.length > 0" class="personal-roles">
          <Popover title="角色详情" placement="left" class="role-details">
            <template #content>
              <div
                class="personal-roles"
                style="width: 300px; max-height: 400px; overflow: auto"
              >
                <div
                  class="mb-2"
                  v-if="
                    row.roles.filter((item: any) => item.type === 0).length > 0
                  "
                >
                  <h3 class="mb-0">人员角色</h3>
                  <Divider
                    style="height: 1px; margin: 0; background-color: #7cb305"
                    orientation="left"
                  />
                  <Tag
                    :color="
                      role.type === 0
                        ? 'green'
                        : role.type === 1
                          ? 'cyan'
                          : 'blue'
                    "
                    class="role-item"
                    :key="role.id || role.name"
                    v-for="role in row.roles.filter(
                      (item: any) => item.type === 0,
                    )"
                  >
                    {{ `${role.companyName || ''} - ${role.name}` }}
                  </Tag>
                </div>

                <div
                  class="mb-2"
                  v-if="
                    row.roles.filter((item: any) => item.type === 1).length > 0
                  "
                >
                  <h3 class="mb-0">公司矩阵角色</h3>
                  <Divider
                    style="height: 1px; margin: 0; background-color: #7cb305"
                    orientation="left"
                  />
                  <Tag
                    :color="
                      role.type === 0
                        ? 'green'
                        : role.type === 1
                          ? 'cyan'
                          : 'blue'
                    "
                    class="role-item"
                    :key="role.id || role.name"
                    v-for="role in row.roles.filter(
                      (item: any) => item.type === 1,
                    )"
                  >
                    {{ `${role.companyName || ''} - ${role.name}` }}
                  </Tag>
                </div>

                <div
                  class="mb-2"
                  v-if="
                    row.roles.filter((item: any) => item.type === 2).length > 0
                  "
                >
                  <h3 class="mb-0">部门矩阵角色</h3>
                  <Divider
                    style="height: 1px; margin: 0; background-color: #7cb305"
                    orientation="left"
                  />
                  <Tag
                    :color="
                      role.type === 0
                        ? 'green'
                        : role.type === 1
                          ? 'cyan'
                          : 'blue'
                    "
                    class="role-item"
                    :key="role.id || role.name"
                    v-for="role in row.roles.filter(
                      (item: any) => item.type === 2,
                    )"
                  >
                    {{ `${role.companyName || ''} - ${role.name}` }}
                  </Tag>
                </div>
              </div>
            </template>
            <div>
              <Tag>角色详情</Tag>
              <Badge
                :count="row.roles.length"
                :number-style="{ backgroundColor: '#52c41a' }"
              />
            </div>
          </Popover>
        </div>
        <div v-else>暂无</div>
      </template>

      <template #leaderName="{ row }">
        <EmpInfo :no="row.leaderCode" :name="row.leaderName" />
      </template>
    </BasicTable>

    <Image
      :width="0"
      :height="0"
      :src="previewImage"
      :preview="{
        visible: previewImageVisible,
        onVisibleChange: previewImageVisibleChange,
      }"
    />
    <PersonalDrawer ref="personalDrawerRef" @success="handleSuccess" />
    <ResetPasswordModal ref="resetPasswordModalRef" />
    <!--    <PersonalSelector @register="registerPersonalModal" @success="handleSettingLeaderSuccess" />-->
    <PersonalSelectorModal
      ref="personalSelectorModalRef"
      @change="handleSettingLeaderSuccess"
    />
  </ColPage>
</template>
