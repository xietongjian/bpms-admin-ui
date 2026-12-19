<script lang="ts" setup>
import { ref } from 'vue';
import { Col, Divider, Row, Spin } from 'ant-design-vue';
import { useVbenModal } from '@vben/common-ui';

import { getNewsDetailById } from '#/api/portal/cms/news';

defineOptions({ name: 'NewsPreviewModal' });

const newsInfo = ref<any>(null);
const loading = ref(false);

const [BasicModal, modalApi] = useVbenModal<{
  isTemp?: boolean;
  record?: Record<string, any>;
}>({
  showCancelButton: true,
  showConfirmButton: false,
  cancelText: '关闭',
  centered: true,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      newsInfo.value = null;
      return;
    }
    modalApi.setState({ loading: true, confirmLoading: true });
    loading.value = true;
    newsInfo.value = null;
    try {
      const data = modalApi.getData() || {};
      if (data.isTemp) {
        newsInfo.value = data.record;
      } else {
        newsInfo.value = await getNewsDetailById({ id: data.record?.id });
      }
      if (newsInfo.value?.title) {
        modalApi.setState({ title: `预览 - ${newsInfo.value.title}` });
      }
    } catch (e) {
      console.error(e);
    } finally {
      loading.value = false;
      modalApi.setState({ loading: false, confirmLoading: false });
    }
  },
});

defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[1000px]">
    <div class="min-h-[400px]">
      <Spin :spinning="loading">
        <div v-if="newsInfo" class="mx-auto">
          <h1 class="text-center text-[20px] font-bold">{{ newsInfo.title }}</h1>

          <div class="text-center">
            <Row>
              <Col :span="6">发布人：{{ newsInfo.personalName || '-' }}</Col>
              <Col :span="6">发布单位：{{ newsInfo.companyName || '-' }}</Col>
              <Col :span="6">发布时间：{{ newsInfo.publishTime || '-' }}</Col>
              <Col :span="6">点击数：{{ newsInfo.visitCount || '0' }}</Col>
            </Row>
          </div>
          <Divider class="!my-4 !h-px !bg-[#7cb305]" />

          <div
            class="notice-content-wrapper mt-10 break-words whitespace-normal"
            v-html="newsInfo.content"
          />
        </div>
        <div v-else class="text-center text-2xl opacity-50">
          没有权限或新闻已删除！
        </div>
      </Spin>
    </div>
  </BasicModal>
</template>
