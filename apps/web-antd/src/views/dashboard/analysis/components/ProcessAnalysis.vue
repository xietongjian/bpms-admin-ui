<script lang="ts" setup>
import { ref } from 'vue';

import { DashboardOutlined } from '@ant-design/icons-vue';

import InstAndTaskAnalysis from './InstAndTaskAnalysis.vue';
import TopTaskAnalysis from './TopTaskAnalysis.vue';

const activeKey = ref('tab1');

const tabListTitle = [
  {
    key: 'tab1',
    tab: '流程统计',
  },
];

function onTabChange(key) {
  activeKey.value = key;
}
</script>
<template>
  <div
    class="analysis-panel relative h-full border border-[rgba(25,186,139)] before:absolute before:left-0 before:top-0 before:h-[10px] before:w-[10px] before:border-l-2 before:border-t-2 before:border-[#02a6b5] before:content-[''] after:absolute after:right-0 after:top-0 after:h-[10px] after:w-[10px] after:border-r-2 after:border-t-2 after:border-[#02a6b5] after:content-['']"
  >
    <div class="w-full p-4 border-b-1 border-b-teal-400 font-bold color-white">
      <DashboardOutlined class="mr-1 color-[#2d93f9] font-size-[16px]" />
      <span>流程统计</span>
    </div>
    <div
      class="md:flex position-relative enter-y p-2"
      v-if="activeKey === 'tab1'"
    >
      <div class="xl:w-1/2 md:w-1/2 xm:w-full">
        <InstAndTaskAnalysis />
      </div>
      <div class="xl:w-1/4 md:w-1/4 xm:w-full">
        <TopTaskAnalysis />
      </div>
      <div class="xl:w-1/4 md:w-1/4 xm:w-full">
        <TopTaskAnalysis order-by="DESC" />
      </div>
    </div>
    <!--    <p v-if="activeKey === 'tab2'">
      <VisitAnalysisBar />
    </p>-->
    <div
      class="panel-footer relative bottom-0 left-0 w-full float-clear before:absolute before:bottom-0 before:left-0 before:h-[10px] before:w-[10px] before:border-b-2 before:border-l-2 before:border-[#02a6b5] before:content-[''] after:absolute after:bottom-0 after:right-0 after:h-[10px] after:w-[10px] after:border-b-2 after:border-r-2 after:border-[#02a6b5] after:content-['']"
    ></div>
  </div>
</template>
