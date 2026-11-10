<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Tree } from 'ant-design-vue';

// import { BasicTree, TreeActionType, TreeItem } from '@/components/Tree';
import { getFlowCategories } from '#/api/base/category';
import { listToTree } from '#/utils/helper/treeHelper';

const emit = defineEmits(['select']);

const treeData = ref<TreeItem[]>([]);
const treeLoading = ref<boolean>(false);
const basicTreeRef = ref<Nullable<TreeActionType>>(null);

async function fetch() {
  try {
    treeLoading.value = true;
    const res = await getFlowCategories();

    treeData.value = listToTree(res);
    /* nextTick(() => {
          // 加载后展开节层级
          if (unref(treeData).length < 10) {
            unref(basicTreeRef)?.filterByLevel(1);
          }
        });*/
  } catch {
  } finally {
    treeLoading.value = false;
  }
}

function handleSelect(keys: string, e) {
  emit('select', e.selectedNodes[0]);
}

onMounted(() => {
  fetch();
});
</script>
<template>
  <div class="w-full h-full flex flex-col bg-card">
    <div class="flex items-center p-2 border-b">流程分类</div>
    <div v-loading="treeLoading" class="h-full overflow-auto">
      <Tree
        class="overflow-auto"
        toolbar
        search
        tree-wrapper-class-name="h-[calc(100%-35px)] overflow-auto"
        :click-row-to-expand="false"
        :tree-data="treeData"
        @select="handleSelect"
        ref="basicTreeRef"
        :field-names="{ title: 'name' }"
        block-node
      />
    </div>
  </div>
</template>
