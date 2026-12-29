<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteClassificationById,
  getInstitutionClassification,
} from '#/api/institution/institution';
import { PerEnum } from '#/enums/perEnum';
import {
  InstitutionalClassificationColumns,
  InstitutionalClassificationSearchForm,
} from '#/views/institution/institutionClassification/schema.data';

import ClassificationModal from './ClassificationModal.vue';

defineOptions({ name: 'InstitutionClassification' });

const PerPrefix = 'InstitutionClassification:';

const classificationModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  submitOnChange: false,
  commonConfig: {
    labelWidth: 60,
  },
  schema: InstitutionalClassificationSearchForm,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
};

const gridOptions: VxeGridProps = {
  checkboxConfig: {
    highlight: true,
    labelField: 'name',
  },
  columns: InstitutionalClassificationColumns,
  columnConfig: { resizable: true },
  pagerConfig: {
    enabled: false,
  },
  rowConfig: {
    keyField: 'id',
    isHover: true,
  },
  treeConfig: {
    parentField: 'pid',
    rowField: 'id',
    transform: true,
  },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getInstitutionClassification(formValues).then((res) => {
          return res;
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function handleCreate() {
  classificationModalRef.value.setData({});
  classificationModalRef.value.setState({ title: '新增制度分类' });
  classificationModalRef.value.open();
}

function handleCreateChild(record: Recordable<any>) {
  classificationModalRef.value.setData({ pid: record.id });
  classificationModalRef.value.setState({
    title: `新增【${record.name}】的子分类`,
  });
  classificationModalRef.value.open();
}

function handleEdit(record: Recordable<any>) {
  classificationModalRef.value.setData(record);
  classificationModalRef.value.setState({ title: '修改制度分类' });
  classificationModalRef.value.open();
}

async function handleDelete(record: Recordable<any>) {
  if (record.children && record.children.length > 0) {
    message.warning('有子分类，不能删除！');
    return;
  }
  return deleteClassificationById(record.id).then(() => tableApi.reload());
}

const getTableActions = (record: Recordable<any>) => [
  {
    auth: [PerPrefix + PerEnum.ADD],
    tooltip: '添加子分类',
    icon: 'ant-design:plus-outlined',
    onClick: () => handleCreateChild(record),
  },
  {
    auth: [PerPrefix + PerEnum.UPDATE],
    tooltip: '修改',
    icon: 'clarity:note-edit-line',
    onClick: () => handleEdit(record),
  },
  {
    auth: [PerPrefix + PerEnum.DELETE],
    tooltip: '删除',
    icon: 'ant-design:delete-outlined',
    danger: true,
    onClick: (e) => e.stopPropagation(),
    popConfirm: {
      title: '是否确认删除',
      confirm: () => handleDelete(record),
      placement: 'left',
    },
  },
];

function handleSuccess() {
  tableApi.reload();
}
</script>

<template>
  <Page auto-content-height>
    <BasicTable table-title="制度分类">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
        >
          新增
        </Button>
      </template>
      <template #permission="{ row }">
        <div class="flex flex-wrap items-center gap-1">
          <Tag
            v-if="row.pathOnly"
            class="m-0 border-border bg-muted text-muted-foreground"
          >
            路径节点
          </Tag>
          <template v-if="Number(row.inheritParent) === 1">
            <Tag class="m-0 border-border bg-muted text-muted-foreground">
              继承上级
            </Tag>
            <span class="text-xs text-muted-foreground">
              {{ row.effectivePermissionSummary || '公开' }}
            </span>
          </template>
          <template v-else-if="String(row.privilegeRange) === '2'">
            <Tag class="m-0 border-warning/40 bg-warning/10 text-warning">
              指定范围
            </Tag>
            <span class="text-xs text-muted-foreground">
              {{ row.permissionSummary || '未配置' }}
            </span>
          </template>
          <Tag v-else class="m-0 border-primary/30 bg-primary/10 text-primary">
            公开
          </Tag>
        </div>
      </template>
      <template #action="{ row }">
        <VbenTableAction :actions="getTableActions(row)" />
      </template>
    </BasicTable>

    <ClassificationModal
      ref="classificationModalRef"
      @success="handleSuccess"
    />
  </Page>
</template>
