<script setup lang="ts">
import type {
  FlowOverviewPublishedInstitutionDetail,
  FlowOverviewPublishedInstitutionFile,
  FlowOverviewPublishedRelatedInstitution,
} from '#/api/bpm/flowOverview';

import { computed, ref, watch } from 'vue';

import {
  ExclamationCircleOutlined,
  FileTextOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  message as createMessage,
  Modal,
  Space,
  Tag,
} from 'ant-design-vue';

import {
  downloadPublishedInstitutionFile,
  getPublishedInstitutionDetail,
  getPublishedInstitutionFilePreviewUrl,
} from '#/api/bpm/flowOverview';
import { downloadByData } from '#/utils/file/download';

defineOptions({ name: 'PublishedInstitutionPreviewModal' });

const props = defineProps<{
  open: boolean;
  flowId?: string;
  versionId?: string;
  institution?: FlowOverviewPublishedRelatedInstitution | null;
}>();
const emit = defineEmits(['update:open']);

const detailLoading = ref(false);
const detail = ref<FlowOverviewPublishedInstitutionDetail | null>(null);
const loadError = ref('');
const activeFileId = ref('');
const previewLoading = ref(false);
const previewUrl = ref('');
const previewError = ref('');
const downloading = ref(false);
let loadSeq = 0;

const modalTitle = computed(() => {
  const name =
    detail.value?.institutionName || props.institution?.institutionName;
  return name ? `制度详情 - ${name}` : '制度详情';
});

const files = computed<FlowOverviewPublishedInstitutionFile[]>(() => {
  const list = detail.value?.linkedFiles || [];
  return list.toSorted((a, b) => {
    if (a.fileType === 'main' && b.fileType !== 'main') return -1;
    if (a.fileType !== 'main' && b.fileType === 'main') return 1;
    return (a.sortNo || 0) - (b.sortNo || 0);
  });
});

const activeFile = computed(() =>
  files.value.find((item) => item.fileId === activeFileId.value),
);

const linkedVersionLabel = computed(
  () =>
    detail.value?.linkedVersionName ||
    props.institution?.versionName ||
    detail.value?.linkedVersionId ||
    '-',
);

function institutionStatusText(status?: number) {
  if (Number(status) === 1) return '生效中';
  if (Number(status) === 2) return '已废止';
  return '草稿';
}

function institutionStatusColor(status?: number) {
  if (Number(status) === 1) return 'green';
  if (Number(status) === 2) return 'red';
  return 'gold';
}

async function loadDetail() {
  if (!props.flowId || !props.institution?.institutionId) return;
  const seq = ++loadSeq;
  detailLoading.value = true;
  detail.value = null;
  loadError.value = '';
  previewUrl.value = '';
  previewError.value = '';
  activeFileId.value = '';
  try {
    const res: any = await getPublishedInstitutionDetail(
      props.flowId,
      props.institution.institutionId,
      props.versionId,
    );
    if (seq !== loadSeq) return;
    detail.value = res?.data ?? res;
    const nextFiles = (detail.value?.linkedFiles || []).toSorted((a, b) => {
      if (a.fileType === 'main' && b.fileType !== 'main') return -1;
      if (a.fileType !== 'main' && b.fileType === 'main') return 1;
      return (a.sortNo || 0) - (b.sortNo || 0);
    });
    if (nextFiles.length > 0) {
      await selectFile(nextFiles[0]);
    }
  } catch (error: any) {
    if (seq !== loadSeq) return;
    console.error(error);
    loadError.value = error?.message || '加载制度详情失败';
  } finally {
    if (seq === loadSeq) {
      detailLoading.value = false;
    }
  }
}

async function selectFile(file: FlowOverviewPublishedInstitutionFile) {
  activeFileId.value = file.fileId;
  previewUrl.value = '';
  previewError.value = '';
  if (!props.flowId || !props.institution?.institutionId || !file?.fileId)
    return;
  const seq = loadSeq;
  previewLoading.value = true;
  try {
    const res: any = await getPublishedInstitutionFilePreviewUrl(
      props.flowId,
      props.institution.institutionId,
      file.fileId,
      props.versionId,
    );
    if (seq !== loadSeq || activeFileId.value !== file.fileId) return;
    const data = res?.data ?? res;
    previewUrl.value = data?.url || '';
    if (!previewUrl.value) {
      previewError.value = '未获取到预览地址，请下载查看';
    }
  } catch (error: any) {
    if (seq !== loadSeq || activeFileId.value !== file.fileId) return;
    console.error(error);
    previewError.value = error?.message || '获取预览地址失败，请下载查看';
  } finally {
    if (seq === loadSeq && activeFileId.value === file.fileId) {
      previewLoading.value = false;
    }
  }
}

async function handleDownload() {
  const file = activeFile.value;
  if (!file?.fileId || !props.flowId || !props.institution?.institutionId)
    return;
  try {
    downloading.value = true;
    const res: any = await downloadPublishedInstitutionFile(
      props.flowId,
      props.institution.institutionId,
      file.fileId,
      props.versionId,
    );
    const blob = res?.data;
    if (blob instanceof Blob) {
      downloadByData(blob, file.fileName || '制度文件');
    } else {
      createMessage.warning('下载失败，未获取到文件流');
    }
  } catch (error: any) {
    console.error(error);
    createMessage.error(error?.message || '下载失败');
  } finally {
    downloading.value = false;
  }
}

