<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';

import { CheckableTag, Input, List, Tag } from 'ant-design-vue';

import { getDocSearchVoByPagerModel } from '#/api/sys/helper';

defineOptions({ name: 'HelperHome' });

const tagsData = ref([
  { key: 'all', text: '全部', checked: true },
  { key: 'document', text: '文档', checked: false },
  { key: 'api', text: '接口', checked: false },
]);

const keyword = ref('');
const searchLoading = ref(true);
const listData = ref<any[]>([]);

const pagination = reactive({
  onChange: (page: number) => {
    pagination.current = page;
    void loadData();
  },
  hideOnSinglePage: true,
  pageSize: 15,
  current: 1,
  total: 0,
});

onMounted(() => {
  void loadData();
});

async function loadData() {
  const source = tagsData.value.find((item) => item.checked)?.key ?? 'all';
  searchLoading.value = true;
  try {
    const res = await getDocSearchVoByPagerModel({
      keyword: keyword.value,
      source: source === 'all' ? '' : source,
      pageSize: pagination.pageSize,
      pageNum: pagination.current,
    });
    listData.value = res?.rows ?? [];
    pagination.total = res?.total ?? 0;
  } finally {
    searchLoading.value = false;
  }
}

function handleChange(tag: { key: string }, _checked: boolean) {
  tagsData.value.forEach((item) => {
    item.checked = item.key === tag.key;
  });
  pagination.current = 1;
  void loadData();
}

function onSearch() {
  pagination.current = 1;
  void loadData();
}
</script>

<template>
  <div class="helper-home-container mt-4 flex flex-row p-2">
    <div class="mx-auto flex w-full max-w-[1000px] flex-col gap-2 py-10">
      <div>
        <CheckableTag
          v-for="tag in tagsData"
          :key="tag.key"
          v-model:checked="tag.checked"
          @change="(checked) => handleChange(tag, checked)"
        >
          {{ tag.text }}
        </CheckableTag>
      </div>

      <Input.Search
        v-model:value="keyword"
        class="w-full"
        size="large"
        placeholder="请输入关键字"
        enter-button
        allow-clear
        @search="onSearch"
      />

      <div class="search-item">
        <List
          item-layout="vertical"
          :loading="searchLoading"
          size="large"
          :pagination="pagination"
          :data-source="listData"
        >
          <template #renderItem="{ item }">
            <List.Item :key="item.title">
              <List.Item.Meta :description="item?.description">
                <template #title>
                  <RouterLink
                    class="text-base"
                    :to="
                      item.source === 'document'
                        ? { name: 'HelperDoc', query: { docId: item.id } }
                        : { name: 'HelperApi', query: { apiId: item.id } }
                    "
                  >
                    {{ item.title }}
                    <Tag v-if="item.source === 'api'" color="green">API</Tag>
                    <Tag v-else color="blue">DOC</Tag>
                  </RouterLink>
                </template>
              </List.Item.Meta>
              {{ item.remark }}
            </List.Item>
          </template>
        </List>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.search-item :deep(.ant-list-items .ant-list-item) {
  .ant-list-item-action {
    margin-block-start: 8px;
  }

  .ant-list-item-meta {
    margin-block-end: 10px !important;

    .ant-list-item-meta-title {
      margin-block-end: 0;
    }
  }
}
</style>
