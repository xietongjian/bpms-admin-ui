<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { ColPage } from '@vben/common-ui';

import { FileTextOutlined } from '@ant-design/icons-vue';
import { Button, message, Modal, Tag, Tooltip } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteInstitutionById,
  deleteInstitutionDraft,
  downloadInstitutionFile,
  getInstitutionRelationsByInstitution,
  getInstitutionTableData,
  publishInstitutionVersion,
  revokeInstitution,
} from '#/api/institution/institution';
import { PerEnum } from '#/enums/perEnum';
import InstitutionModal from '#/views/institution/institutionManagement/InstitutionModal.vue';

import InstitutionCategoryTree from '../components/institutionCategoryTree.vue';
import { InstitutionColumns, InstitutionSearchForm } from './schema.data';

defineOptions({ name: 'InstitutionManagement' });
const PerPrefix = 'InstitutionManagement:';

const currentNode = ref<Recordable<any>>({});
const institutionModalRef = ref();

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
  schema: InstitutionSearchForm,
};

const gridOptions: VxeGridProps = {
  columns: InstitutionColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        formValues.categoryId = currentNode.value.id;
        return getInstitutionTableData({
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

async function handleSelect(node: any) {
  currentNode.value = node;
  await tableApi.reload();
}

function handleCreate() {
  if (!currentNode.value.id) {
    return message.warn('请选择制度分类');
  }
  let record = { categoryId: currentNode.value.id };

  institutionModalRef.value.setData(record);
  institutionModalRef.value.setState({
    title: `新增制度`,
  });
  institutionModalRef.value.open();
}

function handleEdit(record: Recordable<any>) {
  institutionModalRef.value.setData(record);
  institutionModalRef.value.setState({
    title: `修改制度`,
  });
  institutionModalRef.value.open();
}

// 对齐原项目：发布/废止前提示关联架构与流程的影响范围
function buildRelationImpactText(
  relations: any[],
  action: 'publish' | 'revoke',
) {
  const list = relations || [];
  if (list.length === 0) return '当前制度尚未关联架构或业务流程。';
  const frameworkCount = list.filter(
    (item) => item.targetType === 'FRAMEWORK',
  ).length;
  const flowCount = list.filter(
    (item) => item.targetType === 'BUSINESS_FLOW',
  ).length;
  const basisCount = list.filter(
    (item) => item.relationType === 'BASIS',
  ).length;
  const targetText = `已关联 ${frameworkCount} 个架构/体系、${flowCount} 个业务流程（强制依据 ${basisCount} 条）`;
  if (action === 'publish') {
    return `${targetText}。发布新版本后，关联流程将进入“待复核”状态，请通知流程负责人确认。`;
  }
  return `${targetText}。废止后关联流程会提示制度已废止，请提前通知流程负责人调整制度依据。`;
}

async function fetchRelations(institutionId: string) {
  try {
    return await getInstitutionRelationsByInstitution(institutionId);
  } catch {
    return [];
  }
}

async function handlePublish(record: Recordable<any>) {
  const versionId = record.draftVersion?.id;
  if (!versionId) {
    message.warning('未找到可发布的草稿版本');
    return;
  }
  const relations = await fetchRelations(record.id);
  Modal.confirm({
    title: '发布确认',
    content: `确定发布【${record.name}】的草稿版本【${record.draftVersion?.versionName || ''}】吗？${buildRelationImpactText(relations, 'publish')}`,
    okText: '发布',
    cancelText: '取消',
    onOk: async () => {
      await publishInstitutionVersion(versionId);
      message.success('发布成功');
      tableApi.reload();
    },
  });
}

async function handleRevoke(record: Recordable<any>) {
  const relations = await fetchRelations(record.id);
  Modal.confirm({
    title: '废止确认',
    content: `确定废止制度【${record.name}】吗？废止后历史版本将保留并标记为已废止。${buildRelationImpactText(relations, 'revoke')}`,
    okText: '废止',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      await revokeInstitution(record.id);
      message.success('制度已废止');
      tableApi.reload();
    },
  });
}

function handleDelete(institution: Recordable<any>) {
  Modal.confirm({
    title: '删除确认',
    content: `确定删除草稿制度【${institution.name}】吗？删除后无法恢复。`,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      await (institution.draftVersion?.id
        ? deleteInstitutionDraft(institution.draftVersion.id)
        : deleteInstitutionById(institution.id));
      message.success('删除成功');
      tableApi.reload();
    },
  });
}

function handleSuccess() {
  tableApi.reload();
}

const downloadingId = ref('');

async function handleDownloadFile(file: Recordable<any>) {
  if (!file?.fileId) return;
  try {
    downloadingId.value = file.fileId;
    const res: any = await downloadInstitutionFile(file.fileId);
    const blob = res instanceof Blob ? res : res?.data;
    if (!(blob instanceof Blob)) {
      message.warning('未获取到文件流');
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.fileName || '制度文件';
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    message.error(String(error));
  } finally {
    downloadingId.value = '';
  }
}

const STATUS_META: Record<number, { text: string; cls: string }> = {
  0: { text: '草稿', cls: 'border-warning/40 bg-warning/10 text-warning' },
  1: { text: '生效中', cls: 'border-success/40 bg-success/10 text-success' },
  2: {
    text: '已废止',
    cls: 'border-destructive/40 bg-destructive/10 text-destructive',
  },
};

// 对齐原项目：按制度状态与草稿标记展示发布/废止/删除操作
function createActions(record) {
  const actions: any[] = [];
  if (record.canEdit !== false) {
    actions.push({
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '修改',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, record),
    });
  }
  if (record.hasDraft) {
    actions.push({
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '发布',
      icon: 'ant-design:upload-outlined',
      onClick: handlePublish.bind(null, record),
    });
  }
  if (record.status === 1) {
    actions.push({
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '废止',
      icon: 'ant-design:stop-outlined',
      danger: true,
      onClick: handleRevoke.bind(null, record),
    });
  }
  if (record.status === 0) {
    actions.push({
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      onClick: handleDelete.bind(null, record),
    });
  }
  return actions;
}
</script>

<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="20"
    :split-handle="false"
    :split-line="false"
    :resizable="true"
    :left-collapsible="false"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <div class="h-full bg-card">
        <InstitutionCategoryTree class="w-full" @select="handleSelect" />
      </div>
    </template>

    <BasicTable table-title="制度管理" class="w-full">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
        >
          新增
        </Button>
      </template>

      <template #currentVersionName="{ row }">
        <span>{{ row.currentVersionName || '-' }}</span>
      </template>

      <template #status="{ row }">
        <div class="flex flex-wrap items-center gap-1">
          <Tag
            class="m-0 border"
            :class="
              STATUS_META[Number(row.status)]?.cls ||
              'border-border bg-muted text-muted-foreground'
            "
          >
            {{ STATUS_META[Number(row.status)]?.text || '草稿' }}
          </Tag>
          <Tag
            v-if="row.hasDraft"
            class="m-0 border border-primary/30 bg-primary/10 text-primary"
          >
            有草稿
          </Tag>
        </div>
      </template>

      <template #effective="{ row }">
        <div class="flex flex-col text-xs leading-5">
          <span>生效：{{ row.effectiveDate || '-' }}</span>
          <span>失效：{{ row.expiryDate || '-' }}</span>
        </div>
      </template>

      <template #privilegeRange="{ row }">
        <Tag
          class="m-0 border"
          :class="
            String(row.privilegeRange) === '2'
              ? 'border-warning/40 bg-warning/10 text-warning'
              : 'border-primary/30 bg-primary/10 text-primary'
          "
        >
          {{ String(row.privilegeRange) === '2' ? '范围内可见' : '公开' }}
        </Tag>
      </template>

      <template #files="{ row }">
        <div v-if="!row.currentFiles?.length" class="text-muted-foreground">
          -
        </div>
        <div v-else class="flex items-center gap-1">
          <Tooltip
            :title="(row.currentFiles || []).map((f) => f.fileName).join('\n')"
          >
            <span
              class="inline-flex max-w-[120px] items-center gap-1 truncate text-primary"
            >
              <FileTextOutlined class="shrink-0" />
              {{ row.currentFiles[0].fileName }}
            </span>
          </Tooltip>
          <Tag
            v-if="row.currentFiles.length > 1"
            class="m-0 border-border bg-muted text-muted-foreground"
          >
            +{{ row.currentFiles.length - 1 }}
          </Tag>
          <Button
            type="link"
            size="small"
            class="px-1"
            :loading="downloadingId === row.currentFiles[0].fileId"
            @click="handleDownloadFile(row.currentFiles[0])"
          >
            下载
          </Button>
        </div>
      </template>

      <template #relations="{ row }">
        <div class="flex items-center justify-center gap-1 text-xs">
          <span
            :class="!row.relationFrameworkCount ? 'text-muted-foreground' : ''"
          >
            架构 {{ row.relationFrameworkCount || 0 }}
          </span>
          <span class="text-muted-foreground">/</span>
          <span :class="!row.relationFlowCount ? 'text-muted-foreground' : ''">
            流程 {{ row.relationFlowCount || 0 }}
          </span>
        </div>
      </template>

      <template #action="{ row }">
        <VbenTableAction :actions="createActions(row)" />
      </template>
    </BasicTable>

    <InstitutionModal ref="institutionModalRef" @success="handleSuccess" />
  </ColPage>
</template>
