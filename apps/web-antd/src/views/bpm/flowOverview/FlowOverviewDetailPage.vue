<script lang="ts" setup>
import type {
  FlowOverviewPublishedDetail,
  FlowOverviewPublishedVersion,
} from '#/api/bpm/flowOverview';

import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import { ArrowLeftOutlined, DownloadOutlined } from '@ant-design/icons-vue';
import {
  Button,
  message as createMessage,
  Descriptions,
  DescriptionsItem,
  Empty,
  Space,
  Tag,
} from 'ant-design-vue';

import { getPublishedFlowDetail } from '#/api/bpm/flowOverview';
import { IntegralDesigner } from '#/components/LogicFlowDesigner';
import {
  formatRelationNames,
  importanceLabel,
  kpiFrequencyLabel,
  maturityLabel,
  processLevelLabel,
  processTypeLabel,
} from '#/views/bpm/businessFlow/businessFlowDisplay';
import { formatFlowKpiText } from '#/views/bpm/businessFlow/businessFlowKpi';
import BusinessFlowControlMatrix from '#/views/bpm/businessFlow/components/BusinessFlowControlMatrix.vue';
import NodeAttachmentSummary from '#/views/bpm/components/NodeAttachmentSummary.vue';

import RelatedFlowPreviewModal from './components/RelatedFlowPreviewModal.vue';

defineOptions({ name: 'FlowOverviewDetailPage' });

const route = useRoute();
const router = useRouter();
const { isDark } = usePreferences();

const loading = ref(false);
const detail = ref<FlowOverviewPublishedDetail>(createEmptyDetail());
const designerRef = ref<InstanceType<typeof IntegralDesigner>>();
const relatedModelPreviewOpen = ref(false);
const currentRelatedModel = ref<null | Record<string, any>>(null);

const flowId = computed(() => String(route.query.flowId || ''));
const versionId = computed(() => String(route.query.versionId || ''));

const hasDiagram = computed(() =>
  Boolean(detail.value.diagramsInfoXml?.trim()),
);
const relatedModels = computed(() => detail.value.relatedModels || []);
const relatedInstitutions = computed(
  () => detail.value.relatedInstitutions || [],
);
const publishedVersions = computed(() => detail.value.publishedVersions || []);
const upstreamText = computed(() =>
  formatRelationNames('', [], detail.value.upstreamFlows || []),
);
const downstreamText = computed(() =>
  formatRelationNames('', [], detail.value.downstreamFlows || []),
);

const diagramTagText = computed(() => {
  if (detail.value.diagramState === 'legacy') return '旧格式图';
  if (detail.value.diagramState === 'empty') return '未绘制';
  return '已发布';
});
const diagramTagColor = computed(() => {
  if (detail.value.diagramState === 'legacy') return 'orange';
  if (detail.value.diagramState === 'empty') return 'default';
  return 'green';
});

