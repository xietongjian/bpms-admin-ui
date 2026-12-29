<script setup lang="ts">
import { computed } from 'vue';

import { Space, Table, Tag } from 'ant-design-vue';

defineOptions({ name: 'BusinessFlowControlMatrix' });

const props = withDefaults(
  defineProps<{
    diagramXml?: string;
    compact?: boolean;
  }>(),
  {
    diagramXml: '',
    compact: false,
  },
);

interface ControlRow {
  id: string;
  stage: string;
  activityName: string;
  name: string;
  riskType: string;
  riskLevel: string;
  controlMode: string;
  controlOwner: string;
  controlFrequency: string;
  dept: string;
  institutionId: string;
  institutionName: string;
  clauseRef: string;
  controlRequirement: string;
  controlEvidence: string;
}

const columns: any[] = [
  { title: '阶段', key: 'stage', width: 110 },
  { title: '关联活动', key: 'activityName', width: 150 },
  { title: '风险/控制点', key: 'name', width: 150 },
  { title: '类型', key: 'riskType', width: 80 },
  { title: '等级', key: 'riskLevel', width: 70 },
  { title: '控制方式 / 责任人', key: 'controlMode', width: 150 },
  { title: '频率', key: 'controlFrequency', width: 90 },
  { title: '责任部门', key: 'dept', width: 110 },
  { title: '关联制度', key: 'institution', width: 160 },
  { title: '关联条款', key: 'clauseRef', width: 130 },
  { title: '控制要求', key: 'controlRequirement', width: 200 },
  { title: '控制证据/表单', key: 'controlEvidence', width: 140 },
];

function nodeText(node: any) {
  const raw = typeof node?.text === 'object' ? node?.text?.value : node?.text;
  return String(raw ?? '').trim();
}

function parseGraph(raw?: string) {
  if (!raw || !String(raw).trim().startsWith('{'))
    return { nodes: [], edges: [] };
  try {
    const data = JSON.parse(String(raw));
    return {
      nodes: Array.isArray(data?.nodes) ? data.nodes : [],
      edges: Array.isArray(data?.edges) ? data.edges : [],
    };
  } catch {
    return { nodes: [], edges: [] };
  }
}

const rows = computed<ControlRow[]>(() => {
  const graph = parseGraph(props.diagramXml);
  const stageMap = new Map<string, string>();
  const activityMap = new Map<string, string>();
  graph.nodes.forEach((node: any) => {
    const name = nodeText(node);
    if (node.type === 'biz:stage') stageMap.set(node.id, name || '阶段分区');
    if (
      [
        'biz:activity',
        'biz:review',
        'bpmn:callActivity',
        'bpmn:serviceTask',
        'bpmn:userTask',
      ].includes(String(node?.type || ''))
    ) {
      activityMap.set(node.id, name || node.id);
    }
  });
  return graph.nodes
    .filter((node: any) => node?.type === 'biz:riskControl')
    .map((node: any) => {
      const propsData = node.properties || {};
      let activityName = '';
      graph.edges.forEach((edge: any) => {
        if (
          edge?.sourceNodeId === node.id &&
          activityMap.has(edge?.targetNodeId)
        ) {
          activityName =
            activityName || (activityMap.get(edge.targetNodeId) as string);
        }
        if (
          edge?.targetNodeId === node.id &&
          activityMap.has(edge?.sourceNodeId)
        ) {
          activityName =
            activityName || (activityMap.get(edge.sourceNodeId) as string);
        }
      });
      return {
        id: node.id,
        stage: stageMap.get(propsData.parentStageId) || '',
        activityName,
        name: nodeText(node) || node.id,
        riskType: propsData.riskType === 'control' ? 'control' : 'risk',
        riskLevel: String(propsData.riskLevel || ''),
        controlMode: String(propsData.controlMode || 'manual'),
        controlOwner: String(propsData.controlOwner || '').trim(),
        controlFrequency: String(propsData.controlFrequency || 'perEvent'),
        dept: String(propsData.dept || '').trim(),
        institutionId: String(propsData.institutionId || ''),
        institutionName: String(propsData.institutionName || '').trim(),
        clauseRef: String(propsData.clauseRef || '').trim(),
        controlRequirement: String(propsData.controlRequirement || '').trim(),
        controlEvidence: String(propsData.controlEvidence || '').trim(),
      };
    });
});

function riskLevelLabel(value?: string) {
  if (value === 'high') return '高';
  if (value === 'medium') return '中';
  if (value === 'low') return '低';
  return value || '-';
}

function controlModeLabel(value?: string) {
  if (value === 'system') return '系统控制';
  if (value === 'approval') return '审批控制';
  if (value === 'manual') return '人工控制';
  return value || '-';
}

