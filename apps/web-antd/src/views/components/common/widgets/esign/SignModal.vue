<script lang="ts" setup>
import { computed, ref } from 'vue';
import VueEsign from 'vue-esign';

import { useVbenModal } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import { Button } from 'ant-design-vue';

const emit = defineEmits(['success']);

const { isDark } = usePreferences();

const initSignImg = ref();
const bgColor = computed(() =>
  initSignImg.value ? `url(${initSignImg.value})` : '',
);
const vueSignRef = ref();
const resultImg = ref();
const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  fullscreenButton: false,
  onCancel() {
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData() || {};
      initSignImg.value = values.currentSignImg || '';
    }
  },
  onConfirm() {
    handleSubmit();
  },
});

function handleReset() {
  initSignImg.value = '';
  vueSignRef.value.reset();
}
function handleSetBgColor(val) {
  bgColor.value = val;
}

async function handleGenerate() {
  try {
    const res = await vueSignRef.value.generate();
    resultImg.value = res;
  } catch (error) {
    console.error(error);
    resultImg.value = initSignImg.value || '';
  }
}

async function handleSubmit() {
  try {
    await handleGenerate();
    emit('success', resultImg.value);
    modalApi.close();
  } catch (error) {
    console.error(error);
  }
}

defineExpose({ ...modalApi, handleSetBgColor });
</script>
<template>
  <BasicModal
    title="编辑签名"
    content-class="flex flex-col h-full p-0"
    class="w-[800px]"
  >
    <div class="flex-1 border border-3 mb-2 border-dashed relative group">
      <VueEsign
        class="h-full flex-1"
        :class="{ invert: isDark }"
        ref="vueSignRef"
        :width="800"
        height="300"
        :is-crop="false"
        :line-width="6"
        line-color="#000000"
        v-model:bg-color="bgColor"
      />
      <div
        v-if="initSignImg"
        @click="handleReset"
        class="group-hover:flex hidden absolute w-full h-full bg-gray-300/10 top-0 left-0 items-center justify-center cursor-pointer"
      >
        <div class="bg-red-500/50 text-white text-center text-3xl w-50 p-3">
          擦除并重新签名
        </div>
      </div>
    </div>
    <div class="h-14 text-center leading-10">
      <Button danger @click="handleReset">清空画板</Button>
    </div>
  </BasicModal>
</template>
