<script lang="ts" setup>
import { computed, ref, unref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { checkEntityExist, saveOrUpdate } from '#/api/bpm/businessflow';

import { formSchemaBusiness } from './framework.data';

const emit = defineEmits(['success']);

const isUpdate = ref(true);
const frameworkId = ref('');

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 100,
  },
  schema: formSchemaBusiness,
  showDefaultActions: false,
});

const getBaseDynamicRules = (params: any) => {
  return [
    {
      trigger: 'blur',
      validator: (_, value) => {
        if (value) {
          return checkEntityExist({
            id: params.id,
            field: params.field,
            fieldValue: value,
            fieldName: params.fieldName,
          })
            .then((res) => {
              if (res) {
                return;
              } else {
                throw params.fieldName + '已存在，请修改！';
              }
            })
            .catch((error) => {
              return Promise.reject(error);
            });
        } else {
          return Promise.resolve();
        }
      },
    },
  ] as Rule[];
};

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  onCancel() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData<Record<string, any>>();
      if (values) {
        formApi.resetForm();
        modalApi.setState({ loading: false, confirmLoading: false });

        const formData = values;
        await formApi.updateSchema([
          {
            field: 'name',
            dynamicRules: () => {
              return [
                {
                  required: true,
                  whitespace: true,
                  message: '名称不能为空！',
                },
                {
                  max: 64,
                  message: '字符长度不能大于64！',
                },
                /* ...getBaseDynamicRules({
                    id: (unref(isUpdate) && formData && formData.id) || '',
                    field: 'name',
                    fieldValue: '',
                    fieldName: '名称',
                  }),*/
              ];
            },
          },
        ]);
        if (unref(isUpdate)) {
          frameworkId.value = values.frameworkId;
          formApi.setValues(values);
        } else {
          frameworkId.value = values.frameworkId;
        }
        modalApi.setState({ loading: false, confirmLoading: false });
      }
    }
  },
  onConfirm() {
    // await baseFormApi.submitForm();
    handleSubmit();
  },
});

const getTitle = computed(() => (unref(isUpdate) ? '修改模型' : '流程建模'));

async function handleSubmit() {
  try {
    modalApi.setState({ loading: true, confirmLoading: true });

    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    values.frameworkId = frameworkId.value;
    const { success, msg } = await saveOrUpdate(values);
    if (success) {
      emit('success');
      message.success(msg);
      modalApi.close();
    } else {
      message.error(msg);
    }
  } finally {
    modalApi.setState({ loading: false, confirmLoading: false });
  }
}
/* export default defineComponent({
    name: 'Businessflow',
    components: { BasicModal, BasicForm },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      return { registerBusinessModal, registerForm, getTitle, handleSubmit };
    },
  });*/

defineExpose(modalApi);
</script>
<template>
  <BasicModal v-bind="$attrs" :title="getTitle" @ok="handleSubmit">
    <BasicForm />
  </BasicModal>
</template>
