<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { useElementSize } from '@vueuse/core';

import { getDicTypes } from '#/api/base/dicType';
import { BasicTree } from '#/components/tree';

const emit = defineEmits(['select']);

const treeData = ref<any[]>([]);
const basicTreeRef = ref<any>(null);
const { height } = useElementSize(basicTreeRef);

const treeHeight = computed(() => {
  return height.value - 70;
});

async function fetch() {
  treeData.value = (await getDicTypes()) as unknown as any[];
  // 默认选中第一个分类（旧项目行为：首屏即有数据）
  if (treeData.value.length > 0) {
    const first = treeData.value[0];
    basicTreeRef.value?.setSelectedKeys?.([first.id]);
    emit('select', first);
  }
}

function handleSelect(node: any) {
  emit('select', node);
}

onMounted(() => {
  fetch();
});
</script>
<template>
  <div class="bg-card h-full">
    <BasicTree
      ref="basicTreeRef"
      title="字典分类"
      :show-search="true"
      :show-toolbar="true"
      class="h-full w-full flex flex-col"
      size="small"
      :tree-data="treeData"
      @select="handleSelect"
      :height="treeHeight"
      :field-names="{ children: 'children', title: 'name', key: 'id' }"
    />
  </div>
</template>
