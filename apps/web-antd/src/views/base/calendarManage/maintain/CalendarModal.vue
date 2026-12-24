<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { Recordable } from '@vben/types';

import type { CalendarDayType } from './calendarMaintain.data';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Calendar, Popover, Select, Textarea } from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  getDaysByYearMonth,
  updateDayRemark,
  updateDayType,
} from '#/api/base/calendarManage/calendarMaintain.api';

import { dayTypeOptions } from './calendarMaintain.data';

const emit = defineEmits<{ success: [] }>();

const currentRecord = ref<any>();
const selectedDate = ref<Dayjs>(dayjs());
const openDateKey = ref('');
const remarkDraft = ref('');
const dayMap = ref<Record<string, any>>({});
const loadingMonth = ref('');

const yearOptions = computed(() => {
  const year = Number(currentRecord.value?.year) || dayjs().year();
  const startYear = Math.min(2000, year - 10);
  const endYear = Math.max(2100, year + 10);
  return Array.from({ length: endYear - startYear + 1 }, (_, index) => {
    const value = startYear + index;
    return { label: `${value}年`, value };
  });
});

const monthOptions = computed(() =>
  Array.from({ length: 12 }, (_, index) => ({
    label: `${index + 1}月`,
    value: index,
  })),
);

const [BasicModal, modalApi] = useVbenModal({
  draggable: false,
  footer: false,
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = (modalApi.getData() || {}) as Recordable<any>;
    currentRecord.value = data.record;
    openDateKey.value = '';
    remarkDraft.value = '';
    dayMap.value = {};
    loadingMonth.value = '';
    const year = currentRecord.value?.year || dayjs().year();
    selectedDate.value = dayjs(`${year}-01-01`);
    modalApi.setState({
      title: `设置日历规则【${currentRecord.value?.name || ''}】`,
    });
    await fetchMonthDays(selectedDate.value);
  },
});

function getDefaultDateType(date: Dayjs): CalendarDayType {
  const day = date.day();
  return day === 0 || day === 6 ? '1' : '0';
}

function getDateKey(date: Dayjs) {
  return date.format('YYYY-MM-DD');
}

function getDayRecord(date: Dayjs) {
  return dayMap.value[getDateKey(date)];
}

function getDateType(date: Dayjs): CalendarDayType {
  return (getDayRecord(date)?.type ||
    getDefaultDateType(date)) as CalendarDayType;
}

function getDateTypeClass(date: Dayjs) {
  return `is-type-${getDateType(date)}`;
}

function getLunarText(date: Dayjs) {
  const dayRecord = getDayRecord(date);
  return dayRecord?.solarTerm || dayRecord?.lunarDay || dayRecord?.lunar || '';
}

function getDateRemark(date: Dayjs) {
  return getDayRecord(date)?.remark || '';
}

function getShortRemark(date: Dayjs) {
  const remark = getDateRemark(date);
  return remark.length > 3 ? `${remark.slice(0, 3)}...` : remark;
}

function isSelectedDate(date: Dayjs) {
  return date.isSame(selectedDate.value, 'day');
}

function isToday(date: Dayjs) {
  return date.isSame(dayjs(), 'day');
}

async function fetchMonthDays(date: Dayjs) {
  if (!currentRecord.value?.id) return;
  const loadKey = `${currentRecord.value.id}-${date.format('YYYY-MM')}`;
  if (loadingMonth.value === loadKey) return;
  loadingMonth.value = loadKey;
  const res = await getDaysByYearMonth({
    yearId: currentRecord.value.id,
    month: date.format('MM'),
  });
  const days = Array.isArray(res) ? res : res?.rows || [];
  const nextMap: Record<string, any> = {};
  days.forEach((item: any) => {
    const itemMonth = String(item.month).padStart(2, '0');
    const itemDay = String(item.day).padStart(2, '0');
    nextMap[`${item.year}-${itemMonth}-${itemDay}`] = item;
  });
  dayMap.value = nextMap;
}

async function selectCalendarDate(date: Dayjs) {
  const shouldFetch =
    date.month() !== selectedDate.value.month() ||
    date.year() !== selectedDate.value.year();
  selectedDate.value = date;
  if (shouldFetch) await fetchMonthDays(date);
}

function handlePanelChange(date: Dayjs | string) {
  const nextDate = dayjs(date);
  selectedDate.value = nextDate;
  void fetchMonthDays(nextDate);
}

async function handleYearChange(date: Dayjs, year: number) {
  await selectCalendarDate(date.year(year));
}

async function handleMonthChange(date: Dayjs, month: number) {
  await selectCalendarDate(date.month(month));
}

async function handlePrevMonth(date: Dayjs) {
  await selectCalendarDate(date.subtract(1, 'month'));
}

