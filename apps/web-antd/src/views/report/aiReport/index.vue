<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';
import type { Recordable } from '@vben/types';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { computed, nextTick, ref } from 'vue';

import { ColPage } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Input,
  message,
  Popover,
  Segmented,
  Table,
  Textarea,
} from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  aiExecuteSql,
  aiGenerateSql,
  aiReportSaveOrUpdate,
  deleteAiReportSqlById,
  exportAiReportExcel,
  getReportSqlPagerModel,
} from '#/api/report/aiReport';

import { reportSqlColumns } from './aiReport.data';
import ChartGenerateModal from './ChartGenerateModal.vue';

const chartModalRef = ref<any>();
const chartRef = ref<EchartsUIType>();
const { renderEcharts, getChartInstance } = useEcharts(chartRef);

const isCreating = ref(false);
const aiPrompt = ref('');
const generatedSql = ref('');
const sqlGenerating = ref(false);
const sqlSaving = ref(false);
const savePopoverVisible = ref(false);
const saveName = ref('');
const savedReportId = ref<string>();
const selectedReport = ref<null | Recordable<any>>(null);

const rows = ref<Recordable<any>[]>([]);
const total = ref(0);
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(20);

const chartData = ref('');
const dataViewTab = ref<'chart' | 'table'>('table');

const gridOptions: VxeGridProps = {
  border: false,
  columnConfig: { resizable: true },
  columns: reportSqlColumns,
  height: 'auto',
  keepSource: true,
  pagerConfig: { enabled: false },
  proxyConfig: {
    ajax: {
      query: async () => {
        // 左侧列表禁用分页，vxe-table 按 response.list 解析或直接接收数组，
        // 而接口返回的是 { rows, total }，需取出 rows 才能渲染
        const result = await getReportSqlPagerModel({
          query: { pageNum: 1, pageSize: 100 },
          entity: {},
        });
        return result?.rows ?? [];
      },
    },
  },
  stripe: true,
};

const [Grid, gridApi] = useVbenVxeGrid({
  gridEvents: {
    cellClick: ({ row }: { row: Recordable<any> }) => handleSelect(row),
  },
  gridOptions,
});

const resultColumns = computed(() => {
  const first = rows.value[0];
  if (!first) {
    return [];
  }
  return Object.keys(first)
    .filter((key) => !key.startsWith('_'))
    .map((key) => ({
      dataIndex: key,
      ellipsis: true,
      key,
      title: key,
    }));
});

const pagination = computed(() => ({
  current: currentPage.value,
  pageSize: pageSize.value,
  showSizeChanger: true,
  showTotal: (count: number) => `共 ${count} 条`,
  total: total.value,
}));

const hasChartData = computed(() => Boolean(parseChartConfig(chartData.value)));

const dataPreviewTitle = computed(() => {
  if (isCreating.value) {
    return '数据预览';
  }
  return selectedReport.value?.name || '数据预览';
});

