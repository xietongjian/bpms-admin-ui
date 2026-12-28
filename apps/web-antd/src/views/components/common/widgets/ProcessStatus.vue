<script lang="ts" setup>
/**
 * 流程实例状态
 */
// oxlint-disable-next-line import/consistent-type-specifier-style
import type { PropType } from 'vue';

import { computed, defineProps } from 'vue';

import { Badge } from 'ant-design-vue';

import approveStatusBgSvg from '#/assets/images/approve-status-bg.svg';
const props = defineProps({
  status: {
    type: String as PropType<
      | 'applying'
      | 'BJ'
      | 'draft'
      | 'end'
      | 'JQ'
      | 'revoke'
      | 'SPZ'
      | 'ZZ'
      | 'zz'
    >,
    default: 'draft',
  },
  statusName: {
    type: String,
    default: '-',
  },
  type: {
    type: String,
    default: 'text',
  },
});

const statusStyle = computed(() => {
  return getApproveStatusIcon();
});

function getApproveStatusIcon() {
  if (['applying', 'SPZ'].includes(props.status)) return 'processing';
  if (['BJ', 'end'].includes(props.status)) return 'success';
  if (['JQ', 'revoke'].includes(props.status)) return 'warning';
  if (['ZZ', 'zz'].includes(props.status)) return 'error';
  return 'default';
}
</script>

<template>
  <div
    v-if="type === 'icon'"
    class="!w-[120px] !h-[120px] flex items-center justify-center"
  >
    <img
      :alt="statusName"
      :title="statusName"
      :src="approveStatusBgSvg"
      :class="statusFilterClass"
    />
    <span
      class="absolute rotate-[0.258rad] top-[48%] left-[50%] transform -translate-x-1/2 -translate-y-1/2 text-[20px]"
    >
      {{ statusName }}
    </span>
  </div>
  <div v-else-if="type === 'text'">
    <Badge :status="statusStyle" :text="statusName" />
  </div>
  <div v-else>未知状态</div>
</template>
