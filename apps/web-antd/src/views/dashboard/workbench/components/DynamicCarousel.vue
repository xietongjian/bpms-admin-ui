<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { LeftCircleOutlined, RightCircleOutlined } from '@ant-design/icons-vue';
import { Carousel, Empty, Spin } from 'ant-design-vue';

import { getNewsListByCount } from '#/api/portal/cms/news';
import { openWindow } from '#/utils';

import NewsPreviewModal from './NewsPreviewModal.vue';

defineOptions({ name: 'DynamicCarousel' });

const bannerList = ref<any[]>([]);
const dataLoading = ref(true);
const previewRef = ref<any>();

onMounted(async () => {
  try {
    const res = await getNewsListByCount({ count: 5 });
    bannerList.value = (Array.isArray(res) ? res : []).filter((item: any) =>
      Boolean(item.thumbImg),
    );
  } catch (error) {
    console.error(error);
  } finally {
    dataLoading.value = false;
  }
});

function showDetail(record: any) {
  if (record.thirdUrl) {
    openWindow(record.thirdUrl);
    return;
  }
  previewRef.value?.setData({ isTemp: false, record });
  previewRef.value?.open();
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

<template>
  <div
    class="relative h-full w-full overflow-hidden rounded border border-border bg-card text-card-foreground"
  >
    <div
      v-if="dataLoading"
      class="flex h-full w-full items-center justify-center"
    >
      <Spin />
    </div>
    <Carousel
      v-else-if="bannerList.length > 0"
      autoplay
      arrows
      class="dynamic-carousel h-full w-full [&_.slick-arrow.custom-slick-arrow::before]:!hidden [&_.slick-arrow.custom-slick-arrow:hover]:opacity-60 [&_.slick-arrow.custom-slick-arrow]:absolute [&_.slick-arrow.custom-slick-arrow]:top-1/2 [&_.slick-arrow.custom-slick-arrow]:z-[1] [&_.slick-arrow.custom-slick-arrow]:h-[28px] [&_.slick-arrow.custom-slick-arrow]:w-[28px] [&_.slick-arrow.custom-slick-arrow]:-translate-y-1/2 [&_.slick-arrow.custom-slick-arrow]:rounded-full [&_.slick-arrow.custom-slick-arrow]:bg-[rgb(31_45_61/11%)] [&_.slick-arrow.custom-slick-arrow]:text-center [&_.slick-arrow.custom-slick-arrow]:text-[28px] [&_.slick-arrow.custom-slick-arrow]:leading-[28px] [&_.slick-arrow.custom-slick-arrow]:text-white [&_.slick-arrow.custom-slick-arrow]:opacity-30 [&_.slick-arrow.custom-slick-arrow]:transition-all [&_.slick-arrow.custom-slick-arrow]:duration-300 [&_.slick-dots]:bottom-[4px] [&_.slick-dots]:justify-end [&_.slick-dots]:pr-[10px] [&_.slick-dots_li]:!mb-0 [&_.slick-dots_li]:!ml-[3px] [&_.slick-dots_li]:!mr-0 [&_.slick-dots_li]:h-[22px] [&_.slick-dots_li]:!w-[22px] [&_.slick-dots_li]:overflow-hidden [&_.slick-dots_li]:rounded-full [&_.slick-dots_li]:bg-white [&_.slick-dots_li]:transition-all [&_.slick-dots_li]:duration-300 [&_.slick-dots_li_button::after]:!hidden [&_.slick-dots_li_button]:h-[22px] [&_.slick-dots_li_button]:w-[22px] [&_.slick-dots_li_button]:rounded-full [&_.slick-dots_li_button]:!bg-white [&_.slick-dots_li_button]:!text-[12px] [&_.slick-dots_li_button]:text-black [&_.slick-dots_li_button]:opacity-100 [&_.slick-dots_li.slick-active_button]:!bg-[#1890ff] [&_.slick-dots_li.slick-active_button]:text-white [&_.slick-list]:!h-full [&_.slick-slide]:!h-full [&_.slick-slide>div]:!h-full [&_.slick-slider]:!h-full [&_.slick-track]:!h-full"
    >
      <template #prevArrow>
        <div class="custom-slick-arrow" style="left: 10px">
          <LeftCircleOutlined />
        </div>
      </template>
      <template #nextArrow>
        <div class="custom-slick-arrow" style="right: 10px">
          <RightCircleOutlined />
        </div>
      </template>
      <div
        v-for="(item, index) in bannerList"
        :key="index"
        class="flex h-full w-full cursor-pointer items-center justify-center"
        @click="showDetail(item)"
      >
        <div
          class="relative h-full w-full"
          :style="`background: url('${resolveImg(item.thumbImg)}') no-repeat center center / cover`"
        >
          <a
            v-if="item.thirdUrl || item.linkUrl"
            :href="item.thirdUrl || item.linkUrl"
            target="_blank"
            class="z-[9] block h-full w-full bg-transparent"
            @click.stop
          ></a>
          <p
            class="absolute bottom-0 w-full overflow-hidden text-ellipsis whitespace-nowrap bg-gradient-to-b from-blue-500/0 via-gray-500/30 to-gray-500/60 px-3 py-2 text-white"
          >
            {{ item.title }}
          </p>
        </div>
      </div>
    </Carousel>
    <div v-else class="flex h-full w-full items-center justify-center">
      <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" description="暂无数据" />
    </div>
    <NewsPreviewModal ref="previewRef" />
  </div>
</template>
