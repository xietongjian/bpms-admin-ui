<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { onMounted, ref } from 'vue';

import { ColPage } from '@vben/common-ui';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import {
  deleteCalendarYear,
  getCalendarTypePage,
  getCalendarYearPage,
} from '#/api/base/calendarManage/calendarMaintain.api';

import { calendarColumns, searchFormSchema } from './calendarMaintain.data';
import CalendarModal from './CalendarModal.vue';
import CalendarYearModal from './CalendarYearModal.vue';

const typeLoading = ref(false);
const calendarTypes = ref<any[]>([]);
const selectedType = ref<any>();
const calendarYearModalRef = ref();
const calendarModalRef = ref();

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 80 },
  schema: searchFormSchema,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
};

const gridOptions: VxeGridProps = {
  columns: calendarColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getCalendarYearPage({
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          typeCode: selectedType.value?.type,
          ...formValues,
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

async function fetchCalendarTypes() {
  typeLoading.value = true;
  try {
    const res = await getCalendarTypePage({ pageNum: 1, pageSize: 999 });
    calendarTypes.value = res?.rows || [];
    selectedType.value = calendarTypes.value[0];
    await tableApi.reload();
  } finally {
    typeLoading.value = false;
  }
}

async function handleTypeSelect(item: any) {
  selectedType.value = item;
  await tableApi.reload();
}

function handleCreate() {
  calendarYearModalRef.value.setData({
    isUpdate: false,
    currentType: selectedType.value,
  });
  calendarYearModalRef.value.open();
}

function handleEdit(record: any) {
  calendarYearModalRef.value.setData({
    isUpdate: true,
    record,
    currentType: selectedType.value,
  });
  calendarYearModalRef.value.open();
}

function handleRule(record: any) {
  calendarModalRef.value.setData({ record });
  calendarModalRef.value.open();
}

function getDeleteConfirmTitle(record: any) {
  const names = Array.isArray(record.orgNames)
    ? record.orgNames.filter(Boolean)
    : [];
  return names.length > 0
    ? `该日历已被【${names.join('、')}】使用，确认删除吗？`
    : '是否确认删除该日历？';
}

async function handleDelete(record: any) {
  await deleteCalendarYear(record.id);
  message.success('删除成功');
  await tableApi.reload();
}

function createActions(row: any) {
  return [
    {
      tooltip: '编辑',
      icon: 'clarity:note-edit-line',
      onClick: handleEdit.bind(null, row),
    },
    {
      tooltip: '设置规则',
      icon: 'ant-design:calendar-outlined',
      onClick: handleRule.bind(null, row),
    },
    {
      tooltip: '删除',
      icon: 'ant-design:delete-outlined',
      danger: true,
      popConfirm: {
        title: getDeleteConfirmTitle(row),
        confirm: handleDelete.bind(null, row),
      },
    },
  ];
}

function handleSuccess() {
  tableApi.reload();
}

onMounted(fetchCalendarTypes);
</script>

<template>
  <ColPage :left-width="20" auto-content-height content-class="h-full">
    <template #left>
      <div class="h-full bg-card p-3">
        <div class="mb-2 h-8 font-semibold leading-8">日历类型</div>
        <div v-if="typeLoading" class="py-4 text-center text-gray-400">
          加载中...
        </div>
        <div
          v-for="item in calendarTypes"
          :key="item.id"
          class="mb-2 flex min-h-[40px] cursor-pointer items-center justify-between rounded border border-transparent px-3 transition-all"
          :class="{
            'border-blue-300 bg-blue-50 text-blue-500':
              selectedType?.id === item.id,
          }"
          @click="handleTypeSelect(item)"
        >
          <span>{{ item.name }}</span>
          <span class="text-xs text-gray-400">{{ item.type }}</span>
        </div>
      </div>
    </template>
    <div class="h-full bg-card">
      <BasicTable table-title="日历维护">
        <template #toolbar-tools>
          <Button
            type="primary"
            :disabled="!selectedType"
            @click="handleCreate"
          >
            新增日历
          </Button>
        </template>
        <template #status="{ row }">
          <Tag :color="Number(row.status) === 1 ? 'green' : 'red'">
            {{ Number(row.status) === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template #orgNames="{ row }">
          {{
            Array.isArray(row.orgNames) && row.orgNames.length > 0
              ? row.orgNames.join('、')
              : '-'
          }}
        </template>
        <template #action="{ row }">
          <VbenTableAction align="center" :actions="createActions(row)" />
        </template>
      </BasicTable>
    </div>
  </ColPage>
  <CalendarYearModal ref="calendarYearModalRef" @success="handleSuccess" />
  <CalendarModal ref="calendarModalRef" @success="handleSuccess" />
</template>
