<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Button, Empty } from 'ant-design-vue';

import { getMyCommonlyList } from '#/api/process/process';
import defaultCover from '#/assets/images/default-flow-icon.png';
import quickNavIcon from '#/assets/images/quick-nav-icon.png';
import { changeURLPar } from '#/utils/domUtils';
import ProcessFormLaunchModal from '#/views/process/actions/LaunchModal.vue';
import LaunchProcessButton from '#/views/process/components/LaunchProcessButton.vue';

const router = useRouter();
const dataLoading = ref(false);
const processFormLaunchModalRef = ref();
const dataList = ref<any[]>([]);

onMounted(() => {
  fetchCommonlyList();
});

async function fetchCommonlyList() {
  dataLoading.value = true;
  try {
    dataList.value = (await getMyCommonlyList()) || [];
  } catch (error) {
    console.error(error);
  } finally {
    dataLoading.value = false;
  }
}

function handleLaunch(record: any) {
  processFormLaunchModalRef.value.setData({
    modelKey: record.modelKey,
    businessKey: record.businessKey || '',
    launcherDeptId: record.launcherDeptId || '',
    launcherDeptName: record.launcherDeptName || '',
    viewType: 'launch',
    title: record.name,
  });
  processFormLaunchModalRef.value.setState({ title: '发起审批' });
  processFormLaunchModalRef.value.open();

  changeLaunchUrl(record.modelKey, record.businessKey || '');
}

function handleToMore() {
  router.push({ name: 'Launch', query: { key: 'myCommonlyList' } });
}

function handleLaunchSuccess() {
  changeLaunchUrl('', '');
  router.push({ name: 'Launched' });
}

function changeLaunchUrl(modelKey: string, businessKey: string) {
  let newUrl = changeURLPar(window.location.href, 'modelKey', modelKey);
  newUrl = changeURLPar(newUrl, 'viewType', 'launch');
  newUrl = changeURLPar(newUrl, 'businessKey', businessKey);
  window.history.replaceState({ path: newUrl }, '', newUrl);
}
</script>
<template>
  <div
    class="flex h-full min-h-0 flex-col items-stretch justify-between overflow-hidden rounded border border-border bg-card p-2 text-card-foreground shadow-[1px_1px_5px_rgba(0,0,0,0.05)] dark:shadow-[0_1px_5px_rgba(0,0,0,0.45)]"
  >
    <div
      class="flex min-h-9 flex-none flex-row flex-nowrap items-center justify-between whitespace-nowrap border-b border-border px-2"
    >
      <div
        class="flex flex-none flex-row flex-nowrap items-center gap-[2px] whitespace-nowrap"
      >
        <img
          :src="quickNavIcon"
          alt=""
          class="h-8 w-8 shrink-0 object-contain"
        />
        <span class="text-[15px] leading-none whitespace-nowrap">常用业务</span>
      </div>
      <div class="ml-auto flex-none whitespace-nowrap">
        <Button
          type="link"
          class="!px-1 !text-primary whitespace-nowrap dark:!text-blue-400"
          @click="handleToMore()"
          size="small"
        >
          更多
        </Button>
      </div>
    </div>
    <div
      class="flex min-h-0 flex-1 flex-row flex-wrap content-start items-stretch justify-start gap-3 overflow-hidden overflow-y-auto pt-1"
    >
      <template v-if="!dataLoading && dataList.length > 0">
        <LaunchProcessButton
          v-for="item in dataList"
          :key="item.modelKey || item.name"
          :model-info="{
            modelKey: item.modelKey,
            businessKey: item.businessKey,
            name: item.name,
          }"
          @do-launch="handleLaunch"
        >
          <div
            class="flex w-[calc(24%-8px)] flex-none cursor-pointer flex-col items-center gap-x-2 gap-y-[10px] rounded-lg p-1"
          >
            <img
              :src="item.modelIcon || defaultCover"
              alt=""
              class="h-[42px] w-[42px] rounded-full object-cover shadow-[0px_1px_5px_rgba(0,0,0,0.1)] dark:shadow-[0px_1px_5px_rgba(0,0,0,0.5)]"
            />
            <span
              :title="item.name"
              class="w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[13px] font-normal text-inherit"
            >
              {{ item.name }}
            </span>
          </div>
        </LaunchProcessButton>
      </template>
      <div v-else class="w-full text-center">
        <Empty description="暂无常用业务" />
      </div>
    </div>

    <ProcessFormLaunchModal
      ref="processFormLaunchModalRef"
      @success="handleLaunchSuccess"
    />
  </div>
</template>
