<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { useUserStore } from '@vben/stores';

import { Avatar } from 'ant-design-vue';

import { getAppingTaskCount } from '#/api/process/process';
import headerImg from '#/assets/images/header.jpg';
import rightBgImg from '#/assets/images/user-right-bg.png';
const userStore = useUserStore();

// 背景图走构建期资源导入，避免 scss 中 url(@/assets/...) 被当成普通路径请求导致 404
const headerBackground = {
  backgroundImage: `url("${rightBgImg}"), linear-gradient(89deg, rgba(46, 130, 248, 1) 2%, rgba(1, 173, 247, 1) 100%)`,
  backgroundRepeat: 'no-repeat, no-repeat',
  backgroundSize: '180px 120px, cover',
  backgroundPosition: 'right bottom, center',
};

const badgeCounts = ref({});
const userInfo = userStore.userInfo;

async function loadCounts() {
  getAppingTaskCount({}).then((res) => {
    badgeCounts.value = { todo: res };
  });
}

onMounted(() => {
  loadCounts();
});
</script>
<template>
  <div
    class="h-full flex lg:flex p-4 user-right-bg-img user-base-bg text-white"
    :style="headerBackground"
  >
    <Avatar :src="userInfo.avatar || headerImg" :size="72" class="!block" />
    <div class="flex-1 md:ml-2 flex flex-col justify-start md:mt-0 mt-2">
      <h1 class="md:text-lg text-md">
        {{ userInfo.realName }}({{ userInfo.userNo || '-' }}), 祝您开心每一天！
      </h1>
      <span class="text-white"> 今日晴，20℃ - 32℃！ </span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.user-base-bg {
  // 背景由 headerBackground 内联样式提供（图片走构建期导入），此处仅保留兜底色
  background-color: rgb(46 130 248 / 100%);
}
</style>
