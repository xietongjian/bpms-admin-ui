<template>
  <BasicModal class="w-[520px]" title="重置密码">
    <Alert
      message="密码重置成功"
      description="请记录新密码，关闭后将无法再次查看。"
      show-icon
      type="warning"
    />
    <div class="mt-4 flex items-center gap-2">
      <span class="shrink-0">新密码：</span>
      <Input v-model:value="newPassword" readonly />
      <Button type="primary" @click="handleCopy">复制</Button>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Alert, Button, Input, message } from 'ant-design-vue';

const newPassword = ref('');

const [BasicModal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      newPassword.value = '';
      return;
    }
    const data = modalApi.getData() as { newPassword?: string } | undefined;
    newPassword.value = data?.newPassword ?? '';
  },
});

async function handleCopy() {
  const text = newPassword.value;
  if (!text) {
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    message.success('已复制到剪贴板');
  } catch {
    message.error('复制失败，请手动选择复制');
  }
}

defineExpose(modalApi);
</script>
