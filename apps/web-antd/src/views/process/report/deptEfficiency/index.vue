<script lang="ts" setup>
  import dayjs from 'dayjs';

  import { usePreferences } from '@vben/preferences';
  import { useUserStore } from '@vben/stores';

  import { Card, Segmented, Select } from 'ant-design-vue';
  import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

  import { getOrgListData } from '#/api/org/dept';
  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';

  import DeptEfficiencyNode from './components/DeptEfficiencyNode.vue';
  import DeptProcessEfficiency from './components/DeptProcessEfficiency.vue';
  import DeptQuality from './components/DeptQuality.vue';
  import EnterpriseEfficiency from './components/EnterpriseEfficiency.vue';
  import ProcessEfficiencyTop10 from './components/ProcessEfficiencyTop10.vue';
  import ProcessVolume from './components/ProcessVolume.vue';

  defineOptions({ name: 'DeptEfficiencyDashboard' });

  interface OrgDeptItem {
    fullDeptName?: string;
    id: string;
    name: string;
    pid?: string;
    sourceType?: string | number;
  }

  const userStore = useUserStore();
  const { isDark } = usePreferences();

  const userInfo = computed(() => userStore.userInfo);
  const canShowDeptFilter = computed(() => {
    const groups = (userInfo.value as any)?.groups;
    return Array.isArray(groups) && groups.some((item: any) => item?.sn === 'report_admin');
  });

  const deptList = ref<OrgDeptItem[]>([]);
  const selectedDeptId = ref<string>('');
  const selectedSubDeptIds = ref<string[]>([]);
  const loading = ref(false);

  const currentTime = ref('');
  const currentDate = ref('');
  const activeRange = ref<'month' | 'year'>('month');
  let timer: ReturnType<typeof setInterval> | null = null;

  const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const rangeOptions: { label: string; value: 'month' | 'year' }[] = [
    { label: '月', value: 'month' },
    { label: '年', value: 'year' },
  ];

  const firstLevelDepts = computed(() => {
    return deptList.value.filter((item) => {
      return String(item.sourceType) === '2' && item.pid && !item.fullDeptName?.includes('/');
    });
  });

  const directSubDepts = computed(() => {
    if (!selectedDeptId.value) {
      return [];
    }
    return deptList.value.filter(
      (item) => String(item.sourceType) === '2' && item.pid === selectedDeptId.value,
    );
  });

  const subDeptOptions = computed(() => {
    return directSubDepts.value.map((d) => ({ value: d.id, label: d.name }));
  });

  const queryDeptId = computed(() => selectedDeptId.value);
  const rangeLabel = computed(() => (activeRange.value === 'month' ? '月' : '年'));
  const queryRange = computed<EfficiencyRangeParams>(() => {
    const now = dayjs();
    const start = activeRange.value === 'month' ? now.startOf('month') : now.startOf('year');
    const end = activeRange.value === 'month' ? now.endOf('month') : now.endOf('year');

    return {
      startOfMonth: start.format('YYYY-MM-DD HH:mm:ss'),
      startOfNextMonth: end.format('YYYY-MM-DD HH:mm:ss'),
    };
  });
  const componentKeySeed = computed(
    () => `${queryDeptId.value || 'empty'}-${activeRange.value}-${queryRange.value.startOfMonth}`,
  );
  const cardTitles = computed(() => ({
    deptEfficiency: '部门流程效率',
    enterpriseEfficiency: `企业效率（${rangeLabel.value}）`,
    processVolume: `流程量（${rangeLabel.value}TOP20）`,
    deptQuality: `部门质量（${rangeLabel.value}）`,
    deptProcessEfficiency: `部门流程效率（${rangeLabel.value}）`,
    processTop10: `流程效率TOP10（${rangeLabel.value}TOP10）`,
  }));

  function updateTime() {
    const now = new Date();
    currentDate.value = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(
      now.getDate(),
    ).padStart(2, '0')}日 ${weekDays[now.getDay()] ?? ''}`;
    currentTime.value = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  }

  async function fetchDeptList() {
    loading.value = true;
    try {
      const result = (await getOrgListData()) || [];
      deptList.value = result;
      if (firstLevelDepts.value.length > 0 && !selectedDeptId.value) {
        const userDeptId = (userInfo.value as any)?.topDeptId;
        if (userDeptId && firstLevelDepts.value.some((d) => d.id === userDeptId)) {
          selectedDeptId.value = userDeptId;
        } else {
          selectedDeptId.value = firstLevelDepts.value[0]!.id;
        }
      }
    } catch (error) {
      console.error('获取部门列表失败:', error);
    } finally {
      loading.value = false;
    }
  }

  watch(
    () => selectedDeptId.value,
    () => {
      selectedSubDeptIds.value = [];
    },
  );

  onMounted(() => {
    updateTime();
    timer = setInterval(updateTime, 1000);
    fetchDeptList();
  });

  onUnmounted(() => {
    if (timer) clearInterval(timer);
  });

  void isDark;
</script>

<template>
  <div class="efficiency-dashboard">
    <div class="dashboard-header">
      <h2 class="header-title">部门效率看板</h2>
      <div class="header-info">
        <Segmented v-model:value="activeRange" :options="rangeOptions" class="range-tabs" />
        <Select
          v-if="canShowDeptFilter"
          v-model:value="selectedDeptId"
          :loading="loading"
          placeholder="请选择部门"
          class="header-filter-select"
          :options="firstLevelDepts.map((d) => ({ value: d.id, label: d.name }))"
          allow-clear
        />
        <Select
          v-if="canShowDeptFilter"
          v-model:value="selectedSubDeptIds"
          :loading="loading"
          class="header-filter-select"
          style="width: 280px"
          :options="subDeptOptions"
          :disabled="!selectedDeptId"
          mode="multiple"
          placeholder="请选择子部门"
          :max-tag-count="2"
        />
        <span class="date-text">{{ currentDate }}</span>
        <span class="time-text">{{ currentTime }}</span>
      </div>
    </div>

    <div class="dashboard-content">
      <div v-if="queryDeptId" class="chart-grid">
        <Card :title="cardTitles.deptEfficiency" class="chart-card">
          <DeptEfficiencyNode
            :key="`dept-eff-${componentKeySeed}`"
            :dept-id="queryDeptId"
            :filter-dept-ids="selectedSubDeptIds"
            :date-range="queryRange"
          />
        </Card>
        <Card :title="cardTitles.enterpriseEfficiency" class="chart-card">
          <EnterpriseEfficiency
            :key="`enterprise-eff-${componentKeySeed}`"
            :dept-id="queryDeptId"
            :filter-dept-ids="selectedSubDeptIds"
            :date-range="queryRange"
          />
        </Card>
        <Card :title="cardTitles.processVolume" class="chart-card">
          <ProcessVolume
            :key="`process-volume-${componentKeySeed}`"
            :dept-id="queryDeptId"
            :filter-dept-ids="selectedSubDeptIds"
            :date-range="queryRange"
          />
        </Card>
        <Card :title="cardTitles.deptQuality" class="chart-card">
          <DeptQuality
            :key="`dept-quality-${componentKeySeed}`"
            :dept-id="queryDeptId"
            :filter-dept-ids="selectedSubDeptIds"
            :date-range="queryRange"
          />
        </Card>
        <Card :title="cardTitles.deptProcessEfficiency" class="chart-card">
          <DeptProcessEfficiency
            :key="`dept-process-eff-${componentKeySeed}`"
            :dept-id="queryDeptId"
            :filter-dept-ids="selectedSubDeptIds"
            :date-range="queryRange"
          />
        </Card>
        <Card :title="cardTitles.processTop10" class="chart-card">
          <ProcessEfficiencyTop10
            :key="`process-top10-${componentKeySeed}`"
            :dept-id="queryDeptId"
            :filter-dept-ids="selectedSubDeptIds"
            :date-range="queryRange"
          />
        </Card>
      </div>
      <div v-else class="no-dept">
        <span>请选择部门后查看数据</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
  @import '../efficiency/index.less';

  :deep(.header-filter-select) {
    width: 200px;
  }

  .no-dept {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 200px;
    color: var(--report-text-muted);
    font-size: 14px;
  }
</style>
