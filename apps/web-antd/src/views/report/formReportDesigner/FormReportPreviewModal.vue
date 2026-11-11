<template>
  <BasicModal class="w-[900px]" title="报表预览">
    <div v-if="loading" class="flex h-[200px] items-center justify-center">
      <Spin />
    </div>
    <Empty v-else-if="rows.length === 0" description="暂无数据" />
    <Table
      v-else
      :columns="columns"
      :data-source="rows"
      :pagination="false"
      :scroll="{ x: 'max-content' }"
      size="small"
    />
  </BasicModal>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Empty, Spin, Table, message } from 'ant-design-vue';

import { generateReportDataByPagerModel } from '#/api/report/formReportDesigner';

const loading = ref(false);
const rows = ref<Record<string, any>[]>([]);

const columns = computed(() => {
  const first = rows.value[0];
  if (!first) {
    return [];
  }
  return Object.keys(first).map((key) => ({
    dataIndex: key,
    ellipsis: true,
    key,
    title: key,
  }));
});

const [BasicModal, modalApi] = useVbenModal({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      rows.value = [];
      return;
    }
    const data = modalApi.getData() as { record?: Record<string, any> } | undefined;
    const record = data?.record;
    if (!record?.id) {
      return;
    }
    modalApi.setState({ title: `报表预览 - ${record.name || ''}` });
    loading.value = true;
    try {
      const res: any = await generateReportDataByPagerModel({
        id: record.id,
        query: { pageNum: 1, pageSize: 20 },
      });
      const list = Array.isArray(res)
        ? res
        : (res?.rows ?? res?.data?.rows ?? res?.data ?? []);
      rows.value = Array.isArray(list) ? list : [];
    } catch (error) {
      message.error(String(error));
      rows.value = [];
    } finally {
      loading.value = false;
    }
  },
});

defineExpose(modalApi);
</script>
