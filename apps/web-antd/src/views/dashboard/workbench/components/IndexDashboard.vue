<template>
  <div
    class="flex h-full min-h-0 flex-col overflow-hidden rounded border border-border bg-card p-3 text-card-foreground"
  >
    <div class="mb-2 flex flex-none items-center justify-between whitespace-nowrap">
      <span class="text-[15px] font-bold text-foreground">我的效率看板</span>
      <Select
        v-model:value="timeMode"
        class="w-[100px]"
        @change="queryEfficiency"
      >
        <SelectOption value="WEEK">本周</SelectOption>
        <SelectOption value="MONTH">本月</SelectOption>
        <SelectOption value="YEAR">本年</SelectOption>
      </Select>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto pr-1">
      <div v-if="stats.motivationalPhrase" class="mb-2 text-sm text-blue-500 dark:text-blue-400">
        <p>「{{ stats.motivationalPhrase.phrase }}」</p>
        <p v-if="stats.motivationalPhrase.author" class="text-xs text-muted-foreground">
          — {{ stats.motivationalPhrase.author }}
        </p>
      </div>

      <div class="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <div class="rounded bg-blue-50 p-2 text-center dark:bg-blue-500/10">
          <p class="text-lg font-bold text-blue-600 dark:text-blue-400">
            {{ stats.maxDurationMsStr || '-' }}
          </p>
          <p class="text-xs text-muted-foreground">最长耗时</p>
        </div>
        <div class="rounded bg-green-50 p-2 text-center dark:bg-green-500/10">
          <p class="text-lg font-bold text-green-600 dark:text-green-400">
            {{ stats.minDurationMsStr || '-' }}
          </p>
          <p class="text-xs text-muted-foreground">最短耗时</p>
        </div>
        <div class="rounded bg-orange-50 p-2 text-center dark:bg-orange-500/10">
          <p class="text-lg font-bold text-orange-500 dark:text-orange-400">
            {{ stats.avgDurationMsStr || '-' }}
          </p>
          <p class="text-xs text-muted-foreground">平均耗时</p>
        </div>
        <div class="rounded bg-purple-50 p-2 text-center dark:bg-purple-500/10">
          <p class="text-lg font-bold text-purple-600 dark:text-purple-400">
            {{ stats.taskCount || 0 }}次
          </p>
          <p class="text-xs text-muted-foreground">任务总数</p>
        </div>
      </div>

      <Divider class="!my-3" />

      <div class="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <div class="rounded border border-border p-2 text-center">
          <p class="text-base font-semibold text-foreground">{{ motto.dayTaskcount || 0 }}次</p>
          <p class="text-xs text-muted-foreground">今日已办</p>
        </div>
        <div class="rounded border border-border p-2 text-center">
          <p class="text-base font-semibold text-foreground">{{ motto.weekTaskcount || 0 }}次</p>
          <p class="text-xs text-muted-foreground">本周已办</p>
        </div>
        <div class="rounded border border-border p-2 text-center">
          <p class="text-base font-semibold text-foreground">{{ motto.monthTaskcount || 0 }}次</p>
          <p class="text-xs text-muted-foreground">本月已办</p>
        </div>
        <div class="rounded border border-border p-2 text-center">
          <p class="text-base font-semibold text-foreground">{{ motto.yearTaskcount || 0 }}次</p>
          <p class="text-xs text-muted-foreground">本年已办</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Divider, Select, SelectOption } from 'ant-design-vue';

import { countUserTask, countUserTaskEfficiency } from '#/api/process/process';

defineOptions({ name: 'IndexDashboard' });

const timeMode = ref('WEEK');
const stats = ref<Record<string, any>>({});
const motto = ref<Record<string, any>>({});

onMounted(() => {
  queryEfficiency();
  queryCountUserTask();
});

async function queryEfficiency() {
  try {
    const res = await countUserTaskEfficiency({ type: timeMode.value });
    stats.value = res || {};
  } catch (error) {
    console.error(error);
  }
}

async function queryCountUserTask() {
  try {
    const res = await countUserTask({});
    motto.value = res || {};
  } catch (error) {
    console.error(error);
  }
}
</script>