function openInNewWindow() {
  if (previewUrl.value) {
    window.open(previewUrl.value, '_blank', 'noopener,noreferrer');
  }
}

function handleClose() {
  emit('update:open', false);
}

watch(
  () => [
    props.open,
    props.flowId,
    props.institution?.institutionId,
    props.versionId,
  ],
  ([open]) => {
    if (open) {
      loadDetail();
    } else {
      loadSeq += 1;
      previewUrl.value = '';
      detail.value = null;
      loadError.value = '';
    }
  },
);
</script>

<template>
  <Modal
    :open="open"
    :title="modalTitle"
    :footer="null"
    width="min(1180px, 92vw)"
    :destroy-on-close="true"
    wrap-class-name="published-institution-preview-modal"
    @cancel="handleClose"
  >
    <div v-loading="detailLoading" class="pi-modal-body min-h-[480px]">
      <div
        v-if="detail"
        class="pi-layout flex h-[74vh] min-h-[520px] gap-3.5 max-[900px]:h-auto max-[900px]:flex-col"
      >
        <aside
          class="pi-info-pane w-[300px] shrink-0 overflow-y-auto rounded-lg border border-border bg-card p-3 max-[900px]:max-h-[32vh] max-[900px]:w-full"
        >
          <div class="pi-title-row flex flex-col gap-2">
            <div
              class="pi-title break-words text-[15px] font-semibold leading-[22px] text-foreground"
              :title="detail.institutionName"
            >
              {{
                detail.institutionName || institution?.institutionName || '-'
              }}
            </div>
            <Space :size="4" wrap>
              <Tag
                :color="institutionStatusColor(detail.status)"
                class="pi-tag !m-0 !text-[11px]"
              >
                {{ institutionStatusText(detail.status) }}
              </Tag>
              <Tag
                :color="institution?.relationType === 'BASIS' ? 'red' : 'blue'"
                class="pi-tag !m-0 !text-[11px]"
              >
                {{
                  institution?.relationType === 'BASIS' ? '强制依据' : '参考'
                }}
              </Tag>
              <Tag
                v-if="institution?.inherited"
                color="cyan"
                class="pi-tag !m-0 !text-[11px]"
              >
                继承自 {{ institution.inheritedFromName || '上级架构' }}
              </Tag>
            </Space>
          </div>
          <div class="pi-code mt-1.5 text-xs text-muted-foreground">
            {{ detail.institutionCode || institution?.institutionCode || '-' }}
          </div>

          <div
            v-if="detail.versionMismatch"
            class="pi-version-alert mt-2.5 rounded-md border border-[#ffe7ba] bg-warning/10 px-2.5 py-2 text-xs leading-[18px] text-warning"
          >
            当前流程发布时依据版本：{{ linkedVersionLabel }}；制度当前版本：{{
              detail.currentVersionName || '-'
            }}，制度已换版，建议复核关联关系。
          </div>

          <div class="pi-info-block mt-3.5 border-t border-border pt-3">
            <div
              class="pi-block-title mb-2 text-xs font-semibold text-foreground"
            >
              制度信息
            </div>
            <div class="pi-kv-list flex flex-col gap-1.5">
              <div class="pi-kv flex gap-2 text-xs leading-[18px]">
                <span
                  class="pi-kv-label w-[60px] shrink-0 text-muted-foreground"
                  >关联版本</span>
                <span
                  class="pi-kv-value min-w-0 flex-1 break-words text-foreground/80"
                  >{{ linkedVersionLabel }}</span>
              </div>
              <div v-if="detail.currentVersionName" class="pi-kv">
                <span
                  class="pi-kv-label w-[60px] shrink-0 text-muted-foreground"
                  >当前版本</span>
                <span
                  class="pi-kv-value min-w-0 flex-1 break-words text-foreground/80"
                  >{{ detail.currentVersionName }}</span>
              </div>
              <div class="pi-kv flex gap-2 text-xs leading-[18px]">
                <span
                  class="pi-kv-label w-[60px] shrink-0 text-muted-foreground"
                  >制度级别</span>
                <span
                  class="pi-kv-value min-w-0 flex-1 break-words text-foreground/80"
                  >{{ detail.level || '-' }}</span>
              </div>
              <div class="pi-kv flex gap-2 text-xs leading-[18px]">
                <span
                  class="pi-kv-label w-[60px] shrink-0 text-muted-foreground"
                  >生效日期</span>
                <span
                  class="pi-kv-value min-w-0 flex-1 break-words text-foreground/80"
                  >{{ detail.effectiveDate || '-' }}</span>
              </div>
              <div class="pi-kv flex gap-2 text-xs leading-[18px]">
                <span
                  class="pi-kv-label w-[60px] shrink-0 text-muted-foreground"
                  >失效日期</span>
                <span
                  class="pi-kv-value min-w-0 flex-1 break-words text-foreground/80"
                  >{{ detail.expiryDate || '-' }}</span>
              </div>
            </div>
          </div>

          <div
            v-if="institution?.clauseRef || institution?.requirementSummary"
            class="pi-info-block mt-3.5 border-t border-border pt-3"
          >
            <div
              class="pi-block-title mb-2 text-xs font-semibold text-foreground"
            >
              流程关联要求
            </div>
            <div
              v-if="institution?.clauseRef"
              class="pi-clause flex gap-2 break-words text-xs leading-[18px] text-foreground/80"
            >
              <span class="pi-kv-label w-[60px] shrink-0 text-muted-foreground">关联条款</span>
              <span>{{ institution.clauseRef }}</span>
            </div>
            <div
              v-if="institution?.requirementSummary"
              class="pi-requirement mt-1.5 break-words rounded-md bg-card px-2 py-[7px] text-xs leading-[18px] text-foreground/80"
            >
              {{ institution.requirementSummary }}
            </div>
          </div>

          <div class="pi-info-block mt-3.5 border-t border-border pt-3">
            <div
              class="pi-block-title mb-2 text-xs font-semibold text-foreground"
            >
              制度摘要
            </div>
            <div
              class="pi-summary break-words whitespace-pre-wrap text-xs leading-[19px] text-foreground/80"
            >
              {{ detail.linkedVersionSummary || detail.summary || '暂无摘要' }}
            </div>
          </div>
        </aside>

        <section
          class="pi-preview-pane flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card"
        >
          <div
            class="pi-file-bar flex shrink-0 items-center justify-between gap-2.5 border-b border-border bg-card px-2.5 py-2"
          >
            <div
              class="pi-file-tabs flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto"
            >
              <button
                v-for="file in files"
                :key="file.fileId"
                type="button"
                class="pi-file-tab inline-flex max-w-[230px] shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs leading-[18px] text-foreground/80 transition-all hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                :class="{
                  'is-active border-primary/40 bg-primary/10 text-primary':
                    file.fileId === activeFileId,
                }"
                :title="file.fileName"
                @click="selectFile(file)"
              >
                <FileTextOutlined />
                <span
                  class="pi-file-tab-type shrink-0 text-[11px]"
                  :class="
                    file.fileId === activeFileId
                      ? 'text-primary'
                      : 'text-muted-foreground'
                  "
                >
                  {{ file.fileType === 'main' ? '正文' : '附件' }}
                </span>
                <span class="pi-file-tab-name min-w-0 truncate">{{
                  file.fileName || '制度文件'
                }}</span>
              </button>
              <span
                v-if="!files.length"
                class="pi-file-empty-tab text-xs text-muted-foreground"
                >暂无制度文件</span>
            </div>
            <Space :size="8" class="pi-file-actions shrink-0">
              <Button
                size="small"
                :disabled="!previewUrl || previewLoading"
                @click="openInNewWindow"
              >
                新窗口打开
              </Button>
              <Button
                size="small"
                :loading="downloading"
                :disabled="!activeFile"
                @click="handleDownload"
              >
                下载
              </Button>
              <Button size="small" type="primary" @click="handleClose">
                关闭
              </Button>
            </Space>
          </div>

          <div
            v-loading="previewLoading"
            class="pi-preview-body flex min-h-0 flex-1 items-center justify-center bg-card max-[900px]:min-h-[420px]"
          >
            <iframe
              v-if="previewUrl && activeFile"
              :key="previewUrl"
              :src="previewUrl"
              class="pi-preview-frame h-full w-full border-none bg-card"
              frameborder="0"
              allowfullscreen
            ></iframe>
            <div
              v-else-if="!previewLoading"
              class="pi-preview-empty flex flex-col items-center justify-center gap-2 px-4 py-10 text-center text-muted-foreground"
            >
              <ExclamationCircleOutlined
                class="pi-empty-icon text-[32px] text-muted-foreground"
              />
              <div
                class="pi-empty-title text-[13px] font-medium leading-5 text-foreground/80"
              >
                {{
                  previewError ||
                  (!files.length
                    ? '当前版本暂无制度文件'
                    : '暂无法在线预览该文件')
                }}
              </div>
              <div
                v-if="activeFile"
                class="pi-empty-desc text-xs text-muted-foreground"
              >
                可尝试新窗口打开或下载文件查看
              </div>
              <Button
                v-if="activeFile"
                size="small"
                type="primary"
                :loading="downloading"
                @click="handleDownload"
              >
                下载文件
              </Button>
            </div>
          </div>
        </section>
      </div>

      <div
        v-else-if="!detailLoading"
        class="pi-load-error flex flex-col items-center justify-center gap-2 px-4 py-10 text-center text-muted-foreground"
      >
        <ExclamationCircleOutlined
          class="pi-empty-icon text-[32px] text-muted-foreground"
        />
        <div
          class="pi-empty-title text-[13px] font-medium leading-5 text-foreground/80"
        >
          {{ loadError || '暂无可查看的制度内容' }}
        </div>
        <Button size="small" type="primary" @click="loadDetail">
          重新加载
        </Button>
      </div>
    </div>
  </Modal>
</template>
