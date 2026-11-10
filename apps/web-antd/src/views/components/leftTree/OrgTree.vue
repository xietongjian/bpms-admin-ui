<script lang="ts" setup>
import type { Nullable } from '@vben/types';

import { computed, nextTick, onMounted, ref, unref } from 'vue';

import { useElementSize } from '@vueuse/core';

import { getOrgTree } from '#/api/org/dept';
import { BasicTree } from '#/components/tree';

const emit = defineEmits(['select']);

const treeData = ref<[]>([]);
const treeLoading = ref<boolean>(false);
const basicTreeRef = ref<Nullable<any>>(null);
const { height } = useElementSize(basicTreeRef);

const treeHeight = computed(() => {
  return height.value - 70;
});
async function fetch() {
  treeLoading.value = true;
  getOrgTree()
    .then((res) => {
      treeData.value = res || [];
      nextTick(() => {
        // 加载后展开节层级
        if (unref(treeData).length < 10) {
          // unref(basicTreeRef)?.filterByLevel(1);
        }
      });
    })
    .finally(() => {
      treeLoading.value = false;
    });
}

function handleSelect(node: any) {
  emit('select', node);
}

onMounted(() => {
  fetch();
});
</script>
<template>
  <div class="bg-card h-full" v-loading="treeLoading">
    <BasicTree
      ref="basicTreeRef"
      :show-search="true"
      :show-toolbar="true"
      :tree-data="treeData"
      class="h-full flex flex-col"
      size="small"
      @select="handleSelect"
      title="组织"
      :height="treeHeight"
    />
  </div>
</template>
