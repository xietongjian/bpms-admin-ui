<script lang="ts" setup>
import { computed } from 'vue';

import { useUserStore } from '@vben/stores';

import { Tag } from 'ant-design-vue';

import { useResetPwdLockStore } from '#/store/resetPwdLock';

defineOptions({ name: 'PasswordExpireAction' });

const resetPwdLockStore = useResetPwdLockStore();
const userStore = useUserStore();

// 仅当用户的密码即将过期时才显示提示
const getShowPasswordExpireTip = computed(
  () => !!userStore.userInfo?.pwdExpiringFlag,
);
/**
 * 复用「首次登录 / 密码过期」的 LockPage 全屏修改密码流程。
 * LockPage 会根据 userInfo.pwdInit / pwdFtimeFlag / pwdExpiringFlag 显示对应标题，
 * 提交时走 lockStore.unLock() -> expiredResetPassword()，成功后自动解锁。
 */
function openResetPwdLock() {
  resetPwdLockStore.setLockInfo({ isLock: true, pwd: undefined });
}
</script>

<template>
  <Tag
    v-if="getShowPasswordExpireTip"
    color="#f50"
    class="cursor-pointer"
    @click="openResetPwdLock"
  >
    密码即将过期
  </Tag>
</template>
