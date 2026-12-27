import { onBeforeUnmount, onMounted, reactive, toRefs } from 'vue';

import dayjs from 'dayjs';

export function useNow(immediate = true) {
  let timer: ReturnType<typeof setInterval> | undefined;

  const state = reactive({
    year: 0,
    month: 0,
    week: '',
    day: 0,
    hour: '',
    minute: '',
    second: 0,
    meridiem: '',
  });

  const update = () => {
    const now = dayjs();
    const h = now.format('HH');
    const m = now.format('mm');
    state.year = now.year();
    state.month = now.month() + 1;
    state.week = `星期${['日', '一', '二', '三', '四', '五', '六'][now.day()]}`;
    state.day = now.date();
    state.hour = h;
    state.minute = m;
    state.second = now.second();
    state.meridiem = now.format('A');
  };

  function start() {
    update();
    clearInterval(timer);
    timer = setInterval(() => update(), 1000);
  }

  function stop() {
    clearInterval(timer);
  }

  onMounted(() => {
    if (immediate) start();
  });

  onBeforeUnmount(() => {
    stop();
  });

  return {
    ...toRefs(state),
    start,
    stop,
  };
}
