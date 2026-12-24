<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  initYearDays,
  updateYearCalendar,
} from '#/api/base/calendarManage/calendarMaintain.api';

import { calendarFormSchema } from './calendarMaintain.data';

const emit = defineEmits<{ success: [] }>();

const isUpdate = ref(false);
const currentType = ref<any>({});
const title = computed(() => (isUpdate.value ? '编辑日历' : '新增日历'));

const [BasicForm, formApi] = useVbenForm({
  commonConfig: { labelWidth: 90 },
  showDefaultActions: false,
  schema: calendarFormSchema,
  wrapperClass: 'grid-cols-1',
});

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = (modalApi.getData() || {}) as Recordable<any>;
    isUpdate.value = !!data.isUpdate;
    currentType.value = data.currentType || {};
    const record = data.record || {};
    await formApi.reset();
    formApi.updateSchema([
      {
        fieldName: 'year',
        componentProps: {
          disabled: isUpdate.value,
          min: 2000,
          max: 2100,
          style: { width: '100%' },
        },
      },
    ]);
    await formApi.setValues({
      year: new Date().getFullYear(),
      sort: 1,
      status: 1,
      ...record,
      typeId: record.typeId || currentType.value.id,
      typeName: record.typeName || currentType.value.name,
    });
    modalApi.setState({ title: title.value, confirmLoading: false });
  },
  onConfirm() {
    handleSubmit();
  },
});

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) return;
  modalApi.setState({ confirmLoading: true });
  try {
    const values = await formApi.getValues();
    const params = {
      ...values,
      typeCode: currentType.value.type || values.type,
    };
    Reflect.deleteProperty(params, 'typeId');
    Reflect.deleteProperty(params, 'typeName');
    await (isUpdate.value ? updateYearCalendar(params) : initYearDays(params));
    message.success('保存成功');
    modalApi.close();
    emit('success');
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
