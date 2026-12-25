<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { computed, ref, unref } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { ColPage } from '@vben/common-ui';

import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  Input,
  message,
  Popconfirm,
  Tag,
  Tooltip,
  Tree,
} from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteDocCateById,
  deleteDocManageById,
  getDocCateListData,
  getDocManagePageList,
  updateDocManageStatus,
} from '#/api/base/docManage';
import { PerEnum } from '#/enums/perEnum';
import { listToTree } from '#/utils/helper/treeHelper';

import DocCateModal from './DocCateModal.vue';
import { columns, searchFormSchema } from './docManage.data';
import DocManageDrawer from './DocManageDrawer.vue';

defineOptions({ name: 'DocManage' });

const router = useRouter();
const { hasAccessByCodes } = useAccess();

const PerPrefix = 'DocManage:';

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
    labelField: 'title',
  },
  columns,
  columnConfig: { resizable: true },
  pagerConfig: {
    enabled: true,
  },
  rowConfig: {
    keyField: 'id',
  },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getDocManagePageList({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: {
            ...formValues,
            docCateId: currentNode.value?.id,
          },
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

const treeLoading = ref(true);
const searchValue = ref('');
const docCateDataMap = ref<Record<string, any>>({});
const cateTreeData = ref<any[]>([]);
const currentNode = ref<any>(undefined);
const deleteConfirmKey = ref<string | undefined>(undefined);
const docManageDrawerRef = ref();
const docCateModalRef = ref();

/** 搜索时保留命中的节点及父节点 */
const displayTreeData = computed(() => {
  const keyword = searchValue.value.trim();
  if (!keyword) return cateTreeData.value;
  const filter = (nodes: any[]): any[] => {
    const result: any[] = [];
    for (const node of nodes) {
      const children = node.children ? filter(node.children) : [];
      if (node.cateName?.includes(keyword) || children.length > 0) {
        result.push({ ...node, children });
      }
    }
    return result;
  };
  return filter(cateTreeData.value);
});

function handleCreateCategory(node?: any) {
  unref(docCateModalRef).setData({
    isUpdate: false,
    record: { pid: node?.id },
  });
  unref(docCateModalRef).open();
}

function handleUpdateCategory(node: any) {
  unref(docCateModalRef).setData({
    isUpdate: true,
    record: {
      id: node.id,
      pid: node.pid,
      cateName: node.cateName,
      orderNo: node.orderNo,
    },
  });
  unref(docCateModalRef).open();
}

function handleDeleteConfirmOpenChange(open: boolean) {
  if (!open) deleteConfirmKey.value = undefined;
}

async function handleDeleteCategory(node: any) {
  deleteConfirmKey.value = undefined;
  try {
    const { success, msg } = await deleteDocCateById({ id: node.id });
    if (success) {
      message.success(msg);
      await initDocCateTree();
    } else {
      message.error(msg);
    }
  } finally {
    // noop
  }
}

function handleCreate() {
  unref(docManageDrawerRef).setData({
    isUpdate: false,
    record: { docCateId: (unref(currentNode) as any)?.id },
  });
  unref(docManageDrawerRef).open();
}

function handleEdit(record: Recordable<any>) {
  unref(docManageDrawerRef).setData({
    isUpdate: true,
    record,
  });
  unref(docManageDrawerRef).open();
}

async function handleUpdateDocManageStatus(record: Recordable<any>) {
  const res = await updateDocManageStatus({
    id: record.id,
    status: record.status === 1 ? 0 : 1,
  });
  if (res.success) {
    message.success(res.msg);
    await tableApi.reload();
  } else {
    message.error(res.msg);
  }
}

function handleDoPreview(record: Recordable<any>) {
  const href = router.resolve({
    path: '/helper/docs',
    query: { docId: record.id },
  }).href;
  window.open(href);
}

async function handleDeleteDocManage(record: Recordable<any>) {
  const res = await deleteDocManageById({ id: record.id });
  if (res.success) {
    message.success(res.msg);
    await tableApi.reload();
  } else {
    message.error(res.msg);
  }
}

async function initDocCateTree() {
  treeLoading.value = true;
  try {
    const res = await getDocCateListData();
    const tempCategoryMap: Record<string, any> = {};
    res.forEach((item: any) => {
      tempCategoryMap[item.id] = item;
      item.title = item.cateName;
      item.key = item.id;
    });
    docCateDataMap.value = tempCategoryMap;
    cateTreeData.value = listToTree(res);
  } finally {
    treeLoading.value = false;
  }
}

function handleSuccess() {
  tableApi.reload();
}

function handleCategorySuccess() {
  void initDocCateTree();
}

function handleSelect(keys: any[]) {
  const key = keys?.[0];
  currentNode.value = key ? docCateDataMap.value[key] : undefined;
  void tableApi.reload();
}

function createActions(record: Recordable<any>): any[] {
  return [
    {
      tooltip: '预览',
      icon: 'ant-design:eye-outlined',
      onClick: handleDoPreview.bind(null, record),
    },
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      tooltip: '编辑',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, record),
    },
    {
      tooltip: record.status === 1 ? '禁用' : '启用',
      icon:
        record.status === 1
          ? 'ant-design:stop-outline'
          : 'ant-design:play-circle-outline',
      danger: record.status === 1,
      popConfirm: {
        placement: 'left',
        title: record.status === 1 ? '确定要禁用吗？' : '确定要启用吗？',
        okText: record.status === 1 ? '禁用' : '启用',
        confirm: handleUpdateDocManageStatus.bind(null, record),
      },
    },
    {
      auth: [PerPrefix + PerEnum.DELETE],
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        placement: 'left',
        title: '是否确认删除',
        okText: '删除',
        confirm: handleDeleteDocManage.bind(null, record),
      },
    },
  ];
}