function createEmptyDetail(): FlowOverviewPublishedDetail {
  return {
    flowId: '',
    versionId: '',
    relatedModels: [],
    relatedInstitutions: [],
    publishedVersions: [],
  };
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

async function loadDetail() {
  if (!flowId.value) {
    detail.value = createEmptyDetail();
    return;
  }
  loading.value = true;
  try {
    const res: any = await getPublishedFlowDetail(
      flowId.value,
      versionId.value || undefined,
    );
    const payload = res?.data ?? res;
    const data = payload?.data ?? payload;
    detail.value =
      data && typeof data === 'object'
        ? { ...createEmptyDetail(), ...data }
        : createEmptyDetail();
    await nextTick();
    setTimeout(() => {
      designerRef.value?.importNewData(
        parseGraph(detail.value.diagramsInfoXml),
      );
    }, 20);
  } catch (error) {
    console.error(error);
    detail.value = createEmptyDetail();
    createMessage.error('加载已发布流程详情失败');
  } finally {
    loading.value = false;
  }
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
  currentRelatedModel.value = model;
  relatedModelPreviewOpen.value = true;
}

function handleOpenVersion(version: FlowOverviewPublishedVersion) {
  if (!version?.id || version.id === detail.value.versionId) return;
  void router.push({
    path: '/bpm/flowOverview/detail',
    query: { flowId: flowId.value, versionId: version.id },
  });
}

function handleExportImage() {
  designerRef.value?.exportImage();
}

function handleBack() {
  void router.push({ path: '/bpm/flowOverview/panorama' });
}

watch(
  () => [route.query.flowId, route.query.versionId],
  () => {
    loadDetail();
  },
);

onMounted(() => {
  loadDetail();
});
</script>

<template>
  <Page
    content-class="flow-overview-detail-page bg-muted/40"
    class="flow-overview-detail-page-wrapper"
  >
    <div
      v-loading="loading"
      class="flow-detail-shell flex min-h-full flex-col gap-3 p-3"
    >
      <div
        class="flow-detail-header flex items-start justify-between gap-4 rounded-lg border border-border bg-card px-4 py-3.5"
      >
        <div class="flow-detail-header-main min-w-0 flex-1">
          <Button
            size="small"
            class="flow-detail-back mb-2"
            @click="handleBack"
          >
            <template #icon><ArrowLeftOutlined /></template>
            返回业务全景
          </Button>
          <div class="flow-detail-title-row flex flex-wrap items-center gap-2">
            <span
              class="flow-detail-title max-w-[680px] truncate text-lg font-semibold text-foreground"
              :title="detail.name"
              >{{ detail.name || '业务流程详情' }}</span>
            <Tag v-if="detail.versionId" color="green">已发布</Tag>
            <Tag v-if="detail.versionNo" color="blue">
              V{{ detail.versionNo }}
            </Tag>
            <Tag
              v-if="detail.versionId && detail.latestPublished === false"
              color="default"
            >
              历史版本
            </Tag>
          </div>
          <div
            v-if="detail.systemName || detail.frameworkName"
            class="flow-detail-path mt-1.5 text-xs text-foreground/80"
          >
            <span>{{ detail.systemName || '未归属体系' }}</span>
            <span class="flow-detail-path-sep mx-1 text-muted-foreground">/</span>
            <span>{{ detail.frameworkName || '未归属架构' }}</span>
          </div>
          <div
            class="flow-detail-meta mt-2 flex flex-wrap gap-x-[18px] gap-y-1.5 text-xs text-muted-foreground"
          >
            <span>编号：{{ detail.code || '-' }}</span>
            <span>流程负责人：{{ detail.ownerName || '-' }}</span>
            <span>责任部门：{{ detail.deptName || '-' }}</span>
            <span>发布时间：{{ detail.publishTime || '-' }}</span>
          </div>
        </div>
        <Space size="small">
          <Button v-if="hasDiagram" @click="handleExportImage">
            <template #icon><DownloadOutlined /></template>
            导出图片
          </Button>
        </Space>
      </div>

      <div
        class="flow-detail-body flex min-h-0 flex-1 items-stretch gap-3 max-[1200px]:flex-col"
      >
        <div
          class="flow-detail-card flow-detail-canvas-card flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card"
        >
          <div
            class="flow-detail-card-header flex items-start justify-between gap-3 border-b border-[#f0f1f5] px-3.5 py-3"
          >
            <div>
              <div
                class="flow-detail-card-title text-sm font-semibold text-foreground"
              >
                已发布流程图
              </div>
              <div
                class="flow-detail-card-desc mt-0.5 text-xs text-muted-foreground"
              >
                当前展示为已发布版本快照，仅供查看，不会展示未审批的变更内容
              </div>
            </div>
            <Tag :color="diagramTagColor">{{ diagramTagText }}</Tag>
          </div>
          <div
            class="flow-detail-canvas-wrap relative min-h-[520px] flex-1 overflow-hidden"
          >
            <IntegralDesigner
              ref="designerRef"
              translate-prefix="logicflow.base."
              :editable="false"
              :auto-fit-on-resize="true"
              :minimap="false"
              :theme="isDark ? 'dark' : 'light'"
            />
            <div
              v-if="!loading && !hasDiagram"
              class="flow-detail-canvas-empty pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <Empty
                :image="Empty.PRESENTED_IMAGE_SIMPLE"
                description="暂无已发布流程图"
              />
            </div>
          </div>
        </div>

        <div
          class="flow-detail-card flow-detail-info-card w-[420px] shrink-0 overflow-hidden rounded-lg border border-border bg-card max-[1200px]:w-full"
        >
          <div
            class="flow-detail-info-scroll h-full max-h-[calc(100vh-230px)] overflow-y-auto px-3.5 py-3 max-[1200px]:max-h-none"
          >
            <div
              class="flow-detail-section-title mb-2 mt-4 flex items-center gap-1.5 text-[13px] font-semibold text-foreground first:mt-0"
            >
              基本信息
            </div>
            <Descriptions
              :column="1"
              size="small"
              bordered
              class="flow-detail-desc [&_.ant-descriptions-item-content]:break-words [&_.ant-descriptions-item-content]:text-xs [&_.ant-descriptions-item-content]:text-foreground [&_.ant-descriptions-item-content]:whitespace-pre-wrap [&_.ant-descriptions-item-label]:w-24 [&_.ant-descriptions-item-label]:bg-card [&_.ant-descriptions-item-label]:text-xs [&_.ant-descriptions-item-label]:text-muted-foreground"
            >
              <DescriptionsItem label="流程名称">
                {{ detail.name || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="流程编号">
                {{ detail.code || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="所属体系">
                {{ detail.systemName || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="所属架构">
                {{ detail.frameworkName || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="流程负责人">
                {{ detail.ownerName || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="责任部门">
                {{ detail.deptName || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="当前版本">
                V{{ detail.versionNo ?? '-' }}
                <Tag v-if="detail.latestPublished" color="green" class="ml-1">
                  当前生效
                </Tag>
                <Tag v-else color="default" class="ml-1">历史版本</Tag>
              </DescriptionsItem>
              <DescriptionsItem label="发布时间">
                {{ detail.publishTime || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="发布人">
                {{ detail.publisher || detail.reviewer || '-' }}
              </DescriptionsItem>
            </Descriptions>

            <div class="flow-detail-section-title">流程分类与治理</div>
            <Descriptions
              :column="1"
              size="small"
              bordered
              class="flow-detail-desc [&_.ant-descriptions-item-content]:break-words [&_.ant-descriptions-item-content]:text-xs [&_.ant-descriptions-item-content]:text-foreground [&_.ant-descriptions-item-content]:whitespace-pre-wrap [&_.ant-descriptions-item-label]:w-24 [&_.ant-descriptions-item-label]:bg-card [&_.ant-descriptions-item-label]:text-xs [&_.ant-descriptions-item-label]:text-muted-foreground"
            >
              <DescriptionsItem label="流程类型">
                {{ processTypeLabel(detail.processType) }}
              </DescriptionsItem>
              <DescriptionsItem label="流程分级">
                {{ processLevelLabel(detail.processLevel) }}
              </DescriptionsItem>
              <DescriptionsItem label="重要程度">
                {{ importanceLabel(detail.importance) }}
              </DescriptionsItem>
              <DescriptionsItem label="流程成熟度">
                {{ maturityLabel(detail.maturity) }}
              </DescriptionsItem>
              <DescriptionsItem label="生效日期">
                {{ detail.effectiveDate || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="评审周期">
                {{
                  detail.reviewCycleMonths
                    ? `${detail.reviewCycleMonths} 个月`
                    : '-'
                }}
              </DescriptionsItem>
              <DescriptionsItem label="下次评审日期">
                {{ detail.nextReviewDate || '-' }}
              </DescriptionsItem>
            </Descriptions>

            <div class="flow-detail-section-title">流程说明</div>
            <Descriptions
              :column="1"
              size="small"
              bordered
              class="flow-detail-desc [&_.ant-descriptions-item-content]:break-words [&_.ant-descriptions-item-content]:text-xs [&_.ant-descriptions-item-content]:text-foreground [&_.ant-descriptions-item-content]:whitespace-pre-wrap [&_.ant-descriptions-item-label]:w-24 [&_.ant-descriptions-item-label]:bg-card [&_.ant-descriptions-item-label]:text-xs [&_.ant-descriptions-item-label]:text-muted-foreground"
            >
              <DescriptionsItem label="流程描述">
                {{ detail.descr || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="流程目的">
                {{ detail.objective || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="流程起点">
                {{ detail.processStart || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="流程终点">
                {{ detail.processEnd || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="上下游流程">
                {{ detail.nextProcess || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="上游业务流程">
                {{ upstreamText || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="下游业务流程">
                {{ downstreamText || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="流程 KPI">
                {{ formatFlowKpiText(detail.processKpi) || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="KPI 目标值">
                {{ detail.kpiTarget || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="KPI 统计频率">
                {{ kpiFrequencyLabel(detail.kpiFrequency) }}
              </DescriptionsItem>
              <DescriptionsItem label="KPI 责任人">
                {{ detail.kpiOwner || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="输入信息">
                {{ detail.inputInfo || '-' }}
              </DescriptionsItem>
              <DescriptionsItem label="输出信息">
                {{ detail.outputInfo || '-' }}
              </DescriptionsItem>
            </Descriptions>

            <div class="flow-detail-section-title">风险控制与制度追溯</div>
            <BusinessFlowControlMatrix :diagram-xml="detail.diagramsInfoXml" />

            <div class="flow-detail-section-title">
              关联审批流程
              <span class="flow-detail-section-count">{{
                relatedModels.length
              }}</span>
            </div>
            <div
              v-if="relatedModels.length === 0"
              class="flow-detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
            >
              暂无关联审批流程
            </div>
            <div
              v-else
              class="flow-detail-related-model-list flex flex-col gap-1.5"
            >
              <div
                v-for="model in relatedModels"
                :key="model.id || model.modelKey || model.name"
                class="flow-detail-related-model-item flex cursor-pointer items-center justify-between gap-2.5 rounded-md border border-border bg-primary/5 px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                @click="openRelatedModelPreview(model)"
              >
                <div class="flow-detail-related-model-main min-w-0 flex-1">
                  <div
                    class="flow-detail-related-model-title flex flex-wrap items-center gap-1.5"
                  >
                    <span
                      class="flow-detail-related-model-name text-xs font-medium text-foreground"
                    >
                      {{ model.name || model.modelKey || '-' }}
                    </span>
                    <Tag
                      v-if="model.status"
                      :color="modelStatusColor(model.status)"
                    >
                      {{ modelStatusText(model.status) }}
                    </Tag>
                  </div>
                  <div
                    class="flow-detail-related-model-meta mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground"
                  >
                    <span v-if="model.modelKey">模型标识：{{ model.modelKey }}</span>
                    <span v-if="model.appSn">所属应用：{{ model.appSn }}</span>
                  </div>
                </div>
                <Button type="link" size="small">预览</Button>
              </div>
            </div>

            <NodeAttachmentSummary
              :diagrams-info-xml="detail.diagramsInfoXml"
            />

            <div class="flow-detail-section-title">
              关联制度依据
              <span class="flow-detail-section-count">{{
                relatedInstitutions.length
              }}</span>
            </div>
            <div
              v-if="relatedInstitutions.length === 0"
              class="flow-detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
            >
              暂无关联制度
            </div>
            <div
              v-else
              class="flow-detail-institution-list flex flex-col gap-1.5"
            >
              <div
                v-for="rel in relatedInstitutions"
                :key="`${rel.institutionId}-${rel.versionId || rel.institutionId}`"
                class="flow-detail-institution-item rounded-md border border-border bg-primary/5 px-2.5 py-2"
              >
                <div
                  class="flow-detail-institution-head flex items-center justify-between gap-2"
                >
                  <span
                    class="flow-detail-institution-name text-xs font-medium text-foreground"
                  >
                    {{ rel.institutionName || rel.institutionId || '-' }}
                  </span>
                  <Space size="small">
                    <Tag :color="rel.relationType === 'BASIS' ? 'red' : 'blue'">
                      {{ rel.relationType === 'BASIS' ? '强制依据' : '参考' }}
                    </Tag>
                    <Tag v-if="rel.inherited" color="default">继承</Tag>
                  </Space>
                </div>
                <div
                  v-if="rel.versionName"
                  class="flow-detail-institution-sub mt-1 text-[11px] text-muted-foreground"
                >
                  版本：{{ rel.versionName }}
                </div>
                <div
                  v-if="rel.clauseRef"
                  class="flow-detail-institution-sub mt-1 text-[11px] text-muted-foreground"
                >
                  条款：{{ rel.clauseRef }}
                </div>
                <div
                  v-if="rel.requirementSummary"
                  class="flow-detail-institution-summary mt-1 text-xs leading-[18px] text-foreground/80"
                >
                  {{ rel.requirementSummary }}
                </div>
              </div>
            </div>

            <div class="flow-detail-section-title">
              历史发布版本
              <span class="flow-detail-section-count">{{
                publishedVersions.length
              }}</span>
            </div>
            <div
              v-if="publishedVersions.length === 0"
              class="flow-detail-empty-text rounded-md bg-card px-3 py-2.5 text-xs text-muted-foreground"
            >
              暂无历史发布版本
            </div>
            <div v-else class="flow-detail-version-list flex flex-col gap-1.5">
              <div
                v-for="version in publishedVersions"
                :key="version.id"
                class="flow-detail-version-item cursor-pointer rounded-md border border-border px-2.5 py-2 transition-all hover:border-primary/40 hover:bg-primary/10"
                :class="{
                  'is-current border-primary bg-primary/10':
                    version.id === detail.versionId,
                }"
                @click="handleOpenVersion(version)"
              >
                <div class="flow-detail-version-main flex items-center gap-1.5">
                  <span
                    class="flow-detail-version-no text-xs font-semibold text-foreground"
                    >V{{ version.versionNo }}</span>
                  <Tag :color="version.status === 1 ? 'green' : 'default'">
                    {{ version.status === 1 ? '已发布' : '已归档' }}
                  </Tag>
                  <Tag v-if="version.current" color="blue">当前生效</Tag>
                </div>
                <div
                  class="flow-detail-version-meta mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground"
                >
                  <span>发布时间：{{ version.publishTime || '-' }}</span>
                  <span v-if="version.reviewer">发布人：{{ version.reviewer }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <RelatedFlowPreviewModal
      v-model:open="relatedModelPreviewOpen"
      :flow-id="detail.flowId || flowId"
      :flow-name="detail.name"
      :model="currentRelatedModel"
    />
  </Page>
</template>
