<script lang="ts" setup>
import { computed, ref } from 'vue';

import { useUserStore } from '@vben/stores';

import { Button, Input, message } from 'ant-design-vue';

import { useResetPwdLockStore } from '#/store/resetPwdLock';
import { useAuthStore } from '#/store/auth';

import { useNow } from './useNow';

const lockStore = useResetPwdLockStore();
const userStore = useUserStore();
const authStore = useAuthStore();

const { hour, month, minute, meridiem, year, day, week } = useNow(true);

const passwordNew = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const showErrMsg = ref(false);
const errMsg = ref('');

const userInfo = computed<any>(() => userStore.userInfo || {});
const isPwdInit = computed(() => Number(userInfo.value.pwdInit) === 0);
const isPwdExpired = computed(() => Boolean(userInfo.value.pwdFtimeFlag));
// 密码即将过期：用户可选择「以后再说」，仅关闭弹窗不登出
const isPwdExpiring = computed(() => Boolean(userInfo.value.pwdExpiringFlag));

const titleText = computed(() => {
  if (isPwdInit.value) return '首次登录，请修改密码';
  if (isPwdExpired.value) return '密码已过期，请修改密码';
  if (isPwdExpiring.value) return '密码即将过期，请修改密码';
  return '请修改密码';
});

async function handleSubmit() {
  showErrMsg.value = false;
  if (!passwordNew.value) {
    showErrMsg.value = true;
    errMsg.value = '请输入新密码';
    return;
  }
  if (passwordNew.value.length < 8 || passwordNew.value.length > 32) {
    showErrMsg.value = true;
    errMsg.value = '长度必需在8-32之间';
    return;
  }
  if (/[\u4e00-\u9fa5]/.test(passwordNew.value)) {
    showErrMsg.value = true;
    errMsg.value = '密码不能输入汉字';
    return;
  }
  if (passwordNew.value !== confirmPassword.value) {
    showErrMsg.value = true;
    errMsg.value = '两次输入的密码不一致';
    return;
  }

  loading.value = true;
  try {
    const res: any = await lockStore.unLock(passwordNew.value);
    if (res?.success) {
      message.success(res?.msg || '密码修改成功');
    } else {
      showErrMsg.value = true;
      errMsg.value = res?.msg || '修改失败';
    }
  } finally {
    loading.value = false;
  }
}

function goLogin() {
  // 主动登出，不带 redirect 地址
  authStore.logout(false);
  lockStore.resetLockInfo();
}

// 即将过期场景：只关闭修改密码弹窗，保持登录状态
function closeLockPage() {
  lockStore.resetLockInfo();
}
</script>

<template>
  <div
    class="fixed inset-0 z-[9999] flex h-screen w-screen items-center justify-center"
  >
    <transition name="fade-slide">
      <div class="absolute inset-0 flex items-center justify-center">
        <div class="rounded-lg bg-blue-400/40 p-10">
          <div class="text-center">
            <img
              :src="userInfo.avatar || userInfo.image"
              class="mx-auto w-[70px] rounded-full"
              alt=""
            />
            <p class="mt-1 font-medium text-[#bababa]">
              {{ userInfo.realName }}
            </p>
          </div>

          <div class="title mt-4 text-center text-[#ececec]">
            <h2>{{ titleText }}</h2>
            <p class="text-sm opacity-80">为了您的账户安全，请设置一个新的密码</p>
          </div>

          <div class="mx-auto mt-6 w-[320px]">
            <Input.Password
              v-model:value="passwordNew"
              placeholder="新密码"
              autocomplete="off"
              class="mb-4"
            />
            <Input.Password
              v-model:value="confirmPassword"
              placeholder="确认密码"
              autocomplete="off"
              @keyup.enter="handleSubmit"
            />
          </div>

          <div
            v-if="showErrMsg"
            class="mt-3 text-center text-sm text-red-500"
          >
            {{ errMsg }}
          </div>

          <div class="mt-6 flex items-center justify-center gap-3">
            <Button :disabled="loading" @click="isPwdExpiring ? closeLockPage() : goLogin()">
              {{ isPwdExpiring ? '以后再说' : '返回登录' }}
            </Button>
            <Button type="primary" :loading="loading" @click="handleSubmit">
              重置密码
            </Button>
          </div>
        </div>

        <div
          class="absolute bottom-5 w-full text-center text-2xl text-gray-300"
        >
          <div class="mb-4 text-5xl">
            {{ hour }}:{{ minute }}
            <span class="text-3xl">{{ meridiem }}</span>
          </div>
          <div>{{ year }}/{{ month }}/{{ day }} {{ week }}</div>
        </div>
      </div>
    </transition>
  </div>
</template>
