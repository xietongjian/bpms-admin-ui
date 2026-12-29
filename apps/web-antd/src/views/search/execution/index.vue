<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getListByPage } from '#/api/search/execution';

import {
  columns,
  processCategoryMap,
  processStatusMap,
  searchFormSchema,
} from './execution.data';

const formOptions: VbenFormProps = {
  actionLayout: 'inline',
  actionPosition: 'left',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  commonConfig: {
    labelWidth: 60,
  },
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
  showCollapseButton: false,
  submitOnEnter: true,
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
};

const gridOptions: VxeGridProps = {
  border: false,
  columnConfig: { resizable: true },
  columns,
  height: 'auto',
  keepSource: true,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getListByPage({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },
  },
  stripe: true,
};

const [Grid] = useVbenVxeGrid({ formOptions, gridOptions });
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="流程实例查询">
      <template #processStatus="{ row }">
        <Tag :color="processStatusMap[row.processStatus]?.color">
          {{
            processStatusMap[row.processStatus]?.label ||
            row.processStatus ||
            '-'
          }}
        </Tag>
      </template>
      <template #processCategory="{ row }">
        <Tag :color="processCategoryMap[row.processCategory]?.color">
          {{
            processCategoryMap[row.processCategory]?.label ||
            row.processCategory ||
            '-'
          }}
        </Tag>
      </template>
    </Grid>
  </Page>
</template>
