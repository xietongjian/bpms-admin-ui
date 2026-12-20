<script setup lang="ts">
import type { Recordable } from '@vben/types';

import { computed, ref, shallowRef } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import { BpmnViewer } from '@dragon-x/bpmn-viewer';
import { Col, message, Row } from 'ant-design-vue';
import NavigatedViewer from 'bpmn-js/lib/NavigatedViewer';

import { useVbenForm, z } from '#/adapter/form';
import {
  getBpmnByModelKey,
  getHighLightedNodeVoByProcessInstanceId,
} from '#/api/flowable/bpmn/modelInfo';
import { findAllBackNodesByProcessInstanceId } from '#/api/process/process';
import { processNodeSelectionFormSchema } from '#/views/flowoperation/processInst/processInst.data';

import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

defineOptions({ name: 'ProcessNodeSelectionModal' });

const emit = defineEmits(['success', 'register']);

const { isDark } = usePreferences();
const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const multiple = ref(false);
const navigatedViewer = shallowRef<NavigatedViewer>();
const bpmnViewer = shallowRef<any>();

const historyActivityIds = shallowRef<string[]>([]);
const selectedActivityIds = shallowRef<string[]>([]);

type SubmitMethod = (
  activityIds: string | string[],
  formValues: Recordable<any>,
) => Promise<unknown>;

let submitMethod: SubmitMethod | undefined;

/** 与旧项目一致：点击图上的元素即可选中/取消，双击取消由反选逻辑实现 */
function handleViewerInit(v: NavigatedViewer) {
  navigatedViewer.value = v;
  v.on('element.click', 5000, ({ element }) => {
    setTimeout(() => handleSelectElement(element), 40);
    return false;
  });
}

function handleSelectElement(element: any) {
  const selection = navigatedViewer.value!.get('selection');
  const selectedElements = selection.get();

  if (!multiple.value) {
    if (selectedActivityIds.value.includes(element.id)) {
      selection.deselect(element);
      selectedActivityIds.value = [];
      formApi.setValues({ activityIds: undefined });
    } else {
      selection.select([element]);
      selectedActivityIds.value = [element.id];
      formApi.setValues({ activityIds: element.id });
    }
    return;
  }

  if (selectedActivityIds.value.includes(element.id)) {
    selection.select(selectedElements.filter((e: any) => e.id !== element.id));
  } else {
    selection.select([...selectedElements, element]);
  }
  selectedActivityIds.value = selection.get().map((i: any) => i.id);
  formApi.setValues({ activityIds: selectedActivityIds.value });
}

/** 下拉选择节点时同步选中 BPMN 图上的元素 */
function handleChangeSelect(ids: string | string[]) {
  const selection = navigatedViewer.value!.get('selection');
  const elementRegistry = navigatedViewer.value!.get('elementRegistry');
  if (multiple.value) {
    const values = Array.isArray(ids) ? ids : [ids];
    const elements = elementRegistry.filter((e: any) => values.includes(e.id));
    selection.select(elements);
    selectedActivityIds.value = values;
    return;
  }
  const id = Array.isArray(ids) ? ids[0] : ids;
  const element = elementRegistry.find((e: any) => e.id === id);
  if (element) {
    selection.select([element]);
    selectedActivityIds.value = [element.id];
  }
}

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 100,
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: processNodeSelectionFormSchema,
  wrapperClass: 'grid-cols-1',
});

/**
 * 调用方沿用旧项目的 formSchema 形态（{ fieldName, required, ifShow }），
 * 这里归一化为 vben5 的 updateSchema 参数：ifShow -> hide，required -> rules。
 */
function normalizeFormSchema(schemas: Recordable<any>[]) {
  return schemas.map((item) => {
    const patch: Recordable<any> = {
      ...item,
      fieldName: item.fieldName ?? item.field,
    };
    delete patch.field;
    if (item.ifShow === true && patch.hide === undefined) {
      patch.hide = false;
    }
    if (item.required && !patch.rules) {
      patch.rules = z
        .string()
        .min(1, '请输入干预信息')
        .max(4000, '字符长度不能大于4000！');
    }
    return patch;
  });
}

