<template>
  <BasicModal class="w-[620px]" title="AI 生成图表">
    <div class="flex flex-col gap-2">
      <label class="text-sm font-medium">图表需求描述</label>
      <Textarea
        v-model:value="prompt"
        :rows="3"
        placeholder="例如：按月份展示数量趋势，使用柱状图"
      />
      <div class="text-xs text-gray-500">
        将根据当前 SQL 查询结果生成 ECharts 图表配置
      </div>
      <div v-if="errorMsg" class="text-sm text-red-500">{{ errorMsg }}</div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Textarea } from 'ant-design-vue';

import { aiGenerateEchart } from '#/api/report/aiReport';

const emit = defineEmits<{
  success: [payload: { echartData: string; reportId?: string }];
}>();

const prompt = ref('');
const errorMsg = ref('');
const sql = ref('');
const reportId = ref<string | undefined>();

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  async onConfirm() {
    await handleGenerate();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as
      | {
          echartData?: string;
          prompt?: string;
          reportId?: string;
          sql?: string;
        }
      | undefined;
    sql.value = data?.sql || '';
    reportId.value = data?.reportId;
    prompt.value = data?.prompt || '';
    errorMsg.value = '';
  },
});

async function handleGenerate() {
  if (!sql.value) {
    errorMsg.value = '当前没有可用的 SQL';
    return;
  }
  modalApi.setState({ confirmLoading: true });
  try {
    const result = await aiGenerateEchart(
      prompt.value.trim() || '根据数据生成合适的图表',
      sql.value,
      reportId.value,
    );
    if (!result) {
      errorMsg.value = '生成失败，请稍后重试';
      return;
    }
    emit('success', { echartData: String(result), reportId: reportId.value });
    modalApi.close();
  } catch (error) {
    errorMsg.value = String(error);
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
