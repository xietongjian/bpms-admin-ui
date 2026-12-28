<script lang="ts" setup>
import { computed, ref, shallowRef, unref } from 'vue';

import { usePreferences } from '@vben/preferences';

import {
  CompressOutlined,
  ExpandOutlined,
  MinusOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue';
import { BpmnPresetViewer } from '@dragon-x/bpmn-viewer';
import { Button, Space } from 'ant-design-vue';

import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

defineProps({
  title: {
    type: String,
    default: '流程预览',
  },
});
const { isDark } = usePreferences();
const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const isFitView = ref<boolean>(false);
const fitViewScaleRate = ref(1);
const defaultZoom = ref<number>(1);
const presetViewer = ref<any>();
const bpmnViewer = shallowRef();

const modelName = ref('');

const processInstanceId = ref('');
const processModelKey = ref('');

/* const destroyModeler = () => {
  bpmnViewer.value?.clear();
}*/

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
  setTimeout(() => {
    isFitView.value = true;
    const canvas = bpmnViewer.value?.get('canvas');
    canvas.zoom(defaultZoom.value);
    canvas.zoom('fit-viewport', { x: 0, y: 0 });
    defaultZoom.value = canvas.zoom();
  }, 100);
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

async function handleDownloadClick({ key }) {
  await presetViewer.value?.downloadProcess(key, unref(modelName));
}

function handleViewerInit(v) {
  bpmnViewer.value = v;
}

function handleDataChange(data) {
  modelName.value = data.modelName;
  setTimeout(() => {
    processFitViewer();
  });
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
</script>

<template>
  <div
    class="bpmn-container h-full w-full overflow-visible px-[10px] [&_.bpmn-viewer__toolbar]:hidden [&_.bpmn-viewer__toolbar_.arco-btn-group]:hidden [&_.ant-modal_.ant-modal-content_.ant-modal-body_.scroll-container]:p-0 [&_.ant-modal_.ant-modal-content_.ant-modal-body_.scroll-container]:overflow-visible [&_.ant-modal_.ant-modal-content_.ant-modal-body_.scrollbar__wrap]:overflow-visible [&_.ant-modal_.ant-modal-content_.ant-modal-body:hover_.svg-controller]:bottom-[5px] [&_.ant-modal_.ant-modal-content_.ant-modal-body:hover_.svg-controller]:z-[9] [&_.ant-modal_.ant-modal-content_.ant-modal-body:hover_.svg-controller]:opacity-100 [&_.svg-controller]:absolute [&_.svg-controller]:bottom-[-5px] [&_.svg-controller]:z-[99] [&_.svg-controller]:m-auto [&_.svg-controller]:w-full [&_.svg-controller]:text-center [&_.svg-controller]:opacity-0 [&_.svg-controller]:transition-all [&_.svg-controller]:duration-800 [&_.scale-rate]:text-[14px] [&_.scale-rate]:leading-[20px] [&_.svg-container]:h-full [&_.svg-container]:cursor-move [&_g.layer-djs-grid-line_rect]:fill-transparent! [&_.bjs-powered-by]:hidden [&_.bjs-breadcrumbs]:hidden"
  >
    <div class="containers">
      <BpmnPresetViewer
        v-if="processInstanceId || processModelKey"
        ref="presetViewer"
        :theme="getTheme"
        local="zh_CN"
        translate-prefix="bpmn.information."
        :proc-inst-id="processInstanceId"
        :model-key="processModelKey"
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
