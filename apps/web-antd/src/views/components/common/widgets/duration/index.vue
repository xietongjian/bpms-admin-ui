<script lang="ts" setup>
import { computed } from 'vue';

/**
 * 审批耗时展示组件
 * - 数字：单位为「秒」，格式化为 "X天 X时 X分 X秒"
 * - 字符串：后端 getDuration 生成的 "1天 2时 3分 4秒"，直接展示
 * - 根据总耗时着色：0~3 天绿，3~5 天黄，5 天以上红
 */
const props = defineProps({
  duration: {
    type: [Number, String],
    default: '',
  },
  prefix: {
    type: String,
    default: '',
  },
});

const WARN_DAYS = 3;
const ERROR_DAYS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDurationString(str: string): number {
  if (!str) return 0;
  const pick = (unit: string) => {
    const m = str.match(new RegExp(`(-?\\d+(?:\\.\\d+)?)\\s*${unit}`));
    return m ? Number(m[1]) : 0;
  };
  const days = pick('天');
  const hours = pick('时');
  const minutes = pick('分');
  const seconds = pick('秒');
  return ((days * 24 + hours) * 60 + minutes) * 60 * 1000 + seconds * 1000;
}

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return '0秒';
  const nd = 1000 * 60 * 60 * 24;
  const nh = 1000 * 60 * 60;
  const nm = 1000 * 60;
  const ns = 1000;
  const day = Math.floor(ms / nd);
  const hour = Math.floor((ms % nd) / nh);
  const minute = Math.floor((ms % nh) / nm);
  const second = Math.floor((ms % nm) / ns);
  let out = '';
  if (day > 0) out += `${day}天 `;
  if (hour > 0) out += `${hour}时 `;
  if (minute > 0) out += `${minute}分 `;
  if (second > 0) out += `${second}秒`;
  return out.trim() || '0秒';
}

const isEmpty = computed(
  () =>
    props.duration === null ||
    props.duration === undefined ||
    props.duration === '',
);
const isNumericString = computed(
  () =>
    typeof props.duration === 'string' &&
    /^-?\d+(?:\.\d+)?$/.test(props.duration.trim()),
);
const totalMs = computed(() => {
  if (isEmpty.value) return 0;
  const { duration } = props;
  if (typeof duration === 'number') return duration * 1000;
  if (isNumericString.value) return Number(String(duration).trim()) * 1000;
  return parseDurationString(String(duration));
});
const displayText = computed(() => {
  if (isEmpty.value) return '-';
  const { duration } = props;
  if (typeof duration === 'string' && !isNumericString.value) return duration;
  return formatDuration(totalMs.value);
});
const color = computed(() => {
  const days = totalMs.value / DAY_MS;
  if (days >= ERROR_DAYS) return '#ff4d4f';
  if (days >= WARN_DAYS) return '#faad14';
  return '#52c41a';
});
</script>
<template>
  <span class="duration-widget" :style="{ color }">
    <span v-if="prefix" class="duration-widget-prefix">{{ prefix }}</span>
    {{ displayText }}
  </span>
</template>
