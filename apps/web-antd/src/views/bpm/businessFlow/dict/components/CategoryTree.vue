<script setup lang="ts">
import { RightOutlined } from '@ant-design/icons-vue';

defineOptions({ name: 'CategoryTree' });

interface CategoryTreeItem {
  id: string;
  name: string;
  count?: number;
  fullTitle?: string;
  children?: CategoryTreeItem[];
}

const props = withDefaults(
  defineProps<{
    nodes: CategoryTreeItem[];
    activeKey?: string;
    expandedKeys?: string[];
    level?: number;
    showCount?: boolean;
    variant?: 'page' | 'modal';
  }>(),
  {
    activeKey: '',
    expandedKeys: () => [],
    level: 0,
    showCount: true,
    variant: 'page',
  },
);

defineEmits<{
  (e: 'select', id: string): void;
  (e: 'toggle', id: string): void;
}>();

function isExpanded(id: string) {
  return props.expandedKeys.includes(id);
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-0.5">
    <template v-for="node in nodes" :key="node.id">
      <div
        class="flex h-8 w-full items-center rounded-md text-[13px] transition-colors"
        :class="[
          { 'h-[34px] font-semibold text-foreground': level === 0 },
          { 'font-medium text-foreground': level > 0 && node.children?.length },
          { 'text-foreground/80': level > 0 && !node.children?.length },
          { 'bg-primary/10 text-primary font-medium': activeKey === node.id },
          { 'hover:bg-muted/70': activeKey !== node.id },
        ]"
        :style="{ paddingLeft: `${level * 16}px` }"
      >
        <button
          v-if="node.children?.length"
          type="button"
          class="inline-flex h-full w-[22px] shrink-0 items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-primary"
          :aria-expanded="isExpanded(node.id)"
          :title="isExpanded(node.id) ? '收起' : '展开'"
          @click.stop="$emit('toggle', node.id)"
        >
          <RightOutlined
            class="text-[10px] transition-transform"
            :class="{ 'rotate-90': isExpanded(node.id) }"
          />
        </button>
        <span v-else class="inline-flex h-full w-[22px] shrink-0"></span>
        <button
          type="button"
          class="flex h-full min-w-0 flex-1 items-center justify-between gap-2 border-0 bg-transparent p-0 pr-2 text-left [font:inherit] text-inherit"
          :title="node.fullTitle || node.name"
          @click="$emit('select', node.id)"
        >
          <span class="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
            {{ node.name }}
          </span>
          <span
            v-if="showCount"
            class="min-w-[24px] shrink-0 rounded-[10px] px-1.5 py-0.5 text-center text-[11px] leading-4 font-normal"
            :class="activeKey === node.id ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'"
          >
            {{ node.count ?? 0 }}
          </span>
        </button>
      </div>
      <CategoryTree
        v-if="node.children?.length && isExpanded(node.id)"
        :nodes="node.children"
        :active-key="activeKey"
        :expanded-keys="expandedKeys"
        :level="level + 1"
        :show-count="showCount"
        :variant="variant"
        @select="$emit('select', $event)"
        @toggle="$emit('toggle', $event)"
      />
    </template>
  </div>
</template>
