<script setup lang="ts">
import { computed, ref } from 'vue';

import {
  AimOutlined,
  DownloadOutlined,
  EyeOutlined,
  FileTextOutlined,
  PaperClipOutlined,
} from '@ant-design/icons-vue';
import { Button, message as createMessage, Tooltip } from 'ant-design-vue';

import { downloadNodeAttachmentFile } from '#/api/bpm/nodeAttachment';
import NodeAttachmentPreviewModal from '#/components/LogicFlowDesigner/NodeAttachmentPreviewModal.vue';
import { downloadByData } from '#/utils/file/download';

defineOptions({ name: 'NodeAttachmentSummary' });

const props = defineProps<{
  diagramsInfoXml?: string;
  selectable?: boolean;
}>();

const emit = defineEmits<{
  (event: 'selectNode', nodeId: string): void;
}>();

const previewOpen = ref(false);
const previewFileId = ref('');
const previewFileName = ref('');
const downloadingId = ref('');

const groups = computed(() => {
  const raw = props.diagramsInfoXml;
  if (!raw || !String(raw).trim().startsWith('{')) return [];
  let graph: any;
  try {
    graph = JSON.parse(raw);
  } catch {
    return [];
  }
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  return nodes
    .map((node: any) => {
      const attachments = Array.isArray(node?.properties?.attachments)
        ? node.properties.attachments.filter(
            (item: any) => item?.id && item?.name,
          )
        : [];
      const rawText = node?.text?.value ?? node?.text;
      return {
        nodeId: String(node?.id || ''),
        nodeName:
          String(rawText || '').trim() ||
          String(node?.properties?.kind || node?.type || '节点'),
        attachments,
      };
    })
    .filter((group: any) => group.attachments.length > 0);
});

const totalCount = computed(() =>
  groups.value.reduce(
    (sum: number, group: any) => sum + group.attachments.length,
    0,
  ),
);

function formatSize(size?: number) {
  const value = Number(size) || 0;
  if (!value) return '0 B';
  if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
  if (value >= 1024) return `${Math.round(value / 1024)} KB`;
  return `${value} B`;
}

function handlePreview(group: any, file: any) {
  previewFileId.value = file.id;
  previewFileName.value = file.name || group.nodeName || '附件';
  previewOpen.value = true;
}

async function handleDownload(file: any) {
  if (!file?.id || downloadingId.value) return;
  try {
    downloadingId.value = file.id;
    const res: any = await downloadNodeAttachmentFile(file.id);
    const blob = res?.data;
    if (blob instanceof Blob) {
      downloadByData(blob, file.name || '附件');
    } else {
      createMessage.warning('下载失败，未获取到文件流');
    }
  } catch (error: any) {
    console.error(error);
    createMessage.error(error?.message || '下载失败');
  } finally {
    downloadingId.value = '';
  }
}
</script>

<template>
  <div
    v-if="groups.length"
    class="mx-2 mb-2.5 mt-2 rounded-md border border-border bg-card p-2.5 dark:border-border dark:bg-card"
  >
    <div class="mb-2 flex items-center justify-between gap-2">
      <span
        class="text-[13px] font-semibold text-foreground dark:text-foreground"
        >节点附件</span>
      <span class="whitespace-nowrap text-[11px] text-muted-foreground">
        {{ totalCount }} 个 · {{ groups.length }} 个节点
      </span>
    </div>
    <div class="space-y-2">
      <div
        v-for="group in groups"
        :key="group.nodeId"
        class="node-attachment-group space-y-1 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-dashed [&:not(:first-child)]:border-border [&:not(:first-child)]:pt-2 dark:[&:not(:first-child)]:border-border"
      >
        <button
          v-if="selectable"
          type="button"
          class="group flex w-full cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-left text-xs font-medium text-foreground/80 transition-colors hover:text-primary dark:text-muted-foreground dark:hover:text-primary"
          :title="`点击定位节点：${group.nodeName || '未命名节点'}`"
          @click="emit('selectNode', group.nodeId)"
        >
          <PaperClipOutlined />
          <span class="min-w-0 truncate">{{
            group.nodeName || '未命名节点'
          }}</span>
          <AimOutlined
            class="ml-auto shrink-0 text-xs text-muted-foreground group-hover:text-primary dark:text-[#6b7280] dark:group-hover:text-primary"
          />
        </button>
        <div
          v-else
          class="flex w-full items-center gap-1 text-xs font-medium text-foreground/80 dark:text-muted-foreground"
          :title="group.nodeName"
        >
          <PaperClipOutlined />
          <span class="min-w-0 truncate">{{
            group.nodeName || '未命名节点'
          }}</span>
        </div>
        <div
          v-for="file in group.attachments"
          :key="`${group.nodeId}-${file.id}`"
          class="flex items-center gap-1 rounded bg-card px-1.5 py-1 hover:bg-primary/10 dark:bg-[#2a2a2a] dark:hover:bg-primary/15"
        >
          <FileTextOutlined class="shrink-0 text-[13px] text-primary" />
          <div class="min-w-0 flex-1">
            <div
              class="truncate text-xs text-foreground dark:text-foreground"
              :title="file.name"
            >
              {{ file.name }}
            </div>
            <div class="mt-px text-[11px] text-muted-foreground">
              {{ formatSize(file.size) }}
              <span v-if="file.uploadTime"> · {{ file.uploadTime }}</span>
            </div>
          </div>
          <Tooltip title="预览">
            <Button
              type="text"
              size="small"
              class="!h-6 !w-6 !p-0 text-foreground/80 hover:!bg-primary/10 hover:!text-primary dark:text-muted-foreground dark:hover:!bg-primary/15 dark:hover:!text-primary"
              @click="handlePreview(group, file)"
            >
              <EyeOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="下载">
            <Button
              type="text"
              size="small"
              class="!h-6 !w-6 !p-0 text-foreground/80 hover:!bg-primary/10 hover:!text-primary dark:text-muted-foreground dark:hover:!bg-primary/15 dark:hover:!text-primary"
              :loading="downloadingId === file.id"
              @click="handleDownload(file)"
            >
              <DownloadOutlined />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
    <NodeAttachmentPreviewModal
      v-model:open="previewOpen"
      :file-id="previewFileId"
      :file-name="previewFileName"
    />
  </div>
</template>
