<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { usePreferences } from '@vben/preferences';

import {
  CheckCircleOutlined,
  ReloadOutlined,
  WarningOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  Empty,
  Progress,
  Select,
  Spin,
  Table,
  Tag,
} from 'ant-design-vue';

import { getBusinessFlowRelationGraph } from '#/api/bpm/businessflow';
import { getBusinessFlowAiHistory } from '#/api/bpm/businessFlowAi';
import { getFlowOverview } from '#/api/bpm/flowOverview';

defineOptions({ name: 'AiQualityDashboardPage' });

const { isDark } = usePreferences();
const loading = ref(false);
const records = ref<any[]>([]);
const governance = ref<any>(null);
const relationGraph = ref<any>(null);
const actionFilter = ref<string | undefined>(undefined);

const scoreChartRef = ref<EchartsUIType>();
const radarChartRef = ref<EchartsUIType>();
const { renderEcharts: renderScore } = useEcharts(scoreChartRef);
const { renderEcharts: renderRadar } = useEcharts(radarChartRef);

interface EvalCase {
  caseId?: string;
  caseTitle?: string;
  domain?: string;
  complexity?: string;
  score?: number;
  structureQuality?: number;
  elementCompleteness?: number;
  typeCoverage?: number;
  keywordCoverage?: number;
  ruleIssueCount?: number;
  errorCount?: number;
  warningCount?: number;
  schemaPass?: boolean;
  nodeCount?: number;
  activityCount?: number;
  edgeCount?: number;
  durationMs?: number;
  messages?: string[];
}

const actionTypes = computed(() =>
  [
    ...new Set(records.value.map((r) => r.actionType).filter(Boolean)),
  ].toSorted(),
);

const filteredRecords = computed(() =>
  actionFilter.value
    ? records.value.filter((r) => r.actionType === actionFilter.value)
    : records.value,
);

/**
 * 后端评测结果字段长度受限（1000 字符），可能截断 JSON 数组尾部。
 * 采用大括号配对扫描，尽量恢复其中完整的评测用例对象。
 */
function parseEvalCases(text: string): EvalCase[] {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // 截断时走容错解析
  }
  const items: EvalCase[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}' && depth > 0) {
      depth--;
      if (depth === 0 && start >= 0) {
        try {
          items.push(JSON.parse(text.slice(start, i + 1)));
        } catch {
          // ignore broken item
        }
        start = -1;
      }
    }
  }
  return items;
}

const evaluationCases = computed<EvalCase[]>(() => {
  for (const rec of records.value) {
    if (rec.actionType !== 'EVALUATION') continue;
    const list = parseEvalCases(rec.outputSummary || '');
    if (list.length > 0) return list;
  }
  return [];
});

const aiStats = computed(() => {
  const total = records.value.length;
  const success = records.value.filter((r) => r.success === 1).length;
  const totalDuration = records.value.reduce(
    (sum, r) => sum + (Number(r.durationMs) || 0),
    0,
  );
  return {
    total,
    success,
    successRate: total ? Math.round((success / total) * 1000) / 10 : 0,
    avgDuration: total ? Math.round(totalDuration / total) : 0,
    actionTypes: actionTypes.value.length,
  };
});

const evalStats = computed(() => {
  const list = evaluationCases.value;
  if (list.length === 0) {
    return {
      count: 0,
      avgScore: 0,
      structurePassRate: 0,
      elementCompleteness: 0,
      typeCoverage: 0,
      keywordCoverage: 0,
      issueCount: 0,
      errorCount: 0,
      warningCount: 0,
    };
  }
  const avg = (fn: (c: EvalCase) => number) =>
    Math.round(
      (list.reduce((s, c) => s + (fn(c) || 0), 0) / list.length) * 10,
    ) / 10;
  return {
    count: list.length,
    avgScore: avg((c) => Number(c.score) || 0),
    structurePassRate:
      Math.round(
        (list.filter((c) => c.schemaPass).length / list.length) * 1000,
      ) / 10,
    elementCompleteness: avg((c) => (c.elementCompleteness || 0) * 100),
    typeCoverage: avg((c) => (c.typeCoverage || 0) * 100),
    keywordCoverage: avg((c) => (c.keywordCoverage || 0) * 100),
    issueCount: list.reduce((s, c) => s + (c.ruleIssueCount || 0), 0),
    errorCount: list.reduce((s, c) => s + (c.errorCount || 0), 0),
    warningCount: list.reduce((s, c) => s + (c.warningCount || 0), 0),
  };
});

