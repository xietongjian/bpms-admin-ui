<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { useUserStore } from '@vben/stores';

import { Button, message, Popconfirm, Popover, Textarea } from 'ant-design-vue';

import { reminderTask } from '#/api/process/process';
import { EmpInfo } from '#/views/components/EmpInfo';

export type SendToPersonalList = {
  code: string;
  name: string;
};

const props = defineProps({
  procInstId: {
    type: String,
  },
  sendToPersonalList: {
    type: Array<SendToPersonalList>,
    default: () => [],
  },
});

const reminderMsg = ref('');
const reminderMsgStatus = ref<'' | 'error'>('');

// 催办弹窗人员列表：超过 3 人时仅展示前 3 人，其余用「等x人」折叠，悬浮展示剩余人员
const approverDisplayMax = 3;
const displayApproverList = computed(() =>
  (props.sendToPersonalList || []).slice(0, approverDisplayMax),
);
const restApproverList = computed(() =>
  (props.sendToPersonalList || []).slice(approverDisplayMax),
);
const restApproverCount = computed(() =>
  Math.max((props.sendToPersonalList || []).length - approverDisplayMax, 0),
);

const userStore = useUserStore();

// 催办按钮显示逻辑：当前待办人列表非空，且当前登录人不在待办人列表中（不允许催办自己）
const canReminder = computed(() => {
  const approverList = props.sendToPersonalList || [];
  const { userNo } = userStore.userInfo ?? {};
  return (
    approverList.length > 0 &&
    !approverList.some((item) => item.code === userNo)
  );
});

function handleOpenChange(open: boolean) {
  if (open) {
    reminderMsgStatus.value = '';
  }
}

watch(reminderMsg, (value) => {
  reminderMsgStatus.value = value ? '' : 'error';
});

// 催办
async function handleReminder() {
  if (!reminderMsg.value) {
    reminderMsgStatus.value = 'error';
    throw new Error('请输入催办内容！');
  }
  const { success, msg } = await reminderTask({
    processInstanceId: props.procInstId,
    message: reminderMsg.value,
  });
  if (success) {
    reminderMsg.value = '';
    message.success(msg);
  } else {
    message.error(msg);
  }
}
</script>

<template>
  <Popconfirm
    v-if="canReminder"
    ok-text="确定"
    cancel-text="关闭"
    @confirm="handleReminder"
    placement="bottomRight"
    @open-change="handleOpenChange"
  >
    <template #title>
      <div
        class="!text-md font-normal w-full flex flex-row gap-1 flex-wrap items-center"
      >
        <span v-if="sendToPersonalList && sendToPersonalList.length > 0"
          >向</span
        >
        <EmpInfo
          v-for="item in displayApproverList"
          :key="item.code"
          :no="item.code"
          :name="item.name"
        >
          <span class="text-blue-500 flex flex-row gap-1">{{ item.name }}</span>
        </EmpInfo>
        <Popover
          v-if="restApproverCount > 0"
          trigger="hover"
          placement="top"
          :overlay-style="{ zIndex: 3000 }"
        >
          <template #content>
            <div class="approver-rest-list">
              <EmpInfo
                v-for="item in restApproverList"
                :key="item.code"
                :no="item.code"
                :name="item.name"
              >
                <span class="text-blue-500 flex flex-row gap-1">{{
                  item.name
                }}</span>
              </EmpInfo>
            </div>
          </template>
          <span class="text-blue-500 cursor-pointer whitespace-nowrap">
            等 {{ restApproverCount }} 人
          </span>
        </Popover>
        发送催办消息
      </div>
    </template>
    <template #description>
      <Textarea
        :status="reminderMsgStatus"
        v-model:value="reminderMsg"
        :autosize="{ minRows: 2, maxRows: 6 }"
        class="w-[400px]"
        placeholder="请输入催办内容"
        allow-clear
      />
    </template>
    <div>
      <slot>
        <Button type="primary">催办</Button>
      </slot>
    </div>
  </Popconfirm>
</template>

<style lang="scss">
// 催办弹窗「等x人」悬浮展示剩余人员列表
.approver-rest-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 240px;
  overflow-y: auto;
  min-width: 120px;
  padding-right: 2px;

  &::-webkit-scrollbar {
    width: 4px;
    height: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background-color: rgba(0, 0, 0, 0.2);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-track {
    background-color: transparent;
  }
}
</style>
