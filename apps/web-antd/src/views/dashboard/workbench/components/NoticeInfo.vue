<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Button, List, Segmented, TypographyLink } from 'ant-design-vue';
import dayjs from 'dayjs';

import { getNoticeListByCount } from '#/api/portal/cms/notice';
import { getAllNoticeCategory } from '#/api/portal/cms/noticeCategory';
import noticeIcon from '#/assets/images/notice-icon.png';
import { formatToDateTime } from '#/utils/dateUtil';

import NoticePreviewModal from './NoticePreviewModal.vue';

import '../index.scss';

const ListItem = List.Item;
const router = useRouter();

const noticePreviewModalRef = ref<any>();
const currentCategory = ref('');
const allCategories = ref<any[]>([{ label: '全部', value: '' }]);
const dataList = ref([]);

onMounted(async () => {
  await fetchParentCategories();
  fetchData();
});

async function fetchParentCategories() {
  try {
    const categoryTree = (await getAllNoticeCategory({})) || [];
    const options = categoryTree.map((item: any) => ({
      label: item.name,
      value: item.id,
    }));
    allCategories.value = [{ label: '全部', value: '' }, ...options];
  } catch (error) {
    console.error(error);
  }
}

function handleChangeCategory() {
  fetchData();
}

async function fetchData() {
  try {
    const res: any = await getNoticeListByCount({
      count: 5,
      categoryId: currentCategory.value,
    });
    dataList.value = (res || []).map((item: any) => ({
      ...item,
      isNew: dayjs().diff(dayjs(item.publishTime), 'month') < 1,
    }));
  } catch (error) {
    console.error(error);
    dataList.value = [];
  }
}

function handleToMore() {
  router
    .push({
      name: 'NoticeCenter',
      query: { categoryId: currentCategory.value },
    })
    .catch(() => {});
}

function handleShowDetail(item) {
  noticePreviewModalRef.value?.setData({
    id: item.id,
  });
  noticePreviewModalRef.value?.setState({
    title: `预览 - ${item.title || '无标题'}`,
  });
  noticePreviewModalRef.value?.open();
}
</script>
<template>
  <div class="x-card">
    <div
      class="flex h-10 flex-none flex-nowrap items-center justify-between gap-2 whitespace-nowrap border-b border-border bg-card/90 px-2"
    >
      <div
        class="flex min-w-0 flex-none flex-row flex-nowrap items-center gap-[2px] whitespace-nowrap"
      >
        <img :src="noticeIcon" alt="" class="h-8 w-8 shrink-0 object-contain" />
        <span class="text-[15px] leading-none whitespace-nowrap">公示公告</span>
      </div>
      <div class="flex min-w-0 flex-1 flex-nowrap items-center overflow-x-auto">
        <Segmented
          v-model:value="currentCategory"
          :options="allCategories"
          size="small"
          @change="handleChangeCategory"
        />
      </div>
      <div class="ml-auto flex-none whitespace-nowrap">
        <Button
          type="link"
          size="small"
          class="!px-1 !text-[#1b67e1] whitespace-nowrap dark:!text-blue-400"
          @click="handleToMore"
        >
          更多
        </Button>
      </div>
    </div>
    <div
      class="flex min-h-0 flex-1 flex-col items-stretch justify-between overflow-y-auto bg-card/80 p-2"
    >
      <List item-layout="horizontal" :data-source="dataList">
        <template #renderItem="{ item }">
          <ListItem
            class="!px-0 [&_.ant-list-item-action]:!ms-0 [&_.ant-list-item-action]:ml-1 [&_.ant-list-item-meta-title_a]:w-full [&_.ant-list-item-meta-title_a]:overflow-hidden [&_.ant-list-item-meta-title_a]:text-ellipsis [&_.ant-list-item-meta-title_a]:whitespace-nowrap"
          >
            <template #actions>
              <span class="text-muted-foreground">{{
                formatToDateTime(
                  item.publishTime || new Date(),
                  'YYYY-MM-DD HH:mm',
                )
              }}</span>
            </template>
            <div
              class="content overflow-hidden text-ellipsis whitespace-nowrap"
            >
              <TypographyLink
                class="overflow-hidden"
                @click="handleShowDetail(item)"
                :title="item.title"
              >
                <span
                  v-if="item.categoryName"
                  :style="{ color: item.style || 'initial' }"
                >
                  [{{ item.categoryName }}]
                </span>
                &nbsp;
                <span v-if="item.noticeNo">
                  {{ item.noticeNo }}
                  -
                </span>
                <span class="">
                  {{ item.title }}
                </span>
              </TypographyLink>
            </div>
          </ListItem>
        </template>
      </List>
    </div>
    <NoticePreviewModal ref="noticePreviewModalRef" />
  </div>
</template>