const governanceStats = computed(() => {
  const st = governance.value?.statistics || {};
  const safeRate = (a: number, b: number) =>
    b > 0 ? Math.round((a / b) * 1000) / 10 : 0;
  return {
    publishRate: safeRate(st.publishedCount || 0, st.businessFlowCount || 0),
    linkRate: safeRate(st.linkedFlowCount || 0, st.businessFlowCount || 0),
    ownerRate: safeRate(
      st.ownerCoveredFlowCount || 0,
      st.businessFlowCount || 0,
    ),
    diagramReadyRate:
      st.businessFlowCount > 0
        ? Math.round(
            (1 -
              (st.legacyDiagramCount + st.emptyDiagramCount) /
                st.businessFlowCount) *
              1000,
          ) / 10
        : 0,
    flowCount: st.businessFlowCount || 0,
    cycleCount: relationGraph.value?.cycles?.length || 0,
    orphanCount: relationGraph.value?.orphanFlowIds?.length || 0,
  };
});

const caseColumns = [
  { title: '评测用例', dataIndex: 'caseTitle', key: 'caseTitle', width: 210 },
  { title: '业务域', dataIndex: 'domain', key: 'domain', width: 130 },
  { title: '复杂度', dataIndex: 'complexity', key: 'complexity', width: 90 },
  { title: '质量分', dataIndex: 'score', key: 'score', width: 110 },
  {
    title: '结构合规',
    dataIndex: 'structureQuality',
    key: 'structureQuality',
    width: 110,
    customRender: ({ record }: any) => `${record.structureQuality ?? '-'} / 10`,
  },
  {
    title: '要素完整率',
    dataIndex: 'elementCompleteness',
    key: 'elementCompleteness',
    width: 120,
    customRender: ({ record }: any) =>
      `${Math.round((record.elementCompleteness || 0) * 100)}%`,
  },
  {
    title: '类型覆盖率',
    dataIndex: 'typeCoverage',
    key: 'typeCoverage',
    width: 120,
    customRender: ({ record }: any) =>
      `${Math.round((record.typeCoverage || 0) * 100)}%`,
  },
  {
    title: '关键词覆盖率',
    dataIndex: 'keywordCoverage',
    key: 'keywordCoverage',
    width: 130,
    customRender: ({ record }: any) =>
      `${Math.round((record.keywordCoverage || 0) * 100)}%`,
  },
  {
    title: '规则问题',
    dataIndex: 'ruleIssueCount',
    key: 'ruleIssueCount',
    width: 110,
  },
  {
    title: '节点 / 连线',
    key: 'size',
    width: 120,
    customRender: ({ record }: any) =>
      `${record.nodeCount ?? '-'} / ${record.edgeCount ?? '-'}`,
  },
  {
    title: '耗时(ms)',
    dataIndex: 'durationMs',
    key: 'durationMs',
    width: 110,
  },
];

const historyColumns = [
  { title: '动作类型', dataIndex: 'actionType', key: 'actionType', width: 170 },
  {
    title: '输入摘要',
    dataIndex: 'inputSummary',
    key: 'inputSummary',
    ellipsis: true,
  },
  { title: '成功', dataIndex: 'success', key: 'success', width: 80 },
  { title: '耗时(ms)', dataIndex: 'durationMs', key: 'durationMs', width: 110 },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 170 },
];

