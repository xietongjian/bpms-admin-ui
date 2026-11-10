<script lang="ts" setup>
import InstAndTaskAnalysis from '#/views/dashboard/analysis/components/InstAndTaskAnalysis.vue';
import BannerInfo from '#/views/dashboard/workbench/components/BannerInfo.vue';
import CommonSystem from '#/views/dashboard/workbench/components/CommonSystem.vue';
import DynamicCarousel from '#/views/dashboard/workbench/components/DynamicCarousel.vue';
import DynamicList from '#/views/dashboard/workbench/components/DynamicList.vue';
import GrowCard from '#/views/dashboard/workbench/components/GrowCard.vue';
import IndexDashboard from '#/views/dashboard/workbench/components/IndexDashboard.vue';
import NoticeInfo from '#/views/dashboard/workbench/components/NoticeInfo.vue';
import ProcessStatistics from '#/views/dashboard/workbench/components/ProcessStatistics.vue';
import QuickNav from '#/views/dashboard/workbench/components/QuickNav.vue';
import TodoCenter from '#/views/dashboard/workbench/components/TodoCenter.vue';
import WorkbenchHeader from '#/views/dashboard/workbench/components/WorkbenchHeader.vue';

defineProps({
  options: {
    default: {},
    type: Object,
  },
  isDraggable: {
    default: true,
    type: Boolean,
  },
});
</script>
<template>
  <div
    class="relative h-full w-full"
    :class="options.className"
    :data-widget-field="options.field"
  >
    <div
      v-if="isDraggable"
      data-el-type="dragHandle"
      :data-el-item="JSON.stringify(options)"
      class="selector absolute w-full h-full z-50 bg-red-500/10"
    ></div>
    <QuickNav v-if="options.field === 'QuickNav'" />
    <GrowCard v-else-if="options.field === 'GrowCard'" />
    <BannerInfo v-else-if="options.field === 'BannerInfo'" />
    <CommonSystem v-else-if="options.field === 'CommonSystem'" />
    <TodoCenter v-else-if="options.field === 'TodoCenter'" />
    <NoticeInfo v-else-if="options.field === 'NoticeInfo'" />
    <WorkbenchHeader v-else-if="options.field === 'WorkbenchHeader'" />
    <InstAndTaskAnalysis v-else-if="options.field === 'InstAndTaskAnalysis'" />
    <ProcessStatistics v-else-if="options.field === 'ProcessStatistics'" />
    <DynamicCarousel v-else-if="options.field === 'DynamicCarousel'" />
    <DynamicList v-else-if="options.field === 'DynamicList'" />
    <IndexDashboard v-else-if="options.field === 'IndexDashboard'" />
  </div>
</template>
