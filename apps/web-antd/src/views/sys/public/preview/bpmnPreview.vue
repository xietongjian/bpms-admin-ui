<script lang="ts" setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { preferences, usePreferences } from '@vben/preferences';

import { CompressOutlined, MinusOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { BpmnViewer } from '@dragon-x/bpmn-viewer';
import { Button, Empty, Spin } from 'ant-design-vue';

import { getBpmnXmlByModelKey } from '#/api/bpm/viewXml';

import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

defineOptions({ name: 'BpmnPreview' });

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.1;

const minZoomPercent = MIN_ZOOM * 100;
const maxZoomPercent = MAX_ZOOM * 100;

const route = useRoute();
const router = useRouter();
const { isDark } = usePreferences();

const viewerTheme = computed(() => (isDark.value ? 'dark' : 'light'));

// 从地址栏获取 ?modelKey=xxxx
const modelKey = computed(() => {
  const value = route.query.modelKey;
  return (Array.isArray(value) ? value[0] : value) || '';
});

const title = computed(() => `流程图-${modelKey.value || '-'}`);

const modelXml = ref('');
const loading = ref(false);
const errorText = ref('');
const viewerKey = ref(0);
const zoomPercent = ref(100);

const bpmnViewerRef = shallowRef<any>();
const bpmnViewer = shallowRef<any>();
const zoomScale = ref(1);

const emptyText = computed(() => {
  if (!modelKey.value) {
    return 'modelKey为空，加载失败！';
  }
  return errorText.value || '加载表单失败！';
});

// 点击左上角 Logo 进入主页（根路由）
function handleLogoClick() {
  void router.push('/');
}

async function loadModelXml() {
  const key = modelKey.value;

  modelXml.value = '';
  errorText.value = '';

  if (!key) {
    return;
  }

  loading.value = true;
  try {
    const xml = await getBpmnXmlByModelKey(key);
    if (!xml || typeof xml !== 'string') {
      errorText.value = '加载设计器XML失败！';
      return;
    }
    modelXml.value = xml;
    viewerKey.value += 1;
  } catch {
    errorText.value = '加载设计器XML失败！';
  } finally {
    loading.value = false;
  }
}

watch(modelKey, loadModelXml, { immediate: true });

function handleViewerInit(modeler: any) {
  bpmnViewer.value = modeler;

  const canvas = modeler.get('canvas');
  updateZoom(canvas.zoom());

  // 画布缩放（按钮、滚轮、适配窗口）后同步显示比例
  modeler.on('canvas.viewbox.changed', ({ viewbox }: any) => {
    updateZoom(viewbox?.scale);
  });
}

function updateZoom(scale?: number) {
  if (!scale) {
    return;
  }
  zoomScale.value = scale;
  zoomPercent.value = Math.floor(scale * 100);
}

function getCanvas() {
  return bpmnViewer.value?.get('canvas');
}

function zoomTo(scale: number) {
  const canvas = getCanvas();
  if (!canvas) {
    return;
  }
  const nextScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(scale * 100) / 100));
  canvas.zoom(nextScale);
  updateZoom(canvas.zoom());
}

function zoomIn() {
  zoomTo(zoomScale.value + ZOOM_STEP);
}

function zoomOut() {
  zoomTo(zoomScale.value - ZOOM_STEP);
}

function resetZoom() {
  zoomTo(1);
}

function fitViewport() {
  const canvas = getCanvas();
  if (!canvas) {
    return;
  }
  canvas.zoom('fit-viewport', 'center');
  updateZoom(canvas.zoom());
}

onBeforeUnmount(() => {
  bpmnViewer.value = undefined;
  bpmnViewerRef.value = undefined;
});
</script>

<template>
  <div class="fixed inset-0 z-10 flex flex-col overflow-hidden bg-white dark:bg-[#141414]">
    <div
      class="flex h-12 flex-none items-center gap-2 border-b border-[#f0f0f0] px-4 dark:border-[#303030]"
    >
      <img
        class="h-7 flex-none cursor-pointer select-none object-contain transition-opacity duration-200 hover:opacity-80"
        :src="preferences.logo.source"
        alt="logo"
        title="返回首页"
        @click="handleLogoClick"
      />
      <span
        class="truncate text-[15px] font-semibold leading-[22px] text-[rgba(0,0,0,0.88)] dark:text-[rgba(255,255,255,0.85)]"
      >
        {{ title }}
      </span>
      <span
        v-if="modelKey"
        class="flex-none rounded-[10px] bg-[rgba(0,0,0,0.04)] px-2 py-0.5 font-mono text-xs leading-[18px] text-[rgba(0,0,0,0.45)] dark:bg-[rgba(255,255,255,0.08)] dark:text-[rgba(255,255,255,0.45)]"
      >
        {{ modelKey }}
      </span>
    </div>

    <div class="relative min-h-0 flex-1">
      <BpmnViewer
        v-if="modelXml"
        :key="viewerKey"
        ref="bpmnViewerRef"
        class="h-full w-full"
        :xml="modelXml"
        :theme="viewerTheme"
        local="zh_CN"
        translate-prefix="bpmn.information."
        :toolbar="false"
        @viewer-init="handleViewerInit"
      />

      <div
        v-if="loading"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3"
      >
        <Spin size="large" />
        <span class="text-sm text-[rgba(0,0,0,0.45)] dark:text-[rgba(255,255,255,0.45)]">
          加载中...
        </span>
      </div>

      <div
        v-else-if="!modelXml"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3"
      >
        <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" :description="emptyText" />
      </div>

      <div
        v-if="modelXml && !loading"
        class="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/90 px-2.5 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.12)] backdrop-blur-[6px] dark:bg-[rgba(30,30,30,0.9)] dark:shadow-[0_6px_16px_rgba(0,0,0,0.5)]"
      >
        <Button
          shape="circle"
          size="small"
          type="text"
          title="缩小"
          :disabled="zoomPercent <= minZoomPercent"
          @click="zoomOut"
        >
          <MinusOutlined />
        </Button>

        <Button
          class="min-w-[52px] !px-1 tabular-nums"
          size="small"
          type="text"
          title="实际大小"
          @click="resetZoom"
        >
          {{ zoomPercent }}%
        </Button>

        <Button
          shape="circle"
          size="small"
          type="text"
          title="按窗口大小显示"
          @click="fitViewport"
        >
          <CompressOutlined />
        </Button>

        <Button
          shape="circle"
          size="small"
          type="text"
          title="放大"
          :disabled="zoomPercent >= maxZoomPercent"
          @click="zoomIn"
        >
          <PlusOutlined />
        </Button>
      </div>
    </div>
  </div>
</template>