/** 对应旧项目 useModalInner 的打开回调：加载高亮数据、节点列表并配置表单 */
async function loadData() {
  const data = modalApi.getData<Recordable<any>>();
  if (!data?.record) return;

  const { record, title, helpMessage, request, multi, formSchema } = data;
  submitMethod = request as SubmitMethod | undefined;
  multiple.value = !!multi;
  selectedActivityIds.value = [];
  historyActivityIds.value = [];

  modalApi.setState({
    title: title || '流程干预',
    titleTooltip: helpMessage,
    loading: true,
    confirmLoading: false,
  });

  try {
    // 每次打开重置 schema，避免上次"干预"显示过的 message 残留到"复活"
    formApi.setState({ schema: processNodeSelectionFormSchema });
    await formApi.resetForm();

    const procInstId = record.processInstanceId;
    const highlight = procInstId
      ? await getHighLightedNodeVoByProcessInstanceId({ procInstId })
      : { modelXml: await getBpmnByModelKey(record) };
    const {
      modelXml,
      hisActiveActivityIds = [],
      highLightedFlows = [],
      activeActivityIds = [],
    } = highlight ?? {};

    await bpmnViewer.value?.createNewProcess(modelXml);

    if (procInstId) {
      bpmnViewer.value?.setPassedNodes([
        ...(highLightedFlows ?? []),
        ...(hisActiveActivityIds ?? []),
      ]);
      bpmnViewer.value?.setActiveNodes([...(activeActivityIds ?? [])]);
      bpmnViewer.value?.setProcessingMarker([...(activeActivityIds ?? [])]);
    }

    if (Array.isArray(formSchema) && formSchema.length > 0) {
      formApi.updateSchema(normalizeFormSchema(formSchema) as any);
    }

    const elements = procInstId
      ? (await findAllBackNodesByProcessInstanceId({
          processInstanceId: procInstId,
        })) || []
      : [];

    formApi.updateSchema([
      {
        fieldName: 'activityIds',
        componentProps: {
          popupClassName: 'process-nodes',
          mode: multi ? 'multiple' : undefined,
          options: elements.map((e: any) => ({
            ...e,
            label: e.nodeName || e.nodeId,
            value: e.nodeId,
          })),
          onChange: handleChangeSelect,
        },
      },
    ] as any);

    historyActivityIds.value = hisActiveActivityIds || [];
  } catch (error) {
    console.error(error);
    message.error('流程节点信息加载失败');
  } finally {
    modalApi.setState({ loading: false, confirmLoading: false });
  }
}

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  // vben5 用 class 控制弹窗宽度（对应旧项目 width: 1100）
  class: 'w-[1100px]',
  contentClass: 'p-0',
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) void loadData();
  },
  onConfirm() {
    void handleSubmit();
  },
});

async function handleSubmit() {
  try {
    const selectedElements = bpmnViewer.value
      ?.getModeler()
      ?.get('selection')
      .get()
      .map((i: any) => i.id);

    if (!selectedElements?.length) {
      return message.warn('请选择驳回到指定节点');
    }
    if (!multiple.value && selectedElements.length > 1) {
      return message.warn('只能选择一个元素节点');
    }
    if (!submitMethod) {
      return message.warn('未配置提交方法');
    }

    modalApi.setState({ confirmLoading: true });

    const { valid } = await formApi.validate();
    if (!valid) return;
    const formValues = await formApi.getValues();

    delete formValues.activityIds;

    await submitMethod(
      multiple.value ? selectedElements : selectedElements[0],
      formValues,
    );

    modalApi.close();
    emit('success');
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal>
    <Row class="bpmn-container-fill">
      <Col :span="16">
        <BpmnViewer
          ref="bpmnViewer"
          local="zh_CN"
          translate-prefix="bpmn.information."
          :theme="getTheme"
          @viewer-init="handleViewerInit"
        />
      </Col>
      <Col :span="8" class="bpmn-node-select-form">
        <BasicForm />
      </Col>
    </Row>
  </BasicModal>
</template>

<style lang="scss">
// 对应旧项目 BasicModal 的 minHeight: 400
.bpmn-container-fill {
  position: relative;
  min-height: 400px;

  .bpmn-viewer {
    position: absolute;
    inset: 0;
  }

  .bpmn-viewer__toolbar {
    display: none;
  }
}

.bpmn-node-select-form {
  max-height: 400px;
  padding: 12px;
  overflow-y: auto;
}

// 已流转过的节点（有 endTime）在下拉里显示为绿色，与旧项目一致
.process-nodes .ant-select-item[endtime] {
  color: #389e0d;
}
</style>
