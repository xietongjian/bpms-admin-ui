<script lang="ts" setup>
import { nextTick, onMounted, ref } from 'vue';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getUserInfoApi } from '#/api/core/user';
import { getCurrUserSignatureImg, saveSignatureImg } from '#/api/org/personal';

import { createBaseSetSchemas } from './data';

const serverSignatureImg = ref('');
const initialized = ref(false);

async function onSignatureImgChange(value: string) {
  // 组件挂载时回填已有签名会触发一次 change，避免无变更重复保存
  if (!initialized.value || !value || value === serverSignatureImg.value)
    return;
  try {
    await saveSignatureImg({ signatureImg: value });
    serverSignatureImg.value = value;
    message.success('签名保存成功');
  } catch (error) {
    console.error(error);
  }
}

const [BasicForm, formApi] = useVbenForm({
  showDefaultActions: false,
  layout: 'horizontal',
  schema: createBaseSetSchemas(onSignatureImgChange),
  wrapperClass: 'grid-cols-2',
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
});

onMounted(async () => {
  try {
    const [userInfo, signatureImg] = await Promise.all([
      getUserInfoApi(),
      getCurrUserSignatureImg(),
    ]);
    serverSignatureImg.value = signatureImg || '';
    await formApi.setValues({
      ...userInfo,
      signatureImg: serverSignatureImg.value,
    });
    await nextTick();
    initialized.value = true;
  } catch (error) {
    console.error(error);
  }
});
</script>
<template>
  <div class="bg-card rounded-md p-4">
    <BasicForm />
  </div>
</template>
