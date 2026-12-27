<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  batchSaveByModelPersonModelApply,
  getPersonModelApplyConfigByModelKey,
} from '#/api/flow/personModelApply';
import { getModelInfoPageList } from '#/api/flowable/bpmn/modelInfo';
import { getAllList } from '#/api/privilege/group';

import { formSchema } from './smartApproveConfig.data';

const emit = defineEmits<{ success: [] }>();

const isUpdate = ref(false);
const modelNameMap = ref<Record<string, string>>({});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: formSchema,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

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
    await loadOptions();
    if (data?.record?.modelKey) {
      await formApi.setValues({
        modelKey: data.record.modelKey,
        similarity: data.record.similarity ?? 8,
      });
      await loadConfig(data.record.modelKey);
    }
    modalApi.setState({
      title: isUpdate.value ? '编辑智能审批配置' : '新增智能审批配置',
    });
  },
});

async function loadOptions() {
  const [modelRes, groups] = await Promise.all([
    getModelInfoPageList({
      entity: {},
      query: { pageNum: 1, pageSize: 1000 },
    }).catch(() => null),
    getAllList().catch(() => []),
  ]);

  const rows: any[] =
    modelRes?.rows || modelRes?.data?.rows || modelRes?.records || [];
  modelNameMap.value = Object.fromEntries(
    rows.map((item: any) => [item.modelKey, item.name]),
  );

  await formApi.updateSchema([
    {
      componentProps: {
        allowClear: true,
        onChange: (value: string) => {
          loadConfig(value);
        },
        options: rows.map((item: any) => ({
          label: item.name,
          value: item.modelKey,
        })),
        placeholder: '请选择流程模板',
        showSearch: true,
      },
      fieldName: 'modelKey',
    },
    {
      componentProps: {
        allowClear: true,
        mode: 'multiple',
        options: (groups || []).map((item: any) => ({
          label: item.name,
          value: item.id,
        })),
        placeholder: '请选择权限组（可多选）',
      },
      fieldName: 'groupSn',
    },
  ]);
}

async function loadConfig(modelKey: string) {
  if (!modelKey) {
    await formApi.setValues({ groupSn: [], userNo: [] });
    return;
  }
  const data: any = await getPersonModelApplyConfigByModelKey(modelKey).catch(
    () => null,
  );
  await formApi.setValues({
    groupSn: (data?.groups || []).map((group: any) => group.id),
    similarity: data?.similarity ?? 8,
    // 对齐旧项目 PersonalSelector 回显：同时提供 { code, name } 与 labelInValue 所需的 { value, label }
    userNo: (data?.persons || []).map((person: any) => ({
      code: person.code,
      name: person.name,
      value: person.code,
      label: person.name,
    })),
  });
}

async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  const values = (await formApi.getValues()) as Record<string, any>;
  const persons: any[] = Array.isArray(values.userNo) ? values.userNo : [];
  const groupIds: string[] = Array.isArray(values.groupSn)
    ? values.groupSn
    : [];
  if (persons.length === 0 && groupIds.length === 0) {
    message.error('请至少配置一个人员或权限组');
    return;
  }

  modalApi.setState({ confirmLoading: true });
  try {
    const result = await batchSaveByModelPersonModelApply({
      groups: groupIds.map((id) => ({ groupId: id })),
      modelId: values.modelKey,
      modelKey: values.modelKey,
      modelName: modelNameMap.value[values.modelKey] || values.modelKey,
      persons: persons.map((person: any) => ({
        realName: person.name,
        userNo: person.code,
      })),
      similarity: values.similarity,
    });
    if (result?.success === false) {
      message.error(result?.msg || '保存失败');
    } else {
      message.success('保存成功');
      modalApi.close();
      emit('success');
    }
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[700px]">
    <BasicForm />
  </BasicModal>
</template>
