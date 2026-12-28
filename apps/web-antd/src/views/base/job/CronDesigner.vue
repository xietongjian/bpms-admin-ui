<script setup lang="ts">
import { ref, watch } from 'vue';

import {
  Button,
  CheckboxGroup,
  Input,
  InputNumber,
  RadioButton,
  RadioGroup,
  Space,
  TimePicker,
} from 'ant-design-vue';

type CronMode = 'minute' | 'hour' | 'day' | 'week' | 'month' | 'custom';

const expression = defineModel<string>({ required: true });

const MODE_OPTIONS = [
  { label: '每几分钟', value: 'minute' },
  { label: '每几小时', value: 'hour' },
  { label: '每天', value: 'day' },
  { label: '每周', value: 'week' },
  { label: '每月', value: 'month' },
  { label: '自定义', value: 'custom' },
];

const WEEKDAY_OPTIONS = [
  { label: '周一', value: 1 },
  { label: '周二', value: 2 },
  { label: '周三', value: 3 },
  { label: '周四', value: 4 },
  { label: '周五', value: 5 },
  { label: '周六', value: 6 },
  { label: '周日', value: 7 },
];

const WEEKDAY_NAMES: Record<number, string> = {
  1: 'MON',
  2: 'TUE',
  3: 'WED',
  4: 'THU',
  5: 'FRI',
  6: 'SAT',
  7: 'SUN',
};

const PRESETS = [
  { label: '每 5 分钟', value: '0 0/5 * * * ?' },
  { label: '每 10 分钟', value: '0 0/10 * * * ?' },
  { label: '每小时', value: '0 0 * * * ?' },
  { label: '每天 03:30', value: '0 30 3 * * ?' },
  { label: '每周一 08:00', value: '0 0 8 ? * MON' },
];

const mode = ref<CronMode>('custom');
const minuteStart = ref(0);
const minuteStep = ref(10);
const hourStep = ref(1);
const timeValue = ref('03:30:00');
const weekdays = ref<number[]>([1]);
const monthDay = ref(1);
const customValue = ref('');
let applying = false;

watch(
  expression,
  (value) => {
    if (!applying) {
      parse(value || '');
    }
  },
  { immediate: true, flush: 'sync' },
);

function parse(value: string): void {
  const cron = value.trim();
  if (/^0 \* \* \* \* \?$/.test(cron)) {
    mode.value = 'minute';
    minuteStart.value = 0;
    minuteStep.value = 1;
    return;
  }
  if (/^0 0 \* \* \* \?$/.test(cron)) {
    mode.value = 'hour';
    hourStep.value = 1;
    return;
  }
  let match = cron.match(/^0 (\d+)\/(\d+) \* \* \* \?$/);
  if (match) {
    mode.value = 'minute';
    minuteStart.value = Number(match[1]);
    minuteStep.value = Number(match[2]);
    return;
  }
  match = cron.match(/^0 0 0\/(\d+) \* \* \?$/);
  if (match) {
    mode.value = 'hour';
    hourStep.value = Number(match[1]);
    return;
  }
  match = cron.match(/^(\d+) (\d+) (\d+) \* \* \?$/);
  if (match) {
    mode.value = 'day';
    timeValue.value = toTime(match[3], match[2], match[1]);
    return;
  }
  match = cron.match(/^(\d+) (\d+) (\d+) \? \* ([A-Z,]+)$/);
  if (match) {
    mode.value = 'week';
    timeValue.value = toTime(match[3], match[2], match[1]);
    weekdays.value = parseWeekdays(match[4]);
    return;
  }
  match = cron.match(/^(\d+) (\d+) (\d+) (\d+) \* \?$/);
  if (match) {
    mode.value = 'month';
    timeValue.value = toTime(match[3], match[2], match[1]);
    monthDay.value = Number(match[4]);
    return;
  }
  mode.value = 'custom';
  customValue.value = cron;
}

function apply(): void {
  if (mode.value === 'custom') {
    applying = true;
    expression.value = customValue.value.trim();
    applying = false;
    return;
  }
  let value = '';
  if (mode.value === 'minute') {
    value = `0 ${minuteStart.value}/${minuteStep.value} * * * ?`;
  } else if (mode.value === 'hour') {
    value = `0 0 0/${hourStep.value} * * ?`;
  } else if (mode.value === 'day') {
    value = `${buildTime()} * * ?`;
  } else if (mode.value === 'week') {
    const days = weekdays.value.length
      ? weekdays.value
          .slice()
          .sort((left, right) => left - right)
          .map((day) => WEEKDAY_NAMES[day])
          .join(',')
      : 'MON';
    value = `${buildTime()} ? * ${days}`;
  } else if (mode.value === 'month') {
    value = `${buildTime()} ${monthDay.value} * ?`;
  }
  applying = true;
  expression.value = value;
  applying = false;
}

