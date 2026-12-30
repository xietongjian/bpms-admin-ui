<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { updateDuedateById } from '#/api/flowoperation/processJob';

import { timerJobFormSchema } from './processJob.data';

const emit = defineEmits(['success', 'register']);
/*
  const [registerForm, { resetFields, setFieldsValue, validate }] = useForm({
    labelWidth: 100,
    schemas: timerJobFormSchema,
    showActionButtonGroup: false,
    baseColProps: { span: 24 },
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
    setFieldsValue({
      jobId: data.record.id,
      duedate: data.record.duedate,
      ...data.record,
    });
  });*/

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const data = modalApi.getData() as Record<string, any> | undefined;
      if (data) {
        const values: Record<string, any> = { ...data, jobId: data.id };
        // CMMN 案例定时任务后端 processName 为 null，补充兜底文案避免被误判为加载失败
        if (!values.processName && values.scopeType === 'cmmn') {
          values.processName = values.correlationId ? '案例定时任务' : '-';
        }
        formApi.setValues(values);
        modalApi.setState({ loading: false, confirmLoading: false });
      }
    }
  },
  onConfirm() {
    // await formApi.submitForm();
    handleSubmit();
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      // class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: timerJobFormSchema,
  wrapperClass: 'grid-cols-1',
});

async function handleSubmit() {
  try {
    modalApi.setState({ loading: true, confirmLoading: true });
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    if (!values.jobId) {
      message.error('任务不存在！');
      return;
    }
    const { success, msg } = await updateDuedateById(values);
    if (success) {
      message.success(msg);
      emit('success');
      modalApi.close();
    } else {
      message.error(msg);
    }
  } finally {
    modalApi.setState({ loading: false, confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[500px]">
    <BasicForm>
      <template #processName="{ modelValue }">
        {{ modelValue ?? '-' }}
      </template>
      <template #elementName="{ modelValue }">
        {{ modelValue ?? '-' }}
      </template>
    </BasicForm>
  </BasicModal>
</template>
