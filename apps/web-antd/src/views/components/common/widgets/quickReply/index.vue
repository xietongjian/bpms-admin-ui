<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Tag } from 'ant-design-vue';

import { getCommonApproveMsgList } from '#/api/process/process';

const emit = defineEmits<{
  select: () => {};
}>();

const commonApproveMsgList = ref<any>([]);

function handleSelect(item: any) {
  emit('select', item.msg);
}

onMounted(async () => {
  try {
    const res = await getCommonApproveMsgList();
    commonApproveMsgList.value = res;
  } catch (error) {
    console.error(error);
  }
});
</script>
<template>
  <div class="">
    <div class="flex items-center flex-wrap gap-y-1">
      <Tag
        v-for="item in commonApproveMsgList"
        class="cursor-pointer"
        color="processing"
        @click="handleSelect(item)"
      >
        {{ item.msg }}
      </Tag>
    </div>
  </div>
</template>
