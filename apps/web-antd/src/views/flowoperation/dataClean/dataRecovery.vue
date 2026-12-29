<script lang="ts" setup>
import { ref } from 'vue';

import { HeatMapOutlined } from '@ant-design/icons-vue';
import {
  Alert,
  Button,
  Card,
  Input,
  message,
  Modal,
  Space,
} from 'ant-design-vue';

import { updateApplyingTaskAssignee } from '#/api/flowoperation/dataClean';
import PersonalSelectorModal from '#/components/selector/personal-selector/PersonalSelectorModal.vue';
import { PerEnum } from '#/enums/perEnum';

const PerPrefix = 'DataClean:';

const loading = ref(false);
const oldAssignee = ref<any>(null);
const newAssignee = ref<any>(null);
const selectorModalRef = ref();
const selectorTarget = ref<'new' | 'old'>('old');

function openSelector(target: 'new' | 'old') {
  selectorTarget.value = target;
  selectorModalRef.value?.setState({
    title: target === 'old' ? '选择变更前处理人' : '选择变更后处理人',
  });
  selectorModalRef.value?.open();
}

function handlePersonalChange(selected: Array<any>) {
  if (!selected?.length) return;
  const target = selectorTarget.value === 'old' ? oldAssignee : newAssignee;
  target.value = selected[0];
}

async function handleExecute() {
  if (!oldAssignee.value || !newAssignee.value) {
    message.warning('请选择变更前与变更后处理人！');
    return;
  }
  Modal.confirm({
    iconType: 'warning',
    title: '提示',
    content: '批量变更处理人为不可逆操作，确定要执行吗？',
    okButtonProps: { danger: true },
    onOk: async () => {
      loading.value = true;
      try {
        const { success, msg } = await updateApplyingTaskAssignee({
          oldAssignee: oldAssignee.value.code,
          newAssignee: newAssignee.value.code,
        });
        if (success) {
          message.success(msg);
          oldAssignee.value = null;
          newAssignee.value = null;
        } else {
          message.error(msg);
        }
      } finally {
        loading.value = false;
      }
    },
  });
}
</script>

<template>
  <div>
    <Alert type="warning" show-icon>
      <template #icon>
        <HeatMapOutlined class="text-destructive" />
      </template>
      <template #description>
        功能说明：
        <p>根据已知条件批量修复在途流程数据</p>
        温馨提示：
        <p>数据变更不可逆，操作请慎重！</p>
      </template>
    </Alert>

    <Card class="!mt-4" title="批量变更在途任务处理人">
      <Space direction="vertical" class="w-full" :size="12">
        <div class="flex items-center gap-2">
          <span class="w-[150px] shrink-0 text-right text-foreground">变更前处理人</span>
          <Input
            :value="oldAssignee?.name || oldAssignee?.code || ''"
            readonly
            placeholder="请选择变更前处理人"
            class="flex-1"
          />
          <Button @click="openSelector('old')">选择</Button>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-[150px] shrink-0 text-right text-foreground">变更后处理人</span>
          <Input
            :value="newAssignee?.name || newAssignee?.code || ''"
            readonly
            placeholder="请选择变更后处理人"
            class="flex-1"
          />
          <Button @click="openSelector('new')">选择</Button>
        </div>
      </Space>
      <div class="p-4 pl-[150px] pt-0">
        <Button
          v-access:code="PerPrefix + PerEnum.UPDATE"
          :loading="loading"
          danger
          @click="handleExecute"
        >
          开始执行
        </Button>
      </div>
    </Card>
    <PersonalSelectorModal
      ref="selectorModalRef"
      @change="handlePersonalChange"
    />
  </div>
</template>
