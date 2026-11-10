<template>
  <div class="w-full h-full rounded-md overflow-hidden">
    <Carousel
      v-if="bannerList && bannerList.length > 0"
      autoplay
      class="[&_.slick-dots]:justify-right ![&_.slick-dots>li]:size-2 ![&_.slick-dots>li]:rounded-full ![&_.slick-dots>li>button]:size-2 ![&_.slick-dots>li]:overflow-hidden"
    >
      <div
        v-for="(item, index) in bannerList"
        :key="index"
        class="flex h-full cursor-pointer items-center justify-center"
        @click="showNewsDetail(item)"
      >
        <div
          class="w-full h-full min-h-[250px] bg-cover bg-no-repeat relative"
          :style="`background-image: url('${item.imgPath}')`"
        >
          <a
            v-if="item.linkUrl"
            :href="item.linkUrl"
            target="_blank"
            class="z-9 block bg-red h-full w-full bg-transparent h-20"
          ></a>
          <p
            class="overflow-hidden absolute -bottom-4 p-2 text-white leading-8 w-full bg-gradient-to-b from-blue-500/0 via-gray-500/30 to-gray-500/60 break-keep text-ellipsis whitespace-nowrap"
          >
            {{ item.title }}
          </p>
        </div>
      </div>
    </Carousel>
    <div v-else class="flex items-center justify-center">
      <Empty description="暂无数据" />
    </div>
    <NewsPreviewModal ref="newsPreviewModalRef" />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { Carousel, Empty } from 'ant-design-vue';
import { getBannerListByCount } from '#/api/portal/cms/banner';
import NewsPreviewModal from './NewsPreviewModal.vue';

const newsPreviewModalRef = ref<any>();

const showNewsDetail = (record: any) => {
  newsPreviewModalRef.value?.setData({ isTemp: true, record });
  newsPreviewModalRef.value?.setState({ title: `预览 - ${record.title}` });
  newsPreviewModalRef.value?.open();
};
const bannerList = ref([]);

onMounted(() => {
  getBannerListByCount({ boardSn: 'workbench_banner', count: 5 }).then(
    (res) => {
      bannerList.value = res;
    },
  );
});
</script>

<style lang="scss" scoped>
@use '../index.scss';
</style>
