<script lang="ts" setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import Vditor from 'vditor';

import { requestClient } from '#/api/request';

import 'vditor/dist/index.css';

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    height?: number;
  }>(),
  {
    modelValue: '',
    height: 500,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  blur: [];
}>();

const wrapRef = ref<HTMLElement | null>(null);
const editorRef = ref<null | Vditor>(null);
let innerValue = props.modelValue || '';

function init() {
  if (!wrapRef.value) return;
  const isDark = document.documentElement.classList.contains('dark');
  editorRef.value = new Vditor(wrapRef.value, {
    height: props.height,
    lang: 'zh_CN',
    mode: 'sv',
    theme: isDark ? 'dark' : 'classic',
    fullscreen: { index: 520 },
    preview: {
      theme: { current: isDark ? 'dark' : 'light' },
      hljs: { style: isDark ? 'native' : 'github' },
      actions: [],
    },
    cache: { enable: false },
    upload: {
      handler: async (files: File[]) => {
        const file = files[0];
        if (!file) return null;
        try {
          const url = await requestClient.upload<string>(
            '/flow/api/public/uploadFile',
            { file },
          );
          if (typeof url === 'string') {
            editorRef.value?.insertValue(`![${file.name}](${url})\n`);
            return null;
          }
          editorRef.value?.tip('上传失败');
          return null;
        } catch {
          editorRef.value?.tip('上传失败');
          return null;
        }
      },
    },
    input: (value: string) => {
      innerValue = value;
      emit('update:modelValue', value);
    },
    blur: () => {
      emit('blur');
    },
    after: () => {
      editorRef.value?.setValue(innerValue);
    },
  });
}

watch(
  () => props.modelValue,
  (value = '') => {
    if (value !== innerValue) {
      innerValue = value;
      editorRef.value?.setValue(value);
    }
  },
);

onMounted(init);

onBeforeUnmount(() => {
  try {
    editorRef.value?.destroy();
  } catch {
    // 忽略销毁异常
  }
  editorRef.value = null;
});
</script>

<template>
  <div ref="wrapRef" class="doc-markdown-editor"></div>
</template>

<style lang="scss">
.doc-markdown-editor {
  .vditor-img {
    z-index: 3000 !important;
  }
}
</style>
