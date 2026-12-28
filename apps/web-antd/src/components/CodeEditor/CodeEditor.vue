<script lang="ts" setup>
import { computed } from 'vue';
import { Codemirror } from 'vue-codemirror';

import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { vue } from '@codemirror/lang-vue';
import { xml } from '@codemirror/lang-xml';
import { EditorView } from '@codemirror/view';

import { MODE } from './typing';

interface CodeEditorProps {
  modelValue?: Record<string, any> | string;
  mode?: MODE;
  readonly?: boolean;
  autoFormat?: boolean;
  bordered?: boolean;
  height?: string;
}

const props = withDefaults(defineProps<CodeEditorProps>(), {
  modelValue: '',
  mode: MODE.JSON,
  readonly: false,
  autoFormat: true,
  bordered: true,
  height: '300px',
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'format-error', error: Error): void;
}>();

const displayValue = computed(() => {
  if (props.mode === MODE.JSON && props.autoFormat && props.modelValue) {
    try {
      const obj =
        typeof props.modelValue === 'string'
          ? JSON.parse(props.modelValue)
          : props.modelValue;
      return JSON.stringify(obj, null, 2);
    } catch {
      return typeof props.modelValue === 'string'
        ? props.modelValue
        : JSON.stringify(props.modelValue, null, 2);
    }
  }
  return typeof props.modelValue === 'string'
    ? props.modelValue
    : JSON.stringify(props.modelValue, null, 2);
});

function onUpdate(value: string) {
  if (!props.readonly) {
    emit('update:modelValue', value);
  }
}

const extensions = computed(() => {
  const ext: any[] = [];

  switch (props.mode) {
    case MODE.JSON: {
      ext.push(json());
      break;
    }
    case MODE.XML: {
      ext.push(xml());
      break;
    }
    case MODE.MARKDOWN: {
      ext.push(markdown());
      break;
    }
    case MODE.VUE: {
      ext.push(vue());
      break;
    }
    default: {
      break;
    }
  }

  ext.push(EditorView.lineWrapping);

  return ext;
});
</script>

<template>
  <div
    class="code-editor-wrapper overflow-hidden [&_.cm-editor]:text-[13px] [&_.cm-scroller]:[font-family:'Fira_Code','Consolas',monospace]"
    :class="{ 'border rounded': bordered }"
  >
    <Codemirror
      :model-value="displayValue"
      :disabled="readonly"
      :extensions="extensions"
      :style="{ height }"
      :autofocus="false"
      @update:model-value="onUpdate"
    />
  </div>
</template>
