<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { preferences } from '@vben/preferences';

import { RollbackOutlined } from '@ant-design/icons-vue';
import { Layout, Menu } from 'ant-design-vue';

import { helperMenuItems } from '#/router/routes/helper';

defineOptions({ name: 'HelperLayout' });

const router = useRouter();
const route = useRoute();

const appName = computed(() => preferences.app.name || '门户平台');
const logoSrc = computed(() => preferences.logo.source);
const companyName = computed(
  () => preferences.copyright.companyName || appName.value,
);
const icp = computed(() => preferences.copyright.icp);
const icpLink = computed(() => preferences.copyright.icpLink);
const currentYear = new Date().getFullYear();
const isDark = computed(() => preferences.theme.mode === 'dark');
/** 主页浅色底图只在亮色模式下展示，避免暗黑模式出现上下割裂 */
const showHomeBg = computed(
  () => route.path === '/helper/home' && !isDark.value,
);

const selectedKeys = ref<string[]>([]);

watch(
  () => route.path,
  (path) => {
    const matched = helperMenuItems.find((item) => path.startsWith(item.key));
    selectedKeys.value = matched ? [matched.key] : [];
  },
  { immediate: true },
);

function handleMenuClick({ key }: { key: string }) {
  if (key !== route.path) {
    void router.push(key);
  }
}

function goHelperHome() {
  void router.push('/helper/home');
}

function goSystem() {
  void router.push('/');
}
</script>

<template>
  <Layout class="helper-layout min-h-screen bg-background text-foreground">
    <Layout.Header
      class="helper-header fixed top-0 z-20 flex h-[64px] w-full items-center bg-[#001529] px-6 leading-[64px]"
    >
      <a
        class="helper-logo flex shrink-0 items-center gap-2 !text-white [&_img]:h-[32px]"
        href="/helper/home"
        @click.prevent="goHelperHome"
      >
        <img v-if="logoSrc" :src="logoSrc" :alt="appName" class="h-8" />
        <span class="text-base font-semibold">{{ appName }} - 帮助中心</span>
      </a>

      <Menu
        class="helper-menu min-w-0 flex-1 !justify-start !border-b-0 !bg-transparent [&_.ant-menu-item-active]:!bg-white/12! [&_.ant-menu-item-active]:!text-white! [&_.ant-menu-item-selected]:!bg-white/12! [&_.ant-menu-item-selected]:!text-white!"
        :items="helperMenuItems"
        :selected-keys="selectedKeys"
        mode="horizontal"
        theme="dark"
        @click="handleMenuClick"
      />

      <a class="shrink-0 px-4 !text-white" href="/" @click.prevent="goSystem">
        <RollbackOutlined />
        返回系统
      </a>
    </Layout.Header>

    <Layout.Content
      class="helper-content mt-16 flex-1 overflow-y-auto px-4 sm:px-[50px]"
      :class="{
        'helper-home-bg bg-[url(\'/resource/img/helper-home-bg.avif\')] bg-top bg-no-repeat bg-[length:100%_auto]':
          showHomeBg,
      }"
    >
      <div class="min-h-[400px]">
        <!-- key 用 path 而非 fullPath：帮助页通过 query 记录选中的 docId/apiId，
             地址栏变化不应导致整页重新挂载 -->
        <RouterView v-slot="{ Component, route: current }">
          <component :is="Component" :key="current.path" />
        </RouterView>
      </div>
    </Layout.Content>

    <Layout.Footer
      class="helper-footer h-[75px] border-t border-border bg-card py-4 text-center text-sm text-muted-foreground"
    >
      Copyright &copy;{{ currentYear }} {{ companyName }}
      <template v-if="icp">
        -
        <a v-if="icpLink" :href="icpLink" target="_blank">{{ icp }}</a>
        <span v-else>{{ icp }}</span>
      </template>
    </Layout.Footer>
  </Layout>
</template>
