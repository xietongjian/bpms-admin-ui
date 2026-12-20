<!--
  Excel 导入组件（迁自旧版 app-ui-admin/components/Excel/ImportExcel）

  旧版基于 SheetJS(xlsx)，新版以项目内已有的 exceljs 实现同等能力：
  第一行作为表头，按表头把每行数据映射为对象，回调 excelDataList:
  [{ header: string[], results: Record<string, any>[], meta: { sheetName } }]
-->
<script lang="ts" setup>
import type { ExcelData } from './typing';

import { ref, unref } from 'vue';

import ExcelJS from 'exceljs';

const props = defineProps<{
  dateFormat?: string;
}>();

const emit = defineEmits<{
  error: [];
  success: [ExcelData[]];
}>();

const inputRef = ref<HTMLInputElement | null>(null);

function handleUpload() {
  unref(inputRef)?.click();
}

function normalizeCell(value: any): any {
  if (value === null || value === undefined) {
    return '';
  }
  if (value instanceof Date) {
    return props.dateFormat ? formatDate(value, props.dateFormat) : value;
  }
  if (typeof value === 'object') {
    if (Array.isArray(value.richText)) {
      return value.richText.map((i: any) => i.text).join('');
    }
    if (value.text !== undefined) {
      return value.text;
    }
    if (value.result !== undefined) {
      return value.result;
    }
    if (value.hyperlink) {
      return value.text || value.hyperlink;
    }
    return String(value);
  }
  return value;
}

/**
 * 按旧版 dateFormat 的常用占位符（YYYY-MM-DD HH:mm:ss）格式化日期
 */
function formatDate(date: Date, format: string): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return format
    .replace('YYYY', String(date.getFullYear()))
    .replace('MM', pad(date.getMonth() + 1))
    .replace('DD', pad(date.getDate()))
    .replace('HH', pad(date.getHours()))
    .replace('mm', pad(date.getMinutes()))
    .replace('ss', pad(date.getSeconds()));
}

async function parseWorkbook(rawFile: File): Promise<ExcelData[]> {
  const buffer = await rawFile.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const excelData: ExcelData[] = [];
  workbook.eachSheet((worksheet) => {
    const header: string[] = [];
    const results: Record<string, any>[] = [];
    worksheet.eachRow((row, rowNumber) => {
      const values = (row.values as any[])
        .slice(1)
        .map((cell) => normalizeCell(cell));
      if (rowNumber === 1) {
        values.forEach((value, index) => {
          header.push(value === '' ? `UNKNOWN ${index}` : String(value).trim());
        });
        return;
      }
      if (values.every((v) => v === '' || v === null || v === undefined)) {
        return;
      }
      const record: Record<string, any> = {};
      values.forEach((value, index) => {
        record[header[index] ?? `UNKNOWN ${index}`] = value;
      });
      results.push(record);
    });
    excelData.push({
      header,
      results,
      meta: { sheetName: worksheet.name },
    });
  });
  return excelData;
}

async function handleInputChange(e: Event) {
  const target = e.target as HTMLInputElement;
  const rawFile = target?.files?.[0];
  target.value = '';
  if (!rawFile) {
    return;
  }
  try {
    const excelData = await parseWorkbook(rawFile);
    emit('success', excelData);
  } catch (error) {
    console.error('解析 Excel 失败：', error);
    emit('error');
  }
}
</script>

<template>
  <span class="inline-block" @click="handleUpload">
    <input
      ref="inputRef"
      type="file"
      accept=".xlsx, .xls"
      class="hidden"
      @change="handleInputChange"
    />
    <slot></slot>
  </span>
</template>
