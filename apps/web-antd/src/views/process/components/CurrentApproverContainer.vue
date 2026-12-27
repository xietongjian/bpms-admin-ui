<template>
  <div>
    <template v-if="hasApprovers">
      <!-- 组数量超过2个时，显示前2组，其余用popover显示 -->
      <template v-if="approverGroups.length > 2">
        <div class="flex flex-wrap items-center gap-3">
          <!-- 显示前2组 -->
          <template
            v-for="group in approverGroups.slice(0, 2)"
            :key="group.activityId"
          >
            <div class="flex items-center gap-1">
              <span>{{ group.taskName }}</span>
              (
              <span
                v-for="(item, index) in group.approvers.slice(0, 2)"
                :key="item.code"
              >
                <EmpInfo :no="item.code" :name="item.name">
                  <TypographyLink>
                    {{ item.name }}
                  </TypographyLink>
                </EmpInfo>
                <span v-if="index < Math.min(group.approvers.length, 2) - 1">
                  ,
                </span>
              </span>
              <span v-if="group.approvers.length > 2">
                <Popover placement="top">
                  <template #content>
                    <div class="flex flex-col gap-1 p-1">
                      <div
                        v-for="item in group.approvers.slice(2)"
                        :key="item.code"
                        class="whitespace-nowrap"
                      >
                        <EmpInfo :no="item.code" :name="item.name">
                          <TypographyLink>
                            {{ item.name }}
                          </TypographyLink>
                        </EmpInfo>
                      </div>
                    </div>
                  </template>
                  <span
                    class="cursor-pointer text-gray-500 hover:text-blue-500"
                  >
                    等{{ group.approvers.length }}人
                  </span>
                </Popover>
              </span>
              )
            </div>
          </template>

          <!-- 剩余组的popover -->
          <Popover placement="bottom">
            <template #content>
              <div class="flex flex-col gap-2 p-2">
                <div
                  v-for="group in approverGroups.slice(2)"
                  :key="group.activityId"
                  class="flex items-center gap-2"
                >
                  <span>{{ group.taskName }}</span>
                  (
                  <span
                    class="flex flex-wrap items-center gap-1 text-xs text-gray-600"
                  >
                    <template
                      v-for="(item, index) in group.approvers"
                      :key="item.code"
                    >
                      <EmpInfo :no="item.code" :name="item.name">
                        <TypographyLink>
                          {{ item.name }}
                        </TypographyLink>
                      </EmpInfo>
                      <span v-if="index < group.approvers.length - 1">、</span>
                    </template>
                  </span>
                  )
                </div>
              </div>
            </template>
            <TypographyLink>
              +{{ approverGroups.length - 2 }}组
            </TypographyLink>
          </Popover>
        </div>
      </template>

      <!-- 组数量不超过2个时，直接显示所有组 -->
      <template v-else>
        <div class="flex flex-wrap items-center gap-3">
          <div
            v-for="group in approverGroups"
            :key="group.activityId"
            class="flex items-center gap-1"
          >
            <span class="text-sm">{{ group.taskName }}</span>
            (
            <span
              v-for="(item, index) in group.approvers.slice(0, 2)"
              :key="item.code"
            >
              <EmpInfo :no="item.code" :name="item.name">
                <TypographyLink>
                  {{ item.name }}
                </TypographyLink>
              </EmpInfo>
              <span v-if="index < Math.min(group.approvers.length, 2) - 1">
                ,
              </span>
            </span>
            <span v-if="group.approvers.length > 2">
              <Popover placement="top">
                <template #content>
                  <div class="flex flex-col gap-1 p-1">
                    <div
                      v-for="item in group.approvers.slice(2)"
                      :key="item.code"
                      class="whitespace-nowrap"
                    >
                      <EmpInfo :no="item.code" :name="item.name">
                        <TypographyLink>
                          {{ item.name }}
                        </TypographyLink>
                      </EmpInfo>
                    </div>
                  </div>
                </template>
                <span class="cursor-pointer text-gray-500 hover:text-blue-500">
                  等{{ group.approvers.length }}人
                </span>
              </Popover>
            </span>
            )
          </div>
        </div>
      </template>
    </template>

    <template v-else>
      <span class="text-gray-400">-</span>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';

import { Popover, TypographyLink } from 'ant-design-vue';

import { EmpInfo } from '#/views/components/EmpInfo';

const props = defineProps({
  currentApprovers: {
    type: Array,
    default: () => [],
  },
});

// 按 currActivityId 分组
const approverGroups = computed(() => {
  if (!props.currentApprovers?.length) {
    return [];
  }

  const groups: Record<string, any> = {};

  props.currentApprovers.forEach((item: any) => {
    if (item.type !== 'user') {
      return;
    }

    const key = item.currActivityId;
    if (!groups[key]) {
      groups[key] = {
        activityId: item.currActivityId,
        taskName: item.currTaskName,
        approvers: [],
      };
    }
    groups[key].approvers.push(item);
  });

  return Object.values(groups);
});

const hasApprovers = computed(() => approverGroups.value.length > 0);
</script>
