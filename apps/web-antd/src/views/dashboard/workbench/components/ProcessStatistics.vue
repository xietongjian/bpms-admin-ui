<script lang="ts" setup>
import InstAndTaskAnalysis from '#/views/dashboard/analysis/components/InstAndTaskAnalysis.vue';
import TopTaskAnalysis from '#/views/dashboard/analysis/components/TopTaskAnalysis.vue';

defineOptions({ name: 'ProcessStatistics' });
</script>

<template>
  <div
    class="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card p-1 text-card-foreground"
  >
    <div
      class="flex h-[80px] flex-none flex-nowrap items-center justify-between px-2"
    >
      <div class="text-[16px] font-bold text-foreground">流程统计</div>
    </div>
    <div
      class="workbench-statistic flex min-h-0 flex-1 flex-row flex-wrap content-start justify-start overflow-x-hidden overflow-y-auto p-1 [&_.top-task-analysis>*:last-child]:relative [&_.top-task-analysis>*:last-child]:bg-[hsl(var(--muted))] [&_.top-task-analysis>*:last-child::after]:absolute [&_.top-task-analysis>*:last-child::after]:right-10 [&_.top-task-analysis>*:last-child::after]:top-0 [&_.top-task-analysis>*:last-child::after]:w-full [&_.top-task-analysis>*:last-child::after]:content-['时间'] [&_.top-task-analysis>*:last-child::after]:font-bold [&_.top-task-analysis>*:last-child::after]:leading-[40px] [&_.top-task-analysis>*:last-child::after]:text-right [&_.top-task-analysis>*:last-child::before]:block [&_.top-task-analysis>*:last-child::before]:w-full [&_.top-task-analysis>*:last-child::before]:overflow-hidden [&_.top-task-analysis>*:last-child::before]:rounded-t-[4px] [&_.top-task-analysis>*:last-child::before]:bg-[hsl(var(--primary)/15%)] [&_.top-task-analysis>*:last-child::before]:content-['人员姓名'] [&_.top-task-analysis>*:last-child::before]:font-bold [&_.top-task-analysis>*:last-child::before]:indent-10 [&_.top-task-analysis>*:last-child::before]:leading-[40px] [&_.top-task-analysis>*:last-child::before]:text-[hsl(var(--foreground))]"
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
