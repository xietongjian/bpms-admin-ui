<script lang="ts" setup>
import { computed, nextTick, onMounted, ref, unref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

// import Markdown from 'vue3-markdown-it';
import { Spin } from 'ant-design-vue';
import hljs from 'highlight.js';
import { marked } from 'marked';

import { getIntegrationDoc } from '#/api/sys/integration';

import 'highlight.js/styles/dark.css';
import 'highlight.js/styles/github.css';
// import {Marked} from 'marked'
// import {markedHighlight} from "marked-highlight";
// import { VMarkdownView } from 'vue3-markdown'
import 'highlight.js/styles/atom-one-dark.css';

// import 'vue3-markdown/dist/vue3-markdown.css'

const markdownOptions = {
  highlight: true,
};

const { isDark } = usePreferences();

const getTheme = computed(() => {
  if (isDark) {
    switchHighlightTheme('dark');
  } else {
    switchHighlightTheme('github');
  }
  return isDark.value ? 'dark' : 'light';
});

watch(isDark, (darkMode) => {
  if (darkMode) {
    switchHighlightTheme('dark');
  } else {
    switchHighlightTheme('light');
  }
});

const { currentRoute } = useRouter();

const loading = ref(true);

const docContent = ref('');

onMounted(async () => {
  await nextTick();
  await loadDocContent();
});
/* const marked = new Marked(
    markedHighlight({
      langPrefix: 'hljs language-',
      highlight(code, lang) {
        const language = hljs.getLanguage(lang) ? lang : 'shell'
        return hljs.highlight(code, {language}).value
      }
    })
)*/
/*
* markedHighlight({
      emptyLangClass: 'hljs',
      langPrefix: 'hljs language-',
      highlight(code, lang, info) {
        const language = hljs.getLanguage(lang) ? lang : 'plaintext';
        return hljs.highlight(code, { language }).value;
      }
    })
* */
const docContentHtml = computed(() => {
  // marked v5+ 不再支持 use({ highlight })，代码高亮交由容器内的 highlight.js 主题控制
  return marked.parse(docContent.value, { async: false }) as string;
});

async function loadDocContent() {
  try {
    loading.value = true;
    const fileName = unref(currentRoute).path.split('/').pop();
    const url = `/docs/integration/${fileName}/index.md`;
    const { data } = await getIntegrationDoc({ url });
    docContent.value = data;
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
}

function switchHighlightTheme(newTheme) {
  // 移除所有旧的主题样式
  document.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
    if (link.href.includes('/highlight.js/styles/')) {
      link.remove();
    }
  });

  // 加载新主题样式
  const themeLink = document.createElement('link');
  themeLink.rel = 'stylesheet';
  themeLink.href = `/highlight.js/styles/${newTheme}.css`;
  document.head.append(themeLink);

  // 加载新主题样式
  const themeLink2 = document.createElement('link');
  themeLink2.rel = 'stylesheet';
  themeLink2.href = `node_modules/github-markdown-css/github-markdown-${newTheme}.css`;
  document.head.append(themeLink2);

  // 重新渲染所有高亮代码
  hljs.highlightAll();
}
</script>
<template>
  <Page auto-content-height>
    <div v-if="loading" class="flex h-full items-center justify-center">
      <Spin size="large" tip="文档加载中..." />
    </div>
    <div v-else class="w-full">
      <div class="markdown-body markdown-content" v-html="docContentHtml"></div>
    </div>
  </Page>
</template>
