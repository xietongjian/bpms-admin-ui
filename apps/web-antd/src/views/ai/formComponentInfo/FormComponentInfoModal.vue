<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { saveOrUpdateFormComponentInfo } from '#/api/ai/formComponentInfo';

import { formSchema } from './formComponentInfo.data';

const emit = defineEmits<{ success: [] }>();

const isUpdate = ref(false);

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  onConfirm() {
    handleSubmit();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as
      | undefined
      | { isUpdate?: boolean; record?: Record<string, any> };
    isUpdate.value = Boolean(data?.isUpdate);
    await formApi.resetForm();
    if (data?.record) {
      await formApi.setValues({ ...data.record });
    }
    modalApi.setState({
      confirmLoading: false,
      loading: false,
      title: isUpdate.value ? '编辑表单组件' : '新增表单组件',
    });
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: formSchema,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

async function handleSubmit() {
  try {
    modalApi.setState({ confirmLoading: true });
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    const { msg, success } = await saveOrUpdateFormComponentInfo(values);
    if (success) {
      message.success(msg);
      modalApi.close();
      emit('success');
    } else {
      message.error(msg);
    }
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[800px]">
    <BasicForm />
  </BasicModal>
</template>
