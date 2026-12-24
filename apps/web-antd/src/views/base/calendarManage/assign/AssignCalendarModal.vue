<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  getAvailableCalendarList,
  getCalendarTypeList,
  saveCalendarYearOrg,
  updateCalendarYearOrgRemark,
} from '#/api/base/calendarManage/calendarAssign.api';

import { assignmentFormSchema } from './calendarAssign.data';

const emit = defineEmits<{ success: [] }>();

const isUpdate = ref(false);
const selectedType = ref<any>();
const selectedCalendar = ref<any>();
const calendarOptions = ref<any[]>([]);
const calendarTypeOptions = ref<any[]>([]);
const isSyncingCalendarYear = ref(false);
const currentOrg = ref<any>({});

const yearOptions = computed(() => {
  const currentYear = new Date().getFullYear();
  return [currentYear, currentYear + 1, currentYear + 2].map((year) => ({
    label: String(year),
    value: String(year),
  }));
});

const getTitle = computed(() => (isUpdate.value ? '编辑分配备注' : '分配日历'));

const [BasicForm, formApi] = useVbenForm({
  commonConfig: { labelWidth: 100 },
  showDefaultActions: false,
  schema: assignmentFormSchema,
  wrapperClass: 'grid-cols-1',
});

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = (modalApi.getData() || {}) as Recordable<any>;
    await formApi.reset();
    isUpdate.value = !!data.isUpdate;
    currentOrg.value = data.currentOrg || {};
    selectedType.value = undefined;
    selectedCalendar.value = undefined;
    calendarOptions.value = [];
    modalApi.setState({ title: getTitle.value, confirmLoading: false });

    bindDynamicProps();
    await loadTypeOptions();

    if (isUpdate.value) {
      const record = data.record || {};
      selectedType.value = findCalendarTypeByCode(record.typeCode);
      selectedCalendar.value = record;
      await formApi.setValues({ ...record, year: String(record.year || '') });
      await loadCalendarOptions();
      formApi.updateSchema([
        { fieldName: 'year', componentProps: { disabled: true } },
        { fieldName: 'typeCode', componentProps: { disabled: true } },
        {
          fieldName: 'yearId',
          componentProps: {
            disabled: true,
            options: [{ label: record.yearName, value: record.yearId }],
          },
        },
      ]);
      return;
    }

    await formApi.setValues({
      orgId: currentOrg.value.id,
      orgName: currentOrg.value.name || currentOrg.value.title,
      year: String(new Date().getFullYear()),
    });
    if (calendarTypeOptions.value.length > 0) {
      selectedType.value = calendarTypeOptions.value[0].raw;
      await formApi.setValues({ typeCode: calendarTypeOptions.value[0].value });
      await loadCalendarOptions();
    }
  },
  onConfirm() {
    handleSubmit();
  },
});

function bindDynamicProps() {
  formApi.updateSchema([
    {
      fieldName: 'year',
      componentProps: {
        disabled: false,
        options: yearOptions.value,
        onChange: () => {
          if (isSyncingCalendarYear.value) return;
          selectedCalendar.value = undefined;
          formApi.setFieldValue('yearId', undefined);
          loadCalendarOptions();
        },
      },
    },
    {
      fieldName: 'typeCode',
      componentProps: {
        disabled: false,
        options: [],
        onChange: (e: any) => {
          const value = e?.target?.value ?? e;
          selectedType.value = findCalendarTypeByCode(value);
          selectedCalendar.value = undefined;
          formApi.setFieldValue('yearId', undefined);
          loadCalendarOptions();
        },
      },
    },
    {
      fieldName: 'yearId',
      componentProps: {
        disabled: false,
        showSearch: true,
        filterOption: false,
        placeholder: '请选择可分配日历',
        options: [],
        onSearch: (keyword: string) => loadCalendarOptions(keyword),
        onChange: async (value: string, option: any) => {
          const calendar =
            option?.raw ||
            calendarOptions.value.find((item: any) => item.id === value);
          selectedCalendar.value = calendar;
          const values = await formApi.getValues();
          if (calendar?.year && values.year !== String(calendar.year)) {
            isSyncingCalendarYear.value = true;
            try {
              await formApi.setFieldValue('year', String(calendar.year));
            } finally {
              isSyncingCalendarYear.value = false;
            }
          }
        },
      },
    },
  ]);
}

async function loadTypeOptions() {
  const list = (await getCalendarTypeList('')) || [];
  calendarTypeOptions.value = list.map((item: any) => ({
    label: item.name,
    value: item.type,
    raw: item,
  }));
  formApi.updateSchema([
    {
      fieldName: 'typeCode',
      componentProps: { options: calendarTypeOptions.value },
    },
  ]);
}

function findCalendarTypeByCode(typeCode?: string) {
  return calendarTypeOptions.value.find((item) => item.value === typeCode)?.raw;
}

async function loadCalendarOptions(keyword = '') {
  const values = await formApi.getValues();
  const typeCode = selectedType.value?.type || values.typeCode;
  if (!typeCode) {
    calendarOptions.value = [];
    formApi.updateSchema([
      { fieldName: 'yearId', componentProps: { options: [] } },
    ]);
    return;
  }
  const res = await getAvailableCalendarList({
    year: values.year,
    typeCode,
    keyword,
  });
  const list = Array.isArray(res) ? res : res?.rows || [];
  calendarOptions.value = list;
  formApi.updateSchema([
    {
      fieldName: 'yearId',
      componentProps: {
        options: list.map((item: any) => ({
          label: `${item.name || item.yearName || '-'}（${item.year || '-'}）`,
          value: item.id,
          raw: item,
        })),
      },
    },
  ]);
}

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) return;
  modalApi.setState({ confirmLoading: true });
  try {
    const values = await formApi.getValues();
    if (isUpdate.value) {
      await updateCalendarYearOrgRemark({
        yearId: values.yearId,
        year: values.year,
        yearName: values.yearName,
        orgId: values.orgId,
        orgName: values.orgName,
        remark: values.remark,
      });
    } else {
      const calendar = selectedCalendar.value;
      await saveCalendarYearOrg({
        yearId: values.yearId,
        year: calendar?.year || values.year,
        yearName: calendar?.name || calendar?.yearName,
        orgId: values.orgId,
        orgName: values.orgName,
        remark: values.remark,
      });
    }
    modalApi.close();
    emit('success');
    message.success('保存成功');
  } catch (error: any) {
    message.error(error?.message || '保存失败');
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[600px]">
    <BasicForm />
  </BasicModal>
</template>
