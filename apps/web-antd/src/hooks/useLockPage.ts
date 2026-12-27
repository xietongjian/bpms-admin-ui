import { watch } from 'vue';

import { useAccessStore, useUserStore } from '@vben/stores';

import { useResetPwdLockStore } from '#/store/resetPwdLock';

/**
 * 首次登录（pwdInit === 0）或密码已过期（pwdFtimeFlag）时，弹出全屏修改密码锁。
 * 供布局在挂载时调用一次即可。
 */
export function useLockPage() {
  const accessStore = useAccessStore();
  const userStore = useUserStore();
  const resetPwdLockStore = useResetPwdLockStore();

  function checkResetPwd() {
    if (!accessStore.accessToken) {
      resetPwdLockStore.resetLockInfo();
      return;
    }
    const userInfo: any = userStore.userInfo || {};
    const { pwdInit, pwdFtimeFlag } = userInfo;
    // 判断是否为初始化密码或已过期
    if (Number(pwdInit) === 0 || pwdFtimeFlag) {
      resetPwdLockStore.setLockInfo({ isLock: true, pwd: undefined });
    } else {
      resetPwdLockStore.resetLockInfo();
    }
  }

  // 只依赖 token 与用户信息，避免 setLockInfo/resetLockInfo 触发自身导致死循环
  watch(
    () => [accessStore.accessToken, userStore.userInfo] as const,
    () => checkResetPwd(),
    { immediate: true },
  );
}
