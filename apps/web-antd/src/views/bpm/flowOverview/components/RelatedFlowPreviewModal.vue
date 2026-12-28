<template>
  <Modal
    :open="open"
    :title="modalTitle"
    :footer="null"
    width="min(1280px, 90vw)"
    destroy-on-close
    @cancel="handleClose"
  >
    <div
      class="mb-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#86909c] dark:text-[#86909c]"
    >
      <Tag color="blue">只读预览</Tag>
      <Tag v-if="statusText" :color="statusColor">{{ statusText }}</Tag>
      <span v-if="modelKey">模型标识：{{ modelKey }}</span>
      <span v-if="flowName">所属业务流程：{{ flowName }}</span>
    </div>
    <div
      v-loading="loading"
      class="relative h-[66vh] min-h-[420px] overflow-hidden rounded-md border border-[#e5e8ef] bg-white dark:border-[#3d3d3d] dark:bg-[#1d1d1d]"
    >
      <BpmnPreviewViewer
        v-if="preview?.modelEditorXml"
        ref="viewerRef"
        :xml="preview.modelEditorXml"
        :show-download="false"
        :file-name="preview.name || model?.name || '关联审批流程'"
        :theme="isDark ? 'dark' : 'light'"
        translate-prefix="bpmn.information."
      />
      <div
        v-else-if="!loading"
        class="flex h-full items-center justify-center"
      >
        <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" description="暂无可预览的审批流程图" />
      </div>
    </div>
  </Modal>
</template>

<script lang="ts" setup>
  import { computed, nextTick, ref, watch } from 'vue';
  import { Empty, Modal, Tag } from 'ant-design-vue';
  import BpmnPreviewViewer from '#/views/bpm/components/BpmnPreviewViewer.vue';
  import { usePreferences } from '@vben/preferences';
  import { message as createMessage } from 'ant-design-vue';
  import {
    getPublishedRelatedModel,
    type FlowOverviewPublishedRelatedModel,
  } from '#/api/bpm/flowOverview';

  defineOptions({ name: 'RelatedFlowPreviewModal' });

  const props = defineProps<{
    open: boolean;
    flowId: string;
    flowName?: string;
    model?: {
      id?: string;
      name?: string;
      modelKey?: string;
      appSn?: string;
      status?: number;
    } | null;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
  }>();

  const { isDark } = usePreferences();
  

  const viewerRef = ref<InstanceType<typeof BpmnPreviewViewer>>();
  const loading = ref(false);
  const preview = ref<FlowOverviewPublishedRelatedModel | null>(null);

  const modalTitle = computed(() => {
    const name = preview.value?.name || props.model?.name || props.model?.modelKey || '审批流程';
    return `关联审批流程 - ${name}`;
  });

  const modelKey = computed(() => preview.value?.modelKey || props.model?.modelKey || '');

  const statusValue = computed(() => preview.value?.status ?? props.model?.status);

  const statusText = computed(() => {
    switch (Number(statusValue.value)) {
      case 1:
        return '草稿';
      case 2:
        return '待发布';
      case 3:
        return '已发布';
      case 4:
        return '停用';
      default:
        return '';
    }
  });

  const statusColor = computed(() => {
    switch (Number(statusValue.value)) {
      case 3:
        return 'green';
      case 2:
        return 'blue';
      case 4:
        return 'default';
      default:
        return 'gold';
    }
  });

  async function loadPreview() {
    if (!props.open || !props.flowId || !props.model?.id) {
      preview.value = null;
      return;
    }
    loading.value = true;
    preview.value = null;
    try {
      const res: any = await getPublishedRelatedModel(props.flowId, props.model.id);
      const payload = res?.data ?? res;
      const data = (payload?.data ?? payload) as FlowOverviewPublishedRelatedModel;
      preview.value = data && typeof data === 'object' ? data : null;
      await nextTick();
    } catch (e) {
      console.error(e);
      preview.value = null;
      createMessage.error('加载关联审批流程失败，可能没有查看权限');
    } finally {
      loading.value = false;
    }
  }

  function handleClose() {
    emit('update:open', false);
  }

  watch(
    () => [props.open, props.flowId, props.model?.id],
    () => {
      loadPreview();
    },
  );
</script>

<style lang="less">
  /* 第三方 bpmn-viewer 样式，仅保留导入 */
  @import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';
</style>
