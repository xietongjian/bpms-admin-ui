<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { ref, watch } from 'vue';

import { Button, Space } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  generateReportColumns,
  generateReportDataByPagerModel,
  getFormInfoSqlById,
} from '#/api/report/formReportDesigner';

defineOptions({ name: 'ReportDataPreviewContainer' });

const props = defineProps<{
  reportInfo?: null | Record<string, any>;
  height?: string;
}>();

const loading = ref(false);
const reportData = ref<Record<string, any>>({});
const formatterMap = ref<Record<string, any>>({});
const whereFields = ref<any[]>([]);
const defaultSort = ref<any[]>([]);
const dynamicColumns = ref<any[]>([]);

function formatDate(date: Date, includeTime = false) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const base = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return includeTime
    ? `${base} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    : base;
}

function arrayToDate(arr: number[]) {
  const [year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0] = arr;
  const date = new Date(year, month - 1, day, hour, minute, second);
  return Number.isNaN(date.getTime()) ? null : date;
}

function convertToDate(input: any) {
  if (input instanceof Date)
    return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input === 'number' || typeof input === 'string') {
    const date = new Date(input);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function parseArrayValue(value: any): any[] | null {
  if (Array.isArray(value)) return value;
  if (
    typeof value === 'string' &&
    value.trim().startsWith('[') &&
    value.trim().endsWith(']')
  ) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

function formatCell(row: Record<string, any>, column: { field: string }) {
  const field = column.field;
  const value = row[field];
  if (value === undefined || value === null) return '';

  const setting = formatterMap.value[field];
  if (setting?.type === 'options' && Array.isArray(setting.content)) {
    const option = setting.content.find(
      (item: any) => String(item.value) === String(value),
    );
    if (option) return option.label;
  }

  const fieldName = field.toLowerCase();
  const parsed = parseArrayValue(value);

  if (fieldName.includes('empselector')) {
    if (parsed)
      return parsed.map((i: any) => `${i.userName}(${i.userId})`).join(',');
    return String(value);
  }
  if (fieldName.includes('orgselector')) {
    if (parsed) return parsed.map((i: any) => i.text).join(',');
    return String(value);
  }
  if (fieldName.includes('fileupload')) {
    if (parsed) return parsed.map((i: any) => i.name).join(',');
    return String(value);
  }
  if (fieldName.includes('processselector')) {
    if (parsed) return parsed.map((i: any) => i.name).join(',');
    return String(value);
  }
  if (fieldName.includes('input') && parsed) {
    return parsed.join(',');
  }

  const isDateField = fieldName.includes('date') || fieldName.includes('time');
  if (
    isDateField &&
    Array.isArray(value) &&
    (value.length === 6 || value.length === 7) &&
    value.every((v) => typeof v === 'number')
  ) {
    const date = arrayToDate(value.slice(0, 6));
    if (date) return formatDate(date, fieldName.includes('time'));
  }
  if (isDateField) {
    const date = convertToDate(value);
    if (date) return formatDate(date, fieldName.includes('time'));
  }
  return String(value);
}

const formOptions: VbenFormProps = {
  showDefaultActions: false,
  commonConfig: { labelWidth: 100 },
  schema: [],
  wrapperClass: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
};

const [BasicForm, formApi] = useVbenForm(formOptions);

const gridOptions: VxeGridProps = {
  columns: [],
  height: props.height || 'auto',
  border: true,
  stripe: true,
  keepSource: true,
  columnConfig: { resizable: true, minWidth: 100 },
  toolbarConfig: {
    zoom: false,
    refresh: true,
    export: true,
    print: true,
    custom: true,
  },
  exportConfig: { download: true },
  pagerConfig: { enabled: true },
  proxyConfig: {
    autoLoad: false,
    sort: true,
    ajax: {
      query: async ({ page, sorts }, formValues) => {
        const reportInfo = reportData.value;
        if (!reportInfo || Object.keys(reportInfo).length === 0) {
          return { rows: [], total: 0 };
        }
        const formEntityList: any[] = [];
        const whereJsonArr = reportInfo.whereJson
          ? JSON.parse(reportInfo.whereJson)
          : [];
        whereJsonArr
          .filter((item: any) => item.type !== 'hidden')
          .forEach((item: any) => {
            let value = formValues?.[item.field];
            if (
              value &&
              item.operator === 'between' &&
              ['ADatePicker', 'ADateTimePicker'].includes(item.component)
            ) {
              const isDateOnly = (val: any) =>
                typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
              value = [
                isDateOnly(value[0]) ? `${value[0]} 00:00:00` : value[0],
                isDateOnly(value[1]) ? `${value[1]} 23:59:59` : value[1],
              ];
            }
            if (['in', 'not in'].includes(item.operator)) {
              value = JSON.stringify(value);
            } else if (
              value &&
              typeof value === 'object' &&
              !Array.isArray(value)
            ) {
              value = String(value);
            } else if (
              Array.isArray(value) &&
              !['between', 'not between'].includes(item.operator)
            ) {
              value = value.join(',');
            }
            formEntityList.push({ ...item, value });
          });

        const sqlOrderBy: Record<string, string> = {};
        defaultSort.value.forEach((item: any) => {
          sqlOrderBy[item.field] = item.order === 'desc' ? 'DESC' : 'ASC';
        });
        (sorts || []).forEach((item: any) => {
          const field = String(item.field).replace(/^([^_]*_[^_]*)_/, '$1.');
          sqlOrderBy[field] = item.order === 'desc' ? 'DESC' : 'ASC';
        });

        const res = await generateReportDataByPagerModel({
          id: reportInfo.id,
          formInfoSql: reportInfo,
          params: {
            query: {
              pageNum: page.currentPage,
              pageSize: page.pageSize,
              sqlOrderBy,
            },
            entity: formEntityList,
          },
        });
        const payload = res?.data ?? res;
        return {
          rows: payload?.rows ?? payload?.data ?? [],
          total: payload?.total ?? 0,
        };
      },
    },
  },
};

const gridEvents: VxeGridListeners = {
  sortChange: () => {
    void queryWithFormValues();
  },
};

const [BasicGrid, gridApi] = useVbenVxeGrid({ gridEvents, gridOptions });

function buildWhereSchema(reportInfo: Record<string, any>) {
  const items = reportInfo.whereJson ? JSON.parse(reportInfo.whereJson) : [];
  whereFields.value = items.filter(
    (item: any) =>
      !['app', 'company', 'dept', 'hidden', 'user'].includes(item.type),
  );
  return whereFields.value.map((item: any) => {
    let component: any = 'Input';
    const componentProps: Record<string, any> = {
      placeholder: item.placeholder || `请输入${item.label || ''}`,
      allowClear: true,
    };
    if (item.component === 'ADatePicker') {
      component = 'DatePicker';
      componentProps.format = 'YYYY-MM-DD';
      componentProps.valueFormat = 'YYYY-MM-DD';
    }
    if (item.component === 'ADateTimePicker') {
      component = 'DatePicker';
      componentProps.format = 'YYYY-MM-DD HH:mm:ss';
      componentProps.valueFormat = 'YYYY-MM-DD HH:mm:ss';
      componentProps.showTime = true;
    }
    if (['between', 'not between'].includes(item.operator)) {
      if (['ADatePicker', 'ADateTimePicker'].includes(item.component)) {
        component = 'RangePicker';
        componentProps.format = 'YYYY-MM-DD';
        componentProps.valueFormat = 'YYYY-MM-DD';
        componentProps.placeholder = ['开始时间', '结束时间'];
      } else {
        componentProps.placeholder = ['开始值', '结束值'];
      }
    }
    if (['in', 'not in'].includes(item.operator)) {
      component = 'Select';
      componentProps.mode = 'tags';
      componentProps.options = [];
    }
    return {
      fieldName: item.field,
      label: item.label || item.field,
      component,
      componentProps,
    };
  });
}

async function loadData(reportInfo?: null | Record<string, any>) {
  if (!reportInfo) return;
  loading.value = true;
  try {
    let info = { ...reportInfo };
    if (info.id) {
      const persistent = await getFormInfoSqlById({ id: info.id });
      if (persistent) info = { ...info, ...persistent };
    }
    reportData.value = info;

    const rawColumns = (await generateReportColumns(info)) || [];
    const map: Record<string, any> = {};
    dynamicColumns.value = rawColumns.map((item: any) => {
      const field = `${item.tableNameAlias}_${item.dataIndex}`;
      if (item.dataFormatterSetting) {
        map[field] =
          typeof item.dataFormatterSetting === 'string'
            ? JSON.parse(item.dataFormatterSetting)
            : item.dataFormatterSetting;
      }
      return {
        ...item,
        field,
        title: item.title || item.dataIndex,
        sortable: true,
        slots: { default: 'cell' },
      };
    });
    formatterMap.value = map;

    formApi.setState({ schema: buildWhereSchema(info) });
    gridApi.setGridOptions({ columns: dynamicColumns.value });
    defaultSort.value = info.orderJson ? JSON.parse(info.orderJson) : [];

    await queryWithFormValues();
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.reportInfo,
  (value) => {
    if (value) loadData(value);
  },
  { immediate: true, deep: true },
);

async function queryWithFormValues() {
  const values = whereFields.value.length > 0 ? await formApi.getValues() : {};
  await gridApi.query(values);
}

async function handleSearch() {
  await queryWithFormValues();
}

async function handleReset() {
  await formApi.reset();
  await queryWithFormValues();
}
</script>

<template>
  <div class="flex h-full w-full flex-col gap-2" v-loading="loading">
    <div v-if="whereFields.length > 0" class="flex flex-wrap items-end gap-2">
      <BasicForm class="min-w-0 flex-1" />
      <Space>
        <Button type="primary" @click="handleSearch">查询</Button>
        <Button @click="handleReset">重置</Button>
      </Space>
    </div>
    <div class="min-h-0 flex-1">
      <BasicGrid>
        <template #cell="{ row, column }">
          {{ formatCell(row, column) }}
        </template>
      </BasicGrid>
    </div>
  </div>
</template>
