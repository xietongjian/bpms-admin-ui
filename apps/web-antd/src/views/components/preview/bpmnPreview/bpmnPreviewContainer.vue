<script lang="ts" setup>
import { computed, onMounted, ref, shallowRef, unref, watch } from 'vue';

import { i18n, useI18n } from '@vben/locales';
import { usePreferences } from '@vben/preferences';

import {
  CompressOutlined,
  ExpandOutlined,
  MinusOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue';
import { BpmnPresetViewer } from '@dragon-x/bpmn-viewer';
import { useElementSize, useWindowFocus } from '@vueuse/core';
import { Button, Space } from 'ant-design-vue';

import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

const props = defineProps({
  title: {
    type: String,
    default: '流程预览',
  },
  modelKey: {
    type: String,
    default: '',
  },
  procInstId: {
    type: String,
    default: '',
  },
  procDefId: {
    type: String,
    default: '',
  },
});
const emit = defineEmits(['data-change']);
const { isDark } = usePreferences();
const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const { messages } = i18n.global;
const { mergeLocaleMessage } = useI18n();
onMounted(() => {
  mergeLocaleMessage('zh-CN', messages.value['zh-CN']);
});

const isFitView = ref<boolean>(false);
const fitViewScaleRate = ref(1);
const defaultZoom = ref<number>(1);
const presetViewer = ref<any>();
const bpmnViewer = shallowRef();

const modelName = ref('');

const processInstanceId = ref('');
const processModelKey = ref('');
const { width, height } = useElementSize(presetViewer);

const sizeTimer = ref(false);

watch(
  height,
  (newValues, oldValues) => {
    if (!sizeTimer.value) {
      sizeTimer.value = true;
      setTimeout(() => {
        processFitViewer();
        sizeTimer.value = false;
      }, 100);
    }
  },
  {
    immediate: false, // 如果需要在组件实例化时立即执行，则设置为true
  },
);

// 窗口聚焦时自动刷新流程图（对应旧项目 useRequest 的 refreshOnWindowFocus）
const windowFocused = useWindowFocus();
watch(windowFocused, (focused) => {
  if (focused && (props.procInstId || props.procDefId)) {
    presetViewer.value?.reloadViewerXML('', props.procInstId, props.procDefId);
  }
});

function processFitContainer() {
  const canvas = bpmnViewer.value?.get('canvas');

  if (isFitView.value) {
    isFitView.value = false;
    canvas.zoom('fit-viewport', { x: 0, y: 0 });
    defaultZoom.value = canvas.zoom();
  } else {
    isFitView.value = true;
    defaultZoom.value = 1;
    canvas.zoom('fit-viewport', { x: 0, y: 0 });
    canvas.zoom(defaultZoom.value);
  }
}
function processFitViewer() {
  isFitView.value = true;
  try {
    const canvas = bpmnViewer.value?.get('canvas');

    canvas.zoom(defaultZoom.value);
    canvas.zoom('fit-viewport', { x: 0, y: 0 });
    defaultZoom.value = canvas.zoom();
  } catch {
    // 忽略缩放异常，避免预览未初始化时报错
  }
}

function processZoomIn(zoomStep = 0.1) {
  let newZoom = Math.floor(defaultZoom.value * 100 + zoomStep * 100) / 100;
  if (newZoom > 4) {
    newZoom = 4;
    // throw new Error("[Process Designer Warn ]: The zoom ratio cannot be greater than 4");
  }
  defaultZoom.value = newZoom;
  bpmnViewer.value?.get('canvas').zoom(defaultZoom.value);
}

function processZoomOut(zoomStep = 0.1) {
  let newZoom = Math.floor(defaultZoom.value * 100 - zoomStep * 100) / 100;
  if (newZoom < 0.2) {
    newZoom = 0.2;
    // throw new Error("[Process Designer Warn ]: The zoom ratio cannot be less than 0.2");
  }
  defaultZoom.value = newZoom;
  bpmnViewer.value?.get('canvas').zoom(defaultZoom.value);
}

// 预览流程图时 - 鼠标滚动缩放
function changeScale(e) {
  const scal = e.deltaY > 0 ? -0.1 : 0.1;
  if (unref(defaultZoom) < 0.2) {
    defaultZoom.value = 0.2;
  }
  if (unref(defaultZoom) > 4) {
    defaultZoom.value = 4;
  }
  defaultZoom.value = unref(defaultZoom) + scal;
  bpmnViewer.value?.get('canvas').zoom(unref(defaultZoom));

  isFitView.value = defaultZoom.value >= fitViewScaleRate.value;
}

async function downloadProcess({ key }) {
  await presetViewer.value?.downloadProcess(key, unref(modelName));
}

function handleViewerInit(v) {
  bpmnViewer.value = v;
}

function handleDataChange(data) {
  modelName.value = data.modelName;
  // eslint-disable-next-line vue/custom-event-name-casing
  emit('data-change', data);
}
//
// const [registerModal, { setModalProps, changeLoading }] = useModalInner(async (data) => {
//   setModalProps({
//     width: 1100,
//     minHeight: 450,
//   });
//
//   const { modelKey, procInstId } = data;
//   processModelKey.value = modelKey;
//   processInstanceId.value = procInstId;
// });
//
// useRequest(
//   () => {
//     if (unref(processInstanceId)) {
//       init('', unref(processInstanceId));
//     }
//     return Promise.resolve({});
//   },
//   {
//     refreshOnWindowFocus: true,
//   },
// );

// function handleFullscreen() {
//   changeLoading(true);
//   processFitViewer();
//   setTimeout(() => {
//     changeLoading(false);
//   }, 200);
// }

function onCloseBpmnPreviewModal() {
  processModelKey.value = '';
  processInstanceId.value = '';
  modelName.value = '';
}

async function init(modelKey, procInstId) {
  await presetViewer.value?.reloadViewerXML(modelKey, procInstId);
}

defineExpose({ downloadProcess });
</script>

<template>
  <div
    class="bpmn-viewer-container h-full w-full overflow-visible [&_.containers:hover_.svg-controller]:bottom-[5px] [&_.containers:hover_.svg-controller]:z-[9] [&_.containers:hover_.svg-controller]:opacity-100 [&_.svg-controller]:absolute [&_.svg-controller]:bottom-[-5px] [&_.svg-controller]:z-[99] [&_.svg-controller]:m-auto [&_.svg-controller]:w-full [&_.svg-controller]:text-center [&_.svg-controller]:opacity-0 [&_.svg-controller]:transition-all [&_.svg-controller]:duration-800 [&_.scale-rate]:text-[14px] [&_.scale-rate]:leading-[20px] [&_.svg-container]:h-full [&_.svg-container]:cursor-move [&_g.layer-djs-grid-line]:opacity-10 [&_g.layer-djs-grid-line_rect]:fill-transparent! [&_.bjs-powered-by]:hidden [&_.bjs-breadcrumbs]:hidden"
  >
    <div class="containers relative h-full w-full">
      <BpmnPresetViewer
        v-if="modelKey || procInstId || procDefId"
        ref="presetViewer"
        :theme="getTheme"
        :toolbar="false"
        local="zh-CN"
        translate-prefix="information."
        :proc-inst-id="procInstId"
        :model-key="modelKey"
        :def-id="procDefId"
        @viewer-init="handleViewerInit"
        @data-change="handleDataChange"
      />
      <div class="svg-controller">
        <div class="scale-rate">
          {{ `${Math.floor(defaultZoom * 10 * 10)}%` }}
        </div>
        <Space>
          <Button
            title="缩小"
            shape="circle"
            size="small"
            @click="processZoomOut()"
            type="primary"
          >
            <MinusOutlined />
          </Button>
          <Button
            :title="isFitView ? '按窗口大小显示' : '实际大小'"
            shape="circle"
            size="small"
            @click="processFitContainer()"
            type="primary"
          >
            <CompressOutlined v-if="isFitView" />
            <ExpandOutlined v-else />
          </Button>
          <Button
            title="放大"
            shape="circle"
            size="small"
            @click="processZoomIn()"
            type="primary"
          >
            <PlusOutlined />
          </Button>
        </Space>
      </div>
    </div>
  </div>
</template>
