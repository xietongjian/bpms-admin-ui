<script lang="ts" setup>
import { computed, onMounted, ref, unref } from 'vue';
import { useRouter } from 'vue-router';

import { LoadingOutlined, PrinterTwoTone } from '@ant-design/icons-vue';
import { Button, Space } from 'ant-design-vue';
import printJS from 'print-js';

import { getProdModelInfoByModelKeyAndProcInstId } from '#/api/process/process';
import ProcessApproveHistoryInfo from '#/views/components/preview/processFormPreview/components/ProcessApproveHistoryInfo.vue';
import ProcessFormInfo from '#/views/components/preview/processFormPreview/components/ProcessFormInfo.vue';
import ProcessHeaderInfo from '#/views/components/preview/processFormPreview/components/ProcessHeaderInfo.vue';

const { currentRoute } = useRouter();

const flowBaseInfo = ref<any>({});
const loading = ref(true);
const printBtnLoading = ref(false);

const params = computed(() => {
  const { query } = unref(currentRoute);
  return {
    modelKey: (query.modelKey as string) || '',
    procInstId: (query.procInstId as string) || '',
    bizId: (query.bizId as string) || '',
    taskId: (query.taskId as string) || '',
  };
});

onMounted(async () => {
  try {
    const { modelKey, procInstId, taskId } = params.value;
    flowBaseInfo.value = await getProdModelInfoByModelKeyAndProcInstId({
      modelKey,
      procInstId: procInstId === '0' ? '' : procInstId,
      taskId,
    });
  } catch (error) {
    console.error('查询流程基本信息异常！', error);
  } finally {
    loading.value = false;
  }
});

function doBack() {
  window.close();
}

function doPrint({ header, printable }: { header: string; printable: string }) {
  printJS({
    printable,
    type: 'html',
    header,
    documentTitle: header,
    headerStyle: 'text-align: center; padding-bottom: 20px;',
    maxWidth: 1500,
    targetStyles: ['*'],
    ignoreElements: [],
  });
}

function handlePrint(printable: string) {
  const { procInstName, name } = unref(flowBaseInfo);
  printBtnLoading.value = true;
  setTimeout(() => {
    doPrint({ header: procInstName || name, printable });
  }, 300);
  setTimeout(() => {
    printBtnLoading.value = false;
  }, 1000);
}

function handlePrintAll() {
  handlePrint('allInfoId');
}

function handlePrintApply() {
  handlePrint('applyInfoId');
}

function handlePrintForm() {
  handlePrint('generateFormId');
}
</script>

<template>
  <div
    class="print-page min-h-screen bg-card [&_.print-toolbar]:fixed [&_.print-toolbar]:inset-x-0 [&_.print-toolbar]:top-0 [&_.print-toolbar]:z-[9] [&_.print-toolbar]:w-full [&_.print-toolbar]:border-b [&_.print-toolbar]:border-border [&_.print-toolbar]:bg-primary/10/95 [&_.print-toolbar]:px-[16px] [&_.print-toolbar]:py-[8px] [&_.print-toolbar\\_\\_inner]:mx-auto [&_.print-toolbar\\_\\_inner]:flex [&_.print-toolbar\\_\\_inner]:max-w-[1100px] [&_.print-toolbar\\_\\_inner]:items-center [&_.print-toolbar\\_\\_inner]:justify-between [&_.print-content]:mx-auto [&_.print-content]:max-w-[1100px] [&_.print-content]:px-[24px] [&_.print-content]:pb-[24px] [&_.print-content]:pt-[72px] [&_.print-section]:mb-[16px] [&_.print-section\\_\\_title]:my-[8px] [&_.print-section\\_\\_title]:mt-[16px] [&_.print-section\\_\\_title]:text-[15px] [&_.print-section\\_\\_title]:font-semibold"
  >
    <div class="no-print print-toolbar">
      <div class="print-toolbar__inner">
        <div class="flex items-center gap-2">
          <PrinterTwoTone />
          <span class="font-medium">打印预览</span>
        </div>
        <Space>
          <Button
            type="primary"
            :loading="printBtnLoading"
            @click="handlePrintAll"
          >
            打印全部
          </Button>
          <Button
            type="primary"
            :loading="printBtnLoading"
            @click="handlePrintApply"
          >
            打印申请单
          </Button>
          <Button
            type="primary"
            :loading="printBtnLoading"
            @click="handlePrintForm"
          >
            打印表单
          </Button>
          <Button @click="doBack">关闭</Button>
        </Space>
      </div>
    </div>

    <div class="print-content">
      <div class="flex items-center justify-center py-5">
        <LoadingOutlined v-if="loading" />
        <h4 v-else class="!mb-0 text-center text-xl">
          {{ flowBaseInfo.procInstName || flowBaseInfo.name }}
        </h4>
      </div>

      <div id="allInfoId" class="w-full">
        <div id="applyInfoId" class="w-full">
          <div class="print-section">
            <div class="print-section__title">基本信息</div>
            <ProcessHeaderInfo :proc-inst-id="params.procInstId" />
          </div>

          <div class="print-section">
            <div class="print-section__title">表单信息</div>
            <ProcessFormInfo
              :proc-inst-id="params.procInstId"
              :biz-id="params.bizId"
              :task-id="params.taskId"
              :model-key="params.modelKey"
              :print-read="true"
            />
          </div>
        </div>

        <div class="print-section">
          <div class="print-section__title">审批信息</div>
          <ProcessApproveHistoryInfo :proc-inst-id="params.procInstId" />
        </div>
      </div>
    </div>
  </div>
</template>
