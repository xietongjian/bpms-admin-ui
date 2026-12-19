<script lang="ts" setup>
  import dayjs from 'dayjs';

  import { usePreferences } from '@vben/preferences';
  import { useUserStore } from '@vben/stores';

  import { Card, Segmented, Select } from 'ant-design-vue';
  import { computed, onMounted, onUnmounted, ref } from 'vue';

  import { getOrgListData } from '#/api/org/dept';
  import type { EfficiencyRangeParams } from '#/api/flow/efficiency';

  import CompanyEfficiency from './components/CompanyEfficiency.vue';
  import DeptEfficiency from './components/DeptEfficiency.vue';
  import DeptQuality from './components/DeptQuality.vue';
  import EnterpriseEfficiency from './components/EnterpriseEfficiency.vue';
  import ProcessEfficiencyTop10 from './components/ProcessEfficiencyTop10.vue';
  import ProcessVolume from './components/ProcessVolume.vue';

  defineOptions({ name: 'EfficiencyDashboard' });

  interface OrgDeptItem {
    fullDeptName?: string;
    id: string;
    name: string;
    pid?: string;
    sourceType?: string | number;
  }

  type RangeType = 'month' | 'year';
  type SelectOption = { label: string; value: string };

  const userStore = useUserStore();
  const { isDark } = usePreferences();

  const currentTime = ref('');
  const currentDate = ref('');
  const activeRange = ref<RangeType>('month');
  const processVolumeRef = ref<InstanceType<typeof ProcessVolume> | null>(null);
  const deptLoading = ref(false);

  const unifiedDeptSelected = ref<string[]>([]);
  const orgDeptList = ref<OrgDeptItem[]>([]);
  const deptEfficiencyOptions = ref<SelectOption[]>([]);
  const deptQualityOptions = ref<SelectOption[]>([]);
  const processEfficiencyOptions = ref<SelectOption[]>([]);

  let timer: ReturnType<typeof setInterval> | null = null;

  const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const rangeOptions: { label: string; value: RangeType }[] = [
    { label: '月', value: 'month' },
    { label: '年', value: 'year' },
  ];

  const canShowDeptFilter = computed(() => {
    const groups = (userStore.userInfo as any)?.groups;
    return Array.isArray(groups) && groups.some((item: any) => item?.sn === 'report_admin');
  });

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

  const firstLevelDepts = computed(() => {
    return orgDeptList.value.filter(
      (item) => String(item.sourceType) === '2' && item.pid && !item.fullDeptName?.includes('/'),
    );
  });

  const cardTitles = computed(() => ({
    deptEfficiency: '部门流程效率',
    enterpriseEfficiency: `企业效率（${rangeLabel.value}）`,
    processVolume: `流程量（${rangeLabel.value}TOP10）`,
    deptQuality: `部门质量（${rangeLabel.value}）`,
    companyEfficiency: `公司效率（${rangeLabel.value}）`,
    processTop10: `流程效率TOP10（${rangeLabel.value}TOP10）`,
  }));

  const unifiedDeptOptions = computed<SelectOption[]>(() => {
    const optionMap = new Map<string, SelectOption>();
    [
      ...deptEfficiencyOptions.value,
      ...deptQualityOptions.value,
      ...processEfficiencyOptions.value,
    ].forEach((item) => {
      if (!optionMap.has(item.value)) {
        optionMap.set(item.value, item);
      }
    });
    return Array.from(optionMap.values());
  });

  function keepValidSelections(selected: string[], options: SelectOption[]) {
    const validValues = new Set(options.map((item) => item.value));
    return selected.filter((item) => validValues.has(item));
  }

  function buildDeptOptions() {
    return firstLevelDepts.value.map((item) => ({
      label: item.name,
      value: item.id,
    }));
  }

  function syncDeptOptions(options: SelectOption[]) {
    deptEfficiencyOptions.value = options;
    deptQualityOptions.value = options;
    processEfficiencyOptions.value = options;
  }

  function handleDeptEfficiencyOptionsChange(options: SelectOption[]) {
    deptEfficiencyOptions.value = deptEfficiencyOptions.value.length
      ? deptEfficiencyOptions.value
      : options;
    unifiedDeptSelected.value = keepValidSelections(
      unifiedDeptSelected.value,
      unifiedDeptOptions.value,
    );
  }

  function handleDeptQualityOptionsChange(options: SelectOption[]) {
    deptQualityOptions.value = deptQualityOptions.value.length ? deptQualityOptions.value : options;
    unifiedDeptSelected.value = keepValidSelections(
      unifiedDeptSelected.value,
      unifiedDeptOptions.value,
    );
  }

  function handleProcessEfficiencyOptionsChange(options: SelectOption[]) {
    processEfficiencyOptions.value = processEfficiencyOptions.value.length
      ? processEfficiencyOptions.value
      : options;
    unifiedDeptSelected.value = keepValidSelections(
      unifiedDeptSelected.value,
      unifiedDeptOptions.value,
    );
  }

  async function fetchDeptOptions() {
    deptLoading.value = true;
    try {
      const result = (await getOrgListData()) || [];
      orgDeptList.value = result;
      syncDeptOptions(buildDeptOptions());
      unifiedDeptSelected.value = keepValidSelections(
        unifiedDeptSelected.value,
        unifiedDeptOptions.value,
      );
    } catch (error) {
      console.error('获取事业部列表失败:', error);
      orgDeptList.value = [];
      syncDeptOptions([]);
      unifiedDeptSelected.value = [];
    } finally {
      deptLoading.value = false;
    }
  }

  function updateTime() {
    const now = new Date();
    currentDate.value = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(
      now.getDate(),
    ).padStart(2, '0')}日 ${weekDays[now.getDay()] ?? ''}`;
    currentTime.value = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  }

  onMounted(() => {
    updateTime();
    timer = setInterval(updateTime, 1000);
    fetchDeptOptions();
  });

  onUnmounted(() => {
    if (timer) clearInterval(timer);
  });

  void isDark;
</script>

<template>
  <div class="efficiency-dashboard">
    <div class="dashboard-header">
      <h2 class="header-title">流程效率报表</h2>
      <div class="header-info">
        <Segmented v-model:value="activeRange" :options="rangeOptions" class="range-tabs" />
        <Select
          v-if="canShowDeptFilter"
          v-model:value="unifiedDeptSelected"
          mode="multiple"
          :loading="deptLoading"
          :options="unifiedDeptOptions"
          placeholder="请选择事业部"
          allow-clear
          :max-tag-count="1"
          class="header-filter-select"
        />
        <span class="date-text">{{ currentDate }}</span>
        <span class="time-text">{{ currentTime }}</span>
      </div>
    </div>

    <div class="dashboard-content">
      <div class="chart-grid">
        <Card :title="cardTitles.deptEfficiency" class="chart-card">
          <DeptEfficiency
            :date-range="queryRange"
            :selected-dept-ids="unifiedDeptSelected"
            :dept-options="unifiedDeptOptions"
            @dept-options-change="handleDeptEfficiencyOptionsChange"
          />
        </Card>
        <Card :title="cardTitles.enterpriseEfficiency" class="chart-card">
          <EnterpriseEfficiency :date-range="queryRange" />
        </Card>
        <Card :title="cardTitles.processVolume" class="chart-card">
          <template #extra>
            <div class="card-sort-btn" @click="processVolumeRef?.toggleSort()">
              <span class="sort-icon">
                {{ processVolumeRef?.sortOrder === 'desc' ? '↓' : '↑' }}
              </span>
              <span class="sort-text">
                {{ processVolumeRef?.sortOrder === 'desc' ? '降序' : '升序' }}
              </span>
            </div>
          </template>
          <ProcessVolume ref="processVolumeRef" :date-range="queryRange" />
        </Card>
        <Card :title="cardTitles.deptQuality" class="chart-card">
          <DeptQuality
            :date-range="queryRange"
            :selected-dept-ids="unifiedDeptSelected"
            :dept-options="unifiedDeptOptions"
            @dept-options-change="handleDeptQualityOptionsChange"
          />
        </Card>
        <Card :title="cardTitles.companyEfficiency" class="chart-card">
          <CompanyEfficiency :date-range="queryRange" />
        </Card>
        <Card :title="cardTitles.processTop10" class="chart-card">
          <ProcessEfficiencyTop10
            :date-range="queryRange"
            :selected-dept-ids="unifiedDeptSelected"
            :dept-options="unifiedDeptOptions"
            @dept-options-change="handleProcessEfficiencyOptionsChange"
          />
        </Card>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
  @import './index.less';

  :deep(.header-filter-select) {
    width: 210px;
  }

  .card-sort-btn {
    display: flex;
    align-items: center;
    padding: 3px 10px;
    background: var(--report-card-bg-soft);
    border: 1px solid var(--report-border);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s ease;

    &:hover {
      border-color: var(--report-primary);
    }

    .sort-icon {
      color: var(--report-primary);
      font-size: 12px;
      margin-right: 4px;
      font-weight: 700;
      line-height: 1;
    }

    .sort-text {
      color: var(--report-text-secondary);
      font-size: 12px;
      line-height: 1;
    }
  }
</style>