void initDocCateTree();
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
      <div class="flex h-full flex-col bg-card">
        <div class="flex items-center justify-between border-b px-3 py-2">
          <span class="font-semibold">文档分类</span>
          <Button
            v-access:code="PerPrefix + PerEnum.ADD"
            size="small"
            type="primary"
            @click="handleCreateCategory()"
          >
            新增分类
          </Button>
        </div>
        <div class="px-2 pt-2">
          <Input.Search
            v-model:value="searchValue"
            size="small"
            allow-clear
            placeholder="输入节点名称搜索"
          />
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto p-2">
          <Tree
            v-if="displayTreeData.length > 0"
            :block-node="true"
            :tree-data="displayTreeData"
            :field-names="{
              children: 'children',
              title: 'cateName',
              key: 'id',
            }"
            :expanded-keys="cateTreeData.map((x) => x.id)"
            :loading="treeLoading"
            @select="handleSelect"
          >
            <template #title="{ title, dataRef }">
              <span class="inline-flex items-center">
                <span>{{ title }}</span>
                <Tooltip
                  v-if="hasAccessByCodes([PerPrefix + PerEnum.ADD])"
                  placement="top"
                  title="新建子分类"
                >
                  <PlusOutlined
                    class="ml-2"
                    @click.stop="handleCreateCategory(dataRef)"
                  />
                </Tooltip>
                <Tooltip
                  v-if="hasAccessByCodes([PerPrefix + PerEnum.UPDATE])"
                  placement="top"
                  title="编辑分类"
                >
                  <EditOutlined
                    class="ml-2"
                    @click.stop="handleUpdateCategory(dataRef)"
                  />
                </Tooltip>
                <Popconfirm
                  v-if="hasAccessByCodes([PerPrefix + PerEnum.DELETE])"
                  :open="deleteConfirmKey === dataRef.id"
                  title="确定要删除该分类吗？"
                  ok-text="删除"
                  :ok-button-props="{ danger: true }"
                  @open-change="handleDeleteConfirmOpenChange"
                  @confirm="handleDeleteCategory(dataRef)"
                >
                  <Tooltip placement="top" title="删除分类">
                    <DeleteOutlined
                      class="ml-2 text-red-500"
                      @click.stop="deleteConfirmKey = dataRef.id"
                    />
                  </Tooltip>
                </Popconfirm>
              </span>
            </template>
          </Tree>
        </div>
      </div>
    </template>
    <BasicTable table-title="文档列表">
      <template #toolbar-tools>
        <Button
          v-access:code="PerPrefix + PerEnum.ADD"
          type="primary"
          @click="handleCreate"
        >
          新增
        </Button>
      </template>
      <template #docCateId="{ row }">
        {{ docCateDataMap[row.docCateId]?.cateName || '-' }}
      </template>
      <template #status="{ row }">
        <Tag :color="row.status === 1 ? 'green' : 'red'">
          {{ row.status === 1 ? '启用' : '禁用' }}
        </Tag>
      </template>
      <template #action="{ row }">
        <div @click.stop>
          <VbenTableAction :actions="createActions(row)" />
        </div>
      </template>
    </BasicTable>
    <DocManageDrawer ref="docManageDrawerRef" @success="handleSuccess" />
    <DocCateModal ref="docCateModalRef" @success="handleCategorySuccess" />
  </ColPage>
</template>
