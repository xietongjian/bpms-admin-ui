<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Descriptions, Tag } from 'ant-design-vue';

import { JsonPreview } from '#/components/CodeEditor';
import { formatToDateTime } from '#/utils/dateUtil';

import { operationTypeOptions } from './loginLog.data';

defineOptions({ name: 'LoginLogDetailModal' });

const loginLogData = ref<Recordable<any>>({});

const typeOption = computed(() =>
  operationTypeOptions.find(
    (item) => item.value === loginLogData.value.operationType,
  ),
);

// 旧项目 descriptionSchema 对参数使用 JsonPreview，非 JSON 字符串则原样展示
const paramsData = computed(() => {
  const val = loginLogData.value.operationParams;
  if (!val) return null;
  if (typeof val === 'object') return val;
  try {
    const parsed = JSON.parse(val);
    return typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
});

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  title: '详情',
  showConfirmButton: false,
  cancelText: '关闭',
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const data = modalApi.getData() || {};
      loginLogData.value = data.record || {};
    }
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[1000px]">
    <Descriptions :column="2" bordered size="middle">
      <Descriptions.Item label="访问IP">
        {{ loginLogData.ip || '-' }}
      </Descriptions.Item>
      <Descriptions.Item label="操作人ID">
        {{ loginLogData.operationId || '-' }}
      </Descriptions.Item>
      <Descriptions.Item label="操作人工号">
        {{ loginLogData.operationUsername || '-' }}
      </Descriptions.Item>
      <Descriptions.Item label="操作人姓名">
        {{ loginLogData.operationPerson || '-' }}
      </Descriptions.Item>
      <Descriptions.Item label="操作类型">
        <Tag v-if="typeOption" :color="typeOption.color">
          {{ typeOption.label }}
        </Tag>
        <span v-else>{{ loginLogData.operationType || '-' }}</span>
      </Descriptions.Item>
      <Descriptions.Item label="操作时间">
        {{ formatToDateTime(loginLogData.operationTime) || '-' }}
      </Descriptions.Item>
      <Descriptions.Item label="操作内容" :span="2">
        <div class="whitespace-pre-wrap break-all">
          {{ loginLogData.operationContent || '-' }}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="参数" :span="2">
        <JsonPreview v-if="paramsData" :data="paramsData" />
        <div v-else class="whitespace-pre-wrap break-all">
          {{ loginLogData.operationParams || '-' }}
        </div>
      </Descriptions.Item>
    </Descriptions>
  </BasicModal>
</template>
