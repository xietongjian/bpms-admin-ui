<script lang="ts" setup>
import type {
  BusinessFlowReferenceArchitecture,
  BusinessFlowTemplate,
} from '#/api/bpm/businessFlowAi';

import { computed, nextTick, ref, watch } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons-vue';
import { Button, Empty, Input, Select, Spin, Tabs, Tag } from 'ant-design-vue';

import {
  getBusinessFlowReferenceArchitectures,
  getBusinessFlowTemplates,
  recommendBusinessFlowTemplates,
} from '#/api/bpm/businessFlowAi';
import { IntegralDesigner } from '#/components/LogicFlowDesigner';

defineOptions({ name: 'FlowTemplateCenterPage' });

const { isDark } = usePreferences();
const TabPane = Tabs.TabPane;

const loading = ref(false);
const templates = ref<BusinessFlowTemplate[]>([]);
const architectures = ref<BusinessFlowReferenceArchitecture[]>([]);
const keyword = ref('');
const category = ref<string | undefined>(undefined);
const complexity = ref<string | undefined>(undefined);
const industry = ref<string | undefined>(undefined);
const activeTab = ref('templates');
const activeTemplate = ref<BusinessFlowTemplate | null>(null);
const recommendation = ref<null | {
  reason: string;
  templates: BusinessFlowTemplate[];
  architectures: BusinessFlowReferenceArchitecture[];
}>(null);
const recommendationLoading = ref(false);

const [PreviewModal, previewModalApi] = useVbenModal({
  class: 'w-[1100px] max-w-[94vw]',
  title: '流程模板预览',
  onCancel() {
    previewModalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    void nextTick(() => {
      void nextTick(() => {
        const graph = activeTemplate.value?.graph;
        designerRef.value?.importNewData?.({
          nodes: Array.isArray(graph?.nodes) ? graph.nodes : [],
          edges: Array.isArray(graph?.edges) ? graph.edges : [],
        });
        setTimeout(() => designerRef.value?.fitView?.(), 80);
      });
    });
  },
});
const designerRef = ref<InstanceType<typeof IntegralDesigner>>();

const categories = computed(() =>
  [
    ...new Set(templates.value.map((t) => t.category).filter(Boolean)),
  ].toSorted(),
);
const industries = computed(() =>
  [
    ...new Set(templates.value.map((t) => t.industry).filter(Boolean)),
  ].toSorted(),
);
const complexities = computed(() =>
  [
    ...new Set(templates.value.map((t) => t.complexity).filter(Boolean)),
  ].toSorted(),
);

