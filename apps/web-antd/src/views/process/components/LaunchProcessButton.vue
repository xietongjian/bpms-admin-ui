<template>
  <Popconfirm
    title="选择发起部门"
    :open="multiDeptSelectorVisible"
    :show-cancel="false"
    :ok-button-props="{ style: 'display: none' }"
    @open-change="handleMultiDeptVisibleChange"
    @confirm="multiDeptLaunchConfirm"
    @cancel="multiDeptLaunchCancel"
  >
    <template #description>
      <div class="min-w-40">
        <RadioGroup v-model:value="multiDeptSelectorValue" @change="handleMultiDeptSelectorChange">
          <Radio v-for="item in multiDepts" :key="item.id" class="flex cursor-pointer leading-7" :value="item.id">
            {{ item.fullPath || item.name }}
            <span v-if="item.mainDeptFlag">(主部门)</span>
          </Radio>
        </RadioGroup>
      </div>
    </template>
    <slot />
  </Popconfirm>
</template>
<script lang="ts" setup>
import type { PropType } from 'vue';
import { ref } from 'vue';
import { Popconfirm, Radio, RadioGroup } from 'ant-design-vue';
import { useUserStore } from '@vben/stores';

const emit = defineEmits(['doLaunch']);

type ModelInfo = {
  modelKey: string;
  businessKey?: string;
  procInstId?: string;
  launcherDeptId?: string;
  launcherDeptName?: string;
  name?: string;
};

const props = defineProps({
  modelInfo: { type: Object as PropType<ModelInfo>, default: () => ({}) },
  showSelector: {
    type: Boolean,
    default: true,
  },
});

const multiDeptSelectorVisible = ref(false);
const multiDeptSelectorValue = ref('');
const multiDepts = ref<any[]>([]);

function handleMultiDeptVisibleChange(bool: boolean) {
  if (!bool) {
    multiDeptSelectorVisible.value = false;
    return;
  }
  const userStore = useUserStore();
  const loginUser = (userStore.userInfo || {}) as any;
  if (
    loginUser.userDepartmentVos &&
    loginUser.userDepartmentVos.length > 1 &&
    props.showSelector
  ) {
    const mainDept = {
      id: loginUser.departmentId,
      fullPath: loginUser.deptFullName || loginUser.deptName,
      mainDeptFlag: true,
    };
    const otherDepts = (loginUser.userDepartmentVos || [])
      .filter((dept: any) => dept && dept.id && dept.id !== mainDept.id)
      .map((dept: any) => ({
        ...dept,
        mainDeptFlag: false,
      }));
    const deptSet = new Set<any>();
    const uniqueDepts = [mainDept, ...otherDepts].filter((dept) => {
      if (!dept || !dept.id) return false;
      if (deptSet.has(dept.id)) return false;
      deptSet.add(dept.id);
      return true;
    });
    multiDepts.value = uniqueDepts;
    multiDeptSelectorValue.value = '';
    multiDeptSelectorVisible.value = true;
  } else {
    multiDeptLaunchConfirm();
  }
}

function handleMultiDeptSelectorChange(e: any) {
  multiDeptSelectorVisible.value = false;
  const launcherDeptId = e.target.value;
  const launcherDept = multiDepts.value.find((item) => item.id === launcherDeptId);
  const launcherDeptName = launcherDept.fullPath || launcherDept.name;
  emit('doLaunch', { ...props.modelInfo, launcherDeptId, launcherDeptName });
}

function multiDeptLaunchConfirm() {
  multiDeptSelectorVisible.value = false;
  emit('doLaunch', props.modelInfo);
}

function multiDeptLaunchCancel() {
  multiDeptSelectorVisible.value = false;
}
</script>