function controlFrequencyLabel(value?: string) {
  const map: Record<string, string> = {
    perEvent: '按次/逐笔',
    daily: '每日',
    weekly: '每周',
    monthly: '每月',
    quarterly: '每季度',
    yearly: '每年',
  };
  return value ? map[value] || value : '-';
}
</script>

<template>
  <div class="bfcm-wrap space-y-1.5" :class="{ 'is-compact': compact }">
    <div
      v-if="!rows.length"
      class="bfcm-empty rounded-md bg-card px-3 py-3 text-center text-xs text-muted-foreground"
    >
      当前流程图暂未配置风险/控制点节点
    </div>
    <template v-else-if="compact">
      <div
        v-for="row in rows"
        :key="row.id"
        class="bfcm-card rounded-md border border-border bg-primary/5 px-2.5 py-2"
      >
        <div class="flex items-start justify-between gap-2">
          <span
            class="bfcm-card-name min-w-0 break-words text-xs font-medium leading-5 text-foreground"
            :title="row.name"
            >{{ row.name }}</span>
          <Space :size="4">
            <Tag
              :color="row.riskType === 'control' ? 'green' : 'red'"
              class="!m-0 !text-[10px] !leading-4"
            >
              {{ row.riskType === 'control' ? '控制点' : '风险点' }}
            </Tag>
            <Tag
              v-if="row.riskType === 'risk' && row.riskLevel"
              color="orange"
              class="!m-0 !text-[10px] !leading-4"
            >
              {{ riskLevelLabel(row.riskLevel) }}
            </Tag>
          </Space>
        </div>
        <div
          v-if="row.stage || row.activityName"
          class="bfcm-card-meta mt-0.5 text-[11px] leading-[18px] text-muted-foreground"
        >
          <span v-if="row.stage">{{ row.stage }}</span>
          <span v-if="row.stage && row.activityName"> / </span>
          <span v-if="row.activityName">{{ row.activityName }}</span>
        </div>
        <div
          class="bfcm-card-lines mt-1 break-words text-[11px] leading-[18px] text-foreground/80"
        >
          <div v-if="row.riskType === 'control'">
            <span class="bfcm-label text-muted-foreground">控制方式：</span>{{ controlModeLabel(row.controlMode) }}
            <template v-if="row.controlOwner">
              · {{ row.controlOwner }}
            </template>
            <template v-if="row.controlFrequency">
              · {{ controlFrequencyLabel(row.controlFrequency) }}
            </template>
          </div>
          <div v-if="row.dept">
            <span class="bfcm-label text-muted-foreground">责任部门：</span>{{ row.dept }}
          </div>
          <div>
            <span class="bfcm-label text-muted-foreground">制度依据：</span>
            <template v-if="row.institutionName || row.clauseRef">
              {{ row.institutionName || '-' }}
              <template v-if="row.clauseRef"> · {{ row.clauseRef }}</template>
            </template>
            <span v-else class="bfcm-unset text-warning">未关联制度/条款</span>
          </div>
          <div v-if="row.controlRequirement">
            <span class="bfcm-label text-muted-foreground">控制要求：</span>{{ row.controlRequirement }}
          </div>
          <div v-if="row.controlEvidence">
            <span class="bfcm-label text-muted-foreground">控制证据：</span>{{ row.controlEvidence }}
          </div>
        </div>
      </div>
    </template>
    <Table
      v-else
      :columns="columns"
      :data-source="rows"
      :pagination="false"
      row-key="id"
      size="small"
      bordered
      :scroll="{ x: 1280 }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'riskType'">
          <Tag :color="record.riskType === 'control' ? 'green' : 'red'">
            {{ record.riskType === 'control' ? '控制点' : '风险点' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'riskLevel'">
          {{
            record.riskType === 'risk' ? riskLevelLabel(record.riskLevel) : '-'
          }}
        </template>
        <template v-else-if="column.key === 'controlMode'">
          <template v-if="record.riskType === 'control'">
            {{ controlModeLabel(record.controlMode) }}
            <template v-if="record.controlOwner">
              / {{ record.controlOwner }}
            </template>
          </template>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'controlFrequency'">
          {{
            record.riskType === 'control'
              ? controlFrequencyLabel(record.controlFrequency)
              : '-'
          }}
        </template>
        <template v-else-if="column.key === 'institution'">
          <span v-if="record.institutionName || record.clauseRef">
            {{ record.institutionName || '-' }}
          </span>
          <span v-else class="bfcm-unset text-warning">未关联</span>
        </template>
        <template v-else-if="column.key === 'clauseRef'">
          {{ record.clauseRef || '-' }}
        </template>
        <template v-else-if="column.key === 'controlRequirement'">
          {{ record.controlRequirement || '-' }}
        </template>
        <template v-else-if="column.key === 'controlEvidence'">
          {{ record.controlEvidence || '-' }}
        </template>
      </template>
    </Table>
  </div>
</template>