const filteredTemplates = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  const recommendedCodes = new Set(
    recommendation.value?.templates?.map((t) => t.code) || [],
  );
  return templates.value
    .filter((t) => {
      if (category.value && t.category !== category.value) return false;
      if (complexity.value && t.complexity !== complexity.value) return false;
      if (industry.value && t.industry !== industry.value) return false;
      if (kw) {
        const hay =
          `${t.name} ${t.code} ${t.description} ${(t.tags || []).join(' ')} ${t.category}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    })
    .toSorted((a, b) => {
      if (recommendedCodes.has(a.code) && !recommendedCodes.has(b.code))
        return -1;
      if (!recommendedCodes.has(a.code) && recommendedCodes.has(b.code))
        return 1;
      return (b.recommendScore ?? 0) - (a.recommendScore ?? 0);
    });
});

const stats = computed(() => ({
  templates: templates.value.length,
  categories: categories.value.length,
  architectures: architectures.value.length,
  industries: industries.value.length,
  nodes: templates.value.reduce(
    (sum, t) => sum + (t.graph?.nodes?.length || 0),
    0,
  ),
}));

async function loadData() {
  loading.value = true;
  try {
    const [tplList, archList] = await Promise.all([
      getBusinessFlowTemplates(),
      getBusinessFlowReferenceArchitectures(),
    ]);
    templates.value = Array.isArray(tplList) ? tplList : [];
    architectures.value = Array.isArray(archList) ? archList : [];
  } finally {
    loading.value = false;
  }
}

function openPreview(tpl: BusinessFlowTemplate) {
  activeTemplate.value = tpl;
  previewModalApi.setState({ title: `流程模板预览 · ${tpl.name}` }).open();
}

async function handleRecommend() {
  recommendationLoading.value = true;
  try {
    const res = await recommendBusinessFlowTemplates({
      content: keyword.value.trim(),
    });
    recommendation.value = res || null;
    activeTab.value = 'templates';
  } finally {
    recommendationLoading.value = false;
  }
}

function viewArchitectureTemplates(arch: BusinessFlowReferenceArchitecture) {
  category.value = undefined;
  complexity.value = undefined;
  industry.value = undefined;
  keyword.value = '';
  recommendation.value = {
    reason: `参考架构「${arch.name}」推荐模板`,
    templates: templates.value.filter((t) =>
      (arch.recommendedTemplateCodes || []).includes(t.code),
    ),
    architectures: [arch],
  };
  activeTab.value = 'templates';
}

function resetFilters() {
  keyword.value = '';
  category.value = undefined;
  complexity.value = undefined;
  industry.value = undefined;
  recommendation.value = null;
}

watch(isDark, () => {
  // 主题切换时 IntegralDesigner 通过 usePreferences 自动响应
});

void loadData();
</script>

<template>
  <Page content-class="flow-template-page">
    <div class="ft-shell max-w-[1600px] m-[0_auto]">
      <div
        class="ft-hero flex items-center justify-between border gap-[16px] px-[24px] py-[22px] mb-[16px] border-primary/30 rounded-[10px] bg-gradient-to-r from-primary/10 via-card to-card max-[1100px]:flex-col max-[1100px]:items-start"
      >
        <div>
          <div
            class="ft-badge inline-block font-semibold px-[8px] py-[2px] rounded-[10px] bg-primary/10 text-primary text-[11px] mb-[6px]"
          >
            流程建模 · 资产复用
          </div>
          <h1 class="ft-title font-bold m-0 text-[22px] text-foreground">
            流程资产中心
          </h1>
          <p class="ft-desc mt-[6px] text-[13px] text-foreground/80">
            集中浏览 AI
            流程模板与行业参考架构，支持按分类、复杂度、行业筛选并预览流程图谱
          </p>
        </div>
        <div class="ft-hero-actions flex shrink-0 gap-[8px]">
          <Button :loading="recommendationLoading" @click="handleRecommend">
            <template #icon><ThunderboltOutlined /></template>
            智能推荐
          </Button>
          <Button @click="loadData">
            <template #icon><ReloadOutlined /></template>
            刷新
          </Button>
        </div>
      </div>

      <div
        class="ft-stat-grid grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[12px] mb-[16px] max-[1100px]:grid-cols-[repeat(2,minmax(0,1fr))]"
      >
        <div
          class="ft-stat-card bg-card border border-border rounded-[8px] px-[18px] py-[14px]"
        >
          <div class="ft-stat-label text-[12px] text-muted-foreground">
            流程模板
          </div>
          <div
            class="ft-stat-value font-bold text-[26px] text-foreground leading-[1.35]"
          >
            {{ stats.templates }}
          </div>
          <div class="ft-stat-sub text-[11px] text-muted-foreground">
            覆盖 {{ stats.categories }} 个业务分类
          </div>
        </div>
        <div
          class="ft-stat-card bg-card border border-border rounded-[8px] px-[18px] py-[14px]"
        >
          <div class="ft-stat-label text-[12px] text-muted-foreground">
            参考架构
          </div>
          <div
            class="ft-stat-value font-bold text-[26px] text-foreground leading-[1.35]"
          >
            {{ stats.architectures }}
          </div>
          <div class="ft-stat-sub text-[11px] text-muted-foreground">
            行业最佳实践
          </div>
        </div>
        <div
          class="ft-stat-card bg-card border border-border rounded-[8px] px-[18px] py-[14px]"
        >
          <div class="ft-stat-label text-[12px] text-muted-foreground">
            覆盖行业
          </div>
          <div
            class="ft-stat-value font-bold text-[26px] text-foreground leading-[1.35]"
          >
            {{ stats.industries }}
          </div>
          <div class="ft-stat-sub text-[11px] text-muted-foreground">
            按行业场景筛选
          </div>
        </div>
        <div
          class="ft-stat-card bg-card border border-border rounded-[8px] px-[18px] py-[14px]"
        >
          <div class="ft-stat-label text-[12px] text-muted-foreground">
            模板节点总量
          </div>
          <div
            class="ft-stat-value font-bold text-[26px] text-foreground leading-[1.35]"
          >
            {{ stats.nodes }}
          </div>
          <div class="ft-stat-sub text-[11px] text-muted-foreground">
            可直接复用建模
          </div>
        </div>
      </div>

      <div
        class="ft-main-card bg-card border border-border rounded-[8px] px-[16px] pt-[12px] pb-[20px]"
      >
        <Tabs v-model:active-key="activeTab" class="ft-tabs">
          <TabPane key="templates" tab="流程模板">
            <div class="ft-filter-bar flex flex-wrap gap-[8px] mb-[14px]">
              <Input
                v-model:value="keyword"
                allow-clear
                placeholder="搜索模板名称、编码、标签、描述"
                class="ft-search max-w-full w-[320px]"
              >
                <template #prefix><SearchOutlined /></template>
              </Input>
              <Select
                v-model:value="category"
                allow-clear
                placeholder="业务分类"
                class="ft-select w-[150px]"
                :options="categories.map((c) => ({ label: c, value: c }))"
              />
              <Select
                v-model:value="complexity"
                allow-clear
                placeholder="复杂度"
                class="ft-select w-[150px]"
                :options="complexities.map((c) => ({ label: c, value: c }))"
              />
              <Select
                v-model:value="industry"
                allow-clear
                placeholder="行业"
                class="ft-select w-[150px]"
                :options="industries.map((c) => ({ label: c, value: c }))"
              />
              <Button @click="resetFilters">重置</Button>
            </div>

            <div
              v-if="recommendation"
              class="ft-rec-banner flex items-center gap-[8px] px-[12px] py-[8px] mb-[12px] rounded-[6px] bg-primary/10 text-primary text-[13px] [&_a]:ml-auto [&_a]:cursor-pointer"
            >
              <ThunderboltOutlined />
              <span>{{ recommendation.reason }}</span>
              <a @click="recommendation = null">清除推荐</a>
            </div>

            <Spin :spinning="loading">
              <div
                v-if="filteredTemplates.length === 0"
                class="ft-empty py-[60px] text-center"
              >
                <Empty description="没有匹配的流程模板" />
              </div>
              <div
                v-else
                class="ft-card-grid grid grid-cols-[repeat(auto-fill,minmax(310px,1fr))] gap-[12px]"
              >
                <div
                  v-for="tpl in filteredTemplates"
                  :key="tpl.code"
                  class="ft-tpl-card flex flex-col p-[14px] border border-border rounded-[8px] transition-all duration-200 hover:border-primary/50 hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
                >
                  <div
                    class="ft-tpl-head flex items-center justify-between gap-[8px]"
                  >
                    <div
                      class="ft-tpl-name text-[14px] font-semibold text-foreground overflow-hidden text-ellipsis whitespace-nowrap"
                      :title="tpl.name"
                    >
                      {{ tpl.name }}
                    </div>
                    <Tag v-if="tpl.category" color="blue">
                      {{ tpl.category }}
                    </Tag>
                  </div>
                  <div
                    class="ft-tpl-code text-[11px] text-muted-foreground mt-[2px]"
                  >
                    {{ tpl.code }}
                  </div>
                  <div
                    class="ft-tpl-desc text-[12px] text-foreground/80 leading-[1.6] my-[8px] min-h-[38px]"
                  >
                    {{ tpl.description || '暂无模板描述' }}
                  </div>
                  <div
                    class="ft-tpl-meta flex flex-wrap items-center gap-[6px] text-[11px] text-muted-foreground"
                  >
                    <Tag v-if="tpl.complexity">{{ tpl.complexity }}</Tag>
                    <Tag v-if="tpl.industry">{{ tpl.industry }}</Tag>
                    <span class="ft-tpl-count">
                      {{ tpl.graph?.nodes?.length || 0 }} 节点 /
                      {{ tpl.graph?.edges?.length || 0 }} 连线
                    </span>
                  </div>
                  <div
                    v-if="tpl.tags?.length"
                    class="ft-tpl-tags flex flex-wrap gap-[4px] mt-[8px]"
                  >
                    <span
                      v-for="tag in tpl.tags.slice(0, 4)"
                      :key="tag"
                      class="ft-tag text-[10px] px-[6px] py-[1px] rounded-[4px] bg-muted/40 text-foreground/80"
                    >
                      {{ tag }}
                    </span>
                  </div>
                  <div
                    class="ft-tpl-footer flex items-center justify-between mt-auto pt-[8px] border-t border-dashed border-border text-[11px] text-muted-foreground"
                  >
                    <span
                      v-if="tpl.referenceArchitectureName"
                      class="ft-tpl-ref"
                    >
                      架构：{{ tpl.referenceArchitectureName }}
                    </span>
                    <Button type="link" size="small" @click="openPreview(tpl)">
                      预览流程图 <ArrowRightOutlined />
                    </Button>
                  </div>
                </div>
              </div>
            </Spin>
          </TabPane>

          <TabPane key="architectures" tab="参考架构">
            <div
              v-if="architectures.length === 0"
              class="ft-empty py-[60px] text-center"
            >
              <Empty description="暂无参考架构" />
            </div>
            <div
              v-else
              class="ft-arch-grid grid grid-cols-[repeat(auto-fill,minmax(380px,1fr))] gap-[14px]"
            >
              <div
                v-for="arch in architectures"
                :key="arch.code"
                class="ft-arch-card border border-border rounded-[8px] p-[14px]"
              >
                <div class="ft-arch-head flex items-center justify-between">
                  <div
                    class="ft-arch-name text-[15px] font-semibold text-foreground"
                  >
                    {{ arch.name }}
                  </div>
                  <Tag color="geekblue">{{ arch.industry || '通用' }}</Tag>
                </div>
                <div
                  class="ft-arch-code text-[11px] text-muted-foreground mt-[2px]"
                >
                  {{ arch.code }}
                </div>
                <div
                  class="ft-arch-desc text-[12px] text-foreground/80 m-[8px_0_12px] leading-[1.6]"
                >
                  {{ arch.description }}
                </div>
                <div
                  class="ft-arch-groups flex flex-col gap-[6px] max-h-[260px] overflow-y-auto"
                >
                  <div
                    v-for="group in arch.processGroups || []"
                    :key="group.name"
                    class="ft-arch-group px-[8px] py-[6px] bg-card rounded-[6px]"
                  >
                    <div
                      class="ft-arch-group-title text-[12px] font-semibold text-foreground"
                    >
                      {{ group.name }}
                    </div>
                    <div
                      class="ft-arch-group-items flex flex-wrap gap-[6px] mt-[4px] text-[11px] text-foreground/80 [&_span]:px-[6px] [&_span]:py-[1px] [&_span]:bg-card [&_span]:border [&_span]:border-border [&_span]:rounded-[4px]"
                    >
                      <span v-for="p in group.processes || []" :key="p">{{
                        p
                      }}</span>
                    </div>
                  </div>
                </div>
                <div
                  class="ft-arch-footer flex items-center justify-between mt-[10px] pt-[8px] border-t border-dashed border-border text-[11px] text-muted-foreground"
                >
                  <span>
                    <CheckCircleOutlined /> 推荐模板
                    {{ arch.recommendedTemplateCodes?.length || 0 }} 个
                  </span>
                  <Button
                    type="link"
                    size="small"
                    @click="viewArchitectureTemplates(arch)"
                  >
                    查看关联模板 <ArrowRightOutlined />
                  </Button>
                </div>
              </div>
            </div>
          </TabPane>
        </Tabs>
      </div>
    </div>

    <PreviewModal>
      <div v-if="activeTemplate" class="ft-preview flex flex-col h-[640px]">
        <div
          class="ft-preview-meta px-[12px] py-[8px] border-b border-border text-[13px] [&_strong]:mr-[8px]"
        >
          <div>
            <strong>{{ activeTemplate.name }}</strong>
            <span
              class="ft-preview-code text-[11px] text-muted-foreground mr-[8px]"
              >{{ activeTemplate.code }}</span>
            <Tag v-if="activeTemplate.category" color="blue">
              {{ activeTemplate.category }}
            </Tag>
          </div>
          <div class="ft-preview-desc text-[12px] text-foreground/80 mt-[4px]">
            {{ activeTemplate.description }}
          </div>
        </div>
        <div class="ft-preview-canvas flex-1 min-h-0">
          <IntegralDesigner
            ref="designerRef"
            :editable="false"
            :auto-fit-on-resize="true"
            :minimap="false"
            :theme="isDark ? 'dark' : 'light'"
          />
        </div>
        <div
          v-if="activeTemplate.flowMeta"
          class="ft-preview-info flex flex-wrap gap-[12px] px-[12px] py-[8px] border-t border-border text-[11px] text-foreground/80"
        >
          <span v-if="activeTemplate.flowMeta.objective">
            目标：{{ activeTemplate.flowMeta.objective }}
          </span>
          <span v-if="activeTemplate.flowMeta.processStart">
            起点：{{ activeTemplate.flowMeta.processStart }}
          </span>
          <span v-if="activeTemplate.flowMeta.processEnd">
            终点：{{ activeTemplate.flowMeta.processEnd }}
          </span>
          <span v-if="activeTemplate.flowMeta.processKpi">
            KPI：{{ activeTemplate.flowMeta.processKpi }}
          </span>
        </div>
      </div>
    </PreviewModal>
  </Page>
</template>
