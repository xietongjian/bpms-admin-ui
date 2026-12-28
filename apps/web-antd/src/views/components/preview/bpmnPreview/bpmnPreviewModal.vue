<script lang="ts" setup>
import { computed, ref, shallowRef, unref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

// import { useRequest } from '@vben/hooks';
import { DownOutlined, LoadingOutlined } from '@ant-design/icons-vue';
import { Button, Dropdown, Menu } from 'ant-design-vue';

// import { BpmnPresetViewer } from '@dragon-x/bpmn-viewer';
import ApproveHistoryTimeLine from '#/views/components/process/ApproveHistoryTimeLine.vue';

import BpmnPreviewContainer from './bpmnPreviewContainer.vue';
const bpmnPreviewContainerRef = ref();
const modelKey = ref('');
const procInstId = ref('');
const procDefId = ref('');
const MenuItem = Menu.Item;

const bpmnContainerRef = ref(null);

const [BasicModal, modalApi] = useVbenModal({
  // centered: true,
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>();
      if (values) {
        modelKey.value = values.modelKey;
        procInstId.value = values.procInstId;
        procDefId.value = values.procDefId;
        modalApi.setState({ loading: false, confirmLoading: false });
      }
    } else {
      modelName.value = '';
      procDefId.value = '';
    }
  },
  showConfirmButton: false,
  cancelText: '关闭',
});
const presetViewer = ref<any>();
const bpmnViewer = shallowRef();

const exportLoading = ref<boolean>(false);
const modelName = ref('');

const processInstanceId = ref('');
const processModelKey = ref('');

/* const destroyModeler = () => {
  bpmnViewer.value?.clear();
}*/

function handleDataChange(data) {
  modelName.value = data.modelName;
  // setTimeout(() => {
  //   processFitViewer();
  // });
}

async function handleDownloadClick({ key }) {
  exportLoading.value = true;
  await bpmnPreviewContainerRef.value?.downloadProcess(key, unref(modelName));
  exportLoading.value = false;
}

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

/*  useRequest(
    () => {
      if (unref(processInstanceId)) {
        init('', unref(processInstanceId));
      }
      return Promise.resolve({});
    },
    {
      refreshOnWindowFocus: true,
    },
  );*/

const getTitle = computed(() => `流程图-${modelName.value}`);

function onCloseBpmnPreviewModal() {
  processModelKey.value = '';
  processInstanceId.value = '';
  modelName.value = '';
}

async function init(modelKey, procInstId) {
  await presetViewer.value?.reloadViewerXML(modelKey, procInstId);
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal
    ref="bpmnContainerRef"
    class="w-[1000px] h-full [&_.bpmn-viewer__toolbar]:hidden [&_.bjs-powered-by]:hidden [&_.bjs-breadcrumbs]:hidden"
  >
    <template #title>
      流程图-{{ modelName ?? '-' }}
      <LoadingOutlined v-if="modelName === ''" />
    </template>
    <BpmnPreviewContainer
      :model-key="modelKey"
      :proc-inst-id="procInstId"
      :proc-def-id="procDefId"
      ref="bpmnPreviewContainerRef"
      @data-change="handleDataChange"
    />
    <div class="approve-history-ctrl" v-if="!!procInstId">
      <ApproveHistoryTimeLine :proc-inst-id="procInstId" />
    </div>
    <template #prepend-footer>
      <Dropdown>
        <template #overlay>
          <Menu @click="handleDownloadClick">
            <MenuItem key="png">PNG</MenuItem>
            <MenuItem key="svg">SVG</MenuItem>
            <MenuItem key="bpmn">BPMN</MenuItem>
            <MenuItem key="xml">XML</MenuItem>
          </Menu>
        </template>
        <Button type="primary" :loading="exportLoading">
          导出流程图
          <DownOutlined />
        </Button>
      </Dropdown>
    </template>
  </BasicModal>
</template>
