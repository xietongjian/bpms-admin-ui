<script lang="ts" setup>
import { computed, onErrorCaptured, ref } from 'vue';
import CustomConfigRender from "#/views/base/systemConfig/components/WorkbenchLayoutRender.vue";
import AIChat from '#/components/AIChat/index.vue';

const renderError = ref<Error | null>(null);

const aiAgentEnabled = computed(() => {
  try {
    const cached = localStorage.getItem('DRAGON_SYS_CONFIG');
    if (!cached) return false;
    const config = JSON.parse(cached)?.config || {};
    const value = String(config.SYS_AI_AGENT_SWITCH ?? '').trim().toLowerCase();
    return value === '1' || value === 'true';
  } catch {
    return false;
  }
});

onErrorCaptured((err) => {
  console.error('[Workbench] 子组件渲染错误:', err);
  renderError.value = err as Error;
  return false; // 阻止错误继续传播
});

</script>

<template>
  <div class="w-full h-full overflow-y-auto">
    <AIChat v-if="aiAgentEnabled" />
    <div v-if="renderError" style="padding: 20px; color: red;">
      <h3>Workbench 渲染错误:</h3>
      <pre>{{ renderError.message }}</pre>
      <pre>{{ renderError.stack }}</pre>
    </div>
    <CustomConfigRender v-else />
  </div>
</template>
