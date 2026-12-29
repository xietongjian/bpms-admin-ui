<script lang="ts" setup>
import { computed, nextTick, onMounted, ref } from 'vue';

import { ColPage } from '@vben/common-ui';

import { useElementSize } from '@vueuse/core';

import { getCategoriesList } from '#/api/process/category';
import { getMyProcessFormList } from '#/api/process/processFormData';
import { BasicTree } from '#/components/tree';
import {
  BpmnPreviewModal,
  ProcessFormPreviewDrawer,
} from '#/views/components/preview';
import ReportDataPreviewContainer from '#/views/report/formReportDesigner/components/ReportDataPreviewContainer.vue';

const basicTreeRef = ref<any>(null);
const { height } = useElementSize(basicTreeRef);
const treeHeight = computed(() => {
  return height.value - 70;
});

const bpmnPreviewModalRef = ref();
const processFormPreviewDrawerRef = ref();
const treeData = ref<any[]>([]);
const treeLoading = ref<boolean>(false);
const currentNode = ref<any>({});
const reportInfo = ref<any>(null);

async function fetch() {
  treeLoading.value = true;
  const categoriesList = await getCategoriesList();
  const dataReportList = await getMyProcessFormList();
  treeData.value = buildTreeWithDataOnly(categoriesList, dataReportList);
  await nextTick();
  basicTreeRef.value?.filterByLevel?.(3);
}

function buildTreeWithDataOnly(categoriesList: any[], formList: any[]) {
  const nodeMap = new Map();
  for (const cat of categoriesList) {
    nodeMap.set(cat.id, { ...cat });
  }
  const keepIds = new Set();
  for (const form of formList) {
    const category = categoriesList.find(
      (cat: any) => cat.code === form.categoryCode,
    );
    if (category) {
      keepIds.add(category.id);
    } else {
      console.warn(`未找到 categoryCode = ${form.categoryCode} 的分类`);
    }
  }
  const addAncestors = (id: string) => {
    let currentId = id;
    while (currentId && nodeMap.has(currentId)) {
      const parentId = nodeMap.get(currentId).pid;
      if (parentId && nodeMap.has(parentId)) {
        keepIds.add(parentId);
        currentId = parentId;
      } else {
        break;
      }
    }
  };
  for (const id of keepIds) {
    addAncestors(id);
  }
  const treeNodeMap = new Map();
  for (const id of keepIds) {
    const cat = nodeMap.get(id);
    treeNodeMap.set(id, {
      id: cat.id,
      key: cat.id,
      pid: cat.pid,
      name: cat.name,
      title: cat.name,
      type: 'category',
      children: [] as any[],
    });
  }
  for (const node of treeNodeMap.values()) {
    if (node.pid && treeNodeMap.has(node.pid)) {
      treeNodeMap.get(node.pid).children.push(node);
    }
  }
  for (const form of formList) {
    const category = categoriesList.find(
      (cat: any) => cat.code === form.categoryCode,
    );
    if (!category) continue;
    const parentId = category.id;
    if (!treeNodeMap.has(parentId)) continue;
    const formNode = {
      id: form.id,
      key: form.id,
      pid: parentId,
      name: form.name,
      title: form.name,
      type: 'data',
    };
    treeNodeMap.get(parentId).children.push(formNode);
  }
  const roots: any[] = [];
  for (const node of treeNodeMap.values()) {
    if (!node.pid || node.pid === 0 || node.pid === '0') {
      roots.push(node);
    }
  }
  return roots;
}

onMounted(async () => {
  try {
    await fetch();
    await nextTick();
  } catch (error) {
    console.error(error);
  }
});

async function handleSelect(node: any) {
  if (!node || node.type === 'category') {
    return;
  }
  currentNode.value = { id: node.id };
  reportInfo.value = { id: node.id, name: node.title || node.name };
}
</script>
<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="15"
    :split-handle="false"
    :split-line="false"
    :resizable="true"
    :left-collapsible="false"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <div class="h-full bg-card overflow-y-auto">
        <BasicTree
          ref="basicTreeRef"
          title="报表"
          :show-search="true"
          :show-toolbar="true"
          :tree-data="treeData"
          :field-names="{ title: 'name', key: 'id' }"
          :default-expand-level="3"
          class="h-full flex flex-col"
          size="small"
          @select="handleSelect"
          :height="treeHeight"
        />
      </div>
    </template>
    <div class="h-full">
      <div class="h-full" v-show="!!currentNode.id">
        <ReportDataPreviewContainer :report-info="reportInfo" />
      </div>
      <div v-show="!currentNode.id" class="p-10 bg-card">
        <a-empty description="请选择台账">
          <template #description>
            <span>请选择左侧数据台账显示数据！</span>
          </template>
        </a-empty>
      </div>
    </div>
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <ProcessFormPreviewDrawer ref="processFormPreviewDrawerRef" />
  </ColPage>
</template>
