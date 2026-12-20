<script lang="ts" setup>
import { nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { CodeEditor } from '#/components/CodeEditor';
import { MODE } from '#/components/CodeEditor/typing';

const codeTxt = ref('');
const codeMode = ref<MODE>(MODE.JSON);

// 兼容旧项目传入的 type（xml / htmlmixed / json / application/json 等）
const MODE_MAP: Record<string, MODE> = {
  'application/json': MODE.JSON,
  css: MODE.CSS,
  html: MODE.HTML,
  htmlmixed: MODE.HTML,
  java: MODE.JAVA,
  javascript: MODE.JAVASCRIPT,
  json: MODE.JSON,
  markdown: MODE.MARKDOWN,
  python: MODE.PYTHON,
  sql: MODE.SQL,
  'text/html': MODE.HTML,
  vue: MODE.VUE,
  xml: MODE.XML,
  yaml: MODE.YAML,
};

function resolveMode(type?: string): MODE {
  return MODE_MAP[String(type ?? '').toLowerCase()] ?? MODE.JSON;
}

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  cancelText: '关闭',
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      // 兼容「先 open 再 setData」的调用方（如表单设计器的代码预览）
      await nextTick();
      const data = (modalApi.getData<Record<string, any>>() || {}) as Record<
        string,
        any
      >;
      const record = data.record || {};
      codeTxt.value = data.code ?? record.code ?? '';
      codeMode.value = resolveMode(data.type ?? record.type);
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
});
defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[1000px]" content-class="p-0">
    <div class="h-[500px] w-full">
      <CodeEditor
        v-model="codeTxt"
        class="h-full"
        height="100%"
        :mode="codeMode"
        :readonly="true"
        :bordered="false"
      />
    </div>
  </BasicModal>
</template>
