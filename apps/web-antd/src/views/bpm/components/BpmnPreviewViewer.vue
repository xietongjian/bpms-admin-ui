<template>
  <div
    ref="rootRef"
    class="bpmn-preview-viewer relative h-full min-h-0 w-full flex-1 overflow-hidden [&_.bpmn-viewer]:h-full [&_.bpmn-viewer]:w-full"
  >
    <BpmnViewer
      ref="viewerRef"
      :loading="loading"
      :theme="theme"
      :toolbar="toolbar"
      :translate-prefix="translatePrefix"
      :show-download="showDownload"
      :file-name="fileName"
    />
  </div>
</template>

<script lang="ts" setup>
  import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { BpmnViewer } from '@dragon-x/bpmn-viewer';
  import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

  defineOptions({ name: 'BpmnPreviewViewer' });

  const props = withDefaults(
    defineProps<{
      xml?: string;
      loading?: boolean;
      theme?: 'light' | 'dark';
      toolbar?: boolean;
      translatePrefix?: string;
      showDownload?: boolean;
      fileName?: string;
      autoFitOnResize?: boolean;
    }>(),
    {
      xml: '',
      loading: false,
      theme: 'light',
      toolbar: true,
      translatePrefix: 'bpmn.information.',
      showDownload: false,
      fileName: '',
      autoFitOnResize: true,
    },
  );

  const rootRef = ref<HTMLElement | null>(null);
  const viewerRef = ref<InstanceType<typeof BpmnViewer>>();
  const mounted = ref(false);
  let resizeObserver: ResizeObserver | null = null;
  let resizeFrame = 0;
  let renderSeq = 0;

  function getCanvas() {
    return viewerRef.value?.getModeler()?.get('canvas');
  }

  async function waitForContainer() {
    for (let i = 0; i < 12; i += 1) {
      await nextTick();
      const el = rootRef.value;
      if (el && el.clientWidth > 0 && el.clientHeight > 0) return true;
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
    }
    return false;
  }

  function doResize() {
    try {
      getCanvas()?.resize?.();
    } catch (e) {
      console.error('resize bpmn view failed', e);
    }
  }

  function fitView() {
    try {
      const canvas = getCanvas();
      if (!canvas) return;
      canvas.resize?.();
      canvas.zoom('fit-viewport', 'center');
    } catch (e) {
      console.error('fit bpmn view failed', e);
    }
  }

  async function renderXml(xml?: string) {
    const seq = ++renderSeq;
    const text = String(xml ?? props.xml ?? '').trim();
    if (!text) {
      viewerRef.value?.getModeler()?.clear?.();
      return;
    }
    if (!(await waitForContainer()) || seq !== renderSeq) return;
    try {
      await viewerRef.value?.createNewProcess(text);
      if (seq !== renderSeq) return;
      await nextTick();
      requestAnimationFrame(() => {
        if (seq === renderSeq) fitView();
      });
    } catch (e) {
      console.error('render bpmn view failed', e);
    }
  }

  function clear() {
    renderSeq += 1;
    viewerRef.value?.getModeler()?.clear?.();
  }

  function resizeAndFit() {
    nextTick(() => {
      doResize();
      requestAnimationFrame(() => fitView());
    });
  }

  async function downloadProcess(format: string, fileName?: string) {
    return viewerRef.value?.downloadProcess(format as any, fileName || props.fileName);
  }

  function handleResize() {
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      doResize();
      if (props.autoFitOnResize && String(props.xml || '').trim()) {
        fitView();
      }
    });
  }

  onMounted(() => {
    mounted.value = true;
    if (rootRef.value && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(rootRef.value);
    }
    if (props.xml) {
      renderXml(props.xml);
    }
  });

  onBeforeUnmount(() => {
    mounted.value = false;
    renderSeq += 1;
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeObserver?.disconnect();
    resizeObserver = null;
  });

  watch(
    () => props.xml,
    (xml) => {
      if (!mounted.value) return;
      renderXml(xml);
    },
  );

  defineExpose({
    createNewProcess: renderXml,
    clear,
    fitView,
    resizeAndFit,
    downloadProcess,
    getModeler: () => viewerRef.value?.getModeler?.(),
    getViewer: () => viewerRef.value,
  });
</script>
