<script lang="ts" setup>
import type {
  FlowOverviewData,
  FlowOverviewFlowGap,
  FlowOverviewSystem,
} from '#/api/bpm/flowOverview';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  ApartmentOutlined,
  BookOutlined,
  CheckCircleOutlined,
  DownloadOutlined,
  FileTextOutlined,
  LinkOutlined,
  NodeIndexOutlined,
  ProjectOutlined,
  ReloadOutlined,
  RightOutlined,
  ShareAltOutlined,
  WarningOutlined,
} from '@ant-design/icons-vue';
import {
  Alert,
  Button,
  message as createMessage,
  Drawer,
  Empty,
  Input,
  Progress,
  Select,
  Space,
  TabPane,
  Tabs,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import { getFlowOverview } from '#/api/bpm/flowOverview';
import {
  flowStatusColor,
  flowStatusText,
} from '#/views/bpm/businessFlow/businessFlowDisplay';

defineOptions({ name: 'FlowOverview' });

const router = useRouter();

const loading = ref(false);
const gapsPanelRef = ref<HTMLElement | null>(null);
const systemDrawerOpen = ref(false);
const currentSystem = ref<FlowOverviewSystem | null>(null);
const activeGapTab = ref('unconfigured');
const gapKeyword = ref('');
const gapSystemFilter = ref<string | undefined>(undefined);

const emptyOverview = (): FlowOverviewData => ({
  statistics: {
    systemCount: 0,
    frameworkCount: 0,
    frameworkWithFlowCount: 0,
    unconfiguredFrameworkCount: 0,
    businessFlowCount: 0,
    publishedCount: 0,
    reviewingCount: 0,
    rejectedCount: 0,
    draftCount: 0,
    linkedFlowCount: 0,
    unlinkedFlowCount: 0,
    associationCount: 0,
    legacyDiagramCount: 0,
    emptyDiagramCount: 0,
    ownerCoveredFlowCount: 0,
  },
  systems: [],
  gaps: {
    unlinkedFlows: [],
    unpublishedFlows: [],
    legacyFlows: [],
    emptyDiagramFlows: [],
    unconfiguredFrameworks: [],
    responsibilityFlows: [],
    institutionReviewFlows: [],
    reviewOverdueFlows: [],
  },
});

const overview = ref<FlowOverviewData>(emptyOverview());

const statistics = computed(() => overview.value.statistics);
const systems = computed(() => overview.value.systems || []);
const gaps = computed(() => overview.value.gaps || emptyOverview().gaps);

const publishedPercent = computed(() => {
  const total = statistics.value.businessFlowCount;
  if (!total) return 0;
  return Math.round((statistics.value.publishedCount / total) * 100);
});

const linkedPercent = computed(() => {
  const total = statistics.value.businessFlowCount;
  if (!total) return 0;
  return Math.round((statistics.value.linkedFlowCount / total) * 100);
});

const diagramOkPercent = computed(() => {
  const total = statistics.value.businessFlowCount;
  if (!total) return 0;
  const okCount = Math.max(
    0,
    total -
      statistics.value.legacyDiagramCount -
      statistics.value.emptyDiagramCount,
  );
  return Math.round((okCount / total) * 100);
});

const frameworkCoveragePercent = computed(() => {
  const total = statistics.value.frameworkCount;
  if (!total) return 0;
  return Math.round((statistics.value.frameworkWithFlowCount / total) * 100);
});

const ownerCoveragePercent = computed(() => {
  const total = statistics.value.businessFlowCount;
  if (!total) return 0;
  return Math.round((statistics.value.ownerCoveredFlowCount / total) * 100);
});

const statCards = computed(() => [
  {
    key: 'system',
    hint: '已配置业务流程的流程架构数量 / 流程架构总数',
    label: '流程体系',
    value: statistics.value.systemCount,
    unit: '个',
    sub: `流程架构 ${statistics.value.frameworkCount} 个 · 已配置 ${statistics.value.frameworkWithFlowCount} 个`,
    icon: ProjectOutlined,
    progress: frameworkCoveragePercent.value,
    progressColor: '#0096F5',
    targetTab: 'unconfigured',
    actionLabel: '查看未配置架构',
  },
  {
    key: 'flow',
    hint: '当前可见范围内业务流程总数，按最新状态统计',
    label: '业务流程',
    value: statistics.value.businessFlowCount,
    unit: '条',
    sub: `草稿 ${statistics.value.draftCount} · 审批中 ${statistics.value.reviewingCount} · 已驳回 ${statistics.value.rejectedCount}`,
    icon: FileTextOutlined,
    targetTab: 'unpublished',
    actionLabel: '查看未发布流程',
  },
  {
    key: 'published',
    hint: '已发布流程数量 / 业务流程总数',
    label: '已发布',
    value: statistics.value.publishedCount,
    unit: '条',
    sub: `未发布 ${statistics.value.draftCount + statistics.value.reviewingCount + statistics.value.rejectedCount} 条 · 发布率 ${publishedPercent.value}%`,
    icon: CheckCircleOutlined,
    progress: publishedPercent.value,
    progressColor: '#0096F5',
    targetTab: 'unpublished',
    actionLabel: '查看未发布流程',
  },
  {
    key: 'linked',
    hint: '已关联审批流程的业务流程数量 / 业务流程总数',
    label: '已关联审批流程',
    value: statistics.value.linkedFlowCount,
    unit: '条',
    sub: `未关联 ${statistics.value.unlinkedFlowCount} 条 · 关联率 ${linkedPercent.value}%`,
    icon: LinkOutlined,
    progress: linkedPercent.value,
    progressColor: '#0096F5',
    targetTab: 'unlinked',
    actionLabel: '查看未关联流程',
  },
  {
    key: 'diagram',
    hint: '流程图状态为 LogicFlow 新格式且非空的流程数量 / 业务流程总数',
    label: '流程图就绪率',
    value: diagramOkPercent.value,
    unit: '%',
    sub: `旧图待重画 ${statistics.value.legacyDiagramCount} 条 · 未绘制 ${statistics.value.emptyDiagramCount} 条`,
    icon: WarningOutlined,
    progress: diagramOkPercent.value,
    progressColor: '#0096F5',
    targetTab: statistics.value.legacyDiagramCount > 0 ? 'legacy' : 'empty',
    actionLabel: '查看流程图缺口',
  },
  {
    key: 'owner',
    hint: '已设置流程负责人的流程数量 / 业务流程总数',
    label: '流程负责人覆盖',
    value: statistics.value.ownerCoveredFlowCount,
    unit: '条',
    sub: `未设置 ${Math.max(0, statistics.value.businessFlowCount - statistics.value.ownerCoveredFlowCount)} 条 · 覆盖率 ${ownerCoveragePercent.value}%`,
    icon: NodeIndexOutlined,
    progress: ownerCoveragePercent.value,
    progressColor: '#0096F5',
    targetTab: 'responsibility',
    actionLabel: '查看责任缺口',
  },
]);

const currentGapFlows = computed<FlowOverviewFlowGap[]>(() => {
  switch (activeGapTab.value) {
    case 'unlinked': {
      return gaps.value.unlinkedFlows || [];
    }
    case 'unpublished': {
      return gaps.value.unpublishedFlows || [];
    }
    case 'responsibility': {
      return gaps.value.responsibilityFlows || [];
    }
    case 'institutionReview': {
      return gaps.value.institutionReviewFlows || [];
    }
    case 'reviewOverdue': {
      return gaps.value.reviewOverdueFlows || [];
    }
    case 'legacy': {
      return gaps.value.legacyFlows || [];
    }
    case 'empty': {
      return gaps.value.emptyDiagramFlows || [];
    }
    default: {
      return [];
    }
  }
});

const gapEmptyText = computed(() => {
  switch (activeGapTab.value) {
    case 'unlinked': {
      return '所有业务流程都已关联审批流程';
    }
    case 'unpublished': {
      return '所有业务流程都已发布';
    }
    case 'responsibility': {
      return '所有业务流程的责任人、责任部门均已配置完整';
    }
    case 'institutionReview': {
      return '暂无因制度换版、废止或过期需要复核的业务流程';
    }
    case 'reviewOverdue': {
      return '暂无超过计划评审日期的业务流程';
    }
    case 'legacy': {
      return '暂无旧格式流程图';
    }
    case 'empty': {
      return '所有业务流程都已绘制流程图';
    }
    default: {
      return '暂无缺口';
    }
  }
});

const hasGapFilter = computed(
  () => !!gapKeyword.value.trim() || !!gapSystemFilter.value,
);

const gapSystemOptions = computed(() => {
  const names = new Set<string>();
  systems.value.forEach((item: any) => {
    if (item?.name) names.add(item.name);
  });
  const allGapList = [
    ...(gaps.value.unlinkedFlows || []),
    ...(gaps.value.unpublishedFlows || []),
    ...(gaps.value.legacyFlows || []),
    ...(gaps.value.emptyDiagramFlows || []),
    ...(gaps.value.unconfiguredFrameworks || []),
    ...(gaps.value.responsibilityFlows || []),
    ...(gaps.value.institutionReviewFlows || []),
    ...(gaps.value.reviewOverdueFlows || []),
  ] as any[];
  allGapList.forEach((item) => {
    if (item?.systemName) names.add(item.systemName);
  });
  return [...names].map((name) => ({ label: name, value: name }));
});

const filteredGapFlows = computed<FlowOverviewFlowGap[]>(() => {
  const keyword = gapKeyword.value.trim().toLowerCase();
  const systemName = gapSystemFilter.value;
  return currentGapFlows.value.filter((item: any) => {
    if (systemName && item.systemName !== systemName) return false;
    if (!keyword) return true;
    const text = [
      item.name,
      item.code,
      item.ownerName,
      item.deptName,
      item.systemName,
      item.frameworkName,
      ...(item.gapReasons || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return text.includes(keyword);
  });
});

const filteredUnconfiguredFrameworks = computed<any[]>(() => {
  const keyword = gapKeyword.value.trim().toLowerCase();
  const systemName = gapSystemFilter.value;
  return (gaps.value.unconfiguredFrameworks || []).filter((item: any) => {
    if (systemName && item.systemName !== systemName) return false;
    if (!keyword) return true;
    const text = [item.name, item.code, item.systemName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return text.includes(keyword);
  });
});

const activeGapCount = computed(() => {
  return activeGapTab.value === 'unconfigured'
    ? filteredUnconfiguredFrameworks.value.length
    : filteredGapFlows.value.length;
});

function coveragePercent(system: FlowOverviewSystem) {
  if (!system.frameworkCount) return 0;
  return Math.round(
    (system.frameworkWithFlowCount / system.frameworkCount) * 100,
  );
}

function gapTagText() {
  if (activeGapTab.value === 'legacy') return '去重画';
  if (activeGapTab.value === 'empty') return '去绘制';
  if (activeGapTab.value === 'unlinked') return '去关联';
  if (activeGapTab.value === 'responsibility') return '去补全';
  if (activeGapTab.value === 'institutionReview') return '去复核';
  if (activeGapTab.value === 'reviewOverdue') return '去评审';
  return '去完善';
}

function gapTagColor() {
  if (activeGapTab.value === 'legacy') return 'red';
  if (activeGapTab.value === 'empty') return 'default';
  if (activeGapTab.value === 'unlinked') return 'orange';
  if (activeGapTab.value === 'responsibility') return 'orange';
  if (activeGapTab.value === 'institutionReview') return 'red';
  if (activeGapTab.value === 'reviewOverdue') return 'orange';
  return 'blue';
}

function formatGapDate(value: any) {
  if (!value) return '';
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return [y, String(m).padStart(2, '0'), String(d).padStart(2, '0')].join(
      '-',
    );
  }
  return String(value).slice(0, 10);
}

function escapeCsv(value: any) {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replaceAll('"', '""')}"`;
}

function gapTypeText() {
  switch (activeGapTab.value) {
    case 'unlinked': {
      return '未关联审批';
    }
    case 'unpublished': {
      return '未发布';
    }
    case 'responsibility': {
      return '责任缺失';
    }
    case 'institutionReview': {
      return '制度待复核';
    }
    case 'reviewOverdue': {
      return '评审逾期';
    }
    case 'legacy': {
      return '旧图待重画';
    }
    default: {
      return '未绘制';
    }
  }
}

function handleExportGaps() {
  const rows: any[] = [];
  if (activeGapTab.value === 'unconfigured') {
    filteredUnconfiguredFrameworks.value.forEach((item: any) => {
      rows.push([
        '未配置架构',
        item.name || '',
        item.systemName || '',
        item.name || '',
        '-',
        '-',
        item.code || '',
        '去配置',
        '',
        item.deptName || '',
        formatGapDate(item.nextReviewDate),
      ]);
    });
  } else {
    filteredGapFlows.value.forEach((item: any) => {
      rows.push([
        gapTypeText(),
        item.name || '',
        item.systemName || '',
        item.frameworkName || '',
        flowStatusText(item.status),
        item.ownerName || '',
        item.code || '',
        gapTagText(),
        (item.gapReasons || []).join('；'),
        item.deptName || '',
        formatGapDate(item.nextReviewDate),
      ]);
    });
  }
  if (rows.length === 0) {
    createMessage.warning('当前筛选条件下没有可导出的治理项');
    return;
  }
  const headers = [
    '缺口类型',
    '名称',
    '所属体系',
    '所属架构',
    '流程状态',
    '负责人',
    '编号',
    '建议动作',
    '缺口原因',
    '责任部门',
    '下次评审日期',
  ];
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsv(cell)).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = '业务流程治理清单.csv';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function handleStatCardClick(card: { targetTab?: string }) {
  if (!card?.targetTab) return;
  activeGapTab.value = card.targetTab;
  gapsPanelRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function openSystem(system: FlowOverviewSystem) {
  currentSystem.value = system;
  systemDrawerOpen.value = true;
}

function goBusinessFlow(query: Record<string, any> = {}) {
  systemDrawerOpen.value = false;
  void router.push({ path: '/bpm/businessFlow', query });
}

function goBusinessModeling() {
  void router.push({ path: '/bpm/businessFlow' });
}

function goFlowRelation() {
  void router.push({ path: '/bpm/businessFlow/relation' });
}

function goBusinessDict() {
  void router.push({ path: '/bpm/businessFlow/dict' });
}

function goFramework() {
  void router.push({ path: '/bpm/framework' });
}

const loadError = ref('');
async function loadOverview() {
  try {
    loading.value = true;
    loadError.value = '';
    const res = await getFlowOverview();
    overview.value = res || emptyOverview();
  } catch (error) {
    console.error(error);
    loadError.value = '加载业务统计数据失败，请检查网络或稍后重试';
    createMessage.error('加载业务统计数据失败');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadOverview();
});
</script>

<template>
  <Page content-class="flow-overview-page overflow-auto bg-muted/40 p-4">
    <div v-loading="loading" class="overview-shell min-h-full">
      <div
        class="overview-hero flex flex-wrap items-start justify-between gap-4 rounded-[10px] border border-border bg-gradient-to-r from-card via-primary/5 to-primary/10 px-6 py-5"
      >
        <div class="hero-left">
          <div
            class="hero-badge mb-2 inline-flex items-center rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"
          >
            管理驾驶舱 · 业务统计
          </div>
          <div
            class="hero-title text-[22px] font-bold leading-[30px] text-foreground"
          >
            业务统计
          </div>
          <div class="hero-subtitle mt-1 text-[13px] text-muted-foreground">
            从管理视角查看流程发布、体系覆盖、审批关联、流程图就绪度与治理缺口
          </div>
        </div>
        <Space class="hero-actions pt-1" :size="8" wrap>
          <Button :loading="loading" @click="loadOverview">
            <template #icon><ReloadOutlined /></template>
            刷新数据
          </Button>
          <Button @click="goBusinessModeling">
            <template #icon><ApartmentOutlined /></template>
            进入业务建模
          </Button>
          <Button @click="goFlowRelation">
            <template #icon><ShareAltOutlined /></template>
            流程链路
          </Button>
          <Button @click="goBusinessDict">
            <template #icon><BookOutlined /></template>
            业务字典
          </Button>
          <Button type="primary" @click="goFramework">
            <template #icon><NodeIndexOutlined /></template>
            流程体系管理
          </Button>
        </Space>
      </div>

      <div
        class="stats-grid mb-4 grid grid-cols-6 gap-3 max-[1500px]:grid-cols-3 max-[768px]:grid-cols-2"
      >
        <div
          v-for="card in statCards"
          :key="card.key"
          class="stat-card group relative flex min-h-[142px] flex-col overflow-hidden rounded-lg border border-border bg-card px-4 pb-3 pt-3.5 before:absolute before:left-0 before:top-0 before:h-[3px] before:w-full before:bg-primary before:content-['']"
          :class="{
            'stat-card-clickable cursor-pointer transition-[border-color,box-shadow] duration-200 hover:border-primary/50 hover:shadow-md':
              !!card.targetTab,
          }"
          :title="card.targetTab ? card.actionLabel : undefined"
          @click="handleStatCardClick(card)"
        >
          <div class="stat-card-top flex items-center justify-between">
            <Tooltip :title="card.hint" placement="top">
              <span
                class="stat-label is-hint cursor-help text-xs text-muted-foreground underline decoration-dotted decoration-transparent underline-offset-2 hover:decoration-muted-foreground"
                >{{ card.label }}</span>
            </Tooltip>
            <span
              class="stat-icon inline-flex h-[26px] w-[26px] items-center justify-center rounded-md bg-primary/5 text-sm text-primary"
            >
              <component :is="card.icon" />
            </span>
          </div>
          <div
            class="stat-value mt-1.5 text-[26px] font-bold leading-[34px] text-foreground"
          >
            {{ card.value
            }}<span
              class="stat-unit ml-0.5 text-xs font-normal text-muted-foreground"
              >{{ card.unit }}</span>
          </div>
          <div
            class="stat-sub mt-0.5 min-h-8 flex-1 text-[11px] leading-4 text-muted-foreground"
          >
            {{ card.sub }}
          </div>
          <div v-if="card.progress !== undefined" class="stat-progress pt-1.5">
            <Progress
              :percent="card.progress"
              :show-info="false"
              :stroke-color="card.progressColor || '#0096F5'"
              size="small"
            />
          </div>
          <div
            v-if="card.targetTab"
            class="stat-link mt-1.5 inline-flex items-center gap-1 text-[11px] leading-4 text-primary group-hover:text-primary [&_.anticon]:text-[9px]"
          >
            {{ card.actionLabel }}
            <RightOutlined />
          </div>
        </div>
      </div>

      <Alert
        v-if="loadError"
        class="overview-load-error mb-4"
        type="error"
        show-icon
        :message="loadError"
        description="可点击右上角“刷新数据”重试，或稍后再试。"
      />

      <div class="overview-main flex items-start gap-4 max-[1200px]:flex-col">
        <div
          class="panel-card systems-panel min-w-0 flex-1 rounded-lg border border-border bg-card p-4"
        >
          <div class="panel-header mb-3 flex items-start justify-between gap-3">
            <div>
              <div
                class="panel-title text-[15px] font-semibold text-foreground"
              >
                流程体系全景
              </div>
              <div class="panel-desc mt-0.5 text-xs text-muted-foreground">
                点击体系卡片查看架构清单；点击架构可进入业务建模页面继续查看或补齐业务流程
              </div>
            </div>
            <Tag color="blue">{{ systems.length }} 个体系</Tag>
          </div>

          <div v-if="!loading && systems.length === 0" class="panel-empty py-8">
            <Empty description="暂无流程体系数据" />
          </div>

          <div
            v-else
            class="systems-grid grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-3 max-[768px]:grid-cols-1"
          >
            <div
              v-for="(system, index) in systems"
              :key="system.id"
              class="system-card cursor-pointer rounded-lg border border-border bg-muted/30 p-3.5 transition-all duration-200 hover:-translate-y-px hover:border-primary/50 hover:shadow-md"
              :class="{
                'system-card-pending bg-card': system.businessFlowCount === 0,
              }"
              @click="openSystem(system)"
            >
              <div class="system-card-head flex items-center gap-2">
                <div
                  class="system-index inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary"
                >
                  {{ String(index + 1).padStart(2, '0') }}
                </div>
                <div class="system-name-wrap min-w-0 flex-1">
                  <div
                    class="system-name truncate text-sm font-semibold text-foreground"
                    :title="system.name"
                  >
                    {{ system.name }}
                  </div>
                  <div
                    class="system-code mt-0.5 text-[11px] text-muted-foreground"
                  >
                    {{ system.code || '未设置体系编号' }}
                  </div>
                </div>
                <Tag v-if="system.businessFlowCount === 0" color="default">
待建设
</Tag>
                <Tag
                  v-else-if="system.publishedCount === system.businessFlowCount"
                  color="green"
                >
                  已发布
                </Tag>
                <Tag v-else color="blue">建设中</Tag>
              </div>

              <div
                class="system-metrics mt-2.5 grid grid-cols-4 gap-1 border-y border-dashed border-border py-2"
              >
                <div class="metric-item flex flex-col items-center">
                  <span
                    class="metric-value text-base font-bold leading-[22px] text-foreground"
                    >{{ system.frameworkCount }}</span>
                  <span class="metric-label text-[11px] text-muted-foreground">流程架构</span>
                </div>
                <div class="metric-item">
                  <span class="metric-value">{{
                    system.businessFlowCount
                  }}</span>
                  <span class="metric-label">业务流程</span>
                </div>
                <div class="metric-item">
                  <span class="metric-value">{{ system.publishedCount }}</span>
                  <span class="metric-label">已发布</span>
                </div>
                <div class="metric-item">
                  <span class="metric-value">{{ system.linkedFlowCount }}</span>
                  <span class="metric-label">已关联</span>
                </div>
              </div>

              <div class="progress-block mt-2.5">
                <div
                  class="progress-label-row mb-0.5 flex items-center justify-between text-[11px] text-muted-foreground [&>b]:font-semibold [&>b]:text-foreground"
                >
                  <span title="已配置业务流程的流程架构数量 / 流程架构总数">架构已配置率</span>
                  <b>{{ coveragePercent(system) }}%</b>
                </div>
                <Progress
                  :percent="coveragePercent(system)"
                  :show-info="false"
                  :stroke-color="
                    coveragePercent(system) >= 80 ? '#00b42a' : '#0096F5'
                  "
                  size="small"
                />
              </div>

              <div
                class="system-feedback mt-2 flex min-h-6 flex-wrap gap-1 [&_.ant-tag]:mr-0 [&_.ant-tag]:text-[11px]"
              >
                <Tag
                  v-if="
                    system.frameworkCount - system.frameworkWithFlowCount > 0
                  "
                  color="default"
                >
                  未配置业务流程
                  {{ system.frameworkCount - system.frameworkWithFlowCount }}
                </Tag>
                <Tag
                  v-if="system.businessFlowCount - system.linkedFlowCount > 0"
                  color="orange"
                >
                  未关联审批
                  {{ system.businessFlowCount - system.linkedFlowCount }}
                </Tag>
                <Tag v-if="system.legacyDiagramCount > 0" color="red">
                  旧图 {{ system.legacyDiagramCount }}
                </Tag>
                <Tag v-if="system.emptyDiagramCount > 0" color="default">
                  未绘制 {{ system.emptyDiagramCount }}
                </Tag>
              </div>
            </div>
          </div>
        </div>

        <div ref="gapsPanelRef" class="panel-card gaps-panel">
          <div class="panel-header">
            <div>
              <div class="panel-title">治理缺口与待办</div>
              <div class="panel-desc">按缺口类型定位到具体架构或业务流程</div>
            </div>
            <Space size="small">
              <Button size="small" @click="handleExportGaps">
                <template #icon><DownloadOutlined /></template>
                导出清单
              </Button>
              <Button size="small" type="link" @click="loadOverview">
刷新
</Button>
            </Space>
          </div>

          <div class="gap-filters mb-1.5 flex items-center gap-1.5">
            <Input
              v-model:value="gapKeyword"
              allow-clear
              size="small"
              placeholder="搜索流程 / 架构 / 负责人"
              class="gap-keyword-input min-w-0 flex-1"
            />
            <Select
              v-model:value="gapSystemFilter"
              allow-clear
              size="small"
              placeholder="全部体系"
              :options="gapSystemOptions"
              class="gap-system-select w-[120px] shrink-0"
            />
          </div>

          <Tabs
            v-model:active-key="activeGapTab"
            size="small"
            class="gap-tabs [&_.ant-tabs-tab]:!px-0 [&_.ant-tabs-tab]:!text-xs"
          >
            <TabPane key="unconfigured">
              <template #tab>
                未配置架构
                <span
                  class="tab-count ml-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-muted/40 px-1 text-[11px] text-foreground/75"
                  >{{ gaps.unconfiguredFrameworks.length }}</span>
              </template>
            </TabPane>
            <TabPane key="unlinked">
              <template #tab>
                未关联审批
                <span class="tab-count">{{ gaps.unlinkedFlows.length }}</span>
              </template>
            </TabPane>
            <TabPane key="unpublished">
              <template #tab>
                未发布
                <span class="tab-count">{{
                  gaps.unpublishedFlows.length
                }}</span>
              </template>
            </TabPane>
            <TabPane key="responsibility">
              <template #tab>
                责任缺失
                <span class="tab-count">{{
                  (gaps.responsibilityFlows || []).length
                }}</span>
              </template>
            </TabPane>
            <TabPane key="institutionReview">
              <template #tab>
                制度待复核
                <span class="tab-count">{{
                  (gaps.institutionReviewFlows || []).length
                }}</span>
              </template>
            </TabPane>
            <TabPane key="reviewOverdue">
              <template #tab>
                评审逾期
                <span class="tab-count">{{
                  (gaps.reviewOverdueFlows || []).length
                }}</span>
              </template>
            </TabPane>
            <TabPane key="legacy">
              <template #tab>
                旧图待重画
                <span class="tab-count">{{ gaps.legacyFlows.length }}</span>
              </template>
            </TabPane>
            <TabPane key="empty">
              <template #tab>
                未绘制
                <span class="tab-count">{{
                  gaps.emptyDiagramFlows.length
                }}</span>
              </template>
            </TabPane>
          </Tabs>

          <div
            class="gap-result-summary mb-1.5 text-[11px] leading-4 text-muted-foreground"
          >
            当前 {{ activeGapCount }} 项<span v-if="hasGapFilter">（已按条件筛选）</span>
          </div>

          <div class="gap-list min-h-0 flex-1 overflow-y-auto pr-0.5">
            <template v-if="activeGapTab === 'unconfigured'">
              <div v-if="activeGapCount === 0" class="gap-empty py-6">
                <Empty
                  :image="Empty.PRESENTED_IMAGE_SIMPLE"
                  :description="
                    hasGapFilter ? '无匹配的治理项' : '所有架构都已配置业务流程'
                  "
                />
              </div>
              <div
                v-for="item in filteredUnconfiguredFrameworks"
                :key="item.id"
                class="gap-item mb-1.5 flex cursor-pointer items-center justify-between gap-2 rounded-md border border-transparent bg-muted/40 px-2.5 py-[9px] transition-all hover:border-primary/40 hover:bg-primary/5"
                @click="goBusinessFlow({ frameworkId: item.id })"
              >
                <div class="gap-item-main min-w-0 flex-1">
                  <div
                    class="gap-item-title truncate text-[13px] font-medium text-foreground"
                    :title="item.name"
                  >
                    {{ item.name }}
                  </div>
                  <div
                    class="gap-item-sub mt-0.5 truncate text-[11px] text-muted-foreground"
                  >
                    {{ item.systemName || '未归属体系' }} ·
                    {{ item.code || '未编号' }}
                  </div>
                </div>
                <Tag color="default">去配置</Tag>
              </div>
            </template>

            <template v-else>
              <div v-if="activeGapCount === 0" class="gap-empty py-6">
                <Empty
                  :image="Empty.PRESENTED_IMAGE_SIMPLE"
                  :description="hasGapFilter ? '无匹配的治理项' : gapEmptyText"
                />
              </div>
              <div
                v-for="item in filteredGapFlows"
                :key="item.id"
                class="gap-item mb-1.5 flex cursor-pointer items-center justify-between gap-2 rounded-md border border-transparent bg-muted/40 px-2.5 py-[9px] transition-all hover:border-primary/40 hover:bg-primary/5"
                @click="
                  goBusinessFlow({
                    flowId: item.id,
                    frameworkId: item.frameworkId,
                  })
                "
              >
                <div class="gap-item-main">
                  <div class="gap-item-title" :title="item.name">
                    {{ item.name }}
                    <Tag :color="flowStatusColor(item.status)" class="ml-1">
                      {{ flowStatusText(item.status) }}
                    </Tag>
                  </div>
                  <div
                    class="gap-item-sub mt-0.5 truncate text-[11px] text-muted-foreground"
                  >
                    {{ item.systemName || '未归属体系' }} /
                    {{ item.frameworkName || '未归属架构' }}
                    <span v-if="item.ownerName"> · {{ item.ownerName }}</span>
                    <span v-if="item.deptName"> · {{ item.deptName }}</span>
                  </div>
                  <div
                    v-if="item.gapReasons?.length"
                    class="gap-item-sub gap-item-reason text-amber-500"
                    :title="item.gapReasons.join('；')"
                  >
                    {{ item.gapReasons.join('；') }}
                  </div>
                </div>
                <Tag :color="gapTagColor()">{{ gapTagText() }}</Tag>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <Drawer
      v-model:open="systemDrawerOpen"
      :title="currentSystem?.name || '流程体系详情'"
      :width="760"
      placement="right"
    >
      <template v-if="currentSystem">
        <div
          class="drawer-summary rounded-lg border border-border bg-muted/30 px-3.5 py-3"
        >
          <div
            class="drawer-summary-head flex items-start justify-between gap-3"
          >
            <div>
              <div class="drawer-system-code text-xs text-muted-foreground">
                {{ currentSystem.code || '未设置体系编号' }}
              </div>
              <div
                class="drawer-system-desc mt-1 text-[13px] leading-5 text-foreground/75"
              >
                {{ currentSystem.descr || '暂无体系描述' }}
              </div>
            </div>
            <Space>
              <Button
                size="small"
                @click="goBusinessFlow({ systemId: currentSystem.id })"
              >
                查看该体系业务流程
              </Button>
            </Space>
          </div>
          <div
            class="drawer-stat-row mt-3.5 grid grid-cols-5 gap-2 border-t border-dashed border-border pt-3 max-[768px]:grid-cols-3"
          >
            <div
              class="drawer-stat flex flex-col items-center [&>b]:text-lg [&>b]:text-foreground [&>span]:mt-0.5 [&>span]:text-[11px] [&>span]:text-muted-foreground"
            >
              <b>{{ currentSystem.frameworkCount }}</b><span>流程架构</span>
            </div>
            <div
              class="drawer-stat flex flex-col items-center [&>b]:text-lg [&>b]:text-foreground [&>span]:mt-0.5 [&>span]:text-[11px] [&>span]:text-muted-foreground"
            >
              <b>{{ currentSystem.frameworkWithFlowCount }}</b><span>已配置架构</span>
            </div>
            <div
              class="drawer-stat flex flex-col items-center [&>b]:text-lg [&>b]:text-foreground [&>span]:mt-0.5 [&>span]:text-[11px] [&>span]:text-muted-foreground"
            >
              <b>{{ currentSystem.businessFlowCount }}</b><span>业务流程</span>
            </div>
            <div
              class="drawer-stat flex flex-col items-center [&>b]:text-lg [&>b]:text-foreground [&>span]:mt-0.5 [&>span]:text-[11px] [&>span]:text-muted-foreground"
            >
              <b>{{ currentSystem.publishedCount }}</b><span>已发布</span>
            </div>
            <div
              class="drawer-stat flex flex-col items-center [&>b]:text-lg [&>b]:text-foreground [&>span]:mt-0.5 [&>span]:text-[11px] [&>span]:text-muted-foreground"
            >
              <b>{{ currentSystem.linkedFlowCount }}</b><span>已关联审批</span>
            </div>
          </div>
        </div>

        <div
          class="drawer-section-title mb-2 text-sm font-semibold text-foreground"
        >
          架构清单（{{ currentSystem.frameworks.length }}）
        </div>
        <div v-if="currentSystem.frameworks.length === 0" class="gap-empty">
          <Empty
            :image="Empty.PRESENTED_IMAGE_SIMPLE"
            description="该体系下暂无流程架构"
          />
        </div>
        <div v-else class="arch-list">
          <div
            v-for="fw in currentSystem.frameworks"
            :key="fw.id"
            class="arch-row mb-2 flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2.5 transition-all hover:border-primary/50 hover:bg-primary/5"
            @click="goBusinessFlow({ frameworkId: fw.id })"
          >
            <div class="arch-main min-w-0 flex-1">
              <div
                class="arch-name text-[13px] font-medium text-foreground"
                :title="fw.name"
              >
                {{ fw.name }}
              </div>
              <div class="arch-sub mt-0.5 text-[11px] text-muted-foreground">
                {{ fw.code || '未编号' }}
                <span v-if="fw.ownerName"> · 负责人：{{ fw.ownerName }}</span>
              </div>
            </div>
            <div
              class="arch-metrics flex flex-wrap items-center justify-end gap-1 [&_.ant-tag]:mr-0 [&_.ant-tag]:text-[11px]"
            >
              <Tag :color="fw.businessFlowCount > 0 ? 'blue' : 'default'">
                业务流程 {{ fw.businessFlowCount }}
              </Tag>
              <Tag
                v-if="fw.businessFlowCount - fw.linkedFlowCount > 0"
                color="orange"
              >
                未关联 {{ fw.businessFlowCount - fw.linkedFlowCount }}
              </Tag>
              <Tag v-if="fw.legacyDiagramCount > 0" color="red">
                旧图 {{ fw.legacyDiagramCount }}
              </Tag>
              <Tag v-if="fw.emptyDiagramCount > 0" color="default">
                未绘制 {{ fw.emptyDiagramCount }}
              </Tag>
              <Button
                type="link"
                size="small"
                @click.stop="goBusinessFlow({ frameworkId: fw.id })"
              >
                进入
              </Button>
            </div>
          </div>
        </div>
      </template>
    </Drawer>
  </Page>
</template>
