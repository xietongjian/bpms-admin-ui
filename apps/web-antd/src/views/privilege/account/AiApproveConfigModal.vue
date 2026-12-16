<script lang="ts" setup>
import { computed, ref } from 'vue';
import { message } from 'ant-design-vue';
import { useVbenModal } from '@vben/common-ui';
import type { VbenFormProps } from '@vben/common-ui';
import { useVbenForm } from '#/adapter/form';

import {
  getPersonModelApplyByUserNo,
  getPersonModelApplyByGroupSn,
  batchSaveByUser,
  batchSaveByGroup,
} from '#/api/flowauth/aiApprove';

defineOptions({ name: 'AiApproveConfigModal' });

const emit = defineEmits(['success']);

const type = ref<'user' | 'group'>('user');
const idValue = ref('');

const formOptions: VbenFormProps = {
  commonConfig: { labelWidth: 120 },
  showCollapseButton: false,
  schema: [
    {
      fieldName: 'models',
      label: '流程模板',
      component: 'ModelInfoSelector',
      componentProps: {
        multiple: true,
        title: '选择流程模板',
      },
    },
    {
      fieldName: 'similarity',
      label: '相似度',
      component: 'InputNumber',
      defaultValue: 8,
      required: true,
      componentProps: {
        min: 1,
        max: 10,
        precision: 0,
        style: { width: '100%' },
      },
      help: '数值越大匹配越严格（1-10）',
    },
  ],
};

const [BasicForm, formApi] = useVbenForm({
  ...formOptions,
  layout: 'vertical',
});

const title = computed(() => '智能审批配置');

const [BasicModal, modalApi] = useVbenModal({
  width: 800,
  onOpenChange: async (isOpen) => {
    if (!isOpen) return;
    const data = modalApi.getData<Record<string, any>>() || {};
    type.value = data.type || 'user';
    idValue.value = data.idValue || '';
    formApi.resetForm();
    try {
      const list =
        type.value === 'user'
          ? await getPersonModelApplyByUserNo(idValue.value)
          : await getPersonModelApplyByGroupSn(idValue.value);
      const models = (list || []).map((item) => ({
        id: item.modelId,
        modelKey: item.modelKey,
        name: item.modelName,
      }));
      const similarity =
        list && list.length > 0 && list[0].similarity != null ? list[0].similarity : 8;
      await formApi.setValues({ models, similarity });
    } catch (e) {
      console.error(e);
    }
  },
  onConfirm: async () => {
    try {
      const values = await formApi.validateAndSubmitForm();
      if (!values) return;
      const templates = (values.models || []).map((item: any) => ({
        modelId: item.id,
        modelKey: item.modelKey,
        modelName: item.name,
      }));
      const params: any = {
        similarity: values.similarity,
        templates,
      };
      if (type.value === 'user') {
        params.userNo = idValue.value;
        await batchSaveByUser(params);
      } else {
        params.groupSn = idValue.value;
        await batchSaveByGroup(params);
      }
      message.success('保存成功');
      modalApi.close();
      emit('success');
    } catch (e) {
      console.error(e);
    }
  },
});
</script>

<template>
  <BasicModal :title="title">
    <BasicForm />
  </BasicModal>
</template>
