<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { reactive, ref } from 'vue';

import { ColPage } from '@vben/common-ui';

import { message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { getModelInfoPageList } from '#/api/flowable/bpmn/modelInfo';
import {
  activateProcessDefinition,
  findHisProcessDefinitionPagerModel,
  loadXmlByProcessDefinitionId,
  suspendProcessDefinition,
} from '#/api/flowoperation/processDefinition';
import { PerEnum } from '#/enums/perEnum';
import FlowCategoryTree from '#/views/components/leftTree/FlowCategoryTree.vue';
import { BpmnPreviewModal } from '#/views/components/preview';
import CodePreviewModal from '#/views/components/preview/codePreview/index.vue';

import EditActivityFormPermissionModal from './EditActivityFormPermissionModal.vue';
import {
  columns,
  hisDefinitionColumns,
  searchFormSchema,
} from './processDefinition.data';

const currentModelInfo = ref<Recordable<any>>({});
const currentCategory = ref<Recordable<any>>({});

const PerPrefix = 'ProcessDefinition:';
const loading = reactive<any>({});

const bpmnPreviewModalRef = ref();
const codePreviewModalRef = ref();
const editActivityFormPermissionModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 90,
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

const gridOptions: VxeGridProps = {
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  border: false,
  keepSource: true,
  autoResize: false,
  stripe: true,
  round: false,
  radioConfig: {
    highlight: true,
    labelField: 'name',
    trigger: 'row',
  },
  expandConfig: {
    trigger: 'row',
    lazy: true,
    toggleMethod: ({ row, expanded }) => {
      if (expanded) {
        tableApi.grid.reloadRowExpand(row);
      }
      return true;
    },
    loadMethod: ({ row }) => {
      return loadSubData(row, 1, 10); // 首次展开加载第一页
    },
  },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        currentModelInfo.value = {};
        formValues.categoryCode = currentCategory.value.code;
        return await getModelInfoPageList({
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

const gridEvents: VxeGridListeners = {
  radioChange: ({ row }) => {
    // clickRow(row);
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });
const expandData = reactive<any>({});
// 加载子表数据
const loadSubData = async (row, currentPage, pageSize) => {
  loading[row.id] = true;
  try {
    const res = await findHisProcessDefinitionPagerModel({
      query: {
        pageNum: currentPage,
        pageSize,
      },
      entity: { key: row.modelKey },
    }); // mockApi(row.id, currentPage, pageSize); // 模拟异步请求
    expandData[row.id] = {
      list: res.rows,
      currentPage,
      pageSize,
      total: res.total,
      loaded: true, // 标记已加载过
    };
  } catch (error) {
    console.error(error);
  } finally {
    loading[row.id] = false;
  }
};

// 子表分页切换
const handlePageChange = (row, currentPage, pageSize) => {
  loadSubData(row, currentPage, pageSize);
};

function createSubGridEvents(row: Recordable<any>): VxeGridListeners {
  return {
    pageChange: ({ currentPage, pageSize }) => {
      handlePageChange(row, currentPage, pageSize);
    },
  };
}
const subGridOptions: VxeGridProps = {
  columns: hisDefinitionColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  border: false,
  keepSource: true,
  autoResize: false,
  stripe: true,
  round: false,
  radioConfig: {
    highlight: true,
    labelField: 'name',
    trigger: 'row',
  },
  proxyConfig: {
    enabled: false,
    /* ajax: {
      query: async ({page}, formValues) => {
        currentModelInfo.value = {};
        return await findHisProcessDefinitionPagerModel({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },*/
  },
};

const createSubGridOptions = (row: Recordable<any>) => {
  return {
    columns: hisDefinitionColumns,
    columnConfig: { resizable: true },
    maxHeight: 350,
    loading: loading[row.id],
    data: expandData[row.id]?.list || [],
    toolbarConfig: { enabled: false },
    pagerConfig: {
      currentPage: expandData[row.id]?.currentPage || 1,
      pageSize: expandData[row.id]?.pageSize || 10,
      total: expandData[row.id]?.total || 0,
      align: 'center',
    },
  };
};

const [SubBasicTable, subTableApi] = useVbenVxeGrid({
  gridOptions: subGridOptions,
});

function createMainActions(row: Recordable<any>) {
  return [
    {
      tooltip: '流程图预览',
      icon: 'ant-design:partition-outlined',
      onClick: handlePreview.bind(null, row),
    },
  ];
}

function createSubActions(
  record: Recordable<any>,
  itemRecord: Recordable<any>,
) {
  return [
    {
      tooltip: '流程图预览',
      icon: 'ant-design:partition-outlined',
      onClick: handleDefPreview.bind(null, itemRecord),
    },
    {
      tooltip: '查看XML',
      icon: 'ant-design:code-outlined',
      onClick: () => handlePreviewXml(itemRecord),
    },
    {
      tooltip: '编辑表单字段权限',
      icon: 'ant-design:edit-outlined',
      onClick: handleEditActivityFormPermission.bind(null, itemRecord),
    },
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      icon: 'ant-design:pause-circle-outlined',
      danger: true,
      tooltip: '挂起',
      ifShow: itemRecord.suspensionState === 1,
      popConfirm: {
        title: '是否确认挂起',
        confirm: handleSuspend.bind(null, record, itemRecord),
        okText: '挂起',
      },
    },
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      icon: 'ant-design:play-circle-outlined',
      tooltip: '激活',
      ifShow: itemRecord.suspensionState === 2,
      popConfirm: {
        title: '是否确认激活',
        confirm: handleActivate.bind(null, record, itemRecord),
        okText: '激活',
      },
    },
  ];
}

function handleEditActivityFormPermission(record: Recordable<any>) {
  editActivityFormPermissionModalRef.value.setData({
    record,
    title: '编辑表单字段权限',
    multi: false,
  });
  editActivityFormPermissionModalRef.value.open();
}

function handlePreview(record: Recordable<any>, e) {
  bpmnPreviewModalRef.value.setData({ modelKey: record.modelKey });
  bpmnPreviewModalRef.value.open();
}

function handleDefPreview(record: Recordable<any>) {
  bpmnPreviewModalRef.value.setData({
    modelKey: record.key,
  });
  bpmnPreviewModalRef.value.open();
}

/**
 * 查看流程定义 XML（对应旧项目 handlePreviewXml）
 * 注意：vben5 的 TableAction onClick 不传事件参数，不能再用 e.stopPropagation()
 */
async function handlePreviewXml(record: Recordable<any>) {
  // 旧项目用 openFullLoading 覆盖接口等待，vben5 用 message.loading 实现同等体验
  const hide = message.loading('正在加载XML...', 0);
  try {
    const modelXml = await loadXmlByProcessDefinitionId({
      processDefinitionId: record.id,
    });
    codePreviewModalRef.value.setData({ code: modelXml, type: 'xml' });
    codePreviewModalRef.value.setState({
      title: `查看【${record.name}】的XML`,
    });
    codePreviewModalRef.value.open();
  } catch (error) {
    console.error(error);
    message.error('加载XML失败');
  } finally {
    if (typeof hide === 'function') hide();
  }
}

async function handleSuspend(
  record: Recordable<any>,
  itemRecord: Recordable<any>,
) {
  // 历史流程定义表可能以 procDefId 作为流程定义ID，优先取 procDefId 兜底
  const id = itemRecord?.procDefId || itemRecord?.id;
  if (!id) {
    message.error('流程定义ID缺失，无法挂起');
    return;
  }
  try {
    const { success, msg } = await suspendProcessDefinition({ id });
    if (success) {
      message.success(msg, 2);
      // 以服务端最新状态刷新子表，避免本地翻转状态与后端不一致
      await loadSubData(
        record,
        expandData[record.id]?.currentPage || 1,
        expandData[record.id]?.pageSize || 10,
      );
    } else {
      message.error(msg, 2);
    }
  } catch (error: any) {
    message.error(error?.message || '挂起失败');
  }
}

async function handleActivate(
  record: Recordable<any>,
  itemRecord: Recordable<any>,
) {
  const id = itemRecord?.procDefId || itemRecord?.id;
  if (!id) {
    message.error('流程定义ID缺失，无法激活');
    return;
  }
  try {
    const { success, msg } = await activateProcessDefinition({ id });
    if (success) {
      message.success(msg, 2);
      await loadSubData(
        record,
        expandData[record.id]?.currentPage || 1,
        expandData[record.id]?.pageSize || 10,
      );
    } else {
      message.error(msg, 2);
    }
  } catch (error: any) {
    message.error(error?.message || '激活失败');
  }
}

function handleSelect(node: any) {
  currentCategory.value = node;
  tableApi.reload();
}
</script>
<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="20"
    :split-handle="false"
    :left-collapsed-width="5"
    :split-line="false"
    :resizable="true"
    :left-collapsible="true"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <div class="h-full bg-card">
        <FlowCategoryTree class="h-full" @select="handleSelect" />
      </div>
    </template>
    <div class="bg-card h-full">
      <BasicTable table-title="流程模板管理">
        <template #action="{ row }">
          <div @click.stop>
            <VbenTableAction align="center" :actions="createMainActions(row)" />
          </div>
        </template>
        <template #name="{ row }">
          {{ row.name }}
        </template>
        <template #statusName="{ row }">
          <Tag v-if="row.status === 2" color="#2db7f5">
            {{ row.statusName }}
          </Tag>
          <Tag v-else-if="row.status === 3" color="#87d068">
            {{ row.statusName }}
          </Tag>
          <Tag v-else-if="row.status === 4" color="#f50">
            {{ row.statusName }}
          </Tag>
          <Tag v-else color="gray">{{ row.statusName }}</Tag>
        </template>
        <template #expandContent="{ row }">
          <SubBasicTable
            :grid-options="createSubGridOptions(row)"
            :grid-events="createSubGridEvents(row)"
          >
            <template #statusName="{ row }">
              <Tag v-if="row.suspensionState === 2" color="red">挂起</Tag>
              <Tag v-else-if="row.suspensionState === 1" color="green">
                激活
              </Tag>
              <Tag v-else color="gray">未知</Tag>
            </template>
            <template #action="{ row: subRow }">
              <VbenTableAction :actions="createSubActions(row, subRow)" />
            </template>
          </SubBasicTable>
        </template>
      </BasicTable>

      <BpmnPreviewModal ref="bpmnPreviewModalRef" />
      <CodePreviewModal ref="codePreviewModalRef" :min-height="200" />
      <EditActivityFormPermissionModal
        ref="editActivityFormPermissionModalRef"
      />
    </div>
  </ColPage>
</template>
