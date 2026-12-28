<script setup lang="ts">
import type { VbenFormProps } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';
import type { JobInfoItem } from '#/api/base/job';

import { ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  message,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  changeJobStatus,
  deleteJob,
  getJobPage,
  triggerJob,
} from '#/api/base/job';

import JobFormModal from './JobFormModal.vue';
import JobLogDrawer from './JobLogDrawer.vue';
import {
  JOB_LOG_STATUS_COLOR,
  JOB_LOG_STATUS_TEXT,
  listColumns,
  searchFormSchema,
} from './job.data';

const formModalRef = ref();
const logDrawerRef = ref();
const triggerLoadingId = ref('');
const statusLoadingId = ref('');

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: { labelWidth: 60 },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: { show: false },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  columns: listColumns,
  columnConfig: { resizable: true },
  height: 'auto',
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getJobPage({
          pageNum: page.currentPage,
          pageSize: page.pageSize,
          keyword: formValues?.keyword?.trim() || undefined,
          status: formValues?.status,
        });
      },
    },
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({ formOptions, gridOptions });

function openCreate() {
  formModalRef.value?.setData({});
  formModalRef.value?.open();
}

function openEdit(record: JobInfoItem) {
  formModalRef.value?.setData(record);
  formModalRef.value?.open();
}

function openLogs(record: JobInfoItem) {
  logDrawerRef.value?.setData(record);
  logDrawerRef.value?.open();
}

async function remove(record: JobInfoItem) {
  if (!record.id) return;
  await deleteJob(record.id);
  message.success('定时任务已删除');
  await tableApi.reload();
}

async function toggleStatus(record: JobInfoItem) {
  if (!record.id) return;
  const nextStatus = record.status === 1 ? 0 : 1;
  statusLoadingId.value = record.id;
  try {
    await changeJobStatus(record.id, nextStatus);
    message.success(nextStatus === 1 ? '任务已启用' : '任务已停用');
    await tableApi.reload();
  } finally {
    statusLoadingId.value = '';
  }
}

async function trigger(record: JobInfoItem) {
  if (!record.id) return;
  triggerLoadingId.value = record.id;
  try {
    await triggerJob(record.id);
    message.success('任务已提交执行，稍后可在执行记录中查看结果');
  } finally {
    triggerLoadingId.value = '';
  }
}

function formatDateTime(value?: string): string {
  if (!value) return '-';
  return String(value).replace('T', ' ');
}
</script>

<template>
  <Page>
    <div class="flex h-full flex-col gap-3">
      <div class="flex items-start justify-between gap-4">
        <div>
          <div class="text-lg font-semibold leading-7 text-foreground">定时任务配置</div>
          <div class="mt-1 text-xs leading-5 text-muted-foreground">
            统一管理后台定时任务，支持动态调整 Cron、启停、手动触发和查看执行记录
          </div>
        </div>
        <Space :size="8" class="shrink-0">
          <Button @click="tableApi.reload()">
            <template #icon><IconifyIcon icon="ant-design:reload-outlined" /></template>
            刷新
          </Button>
          <Button type="primary" @click="openCreate">
            <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
            新增任务
          </Button>
        </Space>
      </div>

      <BasicTable>
        <template #jobName="{ row }">
          <span class="font-semibold text-foreground">{{ row.jobName }}</span>
        </template>
        <template #jobCode="{ row }">
          <code class="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
            {{ row.jobCode }}
          </code>
        </template>
        <template #cronExpression="{ row }">
          <code
            v-if="row.cronExpression"
            class="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground"
          >
            {{ row.cronExpression }}
          </code>
          <span v-else class="text-muted-foreground">未配置</span>
        </template>
        <template #status="{ row }">
          <Tag :color="row.status === 1 ? 'green' : 'default'">
            {{ row.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template #lastRunTime="{ row }">
          <div v-if="row.lastRunTime" class="flex flex-col gap-0.5">
            <span>{{ formatDateTime(row.lastRunTime) }}</span>
            <Tag
              v-if="row.lastRunStatus"
              :color="JOB_LOG_STATUS_COLOR[row.lastRunStatus] || 'default'"
              class="w-fit"
            >
              {{ JOB_LOG_STATUS_TEXT[row.lastRunStatus] || row.lastRunStatus }}
            </Tag>
          </div>
          <span v-else class="text-muted-foreground">-</span>
        </template>
        <template #nextRunTime="{ row }">
          {{ formatDateTime(row.nextRunTime) }}
        </template>
        <template #action="{ row }">
          <div @click.stop>
            <Space :size="2">
              <Popconfirm
                ok-text="执行"
                cancel-text="取消"
                :title="`确认执行「${row.jobName}」？`"
                @confirm="trigger(row)"
              >
                <Tooltip title="立即执行">
                  <Button
                    type="text"
                    size="small"
                    :loading="triggerLoadingId === row.id"
                  >
                    <template #icon>
                      <IconifyIcon icon="ant-design:play-circle-outlined" />
                    </template>
                  </Button>
                </Tooltip>
              </Popconfirm>
              <Tooltip title="执行记录">
                <Button type="text" size="small" @click="openLogs(row)">
                  <template #icon>
                    <IconifyIcon icon="ant-design:history-outlined" />
                  </template>
                </Button>
              </Tooltip>
              <Tooltip title="编辑">
                <Button type="text" size="small" @click="openEdit(row)">
                  <template #icon>
                    <IconifyIcon icon="ant-design:edit-outlined" />
                  </template>
                </Button>
              </Tooltip>
              <Popconfirm
                ok-text="确认"
                cancel-text="取消"
                :title="row.status === 1 ? '确认停用这个定时任务吗？' : '确认启用这个定时任务吗？'"
                @confirm="toggleStatus(row)"
              >
                <Tooltip :title="row.status === 1 ? '停用' : '启用'">
                  <Button
                    type="text"
                    size="small"
                    :loading="statusLoadingId === row.id"
                  >
                    <template #icon>
                      <IconifyIcon
                        :icon="
                          row.status === 1
                            ? 'ant-design:stop-outlined'
                            : 'ant-design:check-circle-outlined'
                        "
                      />
                    </template>
                  </Button>
                </Tooltip>
              </Popconfirm>
              <Popconfirm
                ok-text="确认"
                cancel-text="取消"
                title="确认删除这个定时任务吗？执行记录会保留"
                @confirm="remove(row)"
              >
                <Tooltip title="删除">
                  <Button type="text" size="small" danger>
                    <template #icon>
                      <IconifyIcon icon="ant-design:delete-outlined" />
                    </template>
                  </Button>
                </Tooltip>
              </Popconfirm>
            </Space>
          </div>
        </template>
      </BasicTable>

      <JobFormModal ref="formModalRef" @on-success="tableApi.reload()" />
      <JobLogDrawer ref="logDrawerRef" />
    </div>
  </Page>
</template>
