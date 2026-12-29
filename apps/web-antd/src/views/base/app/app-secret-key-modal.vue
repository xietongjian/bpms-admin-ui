<script lang="ts" setup>
import { ref, unref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { QuestionMarkCircleOutline } from '@vben/icons';

import { useClipboard } from '@vueuse/core';
import { Alert, Button, message, Popconfirm, Space } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getAppDetail, refreshSecretKey } from '#/api/base/app';
import { PerEnum } from '#/enums/perEnum';

import { secretKeyFormSchema } from './app.data';

const emit = defineEmits<{
  onSuccess: [];
}>();

const { copy, text } = useClipboard({ legacy: true });

// 用于判断用户是否操作过数据
const dataChanged = ref(false);

const secretKeyIsNull = ref(true);

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  showConfirmButton: false,
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      void (async () => {
        dataChanged.value = false;
        const values = modalApi.getData<Record<string, any>>();
        if (values) {
          let secretKey = values.secretKey;
          if (values.id) {
            try {
              const info = await getAppDetail(values.id);
              secretKey = info?.secretKey ?? secretKey;
            } catch (error) {
              console.error(error);
            }
          }
          secretKeyIsNull.value = !secretKey;
          baseFormApi.setValues({ ...values, secretKey });
          modalApi.setState({ loading: false, confirmLoading: false });
        }
      })();
    } else {
      if (unref(dataChanged)) {
        emit('onSuccess');
      }
    }
  },
});

const [BaseForm, baseFormApi] = useVbenForm({
  // 所有表单项共用，可单独在表单内覆盖
  commonConfig: {
    // 所有表单项
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 150,
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: secretKeyFormSchema,
  wrapperClass: 'grid-cols-1',
});

async function refreshSecretKeyHandle() {
  try {
    const values = await baseFormApi.getValues();
    modalApi.setState({ loading: true });

    const { data, msg, success } = await refreshSecretKey(values.id);
    if (success) {
      message.success(msg);
      await baseFormApi.setValues({ ...values, secretKey: data });
      secretKeyIsNull.value = false;
      dataChanged.value = true;
    } else {
      message.error(msg);
    }
  } finally {
    modalApi.setState({ loading: false });
  }
}

async function handleCopy() {
  const values = await baseFormApi.getValues();
  if (!values.secretKey) {
    message.warning('请重新获取密钥！');
    return;
  }
  await copy(values.secretKey);
  message.success('已复制到剪切板！');
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[700px]">
    <Alert
      closable
      class="mb-5"
      message="用于第三方系统调用流程相关的接口获取token的密钥"
    />
    <BaseForm>
      <template #sn="{ modelValue }">
        {{ modelValue }}
      </template>

      <template #ctrl>
        <div class="">
          <Space class="mt-2">
            <Button
              v-access:code="`App:${PerEnum.UPDATE}`"
              v-if="secretKeyIsNull"
              @click="refreshSecretKeyHandle()"
            >
              生成密钥
            </Button>
            <Popconfirm
              v-else
              title="确定要重新生成秘钥吗？"
              @confirm="refreshSecretKeyHandle()"
              :ok-button-props="{ danger: true }"
            >
              <template #icon>
                <QuestionMarkCircleOutline class="text-red-500 size-6" />
              </template>
              <Button v-access:code="`App:${PerEnum.UPDATE}`" danger>
                更新密钥
              </Button>
            </Popconfirm>

            <Button type="primary" @click="handleCopy()"> 复制</Button>
          </Space>
        </div>
      </template>
    </BaseForm>
  </BasicModal>
</template>
