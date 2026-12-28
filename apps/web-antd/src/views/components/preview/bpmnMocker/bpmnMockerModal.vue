<script lang="ts" setup>
import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';
import { useUserStore } from '@vben/stores';

import { LoadingOutlined } from '@ant-design/icons-vue';
import { BpmnMocker } from '@dragon-x/bpmn-viewer';

import {
  getBpmnByModelKey,
  getCustomFlowSequenceFlows,
} from '#/api/process/process';
import { useAuthStore } from '#/store';

import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

defineProps({
  title: {
    type: String,
    default: '流程模拟',
  },
});

const authStore = useAuthStore();

const { isDark } = usePreferences();
const userStore = useUserStore();
const userInfo = userStore.userInfo || (await authStore.fetchUserInfo());

const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>();
      if (values) {
        // baseFormApi.setValues(values);
        modalApi.setState({ loading: false, confirmLoading: false });
        await nextTick();
        const { modelKey, procInstId, formData } = values;
        const flowData = {
          modelKey,
          dataJson: JSON.stringify(formData),
          procInstId,
          userCode: userInfo?.userNo,
        };

        const modelInfo = await getBpmnByModelKey({ modelKey });

        modelName.value = modelInfo.name;
        bpmnMockerRef.value?.createNewProcess(modelInfo?.modelEditorXml);

        try {
          const sequenceFlows = await getCustomFlowSequenceFlows(flowData);

          bpmnMockerRef.value?.setSequenceFlows(sequenceFlows);
        } catch {
          // changeLoading(false);
        } finally {
          // changeLoading(false);
        }
      }
    }
  },
  onConfirm() {
    // await baseFormApi.submitForm();
    // handleSubmit();
  },
});

const bpmnMockerRef = ref<any>();

const modelName = ref('');

const processInstanceId = ref('');
const processModelKey = ref('');
/*
const [registerModal, {setModalProps, changeLoading}] = useModalInner(async (data) => {
  changeLoading(true);
  setModalProps({
    width: 1100,
    minHeight: 450,
  });

  await nextTick();
  const {modelKey, procInstId, formData} = data;
  const flowData = {
    modelKey,
    dataJson: JSON.stringify(formData),
    procInstId,
    userCode: userStore?.userInfo?.userNo
  };

  const modelInfo = await getBpmnByModelKey({modelKey});

  modelName.value = modelInfo.name;
  bpmnMockerRef.value?.createNewProcess(modelInfo?.modelEditorXml);

  try {
    const sequenceFlows = await getCustomFlowSequenceFlows(flowData);

    bpmnMockerRef.value?.setSequenceFlows(sequenceFlows);
  } catch (e) {
    changeLoading(false);
  } finally {
    changeLoading(false);
  }
});*/

const getTitle = computed(() => `流程图-${modelName.value}`);

function onCloseBpmnPreviewModal() {
  processModelKey.value = '';
  processInstanceId.value = '';
  modelName.value = '';
}
</script>

<template>
  <BasicModal
    wrap-class-name="bpmn-viewer-container [&_.bpmn-viewer__toolbar]:hidden [&_.bjs-powered-by]:hidden [&_.bjs-breadcrumbs]:hidden [&_.ant-modal]:overflow-visible [&_.ant-modal_.ant-modal-content_.ant-modal-body_.scroll-container]:overflow-visible [&_.ant-modal_.ant-modal-content_.ant-modal-body_.scroll-container]:p-0 [&_.ant-modal_.ant-modal-content_.ant-modal-body_.scrollbar__wrap]:overflow-visible [&_.ant-modal_.ant-modal-content_.ant-modal-body:hover_.svg-controller]:bottom-[5px] [&_.ant-modal_.ant-modal-content_.ant-modal-body:hover_.svg-controller]:z-[9] [&_.ant-modal_.ant-modal-content_.ant-modal-body:hover_.svg-controller]:opacity-100"
    v-bind="$attrs"
    @cancel="onCloseBpmnPreviewModal"
  >
    <template #title>
      {{ getTitle }}
      <LoadingOutlined v-if="modelName === ''" />
    </template>
    <div class="bpmn-container">
      <div class="containers">
        <BpmnMocker
          ref="bpmnMockerRef"
          :theme="getTheme"
          local="zh_CN"
          translate-prefix="bpmn.information."
        />
      </div>
    </div>
  </BasicModal>
</template>
