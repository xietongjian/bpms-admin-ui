<script lang="ts" setup>
import type {
  FlowOverviewPublishedArchitecture,
  FlowOverviewPublishedData,
  FlowOverviewPublishedDetail,
  FlowOverviewPublishedFlow,
  FlowOverviewPublishedFramework,
  FlowOverviewPublishedRelatedInstitution,
  FlowOverviewPublishedRelatedModel,
  FlowOverviewPublishedSystem,
  FlowOverviewPublishedVersion,
} from '#/api/bpm/flowOverview';

import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import {
  AimOutlined,
  CompressOutlined,
  DownloadOutlined,
  ExpandOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  NodeIndexOutlined,
  ReloadOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  message as createMessage,
  Descriptions,
  DescriptionsItem,
  Empty,
  Space,
  TabPane,
  Tabs,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import {
  getPublishedArchitecture,
  getPublishedFlowDetail,
  getPublishedFlowOverview,
  getPublishedRelatedModel,
} from '#/api/bpm/flowOverview';
import { IntegralDesigner } from '#/components/LogicFlowDesigner';
import {
  importanceLabel as flowImportanceLabel,
  processLevelLabel as flowLevelLabel,
  maturityLabel as flowMaturityLabel,
  processTypeLabel as flowTypeLabel,
  kpiFrequencyLabel as kpiFreqLabel,
} from '#/views/bpm/businessFlow/businessFlowDisplay';
import { formatFlowKpiText } from '#/views/bpm/businessFlow/businessFlowKpi';
import BpmFrameWorkTree from '#/views/bpm/components/BpmFrameWorkTree.vue';
import BpmnPreviewViewer from '#/views/bpm/components/BpmnPreviewViewer.vue';

import PublishedInstitutionPreviewModal from './components/PublishedInstitutionPreviewModal.vue';

import '../../../../components/LogicFlowDesigner/style.css';
import '../../../../assets/hilight-js/index.css';
import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

defineOptions({ name: 'FlowPanoramaPage' });

interface TreeNodeOption {
  id: string;
  name: string;
  isLeaf?: boolean;
  children?: TreeNodeOption[];
  extra: {
    type: string;
    kind: 'approval' | 'flow' | 'framework' | 'system';
    bizId: string;
    code?: string;
    ownerName?: string;
    deptName?: string;
    descr?: string;
    status?: number;
    versionId?: string;
    versionNo?: number;
    publishTime?: string;
    modelKey?: string;
    linkedCount?: number;
    systemId?: string;
    systemName?: string;
    frameworkId?: string;
    frameworkName?: string;
    appSn?: string;
    flowId?: string;
    flowName?: string;
  };
}

const { isDark } = usePreferences();

const frameWorkTree = ref<InstanceType<typeof BpmFrameWorkTree>>();
const designerRef = ref<InstanceType<typeof IntegralDesigner>>();
const bpmnViewerRef = ref<InstanceType<typeof BpmnPreviewViewer>>();

const overviewLoading = ref(false);
const detailLoading = ref(false);
const overview = ref<FlowOverviewPublishedData>(emptyOverview());
const treeData = ref<TreeNodeOption[]>([]);
const selectedNode = ref<null | TreeNodeOption>(null);
const detail = ref<FlowOverviewPublishedDetail | null>(null);
const architecture = ref<FlowOverviewPublishedArchitecture | null>(null);
const approvalPreview = ref<FlowOverviewPublishedRelatedModel | null>(null);
const activeInfoTab = ref('overview');
const infoCollapsed = ref(false);
const isFullscreen = ref(false);
const treeCollapsed = ref(false);
const treeWidth = ref(300);
const resizing = ref(false);

const institutionPreviewOpen = ref(false);
const previewInstitution = ref<FlowOverviewPublishedRelatedInstitution | null>(
  null,
);

function openInstitutionPreview(rel: FlowOverviewPublishedRelatedInstitution) {
  if (!rel?.institutionId) {
    createMessage.warning('该关联制度缺少制度标识，无法查看');
    return;
  }
  previewInstitution.value = rel;
  institutionPreviewOpen.value = true;
}

const detailCache = new Map<string, FlowOverviewPublishedDetail>();
const architectureCache = new Map<string, FlowOverviewPublishedArchitecture>();
const approvalCache = new Map<string, FlowOverviewPublishedRelatedModel>();
let resizeStartX = 0;
let resizeStartWidth = 300;

function emptyOverview(): FlowOverviewPublishedData {
  return {
    statistics: {
      systemCount: 0,
      coveredSystemCount: 0,
      frameworkCount: 0,
      coveredFrameworkCount: 0,
      publishedFlowCount: 0,
      linkedFlowCount: 0,
      unlinkedFlowCount: 0,
      ownerCoveredFlowCount: 0,
      recentPublishedCount: 0,
    },
    systems: [],
  };
}

const statistics = computed(
  () => overview.value.statistics || emptyOverview().statistics,
);
const systems = computed(() => overview.value.systems || []);
const selectedKind = computed(() => selectedNode.value?.extra?.kind || '');
const relatedModels = computed(() => detail.value?.relatedModels || []);
const relatedInstitutions = computed(
  () => detail.value?.relatedInstitutions || [],
);
const publishedVersions = computed(() => detail.value?.publishedVersions || []);
const upstreamFlows = computed(() => detail.value?.upstreamFlows || []);
const downstreamFlows = computed(() => detail.value?.downstreamFlows || []);
const relationCount = computed(
  () => upstreamFlows.value.length + downstreamFlows.value.length,
);

const selectedSystem = computed<FlowOverviewPublishedSystem | undefined>(() => {
  if (selectedKind.value !== 'system') return undefined;
  return systems.value.find(
    (item) => item.id === selectedNode.value?.extra?.bizId,
  );
});

const selectedFramework = computed<FlowOverviewPublishedFramework | undefined>(
  () => {
    if (selectedKind.value !== 'framework') return undefined;
    for (const system of systems.value) {
      const found = (system.frameworks || []).find(
        (item) => item.id === selectedNode.value?.extra?.bizId,
      );
      if (found) return found;
    }
    return undefined;
  },
);

const nodeTypeLabel = computed(() => {
  if (selectedKind.value === 'system') return '流程体系';
  if (selectedKind.value === 'framework') return '流程架构';
  if (selectedKind.value === 'approval') return '关联审批流程';
  return '业务流程';
});

const nodeTagColor = computed(() => {
  if (selectedKind.value === 'system') return 'blue';
  if (selectedKind.value === 'framework') return 'cyan';
  if (selectedKind.value === 'approval') return 'purple';
  return 'green';
});

const headerTitle = computed(() => {
  if (selectedKind.value === 'flow') {
    return detail.value?.name || selectedNode.value?.name || '';
  }
  if (selectedKind.value === 'approval') {
    return approvalPreview.value?.name || selectedNode.value?.name || '';
  }
  return architecture.value?.name || selectedNode.value?.name || '';
});

const currentDiagramState = computed(() => {
  if (selectedKind.value === 'flow') return detail.value?.diagramState;
  if (selectedKind.value === 'approval') {
    return approvalPreview.value?.modelEditorXml ? 'ok' : 'empty';
  }
  return architecture.value?.diagramState;
});

const currentDiagramXml = computed(() => {
  if (selectedKind.value === 'flow') return detail.value?.diagramsInfoXml;
  if (selectedKind.value === 'approval')
    return approvalPreview.value?.modelEditorXml;
  return architecture.value?.diagramsInfoXml;
});

const canRenderDiagram = computed(() => {
  const state = currentDiagramState.value;
  if (state === 'legacy' || state === 'empty') return false;
  return Boolean(currentDiagramXml.value && currentDiagramXml.value.trim());
});

const diagramEmptyText = computed(() => {
  if (selectedKind.value === 'approval') {
    return detailLoading.value ? '加载中...' : '暂无审批流程图';
  }
  if (currentDiagramState.value === 'legacy') {
    return selectedKind.value === 'flow'
      ? '当前版本为旧格式流程图，暂不支持在线预览'
      : '当前架构图为旧格式，暂不支持在线预览';
  }
  if (detailLoading.value) return '加载中...';
  if (selectedKind.value === 'flow') return '暂无已发布流程图';
  return selectedKind.value === 'system'
    ? '该体系暂未绘制体系架构图'
    : '该架构暂未绘制架构图';
});

const exportButtonTip = computed(() => {
  if (canRenderDiagram.value) {
    if (selectedKind.value === 'approval') return '导出审批流程图图片';
    return selectedKind.value === 'flow' ? '导出流程图图片' : '导出架构图图片';
  }
  if (selectedKind.value === 'approval')
    return '当前审批流程暂无可导出的流程图';
  return selectedKind.value === 'flow'
    ? '当前版本暂无可导出的流程图'
    : '当前体系或架构暂无可导出的架构图';
});

const visibleFlows = computed<FlowOverviewPublishedFlow[]>(() => {
  if (selectedKind.value === 'framework') {
    return selectedFramework.value?.flows || [];
  }
  if (selectedKind.value === 'system') {
    const flows: FlowOverviewPublishedFlow[] = [];
    (selectedSystem.value?.frameworks || []).forEach((framework) => {
      flows.push(...(framework.flows || []));
    });
    return flows;
  }
  return [];
});

interface OverviewItem {
  label: string;
  value: string;
}

function pushOverviewItem(
  items: OverviewItem[],
  label: string,
  value?: null | number | string,
) {
  if (value === null || value === undefined) return;
  const text = String(value).trim();
  if (!text) return;
  items.push({ label, value: text });
}

const architectureOverviewItems = computed<OverviewItem[]>(() => {
  const info = architecture.value;
  if (!info) return [];
  const items: OverviewItem[] = [];
  pushOverviewItem(items, '流程层级', info.level);
  pushOverviewItem(
    items,
    selectedKind.value === 'system' ? '体系说明' : '架构描述',
    info.descr,
  );
  pushOverviewItem(items, '流程目的', info.objective);
  pushOverviewItem(items, '流程起点', info.processStart);
  pushOverviewItem(items, '流程终点', info.processEnd);
  pushOverviewItem(items, '流程 KPI', formatFlowKpiText(info.processKpi));
  pushOverviewItem(items, '输入信息', info.inputInfo);
  pushOverviewItem(items, '输出信息', info.outputInfo);
  return items;
});

const flowOverviewItems = computed<OverviewItem[]>(() => {
  const info = detail.value;
  if (!info) return [];
  const items: OverviewItem[] = [];
  if (info.versionNo !== null && info.versionNo !== undefined) {
    items.push({
      label: '当前版本',
      value: `V${info.versionNo}${info.latestPublished ? ' · 当前生效' : ' · 历史版本'}`,
    });
  }
  pushOverviewItem(items, '发布时间', info.publishTime);
  pushOverviewItem(items, '发布人', info.publisher || info.reviewer);
  pushOverviewItem(items, '流程分类', flowTypeLabel(info.processType));
  pushOverviewItem(items, '流程分级', flowLevelLabel(info.processLevel));
  pushOverviewItem(items, '重要程度', flowImportanceLabel(info.importance));
  pushOverviewItem(items, '流程成熟度', flowMaturityLabel(info.maturity));
  pushOverviewItem(items, '生效日期', info.effectiveDate);
  if (info.reviewCycleMonths) {
    items.push({ label: '评审周期', value: `${info.reviewCycleMonths} 个月` });
  }
  pushOverviewItem(items, '下次评审日期', info.nextReviewDate);
  pushOverviewItem(items, '流程描述', info.descr);
  pushOverviewItem(items, '流程目的', info.objective);
  pushOverviewItem(items, '流程起点', info.processStart);
  pushOverviewItem(items, '流程终点', info.processEnd);
  pushOverviewItem(items, '上下游流程', info.nextProcess);
  pushOverviewItem(
    items,
    '上游流程',
    (info.upstreamFlows || [])
      .map((item) => item.name)
      .filter(Boolean)
      .join('、'),
  );
  pushOverviewItem(
    items,
    '下游流程',
    (info.downstreamFlows || [])
      .map((item) => item.name)
      .filter(Boolean)
      .join('、'),
  );
  pushOverviewItem(items, '流程 KPI', formatFlowKpiText(info.processKpi));
  pushOverviewItem(items, 'KPI 目标值', info.kpiTarget);
  pushOverviewItem(items, 'KPI 统计频率', kpiFreqLabel(info.kpiFrequency));
  pushOverviewItem(items, 'KPI 责任人', info.kpiOwner);
  pushOverviewItem(items, '输入信息', info.inputInfo);
  pushOverviewItem(items, '输出信息', info.outputInfo);
  return items;
});

const approvalOverviewItems = computed<OverviewItem[]>(() => {
  const info = approvalPreview.value;
  const nodeExtra = selectedNode.value?.extra;
  const items: OverviewItem[] = [];
  pushOverviewItem(items, '模型名称', info?.name || selectedNode.value?.name);
  pushOverviewItem(items, '模型标识', info?.modelKey || nodeExtra?.modelKey);
  pushOverviewItem(items, '所属应用', info?.appSn || nodeExtra?.appSn);
  const statusVal = info?.status ?? nodeExtra?.status;
  if (statusVal !== undefined && statusVal !== null) {
    pushOverviewItem(items, '发布状态', modelStatusText(statusVal));
  }
  pushOverviewItem(items, '所属业务流程', nodeExtra?.flowName);
  return items;
});

const breadcrumbItems = computed<
  Array<{ label: string; kind?: string; nodeId?: string }>
>(() => {
  const node = selectedNode.value;
  if (!node) return [];
  if (selectedKind.value === 'system') {
    return [
      { label: '业务全景' },
      {
        label: headerTitle.value || node.name,
        kind: 'system',
        nodeId: node.id,
      },
    ];
  }
  if (selectedKind.value === 'framework') {
    return [
      { label: '业务全景' },
      {
        label:
          selectedNode.value?.extra?.systemName ||
          selectedSystem.value?.name ||
          '流程体系',
        kind: 'system',
        nodeId: selectedNode.value?.extra?.systemId,
      },
      {
        label: headerTitle.value || node.name,
        kind: 'framework',
        nodeId: node.id,
      },
    ];
  }
  if (selectedKind.value === 'approval') {
    return [
      { label: '业务全景' },
      {
        label: node.extra?.systemName || '流程体系',
        kind: 'system',
        nodeId: node.extra?.systemId,
      },
      {
        label: node.extra?.frameworkName || '流程架构',
        kind: 'framework',
        nodeId: node.extra?.frameworkId,
      },
      {
        label: node.extra?.flowName || '业务流程',
        kind: 'flow',
        nodeId: node.extra?.flowId,
      },
      {
        label: headerTitle.value || node.name,
        kind: 'approval',
        nodeId: node.id,
      },
    ];
  }
  const systemId = detail.value?.systemId || node.extra?.systemId;
  const frameworkId = detail.value?.frameworkId || node.extra?.frameworkId;
  return [
    { label: '业务全景' },
    {
      label: detail.value?.systemName || node.extra?.systemName || '流程体系',
      kind: 'system',
      nodeId: systemId,
    },
    {
      label:
        detail.value?.frameworkName || node.extra?.frameworkName || '流程架构',
      kind: 'framework',
      nodeId: frameworkId,
    },
    {
      label: detail.value?.name || node.name,
      kind: 'flow',
      nodeId: node.id,
    },
  ];
});

function buildTreeData(data: FlowOverviewPublishedData): TreeNodeOption[] {
  const result: TreeNodeOption[] = [];
  (data.systems || []).forEach((system) => {
    const frameworks: TreeNodeOption[] = (system.frameworks || []).map(
      (framework) => ({
        id: framework.id,
        name: framework.name,
        isLeaf: false,
        extra: {
          type: '2',
          kind: 'framework',
          bizId: framework.id,
          code: framework.code,
          ownerName: framework.ownerName,
          systemId: system.id,
          systemName: system.name,
        },
        children: (framework.flows || []).map((flow) => {
          const relatedNodes: TreeNodeOption[] = (flow.relatedModels || [])
            .filter((model) => model && (model.id || model.modelKey))
            .map((model) => ({
              id: `approval:${flow.id}:${model.id || model.modelKey}`,
              name: model.name || model.modelKey || '审批流程',
              isLeaf: true,
              extra: {
                type: '4',
                kind: 'approval',
                bizId: model.id || '',
                modelKey: model.modelKey,
                appSn: model.appSn,
                status: model.status,
                flowId: flow.id,
                flowName: flow.name,
                systemId: system.id,
                systemName: system.name,
                frameworkId: framework.id,
                frameworkName: framework.name,
              },
            }));
          return {
            id: flow.id,
            name: flow.name,
            isLeaf: relatedNodes.length === 0,
            children: relatedNodes,
            extra: {
              type: '3',
              kind: 'flow',
              bizId: flow.id,
              code: flow.code,
              ownerName: flow.ownerName,
              deptName: flow.deptName,
              status: 1,
              versionId: flow.versionId,
              versionNo: flow.versionNo,
              publishTime: flow.publishTime,
              modelKey: flow.modelKey,
              linkedCount: flow.linkedCount,
              systemId: system.id,
              systemName: system.name,
              frameworkId: framework.id,
              frameworkName: framework.name,
            },
          };
        }),
      }),
    );
    result.push({
      id: system.id,
      name: system.name,
      isLeaf: false,
      extra: {
        type: '1',
        kind: 'system',
        bizId: system.id,
        code: system.code,
        descr: system.descr,
        systemId: system.id,
        systemName: system.name,
      },
      children: frameworks,
    });
  });
  return result;
}

function findFirstFlowNode(nodes: TreeNodeOption[]): null | TreeNodeOption {
  for (const node of nodes) {
    if (node.extra?.kind === 'flow') return node;
    if (node.children?.length) {
      const child = findFirstFlowNode(node.children);
      if (child) return child;
    }
  }
  return null;
}

function findNodeById(
  nodes: TreeNodeOption[],
  id: string,
): null | TreeNodeOption {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

function selectTreeNode(node: null | TreeNodeOption) {
  selectedNode.value = node;
  if (!node) {
    detail.value = null;
    architecture.value = null;
    approvalPreview.value = null;
    return;
  }
  activeInfoTab.value = 'overview';
  frameWorkTree.value?.handleSelect(node);
  if (node.extra?.kind === 'flow') {
    architecture.value = null;
    approvalPreview.value = null;
    loadDetail(node.extra.bizId, node.extra.versionId);
  } else if (node.extra?.kind === 'approval') {
    detail.value = null;
    architecture.value = null;
    loadApprovalPreview(node);
  } else {
    detail.value = null;
    approvalPreview.value = null;
    loadArchitecture(node.extra.bizId);
  }
}

function handleTreeSelect(option: any) {
  selectTreeNode(option as TreeNodeOption);
}

function selectNodeById(nodeId?: string) {
  if (!nodeId) return;
  const node = findNodeById(treeData.value, nodeId);
  if (node) selectTreeNode(node);
}

function handleFitView() {
  if (!canRenderDiagram.value) return;
  if (selectedKind.value === 'approval') {
    bpmnViewerRef.value?.fitView();
    return;
  }
  designerRef.value?.fitView();
}

function selectFrameworkById(frameworkId: string) {
  const node = findNodeById(treeData.value, frameworkId);
  if (node) selectTreeNode(node);
}

function selectFlowById(flowId: string) {
  const node = findNodeById(treeData.value, flowId);
  if (node) selectTreeNode(node);
}

function openRelatedFlow(item: {
  id?: string;
  name?: string;
  published?: boolean;
}) {
  if (!item?.id) return;
  const node = findNodeById(treeData.value, item.id);
  if (node) {
    selectTreeNode(node);
    return;
  }
  createMessage.warning(
    item.published
      ? '当前关联流程不在可见范围或未发布'
      : '该关联流程尚未发布，暂不支持全景查看',
  );
}

function parseGraph(raw: any) {
  if (!raw || !String(raw).trim().startsWith('{')) {
    return { nodes: [], edges: [] };
  }
  try {
    return JSON.parse(String(raw));
  } catch (error) {
    console.error('parse published flow diagram failed', error);
    return { nodes: [], edges: [] };
  }
}

async function loadDetail(flowId: string, versionId?: string) {
  if (!flowId) {
    detail.value = null;
    return;
  }
  const cacheKey = `${flowId}:${versionId || ''}`;
  detailLoading.value = true;
  try {
    let data = detailCache.get(cacheKey);
    if (!data) {
      const res: any = await getPublishedFlowDetail(
        flowId,
        versionId || undefined,
      );
      const payload = res?.data ?? res;
      data = (payload?.data ?? payload) as FlowOverviewPublishedDetail;
      if (data && typeof data === 'object') {
        detailCache.set(cacheKey, data);
      }
    }
    detail.value = data || null;
    await nextTick();
    setTimeout(() => {
      const graph =
        detail.value &&
        detail.value.diagramState !== 'legacy' &&
        detail.value.diagramState !== 'empty'
          ? parseGraph(detail.value.diagramsInfoXml)
          : { nodes: [], edges: [] };
      designerRef.value?.importNewData(graph);
    }, 30);
  } catch (error) {
    console.error(error);
    detail.value = null;
    createMessage.error('加载已发布流程详情失败，可能没有查看权限');
  } finally {
    detailLoading.value = false;
  }
}

async function loadArchitecture(architectureId: string) {
  if (!architectureId) {
    architecture.value = null;
    return;
  }
  detailLoading.value = true;
  try {
    let data = architectureCache.get(architectureId);
    if (!data) {
      const res: any = await getPublishedArchitecture(architectureId);
      const payload = res?.data ?? res;
      data = (payload?.data ?? payload) as FlowOverviewPublishedArchitecture;
      if (data && typeof data === 'object') {
        architectureCache.set(architectureId, data);
      }
    }
    architecture.value = data || null;
    await nextTick();
    setTimeout(() => {
      const graph =
        architecture.value &&
        architecture.value.diagramState !== 'legacy' &&
        architecture.value.diagramState !== 'empty'
          ? parseGraph(architecture.value.diagramsInfoXml)
          : { nodes: [], edges: [] };
      designerRef.value?.importNewData(graph);
    }, 30);
  } catch (error) {
    console.error(error);
    architecture.value = null;
    createMessage.error('加载流程体系或架构图失败，可能没有查看权限');
  } finally {
    detailLoading.value = false;
  }
}

function handleOpenVersion(version: FlowOverviewPublishedVersion) {
  if (
    !selectedNode.value ||
    !version?.id ||
    version.id === detail.value?.versionId
  )
    return;
  loadDetail(selectedNode.value.extra.bizId, version.id);
}

function modelStatusText(status?: number) {
  switch (Number(status)) {
    case 1: {
      return '草稿';
    }
    case 2: {
      return '待发布';
    }
    case 3: {
      return '已发布';
    }
    case 4: {
      return '停用';
    }
    default: {
      return '';
    }
  }
}

function modelStatusColor(status?: number) {
  switch (Number(status)) {
    case 3: {
      return 'green';
    }
    case 2: {
      return 'blue';
    }
    case 4: {
      return 'default';
    }
    default: {
      return 'gold';
    }
  }
}

function openRelatedModelPreview(model: Record<string, any>) {
  if (!model?.id) {
    createMessage.warning('该审批流程缺少模型标识，无法预览');
    return;
  }
  const flowId = detail.value?.flowId || selectedNode.value?.extra?.bizId || '';
  const node = findNodeById(treeData.value, `approval:${flowId}:${model.id}`);
  if (node) {
    selectTreeNode(node);
    return;
  }
  createMessage.warning('未在流程目录中找到该关联审批流程');
}

async function loadApprovalPreview(node: TreeNodeOption) {
  const flowId = node.extra?.flowId || '';
  const modelId = node.extra?.bizId || '';
  if (!flowId || !modelId) {
    approvalPreview.value = null;
    return;
  }
  const cacheKey = `${flowId}:${modelId}`;
  detailLoading.value = true;
  try {
    let data = approvalCache.get(cacheKey);
    if (!data) {
      const res: any = await getPublishedRelatedModel(flowId, modelId);
      const payload = res?.data ?? res;
      data = (payload?.data ?? payload) as FlowOverviewPublishedRelatedModel;
      if (data && typeof data === 'object') {
        approvalCache.set(cacheKey, data);
      }
    }
    approvalPreview.value = data || null;
  } catch (error) {
    console.error(error);
    approvalPreview.value = null;
    createMessage.error('加载关联审批流程失败，可能没有查看权限');
  } finally {
    detailLoading.value = false;
  }
}

async function handleExportImage() {
  if (!canRenderDiagram.value) {
    createMessage.warning('当前暂无可导出的流程图');
    return;
  }
  if (selectedKind.value === 'approval') {
    await bpmnViewerRef.value?.downloadProcess(
      'png',
      headerTitle.value || '关联审批流程',
    );
    return;
  }
  designerRef.value?.exportImage();
}

function handleToggleFullscreen() {
  isFullscreen.value = !isFullscreen.value;
  setTimeout(() => {
    if (!canRenderDiagram.value) return;
    if (selectedKind.value === 'approval') {
      bpmnViewerRef.value?.resizeAndFit();
      return;
    }
    designerRef.value?.importNewData(parseGraph(currentDiagramXml.value));
  }, 80);
}

function startResize(event: PointerEvent) {
  resizing.value = true;
  resizeStartX = event.clientX;
  resizeStartWidth = treeWidth.value;
  window.addEventListener('pointermove', handleResizeMove);
  window.addEventListener('pointerup', stopResize);
}

function handleResizeMove(event: PointerEvent) {
  if (!resizing.value) return;
  const nextWidth = resizeStartWidth + event.clientX - resizeStartX;
  treeWidth.value = Math.min(460, Math.max(240, nextWidth));
}

function stopResize() {
  resizing.value = false;
  window.removeEventListener('pointermove', handleResizeMove);
  window.removeEventListener('pointerup', stopResize);
}

function resetTreeWidth() {
  treeWidth.value = 300;
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) {
    isFullscreen.value = false;
  }
}

async function loadOverview() {
  overviewLoading.value = true;
  try {
    const res: any = await getPublishedFlowOverview();
    const payload = res?.data ?? res;
    const data = (payload?.data ?? payload) as FlowOverviewPublishedData;
    overview.value =
      data && typeof data === 'object'
        ? {
            ...emptyOverview(),
            ...data,
            statistics: { ...emptyOverview().statistics, ...data.statistics },
          }
        : emptyOverview();
    detailCache.clear();
    architectureCache.clear();
    approvalCache.clear();
    treeData.value = buildTreeData(overview.value);
    await nextTick();
    const firstFlow = findFirstFlowNode(treeData.value);
    const initialNode = firstFlow || treeData.value[0] || null;
    selectTreeNode(initialNode);
  } catch (error) {
    console.error(error);
    overview.value = emptyOverview();
    treeData.value = [];
    selectedNode.value = null;
    detail.value = null;
    architecture.value = null;
    approvalPreview.value = null;
    createMessage.error('加载业务全景目录失败');
  } finally {
    overviewLoading.value = false;
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  loadOverview();
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  stopResize();
});
</script>

<template>
  <Page content-class="flow-panorama-page">
    <div class="framework-split-body" v-loading="overviewLoading">
      <div
        v-show="!treeCollapsed"
        class="tree-pane"
        :class="{ 'is-resizing': resizing }"
        :style="{ width: `${treeWidth}px` }"
      >
        <BpmFrameWorkTree
          ref="frameWorkTree"
          title="流程目录"
          :data="treeData"
          :max-level="4"
          :draggable="false"
          searchable
          @select="handleTreeSelect"
        >
          <template #header>
            <span
              class="tree-count whitespace-nowrap text-xs text-muted-foreground"
              >已发布 {{ statistics.publishedFlowCount }} 条</span>
            <Tooltip title="刷新流程目录">
              <Button
                size="small"
                type="text"
                class="tree-icon-btn tree-icon-btn--muted"
                @click="loadOverview"
              >
                <ReloadOutlined />
              </Button>
            </Tooltip>
            <Tooltip title="收起目录">
              <Button
                size="small"
                type="text"
                class="tree-icon-btn tree-icon-btn--muted"
                @click="treeCollapsed = true"
              >
                <MenuFoldOutlined />
              </Button>
            </Tooltip>
          </template>
        </BpmFrameWorkTree>
      </div>

      <div
        v-show="!treeCollapsed"
        class="tree-resizer"
        :class="{ 'is-dragging': resizing }"
        title="拖拽调整目录宽度，双击恢复默认"
        @pointerdown="startResize"
        @dblclick="resetTreeWidth"
      ></div>

      <div v-if="treeCollapsed" class="tree-collapsed-rail">
        <Tooltip title="展开目录" placement="right">
          <Button
            type="text"
            size="small"
            class="tree-expand-btn"
            @click="treeCollapsed = false"
          >
            <MenuUnfoldOutlined />
          </Button>
        </Tooltip>
        <span class="tree-collapsed-title" @click="treeCollapsed = false">流程目录</span>
      </div>

      <div
        class="preview-wrap"
        :class="{
          'is-fullscreen fixed inset-0 z-[2000] !w-full h-screen bg-muted/40 p-2':
            isFullscreen,
        }"
        v-loading="detailLoading"
      >
        <div v-if="!selectedNode" class="bpm-split-empty">
          <div class="bpm-split-empty-icon">
            <NodeIndexOutlined />
          </div>
          <div class="bpm-split-empty-title">请选择左侧流程目录</div>
          <div class="bpm-split-empty-desc">
            查看已发布的体系、架构、业务流程与关联信息。
          </div>
        </div>
        <div
          v-else
          class="preview-shell flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-border bg-card shadow-[0_2px_8px_rgba(15,40,90,0.04)]"
        >
          <div
            class="preview-header shrink-0 border-b border-border px-4 pb-2.5 pt-3"
          >
            <div
              class="preview-breadcrumb mb-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            >
              <template
                v-for="(item, index) in breadcrumbItems"
                :key="`${item.kind || 'node'}-${item.nodeId || item.label}`"
              >
                <span
                  v-if="index > 0"
                  class="breadcrumb-sep text-muted-foreground"
                  >/</span>
                <a
                  v-if="item.nodeId && item.nodeId !== selectedNode?.id"
                  class="breadcrumb-link cursor-pointer text-primary hover:underline"
                  @click="selectNodeById(item.nodeId)"
                >
                  {{ item.label }}
                </a>
                <span
                  v-else
                  class="breadcrumb-current font-medium text-foreground/80"
                  >{{ item.label }}</span>
              </template>
            </div>
            <div
              class="preview-title-row flex flex-wrap items-center justify-between gap-3"
            >
              <div
                class="preview-title-main flex min-w-0 flex-wrap items-center gap-2"
              >
                <Tag :color="nodeTagColor">{{ nodeTypeLabel }}</Tag>
                <span
                  class="preview-title max-w-[460px] truncate text-base font-semibold text-foreground"
                  :title="headerTitle"
                  >{{ headerTitle }}</span>
                <Tag v-if="selectedKind === 'flow'" color="green">已发布</Tag>
                <Tag
                  v-if="selectedKind === 'flow' && detail?.versionNo"
                  color="blue"
                >
                  V{{ detail?.versionNo }}
                </Tag>
                <Tag
                  v-if="
                    selectedKind === 'flow' && detail?.latestPublished === false
                  "
                  color="default"
                >
                  历史版本
                </Tag>
                <Tag
                  v-if="selectedKind === 'approval' && approvalPreview?.status"
                  :color="modelStatusColor(approvalPreview.status)"
                >
                  {{ modelStatusText(approvalPreview.status) }}
                </Tag>
                <Tag
                  v-if="
                    (selectedKind === 'system' ||
                      selectedKind === 'framework') &&
                    architecture?.diagramState === 'legacy'
                  "
                  color="orange"
                >
                  旧格式
                </Tag>
                <Tag
                  v-else-if="
                    (selectedKind === 'system' ||
                      selectedKind === 'framework') &&
                    architecture?.diagramState === 'empty'
                  "
                  color="default"
                >
                  未绘制
                </Tag>
              </div>
              <Space size="small">
                <Tooltip title="适应画布">
                  <Button
                    size="small"
                    :disabled="!canRenderDiagram"
                    @click="handleFitView"
                  >
                    <template #icon><AimOutlined /></template>
                    适应画布
                  </Button>
                </Tooltip>
                <Tooltip
                  v-if="selectedKind !== 'approval'"
                  :title="exportButtonTip"
                >
                  <Button
                    size="small"
                    :disabled="!canRenderDiagram"
                    @click="handleExportImage"
                  >
                    <template #icon><DownloadOutlined /></template>
                    导出图片
                  </Button>
                </Tooltip>
                <Button size="small" @click="handleToggleFullscreen">
                  <template #icon>
                    <CompressOutlined v-if="isFullscreen" />
                    <ExpandOutlined v-else />
                  </template>
                  {{ isFullscreen ? '退出全屏' : '全屏查看' }}
                </Button>
              </Space>
            </div>
            <div
              class="preview-meta-row mt-2 flex flex-wrap gap-x-[18px] gap-y-1.5 text-xs text-muted-foreground"
            >
              <template v-if="selectedKind === 'approval'">
                <span>模型标识：{{
                    approvalPreview?.modelKey ||
                    selectedNode.extra?.modelKey ||
                    '-'
                  }}</span>
                <span>所属应用：{{
                    approvalPreview?.appSn || selectedNode.extra?.appSn || '-'
                  }}</span>
                <span v-if="selectedNode.extra?.flowName">所属业务流程：{{ selectedNode.extra.flowName }}</span>
              </template>
              <template v-else-if="selectedKind === 'flow'">
                <span>编号：{{
                    detail?.code || selectedNode.extra?.code || '-'
                  }}</span>
                <span>负责人：{{
                    detail?.ownerName || selectedNode.extra?.ownerName || '-'
                  }}</span>
                <span v-if="detail?.deptName || selectedNode.extra?.deptName">
                  责任部门：{{
                    detail?.deptName || selectedNode.extra?.deptName
                  }}
                </span>
                <span>发布时间：{{
                    detail?.publishTime ||
                    selectedNode.extra?.publishTime ||
                    '-'
                  }}</span>
              </template>
              <template v-else-if="selectedKind === 'framework'">
                <span>编号：{{
                    architecture?.code || selectedNode.extra?.code || '-'
                  }}</span>
                <span
                  v-if="
                    architecture?.ownerName || selectedNode.extra?.ownerName
                  "
                >
                  负责人：{{
                    architecture?.ownerName || selectedNode.extra?.ownerName
                  }}
                </span>
                <span v-if="architecture?.deptName">责任部门：{{ architecture.deptName }}</span>
                <span>已发布流程：{{
                    selectedFramework?.publishedFlowCount || 0
                  }}
                  条</span>
              </template>
              <template v-else>
                <span>编号：{{
                    architecture?.code || selectedNode.extra?.code || '-'
                  }}</span>
                <span v-if="architecture?.ownerName">负责人：{{ architecture.ownerName }}</span>
                <span v-if="architecture?.deptName">责任部门：{{ architecture.deptName }}</span>
                <span>流程架构：{{ selectedSystem?.frameworkCount || 0 }} 个</span>
                <span>已发布流程：{{
                    selectedSystem?.publishedFlowCount || 0
                  }}
                  条</span>
                <span>已关联审批：{{
                    selectedSystem?.linkedFlowCount || 0
                  }}
                  条</span>
              </template>
            </div>
          </div>

          <div
            class="preview-body flex min-h-0 flex-1 overflow-hidden max-[1300px]:flex-col"
          >
            <div
              class="canvas-area relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden max-[1300px]:w-full max-[1300px]:min-h-[220px] max-[1300px]:basis-1/2"
            >
              <BpmnPreviewViewer
                v-if="selectedKind === 'approval'"
                ref="bpmnViewerRef"
                :xml="approvalPreview?.modelEditorXml || ''"
                :show-download="false"
                :file-name="headerTitle || '关联审批流程'"
                :theme="isDark ? 'dark' : 'light'"
                translate-prefix="bpmn.information."
              />
              <IntegralDesigner
                v-else
                ref="designerRef"
                translate-prefix="logicflow.base."
                :editable="false"
                :auto-fit-on-resize="true"
                :minimap="false"
                :validation-mode="
                  selectedKind === 'flow' ? 'business' : 'architecture'
                "
                :theme="isDark ? 'dark' : 'light'"
              />
              <div
                v-if="!detailLoading && !canRenderDiagram"
                class="canvas-empty pointer-events-none absolute inset-0 flex items-center justify-center bg-card"
              >
                <Empty
                  :image="Empty.PRESENTED_IMAGE_SIMPLE"
                  :description="diagramEmptyText"
                />
              </div>
            </div>

            <div
              class="base-info-box flex flex-col overflow-hidden border-l border-border bg-card transition-[width,flex-basis] max-[1300px]:max-h-[40%] max-[1300px]:w-full max-[1300px]:max-w-none max-[1300px]:flex-[0_0_40%] max-[1300px]:border-l-0 max-[1300px]:border-t"
              :class="{
                'is-collapsed w-11 max-w-11 flex-[0_0_44px] items-center border-l-0 bg-transparent':
                  infoCollapsed,
              }"
            >
              <div
                v-if="!infoCollapsed"
                class="base-info-header flex min-h-[44px] shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2.5"
                title="收起信息"
              >
                <span
                  class="base-info-title inline-flex cursor-pointer select-none items-center gap-1 text-sm font-semibold leading-[22px] text-foreground outline-none transition-colors hover:text-primary focus-visible:text-primary"
                  role="button"
                  tabindex="0"
                  aria-label="收起信息"
                  @click="infoCollapsed = true"
                  @keydown.enter.prevent="infoCollapsed = true"
                >
                  <MenuUnfoldOutlined />
                  <span class="base-info-title-text">基本信息</span>
                </span>
              </div>
              <div
                v-else
                class="base-info-collapsed absolute right-0 top-[68px] flex w-11 cursor-pointer flex-col items-center gap-1.5 rounded-l-[10px] border border-r-0 border-primary/30 bg-gradient-to-b from-[#f7fbff] to-white pb-3.5 pt-2.5 text-foreground/80 shadow-[-2px_4px_12px_rgba(15,40,90,0.1)] transition-all hover:border-[#a6dcff] hover:bg-[#eef7ff] hover:text-primary hover:shadow-[-2px_6px_16px_rgba(0,150,245,0.16)]"
                role="button"
                tabindex="0"
                title="展开信息"
                aria-label="展开信息"
                @click="infoCollapsed = false"
                @keydown.enter.prevent="infoCollapsed = false"
              >
                <MenuFoldOutlined class="base-info-collapsed-icon text-sm" />
                <span
                  class="base-info-collapsed-title select-none whitespace-nowrap text-xs font-medium leading-4 tracking-[3px] [writing-mode:vertical-rl]"
                  >基本信息</span>
              </div>
              <div
                v-show="!infoCollapsed"
                class="base-info-body flex-1 overflow-y-auto px-3 pb-4 pt-2.5"
              >
                <div
                  v-if="selectedKind === 'approval'"
                  class="approval-info-panel pt-2"
                >
                  <Descriptions
                    v-if="approvalOverviewItems.length > 0"
                    :column="1"
                    size="small"
                    bordered
                    class="info-desc [&_.ant-descriptions-item-content]:break-words [&_.ant-descriptions-item-content]:text-xs [&_.ant-descriptions-item-content]:text-foreground [&_.ant-descriptions-item-content]:whitespace-pre-wrap [&_.ant-descriptions-item-label]:w-[92px] [&_.ant-descriptions-item-label]:bg-card [&_.ant-descriptions-item-label]:text-xs [&_.ant-descriptions-item-label]:text-muted-foreground"
                  >
                    <DescriptionsItem
                      v-for="item in approvalOverviewItems"
                      :key="item.label"
                      :label="item.label"
                    >
                      {{ item.value }}
                    </DescriptionsItem>
                  </Descriptions>
                  <div
                    v-else
                    class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                  >
                    暂无审批流程信息
                  </div>
                </div>
                <Tabs
                  v-else
                  v-model:active-key="activeInfoTab"
                  size="small"
                  class="info-tabs [&_.ant-tabs-nav]:!mb-2.5 [&_.ant-tabs-tab]:!py-2 [&_.ant-tabs-tab]:!text-xs"
                >
                  <TabPane key="overview" tab="概览">
                    <template v-if="selectedKind === 'flow'">
                      <Descriptions
                        v-if="flowOverviewItems.length > 0"
                        :column="1"
                        size="small"
                        bordered
                        class="info-desc [&_.ant-descriptions-item-content]:break-words [&_.ant-descriptions-item-content]:text-xs [&_.ant-descriptions-item-content]:text-foreground [&_.ant-descriptions-item-content]:whitespace-pre-wrap [&_.ant-descriptions-item-label]:w-[92px] [&_.ant-descriptions-item-label]:bg-card [&_.ant-descriptions-item-label]:text-xs [&_.ant-descriptions-item-label]:text-muted-foreground"
                      >
                        <DescriptionsItem
                          v-for="item in flowOverviewItems"
                          :key="item.label"
                          :label="item.label"
                        >
                          {{ item.value }}
                        </DescriptionsItem>
                      </Descriptions>
                      <div
                        v-else
                        class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                      >
                        暂无补充说明
                      </div>
                    </template>
                    <template v-else>
                      <Descriptions
                        v-if="architectureOverviewItems.length > 0"
                        :column="1"
                        size="small"
                        bordered
                        class="info-desc [&_.ant-descriptions-item-content]:break-words [&_.ant-descriptions-item-content]:text-xs [&_.ant-descriptions-item-content]:text-foreground [&_.ant-descriptions-item-content]:whitespace-pre-wrap [&_.ant-descriptions-item-label]:w-[92px] [&_.ant-descriptions-item-label]:bg-card [&_.ant-descriptions-item-label]:text-xs [&_.ant-descriptions-item-label]:text-muted-foreground"
                      >
                        <DescriptionsItem
                          v-for="item in architectureOverviewItems"
                          :key="item.label"
                          :label="item.label"
                        >
                          {{ item.value }}
                        </DescriptionsItem>
                      </Descriptions>
                      <div
                        v-else
                        class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                      >
                        暂无说明信息
                      </div>
                    </template>
                  </TabPane>

                  <TabPane v-if="selectedKind === 'system'" key="frameworks">
                    <template #tab>
                      下属架构
                      <span
                        class="tab-count ml-1 inline-flex h-[15px] min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-medium text-primary"
                        >{{ selectedSystem?.frameworks?.length || 0 }}</span>
                    </template>
                    <div
                      v-if="!selectedSystem?.frameworks?.length"
                      class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                    >
                      暂无可见流程架构
                    </div>
                    <div v-else class="entity-list flex flex-col gap-1.5">
                      <div
                        v-for="fw in selectedSystem.frameworks"
                        :key="fw.id"
                        class="entity-list-item flex cursor-pointer items-center justify-between gap-2.5 rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                        @click="selectFrameworkById(fw.id)"
                      >
                        <div class="entity-list-main min-w-0 flex-1">
                          <div
                            class="entity-list-name truncate text-xs font-medium text-foreground"
                            :title="fw.name"
                          >
                            {{ fw.name }}
                          </div>
                          <div
                            class="entity-list-sub mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground"
                          >
                            {{ fw.code || '未编号' }}
                            <span v-if="fw.ownerName">
                              · 负责人：{{ fw.ownerName }}</span>
                          </div>
                        </div>
                        <Tag color="blue">{{ fw.publishedFlowCount }} 条</Tag>
                      </div>
                    </div>
                  </TabPane>

                  <TabPane
                    v-if="
                      selectedKind === 'system' || selectedKind === 'framework'
                    "
                    key="flows"
                  >
                    <template #tab>
                      已发布流程
                      <span
                        class="tab-count ml-1 inline-flex h-[15px] min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-medium text-primary"
                        >{{ visibleFlows.length }}</span>
                    </template>
                    <div
                      v-if="visibleFlows.length === 0"
                      class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                    >
                      暂无可见已发布业务流程
                    </div>
                    <div v-else class="flow-list flex flex-col gap-1.5">
                      <div
                        v-for="flow in visibleFlows"
                        :key="flow.id"
                        class="flow-list-item flex cursor-pointer items-center justify-between gap-2.5 rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                        @click="selectFlowById(flow.id)"
                      >
                        <div class="flow-list-main min-w-0 flex-1">
                          <div
                            class="flow-list-title flex min-w-0 items-center gap-1.5"
                          >
                            <span
                              class="flow-list-name truncate text-xs font-medium text-foreground"
                              :title="flow.name"
                              >{{ flow.name }}</span>
                            <Tag v-if="flow.versionNo" color="blue">
                              V{{ flow.versionNo }}
                            </Tag>
                          </div>
                          <div
                            class="flow-list-meta mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground"
                          >
                            <span>编号：{{ flow.code || '-' }}</span>
                            <span v-if="flow.ownerName">负责人：{{ flow.ownerName }}</span>
                          </div>
                        </div>
                        <Button type="link" size="small">查看</Button>
                      </div>
                    </div>
                  </TabPane>

                  <template v-if="selectedKind === 'flow'">
                    <TabPane key="related">
                      <template #tab>
                        关联审批
                        <span
                          class="tab-count ml-1 inline-flex h-[15px] min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-medium text-primary"
                          >{{ relatedModels.length }}</span>
                      </template>
                      <div
                        v-if="relatedModels.length === 0"
                        class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                      >
                        暂无关联审批流程
                      </div>
                      <div
                        v-else
                        class="related-model-list flex flex-col gap-1.5"
                      >
                        <div
                          v-for="model in relatedModels"
                          :key="model.id || model.modelKey || model.name"
                          class="related-model-item flex cursor-pointer items-center justify-between gap-2.5 rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                          @click="openRelatedModelPreview(model)"
                        >
                          <div class="related-model-main min-w-0 flex-1">
                            <div
                              class="related-model-title flex flex-wrap items-center gap-1.5"
                            >
                              <span
                                class="related-model-name break-words text-xs font-medium text-foreground"
                                >{{ model.name || model.modelKey || '-' }}</span>
                              <Tag
                                v-if="model.status"
                                :color="modelStatusColor(model.status)"
                              >
                                {{ modelStatusText(model.status) }}
                              </Tag>
                            </div>
                            <div
                              class="related-model-meta mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground"
                            >
                              <span v-if="model.modelKey">模型标识：{{ model.modelKey }}</span>
                              <span v-if="model.appSn">所属应用：{{ model.appSn }}</span>
                            </div>
                          </div>
                          <Button type="link" size="small">预览</Button>
                        </div>
                      </div>
                    </TabPane>

                    <TabPane key="institutions">
                      <template #tab>
                        相关制度
                        <span
                          class="tab-count ml-1 inline-flex h-[15px] min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-medium text-primary"
                          >{{ relatedInstitutions.length }}</span>
                      </template>
                      <div
                        v-if="relatedInstitutions.length === 0"
                        class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                      >
                        暂无关联制度
                      </div>
                      <div
                        v-else
                        class="institution-list flex flex-col gap-1.5"
                      >
                        <div
                          v-for="rel in relatedInstitutions"
                          :key="`${rel.institutionId}-${rel.versionId || rel.institutionId}`"
                          class="institution-item is-clickable cursor-pointer rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-[0_1px_4px_rgba(0,150,245,0.08)]"
                          @click="openInstitutionPreview(rel)"
                        >
                          <div
                            class="institution-head flex items-center justify-between gap-2"
                          >
                            <span
                              class="institution-name text-xs font-medium text-foreground"
                            >
                              {{
                                rel.institutionName || rel.institutionId || '-'
                              }}
                            </span>
                            <Space size="small">
                              <Tag
                                :color="
                                  rel.relationType === 'BASIS' ? 'red' : 'blue'
                                "
                              >
                                {{
                                  rel.relationType === 'BASIS'
                                    ? '强制依据'
                                    : '参考'
                                }}
                              </Tag>
                              <Tag v-if="rel.inherited" color="default">
                                继承
                              </Tag>
                            </Space>
                          </div>
                          <div
                            v-if="rel.institutionCode || rel.versionName"
                            class="institution-sub mt-1 text-[11px] text-muted-foreground"
                          >
                            <span v-if="rel.institutionCode">{{
                              rel.institutionCode
                            }}</span>
                            <span v-if="rel.versionName">
                              {{ rel.institutionCode ? ' · ' : '' }}版本：{{
                                rel.versionName
                              }}
                            </span>
                          </div>
                          <div
                            v-if="rel.clauseRef"
                            class="institution-sub mt-1 text-[11px] text-muted-foreground"
                          >
                            条款：{{ rel.clauseRef }}
                          </div>
                          <div
                            v-if="rel.requirementSummary"
                            class="institution-summary mt-1 text-xs leading-[18px] text-foreground/80"
                          >
                            {{ rel.requirementSummary }}
                          </div>
                          <div
                            class="institution-actions mt-1 flex justify-end [&_.ant-btn-link]:!h-[22px] [&_.ant-btn-link]:!px-0.5 [&_.ant-btn-link]:!text-xs"
                          >
                            <Button
                              size="small"
                              type="link"
                              @click.stop="openInstitutionPreview(rel)"
                            >
                              查看制度
                            </Button>
                          </div>
                        </div>
                      </div>
                    </TabPane>

                    <TabPane key="relations">
                      <template #tab>
                        流程关系
                        <span
                          class="tab-count ml-1 inline-flex h-[15px] min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-medium text-primary"
                          >{{ relationCount }}</span>
                      </template>
                      <div
                        class="flow-relation-board grid grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)] items-start gap-2.5"
                      >
                        <div class="flow-relation-col flex flex-col gap-1.5">
                          <div
                            class="flow-relation-col-title text-[11px] font-medium leading-[18px] text-muted-foreground"
                          >
                            上游流程
                          </div>
                          <div
                            v-if="!upstreamFlows.length"
                            class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                          >
                            暂未配置上游流程
                          </div>
                          <div
                            v-for="item in upstreamFlows"
                            :key="`up-${item.id}`"
                            class="flow-relation-node is-clickable cursor-pointer rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                            @click="openRelatedFlow(item)"
                          >
                            <div
                              class="flow-relation-node-name truncate text-xs font-medium leading-[18px] text-foreground"
                              :title="item.name"
                            >
                              {{ item.name }}
                            </div>
                            <div
                              class="flow-relation-node-meta mt-1 flex items-center justify-between gap-1.5 text-[11px] leading-[18px] text-muted-foreground [&_.ant-tag]:m-0 [&_.ant-tag]:text-[11px]"
                            >
                              <span>{{ item.code || '未编号' }}</span>
                              <Tag
                                :color="item.published ? 'green' : 'default'"
                              >
                                {{ item.published ? '已发布' : '未发布' }}
                              </Tag>
                            </div>
                          </div>
                        </div>
                        <div
                          class="flow-relation-current flex flex-col items-center gap-1.5"
                        >
                          <div
                            class="flow-relation-col-title text-[11px] font-medium leading-[18px] text-muted-foreground"
                          >
                            当前流程
                          </div>
                          <div
                            class="flow-relation-node is-current w-full rounded-md border border-primary/40 bg-primary/10 px-2.5 py-2"
                          >
                            <div
                              class="flow-relation-node-name truncate text-xs font-medium leading-[18px] text-foreground"
                              :title="detail?.name"
                            >
                              {{ detail?.name || '-' }}
                            </div>
                            <div
                              class="flow-relation-node-meta mt-1 flex items-center justify-between gap-1.5 text-[11px] leading-[18px] text-muted-foreground [&_.ant-tag]:m-0 [&_.ant-tag]:text-[11px]"
                            >
                              <span>{{ detail?.code || '未编号' }}</span>
                              <Tag color="blue">
                                V{{ detail?.versionNo ?? '-' }}
                              </Tag>
                            </div>
                          </div>
                          <div
                            class="flow-relation-arrow whitespace-nowrap text-center text-[11px] text-muted-foreground"
                          >
                            上游 → 当前 → 下游
                          </div>
                        </div>
                        <div class="flow-relation-col flex flex-col gap-1.5">
                          <div
                            class="flow-relation-col-title text-[11px] font-medium leading-[18px] text-muted-foreground"
                          >
                            下游流程
                          </div>
                          <div
                            v-if="!downstreamFlows.length"
                            class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                          >
                            暂未配置下游流程
                          </div>
                          <div
                            v-for="item in downstreamFlows"
                            :key="`down-${item.id}`"
                            class="flow-relation-node is-clickable cursor-pointer rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                            @click="openRelatedFlow(item)"
                          >
                            <div
                              class="flow-relation-node-name truncate text-xs font-medium leading-[18px] text-foreground"
                              :title="item.name"
                            >
                              {{ item.name }}
                            </div>
                            <div
                              class="flow-relation-node-meta mt-1 flex items-center justify-between gap-1.5 text-[11px] leading-[18px] text-muted-foreground [&_.ant-tag]:m-0 [&_.ant-tag]:text-[11px]"
                            >
                              <span>{{ item.code || '未编号' }}</span>
                              <Tag
                                :color="item.published ? 'green' : 'default'"
                              >
                                {{ item.published ? '已发布' : '未发布' }}
                              </Tag>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div
                        class="flow-relation-tip mt-2.5 rounded-md bg-card px-2 py-1.5 text-[11px] leading-[18px] text-muted-foreground"
                      >
                        上下游关系来源于当前离线发布版本的关联配置，点击已发布的关联流程可跳转查看。
                      </div>
                    </TabPane>

                    <TabPane key="versions">
                      <template #tab>
                        发布版本
                        <span
                          class="tab-count ml-1 inline-flex h-[15px] min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-medium text-primary"
                          >{{ publishedVersions.length }}</span>
                      </template>
                      <div
                        v-if="publishedVersions.length === 0"
                        class="detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
                      >
                        暂无历史发布版本
                      </div>
                      <div v-else class="version-list flex flex-col gap-1.5">
                        <div
                          v-for="version in publishedVersions"
                          :key="version.id"
                          class="version-item cursor-pointer rounded-md border border-border px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                          :class="{
                            'is-current border-primary bg-primary/10':
                              version.id === detail?.versionId,
                          }"
                          @click="handleOpenVersion(version)"
                        >
                          <div class="version-main flex items-center gap-1.5">
                            <span
                              class="version-no text-xs font-semibold text-foreground"
                              >V{{ version.versionNo }}</span>
                            <Tag
                              :color="
                                version.status === 1 ? 'green' : 'default'
                              "
                            >
                              {{ version.status === 1 ? '已发布' : '已归档' }}
                            </Tag>
                            <Tag v-if="version.current" color="blue">
                              当前生效
                            </Tag>
                          </div>
                          <div
                            class="version-meta mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground"
                          >
                            <span>发布时间：{{ version.publishTime || '-' }}</span>
                            <span v-if="version.reviewer">发布人：{{ version.reviewer }}</span>
                          </div>
                        </div>
                      </div>
                    </TabPane>
                  </template>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <PublishedInstitutionPreviewModal
      v-model:open="institutionPreviewOpen"
      :flow-id="detail?.flowId || selectedNode?.extra?.bizId || ''"
      :version-id="detail?.versionId"
      :institution="previewInstitution"
    />
  </Page>
</template>

<style lang="less" scoped>
/* 共享分栏布局样式（树面板 / 拖拽手柄 / 折叠栏） */
@import '../../components/bpmSplitLayout.less';
</style>
