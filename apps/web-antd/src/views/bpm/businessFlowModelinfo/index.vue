<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import {
  computed,
  createVNode,
  nextTick,
  onMounted,
  ref,
  shallowRef,
} from 'vue';

import { useAccess } from '@vben/access';
import { ColPage } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import {
  DeleteOutlined,
  ExclamationCircleOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue';
import { BpmnViewer } from '@dragon-x/bpmn-viewer';
import {
  Button,
  Descriptions,
  DescriptionsItem,
  Empty,
  message,
  Modal,
  Space,
  Spin,
  Tooltip,
} from 'ant-design-vue';

import { getBpmnFlowById } from '#/api/bpm/businessflow';
import { getBusinessFlowById } from '#/api/bpm/businessFlowApply';
import {
  deleteByIds,
  getAllBusinessFlowModelinfo,
  getBusinessFlowModelinfoStats,
  saveOrUpdate,
} from '#/api/bpm/businessFlowModelinfo';
import { getById } from '#/api/bpm/framework';
import { IntegralDesigner } from '#/components/LogicFlowDesigner';
// import { useModal } from '@/components/Modal';
// import ModelInfoSelectorModal from '#/components/Selector/src/ModelInfoSelectorModal.vue';
import FlowModelSelectorModal from '#/components/selector/flow-model-selector/SelectorModal.vue';
import { PerEnum } from '#/enums/perEnum';
import {
  detailSchema,
  flowDetailSchema,
} from '#/views/bpm/businessFlow/businessFlowApply.data';
import BpmFrameWorkTree from '#/views/bpm/components/BpmFrameWorkTree.vue';
// import { Description } from '@/components/Description';
import {
  detailSystemViewSchema,
  detailViewSchema,
} from '#/views/bpm/framework/framework.data';

import '#/assets/hilight-js/index.css';
import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';
// import { usePermission } from '@/hooks/web/usePermission';
// import { useDarkModeTheme } from '@/hooks/setting/useDarkModeTheme';

const { isDark } = usePreferences();
const PerPrefix = 'BusinessFlowModelinfo:';
// const { createMessage } = useMessage();
// const { hasPermission } = usePermission();
const { hasAccessByCodes } = useAccess();

const MODEL_STATUS_LABELS: Record<string, string> = {
  '1': '已发布',
  '2': '审批中',
  '3': '已停用',
  '4': '草稿',
};

function escapeCsv(cell: unknown) {
  const text = String(cell ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function handleExportAssociations() {
  try {
    pageLoading.value = true;
    const res = await getAllBusinessFlowModelinfo();
    const payload = res?.data ?? res;
    const list: any[] = payload?.data ?? payload ?? [];
    const headers = [
      '业务流程',
      '审批流程',
      '模型标识(modelKey)',
      '审批流程状态',
      '关联人',
      '关联时间',
    ];
    const rows = list.map((item: any) => [
      item.businessFlowName || '',
      item.modelName || '',
      item.modelKey || '',
      MODEL_STATUS_LABELS[String(item.modelStatus)] ?? item.modelStatus ?? '',
      item.creator || '',
      item.createTime || '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsv(cell)).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(
      new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = '业务流程与审批流程关联清单.csv';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error(error);
    message.error('导出关联清单失败');
  } finally {
    pageLoading.value = false;
  }
}

const modelInfoSelectorModalRef = ref();
const pageLoading = ref(false);
const frameWorkTree = shallowRef<any>();
const stats = ref({
  linkedFlows: 0,
  totalAssociations: 0,
  totalFlows: 0,
  unlinkedFlows: 0,
});

async function loadStats() {
  try {
    const res: any = await getBusinessFlowModelinfoStats();
    const data = res?.data ?? res ?? {};
    stats.value = {
      linkedFlows: Number(data.linkedFlows || 0),
      totalAssociations: Number(data.totalAssociations || 0),
      totalFlows: Number(data.totalFlows || 0),
      unlinkedFlows: Number(data.unlinkedFlows || 0),
    };
  } catch (error) {
    console.error(error);
  }
}

onMounted(loadStats);
const framePageRef = shallowRef<any>();
const viewerRef = shallowRef<any>();

const businessFlowId = ref('');
const selectedBindTarget = ref<Recordable<any>>({});

const selectedNode = ref<Recordable<any>>({});
const showXml = ref(false);
const previewLoading = ref(false);
const infoCollapsed = ref(true);
// 基本信息
const selectedNodeInfo = ref<Record<string, any>>({});
const detailsSchema = computed(() => {
  if (!selectedNode.value.extra) {
    return [];
  }
  if (selectedNode.value.extra.type === '1') return detailSystemViewSchema;
  if (selectedNode.value.extra.type === '2') return detailViewSchema;
  if (selectedNode.value.extra.type === '3') return detailSchema;
  if (selectedNode.value.extra.type === '4') return flowDetailSchema;
  return [];
});

/*  const [
    registerModelInfoSelectorModal,
    { openModal: openModelInfoSelectorModal, setModalProps: setModelInfoSelectorModalProps },
  ] = useModal();*/

// 关联弹窗处理
function handleModelInfoSelector(record: Recordable<any>) {
  businessFlowId.value = record.id;
  selectedBindTarget.value = record;
  modelInfoSelectorModalRef.value.setData({
    record,
    multiple: true,
    selectorProps: {
      selectedList: [],
      multiple: true,
    },
  });
  modelInfoSelectorModalRef.value.setState({
    title: '关联流程',
  });
  modelInfoSelectorModalRef.value.open();
}

// 流程关联
async function handleChange(items: any[]) {
  try {
    pageLoading.value = true;
    let modelInfoIds: string[] = [];
    if (items) {
      modelInfoIds = items.map((item) => item.id);
    }
    const saveData = {
      businessFlowId: businessFlowId.value,
      modelInfoIds,
    };
    const { success, msg } = await saveOrUpdate(saveData);

    // await frameWorkTree.value?.fetch();
    await frameWorkTree.value?.handleReload(selectedBindTarget.value);
  } catch (error) {
    console.error(error);
  } finally {
    pageLoading.value = false;
  }
}

// 移除关联
function handleDelete(node: Recordable<any>) {
  Modal.confirm({
    icon: createVNode(ExclamationCircleOutlined),
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    content: `确定要发布【${node.name}】流程吗？`,
    onOk: async () => {
      try {
        pageLoading.value = true;
        const { success, msg } = await deleteByIds([node.id]);
        if (success) {
          message.success('删除成功！');
          selectedNode.value = {};
        } else {
          message.error(msg);
        }
        // await frameWorkTree.value?.fetch();
        await frameWorkTree.value?.handleDelete(node);
      } catch (error) {
        console.error(error);
      } finally {
        pageLoading.value = false;
      }
    },
  });
}

// 详情
async function handleDetails(node: Recordable<any>) {
  try {
    if (selectedNode.value.id === node.id) {
      return;
    }
    selectedNode.value = node;
    previewLoading.value = true;

    if (node.extra.type === '3') {
      showXml.value = true;
      const res = await getBusinessFlowById({ id: node.id });
      selectedNodeInfo.value = res || {};
      await nextTick();
      if (res?.diagramsInfoXml) {
        viewerRef.value?.createNewProcess(res?.diagramsInfoXml);
      } else {
        viewerRef.value?.getModeler().clear();
      }
      return;
    }
    if (node.extra.type === '4') {
      showXml.value = true;
      const res = await getBpmnFlowById(node.id);
      selectedNodeInfo.value = res || {};
      await nextTick();
      if (res?.modelEditorXml) {
        viewerRef.value?.createNewProcess(res?.modelEditorXml);
      } else {
        viewerRef.value?.getModeler().clear();
      }
      return;
    }
    showXml.value = false;
    const res = await getById({ id: node.id });
    selectedNodeInfo.value = res || {};
    await nextTick();
    const graphData = JSON.parse(res.diagramsInfoXml || '{}');
    setTimeout(() => {
      try {
        framePageRef.value?.importNewData(graphData);
      } catch (error) {
        console.error(error);
      }
    }, 20);
  } finally {
    previewLoading.value = false;
  }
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
      <BpmFrameWorkTree
        ref="frameWorkTree"
        class="w-full h-full"
        type="3"
        :draggable="false"
        searchable
        :max-level="4"
        @select="handleDetails"
      >
        <template #header>
          <Space :size="4">
            <Tooltip
              :title="`业务流程 ${stats.totalFlows} 个，已关联审批流程 ${stats.linkedFlows} 个，未关联 ${stats.unlinkedFlows} 个`"
            >
              <span
                class="cursor-help rounded bg-primary/10 px-2 py-0.5 text-xs text-primary"
              >
                已关联 {{ stats.linkedFlows }}/{{ stats.totalFlows }}
              </span>
            </Tooltip>
            <Tooltip title="导出全部业务流程与审批流程关联清单">
              <Button
                size="small"
                :loading="pageLoading"
                @click="handleExportAssociations"
              >
                导出清单
              </Button>
            </Tooltip>
          </Space>
        </template>
        <template #actions="{ node }">
          <Tooltip
            v-if="
              node.extra?.type === '3' &&
              hasAccessByCodes([PerPrefix + PerEnum.UPDATE])
            "
            title="关联流程"
            placement="bottom"
          >
            <PlusOutlined
              class="m-2"
              style="color: #536dfe; cursor: pointer"
              @click="handleModelInfoSelector(node)"
            />
          </Tooltip>
          <Tooltip
            v-if="
              node.extra?.type === '4' &&
              hasAccessByCodes([PerPrefix + PerEnum.UPDATE])
            "
            title="删除流程"
            placement="bottom"
          >
            <DeleteOutlined
              class="m-2"
              style="color: #ed6f6f; cursor: pointer"
              @click="handleDelete(node)"
            />
          </Tooltip>
        </template>
      </BpmFrameWorkTree>
    </template>
    <div class="h-full bg-card" v-loading="previewLoading">
      <div v-if="selectedNode?.id" class="flex h-full">
        <div
          class="relative h-full w-full min-w-[70%] overflow-hidden p-[10px]"
        >
          <BpmnViewer
            v-if="showXml"
            ref="viewerRef"
            :show-download="selectedNode.extra.type === '3'"
            :file-name="selectedNode.name"
            :theme="isDark ? 'dark' : 'light'"
            translate-prefix="bpmn.information."
          />
          <IntegralDesigner
            v-else
            ref="framePageRef"
            translate-prefix="logicflow.base."
            :editable="false"
            :theme="isDark ? 'dark' : 'light'"
          />
          <div style="line-height: 200px; text-align: center">
            <Spin tip="加载中..." />
          </div>
        </div>
        <div
          class="ml-2 w-[600px] shrink-0 overflow-y-auto p-2 pt-[10px] transition-[width] duration-[250ms]"
          :class="infoCollapsed ? '!w-[40px] text-center' : 'w-[600px]'"
        >
          <Tooltip
            :title="infoCollapsed ? '展开' : '收起'"
            @click="infoCollapsed = !infoCollapsed"
          >
            <span style="cursor: pointer" class="font-bold text-md">
              <MenuFoldOutlined v-show="infoCollapsed" />
              <MenuUnfoldOutlined v-show="!infoCollapsed" />
              基本信息
            </span>
          </Tooltip>

          <Descriptions
            class="mt-2 p-4"
            v-if="!infoCollapsed"
            size="middle"
            :bordered="false"
            :column="1"
          >
            <DescriptionsItem
              v-for="item in detailsSchema"
              :key="item.fieldName || item.label"
              :label="item.label"
            >
              {{ selectedNodeInfo[item.fieldName] }}
            </DescriptionsItem>
          </Descriptions>
        </div>
      </div>

      <div v-else class="p-4 h-full">
        <Empty description="请选择左侧体系/架构进行预览！" />
      </div>
    </div>

    <FlowModelSelectorModal
      ref="modelInfoSelectorModalRef"
      @change="handleChange"
    />
  </ColPage>
</template>