function buildTime(): string {
  const parts = timeValue.value.split(':');
  const hour = String(Number(parts[0] || 0));
  const minute = String(Number(parts[1] || 0));
  const second = String(Number(parts[2] || 0));
  return `${second} ${minute} ${hour}`;
}

function toTime(hour: string, minute: string, second: string): string {
  return `${pad(hour)}:${pad(minute)}:${pad(second)}`;
}

function pad(value: string): string {
  return String(Number(value)).padStart(2, '0');
}

function parseWeekdays(value: string): number[] {
  const reversed: Record<string, number> = {};
  Object.entries(WEEKDAY_NAMES).forEach(([key, name]) => {
    reversed[name] = Number(key);
  });
  const days = value
    .split(',')
    .map((name) => reversed[name])
    .filter(Boolean);
  return days.length ? days : [1];
}

function applyPreset(value: string): void {
  expression.value = value;
}

function handleModeChange(): void {
  if (mode.value === 'custom') {
    customValue.value = expression.value;
    return;
  }
  apply();
}
</script>

<template>
  <div class="rounded-lg border border-border bg-muted/30 p-3">
    <div class="mb-3 flex items-start gap-2">
      <span class="shrink-0 text-xs leading-6 text-muted-foreground">快捷模板</span>
      <Space wrap>
        <Button
          v-for="preset in PRESETS"
          :key="preset.value"
          size="small"
          @click="applyPreset(preset.value)"
        >
          {{ preset.label }}
        </Button>
      </Space>
    </div>

    <RadioGroup
      v-model:value="mode"
      button-style="solid"
      class="mb-3"
      @change="handleModeChange"
    >
      <RadioButton v-for="option in MODE_OPTIONS" :key="option.value" :value="option.value">
        {{ option.label }}
      </RadioButton>
    </RadioGroup>

    <div v-if="mode === 'minute'" class="flex min-h-[32px] flex-wrap items-center gap-2 text-[13px] text-foreground">
      <span>从第</span>
      <InputNumber v-model:value="minuteStart" :min="0" :max="59" @change="apply" />
      <span>分钟开始，每</span>
      <InputNumber v-model:value="minuteStep" :min="1" :max="59" @change="apply" />
      <span>分钟执行一次</span>
    </div>

    <div v-else-if="mode === 'hour'" class="flex min-h-[32px] flex-wrap items-center gap-2 text-[13px] text-foreground">
      <span>每</span>
      <InputNumber v-model:value="hourStep" :min="1" :max="23" @change="apply" />
      <span>小时执行一次（整点，从 0 点开始）</span>
    </div>

    <div v-else-if="mode === 'day'" class="flex min-h-[32px] flex-wrap items-center gap-2 text-[13px] text-foreground">
      <span>每天</span>
      <TimePicker
        v-model:value="timeValue"
        value-format="HH:mm:ss"
        format="HH:mm:ss"
        @change="apply"
      />
      <span>执行</span>
    </div>

    <div v-else-if="mode === 'week'" class="flex min-h-[32px] flex-wrap items-center gap-2 text-[13px] text-foreground">
      <span>每周</span>
      <CheckboxGroup v-model:value="weekdays" :options="WEEKDAY_OPTIONS" @change="apply" />
      <TimePicker
        v-model:value="timeValue"
        value-format="HH:mm:ss"
        format="HH:mm:ss"
        @change="apply"
      />
      <span>执行</span>
    </div>

    <div v-else-if="mode === 'month'" class="flex min-h-[32px] flex-wrap items-center gap-2 text-[13px] text-foreground">
      <span>每月</span>
      <InputNumber v-model:value="monthDay" :min="1" :max="31" @change="apply" />
      <span>日</span>
      <TimePicker
        v-model:value="timeValue"
        value-format="HH:mm:ss"
        format="HH:mm:ss"
        @change="apply"
      />
      <span>执行</span>
    </div>

    <div v-else class="flex min-h-[32px] items-center">
      <Input
        v-model:value="customValue"
        placeholder="请输入 Spring 6 位 Cron，例如 0 0/10 * * * ?"
        @change="apply"
      />
    </div>

    <div class="mt-3 flex items-center gap-2">
      <span class="shrink-0 text-xs text-muted-foreground">当前表达式</span>
      <code class="rounded bg-primary/10 px-2 py-0.5 text-[13px] text-primary">
        {{ expression || '未设置' }}
      </code>
    </div>

    <div class="mt-2 text-xs leading-relaxed text-muted-foreground">
      Spring 6 位 Cron：秒 分 时 日 月 周；日和周不能同时指定，周使用 MON/TUE 等英文缩写。
    </div>
  </div>
</template>
