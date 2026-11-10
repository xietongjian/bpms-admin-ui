<template>
  <div class="flex h-full flex-col rounded bg-white p-3">
    <div class="mb-2 flex items-center justify-between">
      <span class="text-[15px] font-bold">我的效率看板</span>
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

    <div v-if="stats.motivationalPhrase" class="mb-2 text-sm text-blue-500">
      <p>「{{ stats.motivationalPhrase.phrase }}」</p>
      <p v-if="stats.motivationalPhrase.author" class="text-xs text-gray-400">
        — {{ stats.motivationalPhrase.author }}
      </p>
    </div>

    <div class="grid grid-cols-2 gap-2 xl:grid-cols-4">
      <div class="rounded bg-blue-50 p-2 text-center">
        <p class="text-lg font-bold text-blue-600">
          {{ stats.maxDurationMsStr || '-' }}
        </p>
        <p class="text-xs text-gray-500">最长耗时</p>
      </div>
      <div class="rounded bg-green-50 p-2 text-center">
        <p class="text-lg font-bold text-green-600">
          {{ stats.minDurationMsStr || '-' }}
        </p>
        <p class="text-xs text-gray-500">最短耗时</p>
      </div>
      <div class="rounded bg-orange-50 p-2 text-center">
        <p class="text-lg font-bold text-orange-500">
          {{ stats.avgDurationMsStr || '-' }}
        </p>
        <p class="text-xs text-gray-500">平均耗时</p>
      </div>
      <div class="rounded bg-purple-50 p-2 text-center">
        <p class="text-lg font-bold text-purple-600">
          {{ stats.taskCount || 0 }}次
        </p>
        <p class="text-xs text-gray-500">任务总数</p>
      </div>
    </div>

    <Divider class="!my-3" />

    <div class="grid grid-cols-2 gap-2 xl:grid-cols-4">
      <div class="rounded border p-2 text-center">
        <p class="text-base font-semibold">{{ motto.dayTaskcount || 0 }}次</p>
        <p class="text-xs text-gray-500">今日已办</p>
      </div>
      <div class="rounded border p-2 text-center">
        <p class="text-base font-semibold">{{ motto.weekTaskcount || 0 }}次</p>
        <p class="text-xs text-gray-500">本周已办</p>
      </div>
      <div class="rounded border p-2 text-center">
        <p class="text-base font-semibold">{{ motto.monthTaskcount || 0 }}次</p>
        <p class="text-xs text-gray-500">本月已办</p>
      </div>
      <div class="rounded border p-2 text-center">
        <p class="text-base font-semibold">{{ motto.yearTaskcount || 0 }}次</p>
        <p class="text-xs text-gray-500">本年已办</p>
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
