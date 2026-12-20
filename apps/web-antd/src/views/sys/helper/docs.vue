<script lang="ts" setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { FileWordOutlined, FolderOpenOutlined } from '@ant-design/icons-vue';
import { Affix, Empty, Input, Spin, Tree } from 'ant-design-vue';
import { marked } from 'marked';

import { getDocById, getDocCateTree } from '#/api/sys/helper';
import { findPath } from '#/utils/helper/treeHelper';

defineOptions({ name: 'HelperDoc' });

const route = useRoute();
const router = useRouter();

const fieldNames = { children: 'children', key: 'id', title: 'name' };
const treeLoading = ref(false);
const detailLoading = ref(false);
const treeData = ref<any[]>([]);
const detail = ref<any>({});
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);
const searchValue = ref('');

const docContentHtml = computed(
  () => marked.parse(detail.value?.content ?? '', { async: false }) as string,
);

/** 树搜索：保留命中的节点及其父节点 */
const displayTreeData = computed(() => {
  const keyword = searchValue.value.trim();
  if (!keyword) return treeData.value;
  const filter = (nodes: any[]): any[] =>
    nodes.reduce((acc: any[], node) => {
      const children = node.children ? filter(node.children) : [];
      if (node.name?.includes(keyword) || children.length > 0) {
        acc.push({ ...node, children });
      }
      return acc;
    }, []);
  return filter(treeData.value);
});

/** 递归找到第一个文档节点（extra.type === '2'） */
function findFirstDocId(nodes: any[]): string | undefined {
  for (const node of nodes) {
    if (node.extra?.type === '2') return node.id;
    if (node.children?.length) {
      const found = findFirstDocId(node.children);
      if (found) return found;
    }
  }
  return undefined;
}

async function loadDetail(id: string) {
  try {
    detailLoading.value = true;
    const container = document.querySelector('.helper-content');
    container?.scrollTo({ top: 0, behavior: 'smooth' });
    detail.value = (await getDocById(id)) ?? {};
    await nextTick();
  } finally {
    detailLoading.value = false;
  }
}

function selectNode(id: string) {
  void loadDetail(id);
  const path = findPath(treeData.value, (node: any) => node.id === id) as
    | any[]
    | null;
  expandedKeys.value = (path ?? []).slice(0, -1).map((item) => item.id);
  selectedKeys.value = [id];
}

function handleSelect(keys: any[], info: any) {
  const node = info?.node?.dataRef ?? info?.node ?? {};
  const id = node.id ?? node.key;
  if (node.extra?.type === '2' && id) {
    // vben5 / vue-router 方式更新地址栏，便于分享链接，且不触发组件重新挂载
    void router.replace({
      path: route.path,
      query: { ...route.query, docId: id },
    });
    selectNode(id);
  } else {
    selectedKeys.value = [];
  }
}

onMounted(async () => {
  try {
    treeLoading.value = true;
    treeData.value = await getDocCateTree();
    const urlDocId = route.query.docId as string | undefined;
    const targetId = urlDocId ?? findFirstDocId(treeData.value);
    if (targetId) {
      await nextTick();
      selectNode(targetId);
    }
  } finally {
    treeLoading.value = false;
  }
});
</script>

<template>
  <div class="mt-4 flex flex-row p-2">
    <div class="w-80 min-h-50 shrink-0 bg-card">
      <Affix :offset-top="77">
        <div class="helper-tree-panel">
          <Input.Search
            v-model:value="searchValue"
            allow-clear
            placeholder="输入节点名称搜索"
            class="mb-2"
          />
          <Spin :spinning="treeLoading">
            <Tree
              v-if="displayTreeData.length > 0"
              :show-icon="true"
              :tree-data="displayTreeData"
              :field-names="fieldNames"
              :expanded-keys="expandedKeys"
              :selected-keys="selectedKeys"
              class="helper-tree"
              @select="handleSelect"
            >
              <template #icon="item">
                <FolderOpenOutlined
                  v-if="item.extra?.type === '1'"
                  class="text-[#105bfe]"
                />
                <FileWordOutlined v-else class="text-green-600" />
              </template>
            </Tree>
            <Empty v-else :image="Empty.PRESENTED_IMAGE_SIMPLE" />
          </Spin>
        </div>
      </Affix>
    </div>

    <div class="ml-4 min-w-0 flex-1 overflow-x-auto bg-card p-4">
      <Spin v-if="detail?.content" :spinning="detailLoading">
        <div class="markdown-body min-h-100" v-html="docContentHtml"></div>
      </Spin>
      <Empty v-else-if="!detailLoading" description="请选择左侧文档" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.helper-tree-panel {
  padding: 12px;
  border: 1px solid hsl(var(--border));
  border-radius: 6px;
}

.helper-tree {
  max-height: calc(100vh - 235px);
  overflow-y: auto;
}

.markdown-body {
  box-sizing: border-box;
  min-width: 200px;
  margin: 0 auto;
  color: hsl(var(--foreground));

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4) {
    margin: 1em 0 0.5em;
    font-weight: 600;
    line-height: 1.4;
  }

  :deep(p),
  :deep(li) {
    line-height: 1.8;
  }

  :deep(a) {
    color: hsl(var(--primary));
  }

  :deep(pre) {
    padding: 12px;
    overflow-x: auto;
    background: hsl(var(--muted));
    border-radius: 6px;
  }

  :deep(code) {
    padding: 2px 4px;
    font-family: monospace;
    background: hsl(var(--muted));
    border-radius: 4px;
  }

  :deep(pre code) {
    padding: 0;
    background: transparent;
  }

  :deep(table) {
    width: 100%;
    border-collapse: collapse;

    th,
    td {
      padding: 8px;
      border: 1px solid hsl(var(--border));
    }
  }

  :deep(img) {
    max-width: 100%;
  }
}
</style>
