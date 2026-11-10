<template>
  <div class="flex h-full flex-col rounded bg-white p-2">
    <div class="flex items-center justify-between border-b px-2 pb-1">
      <span class="text-[15px] font-bold">新闻动态</span>
      <Button type="link" size="small" @click="handleToMore"> 更多 </Button>
    </div>
    <div class="flex-1 overflow-y-auto p-2">
      <template v-if="newsList.length > 0">
        <div
          v-for="(item, index) in newsList"
          :key="index"
          class="flex cursor-pointer items-center justify-between border-b border-gray-100 py-2"
          @click="showDetail(item)"
        >
          <span :title="item.title" class="flex-1 truncate text-sm">
            {{ item.title }}
          </span>
          <span class="ml-2 w-24 shrink-0 text-right text-xs text-gray-400">
            {{ formatToDate(item.publishTime, 'YYYY-MM-DD') || '-' }}
          </span>
        </div>
      </template>
      <div v-else class="flex h-full items-center justify-center">
        <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" description="暂无数据" />
      </div>
    </div>
    <NewsPreviewModal ref="previewRef" />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { useRouter } from 'vue-router';

import { Button, Empty } from 'ant-design-vue';

import { getNewsListByCount } from '#/api/portal/cms/news';
import { formatToDate } from '#/utils/dateUtil';

import NewsPreviewModal from './NewsPreviewModal.vue';

defineOptions({ name: 'DynamicList' });

const router = useRouter();
const newsList = ref<any[]>([]);
const previewRef = ref<any>();

onMounted(async () => {
  try {
    const res = await getNewsListByCount({ count: 5 });
    newsList.value = res || [];
  } catch (error) {
    console.error(error);
  }
});

function showDetail(record: any) {
  previewRef.value.setData({ isTemp: false, record });
  previewRef.value.open();
}

function handleToMore() {
  router.push('/portal/cms/news');
}
</script>
