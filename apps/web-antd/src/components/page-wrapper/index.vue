<template>
  <div class="page-wrapper flex h-full w-full flex-col">
    <div
      v-if="title || $slots.title || $slots.extra"
      class="page-wrapper__header flex items-center justify-between gap-3 border-b border-border/60 px-4 py-2"
    >
      <div class="flex min-w-0 items-center gap-2 text-base font-medium">
        <slot name="title">{{ title }}</slot>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <slot name="extra"></slot>
      </div>
    </div>
    <div class="page-wrapper__content min-h-0 flex-1 overflow-auto">
      <slot></slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
/**
 * vben2 时期 PageWrapper 的轻量兼容组件。
 *
 * 支持 `title` 属性以及 `#title` / `#extra` 插槽，
 * 内部不再引入旧版组件，避免迁移后页面整体渲染失败。
 */
defineOptions({ name: 'PageWrapper' });

withDefaults(
  defineProps<{
    contentBackground?: boolean;
    dense?: boolean;
    title?: string;
  }>(),
  {
    contentBackground: false,
    dense: false,
    title: '',
  },
);
</script>
