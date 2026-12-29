<script lang="ts" setup>
import { ref } from 'vue';

import { PictureOutlined } from '@ant-design/icons-vue';
import { Avatar, Button, Tooltip, TypographyLink } from 'ant-design-vue';

import { getMySystemList } from '#/api/base/systemInfo';
import systemIcon from '#/assets/images/system-icon.png';

import MySystemSettingModal from './MySystemSettingModal.vue';

interface MySystemItem {
  id?: string;
  systemId?: string;
  name?: string;
  description?: string;
  url?: string;
  imgUrl?: string;
}
const mySystemList = ref<MySystemItem[]>([]);
const mySystemListLoading = ref(true);
const mySystemSettingModalRef = ref();

function handleMore() {
  mySystemSettingModalRef.value.open();
  mySystemSettingModalRef.value.setState({
    title: `设置业务入口`,
  });
}

loadMySystem();

async function loadMySystem() {
  mySystemListLoading.value = true;
  try {
    mySystemList.value = await getMySystemList();
  } finally {
    mySystemListLoading.value = false;
  }
}
function reloadMySystem() {
  loadMySystem();
  return Promise.resolve(true);
}
</script>
<template>
  <div class="x-card">
    <div
      class="flex min-h-10 flex-none flex-row flex-nowrap items-center justify-between whitespace-nowrap border-b border-border bg-card/90 px-2"
    >
      <div
        class="flex min-w-0 flex-row flex-nowrap items-center gap-[2px] whitespace-nowrap"
      >
        <img :src="systemIcon" alt="" class="h-8 w-8 shrink-0 object-contain" />
        <span class="text-[15px] leading-none whitespace-nowrap">业务入口</span>
        <small
          class="ml-1 text-[12px] leading-none text-muted-foreground whitespace-nowrap"
        >
          (跨平台统一入口)
        </small>
      </div>
      <div class="ml-auto flex-none whitespace-nowrap">
        <Button
          type="link"
          class="!px-1 !text-primary whitespace-nowrap dark:!text-blue-400"
          @click="handleMore"
          size="small"
        >
          更多
        </Button>
      </div>
    </div>
    <div
      class="flex min-h-0 flex-1 flex-row flex-wrap justify-start overflow-y-auto bg-card/80 p-1"
    >
      <div
        v-for="item in mySystemList"
        :key="item.id || item.url"
        class="h-20 w-full md:!w-1/2 p-1"
      >
        <div
          class="handle flex h-full w-full cursor-pointer flex-row flex-wrap items-center justify-between rounded-md bg-blue-200/30 p-1 text-left hover:bg-blue-200/60 dark:bg-blue-500/15 dark:hover:bg-blue-500/25"
        >
          <TypographyLink :href="item.url" target="_blank">
            <Avatar
              :alt="item.name"
              v-if="item.imgUrl"
              :size="40"
              :src="item.imgUrl"
            />
            <Avatar v-else :alt="item.name" :size="40">
              <template #icon>
                <PictureOutlined />
              </template>
            </Avatar>
          </TypographyLink>
          <TypographyLink :href="item.url" target="_blank" class="flex-1">
            <div class="flex-1 text-[14px] leading-[20px]">
              <Tooltip placement="top" :title="item.name">
                <div class="line-clamp-1 font-bold text-card-foreground">
                  {{ item.name }}
                </div>
              </Tooltip>
              <div
                class="!text-[12px] font-normal leading-[20px] text-muted-foreground"
              >
                {{ item.description }}
              </div>
            </div>
          </TypographyLink>
        </div>
      </div>

      <!--  <Card size="small" v-bind="$attrs">
    <template #title>
      <SwapOutlined class="mr-1 color-[#2d93f9]" />业务入口<span class="font-size-[14px] text-gray-400">(跨平台统一入口)</span>
    </template>
    <template #extra>
      <Button type="link" @click="handleMore" size="small">更多</Button>
    </template>

    <Spin :spinning="mySystemListLoading">
      <div class="min-h-[200px]">
        <Row :gutter="[10, 10]">
          <Col v-if="mySystemList.length > 0" span="12" v-for="item in mySystemList" :key="item" >
            <div
              class="handle min-h-[80px] rounded-md p-1 bg-blue-200/30 hover:bg-blue-200/60 w-full text-left flex items-center flex-row cursor-pointer position-relative"
            >
              <a :href="item.url" target="_blank">
                <Avatar :alt="item.name" v-if="item.imgUrl" :size="40" :src="item.imgUrl" />
                <Avatar v-else :alt="item.name" :size="40">
                  <template #icon>
                    <PictureOutlined />
                  </template>
                </Avatar>
              </a>
              <a :href="item.url" target="_blank" class="flex-1 color-[#2d93f9]">
                <div class="font-size-[14px] font-weight-[600] line-height-[20px] flex-1">
                  <Tooltip placement="top" :title="item.name">
                    <div class="line-clamp-1 font-bold color-gray-900/80">{{ item.name }}</div>
                  </Tooltip>
                  <div class="font-size-[12px] line-height-[20px] color-gray-700">{{ item.description }}</div>
                </div>
              </a>
            </div>
          </Col>
          <Col v-else span="24">
            <Empty description="点击更多添加业务入口" />
          </Col>
        </Row>
      </div>
    </Spin>
    <MySystemSettingModal ref="mySystemSettingModalRef" @closeFunc="reloadMySystem"/>
  </Card>-->
    </div>
    <MySystemSettingModal
      ref="mySystemSettingModalRef"
      @close-func="reloadMySystem"
    />
  </div>
</template>

<style lang="scss">
@use '../index.scss';
</style>
