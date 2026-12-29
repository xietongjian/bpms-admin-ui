<script lang="ts" setup>
import type { FlowOverviewData } from '#/api/bpm/flowOverview';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  ApartmentOutlined,
  BarChartOutlined,
  FileTextOutlined,
  LinkOutlined,
  NodeIndexOutlined,
  PartitionOutlined,
  ProjectOutlined,
  RightOutlined,
} from '@ant-design/icons-vue';
import { Button, message, Space } from 'ant-design-vue';

import { getFlowOverview } from '#/api/bpm/flowOverview';

defineOptions({ name: 'BpmHome' });

const router = useRouter();
const loading = ref(false);
const overview = ref<FlowOverviewData | null>(null);

const statistics = computed<FlowOverviewData['statistics']>(
  () =>
    overview.value?.statistics ?? {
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
);

const diagramReadyPercent = computed(() => {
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

const statCards = computed(() => [
  {
    key: 'framework',
    label: '流程体系',
    value: statistics.value.systemCount,
    unit: '个',
    sub: `流程架构 ${statistics.value.frameworkCount} 个`,
    icon: ProjectOutlined,
    path: '/bpm/framework',
  },
  {
    key: 'businessFlow',
    label: '业务流程',
    value: statistics.value.businessFlowCount,
    unit: '条',
    sub: `已发布 ${statistics.value.publishedCount} 条`,
    icon: FileTextOutlined,
    path: '/bpm/businessFlow',
  },
  {
    key: 'association',
    label: '审批关联',
    value: statistics.value.linkedFlowCount,
    unit: '条',
    sub: `未关联 ${statistics.value.unlinkedFlowCount} 条`,
    icon: LinkOutlined,
    path: '/bpm/businessFlowModelinfo',
  },
  {
    key: 'diagram',
    label: '流程图就绪率',
    value: diagramReadyPercent.value,
    unit: '%',
    sub: `旧图 ${statistics.value.legacyDiagramCount} 条 · 未绘制 ${statistics.value.emptyDiagramCount} 条`,
    icon: ApartmentOutlined,
    path: '/bpm/flowOverview',
  },
]);

function goOverview() {
  void router.push({ path: '/bpm/flowOverview' });
}

function goPanorama() {
  void router.push({
    path: router.hasRoute('FlowPanorama')
      ? '/bpm/flowOverview/panorama'
      : '/bpm/flowOverview',
  });
}

const navCards = [
  {
    title: '业务统计',
    desc: '查看发布、覆盖、审批关联与治理缺口',
    icon: BarChartOutlined,
    action: goOverview,
  },
  {
    title: '业务全景',
    desc: '按流程目录查看已发布的体系、架构与流程',
    icon: NodeIndexOutlined,
    action: goPanorama,
  },
  {
    title: '体系架构',
    desc: '维护企业流程体系与流程架构图',
    icon: ProjectOutlined,
    action: () => void router.push({ path: '/bpm/framework' }),
  },
  {
    title: '业务建模',
    desc: '绘制和维护业务流程、版本与评审',
    icon: PartitionOutlined,
    action: () => void router.push({ path: '/bpm/businessFlow' }),
  },
  {
    title: '业务关联',
    desc: '关联业务流程与审批流程，补充制度依据',
    icon: LinkOutlined,
    action: () => void router.push({ path: '/bpm/businessFlowModelinfo' }),
  },
  {
    title: '制度管理',
    desc: '维护制度分类、制度文件与版本',
    icon: FileTextOutlined,
    action: () =>
      void router.push({ path: '/institution/institutionManagement' }),
  },
];

async function loadOverview() {
  try {
    loading.value = true;
    overview.value = await getFlowOverview();
  } catch (error) {
    console.error(error);
    message.error('加载流程概览失败');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadOverview();
});
</script>

<template>
  <Page auto-content-height content-class="bg-muted/40 p-4">
    <div class="mx-auto min-h-full max-w-[1600px]" v-loading="loading">
      <div
        class="mb-4 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-gradient-to-r from-card via-primary/5 to-primary/10 px-6 py-5"
      >
        <div>
          <span
            class="mb-2 inline-flex items-center rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"
          >
            流程梳理
          </span>
          <div class="text-[22px] font-bold leading-[30px] text-foreground">
            流程治理工作台
          </div>
          <div class="mt-1 text-[13px] text-muted-foreground">
            统一管理流程体系、业务流程、审批关联与制度依据，快速进入日常治理工作。
          </div>
        </div>
        <Space :size="8" wrap>
          <Button type="primary" @click="goOverview">
            <template #icon><BarChartOutlined /></template>
            查看业务统计
          </Button>
          <Button @click="goPanorama">
            <template #icon><NodeIndexOutlined /></template>
            进入业务全景
          </Button>
        </Space>
      </div>

      <div class="mb-4 grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2">
        <div
          v-for="card in statCards"
          :key="card.key"
          class="relative flex min-h-[142px] cursor-pointer flex-col overflow-hidden rounded-lg border border-border bg-card px-4 pb-3 pt-3.5 transition-[border-color,box-shadow] duration-200 before:absolute before:left-0 before:top-0 before:h-[3px] before:w-full before:bg-primary before:content-[''] hover:border-primary/60 hover:shadow-md"
          @click="void router.push({ path: card.path })"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs text-muted-foreground">{{ card.label }}</span>
            <span
              class="inline-flex h-[26px] w-[26px] items-center justify-center rounded-md bg-primary/10 text-sm text-primary"
            >
              <component :is="card.icon" />
            </span>
          </div>
          <div
            class="mt-1.5 text-[26px] font-bold leading-[34px] text-foreground"
          >
            {{ card.value
            }}<span class="ml-0.5 text-xs font-normal text-muted-foreground">{{
              card.unit
            }}</span>
          </div>
          <div class="mt-1 truncate text-xs text-muted-foreground">
            {{ card.sub }}
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-border bg-card p-4">
        <div class="mb-3">
          <div class="text-base font-semibold text-foreground">
            流程梳理入口
          </div>
          <div class="text-xs text-muted-foreground">
            选择需要进入的治理页面
          </div>
        </div>
        <div class="grid grid-cols-3 gap-3 max-[900px]:grid-cols-2">
          <div
            v-for="item in navCards"
            :key="item.title"
            class="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-primary/60 hover:bg-primary/5"
            @click="item.action()"
          >
            <span
              class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-base text-primary"
            >
              <component :is="item.icon" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-semibold text-foreground">
                {{ item.title }}
              </div>
              <div class="truncate text-xs text-muted-foreground">
                {{ item.desc }}
              </div>
            </div>
            <RightOutlined class="text-xs text-muted-foreground" />
          </div>
        </div>
      </div>
    </div>
  </Page>
</template>
