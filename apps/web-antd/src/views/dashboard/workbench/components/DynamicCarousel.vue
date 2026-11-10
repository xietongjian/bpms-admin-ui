<template>
  <div class="h-full w-full overflow-hidden rounded bg-white">
    <Carousel v-if="bannerList.length > 0" autoplay style="height: 100%">
      <div
        v-for="(item, index) in bannerList"
        :key="index"
        class="h-full w-full cursor-pointer"
        @click="showDetail(item)"
      >
        <div class="relative h-full w-full overflow-hidden">
          <img
            :src="resolveImg(item.thumbImg)"
            alt=""
            class="h-full w-full object-cover"
          />
          <p
            class="absolute bottom-0 w-full truncate bg-black/40 px-3 py-1 text-sm text-white"
          >
            {{ item.title }}
          </p>
        </div>
      </div>
    </Carousel>
    <div v-else class="flex h-full items-center justify-center">
      <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" description="暂无数据" />
    </div>
    <NewsPreviewModal ref="previewRef" />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Carousel, Empty } from 'ant-design-vue';

import { getNewsListByCount } from '#/api/portal/cms/news';

import NewsPreviewModal from './NewsPreviewModal.vue';

defineOptions({ name: 'DynamicCarousel' });

const bannerList = ref<any[]>([]);
const previewRef = ref<any>();

onMounted(async () => {
  try {
    const res = await getNewsListByCount({ count: 5 });
    bannerList.value = (res || []).filter((item: any) =>
      Boolean(item.thumbImg),
    );
  } catch (error) {
    console.error(error);
  }
});

function showDetail(record: any) {
  previewRef.value.setData({ isTemp: false, record });
  previewRef.value.open();
}

/** 缩略图可能是相对路径，需要拼接接口前缀 */
function resolveImg(url?: string) {
  if (!url) {
    return '';
  }
  if (/^(data:|https?:)/.test(url)) {
    return url;
  }
  const base = import.meta.env.VITE_GLOB_API_URL || '';
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
}
</script>
