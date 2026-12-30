<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Empty, message, Spin, Table } from 'ant-design-vue';

import {
  generateReportDataByPagerModel,
  getFormInfoSqlById,
} from '#/api/report/formReportDesigner';

const loading = ref(false);
const rows = ref<Record<string, any>[]>([]);
const columns = ref<any[]>([]);
const pagination = ref({ current: 1, pageSize: 20, total: 0 });

const [BasicModal, modalApi] = useVbenModal({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      rows.value = [];
      columns.value = [];
      return;
    }
    const data = modalApi.getData() as
      | undefined
      | { record?: Record<string, any> };
    const record = data?.record;
    if (!record?.id) {
      return;
    }
    modalApi.setState({ title: `报表预览 - ${record.name || ''}` });
    await load(record.id, 1);
  },
});

function buildColumns(columnJson?: string) {
  try {
    const list = JSON.parse(columnJson || '[]');
    return list.map((item: any) => ({
      dataIndex: item.dataIndex,
      ellipsis: true,
      key: item.dataIndex,
      title: item.title || item.dataIndex,
      width: item.width || 150,
    }));
  } catch {
    return [];
  }
}

async function load(id: string, pageNum: number) {
  loading.value = true;
  try {
    const detail = await getFormInfoSqlById({ id });
    if (!detail) {
      return;
    }
    columns.value = buildColumns(detail.columnJson);
    const res: any = await generateReportDataByPagerModel({
      formInfoSql: detail,
      id,
      params: {
        entity: [],
        query: {
          pageNum,
          pageSize: pagination.value.pageSize,
          sqlOrderBy: {},
        },
      },
    });

    const payload = res?.data ?? res;
    const list = payload?.rows ?? payload?.data ?? payload;
    rows.value = Array.isArray(list) ? list : [];
    pagination.value = {
      ...pagination.value,
      current: pageNum,
      total: payload?.total ?? rows.value.length,
    };
    if (columns.value.length === 0 && rows.value[0]) {
      columns.value = Object.keys(rows.value[0]).map((key) => ({
        dataIndex: key,
        ellipsis: true,
        key,
        title: key,
      }));
    }
  } catch (error) {
    message.error(String(error));
    rows.value = [];
  } finally {
    loading.value = false;
  }
}

function handleTableChange(pager: any) {
  const record = (modalApi.getData() as any)?.record;
  if (record?.id) {
    load(record.id, pager.current);
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[980px]" title="报表预览">
    <div v-if="loading" class="flex h-[200px] items-center justify-center">
      <Spin />
    </div>
    <Empty
      v-else-if="rows.length === 0"
      description="暂无数据（可能受报表固定条件过滤影响）"
    />
    <Table
      v-else
      :columns="columns"
      :data-source="rows"
      :pagination="pagination"
      :scroll="{ x: 'max-content' }"
      size="small"
      @change="handleTableChange"
    />
  </BasicModal>
</template>
