<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { QuestionCircleOutlined } from '@ant-design/icons-vue';
import { useClipboard } from '@vueuse/core';
import {
  Alert,
  Button,
  message,
  Popconfirm,
  Popover,
  Space,
  TypographyLink,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  getAppDetail,
  refreshCallbackSecretKey,
  saveOrUpdate,
} from '#/api/base/app';
import { CodeEditor, MODE } from '#/components/CodeEditor';
import { PerEnum } from '#/enums/perEnum';

defineOptions({ name: 'CallbackConfigModal' });

const emit = defineEmits(['success']);

const { copy } = useClipboard({ legacy: true });

const currentId = ref('');
const secretKey = ref('');

const callbackRequestExample = ref(`{
  params: {
    // 回调类型（PROCESS：流程回调, FORM：表单回调）
    callBackType: 'PROCESS|FORM',
    // 业务单据ID
    businessKey: 'd1a14329***152892a00963',
    // 流程实例ID
    processInstanceId: '3c0005b6***e2660604055d',
    // 流程定义ID
    processDefinitionId: 'it_gzbx_***68:13:61bdda42***2fb9abffc1c2',
    // 流程状态（draft/applying/back/zz/end）
    processStatus: 'applying',
    // 流程模板标识
    modelKey: 'it_gzbx_***68',
    // 表单数据，callBackType=FORM 时可回传 JSON 字符串
    formData: '{"userId": "f6d6", "birthday":"2020-12-12"}',
    // 接口名，三方系统可据此做业务处理
    interfaceName: 'updateUserInfo'
  }
}`);

const formOptions: VbenFormProps = {
  commonConfig: { labelWidth: 150 },
  showCollapseButton: false,
  showDefaultActions: false,
  schema: [
    {
      fieldName: 'id',
      label: 'ID',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'sn',
      label: '应用标识',
      component: 'Input',
      componentProps: { readonly: true },
    },
    {
      fieldName: 'name',
      label: '名称',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'callbackUrl',
      label: '回调地址',
      component: 'Input',
      help: '流程状态变更时回调该地址（最多100字符）',
      componentProps: {
        placeholder: '请输入回调地址（http/https）',
        maxlength: 100,
      },
    },
    {
      fieldName: 'callbackSecretKey',
      label: '密钥',
      component: 'Textarea',
      componentProps: {
        readonly: true,
        rows: 3,
      },
    },
  ],
};

const [BasicForm, formApi] = useVbenForm(formOptions);

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    void (async () => {
      const data = modalApi.getData() || {};
      const record = data.record || {};
      currentId.value = record.id || '';
      let callbackSecretKey = record.callbackSecretKey || '';
      if (currentId.value) {
        try {
          const info = await getAppDetail(currentId.value);
          callbackSecretKey = info?.callbackSecretKey ?? callbackSecretKey;
        } catch (error) {
          console.error(error);
        }
      }
      secretKey.value = callbackSecretKey;
      formApi.resetForm();
      formApi.setValues({ ...record, callbackSecretKey });
    })();
  },
  onConfirm: async () => {
    try {
      modalApi.setState({ confirmLoading: true });
      const values = (await formApi.validateAndSubmitForm()) as Recordable<any>;
      if (!values) return;
      if (values.callbackUrl && !secretKey.value) {
        message.warning('配置了回调地址，必需生成密钥！');
        return;
      }
      const { success, msg } = await saveOrUpdate({
        id: values.id,
        name: values.name,
        sn: values.sn,
        callbackUrl: values.callbackUrl,
      });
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
  },
});

async function refreshSecretKey() {
  if (!currentId.value) return;
  const result: any = await refreshCallbackSecretKey(currentId.value);
  // 兼容后端直接返回字符串或返回 { data/secretKey/callbackSecretKey } 对象，避免 [object Object] 写入文本框
  const key =
    typeof result === 'string'
      ? result
      : (result?.data ?? result?.callbackSecretKey ?? result?.secretKey ?? '');
  if (typeof key !== 'string' || !key) {
    message.error('生成密钥失败');
    return;
  }
  message.success('操作成功');
  secretKey.value = key;
  formApi.setFieldValue('callbackSecretKey', key);
}

async function handleCopy() {
  if (!secretKey.value) {
    message.warning('请重新获取密钥！');
    return;
  }
  await copy(secretKey.value);
  message.success('已复制');
}

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[700px]">
    <Alert
      closable
      class="mb-5"
      type="info"
      message="流程在执行过程中，会向业务系统提供的 callbackUrl 回传以下报文，需通过以下密钥进行AES解密才可获得"
    >
      <template #description>
        <Popover title="回调报文示例" placement="right">
          <template #content>
            <div class="w-[600px]">
              <CodeEditor
                v-model="callbackRequestExample"
                readonly
                :auto-format="false"
                :mode="MODE.JSON"
                height="300px"
              />
            </div>
          </template>
          <TypographyLink href="javascript:void(0)">
            查看成功回调示例
          </TypographyLink>
        </Popover>
      </template>
    </Alert>
    <BasicForm />
    <div class="mt-2 pl-[150px]">
      <Space>
        <Button
          v-access:code="`App:${PerEnum.UPDATE}`"
          v-if="!secretKey"
          @click="refreshSecretKey"
        >
          生成密钥
        </Button>
        <Popconfirm
          v-else
          title="重新生成秘钥会导致业务端解密失败，确定要重新生成吗？"
          @confirm="refreshSecretKey"
          :ok-button-props="{ danger: true }"
        >
          <template #icon>
            <QuestionCircleOutlined style="color: red" />
          </template>
          <Button v-access:code="`App:${PerEnum.UPDATE}`">更新密钥</Button>
        </Popconfirm>
        <Button type="primary" @click="handleCopy">复制</Button>
      </Space>
    </div>
  </BasicModal>
</template>