function parseChartConfig(value: string) {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function createRowActions(row: Recordable<any>) {
  return [
    {
      icon: 'clarity:note-edit-line',
      onClick: () => handleEdit(row),
      tooltip: '编辑',
    },
    {
      danger: true,
      icon: 'ant-design:delete-outlined',
      popConfirm: {
        confirm: () => handleDelete(row),
        okText: '删除',
        title: '是否确认删除该报表？',
      },
      tooltip: '删除',
    },
  ];
}

function handleCreate() {
  isCreating.value = true;
  aiPrompt.value = '';
  generatedSql.value = '';
  savedReportId.value = undefined;
  selectedReport.value = null;
  saveName.value = '';
  chartData.value = '';
  rows.value = [];
  total.value = 0;
  dataViewTab.value = 'table';
}

function handleEdit(row: Recordable<any>) {
  isCreating.value = true;
  aiPrompt.value = '';
  generatedSql.value = row.sql || '';
  savedReportId.value = row.id;
  selectedReport.value = row;
  saveName.value = row.name || '';
  chartData.value = row.echartData || '';
  rows.value = [];
  total.value = 0;
  dataViewTab.value = 'table';
}

async function handleDelete(row: Recordable<any>) {
  await deleteAiReportSqlById(row.id);
  message.success('删除成功');
  if (selectedReport.value?.id === row.id) {
    selectedReport.value = null;
    rows.value = [];
    generatedSql.value = '';
    savedReportId.value = undefined;
    chartData.value = '';
  }
  gridApi.reload();
}

async function handleSelect(row: Recordable<any>) {
  if (!row?.sql) {
    return;
  }
  selectedReport.value = row;
  isCreating.value = false;
  savedReportId.value = row.id;
  generatedSql.value = row.sql;
  chartData.value = row.echartData || '';
  dataViewTab.value = 'table';
  await runQuery(1, pageSize.value);
}

async function handleGenerateSql() {
  if (!aiPrompt.value.trim()) {
    message.warning('请输入报表需求描述');
    return;
  }
  sqlGenerating.value = true;
  try {
    const result = await aiGenerateSql(aiPrompt.value.trim());
    generatedSql.value = result?.sql || '';
    chartData.value = '';
    if (!generatedSql.value) {
      message.warning('AI 未返回可用的 SQL');
    }
  } catch (error) {
    message.error(String(error));
  } finally {
    sqlGenerating.value = false;
  }
}

async function runQuery(page = 1, size = 20) {
  if (!generatedSql.value) {
    return;
  }
  loading.value = true;
  try {
    const result = await aiExecuteSql(generatedSql.value, page, size);
    rows.value = (result?.rows || []).map((item, index) => ({
      ...item,
      _rowKey: `${page}-${index}`,
    }));
    total.value = result?.total || 0;
    currentPage.value = result?.pageNum || page;
    pageSize.value = result?.pageSize || size;
  } catch (error) {
    message.error(String(error));
  } finally {
    loading.value = false;
  }
}

async function handleQueryBySql() {
  await runQuery(1, pageSize.value);
}

function handleTableChange(pag: any) {
  runQuery(pag?.current || 1, pag?.pageSize || 20);
}

async function handleSaveSql() {
  if (!generatedSql.value) {
    message.warning('当前没有可保存的 SQL');
    return;
  }
  const name = saveName.value.trim();
  if (!name) {
    message.warning('请输入报表名称');
    return;
  }
  sqlSaving.value = true;
  try {
    const result = await aiReportSaveOrUpdate({
      echartData: chartData.value || undefined,
      id: savedReportId.value,
      name,
      sql: generatedSql.value,
    });
    savedReportId.value = result?.id || result;
    message.success('保存成功');
    savePopoverVisible.value = false;
    gridApi.reload();
  } catch (error) {
    message.error(String(error));
  } finally {
    sqlSaving.value = false;
  }
}

function handleGenerateChart() {
  if (!generatedSql.value) {
    message.warning('请先生成或选择 SQL');
    return;
  }
  chartModalRef.value.setData({
    echartData: chartData.value,
    prompt: aiPrompt.value,
    reportId: savedReportId.value,
    sql: generatedSql.value,
  });
  chartModalRef.value.open();
}

async function handleChartSuccess(payload: { echartData: string }) {
  chartData.value = payload.echartData;
  dataViewTab.value = 'chart';
  await nextTick();
  await renderChart();
}

function handleViewTabChange(value: number | string) {
  if (value === 'chart') {
    nextTick(() => renderChart());
  }
}

async function renderChart() {
  const config = parseChartConfig(chartData.value);
  if (!config) {
    return;
  }
  await renderEcharts(config);
  getChartInstance();
}

async function handleExportExcel() {
  if (!generatedSql.value) {
    message.warning('当前没有可导出的 SQL');
    return;
  }
  try {
    message.loading({
      content: '正在导出...',
      duration: 0,
      key: 'exportExcel',
    });
    await exportAiReportExcel(
      generatedSql.value,
      selectedReport.value?.name || saveName.value || 'ai-report',
    );
    message.success({ content: '导出成功', key: 'exportExcel' });
  } catch (error) {
    message.error({ content: String(error), key: 'exportExcel' });
  }
}
</script>

<template>
  <ColPage
    :auto-content-height="true"
    :left-max-width="40"
    :left-min-width="18"
    :left-width="22"
    :resizable="true"
    content-class="h-full"
  >
    <template #left>
      <div class="flex h-full min-w-0 flex-col bg-card">
        <div class="flex items-center justify-between px-2 py-1">
          <span class="font-bold">AI 报表</span>
          <Button size="small" type="primary" @click="handleCreate">
            新建
          </Button>
        </div>
        <Grid class="flex-1">
          <template #action="{ row }">
            <div @click.stop>
              <VbenTableAction :actions="createRowActions(row)" />
            </div>
          </template>
        </Grid>
      </div>
    </template>

    <div class="flex h-full min-w-0 flex-col gap-2">
      <!-- 新建 / 编辑面板 -->
      <div v-if="isCreating" class="rounded bg-card p-3">
        <div class="mb-1 text-sm font-medium">向 AI 描述你要的报表</div>
        <Textarea
          v-model:value="aiPrompt"
          :rows="3"
          class="w-full"
          placeholder="例如：统计每个流程模板本月发起的实例数量，按数量倒序"
        />
        <div class="mt-2 flex justify-end">
          <Button
            :loading="sqlGenerating"
            type="primary"
            @click="handleGenerateSql"
          >
            生成 SQL
          </Button>
        </div>
      </div>

      <div v-if="isCreating" class="rounded bg-card p-3">
        <div class="mb-1 text-sm font-medium">SQL 预览（可编辑）</div>
        <Textarea
          v-model:value="generatedSql"
          :rows="8"
          class="w-full font-mono"
        />
        <div class="mt-2 flex justify-end gap-2">
          <Popover
            v-model:open="savePopoverVisible"
            placement="topRight"
            trigger="click"
          >
            <template #content>
              <div class="flex w-[220px] flex-col gap-2">
                <Input v-model:value="saveName" placeholder="请输入报表名称" />
                <div class="flex justify-end gap-2">
                  <Button size="small" @click="savePopoverVisible = false">
                    取消
                  </Button>
                  <Button
                    :loading="sqlSaving"
                    size="small"
                    type="primary"
                    @click="handleSaveSql"
                  >
                    确定
                  </Button>
                </div>
              </div>
            </template>
            <Button :disabled="!generatedSql">保存报表</Button>
          </Popover>
          <Button
            :disabled="!generatedSql"
            type="primary"
            @click="handleQueryBySql"
          >
            数据预览
          </Button>
        </div>
      </div>

      <!-- 数据预览 -->
      <div
        v-if="rows.length > 0 || loading"
        class="flex min-h-0 flex-1 flex-col rounded bg-card"
      >
        <div
          class="flex items-center justify-between border-b border-gray-100 px-3 py-2"
        >
          <div class="flex min-w-0 items-center gap-3">
            <span class="truncate text-base font-medium">{{
              dataPreviewTitle
            }}</span>
            <Segmented
              v-if="hasChartData"
              v-model:value="dataViewTab"
              :options="[
                { label: '表格', value: 'table' },
                { label: '图表', value: 'chart' },
              ]"
              @change="handleViewTabChange"
            />
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <Button @click="handleGenerateChart">生成图表</Button>
            <Button @click="handleExportExcel">导出Excel</Button>
          </div>
        </div>
        <div class="min-h-0 flex-1 overflow-auto p-2">
          <Table
            v-if="dataViewTab === 'table'"
            :columns="resultColumns"
            :data-source="rows"
            :loading="loading"
            :pagination="pagination"
            :scroll="{ x: 'max-content' }"
            row-key="_rowKey"
            size="small"
            @change="handleTableChange"
          />
          <div v-else class="h-full">
            <EchartsUI ref="chartRef" height="100%" width="100%" />
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div
        v-else
        class="flex flex-1 items-center justify-center rounded bg-card text-gray-400"
      >
        <div class="text-center">
          <p class="mb-2">
            {{
              isCreating
                ? '输入描述生成 SQL 后可预览数据'
                : '请选择左侧报表或新建报表'
            }}
          </p>
          <Button v-if="!isCreating" type="primary" @click="handleCreate">
            新建 AI 报表
          </Button>
        </div>
      </div>
    </div>

    <ChartGenerateModal ref="chartModalRef" @success="handleChartSuccess" />
  </ColPage>
</template>
