<template>
  <div class="flex h-full flex-col overflow-hidden rounded-lg bg-white p-1">
    <div class="flex h-[80px] flex-nowrap items-center justify-between px-2">
      <div class="font-bold text-[16px]">流程统计</div>
    </div>
    <div
      class="workbench-statistic flex flex-1 flex-row flex-wrap justify-start overflow-auto p-1"
    >
      <div class="w-full xl:w-2/4">
        <InstAndTaskAnalysis />
      </div>
      <div class="w-full xl:w-1/4">
        <TopTaskAnalysis />
      </div>
      <div class="w-full xl:w-1/4">
        <TopTaskAnalysis order-by="DESC" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import InstAndTaskAnalysis from '#/views/dashboard/analysis/components/InstAndTaskAnalysis.vue';
import TopTaskAnalysis from '#/views/dashboard/analysis/components/TopTaskAnalysis.vue';

defineOptions({ name: 'ProcessStatistics' });
</script>

<style lang="scss" scoped>
.workbench-statistic {
  :deep(.top-task-analysis) {
    & > :last-child {
      background: #fafafb;
      position: relative;

      &::before {
        background: #dfefff;
        border-radius: 4px 4px 0 0;
        content: '人员姓名';
        display: block;
        font-weight: bold;
        line-height: 40px;
        overflow: hidden;
        text-indent: 40px;
        width: 100%;
      }

      &::after {
        content: '时间';
        font-weight: bold;
        line-height: 40px;
        position: absolute;
        right: 40px;
        text-align: right;
        top: 0;
        width: 100%;
      }
    }
  }
}
</style>