function renderCharts() {
  const cases = evaluationCases.value;
  if (cases.length > 0) {
    void renderScore({
      tooltip: { trigger: 'axis' },
      grid: { left: 12, right: 20, top: 24, bottom: 36, containLabel: true },
      xAxis: {
        type: 'category',
        data: cases.map((c) => c.caseTitle || c.caseId || ''),
        axisLabel: {
          color: isDark.value ? '#c9cdd4' : '#4e5969',
          fontSize: 11,
          rotate: cases.length > 5 ? 20 : 0,
        },
        axisLine: {
          lineStyle: { color: isDark.value ? '#303030' : '#e5e8ef' },
        },
      },
      yAxis: {
        type: 'value',
        max: 100,
        axisLabel: { color: isDark.value ? '#c9cdd4' : '#4e5969' },
        splitLine: {
          lineStyle: {
            color: isDark.value ? '#303030' : '#eef0f4',
            type: 'dashed',
          },
        },
      },
      series: [
        {
          name: '质量分',
          type: 'bar',
          barMaxWidth: 36,
          data: cases.map((c) => c.score ?? 0),
          itemStyle: { color: '#0096f5', borderRadius: [4, 4, 0, 0] },
        },
      ],
    });
    void renderRadar({
      tooltip: {},
      radar: {
        indicator: [
          { name: '结构合规', max: 100 },
          { name: '要素完整', max: 100 },
          { name: '类型覆盖', max: 100 },
          { name: '关键词覆盖', max: 100 },
          { name: '无问题率', max: 100 },
        ],
        axisName: { color: isDark.value ? '#c9cdd4' : '#4e5969' },
        splitLine: {
          lineStyle: { color: isDark.value ? '#303030' : '#e5e8ef' },
        },
        splitArea: { areaStyle: { color: 'transparent' } },
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: [
                evalStats.value.structurePassRate,
                evalStats.value.elementCompleteness,
                evalStats.value.typeCoverage,
                evalStats.value.keywordCoverage,
                evalStats.value.issueCount === 0
                  ? 100
                  : Math.max(
                      0,
                      100 - (evalStats.value.issueCount / cases.length) * 20,
                    ),
              ],
              name: 'AI 评测均值',
              areaStyle: { color: 'rgba(0, 150, 245, 0.22)' },
              lineStyle: { color: '#0096f5', width: 2 },
              itemStyle: { color: '#0096f5' },
            },
          ],
        },
      ],
    });
  }
}

async function loadData() {
  loading.value = true;
  try {
    const [historyList, overview, graph] = await Promise.all([
      getBusinessFlowAiHistory(),
      getFlowOverview().catch(() => null),
      getBusinessFlowRelationGraph().catch(() => null),
    ]);
    records.value = Array.isArray(historyList) ? historyList : [];
    governance.value = overview || null;
    relationGraph.value = graph || null;
    renderCharts();
  } finally {
    loading.value = false;
  }
}

function scoreColor(score: number) {
  if (score >= 90) return 'success';
  if (score >= 75) return 'processing';
  return 'warning';
}

