<script lang="ts" setup>
import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  MinusCircleOutlined,
  RollbackOutlined,
  SyncOutlined,
} from '@ant-design/icons-vue';
import { Tag } from 'ant-design-vue';

const props = defineProps({
  value: {
    type: String,
    default: '',
  },
  text: {
    type: String,
    default: '',
  },
});
</script>
<template>
  <!--
    DRAFT("draft", "草稿"),
    REVOKE("revoke", "撤回"),
    APPLYING("applying", "审批中"),
    ZZ("zz", "终止"),
    BACK("back", "驳回"),
    END("end", "结束");
  -->
  <Tag v-if="value === 'applying' || value === 'revoke'" color="#0096F5">
    <template #icon>
      <SyncOutlined :spin="true" />
    </template>
    <span>{{ text }}</span>
  </Tag>
  <Tag v-else-if="value === 'back'" color="#FAAD14">
    <template #icon>
      <RollbackOutlined />
    </template>
    <span>{{ text }}</span>
  </Tag>
  <Tag v-else-if="value === 'zz'" color="#FF0000">
    <template #icon>
      <MinusCircleOutlined />
    </template>
    <span>{{ text }}</span>
  </Tag>
  <Tag v-else-if="value === 'end'" color="#00D7B7">
    <template #icon>
      <CheckCircleOutlined />
    </template>
    <span>{{ text }}</span>
  </Tag>
  <Tag v-else color="default">
    <template #icon>
      <ExclamationCircleOutlined />
    </template>
    <span>{{ text }}</span>
  </Tag>
</template>
