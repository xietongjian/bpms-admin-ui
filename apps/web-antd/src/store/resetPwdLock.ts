import { ref } from 'vue';

import { defineStore } from 'pinia';

import { expiredResetPassword } from '#/api/sys/user';
import { useAuthStore } from '#/store/auth';

export interface ResetPwdLockInfo {
  /** 是否锁定（展示全屏修改密码页） */
  isLock: boolean;
  pwd?: string;
}

const RESET_PWD_LOCK_INFO_KEY = 'RESET__PWD__LOCK__INFO__KEY__';

function getCachedLockInfo(): ResetPwdLockInfo | null {
  try {
    const raw = localStorage.getItem(RESET_PWD_LOCK_INFO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as ResetPwdLockInfo;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * 首次登录 / 密码过期 / 密码即将过期 的强制修改密码锁
 */
export const useResetPwdLockStore = defineStore('reset-pwd-lock', () => {
  const lockInfo = ref<ResetPwdLockInfo | null>(getCachedLockInfo());

  function setLockInfo(info: Partial<ResetPwdLockInfo>) {
    lockInfo.value = Object.assign({}, lockInfo.value, info) as ResetPwdLockInfo;
    localStorage.setItem(
      RESET_PWD_LOCK_INFO_KEY,
      JSON.stringify(lockInfo.value),
    );
  }

  function resetLockInfo() {
    localStorage.removeItem(RESET_PWD_LOCK_INFO_KEY);
    lockInfo.value = null;
  }

  /**
   * 提交新密码，成功后解锁并刷新用户信息（使 pwdInit / pwdFtimeFlag 等标记更新）
   */
  async function unLock(password?: string) {
    try {
      const res: any = await expiredResetPassword({ password });
      if (res?.success) {
        resetLockInfo();
        const authStore = useAuthStore();
        await authStore.fetchUserInfo();
      }
      return res;
    } catch {
      return { success: false } as any;
    }
  }

  function $reset() {
    lockInfo.value = null;
  }

  return {
    $reset,
    lockInfo,
    setLockInfo,
    resetLockInfo,
    unLock,
  };
});
