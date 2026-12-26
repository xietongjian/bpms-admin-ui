<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Spin, Tag } from 'ant-design-vue';

import { getCommonApproveMsgList } from '#/api/process/process';

const emit = defineEmits<{
  change: [item: any];
}>();

const commonApproveMsgLoading = ref(false);
const commonApproveMsgList = ref<any[]>([]);

function handleClick(item: any) {
  emit('change', item);
}

onMounted(async () => {
  commonApproveMsgLoading.value = true;
  try {
    const msgList = await getCommonApproveMsgList();
    commonApproveMsgList.value = msgList || [];
  } catch (error) {
    console.error(error);
  } finally {
    commonApproveMsgLoading.value = false;
  }
});
</script>

<template>
  <div class="approve-msg-list pb-1">
    <Spin class="mx-2" :spinning="commonApproveMsgLoading" size="small" />
    <Tag
      v-for="item in commonApproveMsgList"
      :key="item.id"
      class="mb-1 cursor-pointer"
      @click="handleClick(item)"
    >
      {{ item.msg }}
    </Tag>
    <Tag
      class="cursor-pointer"
      color="blue"
      @click.stop="handleClick({ msg: '自定义意见' })"
    >
      自定义意见
    </Tag>
  </div>
</template>
