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
      class="dynamic-carousel h-full w-full"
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
    <div
      v-else
      class="flex h-full w-full items-center justify-center"
    >
      <Empty :image="Empty.PRESENTED_IMAGE_SIMPLE" description="暂无数据" />
    </div>
    <NewsPreviewModal ref="previewRef" />
  </div>
</template>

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

<style lang="scss" scoped>
.dynamic-carousel {
  :deep(.slick-slider),
  :deep(.slick-list),
  :deep(.slick-track),
  :deep(.slick-slide),
  :deep(.slick-slide > div) {
    height: 100% !important;
  }

  :deep(.slick-arrow.custom-slick-arrow) {
    position: absolute;
    top: 50%;
    z-index: 1;
    width: 28px;
    height: 28px;
    font-size: 28px;
    line-height: 28px;
    color: #fff;
    text-align: center;
    background-color: rgb(31 45 61 / 11%);
    border-radius: 50%;
    opacity: 0.3;
    transform: translateY(-50%);
    transition: all 0.3s ease;
  }

  :deep(.slick-arrow.custom-slick-arrow::before) {
    display: none;
  }

  :deep(.slick-arrow.custom-slick-arrow:hover) {
    color: #fff;
    opacity: 0.6;
  }

  :deep(.slick-dots) {
    bottom: 4px;
    justify-content: flex-end;
    padding-right: 10px;
  }

  :deep(.slick-dots li) {
    width: 22px !important;
    height: 22px;
    margin: 0 0 0 3px !important;
    overflow: hidden;
    background-color: #fff;
    border-radius: 50%;
    transition: all 0.3s ease;
  }

  :deep(.slick-dots li button) {
    width: 22px;
    height: 22px;
    font-size: 12px !important;
    color: #000;
    background: #fff !important;
    border-radius: 50%;
    opacity: 1;
  }

  :deep(.slick-dots li button::after) {
    display: none;
  }

  :deep(.slick-dots li.slick-active button) {
    color: #fff;
    background: #1890ff !important;
  }
}
</style>
