<script lang="ts" setup>
import { computed } from 'vue';

import { useResetPwdLockStore } from '#/store/resetPwdLock';

import LockPage from './LockPage.vue';

const lockStore = useResetPwdLockStore();

const getIsLock = computed(() => !!lockStore?.lockInfo?.isLock);
</script>

<template>
  <transition name="fade-bottom" mode="out-in">
    <LockPage v-if="getIsLock" />
  </transition>
</template>
