<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';
import type { JobInfoItem } from '#/api/base/job';

import { nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { Button, RadioButton, RadioGroup, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getJobLogs } from '#/api/base/job';

import {
  JOB_LOG_STATUS_COLOR,
  JOB_LOG_STATUS_OPTIONS,
  JOB_LOG_STATUS_TEXT,
  JOB_TRIGGER_TYPE_TEXT,
  logColumns,
} from './job.data';

const currentJob = ref<JobInfoItem | null>(null);
const logStatus = ref('');

const gridOptions: VxeGridProps = {
  columns: logColumns,
  height: 'auto',
  minHeight: 420,
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    autoLoad: false,
    ajax: {
      query: async ({ page }) => {
        if (!currentJob.value?.id) {
          return { rows: [], total: 0 };
        }
        return await getJobLogs(currentJob.value.id, {
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          logStatus: logStatus.value || undefined,
        });
      },
    },
  },
};

const [BasicGrid, gridApi] = useVbenVxeGrid({ gridOptions });

const [BasicDrawer, drawerApi] = useVbenDrawer({
  class: 'w-[980px]',
  onCancel() {
    drawerApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const record = drawerApi.getData<JobInfoItem | undefined>();
    currentJob.value = record || null;
    logStatus.value = '';
    drawerApi.setState({
      title: `执行记录${record?.jobName ? ` - ${record.jobName}` : ''}`,
    });
    void nextTick(() => gridApi.query());
  },
});

function handleStatusChange() {
  void gridApi.query();
}

function formatDateTime(value?: string): string {
  if (!value) return '-';
  return String(value).replace('T', ' ');
}

function formatDuration(duration?: number): string {
  if (duration === undefined || duration === null) return '-';
  return duration >= 1000 ? `${(duration / 1000).toFixed(2)} s` : `${duration} ms`;
}

defineExpose(drawerApi);
</script>

<template>
  <BasicDrawer>
    <div class="flex h-full flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <RadioGroup
          v-model:value="logStatus"
          button-style="solid"
          @change="handleStatusChange"
        >
          <RadioButton
            v-for="option in JOB_LOG_STATUS_OPTIONS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </RadioButton>
        </RadioGroup>
        <Button @click="gridApi.query()">刷新</Button>
      </div>
      <BasicGrid class="min-h-0 flex-1">
        <template #startTime="{ row }">
          {{ formatDateTime(row.startTime) }}
        </template>
        <template #triggerType="{ row }">
          {{ JOB_TRIGGER_TYPE_TEXT[row.triggerType] || row.triggerType || '-' }}
        </template>
        <template #status="{ row }">
          <Tag :color="JOB_LOG_STATUS_COLOR[row.status] || 'default'">
            {{ JOB_LOG_STATUS_TEXT[row.status] || row.status }}
          </Tag>
        </template>
        <template #durationMs="{ row }">
          {{ formatDuration(row.durationMs) }}
        </template>
        <template #instanceId="{ row }">
          <code class="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
            {{ row.instanceId || '-' }}
          </code>
        </template>
        <template #message="{ row }">
          <div class="flex flex-col gap-0.5">
            <span>{{ row.message || '-' }}</span>
            <span v-if="row.errorMessage" class="text-xs text-red-500">
              {{ row.errorMessage }}
            </span>
          </div>
        </template>
      </BasicGrid>
    </div>
  </BasicDrawer>
</template>
