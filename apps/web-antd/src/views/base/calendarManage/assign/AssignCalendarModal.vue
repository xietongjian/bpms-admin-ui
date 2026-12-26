<script lang="ts" setup>
import { computed, nextTick, ref, unref } from 'vue';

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

const emit = defineEmits<{
  success: [];
}>();

const isUpdate = ref(false);
const selectedType = ref<any>();
const selectedCalendar = ref<any>();
const calendarOptions = ref<any[]>([]);
const calendarTypeOptions = ref<any[]>([]);
const isSyncingCalendarYear = ref(false);
const currentOrg = ref<any>();

const yearOptions = computed(() => {
  const currentYear = new Date().getFullYear();
  return [currentYear, currentYear + 1, currentYear + 2].map((year) => ({
    label: String(year),
    value: String(year),
  }));
});

const getTitle = computed(() =>
  unref(isUpdate) ? '编辑分配备注' : '分配日历',
);

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    initModal();
  },
  onConfirm() {
    handleSubmit();
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {},
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: assignmentFormSchema,
  wrapperClass: 'grid-cols-1',
});

async function initModal() {
  const data = modalApi.getData<Record<string, any>>();
  if (!data) return;

  await formApi.resetForm();
  modalApi.setState({ confirmLoading: false });
  isUpdate.value = !!data?.isUpdate;
  currentOrg.value = data?.currentOrg || {};
  selectedType.value = undefined;
  selectedCalendar.value = undefined;
  calendarOptions.value = [];

  await bindDynamicProps();
  await loadTypeOptions();

  if (unref(isUpdate)) {
    selectedType.value = findCalendarTypeByCode(data.record?.typeCode);
    selectedCalendar.value = data.record;
    await formApi.setValues({
      ...data.record,
      orgId: data.record?.orgId,
      orgName: data.record?.orgName,
      yearId: data.record?.yearId,
      yearName: data.record?.yearName,
      year: String(data.record?.year || ''),
      typeCode: data.record?.typeCode,
    });
    await loadCalendarOptions();
    await formApi.updateSchema([
      { fieldName: 'year', componentProps: { disabled: true } },
      { fieldName: 'typeCode', componentProps: { disabled: true } },
      { fieldName: 'yearId', componentProps: { disabled: true } },
    ]);
    return;
  }

  const defaultYear = String(new Date().getFullYear());
  await formApi.setValues({
    orgId: unref(currentOrg)?.id,
    orgName: unref(currentOrg)?.name || unref(currentOrg)?.title,
    year: defaultYear,
  });

  if (calendarTypeOptions.value.length > 0) {
    selectedType.value = calendarTypeOptions.value[0].raw;
    await formApi.setValues({ typeCode: calendarTypeOptions.value[0].value });
    await loadCalendarOptions();
  }
}

async function bindDynamicProps() {
  await formApi.updateSchema([
    {
      fieldName: 'year',
      componentProps: {
        disabled: false,
        options: yearOptions.value,
        onChange: () => {
          if (unref(isSyncingCalendarYear)) {
            return;
          }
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
          const value = typeof e === 'string' ? e : e?.target?.value;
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
          if (calendar?.year) {
            const values = await formApi.getValues();
            if (values.year !== String(calendar.year)) {
              isSyncingCalendarYear.value = true;
              try {
                await formApi.setValues({ year: String(calendar.year) });
                await nextTick();
              } finally {
                isSyncingCalendarYear.value = false;
              }
            }
          }
        },
      },
    },
  ]);
}

async function loadTypeOptions() {
  const list = (await getCalendarTypeList()) || [];
  calendarTypeOptions.value = list.map((item: any) => ({
    label: item.name,
    value: item.type || item.code,
    raw: item,
  }));
  await formApi.updateSchema([
    {
      fieldName: 'typeCode',
      componentProps: {
        options: calendarTypeOptions.value,
      },
    },
  ]);
}

function findCalendarTypeByCode(typeCode?: string) {
  return unref(calendarTypeOptions).find((item: any) => item.value === typeCode)
    ?.raw;
}

function getYearIdOptions() {
  return calendarOptions.value.map((item: any) => ({
    label: `${item.name || item.yearName || '-'}（${item.year || '-'}）`,
    value: item.id,
    raw: item,
  }));
}

async function loadCalendarOptions(keyword = '') {
  const values = await formApi.getValues();
  const typeCode = selectedType.value?.type || values.typeCode;
  if (!typeCode) {
    calendarOptions.value = [];
    await formApi.updateSchema([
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
  await formApi.updateSchema([
    {
      fieldName: 'yearId',
      componentProps: {
        options: getYearIdOptions(),
      },
    },
  ]);
}

async function handleSubmit() {
  try {
    const { valid, values } = await formApi.validate();
    if (!valid) return;
    modalApi.setState({ confirmLoading: true });

    if (unref(isUpdate)) {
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
  <BasicModal class="w-[600px]" :title="getTitle">
    <BasicForm />
  </BasicModal>
</template>