function formatDuration(ms: number) {
  if (!ms) return '-';
  if (ms >= 60_000) return `${(ms / 60_000).toFixed(1)} 分钟`;
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} 秒`;
  return `${ms} ms`;
}

watch(isDark, () => {
  renderCharts();
});

void loadData();
</script>

<template>
  <Page content-class="ai-quality-page">
    <div class="aq-shell max-w-[1600px] m-[0_auto]">
      <div
        class="aq-hero flex items-center justify-between border gap-[16px] p-[22px_24px] mb-[16px] border-primary/30 rounded-[10px] bg-gradient-to-r from-primary/10 via-card to-card"
      >
        <div>
          <div
            class="aq-badge inline-block font-semibold px-[8px] py-[2px] rounded-[10px] bg-primary/10 text-primary text-[11px] mb-[6px]"
          >
            AI 建模 · 质量度量
          </div>
          <h1 class="aq-title font-bold m-0 text-[22px] text-foreground">
            AI 质量看板
          </h1>
          <p class="aq-desc mt-[6px] text-[13px] text-foreground/80">
            汇总 AI
            流程建模评测用例、规则问题与流程治理指标，持续监控生成质量与流程资产健康度
          </p>
        </div>
        <Button @click="loadData">
          <template #icon><ReloadOutlined /></template>
          刷新数据
        </Button>
      </div>

      <Spin :spinning="loading">
        <div
          class="aq-kpi-grid grid grid-cols-[repeat(6,minmax(0,1fr))] gap-[12px] mb-[16px] max-[1200px]:grid-cols-[repeat(3,minmax(0,1fr))]"
        >
          <div
            class="aq-kpi-card bg-card border border-border rounded-[8px] p-[14px]"
          >
            <div class="aq-kpi-label text-[12px] text-muted-foreground">
              AI 评测用例
            </div>
            <div
              class="aq-kpi-value font-bold text-[24px] text-foreground leading-[1.4]"
            >
              {{ evalStats.count }}
            </div>
            <div class="aq-kpi-sub text-[11px] text-muted-foreground mt-[4px]">
              来自最近评测批次
            </div>
          </div>
          <div
            class="aq-kpi-card bg-card border border-border rounded-[8px] p-[14px]"
          >
            <div class="aq-kpi-label text-[12px] text-muted-foreground">
              平均质量分
            </div>
            <div
              class="aq-kpi-value font-bold text-[24px] text-foreground leading-[1.4]"
            >
              {{ evalStats.avgScore }}
            </div>
            <Progress
              :percent="evalStats.avgScore"
              :show-info="false"
              :stroke-width="4"
            />
          </div>
          <div
            class="aq-kpi-card bg-card border border-border rounded-[8px] p-[14px]"
          >
            <div class="aq-kpi-label text-[12px] text-muted-foreground">
              结构合规率
            </div>
            <div
              class="aq-kpi-value font-bold text-[24px] text-foreground leading-[1.4]"
            >
              {{ evalStats.structurePassRate }}%
            </div>
            <div class="aq-kpi-sub text-[11px] text-muted-foreground mt-[4px]">
              要素完整 {{ evalStats.elementCompleteness }}%
            </div>
          </div>
          <div
            class="aq-kpi-card bg-card border border-border rounded-[8px] p-[14px]"
          >
            <div class="aq-kpi-label text-[12px] text-muted-foreground">
              规则问题
            </div>
            <div
              class="aq-kpi-value font-bold text-[24px] text-foreground leading-[1.4]"
            >
              {{ evalStats.issueCount }}
            </div>
            <div class="aq-kpi-sub text-[11px] text-muted-foreground mt-[4px]">
              错误 {{ evalStats.errorCount }} · 警告
              {{ evalStats.warningCount }}
            </div>
          </div>
          <div
            class="aq-kpi-card bg-card border border-border rounded-[8px] p-[14px]"
          >
            <div class="aq-kpi-label text-[12px] text-muted-foreground">
              AI 调用成功率
            </div>
            <div
              class="aq-kpi-value font-bold text-[24px] text-foreground leading-[1.4]"
            >
              {{ aiStats.successRate }}%
            </div>
            <div class="aq-kpi-sub text-[11px] text-muted-foreground mt-[4px]">
              {{ aiStats.success }} / {{ aiStats.total }} 次调用
            </div>
          </div>
          <div
            class="aq-kpi-card bg-card border border-border rounded-[8px] p-[14px]"
          >
            <div class="aq-kpi-label text-[12px] text-muted-foreground">
              平均响应耗时
            </div>
            <div
              class="aq-kpi-value font-bold text-[24px] text-foreground leading-[1.4]"
            >
              {{ formatDuration(aiStats.avgDuration) }}
            </div>
            <div class="aq-kpi-sub text-[11px] text-muted-foreground mt-[4px]">
              {{ aiStats.actionTypes }} 种 AI 动作
            </div>
          </div>
        </div>

        <div
          class="aq-chart-grid grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[12px] mb-[16px] max-[1200px]:grid-cols-1"
        >
          <div
            class="aq-card bg-card border border-border rounded-[8px] px-[16px] py-[14px]"
          >
            <div
              class="aq-card-title font-semibold text-[14px] text-foreground mb-[10px]"
            >
              评测用例质量分
            </div>
            <EchartsUI ref="scoreChartRef" height="280px" width="100%" />
          </div>
          <div
            class="aq-card bg-card border border-border rounded-[8px] px-[16px] py-[14px]"
          >
            <div
              class="aq-card-title font-semibold text-[14px] text-foreground mb-[10px]"
            >
              质量维度均值
            </div>
            <EchartsUI ref="radarChartRef" height="280px" width="100%" />
          </div>
        </div>

        <div
          class="aq-card aq-section bg-card border border-border rounded-[8px] px-[16px] py-[14px] mb-[16px]"
        >
          <div
            class="aq-card-title font-semibold text-[14px] text-foreground mb-[10px]"
          >
            流程资产治理健康度
          </div>
          <div
            class="aq-gov-grid grid grid-cols-[repeat(5,minmax(0,1fr))] gap-[16px] max-[1200px]:grid-cols-[repeat(2,minmax(0,1fr))]"
          >
            <div
              class="aq-gov-item flex flex-col [&_strong]:text-[18px] [&_strong]:text-foreground gap-[4px] text-[12px] text-foreground/80"
            >
              <span>发布率</span>
              <strong>{{ governanceStats.publishRate }}%</strong>
              <Progress
                :percent="governanceStats.publishRate"
                :show-info="false"
                :stroke-width="6"
              />
            </div>
            <div
              class="aq-gov-item flex flex-col [&_strong]:text-[18px] [&_strong]:text-foreground gap-[4px] text-[12px] text-foreground/80"
            >
              <span>审批关联率</span>
              <strong>{{ governanceStats.linkRate }}%</strong>
              <Progress
                :percent="governanceStats.linkRate"
                :show-info="false"
                :stroke-width="6"
              />
            </div>
            <div
              class="aq-gov-item flex flex-col [&_strong]:text-[18px] [&_strong]:text-foreground gap-[4px] text-[12px] text-foreground/80"
            >
              <span>负责人覆盖率</span>
              <strong>{{ governanceStats.ownerRate }}%</strong>
              <Progress
                :percent="governanceStats.ownerRate"
                :show-info="false"
                :stroke-width="6"
              />
            </div>
            <div
              class="aq-gov-item flex flex-col [&_strong]:text-[18px] [&_strong]:text-foreground gap-[4px] text-[12px] text-foreground/80"
            >
              <span>流程图就绪率</span>
              <strong>{{ governanceStats.diagramReadyRate }}%</strong>
              <Progress
                :percent="governanceStats.diagramReadyRate"
                :show-info="false"
                :stroke-width="6"
              />
            </div>
            <div
              class="aq-gov-item flex flex-col [&_strong]:text-[18px] [&_strong]:text-foreground gap-[4px] text-[12px] text-foreground/80"
            >
              <span>业务流程总数</span>
              <strong>{{ governanceStats.flowCount }} 条</strong>
              <div class="aq-gov-hint text-[11px] text-muted-foreground">
                <CheckCircleOutlined /> 链路循环
                {{ governanceStats.cycleCount }} · 孤立流程
                {{ governanceStats.orphanCount }}
              </div>
            </div>
          </div>
        </div>

        <div
          class="aq-card aq-section bg-card border border-border rounded-[8px] px-[16px] py-[14px] mb-[16px]"
        >
          <div
            class="aq-card-title font-semibold text-[14px] text-foreground mb-[10px]"
          >
            AI 评测用例明细
          </div>
          <div
            v-if="evaluationCases.length === 0"
            class="aq-empty text-center py-[40px]"
          >
            <Empty description="暂无 AI 评测用例数据" />
          </div>
          <Table
            v-else
            size="small"
            :columns="caseColumns"
            :data-source="evaluationCases"
            :pagination="false"
            row-key="caseId"
            :scroll="{ x: 1300 }"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'score'">
                <Tag :color="scoreColor(record.score || 0)">
                  {{ record.score ?? '-' }}
                </Tag>
              </template>
              <template v-else-if="column.key === 'ruleIssueCount'">
                <Tag v-if="!record.ruleIssueCount" color="success">0 问题</Tag>
                <Tag v-else color="warning">
                  <WarningOutlined /> {{ record.ruleIssueCount }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>

        <div
          class="aq-card aq-section bg-card border border-border rounded-[8px] px-[16px] py-[14px] mb-[16px]"
        >
          <div
            class="aq-card-head flex items-center justify-between gap-[12px] mb-[10px]"
          >
            <div
              class="aq-card-title text-[14px] font-semibold text-foreground mb-[10px]"
            >
              AI 调用记录
            </div>
            <Select
              v-model:value="actionFilter"
              allow-clear
              placeholder="全部动作类型"
              style="width: 200px"
              :options="actionTypes.map((t) => ({ label: t, value: t }))"
            />
          </div>
          <Table
            size="small"
            :columns="historyColumns"
            :data-source="filteredRecords"
            :pagination="{ pageSize: 8, showSizeChanger: false }"
            row-key="id"
            :scroll="{ x: 900 }"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'actionType'">
                <Tag color="blue">{{ record.actionType }}</Tag>
              </template>
              <template v-else-if="column.key === 'success'">
                <Tag :color="record.success === 1 ? 'success' : 'error'">
                  {{ record.success === 1 ? '成功' : '失败' }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>
      </Spin>
    </div>
  </Page>
</template>
