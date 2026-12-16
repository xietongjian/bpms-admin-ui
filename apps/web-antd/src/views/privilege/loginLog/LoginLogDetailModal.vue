<script lang="ts" setup>
import { ref, h } from 'vue';
import { Descriptions } from 'ant-design-vue';
import { useVbenModal } from '@vben/common-ui';
import type { Recordable } from '@vben/types';
import dayjs from 'dayjs';

defineOptions({ name: 'LoginLogDetailModal' });

const loginLogData = ref<Recordable<any>>({});

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  title: '详情',
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const data = modalApi.getData() || {};
      loginLogData.value = data.record || {};
      modalApi.setState({ width: 900 } as any);
    }
  },
});

const formatDateTime = (val: string) =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';

const renderJson = (val: any) => {
  if (!val) return h('div', '-');
  if (typeof val !== 'string') {
    return h('pre', { class: 'whitespace-pre-wrap break-all' }, JSON.stringify(val, null, 2));
  }
  try {
    return h('pre', { class: 'whitespace-pre-wrap break-all' }, JSON.stringify(JSON.parse(val), null, 2));
  } catch {
    return h('div', { class: 'whitespace-pre-wrap break-all' }, val);
  }
};

defineExpose(modalApi);
</script>

<template>
  <BasicModal>
    <Descriptions :column="2" bordered size="middle">
      <Descriptions.Item label="访问IP">{{ loginLogData.ip || '-' }}</Descriptions.Item>
      <Descriptions.Item label="操作人ID">{{ loginLogData.operationId || '-' }}</Descriptions.Item>
      <Descriptions.Item label="操作人账号">{{ loginLogData.operationUsername || '-' }}</Descriptions.Item>
      <Descriptions.Item label="操作人姓名">{{ loginLogData.operationPerson || '-' }}</Descriptions.Item>
      <Descriptions.Item label="操作类型">{{ loginLogData.operationType || '-' }}</Descriptions.Item>
      <Descriptions.Item label="访问时间">{{ formatDateTime(loginLogData.operationTime) }}</Descriptions.Item>
      <Descriptions.Item label="操作内容" :span="2">
        <div class="whitespace-pre-wrap break-all">{{ loginLogData.operationContent || '-' }}</div>
      </Descriptions.Item>
      <Descriptions.Item label="操作参数" :span="2">
        <component :is="renderJson(loginLogData.operationParams)" />
      </Descriptions.Item>
    </Descriptions>
  </BasicModal>
</template>
