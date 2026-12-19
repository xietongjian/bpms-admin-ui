<template>
  <div
    class="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card p-1 text-card-foreground"
  >
    <div class="flex h-[80px] flex-none flex-nowrap items-center justify-between px-2">
      <div class="text-[16px] font-bold text-foreground">流程统计</div>
    </div>
    <div
      class="workbench-statistic flex min-h-0 flex-1 flex-row flex-wrap content-start justify-start overflow-y-auto overflow-x-hidden p-1"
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
      background: hsl(var(--muted));
      position: relative;

      &::before {
        color: hsl(var(--foreground));
        background: hsl(var(--primary) / 15%);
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