async function handleNextMonth(date: Dayjs) {
  await selectCalendarDate(date.add(1, 'month'));
}

async function handleToday() {
  await selectCalendarDate(dayjs());
}

async function handleTypeSelect(date: Dayjs, type: CalendarDayType) {
  const dayRecord = getDayRecord(date);
  if (!dayRecord?.id || dayRecord.type === type) return;
  await updateDayType({ id: dayRecord.id, type });
  dayMap.value = {
    ...dayMap.value,
    [getDateKey(date)]: { ...dayRecord, type },
  };
  emit('success');
}

function handlePopoverOpenChange(date: Dayjs, open: boolean) {
  selectedDate.value = date;
  remarkDraft.value = open ? getDateRemark(date) : '';
  openDateKey.value = open ? getDateKey(date) : '';
}

async function handleRemarkBlur(date: Dayjs) {
  const dayRecord = getDayRecord(date);
  if (!dayRecord?.id || remarkDraft.value === (dayRecord.remark || '')) return;
  const remark = remarkDraft.value;
  await updateDayRemark({
    yearId: currentRecord.value?.id || dayRecord.yearId,
    year: currentRecord.value?.year || dayRecord.year,
    yearName: currentRecord.value?.name || dayRecord.yearName,
    orgId: currentRecord.value?.orgId || dayRecord.orgId,
    orgName: currentRecord.value?.orgName || dayRecord.orgName,
    remark,
    id: dayRecord.id,
  });
  dayMap.value = {
    ...dayMap.value,
    [getDateKey(date)]: { ...dayRecord, remark },
  };
  emit('success');
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[680px]">
    <div class="calendar-rule-modal">
      <Calendar
        v-model:value="selectedDate"
        class="work-calendar"
        @select="selectCalendarDate"
        @panel-change="handlePanelChange"
      >
        <template #headerRender="{ value }">
          <div class="work-calendar__header">
            <div class="work-calendar__header-center">
              <Select
                :value="value.year()"
                class="work-calendar__year-select"
                :options="yearOptions"
                @change="(year) => handleYearChange(value, Number(year))"
              />
              <button
                type="button"
                class="work-calendar__nav-btn"
                aria-label="prevMonth"
                @click="handlePrevMonth(value)"
              >
                ‹
              </button>
              <Select
                :value="value.month()"
                class="work-calendar__month-select"
                :options="monthOptions"
                @change="(month) => handleMonthChange(value, Number(month))"
              />
              <button
                type="button"
                class="work-calendar__nav-btn"
                aria-label="nextMonth"
                @click="handleNextMonth(value)"
              >
                ›
              </button>
            </div>
            <button
              type="button"
              class="work-calendar__today-btn"
              @click="handleToday"
            >
              今天
            </button>
          </div>
        </template>

        <template #dateFullCellRender="{ current }">
          <Popover
            trigger="click"
            placement="right"
            :open="openDateKey === getDateKey(current)"
            @open-change="
              (open: boolean) => handlePopoverOpenChange(current, open)
            "
          >
            <template #content>
              <div class="day-type-popover">
                <div class="day-type-popover__date">
                  {{ current.format('YYYY-MM-DD') }}
                </div>
                <button
                  v-for="item in dayTypeOptions"
                  :key="item.value"
                  type="button"
                  class="day-type-popover__item"
                  :class="{ 'is-active': getDateType(current) === item.value }"
                  @click.stop="handleTypeSelect(current, item.value)"
                >
                  <span
                    class="day-type-popover__dot"
                    :style="{ background: item.color }"
                  ></span>
                  <span>{{ item.label }}</span>
                </button>
                <Textarea
                  v-model:value="remarkDraft"
                  class="day-type-popover__remark"
                  placeholder="备注"
                  :rows="3"
                  :maxlength="200"
                  @blur="handleRemarkBlur(current)"
                />
              </div>
            </template>

            <div
              class="work-calendar__cell"
              :class="[
                getDateTypeClass(current),
                {
                  'is-current-month': current.month() === selectedDate.month(),
                  'is-selected': isSelectedDate(current),
                  'is-today': isToday(current),
                },
              ]"
              @click.stop="selectCalendarDate(current)"
            >
              <span
                v-if="getDateType(current) === '2'"
                class="work-calendar__rest-tag"
                >休</span>
              <span v-if="isToday(current)" class="work-calendar__today-tag">今</span>
              <div class="work-calendar__day">{{ current.date() }}</div>
              <div v-if="getDateRemark(current)" class="work-calendar__remark">
                {{ getShortRemark(current) }}
              </div>
              <div v-else class="work-calendar__lunar">
                {{ getLunarText(current) }}
              </div>
            </div>
          </Popover>
        </template>
      </Calendar>
    </div>
  </BasicModal>
</template>

<style scoped>
.calendar-rule-modal {
  --calendar-text-color: rgb(0 0 0 / 88%);
  --calendar-muted-color: rgb(0 0 0 / 56%);
  --calendar-red-color: #eb3333;
  --calendar-active-border: #4e6ef2;
  --calendar-today-color: #4e6ef2;
  --calendar-hover-bg: rgb(78 110 242 / 10%);
  --calendar-holiday-bg: rgb(235 51 51 / 5%);
  --calendar-rest-tag-bg: rgb(235 51 51 / 12%);

  width: 621px;
  overflow: hidden;
}

.work-calendar {
  width: 606px;
  padding: 12px;
}

.work-calendar :deep(.ant-picker-calendar-header) {
  padding: 0 0 20px;
}

.work-calendar :deep(.ant-picker-panel) {
  color: var(--calendar-text-color);
  border: 0;
}

.work-calendar :deep(.ant-picker-body) {
  width: 606px;
  padding: 0;
  overflow: hidden;
}

.work-calendar :deep(.ant-picker-content) {
  width: 606px;
  margin: 0 -15px;
  table-layout: fixed;
  border-spacing: 15px 12px;
  border-collapse: separate;
}

.work-calendar :deep(.ant-picker-content th) {
  width: 63px;
  height: 24px;
  padding: 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--calendar-muted-color);
  text-align: center;
}

.work-calendar :deep(.ant-picker-cell),
.work-calendar :deep(.ant-picker-cell-inner) {
  width: 63px;
  height: 55px;
  padding: 0;
  color: var(--calendar-text-color);
}

.work-calendar :deep(.ant-picker-cell::before) {
  display: none;
}

.work-calendar__header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding-bottom: 20px;
}

.work-calendar__header-center {
  display: flex;
  gap: 10px;
  align-items: center;
}

.work-calendar__year-select {
  width: 112px;
  margin-right: 15px;
}

.work-calendar__month-select {
  width: 94px;
}

.work-calendar__header :deep(.ant-select-selector) {
  height: 36px !important;
}

.work-calendar__nav-btn,
.work-calendar__today-btn {
  height: 36px;
  color: var(--calendar-text-color);
  cursor: pointer;
  background: none;
  border: 0;
}

.work-calendar__today-btn {
  position: absolute;
  right: 0;
  width: 58px;
  font-size: 14px;
  color: var(--calendar-today-color);
  background: var(--calendar-hover-bg);
  border-radius: 8px;
}

.work-calendar__cell {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 63px;
  height: 55px;
  padding: 4px;
  color: var(--calendar-text-color);
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 12px;
  opacity: 0.35;
  transition: background 0.2s ease;
}

.work-calendar__cell.is-current-month {
  opacity: 1;
}

.work-calendar__cell:hover {
  background: var(--calendar-hover-bg);
}

.work-calendar__cell.is-selected {
  background: transparent;
  border-color: var(--calendar-active-border);
}

.work-calendar__cell.is-today {
  color: var(--calendar-today-color);
}

.work-calendar__rest-tag,
.work-calendar__today-tag {
  position: absolute;
  top: -7px;
  right: -6px;
  width: 18px;
  height: 18px;
  font-size: 11px;
  line-height: 18px;
  text-align: center;
  border-radius: 6px;
}

.work-calendar__rest-tag {
  color: #fff;
  background: var(--calendar-red-color);
}

.work-calendar__today-tag {
  top: 10px;
  color: #fff;
  background: var(--calendar-today-color);
}

.work-calendar__day {
  font-size: 20px;
  font-weight: 600;
  line-height: 24px;
}

.work-calendar__lunar,
.work-calendar__remark {
  max-width: 52px;
  margin-top: 1px;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 11px;
  line-height: 14px;
  white-space: nowrap;
}

.work-calendar__remark {
  padding: 0 4px;
  color: var(--calendar-red-color);
  text-align: center;
  border-radius: 4px;
}

.is-type-1 .work-calendar__day {
  color: var(--calendar-red-color);
}

.is-type-2 {
  background: var(--calendar-holiday-bg);
}

.is-type-2 .work-calendar__day,
.is-type-2 .work-calendar__lunar {
  color: var(--calendar-red-color);
}

.day-type-popover {
  width: 180px;
}

.day-type-popover__date {
  margin-bottom: 8px;
  font-size: 12px;
}

.day-type-popover__item {
  display: flex;
  align-items: center;
  width: 100%;
  height: 32px;
  padding: 0 9px;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
}

.day-type-popover__item:hover,
.day-type-popover__item.is-active {
  background: var(--calendar-hover-bg);
}

.day-type-popover__dot {
  width: 8px;
  height: 8px;
  margin-right: 8px;
  border-radius: 50%;
}

.day-type-popover__remark {
  margin-top: 10px;
}
</style>
